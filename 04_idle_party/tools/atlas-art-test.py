"""Verify the published card crops against their approved-size image masters."""
from pathlib import Path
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
print("PASS 18 runtime illustrations match their five full-size sources pixel for pixel.")
