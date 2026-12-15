"""Verify the published card crops against their approved-size image masters."""
import json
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
release = json.loads((ROOT / "records/idle_party_heroes-r2.json").read_text())
heroes = release["heroes"]
assert len(heroes) == 11
assert set(heroes) == {"pot", "bear", "flag", "medic", "runner", "nilo", "runner-sr", "neon", "yaocen", "kuroha", "queen"}
for hero_id, hero in heroes.items():
    with Image.open(ROOT / hero["master"]) as master:
        for kind in ("face", "card"):
            record = hero[kind]
            target = f"runtime/pic/heroes-r2/{hero_id}-{kind}.webp"
            assert record["file"] == target, target
            with Image.open(ROOT / target) as runtime:
                crop = master.crop(record["crop"])
                assert runtime.format == "WEBP" and crop.size == runtime.size, target
                assert (runtime.width == runtime.height if kind == "face" else runtime.width < runtime.height), target
                assert not ImageChops.difference(crop.convert("RGB"), runtime.convert("RGB")).getbbox(), target
for index, name in enumerate(["astral-bow", "tide-glaive", "well-scepter"]):
    x = index * 724
    check("ssr-weapons.png", name, (x, 0, x + 724, 724))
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
print("PASS 11 full cards and 11 portraits, key art, three weapons, three shop packs, five emblems and expedition labels.")
