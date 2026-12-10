"""Build the searchable, lossless 24-entry Endless War character book.

Run python 03_endless_war/artbook/build_character_dossiers.py from a checkout.
Requires PyMuPDF, Pillow, fonttools and Noto Sans CJK Regular/Bold TTCs.
"""

import argparse
import hashlib
import json
import os
import re
import struct
from datetime import UTC, datetime
from io import BytesIO
from pathlib import Path

import fitz
from build_visual_book import Book, cjk_font, contain
from PIL import Image

HERE = Path(__file__).resolve().parent
WIDTH, HEIGHT = 1080, 768
PAPER, INK, BODY, MUTED, RULE = "#F5F7F7", "#152C39", "#263D48", "#526B77", "#B9CAD0"
GOLD, DARK, LIGHT = "#E5BB78", "#132735", "#E3EEEE"
ACCENTS = {"主要角色與形態": "#87552F", "配角與群像": "#216B72", "古神與真身": "#73516F"}
FIELDS = (
    ("identity", "身分", "IDENTITY"),
    ("personality", "性格", "TEMPERAMENT"),
    ("drive", "行動動機", "MOTIVATION"),
    ("ties", "人物關係", "RELATIONSHIPS"),
    ("arc", "劇情軌跡", "STORY"),
    ("visual", "造型辨識", "APPEARANCE"),
    ("spirit", "山海異獸精靈", "SPIRIT"),
    ("performance", "演出指引", "PERFORMANCE"),
)
TITLE = "全角色人物設定冊"
TOC_TITLES = ("主要角色與形態", "配角、群像與古神")
EXPECTED_IDS = [f"char{n:02}" for n in range(1, 11)] + [f"cast{n:02}" for n in range(1, 15)]


def add_rgb_png(page, path, box):
    """Embed the source PNG's prediction-filtered IDAT stream directly into the PDF."""
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"Expected a PNG image: {path}")
    width, height, bits, kind, encoding, filtering, interlaced = struct.unpack(
        ">IIBBBBB", data[16:29]
    )
    rect = contain((width, height), box)
    if (bits, kind, encoding, filtering, interlaced) != (8, 2, 0, 0, 0):
        page.insert_image(rect, stream=data)
        return
    chunks = []
    offset = 8
    while offset < len(data):
        length, tag = struct.unpack_from(">I4s", data, offset)
        if tag == b"IDAT":
            chunks.append(data[offset + 8 : offset + 8 + length])
        offset += 12 + length
    doc = page.parent
    xref = doc.get_new_xref()
    doc.update_object(
        xref,
        f"<< /Type /XObject /Subtype /Image /Width {width} /Height {height} /ColorSpace /DeviceRGB /BitsPerComponent 8 >>",
    )
    doc.update_stream(xref, b"".join(chunks), compress=False)
    doc.xref_set_key(xref, "Filter", "/FlateDecode")
    doc.xref_set_key(
        xref, "DecodeParms", f"<< /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns {width} >>"
    )
    page.insert_image(rect, xref=xref)


class Dossiers(Book):
    def __init__(self, manifest, people, repository, fonts):
        self.manifest, self.repository, self.people = manifest, repository, people
        self.overrides, self.assets_used, self.logo_cache = {}, set(), {}
        self.doc, self.links, self.bookmarks = fitz.open(), [], []
        text = (
            json.dumps(people, ensure_ascii=False)
            + Path(__file__).read_text(encoding="utf-8")
            + manifest["date"]
        )
        self.font_data = {
            key: cjk_font(fonts / f"NotoSansCJK-{weight}.ttc", text)
            for key, weight in (("R", "Regular"), ("B", "Bold"))
        }
        self.fonts = {key: fitz.Font(fontbuffer=value) for key, value in self.font_data.items()}
        for person in people:
            if manifest["assets"][person["id"]]["file"] != person["plate"] or any(
                not isinstance(person[key], str) or not person[key].strip()
                for key, _, _ in FIELDS
            ):
                raise ValueError(f"Invalid record: {person['id']}")
        if [v["id"] for v in people] != EXPECTED_IDS:
            raise ValueError(
                "Expected ten main entries and fourteen appendix entries in reading order."
            )

    def new(self):
        self.page = self.doc.new_page(width=WIDTH, height=HEIGHT)
        self.page_number = len(self.doc)
        for key, buf in self.font_data.items():
            self.page.insert_font(fontname=key, fontbuffer=buf)

    def chrome(self, title, index, target, opposite=None):
        self.fill_rect((0, 0, WIDTH, HEIGHT), PAPER)
        self.draw_text(44, 33, "無盡之戰　／　" + TITLE, 13.5, MUTED, "B")
        self.draw_text(1036, 33, title, 13.5, MUTED, "B", "right")
        self.line(44, 46, 1036, 46, RULE, 0.75)
        self.line(44, 724, 1036, 724, RULE, 0.75)
        self.draw_text(44, 749, "返回封面" if target == 0 else "回人物名錄", 13, MUTED, "B")
        self.addlink((38, 727, 144, 765), target)
        if opposite:
            label, where = opposite
            self.draw_text(220, 749, label, 13, MUTED, "B")
            self.addlink((206, 727, 360, 765), where)
        self.draw_text(1036, 750, f"{index:02}  /  51", 14, INK, "B", "right")

    def front(self):
        self.new()
        add_rgb_png(
            self.page,
            self.repository / self.manifest["assets"]["bookCover"]["file"],
            (0, 0, WIDTH, HEIGHT),
        )
        # Soft vignette under the title keeps both silhouettes and the distant city visible.
        gradient = Image.new("RGBA", (768, 1), DARK)
        alpha = Image.new("L", gradient.size)
        alpha.putdata([round(195 * (1 - (x / 767) ** 1.65)) for x in range(768)])
        gradient.putalpha(alpha)
        stream = BytesIO()
        gradient.save(stream, format="PNG")
        self.page.insert_image(
            (0, 0, 768, HEIGHT), stream=stream.getvalue(), keep_proportion=False
        )
        self.draw_text(53, 70, "第二版　／　" + self.manifest["date"], 15, LIGHT, "B")
        self.logo("mainLogo", (41, 110, 500, 398))
        self.draw_text(51, 467, TITLE, 47, "#FFF5E4", "B")
        self.draw_text(54, 506, "CHARACTER DOSSIERS", 18, GOLD, "B")
        self.line(54, 550, 420, 550, GOLD, 0.9)
        self.draw_text(54, 592, "主要角色與形態　／　配角與群像　／　古神與真身", 17, LIGHT)
        self.draw_text(54, 705, "前往人物名錄", 15, "#FFF5E4", "B")
        self.addlink((46, 677, 216, 729), 1)
        self.bookmarks.append([1, TITLE, 1])

    def directory(self, part):
        self.new()
        other = 1 if part else 2
        self.chrome("人物名錄", self.page_number, 0, (TOC_TITLES[1 - part], other))
        self.draw_text(44, 102, "人物名錄", 43, INK, "B")
        self.draw_text(45, 145, TOC_TITLES[part], 20, BODY, "B")
        self.draw_text(1036, 141, "選取姓名前往人物設定", 14, MUTED, align="right")
        start, end = (0, 10) if part == 0 else (10, 24)
        rows = (end - start) // 2
        pitch = 99 if rows == 5 else 75
        for pos, person in enumerate(self.people[start:end]):
            col, row = divmod(pos, rows)
            x = 44 + 510 * col
            y = 179 + pitch * row
            num = start + pos
            accent = ACCENTS[person["group"]]
            self.line(x, y, x + 478, y, RULE, 0.7)
            self.draw_text(x + 2, y + 28, f"{num + 1:02}", 15, accent, "B")
            self.draw_text(x + 43, y + 30, person["name"], 22, INK, "B")
            self.draw_text(x + 44, y + 53, person["role"], 13.5, MUTED)
            self.draw_text(
                x + 475, y + 30, f"{4 + 2 * num:02}–{5 + 2 * num:02}", 14, accent, "B", "right"
            )
            self.addlink((x, y + 1, x + 480, y + pitch - 4), 3 + 2 * num)
        self.bookmarks.append([1, "人物名錄　／　" + TOC_TITLES[part], self.page_number])

    def biography(self, i, p):
        self.new()
        target = 1 if i < 10 else 2
        self.chrome(
            p["group"] + "　／　人物設定",
            self.page_number,
            target,
            ("前往全身三視圖", self.page_number),
        )
        accent = ACCENTS[p["group"]]
        self.fill_rect((46, 72, 52, 152), accent)
        self.draw_text(70, 119, p["name"], 47, INK, "B")
        self.draw_text(72, 151, p["role"], 18, BODY, "B")
        self.draw_text(1034, 109, f"{i + 1:02}  /  24", 27, accent, "B", "right")
        self.draw_text(1034, 144, "人物設定", 16, MUTED, align="right")
        for n, (key, label, en) in enumerate(FIELDS):
            col, row = divmod(n, 4)
            x = 46 + 510 * col
            y = 182 + 134 * row
            self.line(x, y, x + 477, y, RULE, 0.7)
            self.draw_text(x, y + 24, label, 19, accent, "B")
            label_width = self.width(label, 19, "B")
            self.draw_text(x + label_width + 13, y + 24, en, 9.8, MUTED, "B")
            self.paragraph((x, y + 35, x + 475, y + 126), p[key], 17, 23.5, BODY)
        if related := p.get("related_profile"):
            where = EXPECTED_IDS.index(related)
            label = "關聯人物設定　／　" + self.people[where]["name"]
            self.draw_text(510, 749, label, 13, accent, "B")
            self.addlink((503, 727, 521 + self.width(label, 13, "B"), 765), 3 + 2 * where)
        self.bookmarks.append([2, p["name"], self.page_number])

    def drawing(self, i, p):
        self.new()
        self.chrome(
            p["name"] + "　／　正面、側面、背面",
            self.page_number,
            1 if i < 10 else 2,
            ("返回人物設定", self.page_number - 2),
        )
        add_rgb_png(self.page, self.repository / p["plate"], (37, 53, 1043, 718))

    def build(self, output):
        self.front()
        for part in range(2):
            self.directory(part)
        for i, p in enumerate(self.people):
            if i in (0, 10, 18):
                self.bookmarks.append([1, p["group"], 4 + i * 2])
            self.biography(i, p)
            self.drawing(i, p)
        for origin, box, target in self.links:
            self.doc[origin].insert_link({"kind": fitz.LINK_GOTO, "from": box, "page": target})
        self.doc.set_toc(self.bookmarks)
        self.doc.set_metadata(
            {
                "title": "無盡之戰｜" + TITLE,
                "subject": "二十四份人物設定與全身三視圖",
                "author": "無盡之戰",
            }
        )
        self.doc.save(output, garbage=4, deflate=True, no_new_id=True)
        self.doc.close()
        self.verify(output)

    def verify(self, output):
        with fitz.open(output) as pdf:
            if len(pdf) != 51 or pdf.get_toc() != self.bookmarks:
                raise ValueError("Frame count or bookmarks differ from the dossier sequence.")
            for i, p in enumerate(self.people):
                contents = 1 if i < 10 else 2
                text_page, art_page = pdf[3 + 2 * i], pdf[4 + 2 * i]
                strip = lambda s: re.sub(r"\s+", "", s)
                text = strip(text_page.get_text())
                for k in ("name", "role", *(f[0] for f in FIELDS)):
                    if strip(p[k]) not in text:
                        raise ValueError(f"{p['id']}: {k} is not completely searchable.")
                if not any(
                    link["page"] == text_page.number for link in pdf[contents].get_links()
                ):
                    raise ValueError(f"No directory entry for {p['id']}")
                for a, b in ((text_page, art_page), (art_page, text_page)):
                    targets = [link["page"] for link in a.get_links()]
                    if b.number not in targets or contents not in targets:
                        raise ValueError(f"Broken navigation for {p['id']}")
                images = art_page.get_images(full=True)
                if len(images) != 1 or images[0][2:4] != (3000, 2000):
                    raise ValueError(f"Missing native turnaround plate for {p['id']}")
                pix = fitz.Pixmap(pdf, images[0][0])
                with Image.open(self.repository / p["plate"]) as original:
                    if (
                        hashlib.sha256(pix.samples).digest()
                        != hashlib.sha256(original.tobytes()).digest()
                    ):
                        raise ValueError(f"The embedded plate differs from {p['id']}")
        if output.stat().st_size >= 85_000_000:
            raise ValueError("PDF exceeds 85 MB.")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--repo", type=Path, default=HERE.parent.parent)
    cli.add_argument("--profiles", type=Path, default=HERE / "character-profiles.json")
    cli.add_argument("--manifest", type=Path, default=HERE / "visual-book.json")
    cli.add_argument("--fonts", type=Path, default=Path("/usr/share/fonts/opentype/noto"))
    cli.add_argument("--out", type=Path, default=HERE / "endless_war_character_dossiers_v2.pdf")
    a = cli.parse_args()
    people = json.loads(a.profiles.read_text(encoding="utf-8"))
    manifest = json.loads(a.manifest.read_text(encoding="utf-8"))
    # Pin FontTools' embedded timestamp to the edition date for byte-identical rebuilds.
    edition_date = datetime.strptime(manifest["date"], "%Y.%m.%d").replace(tzinfo=UTC)
    os.environ.setdefault("SOURCE_DATE_EPOCH", str(int(edition_date.timestamp())))
    book = Dossiers(manifest, people, a.repo, a.fonts)
    book.build(a.out)
    print(f"24 dossiers, 51 pages, {a.out.stat().st_size:,} bytes: {a.out}")


if __name__ == "__main__":
    main()
