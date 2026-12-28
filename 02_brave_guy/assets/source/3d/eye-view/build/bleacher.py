"""AR-071 P03 stone bleachers. Shape follows the approved side view, faces sample the approved front, side and back views.
Usage: python3 bleacher.py <out.glb>   Front +Z, base at y=0, 10 x 4.6 x 2.75 m."""
import os, sys
import numpy as np
from PIL import Image
from glbkit import Mesh, chamfer_box, light, save_glb

HERE = os.path.dirname(os.path.abspath(__file__))
SHEET = Image.open(os.path.join(HERE, '../ref/brave_guy_eyeprop_P03_blue_bleachers.png')).convert('RGB')
W, H = 1024, 1024
atlas = Image.new('RGB', (W, H), (214, 164, 134)); spot = {}
for name, box, at in (('F', (16, 82, 1000, 428), (0, 0)), ('S', (1116, 74, 1632, 432), (0, 350)), ('B', (84, 636, 856, 826), (0, 712))):
    atlas.paste(SHEET.crop(box), at); spot[name] = (box[0] - at[0], box[1] - at[1])
def tex(name, px, py):
    ox, oy = spot[name]; return np.stack([(np.asarray(px, float) - ox) / W, (np.asarray(py, float) - oy) / H], -1)
Y = lambda py: (428 - py) * 2.75 / 350          # side view, height
Z = lambda px: 2.3 - (px - 1120) * 4.6 / 508    # side view, front of the stand at the left
m = Mesh()

def rect(view, r):
    """Stretch one painted rectangle over a face; looks up or down take its upper edge band."""
    x0, y0, x1, y1 = r
    def uv(p, n):
        lo, hi = p.min(0), p.max(0); span = np.maximum(hi - lo, 1e-6); k = (p - lo) / span
        if abs(n[2]) > .5: u = k[:, 0] if n[2] > 0 else 1 - k[:, 0]; v = 1 - k[:, 1]
        elif abs(n[0]) > .5: u = (1 - k[:, 2] if n[0] > 0 else k[:, 2]); v = 1 - k[:, 1]
        else: u = k[:, 0]; v = k[:, 2]
        return tex(view, x0 + u * (x1 - x0), y0 + v * (y1 - y0))
    return uv
def faces(front, up=None, flank=None):
    f, u, s = rect(*front), rect(*(up or front)), rect(*(flank or front))
    return lambda p, n: f(p, n) if abs(n[2]) > .5 else s(p, n) if abs(n[0]) > .5 else u(p, n)
STONE = ('B', (96, 660, 440, 700)); LEDGE = ('F', (454, 161, 566, 167)); REAR = ('B', (88, 646, 850, 772)); SIDESTONE = ('S', (1372, 364, 1436, 398))

AISLE, INNER = .92, 4.40
fronts = {-1: [(71, 420), (81, 424), (91, 427), (102, 430)], 1: [(606, 954), (601, 943), (599, 932), (595, 922)]}
seats = [(1166, 1262, 329, 356), (1243, 1346, 276, 303), (1327, 1428, 223, 250), (1410, 1549, 169, 197)]
risers = [(374, 401), (315, 340), (256, 281), (200, 225)]; faces_y = [(351, 371), (292, 311), (236, 253), (180, 197)]
body = [1176, 1255, 1338, 1420, 1549]

# ---- footing and stepped body
chamfer_box(m, (-INNER, 0, Z(1628)), (INNER, Y(403), Z(1140)), faces(('F', (98, 404, 410, 424)), LEDGE), .03, '-y')
for k in range(4):
    top = Y(seats[k][3])
    for s in (-1, 1):
        a, b = fronts[s][k]
        chamfer_box(m, (s * AISLE, Y(403), Z(body[k + 1]) - .02), (s * INNER, top, Z(body[k])), faces(('F', (a + 6, risers[k][0], b - 6, risers[k][1])), LEDGE), 0, '-y-z')
        # seat plank with its bolts, cut in two so the long board does not look like one bar
        chamfer_box(m, (s * (AISLE - .03), Y(seats[k][3]), Z(seats[k][1])), (s * (INNER - .02), Y(seats[k][2]), Z(seats[k][0])), faces(('F', (a + 2, faces_y[k][0], b - 2, faces_y[k][1])), ('F', (a + 62, faces_y[k][0] + 1, a + 168, faces_y[k][0] + 7)), ('S', (1172, 334, 1250, 352))), .045, '-z')
        for u in (.10, .5, .90):                                   # bolt heads
            x = s * (AISLE + u * (INNER - AISLE)); c = np.array([x, (Y(seats[k][2]) + Y(seats[k][3])) / 2, Z(seats[k][0]) + .03]); ring = [c + np.array([np.cos(t) * .05, np.sin(t) * .05, -.03]) for t in np.linspace(0, 2 * np.pi, 7)]
            for i in range(6): m.poly([c, ring[i], ring[i + 1]], tex('S', [1190, 1188, 1192], [345, 347, 347]), light(ring[i] + ring[i + 1] - 2 * c) * 1.1, (0, 0, 1))
back = Y(158)
chamfer_box(m, (-INNER, Y(403), Z(1628) + .12), (INNER, back, Z(1549)), faces(REAR, LEDGE), .03, '-y')

# ---- aisle stairs: two steps to each row of seats
steps = [(1123, 372), (1180, 343), (1222, 316), (1262, 287), (1303, 258), (1345, 230), (1387, 203), (1428, 178), (1475, 160)]
paint = [(378, 402), (346, 372), (318, 342), (290, 313), (262, 284), (231, 256), (204, 227), (180, 201), (161, 176)]
for i, (px, py) in enumerate(steps):
    wide = 1.02 if i == 0 else AISLE
    chamfer_box(m, (-wide, Y(403) if i == 0 else Y(steps[i - 1][1]) - .02, Z(1560)), (wide, Y(py), Z(px)), faces(('F', (446, paint[i][0], 572, paint[i][1])), ('F', (450, 374, 570, 380))), .03, '-y-z', .9)

# ---- side walls: low front post, sloping coping, tall back pillar
def wall_uv(p, n):
    if abs(n[0]) > .5: return tex('B', np.clip(96 + (2.3 - p[:, 2]) / 4.6 * 420, 96, 840), np.clip(818 - p[:, 1] / 2.75 * 178, 640, 818))
    if abs(n[2]) > .5: return rect('F', (28, 306, 68, 380))(p, n)
    return tex('F', 30 + 40 * (p[:, 0] - p[:, 0].min()) / (np.ptp(p[:, 0]) + 1e-6), 180 + (2.3 - p[:, 2]) / 4.6 * 80)
for s in (-1, 1):
    x0, x1 = s * 4.42, s * 4.94
    chamfer_box(m, (s * 4.38, 0, Z(1190)), (s * 5.0, .36, 2.26), faces(('F', (26, 386, 74, 423)), LEDGE, SIDESTONE), .05, '-y')
    chamfer_box(m, (x0, .34, Z(1186)), (x1, 1.02, 2.20), faces(('F', (30, 303, 70, 382)), LEDGE, ('S', (1555, 340, 1614, 376))), .035, '-y')
    chamfer_box(m, (s * 4.36, 1.0, Z(1193)), (s * 5.0, 1.26, 2.27), faces(('F', (26, 270, 72, 296)), LEDGE, ('S', (1546, 92, 1622, 110))), .06, '')
    # wall body under the slope
    a, b, lo, hi = Z(1186), Z(1549), 1.06, Y(128)
    prof = np.array([[a, 0], [b, 0], [b, hi], [a, lo]])
    for x, n in ((x1 - s * .05, s), (x0 + s * .03, -s)):
        q = np.array([[x, y, z] for z, y in prof]); m.poly(q, wall_uv(q, (n, 0, 0)), [[.86] * 3, [.86] * 3, [1] * 3, [1] * 3], (n, 0, 0))
    # coping stones along the slope
    cuts = np.linspace(0, 1, 5); up = np.array([0, a - b, hi - lo]); up = up / np.linalg.norm(up); th = .15
    for t0, t1 in zip(cuts, cuts[1:]):
        tone = 1.16 if round(t0 * 4) % 2 else 1.06; pa, pb = np.array([0, lo + (hi - lo) * t0, a + (b - a) * t0]), np.array([0, lo + (hi - lo) * t1, a + (b - a) * t1])
        X0, X1 = np.array([s * 4.38, 0, 0]), np.array([s * 4.98, 0, 0]); ins = np.array([s * .04, 0, 0])
        rows = [(pa - up * .02, 0), (pa + up * (th - .04), 0), (pa + up * th, 1)]; rowsb = [(pb - up * .02, 0), (pb + up * (th - .04), 0), (pb + up * th, 1)]
        q = np.array([X0 + ins + rows[2][0], X1 - ins + rows[2][0], X1 - ins + rowsb[2][0], X0 + ins + rowsb[2][0]]); m.poly(q, tex('F', [36, 66, 62, 44], [252, 252, 200, 200]), tone, up)
        for X_, i_, n in ((X1, -1, s), (X0, 1, -s)):
            q = np.array([X_ + rows[0][0], X_ + rows[1][0], X_ + rowsb[1][0], X_ + rowsb[0][0]]); m.poly(q, tex('S', [1380, 1380, 1430, 1430], [396, 370, 370, 396]), tone - .1, (n, 0, 0))
            q = np.array([X_ + rows[1][0], X_ + i_ * ins + rows[2][0], X_ + i_ * ins + rowsb[2][0], X_ + rowsb[1][0]]); m.poly(q, tex('S', [1380, 1380, 1430, 1430], [372, 366, 366, 372]), 1.24, (n, .8, 0))
    # pillar
    chamfer_box(m, (s * 4.36, 0, Z(1627)), (s * 5.0, Y(381), Z(1546)), faces(('S', (1549, 384, 1623, 426)), LEDGE), .05, '-y')
    for y0, y1 in ((381, 333), (332, 217), (216, 111)):
        chamfer_box(m, (s * 4.42, Y(y0), Z(1619)), (s * 4.94, Y(y1), Z(1551)), faces(('S', (1553, y1 + 2, 1617, y0 - 2))), .03, '-y')
    chamfer_box(m, (s * 4.34, Y(113), Z(1628)), (s * 5.0, Y(90), Z(1542)), faces(('S', (1545, 90, 1625, 111)), ('S', (1560, 80, 1610, 87))), .05, '')
    chamfer_box(m, (s * 4.44, Y(91), Z(1618)), (s * 4.92, Y(78), Z(1552)), faces(('S', (1555, 80, 1614, 88))), .06, '-y')

# ---- rails
def tube(path, r=.05, sides=8, view=('S', 1431, 128)):
    path = [np.asarray(p, float) for p in path]
    for a, b in zip(path, path[1:]):
        d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, [1, 0, 0] if abs(d[0]) < .8 else [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(d, u)
        a2, b2 = a - d * r * .35, b + d * r * .35
        for i in range(sides):
            t = [2 * np.pi * (i + j) / sides for j in (0, 1)]; n0, n1 = [np.cos(x) * u + np.sin(x) * v for x in t]; n = n0 + n1; n /= np.linalg.norm(n)
            m.poly([a2 + n0 * r, a2 + n1 * r, b2 + n1 * r, b2 + n0 * r], tex(view[0], [view[1]] * 4, [view[2], view[2], view[2] + 20, view[2] + 20]), light(n) * (1.35 if n[1] > .6 else 1.0), n)
def foot(x, y, z): chamfer_box(m, (x - .09, y, z - .09), (x + .09, y + .05, z + .09), rect('S', (1160, 362, 1172, 368)), .02, '-y')
top, mid, zb = Y(98), Y(131), Z(1575)
tube([(-4.40, top, zb), (4.40, top, zb)]); tube([(-4.40, mid, zb), (4.40, mid, zb)], .04)
for x in (-4.1, -2.55, -1.0, 1.0, 2.55, 4.1): tube([(x, back, zb), (x, top, zb)], .05); foot(x, back, zb)
for s in (-1, 1):
    x = s * (AISLE + .02)
    tube([(x, Y(372), Z(1163)), (x, Y(268), Z(1163)), (x, Y(250), Z(1180)), (x, Y(104), Z(1412)), (x, Y(97), Z(1430)), (x, Y(97), zb)]); foot(x, Y(372), Z(1163))
    for px, y0, y1 in ((1268, 275, 196), (1346, 222, 147), (1429, 168, 99)): tube([(x, Y(y0), Z(px)), (x, Y(y1), Z(px))], .045); foot(x, Y(y0), Z(px))
save_glb(sys.argv[1], 'Stone bleachers', m, atlas, lift=1.45)
