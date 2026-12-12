"""Rebuild the AR-043 Three-plane masters, face-offs and opt-in battle textures (Pillow, NumPy)."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2] / "assets"
SOURCE = ROOT / "source/pic/concept"
RUNTIME = ROOT / "runtime/bg/ar043"
FOES = ("zhuyan", "xiangliu", "kui", "paoxiao", "zhulong", "dijiang")
ACTORS = ("bifang", "divine", *FOES)
STAGE_SIZE = (3840, 1080)
TEXTURE_SIZE = (1536, 432)
LANCZOS = Image.Resampling.LANCZOS
# Mid-ground landmark's left edge and maximum height, measured on a 3840 x 1080 canvas.
LANDMARKS = {2: (730, 560), 3: (2180, 700), 4: (610, 570), 5: (1990, 560), 6: (750, 620)}


def master(number, component):
    return SOURCE / f"endless_war_kaiju{number:02d}_{component}.png"


def original(number, component, mode):
    path = SOURCE / "ar043-plates" / f"endless_war_kaiju{number:02d}_{component}_master.png"
    with Image.open(path) as im:
        return im.convert(mode)


def trim(image):
    return image.crop(image.getchannel("A").point(lambda value: 255 if value >= 8 else 0).getbbox())


def fit(image, max_width, max_height):
    scale = min(max_width / image.width, max_height / image.height, 1)
    return image.resize((round(image.width * scale), round(image.height * scale)), LANCZOS)


def save_texture(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "WEBP", lossless=True, exact=True, method=3)


def build_fighters():
    for actor in ACTORS:
        pose = "stand" if actor == "divine" else "ready"
        image = Image.open(SOURCE / f"endless_war_kaiju_{pose}_{actor}_v1.png").convert("RGBA")
        save_texture(fit(trim(image), 920, 920), RUNTIME / "fighters" / f"{actor}.webp")


def city_layers():
    """Reconnect the six production city planes; native centre and mirrored outer overscan."""
    sets = (("far",), ("city", "deck", "scale"), ("gravel", "fore"))
    result = []
    for group in sets:
        layers = [Image.open(ROOT / "runtime/bg/kaiju01" / (key + ".webp")).convert("RGBA") for key in group]
        source = layers[0]
        for layer in layers[1:]:
            source.alpha_composite(layer)
        margin_x = (STAGE_SIZE[0] - source.width) // 2
        margin_y = (STAGE_SIZE[1] - source.height) // 2
        rgba = np.asarray(source)
        expanded = np.pad(rgba, ((margin_y, margin_y), (margin_x, margin_x), (0, 0)), mode="symmetric")
        result.append(Image.fromarray(expanded))
    return result[0].convert("RGB"), result[1], result[2]


def panorama(centre, wings):
    """Preserve the entire original sky at centre. A second, unflipped landscape supplies lateral and lower overscan."""
    width, height = STAGE_SIZE
    x, y = np.arange(width), np.arange(height)
    # Overlap successive copies of the ambient peripheral plate, always in their original orientation.
    # Its own left and right cloud banks differ. The main position of the sun stays in the central plate.
    overlap = 384
    stride = wings.width - overlap
    wx = (x + 230) % stride
    wy = np.minimum(y, wings.height - 1)
    colours = np.asarray(wings)
    backdrop = colours[wy[:, None], wx].astype('float32')
    ramp = np.clip(wx / overlap, 0, 1)
    ramp = (ramp * ramp * (3 - 2 * ramp))[None, :, None]
    tail = colours[wy[:, None], np.minimum(wx + stride, wings.width - 1)]
    backdrop = tail * (1 - ramp) + backdrop * ramp

    left = (width - centre.width) // 2
    cx, cy = x - left, y
    central = np.asarray(centre)[np.clip(cy, 0, centre.height - 1)[:, None], np.clip(cx, 0, centre.width - 1)]
    def smooth(v):
        t = np.clip(v, 0, 1)
        return t * t * (3 - 2 * t)
    horizontal = smooth(np.minimum(cx, centre.width - 1 - cx) / 245)
    # A shallow crossfade joins the two native ground planes beneath the horizon.
    feather = 11 * np.sin(x / 107) + 14 * np.sin(x / 209)
    lower = smooth((centre.height - 1 - cy[:, None] - feather) / 116)
    amount = (horizontal[None, :] * lower)[:, :, None]
    return Image.fromarray((backdrop * (1 - amount) + central * amount).astype("uint8"))


def environment(number):
    far = panorama(original(number, "far", "RGB"), original(number, "wings", "RGB"))
    mid = Image.new("RGBA", STAGE_SIZE)
    left, height = LANDMARKS[number]
    landmark = fit(trim(original(number, "mid", "RGBA")), 1190, height)
    mid.alpha_composite(landmark, (left, 840 - landmark.height))
    near = Image.new("RGBA", STAGE_SIZE)
    floor = trim(original(number, "near", "RGBA"))
    step = floor.width - 160
    h = min(floor.height, 345)
    for col in range(-1, 4):
        segment = floor if col % 2 == 0 else ImageOps.mirror(floor)
        near.alpha_composite(segment.crop((0, 0, segment.width, h)), (col * step - 125, STAGE_SIZE[1] - h))
    return far, mid, near


def versus(number, layers):
    # The HUD and its texts are separate in the game. This is also an unlettered AR-049 reference frame.
    foe = FOES[number - 1]
    hero = "divine" if foe == "dijiang" else "bifang"
    centre = (960, 0, 2880, STAGE_SIZE[1])
    scene, landmark, foreground = (im.convert("RGBA").crop(centre) for im in layers)
    scene.alpha_composite(landmark)
    for actor, x, width, height in [(hero, 428, 765, 775), (foe, 1488, 910, 820)]:
        cutout = Image.open(RUNTIME / "fighters" / (actor + ".webp")).convert("RGBA")
        pose = fit(cutout, width, height)
        scene.alpha_composite(pose, (x - pose.width // 2, 960 - pose.height))
    scene.alpha_composite(foreground)
    scene.convert("RGB").save(master(number, "versus_v1"), compress_level=4)


def main():
    build_fighters()
    for number, foe in enumerate(FOES, start=1):
        layers = city_layers() if number == 1 else environment(number)
        for name, layer in zip(("far", "mid", "near"), layers):
            layer.save(master(number, "stage_" + name), compress_level=4)
            if number > 1:
                save_texture(layer.resize(TEXTURE_SIZE, LANCZOS), RUNTIME / foe / (name + ".webp"))
        versus(number, layers)


if __name__ == "__main__":
    main()
