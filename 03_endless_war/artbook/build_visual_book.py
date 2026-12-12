"""Build the illustrated Endless War setting book (Python 3.10+, Pillow, PyMuPDF, fonttools).

From a checkout, run python 03_endless_war/artbook/build_visual_book.py.
visual-book.json contains the reading order, captions, source paths and canonical references.
The adjacent character-profiles.json contains the full text of the searchable character chapter.
Chapter openers use named anchors in the reading order for internal links.
The contents, bookmarks, page numbers, chapter ranges and links are generated from that sequence.
Set --fonts to a directory containing NotoSansCJK-Regular.ttc and NotoSansCJK-Bold.ttc (Traditional Chinese at index 3).
"""

import argparse
from functools import lru_cache
from io import BytesIO
from pathlib import Path
import json
import re
import fitz
from fontTools import subset
from fontTools.ttLib import TTFont
from PIL import Image, ImageOps

PAGE_WIDTH, PAGE_HEIGHT = 1080, 768
DARK = "#101D28"
NAVY = "#172935"
IVORY = "#F3F1EA"
WHITE = "#F3F4EB"
TEAL = "#83E1CA"
ORANGE = "#FFAE78"
BODY = "#283E45"
MUTED = "#52696C"
LIGHT = "#B6C8C9"


def color(hexstring):
    return tuple(int(hexstring[i : i + 2], 16) / 255 for i in (1, 3, 5))


def cjk_font(path, characters):
    f = TTFont(path, fontNumber=3)
    options = subset.Options()
    options.retain_gids = True
    s = subset.Subsetter(options=options)
    s.populate(text=characters)
    s.subset(f)
    mem = BytesIO()
    f.save(mem)
    return mem.getvalue()


def contain(im, box):
    b = fitz.Rect(box)
    ratio = min(b.width / im[0], b.height / im[1])
    w, h = im[0] * ratio, im[1] * ratio
    return fitz.Rect(
        b.x0 + (b.width - w) / 2,
        b.y0 + (b.height - h) / 2,
        b.x0 + (b.width + w) / 2,
        b.y0 + (b.height + h) / 2,
    )


def expand_spirit_chapter(manifest, record_path, repository):
    """Use the same approved illustrations and copy as the standalone field guide."""
    marker = next(i for i, page in enumerate(manifest["pages"]) if page["kind"] == "spirit_chapter")
    section = manifest["pages"][marker]["section"]
    entries = json.loads(record_path.read_text(encoding="utf-8"))["spirits"]
    chapter = []
    for group, title in (("federal", "聯邦菁英"), ("reserve", "未來可操作角色備選")):
        members = [e for e in entries if e["group"] == group]
        chapter.append({"kind": "spirit_index", "section": section, "group": group,
                        "title": title, "members": [e["id"] for e in members]})
        for e in members:
            key = "spirit_" + e["id"]
            asset = record_path.parents[2] / e["file"]
            manifest["assets"][key] = {"file": str(asset.relative_to(repository))}
            chapter.append({"kind": "spirit_profile", "section": section, "group": group,
                            "title": e["name"], "asset": key, "record": e})
    if "anchor" in manifest["pages"][marker]:
        chapter[0]["anchor"] = manifest["pages"][marker]["anchor"]
    manifest["pages"][marker:marker + 1] = chapter


class Book:
    def __init__(self, m, repository, fonts, overrides):
        self.manifest, self.repository, self.overrides = m, repository, overrides
        self.doc = fitz.open()
        self.sections = {s["id"]: s for s in m["sections"]}
        self.ranges = {
            s: [i for i, p in enumerate(m["pages"]) if p.get("section") == s]
            for s in self.sections
        }
        self.contents_index = next(
            i for i, p in enumerate(m["pages"]) if p["kind"] == "contents"
        )
        self.plate_pages = {p["asset"]: i for i, p in enumerate(m["pages"]) if p["kind"] == "plate"}
        self.profile_pages = {p["subject"]: i for i, p in enumerate(m["pages"]) if p["kind"] == "profile"}
        self.spirit_pages = {p["record"]["id"]: i for i, p in enumerate(m["pages"]) if p["kind"] == "spirit_profile"}
        self.spirit_indices = {p["group"]: i for i, p in enumerate(m["pages"]) if p["kind"] == "spirit_index"}
        self.anchors = {p["anchor"]: i for i, p in enumerate(m["pages"]) if "anchor" in p}
        self.links = []
        self.bookmarks = []
        self.assets_used = set()
        text = (
            json.dumps(m, ensure_ascii=False)
            + "人物與劇情靈相與戰鬥戰區與巨獸原聲帶與隱藏章第章遠景中景近景原典造型搭檔能力待機與同步動作返回分組總覽點選精靈閱讀個別設定配對未定繁體中文主標三語標誌完整人物設定身分性格動機與衝突人物關係故事轉折外觀辨識山海異獸精靈演出提示返回造型三視圖詳讀人物設定圖版第頁無盡之戰遊戲視覺設定冊閱讀目錄返回章節世界山海核破曉小隊戰鬥辨識色近未來設計選單畫面區域概念研究視覺研究造型神祇、人間武裝與神話隨行小精靈血脈角色設定本冊出版封面後續增補前往區域與材質篇日後待補人獸神從末世甦醒的山海神話　／・—–．0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
        )
        self.font_data = {
            k: cjk_font(fonts / f"NotoSansCJK-{suffix}.ttc", text)
            for k, suffix in [("R", "Regular"), ("B", "Bold")]
        }
        self.fonts = {k: fitz.Font(fontbuffer=b) for k, b in self.font_data.items()}
        self.image_cache = {}
        self.logo_cache = {}

    def fill_rect(self, r, c):
        self.page.draw_rect(fitz.Rect(r), color=None, fill=color(c), overlay=True)

    def line(self, x1, y1, x2, y2, c, w=1):
        self.page.draw_line((x1, y1), (x2, y2), color=color(c), width=w)

    def width(self, txt, sz, font="R"):
        return self.fonts[font].text_length(txt, fontsize=sz)

    def draw_text(self, x, y, txt, sz=15, col=BODY, font="R", align="left"):
        if align == "right":
            x -= self.width(txt, sz, font)
        if align == "center":
            x -= self.width(txt, sz, font) / 2
        self.page.insert_text((x, y), txt, fontname=font, fontsize=sz, color=color(col))

    def wrapped_lines(self, txt, width, sz, font="R"):
        result = []
        for paragraph in txt.split("\n"):
            line = ""
            for token in re.findall(r"[A-Za-z0-9./]+|.", paragraph):
                if line and self.width(line + token, sz, font) > width and token not in "，。、；：！？）】」』":
                    result.append(line)
                    line = ""
                line += token
            if line:
                result.append(line)
        return result

    def paragraph(self, box, txt, sz=18, leading=29, col=BODY, font="R"):
        r = fitz.Rect(box)
        y = r.y0 + sz
        for line in self.wrapped_lines(txt, r.width, sz, font):
            self.draw_text(r.x0, y, line, sz, col, font)
            y += leading
        if y - leading > r.y1 + 1:
            raise ValueError(f"text overflows page {self.page_number} ({txt})")
        return y

    def asset_bytes(self, key):
        a = self.manifest["assets"][key]
        if key in self.overrides:
            return Path(self.overrides[key]).read_bytes()
        return (self.repository / a["file"]).read_bytes()

    @lru_cache(maxsize=8)
    def source(self, key):
        with Image.open(BytesIO(self.asset_bytes(key))) as im:
            im.load()
            return im.copy()

    def artwork(self, key, box, fill=False):
        """Contain full artwork unless a repeated editorial crop is explicitly requested."""
        self.assets_used.add(key)
        if self.manifest["assets"][key].get("user_reference"):
            data = self.asset_bytes(key)
            with Image.open(BytesIO(data)) as reference:
                self.page.insert_image(contain(reference.size, fitz.Rect(box)), stream=data)
            return
        orig = self.source(key)
        r = fitz.Rect(box)
        size = orig.size
        if fill:
            dest = r
            sigma = (round(r.width * 1.75), round(r.height * 1.75))
            transform = ("fill", sigma)
        else:
            dest = contain(size, r)
            transform = "original"
        k = (key, transform)
        if k not in self.image_cache:
            image = orig
            if orig.mode == "RGBA":
                if key.startswith("spirit"):
                    bbox = orig.getchannel("A").getbbox()
                    if not bbox:
                        raise ValueError(f"Empty transparent asset {key}")
                    image = orig.crop(bbox)
                surface = Image.new("RGB", image.size, NAVY)
                surface.paste(image, mask=image.getchannel("A"))
                image = surface
            else:
                image = orig.convert("RGB")
            if fill:
                image = ImageOps.fit(image, sigma, Image.Resampling.LANCZOS)
            if key.startswith("spirit"):
                image.thumbnail((850, 850), Image.Resampling.LANCZOS)
            image.thumbnail((2400, 2400), Image.Resampling.LANCZOS)
            data = BytesIO()
            image.save(
                data,
                "JPEG",
                quality=90 if key.startswith(("char", "cast")) else 84,
                subsampling=0,
                optimize=True,
                progressive=True,
            )
            self.image_cache[k] = (data.getvalue(), image.size, None)
        data, sz, ref = self.image_cache[k]
        if not fill:
            dest = contain(sz, r)
        if ref is None:
            ref = self.page.insert_image(dest, stream=data, keep_proportion=True)
            self.image_cache[k] = (data, sz, ref)
        else:
            self.page.insert_image(dest, xref=ref, keep_proportion=True)

    def logo(self, key, box):
        self.assets_used.add(key)
        if key not in self.logo_cache:
            original = self.source(key).convert("RGBA")
            bounds = original.getchannel("A").getbbox()
            if not bounds:
                raise ValueError(f"Empty logo artwork {key}")
            image = original.crop(bounds)
            data = BytesIO()
            image.save(data, "PNG")
            size = image.size
            ref = self.page.insert_image(contain(size, box), stream=data.getvalue())
            self.logo_cache[key] = (size, ref)
        else:
            size, ref = self.logo_cache[key]
            self.page.insert_image(contain(size, box), xref=ref)

    def addlink(self, rect, target):
        self.links.append((self.page_number - 1, fitz.Rect(rect), target))

    def footer(self, dark=False, source=""):
        fg = LIGHT if dark else MUTED
        rule = "#43585D" if dark else "#B2C0B9"
        self.line(40, 725, PAGE_WIDTH - 40, 725, rule, 0.7)
        self.draw_text(40, 750, "無盡之戰　／　" + self.section_title, 12.5, fg)
        if source:
            self.draw_text(PAGE_WIDTH / 2, 750, source, 12.5, fg, align="center")
        self.draw_text(PAGE_WIDTH - 120, 750, "目錄", 13, fg, align="right")
        self.addlink(
            (PAGE_WIDTH - 170, 729, PAGE_WIDTH - 108, 764), self.contents_index
        )
        self.draw_text(
            PAGE_WIDTH - 40,
            750,
            f"{self.page_number:02} / {len(self.manifest['pages']):02}",
            13,
            TEAL if dark else BODY,
            "B",
            "right",
        )

    def chapter_header(self, sub=""):
        self.draw_text(
            40,
            37,
            self.section_title + (("    ／    " + sub) if sub else ""),
            15,
            MUTED,
        )
        self.line(40, 51, PAGE_WIDTH - 40, 51, "#B2C0B9", 0.7)

    def cover(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), DARK)
        self.artwork(p["asset"], (0, 0, PAGE_WIDTH, PAGE_HEIGHT))
        # A continuous soft mask retains city detail behind the title.
        gradient = Image.new("RGBA", (704, 1), DARK)
        alpha = Image.new("L", (704, 1))
        alpha.putdata([round(212 * (1 - (x / 703) ** 1.8)) for x in range(704)])
        gradient.putalpha(alpha)
        preview = BytesIO()
        gradient.save(preview, "PNG")
        self.page.insert_image(
            fitz.Rect(0, 0, 704, PAGE_HEIGHT),
            stream=preview.getvalue(),
            keep_proportion=False,
        )
        self.draw_text(
            55,
            77,
            self.manifest["edition"] + "　／　" + self.manifest["date"],
            17,
            TEAL,
        )
        self.line(55, 105, 559, 105, "#516A71")
        self.logo(p["logo"], (26, 158, 537, 430))
        self.page.insert_text(
            (55, 349), self.manifest["title"], fontname="B", fontsize=58, render_mode=3
        )
        self.draw_text(55, 477, self.manifest["subtitle"], 42, WHITE, "B")
        self.line(55, 581, 205, 581, ORANGE, 3)
        self.paragraph(
            (55, 611, 553, 691),
            "人物與劇情　／　靈相與戰鬥\n戰區與巨獸　／　原聲帶與隱藏章",
            19,
            34,
            LIGHT,
        )
        self.draw_text(55, 728, "目錄", 15, TEAL)
        self.addlink((46, 703, 115, 750), self.contents_index)

    def contents(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), IVORY)
        self.draw_text(48, 78, "目錄", 43, BODY, "B")
        self.draw_text(
            PAGE_WIDTH - 44,
            68,
            self.manifest["edition"] + "　／　" + self.manifest["date"],
            15,
            MUTED,
            align="right",
        )
        self.line(48, 100, PAGE_WIDTH - 48, 100, "#839693")
        # Read down each column. Each row opens the chapter's illustrated index.
        rows = (len(self.sections) + 1) // 2
        for n, (key, section) in enumerate(self.sections.items()):
            col, row = divmod(n, rows)
            x, y = 48 + col * 506, 127 + row * 111
            first, last = self.ranges[key][0] + 1, self.ranges[key][-1] + 1
            self.draw_text(x, y + 23, f"{n + 1:02}", 17, "#216F73", "B")
            self.draw_text(x + 42, y + 25, section["title"], 25, BODY, "B")
            self.draw_text(x + 468, y + 25, f"{first}–{last}", 16, MUTED, align="right")
            self.draw_text(x + 42, y + 62, section["summary"], 16, MUTED)
            self.line(x, y + 89, x + 470, y + 89, "#B9C4BD")
            self.addlink((x, y - 2, x + 470, y + 90), first - 1)
        self.footer()

    def chapter(self, p):
        section = self.sections[p["section"]]
        number = list(self.sections).index(p["section"]) + 1
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), DARK)
        self.fill_rect((490, 30, 1040, 700), NAVY)
        crop = p["section"] not in {"people", "cast", "spirits"}
        self.artwork(p["asset"], (490, 30, 1040, 700), fill=crop)
        self.draw_text(47, 97, f"第 {number:02} 章", 19, TEAL)
        self.paragraph((44, 127, 478, 240), p["title"], 41, 53, WHITE, "B")
        self.paragraph((47, 254, 461, 325), section["summary"], 20, 30, LIGHT)
        for i, link in enumerate(p["links"]):
            target = self.anchors[link["target"]]
            if target not in self.ranges[p["section"]]:
                raise ValueError(f"Chapter link crosses a section: {link}")
            y = 378 + i * 71
            self.line(47, y - 18, 455, y - 18, "#41595F")
            self.draw_text(48, y + 12, link["label"], 19, WHITE)
            self.draw_text(455, y + 12, str(target + 1), 17, TEAL, "B", "right")
            self.addlink((45, y - 17, 458, y + 33), target)
        self.footer(True)

    def gallery_image(self, file, box, background, cell=None, scale=1.8):
        rect = fitz.Rect(box)
        self.fill_rect(rect, background)
        with Image.open(self.repository / file) as original:
            image = original.convert("RGBA")
            if cell is not None:
                columns, index = cell
                size = image.width // columns
                x, y = (index % columns) * size, (index // columns) * size
                if size * columns != image.width or y + size > image.height:
                    raise ValueError(f"Invalid atlas cell {cell} in {file}")
                image = image.crop((x, y, x + size, y + size))
            image.thumbnail((round(rect.width * scale), round(rect.height * scale)), Image.Resampling.LANCZOS)
            tile = Image.new("RGB", image.size, background)
            tile.paste(image, mask=image.getchannel("A"))
            encoded = BytesIO()
            tile.save(encoded, "JPEG", quality=84 if scale < 1.5 else 87, optimize=True)
            self.page.insert_image(contain(tile.size, rect), stream=encoded.getvalue())

    def arena(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), DARK)
        self.draw_text(41, 52, p["series"], 17, TEAL)
        self.draw_text(40, 121, p["title"], 43, WHITE, "B")
        self.gallery_image(p["hero"], (40, 175, 744, 571), NAVY, scale=1.4)
        for i, (file, label) in enumerate(zip(p["layers"], ["遠景", "中景", "近景"], strict=True)):
            y = 174 + i * 139
            self.draw_text(770, y + 12, label, 16, TEAL, "B")
            self.gallery_image(file, (770, y + 23, 1040, y + 100), "#314451")
        self.paragraph((41, 615, 1020, 710), p["intro"], 20, 29, WHITE)
        self.footer(True, p["series"])

    def world(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), IVORY)
        self.chapter_header()
        self.draw_text(42, 125, p["title"], 50, BODY, "B")
        y = self.paragraph((44, 159, 514, 342), p["intro"], 21, 35)
        self.paragraph((44, y + 14, 516, 520), p["body"], 19, 33)
        self.draw_text(44, 555, "戰鬥辨識色", 19, BODY, "B")
        for i, (who, sub, c) in enumerate(p["palette"]):
            x = 44 + 156 * i
            self.fill_rect((x, 579, x + 132, 591), c)
            self.draw_text(x, 621, who, 18, BODY, "B")
            self.draw_text(x, 649, sub, 14, MUTED)
        self.artwork(p["asset"], (554, 86, 1038, 405), True)
        self.draw_text(555, 456, "近未來設計", 27, BODY, "B")
        self.paragraph((555, 478, 1030, 606), p["note"], 19, 32)
        self.paragraph((555, 630, 1030, 701), p["edition_note"], 15, 24, MUTED)
        self.footer()

    def cast_index(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), IVORY)
        self.chapter_header()
        self.draw_text(40, 104, p["title"], 37, BODY, "B")
        self.paragraph((42, 120, 1028, 173), p["intro"], 16, 25, MUTED)
        entries = p["items"]
        rows = (len(entries) + 1) // 2
        row_height = min(95, 530 / rows)
        if row_height < 58:
            raise ValueError(
                "Split the cast index across additional pages for legibility."
            )
        for i, entry in enumerate(entries):
            col, row = divmod(i, rows)
            x, y = 42 + col * 508, 180 + row * row_height
            self.line(x, y, x + 476, y, "#A4B2AE", 0.7)
            self.draw_text(x, y + 24, entry["name"], 17, BODY, "B")
            self.draw_text(x + 476, y + 24, entry["spirit"], 14, MUTED, align="right")
            self.paragraph(
                (x, y + 32, x + 355, y + row_height - 1), entry["note"], 13.7, 17, BODY
            )
            if entry.get("target"):
                key = entry["target"]
                self.addlink((x, y, x + 358, y + row_height - 1), self.plate_pages[key])
                target = self.profile_pages[key]
                self.draw_text(x + 476, y + 49, f"詳讀人物 {target + 1:02}", 13.5, "#216F73", "B", "right")
                self.addlink((x + 363, y + 29, x + 478, y + row_height - 1), target)
        self.footer()

    def plate(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), IVORY)
        self.artwork(p["asset"], (12, 10, PAGE_WIDTH - 12, 654))
        self.draw_text(39, 706, p["title"], 27, BODY, "B")
        self.paragraph(
            (310, 658, PAGE_WIDTH - 41, 718), p.get("caption", ""), 16.3, 23, MUTED
        )
        self.footer(source=p.get("source", "角色設定"))
        if p["asset"] in self.profile_pages:
            target = self.profile_pages[p["asset"]]
            self.draw_text(849, 750, f"詳讀人物 {target + 1:02}", 13.5, "#216F73", "B", "right")
            self.addlink((730, 729, 863, 764), target)

    def profile(self, p):
        key = p["subject"]
        record = self.manifest["profiles"][key]
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), IVORY)
        self.chapter_header(record["group"])
        self.draw_text(40, 121, p["title"], 41, BODY, "B")
        self.draw_text(PAGE_WIDTH - 40, 114, record["role"], 17, MUTED, align="right")
        self.line(40, 143, PAGE_WIDTH - 40, 143, "#B2C0B9", 0.7)

        # Extract only the original portrait field from the corresponding design plate.
        # The full-size original and its turnaround remain reachable via the link below.
        bounds = (62, 290, 1013, 1720) if key.startswith("char") else (60, 460, 858, 1405)
        bounds = self.manifest["assets"][key].get("portrait_crop", bounds)
        image = self.source(key).crop(bounds).convert("RGB")
        image.thumbnail((950, 1420), Image.Resampling.LANCZOS)
        encoded = BytesIO()
        image.save(encoded, "JPEG", quality=91, optimize=True, subsampling=0)
        box = contain(image.size, (40, 160, 297, 585))
        self.page.insert_image(box, stream=encoded.getvalue())
        self.line(40, 614, 297, 614, "#789591", 0.8)
        plate = self.plate_pages[key]
        self.draw_text(40, 648, "造型三視圖", 21, BODY, "B")
        self.draw_text(296, 646, f"第 {plate + 1:02} 頁", 15.5, "#216F73", "B", "right")
        self.addlink((35, 613, 302, 661), plate)
        related = record.get("related_profile")
        if related:
            target = self.profile_pages[related]
            label = self.manifest["profiles"][related]["name"]
            self.draw_text(40, 683, f"{label}　／　{target + 1:02}", 14, "#216F73")
            self.addlink((35, 664, 301, 701), target)

        groups = [
            [("身分", "identity"), ("性格", "personality"), ("動機與衝突", "drive"), ("人物關係", "ties")],
            [("故事轉折", "arc"), ("外觀辨識", "visual"), ("山海異獸精靈", "spirit"), ("演出提示", "performance")],
        ]
        for x, fields in zip((326, 693), groups):
            # Let long entries take the space needed by adjacent, shorter entries.
            for size in (17.2, 16.5, 16, 15.5, 15):
                leading = size + 5.5
                counts = [len(self.wrapped_lines(record[field], 341, size)) for _, field in fields]
                required = sum(27 + count * leading for count in counts)
                if required + (len(fields) - 1) * 13 <= 548:
                    break
            else:
                raise ValueError(f"Character copy is too long for the page: {key} {fields}")
            gap = min(27, (548 - required) / (len(fields) - 1))
            y = 160
            for (label, field), lines in zip(fields, counts):
                self.draw_text(x, y + 17, label, 16.5, "#216F73", "B")
                self.paragraph((x, y + 26, x + 341, 709), record[field], size, leading, BODY)
                y += 27 + lines * leading + gap
        self.footer(source=record["spirit_name"])

    def branding(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), DARK)
        self.draw_text(39, 36, self.section_title, 15, TEAL)
        self.draw_text(38, 89, p["title"], 38, WHITE, "B")
        self.paragraph((266, 27, 835, 108), p["caption"], 15, 23, LIGHT)
        self.logo(p["logo"], (856, 7, 1038, 111))
        self.line(40, 119, PAGE_WIDTH - 40, 119, "#49646A")
        # The application board includes all three languages, the reversed mark,
        # and an actual menu mock-up. Preserve its text and original proportions.
        self.artwork(p["asset"], (38, 129, PAGE_WIDTH - 38, 708))
        self.footer(True)

    def storyboard(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), IVORY)
        self.chapter_header(p["eyebrow"])
        self.artwork(p["asset"], (30, 66, 690, 710))
        self.draw_text(710, 113, p["title"], 34, BODY, "B")
        self.paragraph((711, 137, 1039, 223), p["caption"], 17, 27, MUTED)
        for index, beat in enumerate(p["beats"]):
            y = 275 + index * 70
            self.line(710, y - 28, 1036, y - 28, "#B2C0B9", 0.6)
            self.draw_text(710, y, f"{index + 1:02}", 14, MUTED, "B")
            self.draw_text(744, y, beat["title"], 18, BODY, "B")
            self.paragraph((744, y + 4, 1040, y + 40), beat["note"], 14, 19, MUTED)
        self.footer(source=p["eyebrow"])

    def landscape(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), IVORY)
        self.chapter_header(p.get("eyebrow", ""))
        self.draw_text(40, 107, p["title"], 37, BODY, "B")
        self.artwork(p["asset"], (40, 124, PAGE_WIDTH - 40, 628))
        self.paragraph((42, 647, PAGE_WIDTH - 46, 717), p.get("caption", ""), 18, 27)
        self.footer(source=p.get("source", "遊戲畫面"))

    def portrait(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), DARK)
        self.draw_text(48, 51, self.section_title, 17, TEAL)
        self.line(48, 69, 479, 69, "#506B70")
        self.draw_text(47, 193, p.get("eyebrow", ""), 18, ORANGE)
        self.paragraph((44, 218, 502, 351), p["title"], 43, 54, WHITE, "B")
        self.paragraph((48, 364, 480, 575), p.get("caption", ""), 21, 35, WHITE)
        if p.get("note"):
            self.paragraph((48, 586, 472, 708), p["note"], 16, 25, LIGHT)
        self.artwork(p["asset"], (513, 16, 1040, 704))
        self.footer(True, p.get("source", "遊戲畫面"))

    def familiars(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), DARK)
        self.draw_text(44, 52, self.section_title, 16, TEAL)
        self.draw_text(43, 111, p["title"], 36, WHITE, "B")
        # Three creatures above, two below. Owners and myth names remain legible on a small display.
        for k, it in enumerate(p["items"]):
            row = k // 3
            col = k % 3
            x = 43 + col * 332 + (166 if row else 0)
            y = 135 + row * 281
            self.fill_rect((x, y, x + 316, y + 215), NAVY)
            self.artwork(it["asset"], (x + 8, y + 7, x + 308, y + 210))
            self.draw_text(x, y + 246, it["title"], 21, WHITE, "B")
            self.draw_text(x + 312, y + 246, it["owner"], 16, LIGHT, align="right")
        self.footer(True)

    def spirit_index(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), DARK)
        accent = ORANGE if p["group"] == "federal" else TEAL
        self.draw_text(42, 47, self.section_title, 17, accent)
        self.draw_text(40, 105, p["title"], 42, WHITE, "B")
        self.draw_text(1038, 101, "點選精靈閱讀個別設定", 17, LIGHT, align="right")
        for i, subject in enumerate(p["members"]):
            target = self.spirit_pages[subject]
            entry = self.manifest["pages"][target]
            r = entry["record"]
            x, y = 40 + (i % 4) * 252, 137 + (i // 4) * 283
            self.fill_rect((x, y, x + 240, y + 266), NAVY)
            self.artwork(entry["asset"], (x + 9, y + 8, x + 231, y + 183))
            self.line(x + 14, y + 194, x + 226, y + 194, "#47616C", .7)
            self.draw_text(x + 14, y + 225, r["name"], 24, WHITE, "B")
            self.draw_text(x + 226, y + 223, str(target + 1), 16, accent, "B", "right")
            self.draw_text(x + 14, y + 250, r["role"] + " ／ " + r["skill"], 14, LIGHT)
            self.addlink((x, y, x + 240, y + 266), target)
        self.footer(True)

    def spirit_profile(self, p):
        r = p["record"]
        index = self.spirit_indices[p["group"]]
        group_title = self.manifest["pages"][index]["title"]
        accent = ORANGE if p["group"] == "federal" else TEAL
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), DARK)
        self.fill_rect((35, 38, 516, 699), NAVY)
        self.draw_text(55, 79, group_title, 21, accent, "B")
        self.draw_text(494, 78, r["id"], 16, LIGHT, "B", "right")
        self.artwork(p["asset"], (52, 103, 498, 555))
        self.line(55, 578, 493, 578, "#47616C")
        self.draw_text(55, 627, r["role"], 32, WHITE, "B")
        self.draw_text(55, 670, "返回分組總覽", 17, accent)
        self.addlink((49, 639, 230, 686), index)
        self.draw_text(548, 73, self.section_title, 18, LIGHT)
        self.draw_text(545, 153, r["name"], 60, WHITE, "B")
        self.line(548, 185, 1040, 185, "#47616C")
        y = 226
        for label, value in (("原典 ／ " + r["chapter"], r["lore"]),
                             ("精靈造型", r["design"]),
                             ("搭檔能力 ／ " + r["skill"], r["ability"]),
                             ("待機與同步動作", r["animation"])):
            self.draw_text(548, y, label, 19, accent, "B")
            y = self.paragraph((548, y + 10, 1039, 696), value, 19, 28, WHITE) + 22
        self.footer(True)

    def gallery(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), IVORY)
        self.chapter_header(p["series"])
        self.draw_text(40, 99, p["title"], 34, BODY, "B")
        self.draw_text(42, 130, p["intro"], 16, MUTED)
        columns = p["columns"]
        rows = (len(p["items"]) + columns - 1) // columns
        gap = 14
        width = (1000 - gap * (columns - 1)) / columns
        height = (558 - gap * (rows - 1)) / rows
        for index, item in enumerate(p["items"]):
            x = 40 + (index % columns) * (width + gap)
            y = 149 + (index // columns) * (height + gap)
            rect = fitz.Rect(x, y, x + width, y + height - 28)
            bg = item.get("background", p.get("background", NAVY))
            self.gallery_image(item["file"], rect, bg, item.get("cell"), p.get("image_scale", 1.8))
            label = item["label"]
            size = min(15, (width - 4) / self.width(label, 1, "B"))
            self.draw_text(x + 2, rect.y1 + 20, label, size, BODY, "B")
        self.footer(source=p["series"])

    def reserved(self, p):
        self.fill_rect((0, 0, PAGE_WIDTH, PAGE_HEIGHT), DARK)
        self.fill_rect((47, 126, 53, 396), TEAL)
        self.draw_text(85, 183, "後續增補", 20, TEAL)
        self.draw_text(80, 282, p["title"], 66, WHITE, "B")
        self.paragraph((85, 328, 900, 489), p["caption"], 23, 39, WHITE)
        self.line(86, 534, 893, 534, "#49646A")
        self.draw_text(86, 587, "前往「區域與材質」", 23, TEAL)
        self.addlink((78, 552, 378, 614), self.ranges[p["target"]][0])
        self.footer(True)

    def render(self, dest):
        for i, p in enumerate(self.manifest["pages"], 1):
            self.page_number = i
            self.section_title = self.sections.get(p.get("section"), {}).get(
                "title", p["title"]
            )
            self.page = self.doc.new_page(width=PAGE_WIDTH, height=PAGE_HEIGHT)
            for k, b in self.font_data.items():
                self.page.insert_font(fontname=k, fontbuffer=b)
            getattr(self, p["kind"])(p)
            if p.get("section"):
                sec = p["section"]
                if self.ranges[sec][0] == i - 1:
                    self.bookmarks.append([1, self.section_title, i])
                if p["kind"] not in {"reserved", "chapter"}:
                    label = p["title"]
                    if p["kind"] == "profile":
                        label += "｜人物檔案"
                    elif p["kind"] == "plate" and p["asset"] in self.profile_pages:
                        label += "｜造型設定"
                    self.bookmarks.append([2, label, i])
            else:
                self.bookmarks.append([1, p["title"], i])
        expected = set(self.manifest["assets"])
        if self.assets_used != expected:
            raise ValueError(f"Unused assets {expected - self.assets_used}")
        for n, rect, target in self.links:
            self.doc[n].insert_link(
                {"kind": fitz.LINK_GOTO, "from": rect, "page": target}
            )
        self.doc.set_toc(self.bookmarks)
        self.doc.set_metadata(
            {
                "title": self.manifest["title"] + "｜" + self.manifest["subtitle"],
                "subject": self.manifest["edition"],
                "author": self.manifest["title"],
            }
        )
        self.doc.save(dest, garbage=4, deflate=True)
        self.doc.close()
        with fitz.open(dest) as check:
            assert len(check) == len(self.manifest["pages"])
            assert check.get_toc() == self.bookmarks
            links = check[self.contents_index].get_links()
            assert all(
                any(link.get("page") == v[0] for link in links)
                for v in self.ranges.values()
            )
            assert all(
                any(z.get("page") == self.contents_index for z in page.get_links())
                for page in check
            )
            for page in check:
                page.get_pixmap(matrix=fitz.Matrix(0.15, 0.15), alpha=False)
        assert dest.stat().st_size < 95_000_000, "Publication exceeds 95 MB"


def main():
    here = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=here.parent.parent)
    parser.add_argument("--manifest", type=Path, default=here / "visual-book.json")
    parser.add_argument(
        "--out", type=Path, default=here / "endless_war_visual_setting_book_v2.pdf"
    )
    parser.add_argument(
        "--fonts", type=Path, default=Path("/usr/share/fonts/opentype/noto")
    )
    parser.add_argument(
        "--overrides",
        type=Path,
        help="Optional local asset ID to input file map for pre-publication review.",
    )
    a = parser.parse_args()
    m = json.loads(a.manifest.read_text(encoding="utf-8"))
    if "spirit_records" in m:
        expand_spirit_chapter(m, (a.manifest.parent / m["spirit_records"]).resolve(), a.repo.resolve())
    records = json.loads((a.manifest.parent / m["character_profiles"]).read_text(encoding="utf-8"))
    m["profiles"] = {record["id"]: record for record in records}
    expected = [p["subject"] for p in m["pages"] if p["kind"] == "profile"]
    if set(m["profiles"]) != set(expected) or len(records) != len(expected):
        raise ValueError("Every character profile must appear once in the reading order.")
    overrides = json.loads(a.overrides.read_text()) if a.overrides else {}
    bk = Book(m, a.repo, a.fonts, overrides)
    bk.render(a.out)
    print(
        f"{len(m['pages'])} pages, {len(bk.assets_used)} illustrations, {a.out.stat().st_size:,} bytes"
    )


if __name__ == "__main__":
    main()
