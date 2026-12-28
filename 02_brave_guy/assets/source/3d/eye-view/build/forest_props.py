"""AR-071 P07 ancient tree, P20 stone arch, P21 three rocks. Usage: python3 forest_props.py <out folder>
Front +Z, base at y=0. The crown of the tree comes from the game's own leaves."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from viewkit import Sheet, Mesh, chamfer_box, lathe, light, prism, save_glb
A = np.array; out = lambda f: os.path.join(sys.argv[1], f)


def arch():
    s = Sheet('brave_guy_eyeprop_P20_forest_stone_arch.png', 1024)
    s.view('F', (195, 12, 657, 459), 1.15); s.view('S', (1012, 18, 1128, 459), 1.15); s.view('B', (197, 512, 659, 961), 1.0)
    s.scale('F', 425.5, 108.8, 456, 100.2); s.scale('S', 1070, 93.3, 456.5, 100.2); s.scale('B', 427.5, -108.8, 957.5, 100.2)
    X = lambda px: (px - 425.5) / 108.8; Y = lambda py: (456 - py) / 100.2; m = Mesh(); top = ('S', (1040, 72, 1100, 118)); uv = s.planar('F', 'S', 'B', top)
    for a, b, y0, y1, d, bev, skip in ((197, 318, 406, 456, 1.2, .05, '-y'), (211, 304, 360, 408, .90, .045, '-y'), (212, 301, 300, 361, .90, .045, ''), (216, 301, 240, 300, .89, .045, ''), (209, 306, 224, 241, 1.0, .04, ''), (202, 313, 198, 227, 1.14, .05, '')):
        for f in (0, 1):
            p, q = (X(a), X(b)) if not f else (-X(a), -X(b)); chamfer_box(m, (min(p, q), Y(y1), -d / 2), (max(p, q), Y(y0), d / 2), uv, bev, skip)
    edge = s.tex('S', [1044, 1098, 1098, 1044], [116, 116, 74, 74])
    for pts in ([(218, 198), (221, 168), (234, 128), (304, 161), (307, 170), (300, 198)], [(243, 122), (247, 116), (292, 70), (299, 69), (345, 121), (344, 128), (316, 162), (310, 161)], [(303, 71), (308, 66), (375, 38), (380, 41), (397, 106), (394, 112), (349, 131), (343, 127)]):
        for f in (0, 1): prism(m, s, pts if not f else [(851 - x, y) for x, y in pts], -.39, .39, edge, bevel=.09)
    prism(m, s, [(379, 24), (386, 16), (466, 16), (474, 24), (456, 109), (448, 116), (404, 116), (396, 109)], -.46, .46, edge, bevel=.07)
    save_glb(out('forest-arch.glb'), 'forest-arch', m, s.atlas, lift=.88)


def bleed(s, name):
    """Carry the stone out over the paper around the silhouette, so no edge can pick up the background."""
    ox, oy, z, b = s.at[name]; box = [round(v) for v in (ox + b[0] * z, oy + b[1] * z, ox + b[2] * z, oy + b[3] * z)]; im = s.atlas.crop(box); a = np.asarray(im).astype(int)
    paper = (a[..., 0] > 205) & (a[..., 1] > 200); keep = np.asarray(Image.fromarray((~paper * 255).astype('u1')).filter(ImageFilter.MinFilter(7))) > 0; a = a.copy()
    for _ in range(80):
        if keep.all(): break
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near = np.roll(keep, d, ax) & ~keep; a[near] = np.roll(a, d, ax)[near]; keep |= near
    s.atlas.paste(Image.fromarray(a.clip(0, 255).astype('u1')), box[:2])


def rock(i, y0, y1, stones):
    s = Sheet('brave_guy_eyeprop_P21_forest_rocks.png', 1024); s.view('F', (30, y0 - 4, 425, y1 + 3), 2.5); s.view('B', (717, y0 - 4, 1101, y1 + 3), 2.5); bleed(s, 'F'); bleed(s, 'B')
    sy = (y1 - y0) / 2.0; s.scale('F', 228, 92.6, y1, sy); s.scale('B', 909, -91, y1, sy); m = Mesh(); lit = {0: (190, 145, 300, 175), 1: (120, 500, 215, 560), 2: (290, 785, 375, 815)}[i]
    cap = lambda n: s.tex('F', [lit[0], lit[2], lit[2], lit[0]], [lit[3], lit[3], lit[1], lit[1]])
    for z0, z1, inset, lean, pts in stones:
        q = A([[(x - 228) / 92.6, max(0, (y1 - y) / sy)] for x, y in pts]); lo, hi = q[:, 1].min(), q[:, 1].max(); c = A([q[:, 0].mean(), lo + (hi - lo) * .42]); zc, d = (z0 + z1) / 2, (z1 - z0) / 2
        inner = c + (q - c) * (1 - inset); inner[:, 1] = np.where(q[:, 1] <= lo + 1e-6, lo, inner[:, 1]); k = lambda y: 1 - lean * (y - lo) / max(hi - lo, 1e-6)   # broad at the foot
        ring = lambda r, f: [A([x, y, zc + d * f * k(y)]) for x, y in r]; n = len(q); body = A([*c, zc])
        for sg, v in ((1, 'F'), (-1, 'B')):
            I, O = ring(inner, sg), ring(q, sg * .45); u = s.project(v, inner[:, 0], inner[:, 1]); w = s.project(v, q[:, 0], q[:, 1]); m.poly(I, u, 1.0, (0, 0, sg))
            for a in range(n):
                b = (a + 1) % n
                if max(q[a][1], q[b][1]) <= lo + 1e-6: continue
                e = (O[a] + O[b] + I[a] + I[b]) / 4 - body; up = e[1] / np.linalg.norm(e); m.poly([O[a], O[b], I[b], I[a]], [w[a], w[b], u[b], u[a]], 1.0 + .22 * max(0, up), e)
        P, Q = ring(q, .45), ring(q, -.45)
        for a in range(n):
            b = (a + 1) % n
            if max(q[a][1], q[b][1]) <= lo + 1e-6: continue
            e = (P[a] + P[b]) / 2 - body; e[2] = 0; e /= np.linalg.norm(e); m.poly([P[a], P[b], Q[b], Q[a]], cap(e), light(e) * (.80 + .22 * max(0, e[1])), e)
    save_glb(out(f'forest-rock-{"abc"[i]}.glb'), f'forest-rock-{"abc"[i]}', m, s.atlas, lift=.85)


def rocks():
    rock(0, 117, 291, [(-.95, .62, .20, .35, [(110, 291), (106, 192), (122, 158), (222, 120), (240, 117), (318, 137), (342, 157), (357, 198), (356, 291)]), (-.35, 1.0, .16, .30, [(172, 291), (170, 262), (258, 213), (362, 196), (390, 212), (388, 291)]),
        (-.75, .45, .18, .25, [(62, 291), (72, 228), (88, 194), (130, 190), (145, 240), (146, 291)]), (-.2, .9, .22, .3, [(33, 291), (36, 270), (54, 239), (98, 236), (163, 240), (180, 268), (178, 291)]), (-.3, .78, .24, .3, [(352, 291), (362, 240), (384, 229), (411, 238), (420, 264), (423, 291)]), (-1.1, -.1, .22, .3, [(200, 291), (205, 230), (250, 200), (380, 205), (405, 250), (408, 291)])])
    rock(1, 418, 600, [(-1.05, 1.02, .30, .45, [(38, 600), (37, 578), (55, 520), (92, 453), (130, 424), (165, 418), (205, 420), (250, 440), (291, 482), (296, 540), (290, 600)]), (-.62, .90, .32, .45, [(243, 600), (247, 552), (281, 490), (320, 466), (366, 478), (402, 526), (413, 600)]),
        (.55, 1.12, .28, .4, [(64, 600), (80, 571), (115, 563), (144, 577), (153, 600)]), (.35, 1.0, .28, .4, [(350, 600), (359, 582), (386, 574), (406, 584), (411, 600)])])
    rock(2, 735, 898, [(-.85, .30, .14, .30, [(226, 898), (228, 790), (275, 746), (355, 735), (384, 738), (389, 800), (389, 898)]), (-.60, .46, .16, .28, [(158, 898), (160, 812), (177, 790), (236, 783), (305, 792), (306, 898)]), (-.72, .66, .16, .28, [(88, 898), (90, 848), (102, 818), (160, 811), (215, 819), (222, 842), (216, 898)]),
        (0, 1.04, .18, .3, [(180, 898), (193, 843), (240, 826), (332, 821), (337, 846), (330, 898)]), (-.95, .62, .16, .25, [(342, 898), (352, 815), (386, 797), (410, 806), (425, 884), (426, 898)]), (-.3, .78, .24, .3, [(34, 898), (46, 861), (82, 847), (113, 852), (124, 880), (124, 898)]), (.45, 1.08, .24, .3, [(311, 898), (318, 859), (345, 845), (379, 850), (397, 898)])])


def tree():
    S = 1024; rnd = np.random.default_rng(7); im = Image.new('RGB', (S, S), (26, 15, 24)); d = ImageDraw.Draw(im)
    # bark: long painted fibres in the four browns of the sheet, moss towards the foot (v runs up the strand)
    W, H = 760, 1016; bark = Image.new('RGB', (W, H), (112, 70, 56)); b = ImageDraw.Draw(bark)
    for col, count, wide, span in (((82, 48, 46), 150, 9, (150, 520)), ((134, 87, 66), 190, 7, (120, 420)), ((62, 36, 40), 90, 4, (120, 460)), ((172, 120, 88), 110, 3, (60, 260)), ((198, 148, 110), 40, 2, (40, 150))):
        for _ in range(count):
            x, y, l, a = rnd.uniform(0, W), rnd.uniform(-60, H), rnd.uniform(*span), rnd.uniform(4, 14); f = rnd.uniform(.004, .01); q = [(x + a * np.sin(f * t + x), y + t) for t in np.linspace(0, l, 14)]; j = rnd.integers(-8, 9); b.line(q, fill=tuple(int(c + j) for c in col), width=max(1, int(rnd.uniform(.5, 1.3) * wide)), joint='curve')
    bark = bark.filter(ImageFilter.GaussianBlur(.8)); im.paste(bark, (4, 4))
    moss = Image.new('L', (W, H), 0); g = ImageDraw.Draw(moss)
    for _ in range(210):
        x, y = rnd.uniform(0, W * .30), H - abs(rnd.normal(0, 210)) - 60; r = rnd.uniform(5, 22); g.ellipse((x - r, y - r * 1.7, x + r, y + r * 1.7), fill=int(rnd.uniform(90, 190)))
    im.paste(Image.composite(Image.blend(bark, Image.new('RGB', (W, H), (112, 112, 52)), .60), bark, moss.filter(ImageFilter.GaussianBlur(4))), (4, 4))
    # mushroom cap and stem
    cx = 772; ramp = [(0, (150, 176, 255)), (.35, (112, 128, 246)), (.75, (122, 92, 226)), (1, (92, 58, 176))]; glow = Image.new('RGB', (S, S), (0, 0, 0)); e = ImageDraw.Draw(glow)
    for y in range(240):
        t = y / 239; k = next(i for i in range(3) if t <= ramp[i + 1][0]); a, z = ramp[k], ramp[k + 1]; f = (t - a[0]) / (z[0] - a[0]); c = tuple(int(p + (q - p) * f) for p, q in zip(a[1], z[1])); d.line((cx, 4 + y, cx + 248, 4 + y), fill=c); e.line((cx, 4 + y, cx + 248, 4 + y), fill=tuple(int(v * (.50 - .18 * t)) for v in c))
    for x in range(cx + 6, cx + 246, 13): d.line((x, 34, x + 3, 236), fill=(176, 190, 255), width=2)
    d.rectangle((cx, 256, cx + 248, 420), fill=(202, 164, 186)); d.rectangle((cx, 430, cx + 248, 520), fill=(26, 15, 24))
    bk = lambda u, v: A([(8 + np.clip(u, 0, 1) * (W - 8)) / S, (4 + H - 6 - np.clip(v, 0, 1) * (H - 12)) / S]); m = Mesh()

    def tube(path, rad, u0, sides=8, v0=0.0, v1=1.0, uw=.24):
        P = A(path, float); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; ref = np.cross(T[0], [0, 1.0, .01]); ref = ref / np.linalg.norm(ref); R = []
        for i in range(n):
            ref = ref - T[i] * (ref @ T[i]); ref = ref / np.linalg.norm(ref); w = np.cross(T[i], ref); R.append([(np.cos(t) * ref + np.sin(t) * w) for t in np.linspace(0, 2 * np.pi, sides + 1)])
        for i in range(n - 1):
            for j in range(sides):
                for a, k in ((i, j), (i, j + 1), (i + 1, j + 1), (i, j), (i + 1, j + 1), (i + 1, j)):
                    N = R[a][k]; pos = P[a] + N * rad[a]; core = np.hypot(pos[0], pos[2]); o = A([pos[0], 0, pos[2]]) / max(core, 1e-6); face = .5 + .5 * (N @ o)      # strands darken where they press together
                    m.p.append(pos); m.n.append(N); m.t.append(bk(u0 + uw * abs(2 * k / sides - 1), v0 + (v1 - v0) * a / (n - 1))); m.c.append(light(N) * ((.42 + .66 * face) if pos[1] < 5 else .98))
    # fix winding of the tubes afterwards: the triangle must agree with its own normals
    smooth = lambda t: t * t * (3 - 2 * t); lerp = lambda a, b, t: a + (b - a) * smooth(np.clip(t, 0, 1)); count = 11; tips = []
    for i in range(count):
        a0 = np.pi / 2 + (i + .5) / count * 2 * np.pi; dr = (a0 - np.pi / 2 + np.pi) % (2 * np.pi) - np.pi; gap = .34 * np.sign(dr) * np.exp(-(dr / .75) ** 2); foot = 1.66 + rnd.uniform(-.12, .1); up = 4.0 + rnd.uniform(-.7, .9); high = min(6.9, up + rnd.uniform(1.7, 2.5)); spread = rnd.uniform(1.0, 1.5); sway = rnd.uniform(-.35, .35); path, rad = [], []
        for t in np.linspace(0, 1, 21):
            y = t ** 1.15 * high; turn = 1.5 * max(0, min(y, up) - .9) / (up - .9); a = a0 + gap * max(0, 1 - y / 2.3) + turn
            if y < up: k = y / up; r = .40 + (foot - .40) * (1 - k) ** 2.3 + .05 * np.sin(y * 2.6 + i * 2); w = .15 + .13 * min(1, y / .35) - .05 * k
            else: k = (y - up) / (high - up); r = .40 + spread * np.sin(k * 1.9) + .04 * np.sin(up * 2.6 + i * 2) * (1 - k); a += sway * np.sin(k * 3.1); w = max(.03, .23 * (1 - k) ** .75)
            path.append([np.cos(a) * r, y, np.sin(a) * r]); rad.append(w)
        path[0][1] = 0; tube(path, rad, (i * .37) % .72, v1=.96); n = 15 + i % 2; tips.append((A(path[n]), A(path[n]) - A(path[n - 1]), rad[n]))
        if i % 2 == 0:                                                                                 # a short knuckled root beside the long one
            a = a0 + .24; tube([[np.cos(a) * r, y, np.sin(a) * r] for r, y in ((1.92, 0), (1.70, .16), (1.34, .36), (.98, .8), (.72, 1.4))], [.13, .19, .20, .18, .05], .05, 7, 0, .4)
    for i, (p, dn, r) in enumerate(tips):                                                              # forks
        o = A([p[0], 0, p[2]]); o /= np.linalg.norm(o); side = np.cross(o, [0, 1, 0]) * (1 if i % 2 else -1); l = .85 + .3 * ((i * 5) % 3) / 2
        tube([p, p + (o * .38 + side * .22 + A([0, .16, 0])) * l, p + (o * .62 + side * .36 + A([0, .50, 0])) * l, p + (o * .70 + side * .36 + A([0, .95, 0])) * l], [r * .72, r * .62, r * .42, .02], (i * .29) % .7, 6, .3, .9)
    lathe(m, (0, 0, 0), [(1.30, 0), (.72, 1.0), (.44, 2.0), (.34, 3.0), (.30, 3.9), (.1, 4.2)], lambda p: A([(cx + 100) / S, 470 / S]), 12, cap=(False, True), shade=.8)
    P, N = A(m.p), A(m.n)
    for t in range(0, len(P), 3):
        if np.cross(P[t + 1] - P[t], P[t + 2] - P[t]) @ N[t:t + 3].sum(0) < 0:
            for q in (m.p, m.n, m.t, m.c): q[t + 1], q[t + 2] = q[t + 2], q[t + 1]
    def shroom(x, y, z, r):
        h = r * 1.5; lathe(m, (x, y, z), [(r * .26, 0), (r * .20, h * .8)], lambda p: A([(cx + 60) / S, (416 - 150 * (p[1] - y) / h) / S]), 7, cap=(False, False))
        cap = [(r * .22, h * .74), (r * .98, h * .66), (r, h * .78), (r * .82, h * 1.05), (r * .45, h * 1.26), (0, h * 1.33)]; first = len(m.p)
        lathe(m, (x, y, z), cap, lambda p: A([(cx + 8 + 232 * ((np.arctan2(p[2] - z, p[0] - x) / np.pi) % 1)) / S, (8 + 228 * min(1, np.hypot(p[0] - x, p[2] - z) / r)) / S]), 10, cap=(False, False), shade=1.05)
        for k in range(first, len(m.p)):
            v = A(m.p[k]) - [x, y + h * .6, z]
            if m.n[k][1] > 0: m.n[k] = v / np.linalg.norm(v)
    for deg, y, r, big in ((122, 3.1, .64, .27), (56, 2.4, .74, .21), (150, .62, 1.40, .25), (30, .55, 1.42, .25), (212, 2.6, .70, .20), (258, 1.7, .98, .20), (330, 2.8, .68, .21), (290, .6, 1.42, .22)):
        a = np.radians(deg); shroom(np.cos(a) * r, y, np.sin(a) * r, big); b2 = a + .24 / r * (1 if deg % 4 else -1); shroom(np.cos(b2) * (r + .06), y - .28, np.sin(b2) * (r + .06), big * .55)
    save_glb(out('ancient-tree.glb'), 'ancient-tree', m, im, glow, lift=1.25)


arch(); rocks(); tree()
