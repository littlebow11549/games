"""Bake AR-002 painted tiles into runtime assets for the plan-A painted map.

Outputs (assets/runtime/stage-art/):
  painted_1-1.webp       composite of the five tiles (seam between D1/D2 feathered)
  painted_1-1_mask.png   half-res packed masks: R water, G foliage, B light
  painted_1-1_fx.webp    falling petal/leaf atlas (4x2)
  painted_1-1.json       layout, world scale and collision rows

Collision is derived from the floor colour (warm beige) and corrected with EXCLUDE boxes
for painted wall faces that share the floor colour. Run with --preview to write an overlay.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'assets/source/pic/scene/map_1-1'
OUT = ROOT / 'assets/runtime/stage-art'
P = 'brave_guy_map_1-1_'

ROOM = 1254
X0 = 887                      # rooms start right of the side corridor column
TOP = 176                     # D2 sticks out above C; shift everything down by this
# tile: (name, x, y, crop box in tile px or None)
SEAM = 1248 + TOP             # D2 above, D1 below, in canvas px
FEATHER = 36
TILES = [
    ('D2_corridor_high', 0, -176 + TOP),
    ('D1_corridor_low', 0, 899 + TOP),
    ('C_hall', X0, 0 + TOP),
    ('B_lockers', X0, ROOM + TOP),
    ('A_start', X0, 2 * ROOM + TOP),
]
W, H = X0 + ROOM, 3 * ROOM + TOP

UNITS_PER_ROOM = 24.0         # world units across one 1254 px room
STRETCH = 1.39                # 1 / sin(46°): the fixed camera foreshortens z back to the painting
CELL = 1.4                    # collision grid cell (world units)
PAD = 320                     # reflected border around the canvas (px)

# Painted wall faces / props that the colour test mistakes for floor (canvas px boxes).
EXCLUDE = [
    (X0 + 0, TOP + 0, X0 + ROOM, TOP + 345),        # C north facade, clocks, lockers, door
    (X0 + 1068, TOP, X0 + ROOM, TOP + ROOM),         # C east wall cap
    (X0 + 1068, TOP + 2 * ROOM, X0 + ROOM, TOP + 2 * ROOM + 480),   # A east wall above the door
    (X0 + 1068, TOP + 2 * ROOM + 740, X0 + ROOM, TOP + 3 * ROOM),   # A east wall below the door
    (X0 + 300, TOP + 2 * ROOM, X0 + 520, TOP + 2 * ROOM + 230),   # A north-west window wall
    (X0 + 760, TOP + 2 * ROOM, X0 + 1000, TOP + 2 * ROOM + 230),  # A north-east lamp wall
    (60, TOP - 176 + 330, 590, TOP - 176 + 520),    # D2 top wall face with window
]


def floor_mask(img):
    h, s, v = [np.asarray(c).astype(float) for c in img.convert('HSV').split()]
    h = h * 360 / 255; s /= 255; v /= 255
    m = (h > 12) & (h < 38) & (s > .22) & (s < .62) & (v > .6)
    im = Image.fromarray((m * 255).astype('uint8'))
    im = im.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
    return np.asarray(im) > 0


def paste_tile(canvas, layer, img, x, y, name):
    """Paste with the D1/D2 seam: D2 keeps rows above SEAM, D1 rows below, feathered."""
    a = np.ones((img.height, img.width), dtype=float)
    rows = np.arange(img.height)[:, None] + y
    if name.startswith('D2'):
        a *= np.clip((SEAM + FEATHER - rows) / (2 * FEATHER), 0, 1)
    elif name.startswith('D1'):
        a *= np.clip((rows - (SEAM - FEATHER)) / (2 * FEATHER), 0, 1)
    alpha = Image.fromarray((a * 255).astype('uint8'))
    canvas.paste(img, (x, y), alpha)
    if layer is not None:
        layer.paste(Image.fromarray(np.where(a > .5, 255, 0).astype('uint8')), (x, y), alpha)


def main():
    preview = '--preview' in sys.argv
    comp = Image.new('RGB', (W, H), (122, 150, 72))
    masks = {k: Image.new('L', (W, H), 0) for k in ('water', 'foliage', 'light')}
    floor = Image.new('L', (W, H), 0)
    for name, x, y in TILES:
        img = Image.open(SRC / f'{P}{name}.png').convert('RGB')
        paste_tile(comp, None, img, x, y, name)
        for k in masks:
            paste_tile(masks[k], None, Image.open(SRC / f'{P}{name}_mask_{k}.png').convert('L'), x, y, name)
        f = Image.fromarray((floor_mask(img) * 255).astype('uint8'))
        paste_tile(floor, None, f, x, y, name)
    fl = np.asarray(floor) > 127
    for x0, y0, x1, y1 in EXCLUDE:
        fl[y0:y1, x0:x1] = False
    fl &= ~(np.asarray(masks['water']) > 127)
    fl[TOP + 345:TOP + 430, X0 + 540:X0 + 720] = True   # warm light pool in front of the C door

    ppu = ROOM / UNITS_PER_ROOM                 # px per world unit along x
    cx, cz = CELL * ppu, CELL * ppu / STRETCH   # cell size in px
    cols, rows = int(W // cx), int(H // cz)
    grid = np.zeros((rows, cols), dtype=bool)
    for r in range(rows):
        for c in range(cols):
            blk = fl[int(r * cz):int((r + 1) * cz), int(c * cx):int((c + 1) * cx)]
            grid[r, c] = blk.mean() > .72
    # keep the component connected to the start
    def cell_of(px, py): return int(py // cz), int(px // cx)
    start = cell_of(X0 + 627, TOP + 2 * ROOM + 1000)
    exitc = cell_of(X0 + 627, TOP + 395)
    boss = cell_of(X0 + 627, TOP + 640)
    seen = {start}; todo = [start]
    while todo:
        r, c = todo.pop()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (r + dr, c + dc)
            if 0 <= q[0] < rows and 0 <= q[1] < cols and grid[q] and q not in seen:
                seen.add(q); todo.append(q)
    near = lambda k: min(seen, key=lambda q: (q[0] - k[0]) ** 2 + (q[1] - k[1]) ** 2)
    exitc, boss = near(exitc), near(boss)
    print('exit', exitc, 'boss', boss)
    n = max(rows, cols)
    lines = []
    for r in range(n):
        line = ''
        for c in range(n):
            q = (r, c)
            ch = '#'
            if q in seen: ch = 'S' if q == start else 'E' if q == exitc else 'B' if q == boss else '.'
            line += ch
        lines.append(line)

    # Garden filler: D1's clean flower-bed tail, tiled with alternating flips. It fills the empty
    # corner left of A, the strip above C and a border around the canvas, so no flat colour or
    # mirrored wall ever shows at the edge.
    tail = np.asarray(Image.open(SRC / f'{P}D1_corridor_low.png').convert('RGB'))[1420:1774]
    def garden(w, h, ch):
        th, tw = tail.shape[:2]
        out = np.zeros((h, w, 3), dtype=np.uint8)
        for j, y in enumerate(range(0, h, th)):
            for i, x in enumerate(range(0, w, tw)):
                t = tail[::-1] if j % 2 else tail
                t = t[:, ::-1] if i % 2 else t
                out[y:y + th, x:x + tw] = t[:h - y, :w - x]
        return out if ch == 3 else np.zeros((h, w), dtype=np.uint8)
    holes = Image.new('L', (W, H), 0)
    hd = holes.load()
    from PIL import ImageDraw
    ImageDraw.Draw(holes).rectangle([0, 899 + TOP + 1774, X0 - 1, H], fill=255)
    ImageDraw.Draw(holes).rectangle([X0, 0, W, TOP - 1], fill=255)
    def fill_and_pad(img, rgb):
        big = Image.fromarray(garden(W + 2 * PAD, H + 2 * PAD, 3 if rgb else 1))
        edge = Image.new('L', (W, H), 255)
        ImageDraw.Draw(edge).rectangle([0, 0, W - 1, H - 1], outline=0, width=1)
        edge = edge.filter(ImageFilter.GaussianBlur(14))
        keepm = Image.fromarray(np.minimum(np.asarray(edge), 255 - np.asarray(holes.filter(ImageFilter.GaussianBlur(10)))))
        big.paste(img, (PAD, PAD), keepm)
        return big
    comp = fill_and_pad(comp, True)
    masks = {k: fill_and_pad(m, False) for k, m in masks.items()}
    OUT.mkdir(parents=True, exist_ok=True)
    comp.save(OUT / 'painted_1-1.webp', quality=90, method=6)
    packed = Image.merge('RGB', [masks['water'], masks['foliage'], masks['light']]).resize((comp.width // 2, comp.height // 2), Image.BILINEAR)
    packed.save(OUT / 'painted_1-1_mask.png', optimize=True)
    Image.open(SRC / f'{P}fx_particles.png').save(OUT / 'painted_1-1_fx.webp', quality=92, method=6)
    meta = {
        'size': [W, H], 'pad': PAD, 'unitsPerPx': 1 / ppu, 'stretch': STRETCH, 'cell': CELL,
        'gridPx': [cx, cz], 'rows': lines,
        # Room-by-room progression: wave k fights in waveRooms[k]; a red gate stays shut until
        # wave `after` is cleared. side = which side of the line the gate keeps you on (+1 = +axis).
        'rooms': {
            'C': [X0, TOP, X0 + ROOM, TOP + ROOM],
            'B': [X0, TOP + ROOM, X0 + ROOM, TOP + 2 * ROOM],
            'A': [X0, TOP + 2 * ROOM, X0 + ROOM, TOP + 3 * ROOM],
            'D': [0, 0, X0, H],
        },
        'waveRooms': ['A', 'B', 'C'], 'bossRoom': 'C',
        'gates': [
            {'axis': 'z', 'at': TOP + 2 * ROOM, 'from': X0 + 500, 'to': X0 + 755, 'side': 1, 'after': 0},
            {'axis': 'z', 'at': TOP + ROOM, 'from': X0 + 480, 'to': X0 + 770, 'side': 1, 'after': 1},
            {'axis': 'x', 'at': X0, 'from': TOP + ROOM + 490, 'to': TOP + ROOM + 720, 'side': 1, 'after': 1},
        ],
    }
    (OUT / 'painted_1-1.json').write_text(json.dumps(meta, ensure_ascii=False))
    print('canvas', W, H, 'grid', cols, rows, 'n', n, 'walk', len(seen))

    if preview:
        comp = comp.crop((PAD, PAD, PAD + W, PAD + H))
        ov = comp.copy().convert('RGBA')
        lay = Image.new('RGBA', comp.size, (0, 0, 0, 0))
        px = lay.load()
        from PIL import ImageDraw
        d = ImageDraw.Draw(lay)
        for (r, c) in seen:
            d.rectangle([c * cx, r * cz, (c + 1) * cx - 1, (r + 1) * cz - 1], fill=(0, 160, 255, 90), outline=(0, 90, 200, 160))
        for q, col in ((start, (0, 255, 0, 255)), (exitc, (255, 0, 0, 255)), (boss, (255, 0, 255, 255))):
            r, c = q
            d.rectangle([c * cx, r * cz, (c + 1) * cx, (r + 1) * cz], fill=col)
        ov.alpha_composite(lay)
        out = sys.argv[sys.argv.index('--preview') + 1]
        ov.convert('RGB').resize((W // 3, H // 3)).save(out)


if __name__ == '__main__':
    main()
