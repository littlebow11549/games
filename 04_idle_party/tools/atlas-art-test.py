"""Verify the published card crops against their approved-size image masters."""
from pathlib import Path
from xml.etree import ElementTree
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1] / "assets"
SOURCE = ROOT / "source/pic/atlas"
RUNTIME = ROOT / "runtime/pic/atlas"

def check(source, name, box=None):
    with Image.open(SOURCE / source) as master, Image.open(RUNTIME / (name + ".webp")) as output:
        expected = master.crop(box) if box else master
        assert output.format == "WEBP" and expected.size == output.size, name
        assert not ImageChops.difference(expected.convert("RGB"), output.convert("RGB")).getbbox(), name

check("kuroha-key.png", "kuroha-key")
check("kuroha-key.png", "kuroha", (512, 0, 1536, 1024))
for source, size, cols, names in [
    ("active-party.png", 627, 2, ["pot", "bear", "flag", "medic"]),
    ("recruit-portraits.png", 512, 3, ["runner", "runner-sr", "nilo", "neon", "yaocen", "queen"]),
    ("ssr-weapons.png", 724, 3, ["astral-bow", "tide-glaive", "well-scepter"]),
]:
    for index, name in enumerate(names):
        x, y = index % cols * size, index // cols * size
        check(source, name, (x, y, x + size, y + size))
for index, name in enumerate(["pouch", "box", "chest"]):
    x = index * 512
    check("stone-packs.png", "stone-" + name, (x, 165, x + 512, 811))
# The five angled emblems have overlapping bounding rectangles on the master.
# Check original color and alpha wherever each isolated emblem has visible ink.
emblems = Image.open(SOURCE / "nav-emblems.png").convert("RGBA")
sheet = Image.new("RGBA", emblems.size)
for name, xy in [("march", (16, 143)), ("roster", (427, 166)), ("story", (841, 169)),
                 ("draw", (1286, 180)), ("shop", (1723, 180))]:
    with Image.open(RUNTIME / ("nav-" + name + ".webp")) as image:
        art = image.convert("RGBA")
        raw = emblems.crop((*xy, xy[0] + art.width, xy[1] + art.height))
        visible = art.getchannel("A").point(lambda a: 255 if a else 0)
        for channel in "RGBA":
            delta = ImageChops.difference(raw.getchannel(channel), art.getchannel(channel))
            assert not ImageChops.multiply(delta, visible).getbbox(), name
        sheet.alpha_composite(art, xy)
# Isolating the five connected shapes discards only stray, nearly transparent pixels.
assert ImageChops.difference(sheet.getchannel("A"), emblems.getchannel("A")).getextrema()[1] <= 13
# The two action labels share one texture. Check both print rows and the transparent gutter.
master = ElementTree.parse(SOURCE / "expedition-lettering.svg").getroot()
assert [master.get("width"), master.get("height")] == ["610", "324"]
assert all(master.find(f".//*[@id='{name}-type']") is not None for name in ("start", "continue"))
with Image.open(RUNTIME / "expedition-lettering.webp") as labels:
    assert labels.format == "WEBP" and labels.size == (1830, 972)
    alpha = labels.getchannel("A")
    for top in (0, 486):
        bounds = alpha.crop((0, top, labels.width, top + 486)).getbbox()
        assert bounds and 0 < bounds[1] < bounds[3] < 486
print("PASS 18 card and shop assets, five navigation emblems and both expedition labels.")
