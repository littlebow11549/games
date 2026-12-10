"""Build the Traditional Chinese spirit supplement from its art records and original PNGs."""
from collections import defaultdict
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED

import fitz
from PIL import Image

from build_visual_book import Book, cjk_font, color, contain

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "artbook/downloads"
RECORD = ROOT / "assets/records/endless_war_spirit_expansion.json"
FONT_DIR = Path("/usr/share/fonts/opentype/noto")
BG = "#111A28"
PLATE = "#182536"
LIGHT = "#F1F5F5"
MUTE = "#BBCAD3"
RULE = "#39495A"
GROUPS = {
    "federal": ("聯邦菁英", "FEDERATION ELITE", "#FFAE78"),
    "reserve": ("未來可操作角色備選", "PLAYABLE RESERVE", "#7EE5D0"),
}


class Appendix:
    # The shared book helpers produce the same TC typography and selectable text.
    draw_text = Book.draw_text
    width = Book.width
    line = Book.line
    fill_rect = Book.fill_rect
    paragraph = Book.paragraph
    wrapped_lines = Book.wrapped_lines

    def __init__(self, data):
        self.doc = fitz.open()
        self.toc = []
        self.links = []
        pool = json.dumps(data, ensure_ascii=False) + Path(__file__).read_text()
        self.buffers = {k: cjk_font(FONT_DIR / f"NotoSansCJK-{v}.ttc", pool)
                        for k, v in (("R", "Regular"), ("B", "Bold"))}
        self.fonts = {k: fitz.Font(fontbuffer=v) for k, v in self.buffers.items()}

    def new(self, title):
        self.page = self.doc.new_page(width=960, height=620)
        self.page_number = self.page.number + 1
        self.toc.append([1, title, self.page_number])
        for name, buf in self.buffers.items():
            self.page.insert_font(fontname=name, fontbuffer=buf)
        self.fill_rect((0, 0, 960, 620), BG)

    def figure(self, path, box, bg):
        with Image.open(path) as raw:
            rgba = raw.convert("RGBA")
            bounds = rgba.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox()
            art = rgba.crop(bounds)
            dest = contain(art.size, box)
            art.thumbnail((int(dest.width * 2) + 1, int(dest.height * 2) + 1))
            flat = Image.new("RGB", art.size, bg)
            flat.paste(art, mask=art.getchannel("A"))
            stream = BytesIO()
            flat.save(stream, "JPEG", quality=94, subsampling=0)
            self.page.insert_image(dest, stream=stream.getvalue())

    def index(self, group, entries):
        zh, en, accent = GROUPS[group]
        self.new(zh)
        self.draw_text(29, 30, "無盡之戰   /   山海精靈增補圖鑑", 13, MUTE)
        self.draw_text(28, 81, zh, 39, LIGHT, "B")
        self.draw_text(30, 107, en, 13, accent, "B")
        with ZipFile(OUT / "bifang-centered-v6.zip") as logos:
            self.figure(BytesIO(logos.read("wordmark-zh.png")), (783, 12, 930, 109), BG)
        for idx, entry in enumerate(entries):
            x, y = 28 + 228 * (idx % 4), 124 + 231 * (idx // 4)
            self.fill_rect((x, y, x + 218, y + 218), PLATE)
            self.figure(ROOT / entry["file"], (x + 12, y + 10, x + 206, y + 146), PLATE)
            self.line(x + 12, y + 156, x + 206, y + 156, RULE, .65)
            self.draw_text(x + 12, y + 183, entry["name"], 22, LIGHT, "B")
            self.draw_text(x + 204, y + 181, entry["id"], 12, accent, "B", "right")
            self.draw_text(x + 12, y + 205, entry["role"] + "  /  " + entry["skill"], 12, MUTE)
            self.links.append((self.page.number, (x, y, x + 218, y + 218), 2 + entry["order"]))
        self.draw_text(29, 604, "點選精靈可閱讀完整設定", 12, MUTE)

    def entry(self, e):
        zh, en, accent = GROUPS[e["group"]]
        self.new(e["name"] + "  /  " + e["role"])
        self.fill_rect((0, 0, 484, 620), PLATE)
        self.draw_text(30, 38, en, 15, accent, "B")
        self.draw_text(456, 38, e["id"], 16, MUTE, "B", "right")
        self.figure(ROOT / e["file"], (20, 65, 464, 505), PLATE)
        self.line(30, 539, 453, 539, RULE)
        self.draw_text(30, 573, e["role"], 23, LIGHT, "B")
        self.draw_text(30, 598, zh + "   /   掌上隨行型", 13, MUTE)
        self.draw_text(514, 56, "無盡之戰   /   山海精靈增補圖鑑", 13, MUTE)
        self.draw_text(512, 122, e["name"], 52, LIGHT, "B")
        self.line(514, 145, 930, 145, RULE)
        # Flow short groups continuously rather than leaving empty panels.
        y = 180
        for label, value in (
            ("原典   /   " + e["chapter"], e["lore"]),
            ("精靈造型", e["design"]),
            ("搭檔能力   /   " + e["skill"], e["ability"]),
            ("待機與同步動作", e["animation"]),
        ):
            self.draw_text(514, y, label, 16, accent, "B")
            y = self.paragraph((514, y + 9, 929, 555), value, 16, 24, LIGHT) + 18
        self.line(514, 565, 930, 565, RULE)
        self.draw_text(514, 597, "返回分組總覽", 13, MUTE)
        self.draw_text(930, 597, f"{self.page_number:02d} / 18", 13, MUTE, "R", "right")
        self.links.append((self.page.number, (508, 571, 635, 608),
                           0 if e["group"] == "federal" else 1))

    def save(self):
        for current, rect, dest in self.links:
            self.doc[current].insert_link({"kind": fitz.LINK_GOTO, "from": fitz.Rect(rect),
                                          "page": dest, "to": fitz.Point(0, 0)})
        self.doc.set_toc(self.toc)
        self.doc.set_metadata({"title": "無盡之戰｜山海精靈增補圖鑑", "subject": "聯邦菁英與未來可操作角色備選"})
        self.doc.save(OUT / "spirit-expansion.pdf", deflate=True, garbage=3)
        for i, group in enumerate(GROUPS):
            self.doc[i].get_pixmap(matrix=fitz.Matrix(1.7, 1.7)).save(OUT / f"spirit-{group}.png")


def main():
    data = json.loads(RECORD.read_text())
    book = Appendix(data)
    grouped = defaultdict(list)
    for entry in data["spirits"]:
        grouped[entry["group"]].append(entry)
    for group, entries in grouped.items():
        book.index(group, entries)
    for entry in data["spirits"]:
        book.entry(entry)
    book.save()
    with ZipFile(OUT / "spirit-expansion.zip", "w", ZIP_STORED) as z:
        z.write(RECORD, "spirits.json")
        for entry in data["spirits"]:
            z.write(ROOT / entry["file"], entry["file"])
        z.write(OUT / "spirit-expansion.pdf", "spirit-expansion.pdf")


if __name__ == "__main__":
    main()
