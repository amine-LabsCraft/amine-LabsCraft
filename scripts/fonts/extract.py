"""Extrait le tracé des lettres dans glyphs.json. À relancer seulement pour changer de police.

    pip install fonttools brotli uharfbuzz
    python scripts/fonts/extract.py <dossier « fonts » du dépôt Mon-Portfolio>
"""
import io, json, sys
from pathlib import Path
import uharfbuzz as hb
from fontTools.misc.transform import Scale
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

CHARS = [chr(c) for c in range(0x20, 0x7F)] + list("«»ÀÇÉÊàâçèéêëîïôùûœ’…\u00a0\u202f")
FACES = {"B": ("bricolage-grotesque.woff2", 680), "R": ("instrument-sans.woff2", 400), "S": ("instrument-sans.woff2", 600)}
source, out = Path(sys.argv[1]), {}
for face, (file, weight) in FACES.items():
    font = instantiateVariableFont(TTFont(source / file), {"wght": weight})
    font.flavor = None
    data = io.BytesIO()
    font.save(data)
    shaper = hb.Font(hb.Face(data.getvalue()))
    scale, cmap, glyphs = 1000 / font["head"].unitsPerEm, font.getBestCmap(), font.getGlyphSet()

    def width(text):
        buffer = hb.Buffer()
        buffer.add_str(text)
        buffer.guess_segment_properties()
        hb.shape(shaper, buffer, {"liga": False, "calt": False})
        return sum(p.x_advance for p in buffer.glyph_positions) * scale

    table, single = {}, {}
    for char in CHARS:
        name = cmap.get(ord(char)) or cmap[0x20]
        pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v)))
        glyphs[name].draw(TransformPen(pen, Scale(scale, -scale)))
        single[char] = width(char if ord(char) in cmap else " ")
        table[char] = [round(single[char]), pen.getCommands()]
    known = [c for c in CHARS if ord(c) in cmap]
    kern = {}
    for a in known:
        for b in known:
            delta = round(width(a + b) - single[a] - single[b])
            if abs(delta) >= 3:
                kern[a + b] = delta
    out[face] = {"glyphs": table, "kern": kern}
target = Path(__file__).with_name("glyphs.json")
target.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
print({k: (len(v["glyphs"]), len(v["kern"])) for k, v in out.items()}, target.stat().st_size // 1024, "Ko")
