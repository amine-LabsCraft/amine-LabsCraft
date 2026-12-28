// Les cartes de projets : un dessin animé, un titre, deux lignes et les technologies.
import { dot, r1, random, svg, text } from "./base.mjs";

const line = (d, opacity = 1) => `<path class="l" d="${d}" opacity="${opacity}"/>`;
const flow = (d, color, seconds) => `<path class="flow" d="${d}" stroke="var(--${color})" style="animation-duration:${seconds}s"/>`;
const box = (x, y, w, h, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="none" stroke="var(--${color})" stroke-width="2"/>`;
const bubble = (x, y, w, fill) => `<path d="M${x + 10} ${y}h${w - 20}a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H${x + 28}l-13 11V${y + 46}h-5a10 10 0 0 1-10-10V${y + 10}a10 10 0 0 1 10-10z" fill="${fill}"/>${[-19, 0, 19].map((d) => `<circle cx="${x + w / 2 + d}" cy="${y + 23}" r="4" fill="var(--on)"/>`).join("")}`;

/* ---------- Dessins, dans une bande de 415 × 96 ---------- */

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
    },
    // Un égaliseur : l'écoute devient de la donnée.
    spotify() {
        const rnd = random(21);
        return Array.from({ length: 27 }, (_, i) => {
            const h = 14 + rnd() * 52;
            return `<rect x="${38 + i * 12.8}" y="${r1(48 - h / 2)}" width="7" height="${r1(h)}" rx="3.5" class="${i % 9 === 4 ? "g" : "b"} eq" style="animation-delay:${r1(-rnd() * 3)}s"/>`;
        }).join("");
    },
    // Une course sur le plan d'une ville.
    uber() {
        const route = "M58 72H126V48H214V24H302V60H358";
        return `${line("M40 24H376M40 48H376M40 72H376M82 12V86M126 12V86M170 12V86M214 12V86M258 12V86M302 12V86M346 12V86", ".5")}
<path d="${route}" fill="none" stroke="var(--blue)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${dot(58, 72, 8, "b")}
<path d="M358 62c-9-12-13-17-13-24a13 13 0 0 1 26 0c0 7-4 12-13 24z" fill="var(--green)"/>${dot(358, 38, 4.5, "band")}
<circle r="6.5" fill="var(--ink)" class="trip" style="offset-path:path('${route}')"/>`;
    },
    // Trois partitions Kafka, puis des blocs répliqués dans HDFS.
    kafka() {
        const block = (x, y, i) => `<rect x="${x}" y="${y}" width="18" height="18" rx="4" class="b beat" style="animation-delay:${r1(i * 0.22)}s"/>`;
        return `${[22, 48, 74].map((y, i) => `<path d="M40 ${y}H236" stroke="var(--faint)" stroke-width="16" stroke-linecap="round" opacity=".35"/>${flow(`M40 ${y}H236`, "green", 1.1 + i * 0.35)}`).join("")}
${[0, 1, 2].map((n) => box(272 + n * 38, 12, 30, 72, "faint") + [0, 1, 2].map((k) => block(278 + n * 38, 17 + k * 22, n + k * 3)).join("")).join("")}`;
    },
    // Le cours du marché en bougies.
    crypto() {
        const rnd = random(8);
        let y = 62;
        return Array.from({ length: 17 }, (_, i) => {
            const next = Math.max(20, Math.min(74, y + (rnd() - 0.56) * 30)), up = next < y, top = Math.min(y, next), h = Math.max(Math.abs(next - y), 5);
            const x = 42 + i * 20.5, out = `<g class="${i > 13 ? "beat" : ""}"><path d="M${x + 5} ${r1(top - 7)}V${r1(top + h + 7)}" stroke="var(--${up ? "green" : "alert"})" stroke-width="2"/><rect x="${x}" y="${r1(top)}" width="10" height="${r1(h)}" rx="2" class="${up ? "g" : "a"}"/></g>`;
            y = next;
            return out;
        }).join("");
    },
    // Le contrat trie les lots : accepté ou refusé.
    lotguard() {
        return `${[20, 34, 48, 62, 76].map((y, i) => `<path d="M40 ${y}H${[104, 92, 110, 84, 100][i]}" stroke="var(--${i === 2 ? "alert" : "blue"})" stroke-width="7" stroke-linecap="round"/>`).join("")}
${flow("M128 48H188", "blue", 1.4)}<rect x="200" y="16" width="30" height="64" rx="8" class="b"/><path d="M208 36h14M208 48h14M208 60h9" stroke="var(--on)" stroke-width="3" stroke-linecap="round"/>
${flow("M242 40C276 40 276 26 318 26", "green", 1.4)}${flow("M242 56C276 56 276 70 318 70", "alert", 2.8)}
${dot(346, 26, 14, "g")}<path d="M340 26l4.5 4.5 8-9" class="mark"/>${dot(346, 70, 14, "a")}<path d="M341 65l10 10m0-10l-10 10" class="mark"/>`;
    },
    // Trois canaux de vente, un collecteur, une base de documents.
    multimarket() {
        const lanes = ["M84 18C130 18 136 48 178 48", "M84 48H178", "M84 78C130 78 136 48 178 48"];
        return `${lanes.map((d) => line(d)).join("")}${line("M214 48H272")}
<g fill="none" stroke="var(--blue)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="50" y="8" width="28" height="20" rx="4"/><path d="M50 14.5H78"/><rect x="57" y="37" width="14" height="22" rx="3.5"/><path d="M62 54.5H66"/><path d="M53 79V90H75V79M50 77L54 68H74L78 77A4.7 4.7 0 0 1 68.7 77A4.7 4.7 0 0 1 59.3 77A4.7 4.7 0 0 1 50 77Z"/></g>
${lanes.map((d, i) => flow(d, "blue", 1.2 + i * 0.35)).join("")}${flow("M214 48H272", "green", 1.1)}
<circle cx="196" cy="48" r="18" class="b"/><path class="mark" d="M188 48.5L194 54.5L205 42.5"/>
${[0, 1, 2].map((i) => `<g class="say" style="animation-delay:${i * 0.8}s"><rect x="${284 + i * 9}" y="${12 + i * 9}" width="72" height="54" rx="7" fill="var(--bg)" stroke="var(--${i === 2 ? "green" : "faint"})" stroke-width="2"/></g>`).join("")}
<g class="say" style="animation-delay:1.6s" fill="none" stroke-width="3" stroke-linecap="round"><path d="M313 43H333M313 57H323" stroke="var(--blue)"/><path d="M341 43H361M331 57H355" stroke="var(--faint)"/><path d="M313 71H341" stroke="var(--green)"/></g>`;
    },
    // Des tables, une chaîne, un cube.
    ssis() {
        const table = (x) => box(x, 20, 58, 56, "blue") + `<rect x="${x}" y="20" width="58" height="15" rx="6" class="b"/>${line(`M${x} 49H${x + 58}M${x} 62H${x + 58}M${x + 26} 35V76`)}`;
        const cube = [0, 1, 2].map((r) => [0, 1, 2].map((c) => `<path d="M${308 + c * 13} ${35 + r * 13 + c * 6}l13 6v13l-13-6z" class="b beat" style="animation-delay:${r1((r + c) * 0.4)}s" stroke="var(--band)"/><path d="M${347 + c * 13} ${53 + r * 13 - c * 6}l13-6v13l-13 6z" class="g" opacity=".75" stroke="var(--band)"/>`).join("")).join("");
        return `${table(40)}${flow("M112 48H142", "green", 1.4)}${table(160)}${flow("M232 48H290", "green", 1.4)}<path d="M308 35l39-18 39 18-39 18z" class="b" opacity=".55" stroke="var(--band)"/>${cube}`;
    },
    // Une base transactionnelle posée sur un lac.
    lakebase() {
        const wave = (y, o, s) => `<path class="drift" style="animation-duration:${s}s" opacity="${o}" d="M-60 ${y}${"q15-9 30 0t30 0".repeat(9)}V110H-60z" fill="var(--blue)"/>`;
        return `<g class="bob"><path d="M172 18v42c0 6 16 11 36 11s36-5 36-11V18z" class="b"/><ellipse cx="208" cy="18" rx="36" ry="10" class="g"/><path d="M172 32c0 6 16 11 36 11s36-5 36-11M172 46c0 6 16 11 36 11s36-5 36-11" fill="none" stroke="var(--band)" stroke-width="2.5"/></g>
<svg x="1" y="1" width="413" height="96">${wave(70, 0.35, 9)}${wave(80, 0.6, 6)}</svg>`;
    },
    // Le même réseau, reconstruit chez un autre fournisseur.
    terraform() {
        const net = (x, cls) => `<g class="${cls}">${box(x, 14, 122, 68, "blue")}${box(x + 10, 26, 46, 44, "green")}${box(x + 66, 26, 46, 44, "green")}${dot(x + 24, 48, 6, "b")}${dot(x + 42, 48, 6, "b")}${dot(x + 89, 48, 8, "g")}</g>`;
        return `${net(40, "")}${flow("M176 48H238", "blue", 1.2)}${net(253, "build")}`;
    },
    // Des fichiers, convertis en colonnes, puis servis.
    synapse() {
        const file = (x, y) => `<path d="M${x} ${y}h20l9 9v27h-29z" class="f" stroke="var(--band)" stroke-width="3"/>`;
        return `${file(44, 14)}${file(62, 28)}${file(80, 42)}${flow("M130 48H168", "green", 1.2)}
${Array.from({ length: 6 }, (_, i) => `<rect x="${184 + i * 14}" y="18" width="9" height="60" rx="3" class="b beat" style="animation-delay:${r1(i * 0.25)}s"/>`).join("")}${flow("M282 48H314", "green", 1.2)}
${dot(350, 48, 26, "b")}${dot(350, 48, 16, "band")}${dot(350, 48, 8, "g live")}`;
    },
    // Une boucle qui parcourt la liste des fichiers.
    adf() {
        return `${[22, 40, 58, 76].map((y, i) => `<rect x="44" y="${y - 6}" width="86" height="11" rx="5.5" class="b beat" style="animation-delay:${r1(i * 0.65)}s"/>`).join("")}
${line("M148 48H176")}<circle cx="208" cy="48" r="30" fill="none" stroke="var(--faint)" stroke-width="2"/>${flow("M208 18a30 30 0 1 1-.1 0", "green", 1.3)}<path d="M200 36l18 12-18 12z" class="b"/>
${line("M240 48H268")}${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => dot(286 + c * 21, 27 + r * 21, 6, c < 5 ? "g pop" : "b", `animation-delay:${r1((r * 5 + c) * 0.2)}s`)).join("")).join("")}`;
    },
    // Bronze, argent, or.
    medallion() {
        const m = (x, r, n, cls) => `${dot(x, 48, r, cls)}${dot(x, 48, r - 5, "band")}${Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return dot(x + Math.cos(a) * (r - 14), 48 + Math.sin(a) * (r - 14), 3.4, cls); }).join("")}`;
        return `${flow("M36 48H72", "blue", 1.5)}${m(106, 28, 5, "f")}${flow("M144 48H172", "blue", 1.2)}${m(208, 32, 8, "b")}${flow("M250 48H276", "green", 0.9)}<g class="bob">${m(318, 36, 12, "g")}</g>`;
    },
    // Une loupe sur les notes des clients.
    olist() {
        const n = [4, 1, 2, 4, 6];
        return `${n.map((k, c) => Array.from({ length: 11 }, (_, i) => dot(112 + i * 18, 14 + c * 17, 5, i < k * 1.8 ? (c < 2 ? "a" : "b") : "f", i < k * 1.8 ? "" : "opacity:.35")).join("") + Array.from({ length: c + 1 }, (_, i) => dot(48 + i * 10, 14 + c * 17, 3, "g")).join("")).join("")}
<g class="lens"><circle cx="150" cy="40" r="24" fill="var(--ink)" fill-opacity=".08" stroke="var(--ink)" stroke-width="3.5"/><path d="M167 57l15 15" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/></g>`;
    },
    // Une demande en langage naturel, un graphique.
    powerbi() {
        return `${bubble(44, 20, 104, "var(--blue)")}${flow("M166 46H222", "green", 1.2)}${box(240, 12, 134, 72, "faint")}
${[26, 40, 32, 52, 46].map((h, i) => `<rect x="${256 + i * 22}" y="${76 - h}" width="14" height="${h}" rx="3" class="${i === 3 ? "g" : "b"} grow" style="animation-delay:${r1(i * 0.18)}s"/>`).join("")}`;
    },
    // Base et documents, reliés à l'assistant.
    mcp() {
        return `<path d="M44 24v44c0 5 12 9 28 9s28-4 28-9V24z" class="b"/><ellipse cx="72" cy="24" rx="28" ry="8" class="g"/>
<path d="M322 16h34l14 14v50h-48z" class="b"/><path d="M332 40h28M332 52h28M332 64h18" stroke="var(--on)" stroke-width="3" stroke-linecap="round"/>
${flow("M116 48H176", "green", 1.3)}${flow("M306 48H240", "green", 1.3)}${dot(208, 48, 26, "b")}<path d="M197 48h22M208 37v22" stroke="var(--on)" stroke-width="4" stroke-linecap="round"/><circle cx="208" cy="48" r="26" fill="none" stroke="var(--blue)" stroke-width="2" class="ping"/>`;
    },
    // Deux IA se renvoient la balle.
    pingpong() {
        return `<path d="M208 20V80" stroke="var(--faint)" stroke-width="2" stroke-dasharray="5 6"/>${line("M96 78H320")}
<g class="padl"><rect x="66" y="26" width="13" height="44" rx="6.5" class="b"/></g><g class="padr"><rect x="337" y="26" width="13" height="44" rx="6.5" class="g"/></g>
<circle r="8" fill="var(--ink)" class="ball" style="offset-path:path('M90 44Q208 -14 326 44')"/>`;
    },
    // Des fragments de documents ; les plus proches répondent.
    rag() {
        const hit = new Set([9, 16, 18, 25]);
        return `${Array.from({ length: 32 }, (_, i) => { const x = 42 + (i % 8) * 22, y = 17 + Math.floor(i / 8) * 18; return `<rect x="${x}" y="${y}" width="16" height="11" rx="3" class="${hit.has(i) ? "g beat" : "f"}"${hit.has(i) ? "" : ' opacity=".55"'}/>`; }).join("")}
${flow("M224 48H262", "green", 1.2)}${bubble(278, 22, 96, "var(--blue)")}`;
    },
    // La voix devient une ligne de texte.
    subtitle() {
        const rnd = random(4);
        return `${Array.from({ length: 34 }, (_, i) => { const h = 6 + Math.sin(i / 3) ** 2 * 26 * (0.5 + rnd()); return `<rect x="${74 + i * 8}" y="${r1(32 - h / 2)}" width="4.5" height="${r1(h)}" rx="2.2" class="b eq" style="animation-delay:${r1(-i * 0.13)}s"/>`; }).join("")}
<rect x="60" y="60" width="296" height="24" rx="8" fill="var(--ink)"/>${[[74, 46], [128, 30], [166, 62], [236, 38], [282, 58]].map(([x, w], i) => `<path d="M${x} 72H${x + w}" stroke="var(--bg)" stroke-width="6" stroke-linecap="round" class="word" style="animation-delay:${r1(i * 0.6)}s"/>`).join("")}`;
    },
    // L'analyse reste dans l'ordinateur.
    insight() {
        return `<rect x="132" y="10" width="152" height="66" rx="8" fill="var(--bg)" stroke="var(--blue)" stroke-width="3"/><path d="M112 82H304" stroke="var(--blue)" stroke-width="7" stroke-linecap="round"/>
${[18, 30, 24, 40, 34, 46].map((h, i) => `<rect x="${150 + i * 13}" y="${66 - h}" width="8" height="${h}" rx="2" class="b grow" style="animation-delay:${r1(i * 0.15)}s"/>`).join("")}
<g class="bob"><rect x="244" y="38" width="26" height="20" rx="4" class="g"/><path d="M249 38v-5a8 8 0 0 1 16 0v5" fill="none" stroke="var(--green)" stroke-width="3.5"/></g>`;
    },
    // Question, recherche, réponse.
    support() {
        return `<g class="say">${bubble(46, 16, 132, "var(--faint)")}</g>
<g class="say" style="animation-delay:1.2s"><path d="M238 30h122a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10h-4v11l-13-11H238a10 10 0 0 1-10-10V40a10 10 0 0 1 10-10z" class="b"/><path d="M244 46h108M244 60h72" stroke="var(--on)" stroke-width="5" stroke-linecap="round"/></g>`;
    },
    // Un tracé médical et ses valeurs.
    health() {
        const d = "M36 52H112l10-12 10 12h14l9 12 14-52 14 66 10-26h26l12-14 14 14h20l9 12 14-46 13 58 9-24H380";
        return `<path d="${d}" fill="none" stroke="var(--faint)" stroke-width="3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="var(--alert)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" pathLength="1" class="trace"/>`;
    },
    // Des agents autour d'un même marché.
    trader() {
        const a = [[62, 24], [62, 72], [128, 48], [288, 48], [354, 24], [354, 72]];
        return `${line("M62 24L128 48L62 72M354 24L288 48L354 72")}<path d="M150 66l22-14 18 9 22-30 20 14 34-26" fill="none" stroke="var(--green)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1" class="trace"/>
${a.map(([x, y], i) => dot(x, y, 9, "b beat", `animation-delay:${r1(i * 0.4)}s`)).join("")}`;
    },
    // Une étagère de flacons.
    perfume() {
        return `${line("M36 84H380")}${[[58, 40, "b"], [112, 50, "g"], [166, 34, "b"], [220, 56, "a"], [274, 42, "b"], [328, 48, "g"]].map(([x, h, c], i) => `<g class="bob" style="animation-delay:${r1(-i * 0.5)}s"><rect x="${x + 9}" y="${72 - h}" width="14" height="8" rx="2" fill="var(--ink)"/><rect x="${x}" y="${82 - h}" width="32" height="${h - 2}" rx="6" class="${c}"/><rect x="${x + 6}" y="${82 - h * 0.62}" width="20" height="${r1(h * 0.32)}" rx="2" fill="var(--bg)" opacity=".8"/></g>`).join("")}`;
    },
    // Des valeurs dispersées, recentrées en cloche.
    prelab() {
        const rnd = random(13);
        return `${line("M36 84H380")}${Array.from({ length: 21 }, (_, c) => { const n = Math.max(1, Math.round(6 * Math.exp(-(((c - 10) / 5) ** 2)))); return Array.from({ length: n }, (_, k) => `<circle cx="${68 + c * 14}" cy="${77 - k * 12}" r="5" class="${Math.abs(c - 10) > 8 ? "a" : "b"} settle" style="--sx:${r1((rnd() - 0.5) * 120)}px;--sy:${r1(-rnd() * 30)}px"/>`).join(""); }).join("")}`;
    },
    // Un burger qui s'assemble.
    burger() {
        const layer = (y, h, fill, i, rx = 5, w = 124) => `<rect x="${208 - w / 2}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" class="drop" style="animation-delay:${r1(i * 0.25)}s"/>`;
        return `${layer(72, 13, "#d99a4e", 0, 6)}${layer(60, 10, "#8a4b32", 1)}${layer(51, 7, "#f2c14b", 2, 2, 132)}${layer(42, 7, "#4fae6a", 3, 3.5, 136)}
<g class="drop" style="animation-delay:1s"><path d="M146 40c0-20 26-30 62-30s62 10 62 30z" fill="#d99a4e"/>${[[180, 24], [204, 18], [230, 25], [214, 30]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.4" fill="#fbe7c2"/>`).join("")}</g>
${[56, 84, 332, 360].map((x, i) => dot(x, 48 + (i % 2) * 14, 7, i % 2 ? "b" : "g", "")).join("")}`;
    },
    // Le dossier médical d'un élève.
    school() {
        return `<g class="live"><rect x="58" y="36" width="60" height="24" rx="6" class="a"/><rect x="76" y="18" width="24" height="60" rx="6" class="a"/></g>
${[22, 42, 62].map((y, i) => `${dot(160, y + 6, 7, "b")}<rect x="178" y="${y}" width="${[170, 130, 150][i]}" height="12" rx="6" class="f" opacity=".5"/><rect x="178" y="${y}" width="${[170, 130, 150][i]}" height="12" rx="6" class="b fillx" style="animation-delay:${r1(i * 0.4)}s"/>`).join("")}`;
    },
    // Une fenêtre, des cours, un quiz.
    desktop() {
        return `${box(96, 10, 224, 76, "blue")}<path d="M96 26H320" stroke="var(--blue)" stroke-width="2"/>${[108, 119, 130].map((x, i) => dot(x, 18, 3.5, ["a", "g", "b"][i])).join("")}
${[38, 54, 70].map((y, i) => `<rect x="112" y="${y - 6}" width="12" height="12" rx="3" class="g pop" style="animation-delay:${r1(0.4 + i * 0.7)}s"/><path d="M134 ${y}H${[220, 200, 212][i]}" stroke="var(--faint)" stroke-width="6" stroke-linecap="round"/>`).join("")}
<path d="M272 40v36c-8-6-18-6-28-3V37c10-3 20-3 28 3zm0 0c8-6 18-6 28-3v36c-10-3-20-3-28 3" class="b" stroke="var(--bg)" stroke-width="2"/>`;
    },
    // Une action de jeu, de passe en passe.
    botola() {
        const pass = "M76 66L142 28L206 62L268 26L352 48";
        return `<rect x="40" y="10" width="336" height="76" rx="6" fill="none" stroke="var(--green)" stroke-width="2.5"/><path d="M208 10V86M40 30H70V66H40M376 30H346V66H376" fill="none" stroke="var(--green)" stroke-width="2.5"/><circle cx="208" cy="48" r="17" fill="none" stroke="var(--green)" stroke-width="2.5"/>
<path d="${pass}" fill="none" stroke="var(--faint)" stroke-width="2" stroke-dasharray="4 6"/>${[[76, 66], [142, 28], [206, 62], [268, 26]].map(([x, y]) => dot(x, y, 8, "b")).join("")}<circle r="5.5" fill="var(--ink)" class="trip" style="offset-path:path('${pass}')"/>`;
    }
};

const CARD_CSS = `.band{fill:var(--band)}.soft{opacity:.55}.mark{fill:none;stroke:var(--on);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.live{animation:live 2.4s ease-in-out infinite}@keyframes live{50%{opacity:.45}}
.flow{fill:none;stroke-width:8;stroke-linecap:round;stroke-dasharray:0 22;animation:flow 1.2s linear infinite}@keyframes flow{to{stroke-dashoffset:-22}}
.eq{transform-box:fill-box;transform-origin:center;animation:eq 1.5s ease-in-out infinite alternate}@keyframes eq{to{transform:scaleY(.3)}}
.bob{animation:bob 3.4s ease-in-out infinite alternate}@keyframes bob{to{transform:translateY(-5px)}}
.trip{offset-rotate:0deg;offset-distance:60%;animation:trip 6s ease-in-out infinite}@keyframes trip{0%{offset-distance:0%}85%,100%{offset-distance:100%}}
.drift{animation:drift 8s linear infinite}@keyframes drift{to{transform:translateX(60px)}}
.build{animation:build 7s ease-in-out infinite}@keyframes build{0%,8%{opacity:.12}30%,90%{opacity:1}100%{opacity:.12}}
.pop{transform-box:fill-box;transform-origin:center;animation:pop 6s ease-out infinite backwards}@keyframes pop{0%{transform:scale(0)}8%,92%{transform:none}100%{transform:scale(0)}}
.lens{transform:translate(60px,4px);animation:lens 8s ease-in-out infinite alternate}@keyframes lens{0%{transform:translate(-12px,-6px)}50%{transform:translate(70px,8px)}100%{transform:translate(124px,-10px)}}
.grow{transform-box:fill-box;transform-origin:50% 100%;animation:grow 2.6s ease-in-out infinite alternate}@keyframes grow{from{transform:scaleY(.35)}}
.ping{transform-box:fill-box;transform-origin:center;animation:ping 2.6s ease-out infinite}@keyframes ping{to{transform:scale(1.5);opacity:0}}
.ball{offset-rotate:0deg;offset-distance:30%;animation:ball 1.5s ease-in-out infinite alternate}@keyframes ball{0%{offset-distance:0%}100%{offset-distance:100%}}
.padl,.padr{animation:pad 1.5s ease-in-out infinite alternate}.padr{animation-direction:alternate-reverse}@keyframes pad{from{transform:translateY(-3px)}to{transform:translateY(9px)}}
.word{animation:word 6s ease-out infinite backwards}@keyframes word{0%{opacity:0}5%,88%{opacity:1}94%,100%{opacity:0}}
.say{animation:say 6s ease-out infinite backwards}@keyframes say{0%{opacity:0;transform:translateY(8px)}7%,90%{opacity:1;transform:none}97%,100%{opacity:0}}
.trace{stroke-dasharray:1;animation:trace 5s ease-in-out infinite}@keyframes trace{0%{stroke-dashoffset:1}70%,92%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
.settle{animation:settle 7s cubic-bezier(.4,0,.2,1) infinite}@keyframes settle{0%,12%{transform:translate(var(--sx),var(--sy))}42%,88%{transform:none}100%{transform:translate(var(--sx),var(--sy))}}
.drop{animation:drop 6s cubic-bezier(.3,1.3,.5,1) infinite backwards}@keyframes drop{0%{transform:translateY(-70px);opacity:0}9%,90%{transform:none;opacity:1}97%,100%{opacity:0}}
.fillx{transform-box:fill-box;transform-origin:0 50%;animation:fillx 5s ease-in-out infinite}@keyframes fillx{0%{transform:scaleX(0)}45%,90%{transform:none}100%{transform:scaleX(0)}}
.beat{animation:beat 2.6s ease-in-out infinite}@keyframes beat{50%{opacity:.25}}
.spin{animation:spin 40s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
.scan{animation:scan 7s ease-in-out infinite;transform:translate(176px)}@keyframes scan{0%{transform:none}55%,92%{transform:translate(176px)}100%{transform:none}}
.run{opacity:0;animation:run 5.4s linear infinite}@keyframes run{0%{transform:none;opacity:0}8%{opacity:1}92%{opacity:1}100%{transform:translate(366px);opacity:0}}
.q1,.q2{opacity:0;offset-rotate:0deg;animation:q 6s ease-in-out infinite}
.q1{offset-path:path("M132 48H200C240 48 240 27 292 27")}.q2{offset-path:path("M132 48H200C240 48 240 69 292 69");animation-delay:3s}
@keyframes q{0%{offset-distance:0%;opacity:0}4%{opacity:1}36%{opacity:1}40%,100%{offset-distance:100%;opacity:0}}
.fillup{stroke-dasharray:1;animation:fillup 9s linear infinite}@keyframes fillup{0%{stroke-dashoffset:1}40%,100%{stroke-dashoffset:0}}
.step{animation:step 9s ease-out infinite backwards}@keyframes step{0%{opacity:0}4%,56%{opacity:1}60%,100%{opacity:0}}`;

// Chaque image n'embarque que les animations dont son dessin se sert.
const cssFor = (body) => CARD_CSS.split("\n").filter((rule) => {
    const names = [...rule.split("{")[0].matchAll(/\.([a-z0-9]+)/g)].map((m) => m[1]);
    return rule.startsWith(".band") || rule.startsWith("@") || names.some((n) => new RegExp(`class="[^"]*\\b${n}\\b`).test(body));
}).join("\n");

// Une carte par projet. `id` est l'identifiant du projet dans le portfolio.
// Sans dépôt public (repo absent), la carte ouvre l'étude de cas du portfolio.
const LOGIN = "amine-LabsCraft";
export const projectUrl = ({ id, repo }) =>
    repo ? `https://github.com/${LOGIN}/${repo}` : `https://amine-aitali-5752.netlify.app/project.html?id=${id}`;

const c = (group, id, motif, title, line1, line2, stack, repo, featured = false) =>
    ({ group, id, motif, title, lines: [line1, line2], stack, repo, featured });
export const CARDS = [
    c("data", "aws-jenkins-pipeline", "sunops", "SunOps", "Jenkins compare deux versions du pipeline et", "bloque le déploiement si les chiffres dérivent.", "Spark, dbt, Airflow, Terraform, AWS", "AWS-Jenkins-Pipeline", true),
    c("ai", "fraud-telecom", "telecom", "TelecomGuard", "Détecte la fraude sur les appels, les SMS et le", "mobile money, sur données synthétiques.", "PyTorch, GraphSAGE, Kafka, FastAPI", "telecom-fraud-detection", true),
    c("data", "walmart-streaming-flow", "walmart", "Walmart Streaming Flow", "Des ventes simulées en continu, rangées chaque", "heure en étoile et contrôlées par 151 tests.", "PostgreSQL, Databricks, dbt, Power BI", "Walmart_streaming_Flow", true),
    c("ai", "ai-data-agent", "agent", "AI Data Agent", "Une question en français part vers l’agent SQL", "ou ETL, sans écriture SQL autorisée.", "LangGraph, LangChain, PostgreSQL", "AI-Data-Agent", true),
    c("ai", "brainscan", "brain", "BrainScan AI", "Classe des IRM cérébrales et montre où le", "modèle regarde : 98,96 % sur 1 054 images.", "PyTorch, Grad-CAM, FastAPI, Docker", "CNN_DETECTION_BRAIN_TUMOR_MRI", true),
    c("software", "stageensa", "stage", "StageENSA", "Suit chaque stage de l’école, avec un assistant", "qui répond à partir du règlement.", "Java, Spring Boot, React, MySQL", "Gestion_Stage_JEE_", true),

    c("data", "spotify-pipeline", "spotify", "Spotify Data Pipeline", "Des données d’écoute chargées en incrémental,", "nettoyées puis historisées dans Databricks.", "Azure Data Factory, Databricks, PySpark", "spotify-data-pipeline"),
    c("data", "uber-streaming", "uber", "Uber Real-Time", "Chaque réservation crée une course simulée,", "traitée en continu par PySpark.", "Azure Event Hubs, PySpark, FastAPI", "Uber_data_Engineering-Streaming"),
    c("data", "kafka-hdfs", "kafka", "Kafka vers HDFS", "100 000 événements écrits dans HDFS, sur neuf", "conteneurs déployés sur AWS.", "Kafka, Hadoop HDFS, Docker, AWS EC2", "realtime-kafka-hdfs-pipeline"),
    c("data", "cryptopulse", "crypto", "CryptoPulse ETL", "Le flux de Binance réduit en bougies à la", "minute, puis restitué dans Power BI.", "WebSocket, MySQL, MongoDB, Power BI", "Streaming-CryptoPulse-ETL"),
    c("data", "walmart-lakehouse", "medallion", "Walmart Lakehouse", "Les changements de PostgreSQL passent par", "Bronze, Silver et Gold, testés par dbt.", "Databricks, Delta Lake, dbt, Airflow", "Walmart_Data_Engineering"),
    c("data", "lotguard", "lotguard", "LotGuard", "Un contrat YAML décide si un lot de commandes", "peut entrer dans l’entrepôt de données.", "Python, JSON Schema, pytest", "lotguard"),
    c("data", "multimarket", "multimarket", "MultiMarket", "Trois canaux de vente simulés, des commandes", "contrôlées puis analysées dans MongoDB.", "Python, MongoDB, Power BI, DAX", "MultiSource_NoSQL", true),
    c("data", "ssis-pipelines", "ssis", "SQL Server BI", "Sept packages SSIS alimentent un entrepôt,", "puis un cube OLAP interrogé en MDX.", "SSIS, SSAS, SQL Server, T-SQL", "Microsoft_SSIS_Peplines"),
    c("data", "olist-audit", "olist", "Olist E-commerce Audit", "Audit de 99 441 commandes brésiliennes pour", "améliorer la satisfaction des clients.", "Python, pandas, Matplotlib, Seaborn", "olist-ecommerce-data-audit"),
    c("data", "lakebase", "lakebase", "Databricks Lakebase", "Une base PostgreSQL pour les applications, dont", "le Lakehouse lit directement les données.", "Databricks, PostgreSQL, Unity Catalog"),
    c("data", "terraform-azure", "terraform", "AWS vers Azure en Terraform", "Une architecture réseau AWS reconstruite sur", "Azure, entièrement décrite en code.", "Terraform, Azure, VNet, NAT Gateway"),
    c("data", "synapse-lakehouse", "synapse", "Lakehouse Azure Synapse", "Les fichiers sont lus sur place, convertis en", "Parquet, puis chargés dans un pool dédié.", "Azure Synapse, Parquet, T-SQL"),
    c("data", "adf-pipeline", "adf", "Pipeline Azure Data Factory", "Un pipeline piloté par les métadonnées, qui", "parcourt et transforme les fichiers du lac.", "Azure Data Factory, ADLS Gen2"),

    c("ai", "mcp-rag-server", "mcp", "MCP RAG Server", "Claude Desktop interroge une base SQLite et", "des documents internes, sans cloud.", "MCP, FAISS, SQLite, Pydantic", "MCP-RAG-Server", true),
    c("ai", "rag-agentic", "rag", "Agentic RAG", "On importe ses documents, puis on discute avec", "un modèle qui y cherche le contexte.", "React, FastAPI, Supabase, pgvector", "agentic-rag"),
    c("ai", "pingpong-ai", "pingpong", "Ping-pong Claude et ChatGPT", "Une IA écrit les consignes et vérifie, l’autre", "code, jusqu’à ce que le travail soit fini.", "Python, Claude Code, Codex CLI", "PingPong-GPT-CLAUDE"),
    c("ai", "powerbi-mcp", "powerbi", "Power BI et Claude", "Claude lit la structure des données, propose", "des KPI et écrit les mesures DAX.", "MCP, Power BI, DAX, Node.js"),
    c("ai", "insightlens", "insight", "InsightLens", "Analyse ses fichiers avec une IA locale : les", "données ne quittent jamais le poste.", "JavaScript, Ollama, Llama 3.2", "insightlens"),
    c("ai", "streaming-subtitle", "subtitle", "Diffusion Subtitle", "La parole captée dans le navigateur devient", "des sous-titres ou une traduction en direct.", "Next.js, React, TypeScript", "Streaming_Subtitle"),
    c("ai", "customer-support", "support", "Customer Support RAG", "Un chatbot qui cherche d’abord dans la FAQ", "avant de répondre au client.", "LangChain, FAISS, OpenAI", "customer-support-ai"),
    c("ai", "health-analysis", "health", "Analyseur de bilan sanguin", "Repère les valeurs anormales, puis propose un", "plan alimentaire de cuisine marocaine.", "LangChain, Groq, Llama 3.3, Streamlit", "health_analysis"),
    c("ai", "ai-trader", "trader", "AI-Trader, exploration", "Étude du projet open source de HKUDS, où des", "agents publient et débattent des signaux.", "Python, agents IA", "ai-trader"),

    c("software", "perfume-vmax", "perfume", "VMAX Parfums", "Une boutique de 22 parfums sans framework,", "avec compte Google et paiement Stripe.", "JavaScript, Node.js, SQLite, Stripe", "PERFUME_VMAX"),
    c("software", "botola-pro", "botola", "Botola Pro", "Gère le championnat marocain : équipes,", "transferts, matchs simulés et classement.", "Python, Flask, SQLite", "web_botola"),
    c("software", "burger-queen", "burger", "Burger Queen", "Une application de restauration rapide pour", "Android et iOS, du menu aux offres.", "Flutter, Dart, Material 3", "Application-mobile-de-restauration"),
    c("software", "data-preprocessing-lab", "prelab", "Data Preprocessing Lab", "Trois outils web pour voir l’effet du nettoyage", "et de la normalisation sur ses données.", "JavaScript, HTML, CSS, Chart.js", "ClearEtNet"),
    c("software", "medischool", "school", "MediSchool", "L’infirmerie scolaire numérisée : dossiers,", "consultations, vaccins et ordonnances.", "Python, Flask, MySQL", "Medischool"),
    c("software", "medischool-desktop", "desktop", "MediSchool Desktop", "Aide les étudiants en médecine à organiser", "leurs cours, leurs quiz et leurs ressources.", "Python, PyQt, SQLite", "Medischool_app")
];

export const card = ({ motif, title, lines, stack }) => svg(415, 218, `${title}. ${lines.join(" ")} ${stack}.`, cssFor(motifs[motif]()), `
<path d="M1 97V15A14 14 0 0 1 15 1H400A14 14 0 0 1 414 15V97Z" fill="var(--band)"/>
${motifs[motif]()}
${text(22, 130, 22, title, "d")}
${lines.map((l, i) => text(22, 155 + i * 20, 15.5, l)).join("")}
${text(22, 203, 14, stack, "i", 'font-weight="550"')}`);
