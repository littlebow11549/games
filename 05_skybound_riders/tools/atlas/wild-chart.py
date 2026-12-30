"""Render SR-15.2 from game metres. Requires Node 22+, numpy, scipy and Pillow with WebP.

python3 tools/atlas/wild-chart.py                 # full atlas, no persistent cache
python3 tools/atlas/wild-chart.py dunes cascade   # individual charts
node tools/atlas/wild.mjs --check                # test anchors, flight lines and bounds
"""
import os
for library in ("OPENBLAS", "OMP", "MKL", "NUMEXPR"):
    os.environ[library + "_NUM_THREADS"] = "1"
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import tempfile

import numpy as np
from scipy import ndimage as ndi
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
INTERVAL = {"wild": 120, "dunes": 8, "grove": 20, "cascade": 25, "frost": 60,
            "canyon": 40, "isles": 35, "shore": 24}


def sat(t):
    return np.clip(t, 0, 1)


def smooth(a, b, t):
    h = sat((t - a) / (b - a))
    return h * h * (3 - 2 * h)


def ink(rgb):
    return np.array(list(bytes.fromhex(rgb)), dtype=np.float32)


def tint(a, b, t):
    return a + (b - a) * t[..., None]


def palette(values, *colours):
    """A continuous ramp through the given pigments."""
    stops, pigments = zip(*colours)
    i = np.linspace(0, 1, 512, dtype=np.float32)
    ramp = np.array([np.interp(i, stops, c) for c in zip(*[ink(x) for x in pigments])], dtype=np.float32).T
    return ramp[np.rint(511 * sat(values)).astype(np.int32)]


def blur(a, sigma):
    return ndi.gaussian_filter(a, sigma, mode="nearest", truncate=2.7)


def cast(h, step):
    """Orthographic hill shadow at a north-west sun angle, in metres."""
    skyline = h[0].copy()
    shade = np.zeros_like(h)
    fall = step * .93
    for j in range(1, len(h)):
        skyline[1:] = .17 * skyline[1:] + .83 * skyline[:-1] - fall
        skyline[0] = h[j, 0]
        shade[j] = np.maximum(0, skyline - h[j])
        np.maximum(h[j], skyline, out=skyline)
    return blur(smooth(0, 5 * step, shade), 1.15)


def diffuse(h, step, exaggeration):
    """North-up map with normalised hill illumination and restrained fill."""
    dz, dx = np.gradient(h, step)
    dx *= exaggeration
    dz *= exaggeration
    return (.61 * dx + .79 * dz + .62) / np.sqrt(1 + dx * dx + dz * dz)


def isoline(h, slope, gap, width):
    # Derivative scaling keeps the ink width stable, with no aliasing where
    # several successive contours would fall into a single output pixel.
    phase = h / gap
    d = np.abs(phase - np.rint(phase)) * gap / np.maximum(slope, .0001)
    return (1 - smooth(width * .18, width, d)) * smooth(.48, .125, slope / gap)


def surface(table, layer):
    zone = table["zone"]
    overview = zone == "wild"
    n, step = table["n"], table["step"]
    x = table["left"] + (np.arange(n, dtype=np.float32)[None, :] + .5) * step
    z = table["top"] + (np.arange(n, dtype=np.float32)[:, None] + .5) * step
    level, h, spill, stock, crowns, weather, fold = [layer[key] for key in table["layers"]]
    dry = (z < -3040)
    rock = np.maximum(h - level, 0)
    rough = blur(h, .87)
    broad = blur(h, 3.6)
    deep = ndi.uniform_filter(h, 31, mode="nearest")
    dz, dx = np.gradient(rough, step)
    slope = np.hypot(dz, dx)
    # Dunes and the open river plain have very shallow gradients. Exaggerate
    # them in illumination, never in the source used by the contour lines.
    steep = np.where(dry, 1.53 + 2.55 * smooth(290, 77, h), 1.31 + 1.65 * smooth(642, 81, h))
    main = diffuse(rough, step, steep)
    big = diffuse(broad, step, steep * 1.33)
    micro = diffuse(h, step, steep)
    darkness = cast(rough, step)
    bowl = np.tanh((rough - deep) / (step * 2.35))
    glow = np.tanh((h - broad) / (.84 * step))
    gleam = sat((.66 * main + .21 * big + .13 * micro + .82) * .517)
    illumination = .36 + .89 * gleam + .17 * bowl + .098 * glow - .32 * darkness
    # Bluer rock in shadow. Thin red sand and iron-rich beds cover the flanks.
    high = np.maximum(h, 0)
    colour = np.empty((n, n, 3), np.float32)
    if dry.any():
        lane = 1 - smooth(1160, 3320, fold)
        mesas = lane * smooth(135, 340, high) * smooth(-7920, -11100, z)
        peach = smooth(35, 110, level) + .56 * (weather - .54)
        sand = palette(peach, (0, "623a2d"), (.27, "99552e"), (.66, "c58642"), (1, "f4c370"))
        iron = palette(.44 + .51 * (high - 265) / 280 + .49 * (weather - .5),
                       (0, "652931"), (.42, "94402c"), (.77, "cc6536"), (1, "f0a060"))
        sand = tint(sand, iron, mesas)
        plateau = smooth(235, 915, high) * (1 - mesas)
        sand = tint(sand, tint(ink("785046"), ink("e1b07f"), smooth(432, 1940, high)), plateau * .89)
        scarp = smooth(3, 46, rock) + smooth(.22, 1.38, slope) * .41
        top = .71 * smooth(10, 183, rock) + .39 * weather + .057 * np.sin(high * .126)
        stone = palette(top, (0, "562732"), (.51, "984330"), (.82, "d07643"), (1, "efb061"))
        sand = tint(sand, stone, sat(scarp) * .91)
        colour[dry[:, 0]] = sand[dry[:, 0]]
        del sand, iron, stone, peach, plateau, top, scarp, mesas, lane
    if not dry.all():
        # Canopy extent is sampled from the live Stands lots. Where one pixel
        # spans several crowns, the broad stand and elevation masks take over.
        land = palette(sat(.45 * weather + .37 * smooth(5, 362, high) + .125 * glow),
                       (0, "153d41"), (.27, "276150"), (.51, "66824b"), (.7, "9c995f"), (1, "b5966c"))
        salt = smooth(-2950, -1340, z) * smooth(6600, 2980, z)
        marine = palette(.47 * weather + .51 * smooth(0, 560, high),
                         (0, "0e393f"), (.23, "19806c"), (.44, "5e9d69"), (.73, "b3b173"), (1, "ccbda3"))
        land = tint(land, marine, salt * .82)
        base = smooth(5, 38, level) * smooth(1340, 930, level)
        cover = sat(stock * 1.06) * base
        canopy = np.abs(crowns)
        evergreen = palette(weather, (0, "0b2a39"), (.42, "164a42"), (.72, "367251"), (1, "6a9667"))
        sprig = blur(sat(canopy / 11), .7)
        land = tint(land, evergreen, sat(cover * .56 + sprig * .62))
        autumn = smooth(12200, 13730, z) * smooth(15900, 14440, z) * smooth(2400, 720, np.abs(x - 480))
        reds = blur(sat(-crowns / 8), .85)
        patch = blur(reds, 4)
        foliage = smooth(.4, .76, fold) * cover * smooth(774, 460, h)
        rust = sat(.72 * reds + 1.44 * patch + foliage * (.15 + autumn * .95))
        rust *= (.43 + .57 * autumn) * smooth(3970, 6490, z)
        scarlet = palette(.27 + .42 * weather + .37 * reds + .16 * glow,
                          (0, "5b2335"), (.34, "9a2a31"), (.62, "d8492d"), (.83, "f17b3a"), (1, "f5bd66"))
        land = tint(land, scarlet, rust)
        if not overview:
            needles = diffuse(blur(canopy, .76), step, .42)
            illumination += (needles - .62) * .27 * base
        # Exposed basalt and snowy shoulders. The snowline shifts with
        # elevation, slope and the same underlying climate field in every view.
        bare = smooth(.19, .94, slope + .17 * (weather - .5)) * smooth(13, 69, high)
        ridge = palette(sat(.21 + .32 * weather + high * .00026 + .18 * bowl),
                        (0, "162b40"), (.45, "445460"), (.74, "8a8990"), (1, "b1a897"))
        land = tint(land, ridge, np.maximum(bare, smooth(610, 940, high) * .88))
        snow = smooth(880, 1260, h + (weather - .5) * 364 - slope * 245) * (1 - salt)
        ice = palette(.24 * weather + .85 * smooth(690, 1540, high),
                      (0, "415e76"), (.34, "6d91b0"), (.67, "b8d6e7"), (1, "e7f2f5"))
        land = tint(land, ice, snow)
        colour[~dry[:, 0]] = land[~dry[:, 0]]
        del land, evergreen, marine, ice, ridge, canopy, sprig, cover, scarlet, rust, patch, reds, bare
    illumination = np.clip(illumination, .29, 1.26)
    colour *= illumination[..., None]
    shade = smooth(.99, .28, illumination)
    colour = tint(colour, ink("09233b"), shade * .38)
    colour += ink("ffdb9e") * (.067 * smooth(1.09, 1.28, illumination))[..., None]
    # Print into a night chart, with generous room for white route symbols.
    # Preserve cool shadow detail and the differences between desert and ice.
    factor = np.where(dry, .79, .96 - .16 * smooth(600, 1270, high)).astype(np.float32)
    if overview:
        factor *= .83
    colour = tint(ink("061e36"), colour, factor)
    colour -= .49 * np.maximum(colour - 168, 0)
    # Engraved minor contours with a lighter, less frequent index contour.
    interval = INTERVAL[zone]
    elevation = blur(h, 1.25)
    grad = np.hypot(*np.gradient(elevation))
    minor = isoline(elevation, grad, interval, (1.02 if overview else 1.18))
    master = isoline(elevation, grad, interval * 5, (1.46 if overview else 1.99))
    colour = tint(colour, ink("061a2d"), minor * .32)
    colour = tint(colour, ink("ffdf9d"), master * .47)
    wet = (level <= 0) | (spill > 0)
    if wet.any():
        # The plunge pool and high spring are separate in altitude but
        # continuous in plan. Water stops exactly at the projected bank.
        edge = ndi.distance_transform_edt(wet).astype(np.float32) * step
        bank = ndi.distance_transform_edt(~wet).astype(np.float32) * step
        r = np.maximum(-level, spill)
        density = np.where(z > 6800, .64, 1).astype(np.float32)
        depth = .51 * smooth(0, 62, r) + .49 * smooth(0, 784 * density, edge)
        depth = np.maximum(depth, .79 * smooth(0, 815 * density, edge))
        depth += (weather - .5) * .11
        deepwater = palette(depth, (0, "42bbac"), (.145, "199694"), (.38, "0c626f"),
                            (.61, "114569"), (.86, "0a2d49"), (1, "0a263b"))
        froth = smooth(2.3 * step, .5 * step, edge)
        channel = smooth(105, 5, bank) * smooth(40, 2, level)
        sand = tint(ink("908570"), ink("eaca86"), smooth(.05, .64, weather))
        colour = tint(colour, sand, channel * .89)
        # A very thin tide line and two bands of shallows keep small islands
        # legible under flight instrumentation without drawing route symbols.
        bands = np.minimum(abs(edge - 44), abs(edge - 114))
        curl = (1 - smooth(.22, 1.07, bands / step)) * (1 - smooth(9, 22, step))
        deepwater = tint(deepwater, ink("88dbd6"), .24 * curl + .74 * froth)
        deepwater = tint(deepwater, ink("d4f7ec"), smooth(24, 91, spill) * .87)
        colour[wet] = deepwater[wet]
    # The source chart uses a print palette, without diffusion or dither.
    # Add rare sea and canopy inks to the swatch; on the whole-world plate
    # small glens and narrow surf lines still need distinct colours.
    swatch = np.rint(np.clip(colour, 0, 255)).astype(np.uint8)
    sample = swatch[::3, ::3].reshape(-1, 3)
    r, g, b = sample.astype(np.int16).T
    special = sample[((g > r + 27) & (b > r + 32)) | (r > 2.2 * g)]
    inks = np.concatenate((sample, special[::2])).reshape(-1, 1, 3)
    library = Image.fromarray(inks).quantize(256, method=Image.Quantize.MEDIANCUT)
    return Image.fromarray(swatch).quantize(palette=library, dither=Image.Dither.NONE)


def render(folder, zone, destination):
    table = json.loads((folder / (zone + ".json")).read_text())
    n = table["n"]
    layers = {key: np.fromfile(folder / (zone + "-" + key + ".f32"), "<f4").reshape(n, n)
              for key in table["layers"]}
    plate = surface(table, layers)
    rgb = np.asarray(plate.convert("RGB"))
    name = table["file"]
    source = destination / "source/pic/atlas" / Path(name).with_suffix(".png")
    target = destination / "runtime/pic/atlas" / name
    for directory in (source.parent, target.parent):
        directory.mkdir(exist_ok=True, parents=True)
    plate.save(source, compress_level=3)
    plate.convert("RGB").save(target, lossless=True, quality=60, method=2)
    for path in (source, target):
        with Image.open(path) as image:
            assert image.size == (n, n) and np.array_equal(rgb, np.asarray(image.convert("RGB"))), path
    print(json.dumps(dict(zone=zone, side=n, png=source.stat().st_size,
                          webp=target.stat().st_size, rgb_sha256=sha256(rgb.tobytes()).hexdigest())), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zones", nargs="*")
    parser.add_argument("--samples", type=Path, help="reuse fields previously sampled by wild.mjs")
    parser.add_argument("--output", type=Path, default=ROOT / "assets")
    args = parser.parse_args()
    zones = args.zones or list(INTERVAL)
    assert all(z in INTERVAL for z in zones)
    with tempfile.TemporaryDirectory() as directory:
        folder = args.samples or Path(directory)
        if not args.samples:
            subprocess.run(["node", str(Path(__file__).with_name("wild.mjs")), str(folder), *zones], check=True)
        for zone in zones:
            render(folder, zone, args.output)


if __name__ == "__main__":
    main()
