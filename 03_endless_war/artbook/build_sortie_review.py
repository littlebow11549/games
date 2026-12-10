"""Build the standalone urban sortie review from the setting book's current artwork."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from build_mobile_books import export_mobile
from build_visual_book import Book


HERE = Path(__file__).resolve().parent
CHAPTERS = [
    ("squad", "破曉小隊", "三名起始隊員與畢方靈體", ["char01", "char02", "char03", "spirit01"]),
    ("dispatch", "都市出擊", "主選單、載入、派遣與反應爐街區", ["style01", "ui04_loading", "ui01_dispatch", "scene01", "scene02"]),
    ("fight", "戰鬥與操作", "八種敵方輪廓、橫直介面與漫畫演出", ["beast18", "style02", "ui02_hud-portrait", "ui03_hud-landscape", "ui05_controls", "manga"]),
    ("duel", "巨獸決戰", "變身、雙尺度、轉場與朱厭決戰", ["giant", "divine", "scale", "citytransition", "citykaiju", "cityarena", "cityposes"]),
]


def main():
    source = json.loads((HERE / "visual-book.json").read_text())
    plates = {p["asset"]: p for p in source["pages"] if "asset" in p}
    plates["spirit01"] = {
        "kind": "plate", "title": "畢方・隨行靈體", "asset": "spirit01",
        "caption": "衛焰還能將牠托在掌心時，畢方就有白喙、單足與青紋內羽。到了巨獸決戰，同樣三個部位也成為遠距離辨認巨靈的線索。",
        "source": "山海異獸精靈",
    }
    pages = [
        {"kind": "cover", "title": "無盡之戰", "asset": "citykaiju", "logo": "mainLogo"},
        {"kind": "contents", "title": "目錄"},
    ]
    sections = []
    for section, title, summary, keys in CHAPTERS:
        sections.append({"id": section, "title": title, "summary": summary})
        pages.extend(dict(plates[k], section=section) for k in keys)
    keys = {p["asset"] for p in pages if "asset" in p} | {"mainLogo"}
    manifest = dict(source, subtitle="末世都市出擊", edition="都市篇・美術審稿",
                    sections=sections, pages=pages, assets={k: source["assets"][k] for k in keys})
    book = Book(manifest, HERE.parents[1], Path("/usr/share/fonts/opentype/noto"), {})
    target = HERE / "downloads" / "urban-sortie-review.pdf"
    with TemporaryDirectory(dir=target.parent) as temp:
        master = Path(temp) / "review.pdf"
        book.render(master)
        export_mobile(master, target)


if __name__ == "__main__":
    main()
