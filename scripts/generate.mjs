// Génère les images animées du README de profil, sans dépendance.
//   GITHUB_TOKEN=... node scripts/generate.mjs
// Sources : API GitHub (contributions, dépôts) et données du portfolio (projets, certifications).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const LOGIN = "amine-LabsCraft";
const PORTFOLIO = `https://raw.githubusercontent.com/${LOGIN}/Mon-Portfolio/main/data`;
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "assets");

/* ---------- Données ---------- */

async function get(url, options) {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000), ...options });
    if (!res.ok) throw new Error(`${url} : HTTP ${res.status}`);
    return res;
}

async function github() {
    const token = process.env.GITHUB_TOKEN;
    if (!token) throw new Error("GITHUB_TOKEN manquant");
    // Le graphique de GitHub commence un dimanche, un peu plus d'un an en arrière. L'API limite
    // chaque requête à un an : deux périodes sont lues, puis fusionnées par date.
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), now.getUTCDate()));
    start.setUTCDate(start.getUTCDate() - start.getUTCDay());
    const middle = new Date(start);
    middle.setUTCDate(middle.getUTCDate() + 182);
    const calendar = "contributionCalendar{weeks{contributionDays{date contributionCount}}}";
    const query = `query($login:String!,$a:DateTime!,$b:DateTime!,$c:DateTime!){user(login:$login){
        first:contributionsCollection(from:$a,to:$b){${calendar}}
        second:contributionsCollection(from:$b,to:$c){${calendar}}
        repositories(ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false){totalCount}}}`;
    const res = await get("https://api.github.com/graphql", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { login: LOGIN, a: start, b: middle, c: now } })
    });
    const { data, errors } = await res.json();
    if (errors) throw new Error(errors.map((e) => e.message).join(" ; "));
    const byDate = new Map();
    for (const part of [data.user.first, data.user.second])
        for (const week of part.contributionCalendar.weeks)
            for (const d of week.contributionDays)
                byDate.set(d.date, Math.max(byDate.get(d.date) ?? 0, d.contributionCount));
    const days = [...byDate].map(([date, count]) => {
        const index = Math.round((Date.parse(date) - start) / 864e5);
        return { date: new Date(date), count, week: Math.floor(index / 7), day: index % 7 };
    }).filter((d) => d.week >= 0).sort((a, b) => a.date - b.date);
    return { days, total: days.reduce((n, d) => n + d.count, 0), repos: data.user.repositories.totalCount };
}

async function portfolio() {
    const context = vm.createContext({ window: {} });
    for (const file of ["projects", "certificates"])
        vm.runInContext(await (await get(`${PORTFOLIO}/${file}.js`)).text(), context, { timeout: 2000 });
    const { PORTFOLIO_PROJECTS: projects, PORTFOLIO_CERTIFICATES: certificates } = context.window;
    // AI-Trader est l'étude d'un projet tiers (HKUDS) : il ne compte pas dans les technologies.
    const own = projects.filter((p) => p.id !== "ai-trader");
    const tech = Object.entries({
        Python: /^python$/i,
        Azure: /azure|adls|event hubs/i,
        "Spark": /spark/i,
        Docker: /docker/i,
        PostgreSQL: /postgres|supabase|pgvector/i,
        FastAPI: /fastapi/i,
        Databricks: /databricks/i,
        LangChain: /langchain/i,
        AWS: /^aws/i,
        Kafka: /kafka/i,
        dbt: /^dbt/i,
        "Power BI": /power bi/i,
        Airflow: /airflow/i,
        PyTorch: /pytorch/i
    }).map(([name, re]) => ({ name, count: own.filter((p) => p.stack.some((s) => re.test(s))).length }))
        .sort((a, b) => b.count - a.count);
    return { projects: projects.length, certificates: certificates.length, tech };
}

/* ---------- Base graphique ---------- */

const font = (file) => readFileSync(join(HERE, "fonts", file)).toString("base64");
const FONTS = `@font-face{font-family:B;src:url(data:font/woff2;base64,${font("bricolage.woff2")}) format("woff2")}
@font-face{font-family:I;font-weight:400 650;src:url(data:font/woff2;base64,${font("instrument.woff2")}) format("woff2")}`;

// Couleurs du portfolio. Chaque image porte son propre fond : elle reste lisible quel que soit le thème.
const BASE = `svg{--bg:#f6f9fe;--band:#e6eefc;--line:#d3deec;--ink:#101c35;--muted:#4b5a72;--faint:#a9b9d0;--blue:#245bee;--green:#08774c;--alert:#d2452d;--on:#fff}
@media(prefers-color-scheme:dark){svg{--bg:#0b1320;--band:#14233b;--line:#22324a;--ink:#e6edf6;--muted:#9fb0c6;--faint:#4a6080;--blue:#7b9bff;--green:#74e7b4;--alert:#ff8a6b;--on:#0b1320}}
text{font-family:I,"Segoe UI",system-ui,sans-serif;fill:var(--muted)}
.d{font-family:B,I,"Segoe UI",system-ui,sans-serif;fill:var(--ink);letter-spacing:-.02em}
.i{fill:var(--ink)}.b{fill:var(--blue)}.g{fill:var(--green)}.f{fill:var(--faint)}.a{fill:var(--alert)}
.l{stroke:var(--faint);fill:none;stroke-width:1.5}`;
const STILL = `@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const r1 = (n) => Math.round(n * 10) / 10;
const svg = (w, h, title, css, body, { panel = true } = {}) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title).replace(/"/g, "&quot;")}">
<style>${FONTS}
${BASE}
${css}
${STILL}</style>
${panel ? `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="var(--bg)" stroke="var(--line)"/>` : ""}
${body}
</svg>\n`;
const text = (x, y, size, content, cls = "", extra = "") =>
    `<text x="${x}" y="${y}" font-size="${size}"${cls ? ` class="${cls}"` : ""}${extra ? " " + extra : ""}>${esc(content)}</text>`;
const dot = (x, y, r, cls, style = "") =>
    `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" class="${cls}"${style ? ` style="${style}"` : ""}/>`;
const LOGO = `<path d="M0 34 16 2h8l-16 32zm13 0L29 2h6l15 32h-9L32 14 22 34z"/><path d="M27 34l5-10 5 10z"/>`;

// Hasard reproductible : deux exécutions avec les mêmes données donnent la même image.
function random(seed) {
    return () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 2 ** 32;
    };
}

/* ---------- Accueil ---------- */

const HERO_ALT = "Amine Ait Ali, Data & AI Engineer. Je transforme des données brutes en décisions et en produits d’IA.";
// La bannière garde son bleu nuit dans les deux thèmes.
const HERO_CSS = `svg{--bg:#081028;--line:#22366b;--ink:#f3f6ff;--muted:#b4c2e0;--faint:#5a70a3;--blue:#7b9bff;--green:#74e7b4;--on:#081028}
.wave{fill:none;stroke:#5f83ff;stroke-width:1;vector-effect:non-scaling-stroke;opacity:.42;animation:wave 11s ease-in-out infinite alternate}
@keyframes wave{from{transform:scaleY(1)}to{transform:scaleY(-1)}}
.m{animation:go 14s cubic-bezier(.45,0,.25,1) infinite backwards}.m1{--c:var(--blue)}.m2{--c:var(--green)}.m{fill:var(--c)}
@keyframes go{0%{transform:translate(var(--rx),var(--ry));opacity:0;fill:var(--faint)}3%{opacity:1}6%{transform:translate(var(--rx),var(--ry));fill:var(--faint)}17%{transform:translate(var(--gx),var(--gy));fill:#fff}30%,100%{transform:none;fill:var(--c)}76%{opacity:1}79%,100%{opacity:0}}
.edges{stroke:#74e7b4;stroke-width:1;animation:edges 14s linear infinite}
@keyframes edges{0%,48%{opacity:0}56%,74%{opacity:.4}78%,100%{opacity:0}}
.dust{animation:dust 7s ease-in-out infinite alternate}@keyframes dust{to{transform:translate(11px,-8px)}}
.ring{animation:ring 30s linear infinite}@keyframes ring{to{transform:rotate(360deg)}}
.pulse{animation:pulse 3.5s ease-out infinite}@keyframes pulse{0%{transform:scale(1);opacity:.7}100%{transform:scale(1.5);opacity:0}}
.live{animation:live 2.4s ease-in-out infinite}@keyframes live{50%{opacity:.35}}`;

function hero({ w, h, raw: [x0, y0, x1, y1], gate: [gx, gy], radius, amp, bars, net, step, r, labels, labelSize, intro }) {
    const rnd = random(11);
    const raw = () => [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)];
    const targets = [];
    [2, 3, 4, 4, 6, 8].forEach((n, c) => {
        for (let k = 0; k < n; k++) targets.push([bars[0] + c * step * 1.15, bars[1] - k * step, "m1"]);
    });
    const layers = [3, 5, 5, 2].map((n, c) =>
        Array.from({ length: n }, (_, k) => [net[0] + c * step * 2, net[1] + (k - (n - 1) / 2) * step * 1.6]));
    layers.flat().forEach(([x, y]) => targets.push([x, y, "m2"]));
    const edges = layers.slice(1).flatMap((layer, c) =>
        layer.flatMap(([x, y]) => layers[c].map(([px, py]) => `M${r1(px)} ${r1(py)}L${r1(x)} ${r1(y)}`))).join("");
    const order = targets.map((_, i) => i).sort(() => rnd() - 0.5);
    const movers = targets.map(([x, y, cls], i) => {
        const [rx, ry] = raw();
        const ax = gx + (rnd() - 0.5) * 20, ay = gy + (rnd() - 0.5) * 24;
        return `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" class="m ${cls}" style="--rx:${r1(rx - x)}px;--ry:${r1(ry - y)}px;--gx:${r1(ax - x)}px;--gy:${r1(ay - y)}px;animation-delay:${r1(order[i] * 0.06)}s"/>`;
    }).join("");
    const dust = Array.from({ length: 46 }, (_, i) => {
        const [x, y] = raw();
        return dot(x, y, r1(1.8 + rnd() * 3.4), "f dust", `animation-delay:${-r1(i * 0.37)}s`);
    }).join("");
    // Ruban : une onde stationnaire dont le nœud reste au centre du logo.
    let wave = "";
    for (let i = 0; i <= 48; i++) {
        const x = -10 + (i / 48) * (w + 20);
        wave += `${i ? "L" : "M"}${r1(x)} ${r1(amp * Math.sin((Math.PI * (x - gx)) / (w / 2)))}`;
    }
    const waves = Array.from({ length: 24 }, (_, i) =>
        `<path class="wave" d="${wave}" style="animation-delay:${-r1(i * 0.24)}s"/>`).join("");
    const s = radius / 38;
    return svg(w, h, HERO_ALT, HERO_CSS, `
<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${gx}" cy="${gy}" r="${w * 0.55}"><stop stop-color="#2950d8" stop-opacity=".55"/><stop offset=".5" stop-color="#1b3690" stop-opacity=".28"/><stop offset="1" stop-color="#081028" stop-opacity="0"/></radialGradient>
<clipPath id="c"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="13.5"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${w}" height="${h}" fill="url(#g)"/><g transform="translate(0 ${gy})">${waves}</g></g>
<path class="l edges" d="${edges}"/>${dust}
<g transform="translate(${gx} ${gy})"><circle r="${radius}" class="pulse" fill="none" stroke="#7b9bff" stroke-width="1.5"/><circle r="${radius}" fill="#0b1844" stroke="#5f83ff" stroke-width="1.5"/>
<g class="ring"><circle r="${radius + 11}" fill="none" stroke="#7b9bff" stroke-width="1.5" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="${radius + 11}" r="4.5" class="g"/><circle cx="${-radius - 11}" r="4.5" class="b"/></g></g>
${movers}<g transform="translate(${r1(gx - 24.5 * s)} ${r1(gy - 18 * s)}) scale(${r1(s * 10) / 10})" fill="#fff">${LOGO}</g>
${labels.map(([x, y, t]) => text(x, y, labelSize, t, "i", 'text-anchor="middle" font-weight="600"')).join("")}
${intro}`);
}
const heroWide = () => hero({
    w: 860, h: 486, raw: [42, 262, 262, 420], gate: [430, 344], radius: 62, amp: 92, bars: [572, 408], net: [716, 344], step: 17, r: 5.8,
    labels: [[152, 456, "Données brutes"], [621, 456, "Décisions"], [767, 456, "Produits d’IA"]], labelSize: 16,
    intro: `${text(35, 112, 88, "Amine Ait Ali", "d")}${text(38, 160, 34, "Data & AI Engineer", "d", 'style="fill:var(--blue)"')}
${text(39, 199, 19, "Je transforme des données brutes en décisions et en produits d’IA.")}
${dot(622, 52, 5, "g live")}${text(822, 57.5, 16, "Ouvert aux opportunités", "i", 'text-anchor="end" font-weight="550"')}`
});
const heroNarrow = () => hero({
    w: 400, h: 652, raw: [34, 236, 366, 306], gate: [200, 408], radius: 48, amp: 58, bars: [52, 596], net: [252, 543], step: 15, r: 5.2,
    labels: [[200, 336, "Données brutes"], [95, 630, "Décisions"], [297, 630, "Produits d’IA"]], labelSize: 17,
    intro: `${text(22, 78, 58, "Amine Ait Ali", "d")}${text(25, 118, 30, "Data & AI Engineer", "d", 'style="fill:var(--blue)"')}
${text(25, 153, 18, "Je transforme des données brutes")}${text(25, 177, 18, "en décisions et en produits d’IA.")}
${dot(31, 207, 5, "g live")}${text(45, 213, 17, "Ouvert aux opportunités", "i", 'font-weight="550"')}`
});

/* ---------- Activité : une ville où chaque tour est un jour ---------- */

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function activity({ days, total, repos }, { projects, certificates }, narrow) {
    const w = narrow ? 400 : 860, pad = narrow ? 24 : 38;
    const figures = [[total, "contributions en un an"], [projects, narrow ? "projets au portfolio" : "projets dans mon portfolio"],
        [certificates, "certifications"], [repos, "dépôts publics"]];
    const top = figures.map(([value, label], i) => {
        const x = pad + (narrow ? i % 2 : i) * (narrow ? 186 : 205), y = 66 + (narrow ? Math.floor(i / 2) * 84 : 0);
        return text(x, y, 44, value, "d") + text(x, y + 25, 15.5, label);
    }).join("");
    const last = Math.max(...days.map((d) => d.week));
    const first = narrow ? last - 25 : 0;
    const shown = days.filter((d) => d.week >= first);
    const max = Math.max(...shown.map((d) => d.count), 1);
    // Projection : une semaine avance vers la droite, un jour avance vers la gauche.
    const [wx, wy, dx, dy] = narrow ? [11, 3.6, -8.5, 5.4] : [13.4, 3.7, -9.6, 5.6];
    const ox = pad + 7 * -dx, oy = narrow ? 290 : 224, tall = narrow ? 84 : 104, k = 0.84;
    const at = (a, b) => [ox + a * wx + b * dx, oy + a * wy + b * dy];
    const peak = shown.reduce((a, b) => (b.count >= a.count ? b : a));
    const poly = (cls, ...pts) => `<path class="${cls}" d="M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L")}z"/>`;
    const city = shown.map((d) => {
        const c = d.week - first, a = at(c, d.day), b = at(c + k, d.day), e = at(c + k, d.day + k), f = at(c, d.day + k);
        if (!d.count) return poly("t0", a, b, e, f);
        const h = (d.count / max) * tall, up = ([x, y]) => [x, y - h];
        const level = d === peak ? "p" : Math.min(4, Math.ceil((d.count / max) * 4));
        return `<g class="v${level} tower" style="animation-delay:${r1(c * 0.03)}s">${poly("s1", f, e, up(e), up(f))}${poly("s2", e, b, up(b), up(e))}${poly("s0", up(a), up(b), up(e), up(f))}</g>`;
    }).join("");
    let labels = "", previous = -9;
    for (let c = 1; c <= last - first; c++) {
        const now = shown.find((d) => d.week === c + first), before = shown.find((d) => d.week === c + first - 1);
        if (now.date.getUTCMonth() === before.date.getUTCMonth() || c - previous < 3) continue;
        const [x, y] = at(c, 7);
        labels += text(r1(x), r1(y + 17), 13.5, MONTHS[now.date.getUTCMonth()], "", 'text-anchor="middle"');
        previous = c;
    }
    const [px, py] = at(peak.week - first + k / 2, peak.day + k / 2);
    const flagY = py - tall - 22, side = px > w / 2 ? "end" : "start";
    const when = `${peak.date.getUTCDate()} ${LONG[peak.date.getUTCMonth()]}`;
    const flag = `<path d="M${r1(px)} ${r1(py - tall - 4)}V${r1(flagY)}" stroke="var(--green)" stroke-width="1.5"/>` +
        text(r1(px + (side === "end" ? 5 : -5)), r1(flagY - 7), 14.5, `${peak.count} contributions le ${when}`, "i", `text-anchor="${side}" font-weight="600"`);
    const bottom = at(last - first + 1, 7)[1] + (narrow ? 34 : 0);
    const note = narrow ? ["", "Une tour par jour actif, sur 26 semaines"] : ["Une tour par jour actif,", `depuis ${LONG[shown[0].date.getUTCMonth()]} ${shown[0].date.getUTCFullYear()}`];
    const alt = `${total} contributions en un an, ${projects} projets dans le portfolio, ${certificates} certifications, ${repos} dépôts publics. Jour le plus actif : ${peak.count} contributions le ${when}.`;
    return svg(w, Math.ceil(bottom + 22), alt, `.t0{fill:var(--band)}
.v1{--a:#a9c0ff;--b:#86a3f2;--c:#6d8ce0}.v2{--a:#7d9eff;--b:#5b80f0;--c:#4568d6}.v3{--a:#5580ff;--b:#3463ec;--c:#214bc6}.v4{--a:#3a69fa;--b:#1f4edb;--c:#1539a8}.vp{--a:#3fd495;--b:#17a86b;--c:#0c8050}
@media(prefers-color-scheme:dark){.v1{--a:#35508f;--b:#2a4078;--c:#203262}.v2{--a:#4a6fd0;--b:#3a5ab0;--c:#2c468e}.v3{--a:#6a8dff;--b:#4e70e0;--c:#3a57b8}.v4{--a:#a3b9ff;--b:#7b9bff;--c:#5a7ae0}.vp{--a:#a5f5d0;--b:#74e7b4;--c:#46b987}}
.s0{fill:var(--a)}.s1{fill:var(--b)}.s2{fill:var(--c)}
.tower{transform-box:fill-box;transform-origin:50% 100%;animation:rise .9s cubic-bezier(.2,.9,.25,1.15) backwards}@keyframes rise{from{transform:scaleY(0)}}
.s0{animation:glow 6s ease-in-out infinite}@keyframes glow{50%{fill-opacity:.7}}`,
        `${top}${city}${labels}${flag}${note.map((l, i) => text(pad, r1(bottom - 22 + i * 20), 14.5, l)).join("")}`);
}

/* ---------- Parcours : une frise à l'échelle du temps ---------- */

const PATH = [
    ["N+ONE Data Center", "Plateforme de modèles de langage sur 24 GPU", "juil. à sept. 2026", [2026, 7], [2026, 9], "green"],
    ["Groupe OCP", "Pipelines de données cloud sur Azure", "juin à août 2025", [2025, 6], [2025, 8], "blue"],
    ["1337 Khouribga, réseau 42", "Développement et algorithmique", "juin 2024 à mars 2025", [2024, 6], [2025, 3], "blue"],
    ["ENSA Khouribga", "Diplôme d’ingénieur, données et information", "depuis oct. 2023", [2023, 10], null, "blue"]
];
function career(narrow) {
    const w = narrow ? 400 : 860, pad = narrow ? 24 : 38, x0 = narrow ? 24 : 452, x1 = w - pad;
    const now = new Date(), end = [now.getUTCFullYear(), now.getUTCMonth() + 1];
    const month = ([y, m]) => (y - 2023) * 12 + m - 10;
    const px = (x1 - x0) / (month(end) + 1), row = narrow ? 92 : 62, y0 = narrow ? 58 : 66;
    const height = y0 + PATH.length * row + (narrow ? 0 : -10);
    let grid = "";
    for (let y = 2024; y <= end[0]; y++) {
        const x = r1(x0 + month([y, 1]) * px);
        grid += `<path d="M${x} 42V${height - 16}" stroke="var(--line)"/>` + text(x + 5, 34, 14, y);
    }
    const body = PATH.map(([title, detail, dates, from, to, color], i) => {
        const y = y0 + i * row, x = x0 + month(from) * px, width = (month(to ?? end) - month(from) + 1) * px, by = narrow ? y + 38 : y + 2;
        const boxed = narrow ? `<rect x="20" y="${y - 6}" width="360" height="42" fill="var(--bg)"/>` : "";
        return `${boxed}${text(pad, y + 10, 17, title, "i", 'font-weight="620"')}${text(pad, y + 31, 15, detail)}
<rect class="span" x="${r1(x)}" y="${by}" width="${r1(width)}" height="14" rx="7" fill="var(--${color})" style="animation-delay:${r1((PATH.length - 1 - i) * 0.35)}s"/>${narrow ? "" : text(x + width > x1 - 60 ? x1 : r1(x), by + 32, 14, dates, "date", x + width > x1 - 60 ? 'text-anchor="end"' : "")}`;
    }).join("");
    return svg(w, height, `Parcours : ${PATH.map((p) => `${p[0]}, ${p[1]}, ${p[2]}`).join(" ; ")}.`,
        `.date{paint-order:stroke;stroke:var(--bg);stroke-width:6px;stroke-linejoin:round}.span{transform-box:fill-box;transform-origin:0 50%;animation:span 1s cubic-bezier(.3,.7,.2,1) backwards}@keyframes span{from{transform:scaleX(0)}}`, grid + body);
}

/* ---------- Technologies : un point par projet ---------- */

function technologies({ tech }, narrow) {
    const w = narrow ? 400 : 860, rows = narrow ? tech.length : Math.ceil(tech.length / 2);
    const line = 29, y0 = 78, gap = narrow ? 13.5 : 14;
    const body = tech.map(({ name, count }, i) => {
        const second = !narrow && i >= rows;
        const x = narrow ? 24 : second ? 492 : 38, y = y0 + (i % rows) * line;
        const dx = x + (narrow ? 106 : 104);
        return text(x, y + 5, 15.5, name, "i", 'font-weight="500"') +
            Array.from({ length: count }, (_, k) =>
                dot(dx + k * gap, y, narrow ? 4.4 : 5, "b pop", `animation-delay:${r1(k * 0.05 + i * 0.03)}s`)).join("") +
            text(r1(dx + count * gap + 3), y + 5, 14, count);
    }).join("");
    const alt = `Nombre de projets par technologie : ${tech.map((t) => `${t.name} ${t.count}`).join(", ")}.`;
    return svg(w, y0 + rows * line + 8, alt, `.pop{transform-box:fill-box;transform-origin:center;animation:pop .4s ease-out backwards}@keyframes pop{from{transform:scale(0)}}`,
        text(narrow ? 24 : 38, 40, 15.5, narrow ? "Technologies : un point par projet" : "Technologies de mes projets : un point représente un projet") + body);
}

/* ---------- Cartes de projets (415 × 218) ---------- */

const motifs = {
    // Deux versions du pipeline comparées ligne à ligne : un écart bloque la mise en production.
    sunops() {
        const row = (y, bad) => Array.from({ length: 17 }, (_, i) =>
            dot(122 + i * 16, y, 5, i === 11 && bad ? "a beat" : "b")).join("");
        const rays = Array.from({ length: 12 }, (_, i) => `<path d="M0-25V-32" transform="rotate(${i * 30})"/>`).join("");
        return `<g transform="translate(58 48)"><circle r="17" fill="none" stroke="var(--blue)" stroke-width="3"/><g class="spin" stroke="var(--blue)" stroke-width="3" stroke-linecap="round">${rays}</g></g>
${row(36)}${row(60, true)}<rect class="scan" x="112" y="22" width="20" height="52" rx="8" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`;
    },
    // Des comptes reliés, dont un groupe frauduleux.
    telecom() {
        const n = [[48, 30], [86, 66], [122, 26], [160, 58], [204, 28], [238, 68], [276, 34], [318, 62], [352, 26], [376, 70]];
        const e = [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [6, 7], [7, 8], [7, 9], [8, 9], [6, 8]];
        const bad = new Set([6, 7, 8, 9]);
        return `<path class="l" d="${e.filter(([a, b]) => !(bad.has(a) && bad.has(b))).map(([a, b]) => `M${n[a]}L${n[b]}`).join("")}"/>
<path class="beat" fill="none" stroke="var(--alert)" stroke-width="2" d="${e.filter(([a, b]) => bad.has(a) && bad.has(b)).map(([a, b]) => `M${n[a]}L${n[b]}`).join("")}"/>
${n.map(([x, y], i) => dot(x, y, 7, bad.has(i) ? "a" : "b")).join("")}`;
    },
    // Bronze, Silver, Gold : les ventes arrivent en vrac et finissent rangées.
    walmart() {
        const rnd = random(5);
        const zone = (x0, jitter, cls) => Array.from({ length: 21 }, (_, i) =>
            dot(x0 + (i % 7) * 15 + (rnd() - 0.5) * jitter, 28 + Math.floor(i / 7) * 20 + (rnd() - 0.5) * jitter, 4.5, cls)).join("");
        return `${zone(34, 17, "f")}${zone(162, 6, "b soft")}${zone(290, 0, "b")}
<path class="l" d="M143 18V78M271 18V78"/>${[28, 48, 68].map((y, i) => dot(24, y, 4.5, "g run", `animation-delay:${i * 0.9}s`)).join("")}`;
    },
    // Une question, un routeur, deux agents.
    agent() {
        const box = (y, s) => `<rect x="292" y="${y}" width="84" height="30" rx="8" fill="var(--bg)" stroke="var(--blue)" stroke-width="1.5"/>${text(334, y + 20, 14.5, s, "i", 'text-anchor="middle" font-weight="600"')}`;
        return `<path class="l" d="M132 48H200M200 48C240 48 240 27 292 27M200 48C240 48 240 69 292 69"/>
<path d="M50 24h70a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H72l-13 11V70h-9a10 10 0 0 1-10-10V34a10 10 0 0 1 10-10z" fill="var(--blue)"/>
${[66, 85, 104].map((x) => `<circle cx="${x}" cy="47" r="4" fill="var(--on)"/>`).join("")}
<circle r="6" class="g q1"/><circle r="6" class="g q2"/><circle cx="200" cy="48" r="10" class="b"/>${box(12, "SQL")}${box(54, "ETL")}`;
    },
    // Une coupe de cerveau en points, avec la zone regardée par le modèle.
    brain() {
        let out = "";
        for (let y = 0; y < 6; y++) for (let x = 0; x < 24; x++) {
            const cx = 35 + x * 15, cy = 13 + y * 14;
            if (((cx - 207.5) / 172) ** 2 + ((cy - 48) / 44) ** 2 > 1) continue;
            const heat = Math.hypot(cx - 268, (cy - 44) * 1.3);
            out += heat < 17 ? dot(cx, cy, 5.5, "a beat") : heat < 36 ? dot(cx, cy, 5, "a beat soft") : dot(cx, cy, 4.2, heat < 70 ? "b" : "f");
        }
        return out;
    },
    // Les étapes d'un stage, de l'offre à la soutenance.
    stage() {
        const x = [62, 135, 208, 281, 354];
        const names = ["Offre", "", "Stage", "", "Soutenance"];
        return `<path d="M62 40H354" stroke="var(--faint)" stroke-width="3"/><path class="fillup" d="M62 40H354" stroke="var(--blue)" stroke-width="3" pathLength="1"/>
${x.map((v, i) => `<circle cx="${v}" cy="40" r="11" fill="var(--band)" stroke="var(--faint)" stroke-width="3"/><circle cx="${v}" cy="40" r="12.5" class="b step" style="animation-delay:${i * 0.9}s"/>${names[i] ? text(v, 77, 14, names[i], "i", 'text-anchor="middle"') : ""}`).join("")}`;
    }
};
const CARD_CSS = `.soft{opacity:.55}
.beat{animation:beat 2.6s ease-in-out infinite}@keyframes beat{50%{opacity:.25}}
.spin{animation:spin 40s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
.scan{animation:scan 7s ease-in-out infinite;transform:translate(176px)}@keyframes scan{0%{transform:none}55%,92%{transform:translate(176px)}100%{transform:none}}
.run{opacity:0;animation:run 5.4s linear infinite}@keyframes run{0%{transform:none;opacity:0}8%{opacity:1}92%{opacity:1}100%{transform:translate(366px);opacity:0}}
.q1,.q2{opacity:0;offset-rotate:0deg;animation:q 6s ease-in-out infinite}
.q1{offset-path:path("M132 48H200C240 48 240 27 292 27")}.q2{offset-path:path("M132 48H200C240 48 240 69 292 69");animation-delay:3s}
@keyframes q{0%{offset-distance:0%;opacity:0}4%{opacity:1}36%{opacity:1}40%,100%{offset-distance:100%;opacity:0}}
.fillup{stroke-dasharray:1;animation:fillup 9s linear infinite}@keyframes fillup{0%{stroke-dashoffset:1}40%,100%{stroke-dashoffset:0}}
.step{animation:step 9s ease-out infinite backwards}@keyframes step{0%{opacity:0}4%,56%{opacity:1}60%,100%{opacity:0}}`;

const CARDS = [
    ["sunops", "SunOps", ["Jenkins compare deux versions du pipeline et", "bloque le déploiement si les chiffres dérivent."], "Spark, dbt, Airflow, Terraform, AWS"],
    ["telecom", "TelecomGuard", ["Détecte la fraude sur les appels, les SMS et le", "mobile money, sur données synthétiques."], "PyTorch, GraphSAGE, Kafka, FastAPI"],
    ["walmart", "Walmart Streaming Flow", ["Des ventes simulées en continu, rangées chaque", "heure en étoile et contrôlées par 151 tests."], "PostgreSQL, Databricks, dbt, Power BI"],
    ["agent", "AI Data Agent", ["Une question en français part vers l’agent SQL", "ou ETL, sans écriture SQL autorisée."], "LangGraph, LangChain, PostgreSQL"],
    ["brain", "BrainScan AI", ["Classe des IRM cérébrales et montre où le", "modèle regarde : 98,96 % sur 1 054 images."], "PyTorch, Grad-CAM, FastAPI, Docker"],
    ["stage", "StageENSA", ["Suit chaque stage de l’école, avec un assistant", "qui répond à partir du règlement."], "Java, Spring Boot, React, MySQL"]
];
const card = ([id, title, lines, stack]) => svg(415, 218, `${title}. ${lines.join(" ")} ${stack}.`, CARD_CSS, `
<path d="M1 97V15A14 14 0 0 1 15 1H400A14 14 0 0 1 414 15V97Z" fill="var(--band)"/>
${motifs[id]()}
${text(22, 130, 22, title, "d")}
${lines.map((l, i) => text(22, 155 + i * 20, 15.5, l)).join("")}
${text(22, 203, 14, stack, "i", 'font-weight="550"')}`);

const button = (label, width, primary) => svg(width, 42, label, "", `
<rect x="1" y="1" width="${width - 2}" height="40" rx="10" fill="${primary ? "var(--blue)" : "var(--bg)"}" stroke="${primary ? "var(--blue)" : "var(--faint)"}" stroke-width="1.5"/>
${text(width / 2, 26.5, 15.5, label, "", `text-anchor="middle" font-weight="600" style="fill:var(${primary ? "--on" : "--ink"})"`)}`, { panel: false });

/* ---------- Écriture ---------- */

const [gh, pf] = await Promise.all([github(), portfolio()]);
if (!gh.days.length || !pf.projects || !pf.certificates) throw new Error("Données incomplètes : images inchangées");
const files = {
    "hero.svg": heroWide(), "hero-mobile.svg": heroNarrow(),
    "activity.svg": activity(gh, pf, false), "activity-mobile.svg": activity(gh, pf, true),
    "career.svg": career(false), "career-mobile.svg": career(true),
    "tech.svg": technologies(pf, false), "tech-mobile.svg": technologies(pf, true),
    "btn-portfolio.svg": button("Portfolio", 104, true),
    "btn-linkedin.svg": button("LinkedIn", 100), "btn-email.svg": button("M’écrire", 98),
    ...Object.fromEntries(CARDS.map((c) => [`card-${c[0]}.svg`, card(c)]))
};
mkdirSync(OUT, { recursive: true });
for (const [name, content] of Object.entries(files)) writeFileSync(join(OUT, name), content);
console.log(`${Object.keys(files).length} images. ${gh.total} contributions, ${gh.repos} dépôts, ${pf.projects} projets, ${pf.certificates} certifications.`);
console.log(pf.tech.map((t) => `${t.name} ${t.count}`).join(", "));
