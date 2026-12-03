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
OUT = ROOT / 'assets/runtime/stage-art'

UNITS_PER_ROOM = 24.0         # world units across one 1254 px room
STRETCH = 1.39                # 1 / sin(46°): the fixed camera foreshortens z back to the painting
CELL = 1.4                    # collision grid cell (world units)
PAD = 320                     # filler border around the canvas (px)
ROOM = 1254

# ---- 1-1 campus garden
X0, TOP = 887, 176            # rooms start right of the side corridor; D2 sticks out above C
STAGE_11 = dict(
    src='map_1-1', size=(X0 + ROOM, 3 * ROOM + TOP), bg=(122, 150, 72), seam=1248 + TOP, feather=36,
    tiles=[('D2_corridor_high', 0, -176 + TOP), ('D1_corridor_low', 0, 899 + TOP), ('C_hall', X0, TOP),
           ('B_lockers', X0, ROOM + TOP), ('A_start', X0, 2 * ROOM + TOP)],
    hsv=((12, 38), (.22, .62), .6),
    # painted wall faces / props that the colour test mistakes for floor (canvas px boxes)
    exclude=[
        (X0 + 0, TOP + 0, X0 + ROOM, TOP + 345),        # C north facade, clocks, lockers, door
        (X0 + 1068, TOP, X0 + ROOM, TOP + ROOM),         # C east wall cap
        (X0 + 1068, TOP + 2 * ROOM, X0 + ROOM, TOP + 2 * ROOM + 480),   # A east wall above the door
        (X0 + 1068, TOP + 2 * ROOM + 740, X0 + ROOM, TOP + 3 * ROOM),   # A east wall below the door
        (X0 + 300, TOP + 2 * ROOM, X0 + 520, TOP + 2 * ROOM + 230),   # A north-west window wall
        (X0 + 760, TOP + 2 * ROOM, X0 + 1000, TOP + 2 * ROOM + 230),  # A north-east lamp wall
        (60, TOP - 176 + 330, 590, TOP - 176 + 520),    # D2 top wall face with window
    ],
    force=[(X0 + 540, TOP + 345, X0 + 720, TOP + 430),   # warm light pool in front of the C door
           (1097, 1620, 1243, 2470), (1755, 1790, 1901, 2470)],  # B side lanes in the hedge/locker shadow
    start=(X0 + 627, TOP + 2 * ROOM + 1000), exit=(X0 + 627, TOP + 395), boss=(X0 + 627, TOP + 640),
    # filler: D1's clean flower-bed tail; holes = empty corner left of A and the strip above C
    filler=('D1_corridor_low', (0, 1420, 887, 1774)),
    holes=[(0, 899 + TOP + 1774, X0 - 1, 3 * ROOM + TOP), (X0, 0, X0 + ROOM, TOP - 1)],
    rooms={'C': [X0, TOP, X0 + ROOM, TOP + ROOM], 'B': [X0, TOP + ROOM, X0 + ROOM, TOP + 2 * ROOM],
           'A': [X0, TOP + 2 * ROOM, X0 + ROOM, TOP + 3 * ROOM], 'D': [0, 0, X0, 3 * ROOM + TOP]},
    waveRooms=['A', 'B', 'C'], bossRoom='C',
    gates=[
        {'axis': 'z', 'at': TOP + 2 * ROOM, 'from': X0 + 500, 'to': X0 + 755, 'side': 1, 'after': 0},
        {'axis': 'z', 'at': TOP + ROOM, 'from': X0 + 480, 'to': X0 + 770, 'side': 1, 'after': 1},
        {'axis': 'x', 'at': X0, 'from': TOP + ROOM + 490, 'to': TOP + ROOM + 720, 'side': 1, 'after': 1},
    ],
)
# ---- 1-0 dorm: B lounge above A bedroom; starry night outside the walls
STAGE_10 = dict(
    src='map_1-0', size=(ROOM, 2 * ROOM), bg=(46, 34, 78),
    tiles=[('B_lounge', 0, 0), ('A_bedroom', 0, ROOM)],
    hsv=((12, 56), (.26, .8), .5),
    exclude=[
        (0, 0, ROOM, 330),                                # B north wall face, windows, door
        (130, 380, 660, 640), (600, 745, 900, 920), (890, 745, 1130, 990),  # B sofa, low shelf, beanbags
        (0, ROOM, 520, ROOM + 305), (740, ROOM, ROOM, ROOM + 305),        # A north wall either side of the opening
        (105, ROOM + 200, 295, ROOM + 565), (945, ROOM + 130, 1160, ROOM + 545),  # A bed, wardrobe
        (85, ROOM + 655, 290, ROOM + 1065), (885, ROOM + 605, 1180, ROOM + 1055),  # A bookshelf, desk + chair
    ],
    force=[(470, ROOM + 500, 785, ROOM + 815), (560, 330, 700, 400)],   # moon rug, door threshold
    start=(627, ROOM + 1000), exit=(627, 360), boss=(627, 640),
    filler=('A_bedroom', (0, 1150, 1254, 1254)), holes=[],
    rooms={'B': [0, 0, ROOM, ROOM], 'A': [0, ROOM, ROOM, 2 * ROOM]},
    waveRooms=['A', 'B'], bossRoom=None, outside=0x2e224e, fx='painted_1-1_fx.webp',
    gates=[{'axis': 'z', 'at': ROOM, 'from': 505, 'to': 760, 'side': 1, 'after': 0}],
)

# ---- Stages delivered as a straight south→north chain of square rooms (AR-004…AR-017).
# Floor is found automatically from each room's cleared centre (see auto_floor); rooms overlap
# by OVERLAP px and cross-fade so the seam reads as one floor. Wave k fights in room k; the gate
# between room k and k+1 opens after wave k. Doors sit at x 500–754 (shared spec 2b).
OVERLAP = 48
def chain(sid, rooms, fx, bg=(40, 40, 50), tol=1.0, exclude=(), force=(), start=None, dark=-.15, refs=None, smooth_open=True):
    n = len(rooms)
    H = n * ROOM - (n - 1) * OVERLAP
    ys = [(n - 1 - i) * (ROOM - OVERLAP) for i in range(n)]          # A at the bottom
    tiles = [(rooms[i], 0, ys[i]) for i in reversed(range(n))]         # paste top first: lower rooms fade over
    ids = [chr(65 + i) for i in range(n)]
    rects = {k: [0, ys[i], ROOM, ys[i] + ROOM] for i, k in enumerate(ids)}
    gates = [{'axis': 'z', 'at': (n - 1 - i) * (ROOM - OVERLAP) + OVERLAP // 2, 'from': 500, 'to': 754, 'side': 1, 'after': i}
             for i in range(n - 1)]
    top = 0
    doors = {r: ([250] if i < n - 1 else []) + ([1000] if i > 0 else []) for i, r in enumerate(rooms)}
    return dict(src=f'map_{sid}', size=(ROOM, H), bg=bg, tiles=tiles, auto=True, tol=tol, dark=dark, refs=refs or {}, smooth_open=smooth_open, overlap=OVERLAP, doors=doors,
                # outer walls: every chain room keeps its side walls within ~150 px of the edges
                exclude=list(exclude) + [(0, 0, 115, H), (1140, 0, ROOM, H), (0, 0, ROOM, 85), (0, H - 75, ROOM, H)],
                # door corridors across the outer band between rooms only (never deep into a room: props stand there)
                force=list(force) + [(515, ys[i] - 110, 739, ys[i] + OVERLAP + 110) for i in range(n - 1)],
                start=start or (627, H - 260), exit=(627, top + 330), boss=(627, top + 640),
                filler=(rooms[0], (0, ROOM - 90, ROOM, ROOM)), holes=[],
                rooms=rects, waveRooms=ids, bossRoom=ids[-1], gates=gates, fx=fx)

FX = {k: f'painted_fx_{k}.webp' for k in ('dusk_leaves', 'forest', 'embers', 'paper', 'coins', 'rift')}
STAGES = {'1-1': STAGE_11, '1-0': STAGE_10,
    '1-2': chain('1-2', ['A_entry', 'B_practice', 'C_main'], 'painted_1-1_fx.webp',
                 force=[(515, 2460, 739, 2712), (515, 1254, 739, 1506)]),   # shaded fence gaps south of each door
    '1-3': chain('1-3', ['A_office', 'B_square', 'C_podium'], 'painted_1-1_fx.webp'),
    '1-4': chain('1-4', ['A_arena'], FX['dusk_leaves'], tol=1.5),
    '2-1': chain('2-1', ['A_edge', 'B_maze', 'C_clearing'], FX['forest'], dark=-.7,
                 refs={'B_maze': [(100, 660, 170, 720), (1090, 690, 1135, 745)]},   # dirt paths around the roots
                 force=[(200, 1206 + 60, 1060, 1206 + 225),     # B: path along the north wall to both maze entries
                        (100, 1760, 180, 2080),                  # B: dirt lane west of the signpost
                        (300, 1850, 560, 2000),                  # B: open the rock at the root tip (user: hollow it out)
                        (740, 1758, 1180, 1850), (1100, 1620, 1180, 2140), (740, 1758, 812, 2140)]),  # B: lanes round the mushroom alcove
    '2-2': chain('2-2', ['A_gate', 'B_plaza'], FX['embers']),
    '3-0': chain('3-0', ['A_office'], FX['paper'], start=(627, 880)),
    '3-1': chain('3-1', ['A_entry', 'B_hall', 'C_clock'], FX['paper']),
    '3-2': chain('3-2', ['A_cubicles', 'B_pantry', 'C_floor'], FX['paper']),
    '3-5': chain('3-5', ['A_terrace', 'B_office'], FX['paper']),
    '3-3': chain('3-3', ['A_hallway', 'B_meeting'], FX['paper'], smooth_open=False),   # whiteboards read as smooth floor
    '3-4': chain('3-4', ['A_stations', 'B_wall'], FX['paper']),
    '3-6': chain('3-6', ['A_files', 'B_tollgate', 'C_vault'], FX['coins']),
    '3-7': chain('3-7', ['A_corridor', 'B_border', 'C_hall'], FX['paper']),
    '4-1': chain('4-1', ['A_core'], FX['rift']),
}



def floor_mask(img, hsv):
    (h0, h1), (s0, s1), v0 = hsv
    h, s, v = [np.asarray(c).astype(float) for c in img.convert('HSV').split()]
    h = h * 360 / 255; s /= 255; v /= 255
    m = (h > h0) & (h < h1) & (s > s0) & (s < s1) & (v > v0)
    im = Image.fromarray((m * 255).astype('uint8'))
    im = im.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
    return np.asarray(im) > 0


def auto_floor(img, tol=1.0, doors=(), dark=-.15, refs=()):
    """Floor = pixels close to the room's cleared centre colour. Compared on a blurred copy (so
    tile seams, court lines and carpet weave do not break it), chroma weighted over brightness
    (so light pools still count as floor)."""
    a = np.asarray(img.filter(ImageFilter.GaussianBlur(5))).astype(float)
    # References: the cleared centre, plus the floor just inside each door (often under a lamp).
    # Extra refs (x0, y0, x1, y1): floor samples for rooms whose centre is a prop (forest maze).
    spots = [(450, 450, 800, 800)] + [(560, y - 60, 694, y + 60) for y in doors] + list(refs)
    lum = a.mean(2) + 1
    m = np.zeros(lum.shape, bool)
    for x0, y0, x1, y1 in spots:
        ref = np.median(a[y0:y1, x0:x1].reshape(-1, 3), axis=0); rl = ref.mean() + 1
        chroma = np.abs(a / lum[..., None] - ref / rl).sum(2)
        m |= (chroma < .16 * tol) & (np.abs(np.log(lum / rl)) < .45 * tol)
    # Lamp pools tint the floor warm and bright enough to fail the test above. Accept such pixels
    # when the surface is smooth (props, fences and walls carry outlines and texture) and they touch
    # the floor already found.
    g = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(2))).astype(float)
    grad = np.hypot(np.diff(g, axis=0, append=g[-1:]), np.diff(g, axis=1, append=g[:, -1:]))
    rough = np.asarray(Image.fromarray(np.clip(grad * 20, 0, 255).astype('uint8')).filter(ImageFilter.BoxBlur(12))) / 20
    ref = np.median(a[450:800, 450:800].reshape(-1, 3), axis=0); rl = ref.mean() + 1
    chroma = np.abs(a / lum[..., None] - ref / rl).sum(2); ll = np.log(lum / rl)
    lit = (rough < 1.6) & (chroma < .6 * tol) & (ll > dark) & (ll < 1.1)   # lamp pools are brighter (shaded paths: per-stage dark)
    grown = m.copy()
    for _ in range(40):                 # at most ~160 px beyond the floor already found
        nxt = grown | (lit & np.asarray(Image.fromarray((grown * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0)
        if (nxt == grown).all(): break
        grown = nxt
    m = grown
    im = Image.fromarray((m * 255).astype('uint8'))
    im = im.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
    return np.asarray(im) > 0


def paste_tile(canvas, layer, img, x, y, name, SEAM=None, FEATHER=0, OVL=0):
    """Paste with the D1/D2 seam (1-1): D2 keeps rows above SEAM, D1 rows below, feathered."""
    a = np.ones((img.height, img.width), dtype=float)
    rows = np.arange(img.height)[:, None] + y
    if SEAM is None and OVL and y > 0: a *= np.clip((rows - y) / OVL, 0, 1)   # fade over the tile above
    if SEAM is None: pass
    elif name.startswith('D2'):
        a *= np.clip((SEAM + FEATHER - rows) / (2 * FEATHER), 0, 1)
    elif name.startswith('D1'):
        a *= np.clip((rows - (SEAM - FEATHER)) / (2 * FEATHER), 0, 1)
    alpha = Image.fromarray((a * 255).astype('uint8'))
    canvas.paste(img, (x, y), alpha)
    if layer is not None:
        layer.paste(Image.fromarray(np.where(a > .5, 255, 0).astype('uint8')), (x, y), alpha)


def build(sid, preview=None):
    C = STAGES[sid]
    W, H = C['size']
    SRC = ROOT / 'assets/source/pic/scene' / C['src']
    P = f'brave_guy_{C["src"]}_'
    seam = dict(SEAM=C.get('seam'), FEATHER=C.get('feather', 0), OVL=C.get('overlap', 0))
    comp = Image.new('RGB', (W, H), C['bg'])
    masks = {k: Image.new('L', (W, H), 0) for k in ('water', 'foliage', 'light')}
    floor = Image.new('L', (W, H), 0)
    for name, x, y in C['tiles']:
        img = Image.open(SRC / f'{P}{name}.png').convert('RGB')
        paste_tile(comp, None, img, x, y, name, **seam)
        for k in masks:
            paste_tile(masks[k], None, Image.open(SRC / f'{P}{name}_mask_{k}.png').convert('L'), x, y, name, **seam)
        f = Image.fromarray(((auto_floor(img, C['tol'], C['doors'].get(name, ()), C.get('dark', -.15), C.get('refs', {}).get(name, ())) if C.get('auto') else floor_mask(img, C['hsv'])) * 255).astype('uint8'))
        paste_tile(floor, None, f, x, y, name, **seam)
    fl = np.asarray(floor) > 127
    for x0, y0, x1, y1 in C['exclude']:
        fl[y0:y1, x0:x1] = False
    fl &= ~(np.asarray(masks['water']) > 127)
    for x0, y0, x1, y1 in C['force']:
        fl[y0:y1, x0:x1] = True

    ppu = ROOM / UNITS_PER_ROOM                 # px per world unit along x
    cx, cz = CELL * ppu, CELL * ppu / STRETCH   # cell size in px
    cols, rows = int(W // cx), int(H // cz)
    grid = np.zeros((rows, cols), dtype=bool)
    for r in range(rows):
        for c in range(cols):
            blk = fl[int(r * cz):int((r + 1) * cz), int(c * cx):int((c + 1) * cx)]
            grid[r, c] = blk.mean() > .72
    # forced boxes win by cell centre, so a box never misses a cell by a few pixels
    for x0, y0, x1, y1 in C['force']:
        for r in range(rows):
            for c in range(cols):
                if x0 <= (c + .5) * cx < x1 and y0 <= (r + .5) * cz < y1: grid[r, c] = True
    # Chain rooms: open closed cells next to open ones whose art is smooth like floor (lamp pools,
    # shaded wall bases), repeatedly. Never across the band outside the rooms between doors, never
    # inside an exclude box, never on white props (whiteboards, screens).
    if C.get('overlap') and C.get('auto') and C.get('smooth_open', True):
        gimg = np.asarray(comp.convert('L').filter(ImageFilter.GaussianBlur(2))).astype(float)
        grad = np.hypot(np.diff(gimg, axis=0, append=gimg[-1:]), np.diff(gimg, axis=1, append=gimg[:, -1:]))
        rough = np.asarray(Image.fromarray(np.clip(grad * 20, 0, 255).astype('uint8')).filter(ImageFilter.BoxBlur(6))) / 20
        seams = [g['at'] for g in C['gates']]
        def floorish(r, c):
            x0, y0, mx, my = int(c * cx), int(r * cz), (c + .5) * cx, (r + .5) * cz
            if any(abs(my - at) < 150 for at in seams) and not 515 <= mx < 739: return False
            if any(e[0] <= mx < e[2] and e[1] <= my < e[3] for e in C['exclude']): return False
            blk = rough[y0:int(y0 + cz), x0:int(x0 + cx)]
            return blk.size and np.mean(blk < 1.4) > .7 and gimg[y0:int(y0 + cz), x0:int(x0 + cx)].mean() < 215
        for _ in range(6):
            add = [(r, c) for r in range(rows) for c in range(cols) if not grid[r, c]
                   and any(0 <= r + a2 < rows and 0 <= c + b2 < cols and grid[r + a2, c + b2] for a2, b2 in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                   and floorish(r, c)]
            if not add: break
            for q in add: grid[q] = True
    # keep the component connected to the start
    def cell_of(px, py): return int(py // cz), int(px // cx)
    start, exitc, boss = cell_of(*C['start']), cell_of(*C['exit']), cell_of(*C['boss'])
    seen = {start}; todo = [start]
    while todo:
        r, c = todo.pop()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (r + dr, c + dc)
            if 0 <= q[0] < rows and 0 <= q[1] < cols and grid[q] and q not in seen:
                seen.add(q); todo.append(q)
    near = lambda k: min(seen, key=lambda q: (q[0] - k[0]) ** 2 + (q[1] - k[1]) ** 2)
    exitc, boss = near(exitc), near(boss)
    print(sid, 'exit', exitc, 'boss', boss)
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

    # Filler: a clean strip of one tile, tiled with alternating flips. It fills the holes and a
    # border around the canvas, so no flat colour or mirrored wall ever shows at the edge.
    fname, (fx0, fy0, fx1, fy1) = C['filler']
    tail = np.asarray(Image.open(SRC / f'{P}{fname}.png').convert('RGB'))[fy0:fy1, fx0:fx1]
    def garden(w, h, ch):
        th, tw = tail.shape[:2]
        out = np.zeros((h, w, 3), dtype=np.uint8)
        for j, y in enumerate(range(0, h, th)):
            for i, x in enumerate(range(0, w, tw)):
                t = tail[::-1] if j % 2 else tail
                t = t[:, ::-1] if i % 2 else t
                out[y:y + th, x:x + tw] = t[:h - y, :w - x]
        return out if ch == 3 else np.zeros((h, w), dtype=np.uint8)
    from PIL import ImageDraw
    holes = Image.new('L', (W, H), 0)
    for box in C['holes']:
        ImageDraw.Draw(holes).rectangle(list(box), fill=255)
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
    out = f'painted_{sid}'
    comp.save(OUT / f'{out}.webp', quality=90, method=6)
    packed = Image.merge('RGB', [masks['water'], masks['foliage'], masks['light']]).resize((comp.width // 2, comp.height // 2), Image.BILINEAR)
    packed.save(OUT / f'{out}_mask.png', optimize=True)
    if not C.get('fx'):
        Image.open(SRC / f'{P}fx_particles.png').save(OUT / f'{out}_fx.webp', quality=92, method=6)
    elif C['fx'].startswith('painted_fx_') and not (OUT / C['fx']).exists():
        Image.open(ROOT / 'assets/source/pic/scene/fx' / C['fx'].replace('painted_fx_', 'brave_guy_fx_').replace('.webp', '.png')).save(OUT / C['fx'], quality=92, method=6)
    meta = {
        'size': [W, H], 'pad': PAD, 'unitsPerPx': 1 / ppu, 'stretch': STRETCH, 'cell': CELL,
        'gridPx': [cx, cz], 'rows': lines,
        # Room-by-room progression: wave k fights in waveRooms[k]; a light gate stays shut until
        # wave `after` is cleared. side = which side of the line the gate keeps you on (+1 = +axis).
        'rooms': C['rooms'], 'waveRooms': C['waveRooms'], 'bossRoom': C['bossRoom'], 'gates': C['gates'],
    }
    if C.get('auto') and C.get('outside') is None:   # far background = average colour of the canvas edge
        e = np.asarray(comp)[:PAD // 2].reshape(-1, 3).mean(0)
        meta['outside'] = int(e[0]) << 16 | int(e[1]) << 8 | int(e[2])
    for k in ('fx', 'outside'):
        if C.get(k) is not None: meta[k] = C[k]
    (OUT / f'{out}.json').write_text(json.dumps(meta, ensure_ascii=False))
    print(sid, 'canvas', W, H, 'grid', cols, rows, 'n', n, 'walk', len(seen))

    if preview:
        comp = comp.crop((PAD, PAD, PAD + W, PAD + H))
        ov = comp.copy().convert('RGBA')
        lay = Image.new('RGBA', comp.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for (r, c) in seen:
            d.rectangle([c * cx, r * cz, (c + 1) * cx - 1, (r + 1) * cz - 1], fill=(0, 160, 255, 90), outline=(0, 90, 200, 160))
        for q, col in ((start, (0, 255, 0, 255)), (exitc, (255, 0, 0, 255)), (boss, (255, 0, 255, 255))):
            r, c = q
            d.rectangle([c * cx, r * cz, (c + 1) * cx, (r + 1) * cz], fill=col)
        ov.alpha_composite(lay)
        ov.convert('RGB').resize((W // 3, H // 3)).save(preview)
        # Suspects: closed cells next to open ones whose art is smooth like floor (QA aid only).
        g = np.asarray(comp.convert('L').filter(ImageFilter.GaussianBlur(2))).astype(float)
        grad = np.hypot(np.diff(g, axis=0, append=g[-1:]), np.diff(g, axis=1, append=g[:, -1:]))
        rough = np.asarray(Image.fromarray(np.clip(grad * 20, 0, 255).astype('uint8')).filter(ImageFilter.BoxBlur(6))) / 20
        sus = []
        for r in range(rows):
            for c in range(cols):
                if (r, c) in seen or not any((r + a2, c + b2) in seen for a2, b2 in ((1, 0), (-1, 0), (0, 1), (0, -1))): continue
                x0, y0 = int(c * cx), int(r * cz)
                if x0 + cx / 2 < 115 or x0 + cx / 2 > 1140 or y0 + cz / 2 < 85 or y0 + cz / 2 > H - 75: continue
                if np.mean(rough[y0:int(y0 + cz), x0:int(x0 + cx)] < 1.4) > .7: sus.append((r, c))
        so = ov.copy(); d2 = ImageDraw.Draw(so)
        for r, c in sus: d2.rectangle([c * cx + 3, r * cz + 3, (c + 1) * cx - 4, (r + 1) * cz - 4], outline=(255, 30, 30), width=6)
        so.convert('RGB').resize((W // 2, H // 2)).save(preview.replace('.png', '_sus.png'))
        print(sid, 'suspects', len(sus))


def main():
    """Usage: build_painted_map.py [stage ...] [--preview <out_prefix>]"""
    args = sys.argv[1:]
    prev = None
    if '--preview' in args:
        i = args.index('--preview'); prev = args[i + 1]; del args[i:i + 2]
    for sid in args or list(STAGES):
        build(sid, f'{prev}_{sid}.png' if prev else None)


if __name__ == '__main__':
    main()
