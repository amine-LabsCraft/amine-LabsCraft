// Base graphique partagée : polices, couleurs et petites fonctions de dessin.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

// Tracé des lettres : B titres, R texte, S texte appuyé. Voir fonts/extract.py.
const FACES = JSON.parse(readFileSync(join(HERE, "fonts", "glyphs.json"), "utf8"));

// Couleurs du portfolio. Chaque image porte son propre fond : elle reste lisible quel que soit le thème.
const BASE = `svg{--bg:#f6f9fe;--band:#e6eefc;--line:#d3deec;--ink:#101c35;--muted:#4b5a72;--faint:#a9b9d0;--blue:#245bee;--green:#08774c;--alert:#d2452d;--on:#fff}
@media(prefers-color-scheme:dark){svg{--bg:#0b1320;--band:#14233b;--line:#22324a;--ink:#e6edf6;--muted:#9fb0c6;--faint:#4a6080;--blue:#7b9bff;--green:#74e7b4;--alert:#ff8a6b;--on:#0b1320}}
.x{fill:var(--muted)}.d,.i{fill:var(--ink)}.b{fill:var(--blue)}.g{fill:var(--green)}.f{fill:var(--faint)}.a{fill:var(--alert)}
.l{stroke:var(--faint);fill:none;stroke-width:1.5}`;
const STILL = `@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
export const r1 = (n) => Math.round(n * 10) / 10;
export const svg = (w, h, title, css, body, { panel = true } = {}) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title).replace(/"/g, "&quot;")}">
<style>${BASE}
${css}
${STILL}</style>
${letters(body)}
${panel ? `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="var(--bg)" stroke="var(--line)"/>` : ""}
${body}
</svg>\n`;

// Une image ne charge pas de police externe, et une police embarquée pèse 40 Ko : le texte est
// donc dessiné, et chaque image ne contient que le tracé des lettres dont elle se sert.
const letters = (body) => `<defs>${[...new Set(body.match(/#[BRS]\d+(?=")/g))].sort().map((ref) =>
    `<path id="${ref.slice(1)}" d="${FACES[ref[1]].glyphs[String.fromCharCode(ref.slice(2))][1]}"/>`).join("")}</defs>`;

export function text(x, y, size, content, cls = "", extra = "") {
    const title = cls === "d", weight = Number(/font-weight="(\d+)"/.exec(extra)?.[1] ?? 400);
    const face = title ? "B" : weight >= 500 ? "S" : "R", { glyphs, kern } = FACES[face];
    let advance = 0, uses = "", previous = "";
    for (const char of String(content)) {
        if (!glyphs[char]) throw new Error(`Lettre « ${char} » absente de glyphs.json : relancer extract.py`);
        advance += kern[previous + char] ?? 0;
        if (glyphs[char][1]) uses += `<use href="#${face}${char.charCodeAt(0)}" x="${advance}"/>`;
        advance += glyphs[char][0] - (title ? 20 : 0);
        previous = char;
    }
    const scale = size / 1000, shift = { middle: 0.5, end: 1 }[/text-anchor="(\w+)"/.exec(extra)?.[1]] ?? 0;
    const style = /style="[^"]*"/.exec(extra)?.[0];
    // La classe « date » masque la grille derrière le texte.
    if (cls === "date") uses = `<rect x="-300" y="-850" width="${advance + 600}" height="1150" fill="var(--bg)"/>${uses}`;
    return `<g class="x${cls ? ` ${cls}` : ""}" transform="translate(${r1(x - advance * scale * shift)} ${r1(y)})scale(${scale})"${style ? ` ${style}` : ""}>${uses}</g>`;
}
export const dot = (x, y, r, cls, style = "") =>
    `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" class="${cls}"${style ? ` style="${style}"` : ""}/>`;
export const LOGO = `<path d="M0 34 16 2h8l-16 32zm13 0L29 2h6l15 32h-9L32 14 22 34z"/><path d="M27 34l5-10 5 10z"/>`;

// Hasard reproductible : deux exécutions avec les mêmes données donnent la même image.
export function random(seed) {
    return () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 2 ** 32;
    };
}
