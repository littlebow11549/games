"""Rebuild the 418px ordinary-form Q icon. Requires Pillow, NumPy and Inkscape."""

from io import BytesIO
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image


assets = Path(__file__).resolve().parents[1] / "assets"
icons = assets / "runtime/lossless/pic/icons"
base = Image.open(icons / "brave_guy_skill04_勇氣超人_原版2D技能圖集.webp")
base = base.convert("RGBA").crop((0, 0, 418, 418))
center = assets / "source/pic/icons/brave_guy_skill04_勇氣推掌_掌心.svg"
output = Path(sys.argv[1]) if len(sys.argv) > 1 else icons / "brave_guy_skill04_勇氣推掌_classic2d.webp"

pixels = np.asarray(base).copy()
y, x = np.mgrid[0:418, 0:418]
radius = np.hypot(x - 217, y - 212)
erase = np.clip((144 - radius) / 10, 0, 1)[..., None]
green = np.array([7, 45, 4]) + (1 - np.minimum(1, radius / 150))[..., None] * [7, 17, 5]
pixels[:, :, :3] = np.rint(pixels[:, :, :3] * (1 - erase) + green * erase).astype("uint8")

render = subprocess.run(
    ["inkscape", "--pipe", "--export-type=png", "--export-filename=-", "-w", "374", "-h", "374"],
    input=center.read_bytes(), stdout=subprocess.PIPE, check=True,
)
icon = Image.fromarray(pixels)
glyph = Image.new("RGBA", icon.size)
glyph.alpha_composite(Image.open(BytesIO(render.stdout)).convert("RGBA"), (4, 33))
icon.alpha_composite(glyph)
result = np.asarray(icon).copy()
result[radius >= 147] = np.asarray(base)[radius >= 147]
Image.fromarray(result).save(output, format="WEBP", lossless=True)
