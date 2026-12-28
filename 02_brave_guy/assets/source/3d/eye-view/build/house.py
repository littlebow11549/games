"""AR-071 P02 village house. Shape follows the approved sheet; every face samples the matching view of that sheet.
Usage: python3 house.py <out.glb>   Front +Z, base at y=0, 4.5 x 6.5 x 4.9 m."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from glbkit import Mesh, chamfer_box, light, save_glb

HERE = os.path.dirname(os.path.abspath(__file__))
SHEET = Image.open(os.path.join(HERE, '../ref/brave_guy_eyeprop_P02_half_timber_house.png')).convert('RGB')
SIZE = 1024
atlas = Image.new('RGB', (SIZE, SIZE), (110, 66, 48)); spot = {}
def paste(name, box, at, src=SHEET):
    atlas.paste(src.crop(box), at); spot[name] = (box[0] - at[0], box[1] - at[1])
paste('F', (164, 20, 573, 464), (0, 0)); paste('B', (164, 527, 573, 971), (0, 448))
paste('S', (718, 198, 1330, 460), (411, 0))
paste('CS', (1174, 4, 1256, 120), (411, 440)); paste('CF', (426, 18, 494, 132), (500, 440))
# The roof without its painted chimney: the same rows continue behind the real one.
roof = SHEET.copy(); patch = roof.crop((1036, 42, 1150, 122)); mask = Image.new('L', patch.size, 0); mask.paste(255, (5, 0, 109, 76)); mask = mask.filter(ImageFilter.GaussianBlur(3))
roof.paste(patch, (1150, 42), mask); paste('R', (718, 40, 1330, 206), (411, 268), roof)

PX = 90.0; CX = 367.7; CZ = 1023.5; PZ = 92.8
X = lambda px: (px - CX) / PX
Y = lambda py: (460 - py) / PX
YS = lambda py: float(np.interp(-py, [-457, -418, -311, -226, -200], [0, .467, 1.711, 2.60, 2.80]))
Z = lambda px: (CZ - px) / PZ                       # side view seen from +X: right is -Z
def tex(name, px, py):
    ox, oy = spot[name]; return np.stack([(np.asarray(px) - ox) / SIZE, (np.asarray(py) - oy) / SIZE], -1)
def side_py(y): return -np.interp(y, [0, .467, 1.711, 2.60, 2.80], [-457, -418, -311, -226, -200])
def back_py(py): return np.interp(py, [0, 126, 197, 212, 231, 281, 300, 313, 330, 460], [-8, 118, 189, 206, 223, 287, 304, 316, 331, 460])   # the back view sits a little differently
def project(top):
    """Planar mapping by facing; `top` names the patch for faces that look up or down."""
    def uv(p, n):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        if abs(n[2]) > .5:
            return tex('F', np.clip(CX + x * PX, 188, 547), np.clip(460 - y * PX, 30, 458)) if n[2] > 0 else tex('B', np.clip(CX - x * PX, 188, 547), np.clip(507 + back_py(460 - y * PX), 540, 965))
        if abs(n[0]) > .5:
            return tex('S', np.clip(CZ - z * PZ * np.sign(n[0]), 722, 1326), np.clip(side_py(y), 202, 456))
        along = (x if np.ptp(x) > np.ptp(z) else z); across = (z if np.ptp(x) > np.ptp(z) else x)
        w = np.ptp(across) or 1; k = (across - across.min()) / w
        if top == 'stone':
            return tex('F', 232 + (along * 40 % 1 * 0 + np.clip((along - along.min()) / 4, 0, 1)) * 74, 427 + k * 26)
        return tex('F', 236 + np.clip((along - along.min()) / 5, 0, 1) * 260, 216 + k * 11)
    return uv
WOOD, STONE = project('wood'), project('stone')
m = Mesh()

# ---- walls
FZ, SX = 2.70, 1.72
def wall_shade(y): return np.interp(y, [.3, .8, 2.2, 2.75], [.86, 1, .97, .70])
for s, name in ((1, 'F'), (-1, 'B')):
    rows = [0.1, 1.0, 1.8, 2.45, 2.75]
    for a, b in zip(rows, rows[1:]):
        p = np.array([[-SX, a, s * FZ], [SX, a, s * FZ], [SX, b, s * FZ], [-SX, b, s * FZ]]); m.poly(p, WOOD(p, (0, 0, s)), np.stack([np.where(p[:, 1] < 2.4, wall_shade(p[:, 1]), .97)] * 3, 1), (0, 0, s))
    p = np.array([[-SX, 2.75, s * FZ], [SX, 2.75, s * FZ], [0, 4.2, s * FZ]]); m.poly(p, WOOD(p, (0, 0, s)), np.array([[.97] * 3, [.97] * 3, [.7] * 3]), (0, 0, s))
    for a, b in zip(rows, rows[1:]):
        p = np.array([[s * SX, a, -FZ], [s * SX, a, FZ], [s * SX, b, FZ], [s * SX, b, -FZ]]); m.poly(p, WOOD(p, (s, 0, 0)), np.stack([wall_shade(p[:, 1])] * 3, 1), (s, 0, 0))

# ---- relief on a facade, in sheet pixels
def front(x0, y0, x1, y1, deep, bevel=.016, faces=(1, -1), uv=WOOD):
    for s in faces:
        chamfer_box(m, (X(x0), Y(y1), s * FZ), (X(x1), Y(y0), s * (FZ + deep)), uv, bevel, '-z' if s > 0 else '+z')
def side(x0, y0, x1, y1, deep, bevel=.016, uv=WOOD):
    for s in (1, -1):
        chamfer_box(m, (s * SX, YS(y1), s * Z(x0)), (s * (SX + deep), YS(y0), s * Z(x1)), uv, bevel, '-x' if s > 0 else '+x')
def beam(pts, deep, facing):
    """Slanted timber: a convex outline in sheet pixels, pulled out of the wall."""
    for s in (1, -1):
        if facing == 'F': P = lambda q, d: np.array([X(q[0]), Y(q[1]), s * (FZ + d)]); n = np.array([0, 0, s])
        else: P = lambda q, d: np.array([s * (SX + d), YS(q[1]), s * Z(q[0])]); n = np.array([s, 0, 0])
        face = np.array([P(q, deep) for q in pts]); m.poly(face, WOOD(face, n), 1.0, n)
        mid = face.mean(0)
        for a, b in zip(pts, pts[1:] + pts[:1]):
            q = np.array([P(a, 0), P(b, 0), P(b, deep), P(a, deep)]); e = np.cross(q[1] - q[0], q[2] - q[1]); e /= np.linalg.norm(e) or 1
            if e @ (q.mean(0) - mid) < 0: e = -e
            m.poly(q, WOOD(q, n), light(e) * .92, e)

mirror = lambda pts: [(2 * CX - x, y) for x, y in pts]
front(219, 212, 517, 231, .08); front(220, 281, 516, 300, .08)
front(298, 118, 312, 214, .06); front(423, 118, 437, 214, .06)
for f in (lambda p: p, mirror): beam(f([(220, 270), (262, 231), (281, 231), (231, 282)]), .055, 'F')
side(778, 300, 1273, 318, .08); side(953, 212, 967, 420, .06); side(1095, 212, 1109, 420, .06)
beam([(783, 237), (795, 226), (847, 300), (832, 300)], .055, 'S'); beam([(1257, 228), (1270, 240), (1221, 300), (1206, 300)], .055, 'S')
beam([(780, 322), (789, 317), (857, 420), (841, 420)], .055, 'S'); beam([(1262, 319), (1272, 325), (1215, 420), (1198, 420)], .055, 'S')
side(727, 200, 1320, 213, .34, .02)

# windows: glass stays on the wall, the frame stands proud of it
def pane(put, x, y, w=66, h=60, **k):
    put(x, y + 13, x + 11, y + 13 + h, .09, **k); put(x + w - 11, y + 13, x + w, y + 13 + h, .09, **k)
    put(x + w / 2 - 3, y + 14, x + w / 2 + 3, y + 12 + h, .045, .008, **k); put(x + 11, y + 38, x + w - 11, y + 44, .045, .008, **k)
    put(x - 2, y, x + w + 2, y + 13, .13, .02, **k); put(x - 5, y + 13 + h, x + w + 5, y + 27 + h, .17, .025, **k)
pane(front, 232, 313, faces=(1,)); pane(front, 437, 313, faces=(1,)); pane(front, 253, 313, faces=(-1,)); pane(front, 416, 313, faces=(-1,))
front(361, 300, 376, 421, .07, faces=(-1,))
for dx in (0, 143, 281):
    for dy in (0, 108):
        side(854 + dx, 227 + dy, 866 + dx, 280 + dy, .09); side(912 + dx, 227 + dy, 924 + dx, 280 + dy, .09)
        side(886 + dx, 228 + dy, 892 + dx, 278 + dy, .045, .008); side(867 + dx, 249 + dy, 911 + dx, 254 + dy, .045, .008)
        side(851 + dx, 216 + dy, 927 + dx, 228 + dy, .13, .02); side(848 + dx, 279 + dy, 929 + dx, 290 + dy, .17, .025)

def arch(cx, base, rx, ry, thick, deep, faces, n=9, foot=None):
    outer = [(cx + np.cos(a) * rx, base - np.sin(a) * ry) for a in np.linspace(0, np.pi, n)]; inner = [(cx + np.cos(a) * (rx - thick), base - np.sin(a) * (ry - thick)) for a in np.linspace(0, np.pi, n)]
    if foot: outer = [(cx + rx, foot)] + outer + [(cx - rx, foot)]; inner = [(cx + rx - thick, foot)] + inner + [(cx - rx + thick, foot)]
    for s in faces:
        P = lambda q, d: np.array([X(q[0]), Y(q[1]), s * (FZ + d)])
        for i in range(len(outer) - 1):
            q = np.array([P(outer[i], deep), P(outer[i + 1], deep), P(inner[i + 1], deep), P(inner[i], deep)]); m.poly(q, WOOD(q, (0, 0, s)), 1, (0, 0, s))
            for ring, sign in ((outer, 1), (inner, -1)):
                w = np.array([P(ring[i], 0), P(ring[i + 1], 0), P(ring[i + 1], deep), P(ring[i], deep)]); e = np.array([X(ring[i][0]) + X(ring[i + 1][0]) - 2 * X(cx), Y(ring[i][1]) + Y(ring[i + 1][1]) - 2 * Y(base + 8), 0]) * sign; e /= np.linalg.norm(e)
                inset = np.array([P(ring[i], 0), P(ring[i + 1], 0), P(inner[i + 1] if sign > 0 else outer[i + 1], 0), P(inner[i] if sign > 0 else outer[i], 0)]); inset = np.array([inset[0] * .7 + inset[3] * .3, inset[1] * .7 + inset[2] * .3, inset[1], inset[0]])
                m.poly(w, WOOD(inset, (0, 0, s)), light(e) * (1 if sign > 0 else .7), e)
arch(367.5, 344, 54, 51, 14, .13, (1,), 11, 446)
arch(367.5, 150, 37, 24, 13, .10, (1, -1), 9)
front(331, 149, 343, 198, .09); front(392, 149, 404, 198, .09); front(364, 140, 371, 196, .045, .008); front(343, 166, 392, 172, .045, .008); front(328, 197, 407, 208, .17, .025)
front(310, 445, 422, 460, .46, .03, (1,), STONE)

# ---- corner posts, blocks and footing wrap both facades
def corner(x0, y0, y1, zout, xout, width, bevel, uv):
    for sx in (1, -1):
        for sz in (1, -1):
            chamfer_box(m, (sx * xout, Y(y1), sz * zout), (sx * (xout - width), Y(y0), sz * (zout - width)), uv, bevel, '-y')
corner(0, 215, 420, 2.88, 1.90, .26, .022, WOOD); corner(0, 209, 240, 2.96, 1.97, .33, .035, WOOD); corner(0, 294, 319, 2.93, 1.95, .31, .03, WOOD); corner(0, 404, 420, 2.93, 1.95, .31, .025, WOOD)
corner(0, 418, 460, 3.02, 2.01, .43, .045, STONE)
for s in (1, -1):
    edges = [226, 271, 313, 421, 467, 510] if s > 0 else [226, 282, 335, 390, 446, 510]
    for a, b in zip(edges, edges[1:]):
        if s > 0 and a == 313: continue
        front(a, 421, b, 460, .22, .035, (s,), STONE)
cuts = [784, 824, 865, 897, 938, 982, 1036, 1080, 1125, 1191, 1235, 1262]
for a, b in zip(cuts, cuts[1:]): side(a, 420, b, 457, .20, .035, STONE)

# ---- roof: deck, verge boards, five rows of separate tiles, ridge caps
SL = .675; RUN = 2.25; END = 3.25; U0 = 4.233                       # underside y = U0 - SL*|x|
L = np.hypot(1, SL); NRM = np.array([SL / L, 1 / L]); TH = .17
def deck(s, x, lift=0): return np.array([s * (x + NRM[0] * (TH + lift)), U0 - SL * x + NRM[1] * (TH + lift)])
def verge(p, n):                                                     # stay on the painted barge board
    x = np.abs(p[:, 0]); base = 192 - SL * (167.7 - x * PX); h = np.clip((p[:, 1] - (U0 - SL * x)) * PX, 0, 22); return tex('F', CX - x * PX * .985, base - 4 - h * .75)
def tiles(t, z):                                                     # t: 0 ridge .. 1 eave
    half = np.interp(t, [0, 1], [281, 299]); return tex('R', CZ - np.clip(z / END, -.985, .985) * half, np.interp(t, [0, 1], [60, 199]))
def under(p, n): return tex('F', 236 + np.clip((p[:, 2] + END) / 8, 0, 1) * 260, np.full(len(p), 224.))
for s in (1, -1):
    top, bot = 0., RUN - NRM[0] * TH
    a, b = np.array([0, U0 + TH * L]), deck(s, bot); u0, u1 = np.array([0, U0]), np.array([s * RUN * .985, U0 - SL * RUN * .985])
    for e in (1, -1):
        q = np.array([[*u0, e * END], [*u1, e * END], [*b, e * END], [*a, e * END]]); m.poly(q, verge(q, 0), 1.05, (0, 0, e))
    q = np.array([[*u0, -END], [*u1, -END], [*u1, END], [*u0, END]]); m.poly(q, under(q, 0), .42, (0, -1, 0))
    q = np.array([[*u1, -END], [*b, -END], [*b, END], [*u1, END]]); m.poly(q, tiles(np.array([1., .97, .97, 1.]), q[:, 2]), .75, (s, 0, 0))
    q = np.array([[*a, -END], [*b, -END], [*b, END], [*a, END]]); m.poly(q, tiles(np.array([.1, .9, .9, .1]), q[:, 2]), .34, (s * NRM[0], NRM[1], 0))
    rows = [(60, 86, [741, 779, 811, 836, 872, 908, 945, 984, 1025, 1072, 1107, 1142, 1182, 1217, 1252, 1272, 1310]), (86, 112, [736, 768, 813, 857, 915, 958, 998, 1024, 1063, 1110, 1130, 1173, 1220, 1248, 1285, 1314]),
            (112, 143, [732, 775, 825, 890, 934, 970, 1016, 1045, 1091, 1141, 1190, 1235, 1276, 1318]), (143, 169, [727, 754, 795, 846, 900, 956, 1010, 1066, 1100, 1135, 1172, 1213, 1257, 1297, 1322]),
            (169, 199, [722, 768, 814, 861, 901, 936, 981, 1023, 1054, 1112, 1153, 1190, 1235, 1281, 1326])]
    rnd = np.random.default_rng(5)
    for y0, y1, cut in rows:
        t0, t1 = (y0 - 60) / 139, (y1 - 60) / 139; mid = CZ
        zs = [-(c - (cut[0] + cut[-1]) / 2) / ((cut[-1] - cut[0]) / 2) * END for c in cut]
        for za, zb in zip(zs, zs[1:]):
            lift = .075 + rnd.random() * .03; drop = rnd.random() * .02; r = min(.07, (za - zb) * .2); g = .008; za, zb = za - g, zb + g
            P = lambda t, z, h: np.array([*deck(s, t * (RUN - .03) + (drop if t == t1 else 0), h), z])
            ring = [(t0, za), (t0, zb), (t1 - .035, zb), (t1, zb + r), (t1, za - r), (t1 - .035, za)]
            h = [.012, .012, lift * .9, lift, lift, lift * .9]
            face = np.array([P(t, z, k) for (t, z), k in zip(ring, h)]); tone = 1 + (rnd.random() - .5) * .14
            m.poly(face, tiles(np.array([t for t, _ in ring]), np.array([z for _, z in ring])), np.array([[.80 * tone] * 3, [.80 * tone] * 3, [1.06 * tone] * 3, [1.12 * tone] * 3, [1.12 * tone] * 3, [1.06 * tone] * 3]), (s * NRM[0], NRM[1], 0))
            for i, j in ((2, 3), (3, 4), (4, 5), (1, 2), (5, 0)):
                lowp = [np.array([*deck(s, ring[k][0] * (RUN - .03), 0), ring[k][1]]) for k in (i, j)]; q = np.array([lowp[0], lowp[1], face[j], face[i]])
                e = np.cross(q[1] - q[0], q[2] - q[1]); e = e if e @ (q.mean(0) - face.mean(0)) > 0 else -e
                m.poly(q, tiles(np.array([ring[k][0] - .02 for k in (i, j, j, i)]), np.array([ring[k][1] for k in (i, j, j, i)])), .55 if i in (2, 3, 4) else .62, e)
caps = [741, 779, 820, 864, 909, 973, 1018, 1060, 1103, 1152, 1230, 1272, 1309]
for a, b in zip(caps, caps[1:]):
    za, zb = -(a - 1025) / 284 * (END + .03), -(b - 1025) / 284 * (END + .03); za -= .008; zb += .008; y = U0 + TH * L
    prof = [(-.24, y - .10), (-.20, y + .02), (-.05, y + .13), (.05, y + .13), (.20, y + .02), (.24, y - .10)]
    for i, (p0, p1) in enumerate(zip(prof, prof[1:])):
        q = np.array([[p0[0], p0[1], za], [p1[0], p1[1], za], [p1[0], p1[1], zb], [p0[0], p0[1], zb]]); e = np.array([p0[1] - p1[1], p1[0] - p0[0], 0]); e = e if e @ np.array([(p0[0] + p1[0]), .3, 0]) > 0 else -e
        py = [57, 53, 49, 53, 57][i]; m.poly(q, tex('R', np.interp(q[:, 2], [zb, za], [b - 3, a + 3]), np.array([py, py - 3, py - 3, py])), [.8, 1.1, 1.25, 1.1, .8][i], e)
    for z, sgn in ((za, 1), (zb, -1)):
        q = np.array([[x, yy, z] for x, yy in prof]); m.poly(q, tex('R', np.linspace(a + 6, b - 6, 6), np.full(6, 52.)), .8, (0, 0, sgn))
# rake timbers under the verge, king block at the ridge
for e in (1, -1):
    for s in (1, -1):
        f = lambda x, d, z: np.array([s * x, U0 - SL * x - d, e * z]); a, b = .0, 2.12
        for z0, z1 in ((FZ, 3.12),):
            q = np.array([f(a, 0, z1), f(b, 0, z1), f(b, .23, z1), f(a, .23, z1)]); uvp = tex('F', CX - np.array([a, b, b, a]) * PX, np.array([192 - SL * (167.7 - v * PX) + d for v, d in ((a, 3), (b, 3), (b, 18), (a, 18))])); m.poly(q, uvp, .95, (0, 0, e))
            q = np.array([f(a, .23, z0), f(b, .23, z0), f(b, .23, z1), f(a, .23, z1)]); m.poly(q, WOOD(q, (0, -1, 0)), .55, (0, -1, 0))
            q = np.array([f(b, 0, z0), f(b, .23, z0), f(b, .23, z1), f(b, 0, z1)]); m.poly(q, tex('F', np.array([240, 240, 270, 270.]), np.array([216, 228, 228, 216.])), .8, (s, 0, 0))
front(357, 66, 378, 101, .48, .03)

# ---- chimney: three courses and a cap
def flue(p, n):
    if abs(n[2]) > .5: return tex('CF', np.clip(CX + p[:, 0] * PX, 430, 490), np.clip(460 - p[:, 1] * PX, 24, 129))
    if abs(n[0]) > .5: return tex('CS', np.clip(CZ - p[:, 2] * PZ, 1180, 1251), np.clip(np.interp(p[:, 1], [3.6, 4.42, 4.66, 4.86], [113, 47, 21, 9]), 9, 113))
    return tex('CS', np.interp(p[:, 2], [p[:, 2].min(), p[:, 2].max() + 1e-6], [1188, 1246]), np.interp(p[:, 0], [p[:, 0].min(), p[:, 0].max() + 1e-6], [10, 18]))
cx, cz = X(460), Z(1220)
for y0, y1, w in ((2.9, 4.03, .30), (4.03, 4.38, .285), (4.38, 4.68, .29)): chamfer_box(m, (cx - w, y0, cz - w - .02), (cx + w, y1, cz + w + .02), flue, .035, '-y')
chamfer_box(m, (cx - .345, 4.66, cz - .37), (cx + .345, 4.87, cz + .37), flue, .035)
q = np.array([[cx - .18, 4.872, cz - .2], [cx + .18, 4.872, cz - .2], [cx + .18, 4.872, cz + .2], [cx - .18, 4.872, cz + .2]]); m.poly(q, flue(q, (0, 1, 0)), .18, (0, 1, 0))

# ---- lit panes only
px = np.asarray(atlas).astype(int); lit = (px[..., 0] > 205) & (px[..., 1] > 135) & (px[..., 2] < 120) & (px[..., 0] - px[..., 2] > 120)
mask = Image.fromarray((lit * 255).astype('u1')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.8))
glow = Image.composite(atlas, Image.new('RGB', atlas.size), mask).resize((512, 512), Image.LANCZOS)
save_glb(sys.argv[1], 'Village house', m, atlas, glow, lift=2.1)
