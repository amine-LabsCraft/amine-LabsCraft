// Base graphique partagée : polices, couleurs et petites fonctions de dessin.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

const font = (file) => readFileSync(join(HERE, "fonts", file)).toString("base64");
const FONT_TITLE = `@font-face{font-family:B;src:url(data:font/woff2;base64,${font("bricolage.woff2")}) format("woff2")}`;
const FONT_TEXT = `@font-face{font-family:I;font-weight:400 650;src:url(data:font/woff2;base64,${font("instrument.woff2")}) format("woff2")}`;

// Couleurs du portfolio. Chaque image porte son propre fond : elle reste lisible quel que soit le thème.
const BASE = `svg{--bg:#f6f9fe;--band:#e6eefc;--line:#d3deec;--ink:#101c35;--muted:#4b5a72;--faint:#a9b9d0;--blue:#245bee;--green:#08774c;--alert:#d2452d;--on:#fff}
@media(prefers-color-scheme:dark){svg{--bg:#0b1320;--band:#14233b;--line:#22324a;--ink:#e6edf6;--muted:#9fb0c6;--faint:#4a6080;--blue:#7b9bff;--green:#74e7b4;--alert:#ff8a6b;--on:#0b1320}}
text{font-family:I,"Segoe UI",system-ui,sans-serif;fill:var(--muted)}
.d{font-family:B,I,"Segoe UI",system-ui,sans-serif;fill:var(--ink);letter-spacing:-.02em}
.i{fill:var(--ink)}.b{fill:var(--blue)}.g{fill:var(--green)}.f{fill:var(--faint)}.a{fill:var(--alert)}
.l{stroke:var(--faint);fill:none;stroke-width:1.5}`;
const STILL = `@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
export const r1 = (n) => Math.round(n * 10) / 10;
export const svg = (w, h, title, css, body, { panel = true } = {}) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title).replace(/"/g, "&quot;")}">
<style>${FONT_TEXT}
${body.includes('class="d"') ? FONT_TITLE : ""}
${BASE}
${css}
${STILL}</style>
${panel ? `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="var(--bg)" stroke="var(--line)"/>` : ""}
${body}
</svg>\n`;
export const text = (x, y, size, content, cls = "", extra = "") =>
    `<text x="${x}" y="${y}" font-size="${size}"${cls ? ` class="${cls}"` : ""}${extra ? " " + extra : ""}>${esc(content)}</text>`;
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
