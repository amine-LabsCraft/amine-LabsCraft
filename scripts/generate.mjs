// Génère les images animées et les blocs calculés du README de profil, sans dépendance.
// Dans le README, tout ce qui est hors des repères « début / fin » se modifie à la main.
//   GITHUB_TOKEN=... node scripts/generate.mjs
// Sources : API GitHub (contributions, dépôts) et données du portfolio (projets, certifications).
import { mkdirSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { LOGO, dot, esc, r1, random, svg, text } from "./base.mjs";
import { CARDS, card, projectUrl } from "./cards.mjs";

const LOGIN = "amine-LabsCraft";
const PORTFOLIO = `https://raw.githubusercontent.com/${LOGIN}/Mon-Portfolio/main/data`;
// Adresse directe : passer par « assets/… » ajoute une redirection par image, bien plus lente.
const IMAGES = `https://raw.githubusercontent.com/${LOGIN}/${LOGIN}/main/assets`;
const ACTIVITY = `https://github.com/${LOGIN}/${LOGIN}/blob/main/ACTIVITE.md`;
const SITE = "https://amine-aitali-5752.netlify.app/";
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "assets");

/* ---------- Données ---------- */

async function get(url, options) {
    // GitHub répond parfois 5xx pendant quelques secondes : quatre essais, espacés de 2, 4 puis 8 s.
    for (let attempt = 1; ; attempt++) {
        let problem, retry = true;
        try {
            const res = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) });
            if (res.ok) return res;
            problem = `HTTP ${res.status}`;
            retry = res.status >= 500 || res.status === 429;
        } catch (error) {
            problem = error.message;
        }
        if (!retry || attempt === 4) throw new Error(`${url} : ${problem}`);
        await new Promise((done) => setTimeout(done, 1000 * 2 ** attempt));
    }
}

async function graphql(query, variables) {
    const token = process.env.GITHUB_TOKEN;
    if (!token) throw new Error("GITHUB_TOKEN manquant");
    const res = await get("https://api.github.com/graphql", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables })
    });
    const { data, errors } = await res.json();
    if (errors) throw new Error(errors.map((e) => e.message).join(" ; "));
    return data;
}

async function github() {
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
    const data = await graphql(query, { login: LOGIN, a: start, b: middle, c: now });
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
    const { PORTFOLIO_PROJECTS: listed, PORTFOLIO_CERTIFICATES: certificates } = context.window;
    // Un projet qui a sa carte mais n'est pas encore dans le portfolio compte aussi, avec les technologies de sa carte.
    const same = (a, b) => a.id === b.id || (a.repo && a.repo.toLowerCase() === b.repo?.toLowerCase());
    const projects = [...listed, ...CARDS.filter((c) => !listed.some((p) => same(p, c))).map((c) => ({ ...c, stack: c.stack.split(", ") }))];
    // AI-Trader est l'étude d'un projet tiers (HKUDS) : il ne compte pas dans les technologies.
    const own = projects.filter((p) => p.id !== "ai-trader");
    const describe = (p) => {
        const known = CARDS.find((c) => same(p, c));
        return { title: known?.title ?? p.title.fr ?? p.title, url: projectUrl(known ?? p), summary: known && known.lines.join(" ").replace(/\.$/, "") };
    };
    const tech = Object.entries({
        Python: /^python$/i,
        Azure: /azure|adls|event hubs/i,
        Spark: /spark/i,
        Docker: /docker/i,
        PostgreSQL: /postgres|supabase|pgvector/i,
        FastAPI: /fastapi/i,
        Databricks: /databricks/i,
        LangChain: /langchain/i,
        AWS: /^aws/i,
        Kafka: /kafka/i,
        dbt: /^dbt/i,
        "Power BI": /power bi/i
    }).map(([name, re]) => ({ name, projects: own.filter((p) => p.stack.some((s) => re.test(s))).map(describe) }))
        .filter((t) => t.projects.length).sort((a, b) => b.projects.length - a.projects.length);
    return { projects: projects.length, certificates: certificates.length, tech };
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
        `.span{transform-box:fill-box;transform-origin:0 50%;animation:span 1s cubic-bezier(.3,.7,.2,1) backwards}@keyframes span{from{transform:scaleX(0)}}`, grid + body);
}

/* ---------- Chiffres : six tuiles, douze îles, une barre par technologie ---------- */

const LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

const tile = (value, label, i) => svg(136, 94, `${value} ${label}`, `.up{animation:up .8s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:${r1(i * 0.12)}s}@keyframes up{from{transform:translateY(26px);opacity:0}}
.sweep{stroke-dasharray:18 200;animation:sweep 5s ease-in-out infinite;animation-delay:${r1(i * 0.35)}s}@keyframes sweep{from{stroke-dashoffset:18}60%,to{stroke-dashoffset:-104}}`,
    `<g class="up">${text(16, 48, 38, value, "d")}</g>${text(16, 71, 14.5, label)}<path d="M16 83H120" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/><path class="sweep" d="M16 83H120" stroke="var(--blue)" stroke-width="3" stroke-linecap="round"/>`);

// Les douze derniers mois, du plus ancien au mois en cours.
function months(days) {
    const now = new Date();
    return Array.from({ length: 12 }, (_, i) => {
        const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1));
        const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
        const inside = days.filter((d) => d.date >= first && d.date <= last);
        const iso = (d) => d.toISOString().slice(0, 10);
        return {
            first, size: last.getUTCDate(), name: LONG[first.getUTCMonth()], year: first.getUTCFullYear(),
            counts: new Map(inside.map((d) => [d.date.getUTCDate(), d.count])),
            total: inside.reduce((n, d) => n + d.count, 0),
            from: iso(first), to: iso(last),
            url: `https://github.com/${LOGIN}/${LOGIN}/blob/main/activite/${iso(first).slice(0, 7)}.md`
        };
    });
}

// Les dépôts publics travaillés chaque mois, avec leur nombre de commits.
async function addRepositories(year) {
    const parts = year.map((m, i) => `m${i}:contributionsCollection(from:"${m.from}T00:00:00Z",to:"${m.to}T23:59:59Z"){
        commitContributionsByRepository(maxRepositories:50){repository{name url isPrivate} contributions{totalCount}}}`);
    const { user } = await graphql(`query($login:String!){user(login:$login){${parts.join("")}}}`, { login: LOGIN });
    year.forEach((m, i) => {
        m.repositories = user[`m${i}`].commitContributionsByRepository.filter((r) => !r.repository.isPrivate)
            .map((r) => ({ name: r.repository.name, url: r.repository.url, count: r.contributions.totalCount }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    });
}

const NOTICE = "<!-- Page générée par scripts/generate.mjs : ne pas la modifier à la main. -->";
const BACK = `[Retour au profil](https://github.com/${LOGIN})`;
const monthTitle = (m) => `${m.name[0].toUpperCase()}${m.name.slice(1)} ${m.year}`;

function monthDetails(m, i) {
    const best = [...m.counts].reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0]);
    const active = [...m.counts.values()].filter(Boolean).length;
    const facts = m.total
        ? `**${m.total} contributions** sur ${active} jour${active > 1 ? "s" : ""}. Meilleur jour : le ${best[0]}, avec ${best[1]}.`
        : "Aucune contribution publique ce mois-ci.";
    const table = m.repositories.length
        ? `\n\n| Dépôt | Commits |\n|---|---:|\n${m.repositories.map((r) => `| [${r.name}](${r.url}) | ${r.count} |`).join("\n")}` : "";
    return `<p>${image(`month-${i + 1}`, `${m.name} ${m.year}`, 220)}</p>\n\n${facts}${table}`;
}

const activityPage = (year) => `# Activité mois par mois\n\n${NOTICE}\n\n${BACK}\n\n${
    year.map((m, i) => `## [${monthTitle(m)}](${m.url})\n\n${monthDetails(m, i)}`).reverse().join("\n\n")}\n`;

// Une page par mois : GitHub ne descend pas toujours jusqu'au titre visé par une ancre.
function writeMonthPages(year) {
    const folder = join(HERE, "..", "activite");
    rmSync(folder, { recursive: true, force: true });
    mkdirSync(folder);
    year.forEach((m, i) => {
        const links = [BACK, ...[year[i - 1], year[i + 1]].filter(Boolean).map((n) => `[${monthTitle(n)}](${n.url})`), `[Tous les mois](${ACTIVITY})`];
        writeFileSync(join(folder, m.url.split("/").pop()), `# ${monthTitle(m)}\n\n${NOTICE}\n\n${monthDetails(m, i)}\n\n${links.join(" | ")}\n`);
    });
}

// Une île : un mois vu de biais, une tour par jour actif. Toutes les îles ont la même échelle.
function island(month, max, i) {
    const [wx, wy, dx, dy] = [11, 4.2, -8.4, 4.6], ox = 64, oy = 72, tall = 56, k = 0.84;
    const at = (a, b, z = 0) => [ox + a * wx + b * dx, oy + a * wy + b * dy - z];
    const poly = (cls, ...pts) => `<path class="${cls}" d="M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L")}z"/>`;
    const e = 0.35, A = at(-e, -e), B = at(6 + e - 0.16, -e), C = at(6 + e - 0.16, 7 + e - 0.16), D = at(-e, 7 + e - 0.16);
    const down = ([x, y]) => [x, y + 7];
    let body = poly("p1", D, C, down(C), down(D)) + poly("p2", C, B, down(B), down(C)) + poly("p0", A, B, C, D);
    const offset = month.first.getUTCDay();
    for (let day = 1; day <= month.size; day++) {
        const w = Math.floor((day - 1 + offset) / 7), d = (day - 1 + offset) % 7, count = month.counts.get(day) ?? 0;
        const q = [at(w, d), at(w + k, d), at(w + k, d + k), at(w, d + k)];
        if (!count) { body += poly("t0", ...q); continue; }
        const h = (count / max) * tall, up = ([x, y]) => [x, y - h];
        const level = count === max ? "p" : Math.min(4, Math.ceil((count / max) * 4));
        body += `<g class="v${level} tower" style="animation-delay:${r1(-day * 0.21)}s">${poly("s1", q[3], q[2], up(q[2]), up(q[3]))}${poly("s2", q[2], q[1], up(q[1]), up(q[2]))}${poly("s0", ...q.map(up))}</g>`;
    }
    const label = `${month.total} contribution${month.total > 1 ? "s" : ""}`;
    return svg(136, 172, `${month.name} ${month.year} : ${label}`, `svg{--p0:#dbe6fa;--p1:#b9cbea;--p2:#a3b8dd;--t:#edf3fd}
.v1{--a:#a9c0ff;--b:#86a3f2;--c:#6d8ce0}.v2{--a:#7d9eff;--b:#5b80f0;--c:#4568d6}.v3{--a:#5580ff;--b:#3463ec;--c:#214bc6}.v4{--a:#3a69fa;--b:#1f4edb;--c:#1539a8}.vp{--a:#3fd495;--b:#17a86b;--c:#0c8050}
@media(prefers-color-scheme:dark){svg{--p0:#1b2f5c;--p1:#132244;--p2:#0e1935;--t:#2a437a}.v1{--a:#4f6fc4;--b:#3f5aa3;--c:#304783}.v2{--a:#5b80ea;--b:#4766c6;--c:#364f9e}.v3{--a:#7898ff;--b:#5a7ce8;--c:#4461c0}.v4{--a:#a3b9ff;--b:#7b9bff;--c:#5a7ae0}.vp{--a:#a5f5d0;--b:#74e7b4;--c:#46b987}}
.p0{fill:var(--p0)}.p1{fill:var(--p1)}.p2{fill:var(--p2)}.t0{fill:var(--t)}.s0{fill:var(--a)}.s1{fill:var(--b)}.s2{fill:var(--c)}
.isle{animation:isle 4s ease-in-out infinite alternate;animation-delay:${r1(-i * 0.8)}s}@keyframes isle{from{transform:translateY(-3px)}to{transform:translateY(3px)}}
.tower{transform-box:fill-box;transform-origin:50% 100%;animation:tower 4.5s ease-in-out infinite}@keyframes tower{0%,60%,100%{transform:none}80%{transform:scaleY(.72)}}
.n{fill:#6b7f9e}`,
        `<g class="isle">${body}</g>${text(66, 152, 15, month.name, "n", 'text-anchor="middle" font-weight="640"')}${text(66, 169, 13.5, label, "n", 'text-anchor="middle"')}`, { panel: false });
}

// Une ligne à déplier : un nom, un point animé par projet, un total.
function row(name, count, narrow, big = false) {
    const w = narrow ? 340 : 780, h = big ? 62 : 42, y = h / 2, gap = narrow ? 10 : big ? 20 : 26;
    const x = big ? (narrow ? 138 : 250) : narrow ? 110 : 140, total = `${count} projet${count > 1 ? "s" : ""}`;
    const width = (count - 1) * gap + (narrow ? 12 : 26);
    const dots = Array.from({ length: count }, (_, k) =>
        dot(x + (narrow ? 5 : 8) + k * gap, y, narrow ? 3 : 4.6, "o wave", `animation-delay:${r1(k * 0.13)}s`)).join("");
    return svg(w, h, `${name} : ${total}`, `.o{fill:var(--on)}.wave{transform-box:fill-box;transform-origin:center;animation:wave 2.6s ease-in-out infinite}@keyframes wave{0%,45%,100%{transform:none}20%{transform:scale(.45)}}
.fill{transform-box:fill-box;transform-origin:0 50%;animation:fill 1.1s cubic-bezier(.2,.8,.2,1) backwards}@keyframes fill{from{transform:scaleX(0)}}`,
        `<path d="M1 14A13 13 0 0 1 14 1H${w - 14}A13 13 0 0 1 ${w - 1} 14V${h - 14}A13 13 0 0 1 ${w - 14} ${h - 1}H14A13 13 0 0 1 1 ${h - 14}z" fill="var(--band)"/>
${big ? text(16, y + 7, narrow ? 18 : 21, name, "d") : text(16, y + 5.5, narrow ? 14.5 : 16, name, "i", 'font-weight="600"')}
<rect class="b fill" x="${x - (narrow ? 1 : 5)}" y="${y - (narrow ? 8 : 11)}" width="${width}" height="${narrow ? 16 : 22}" rx="${narrow ? 8 : 11}"/>${dots}
${narrow ? "" : text(w - 18, y + 5.5, 15, total, "", 'text-anchor="end"')}`);
}

/* ---------- Conversation : une bulle à déplier par question ---------- */

const question = (label) => {
    const w = 286;
    return svg(w, 52, label, `.t{animation:t 1.8s ease-in-out infinite}@keyframes t{0%,60%,100%{transform:none}30%{transform:translateY(-5px)}}`, `
<path d="M20 2H${w - 18}A16 16 0 0 1 ${w - 2} 18V30A16 16 0 0 1 ${w - 18} 46H26L8 51L12 40A16 16 0 0 1 4 28V18A16 16 0 0 1 20 2z" fill="var(--blue)"/>
${text(20, 29.5, 16, label, "", 'font-weight="600" style="fill:var(--on)"')}${[0, 1, 2].map((k) => `<circle class="t" style="animation-delay:${k * 0.2}s" cx="${w - 46 + k * 11}" cy="25" r="3.2" fill="var(--on)"/>`).join("")}`, { panel: false });
};
const QUESTIONS = ["Que savez-vous construire ?", "Un exemple en temps réel ?", "Et en entreprise ?", "Comment vous contacter ?"];

/* ---------- README : les blocs calculés, entre deux repères ---------- */

const image = (name, alt, width, more = "") => `<img src="${IMAGES}/${name}.svg" width="${width}"${more} alt="${esc(alt).replace(/"/g, "&quot;")}">`;
const link = (url, content) => `<a href="${url.replace(/&/g, "&amp;")}">${content}</a>`;
const cardLink = (c) => link(projectUrl(c), image(`card-${c.motif}`, `${c.title} : ${c.lines.join(" ")} ${c.stack}.`, 420));
const responsive = (name, alt) => `<picture><source media="(max-width: 600px)" srcset="${IMAGES}/${name}-mobile.svg">${image(name, alt, "94%", ' align="middle"')}</picture>`;
const fold = (summary, content) => `<details>\n<summary>${summary}</summary>\n<br>\n\n${content}\n\n</details>`;

const GROUPS = [["data", "Data et cloud"], ["ai", "Intelligence artificielle", "IA"], ["software", "Applications"]];
const others = (group) => CARDS.filter((c) => c.group === group && !c.featured);
const plural = (n) => `${n} projet${n > 1 ? "s" : ""}`;
const key = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function blocks(gh, pf, year) {
    const active = gh.days.filter((d) => d.count).length;
    const tiles = [
        [gh.total, "contributions", ACTIVITY], [active, "jours actifs", ACTIVITY],
        [gh.repos, "dépôts publics", `https://github.com/${LOGIN}?tab=repositories`],
        [pf.projects, "projets", `${SITE}#projets`], [pf.certificates, "certifications", `${SITE}#certifications`], [2, "stages", `${SITE}#parcours`]
    ];
    return {
        tiles,
        "projets": `<p>\n${CARDS.filter((c) => c.featured).map((c) => "  " + cardLink(c)).join("\n")}\n</p>\n\n**Cliquez sur une ligne pour voir les autres projets.**\n\n` +
            GROUPS.map(([id, name]) => fold(responsive(`group-${id}`, `${name} : ${plural(others(id).length)}`), `<p>\n${others(id).map((c) => "  " + cardLink(c)).join("\n")}\n</p>`)).join("\n\n"),
        "chiffres": `<p>\n${tiles.map(([value, label, url], i) => "  " + link(url, image(`tile-${i + 1}`, `${value} ${label}`, 136))).join("\n")}\n</p>`,
        "mois": `<p>\n${year.map((m, i) => "  " + link(m.url, image(`month-${i + 1}`, `${m.name} ${m.year} : ${m.total} contributions`, 136))).join("\n")}\n</p>`,
        "technologies": pf.tech.map((t) => fold(responsive(`tech-${key(t.name)}`, `${t.name} : ${plural(t.projects.length)}`),
            t.projects.map((p) => `- [${p.title}](${p.url})${p.summary ? ` : ${p.summary}` : ""}`).join("\n"))).join("\n\n")
    };
}

const button = (label, width, primary) => svg(width, 42, label, "", `
<rect x="1" y="1" width="${width - 2}" height="40" rx="10" fill="${primary ? "var(--blue)" : "var(--bg)"}" stroke="${primary ? "var(--blue)" : "var(--faint)"}" stroke-width="1.5"/>
${text(width / 2, 26.5, 15.5, label, "", `text-anchor="middle" font-weight="600" style="fill:var(${primary ? "--on" : "--ink"})"`)}`, { panel: false });

/* ---------- Écriture ---------- */

const [gh, pf] = await Promise.all([github(), portfolio()]);
if (!gh.days.length || !pf.projects || !pf.certificates) throw new Error("Données incomplètes : images inchangées");
const year = months(gh.days);
await addRepositories(year);
const max = Math.max(...year.flatMap((m) => [...m.counts.values()]), 1);
const { tiles, ...sections } = blocks(gh, pf, year);

const files = {
    "hero": heroWide(), "hero-mobile": heroNarrow(),
    "career": career(false), "career-mobile": career(true),
    "btn-portfolio": button("Portfolio", 104, true), "btn-linkedin": button("LinkedIn", 100), "btn-email": button("M’écrire", 98)
};
CARDS.forEach((c) => { files[`card-${c.motif}`] = card(c); });
tiles.forEach(([value, label], i) => { files[`tile-${i + 1}`] = tile(value, label, i); });
year.forEach((m, i) => { files[`month-${i + 1}`] = island(m, max, i); });
QUESTIONS.forEach((q, i) => { files[`question-${i + 1}`] = question(q); });
const addRow = (file, name, count, big, short = name) => {
    files[file] = row(name, count, false, big);
    files[`${file}-mobile`] = row(short, count, true, big);
};
GROUPS.forEach(([id, name, short]) => addRow(`group-${id}`, name, others(id).length, true, short));
pf.tech.forEach((t) => addRow(`tech-${key(t.name)}`, t.name, t.projects.length));

const README = join(HERE, "..", "README.md");
let readme = readFileSync(README, "utf8");
for (const [name, content] of Object.entries(sections)) {
    const start = `<!-- ${name} : début -->`, end = `<!-- ${name} : fin -->`;
    const from = readme.indexOf(start), to = readme.indexOf(end);
    if (from < 0 || to < from) throw new Error(`Repères « ${name} » absents du README`);
    readme = `${readme.slice(0, from + start.length)}\n\n${content}\n\n${readme.slice(to)}`;
}

mkdirSync(OUT, { recursive: true });
for (const old of readdirSync(OUT)) if (old.endsWith(".svg") && !(old.slice(0, -4) in files)) unlinkSync(join(OUT, old));
for (const [name, content] of Object.entries(files)) writeFileSync(join(OUT, `${name}.svg`), content);
writeFileSync(README, readme);
writeFileSync(join(HERE, "..", "ACTIVITE.md"), activityPage(year));
writeMonthPages(year);
console.log(`${Object.keys(files).length} images. ${gh.total} contributions, ${gh.repos} dépôts, ${pf.projects} projets, ${pf.certificates} certifications.`);
console.log(pf.tech.map((t) => `${t.name} ${t.projects.length}`).join(", "));
