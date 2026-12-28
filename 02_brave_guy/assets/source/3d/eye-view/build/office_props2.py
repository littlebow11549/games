"""AR-071 P10 kitchenette, P11 meeting table and screen, P12 message wall, P13 executive desk, P14 frosted bay, P18 elevator, P19 dorm bed.
Usage: python3 office_props2.py <out folder>   Front +Z, base at y=0. Boxes are read off the sheets in pixels (1500 wide)."""
import os, sys
import numpy as np
from viewkit import Sheet, Mesh, beam, lathe, light, prism, rbox, save_glb
A = np.array; out = lambda f: os.path.join(sys.argv[1], f)


class Prop:
    """One prop in sheet space: x and y come from the front view, z in metres."""
    def __init__(self, sheet, size, u0, su, floor, sy):
        self.s = Sheet(sheet, size); self.m = Mesh(); self.u0, self.su, self.floor, self.sy = u0, su, floor, sy
    X = lambda self, px: (px - self.u0) / self.su
    Y = lambda self, py: (self.floor - py) / self.sy
    def views(self, **v):
        for k, (box, zoom) in v.items(): self.s.view(k, box, zoom)
        self.s.scale('F', self.u0, self.su, self.floor, self.sy)
    def box(self, r, z0, z1, rest, bevel=.02, skip='', front=None, shade=1.0, **faces):
        x0, y0, x1, y1 = r; names = {'side': 'x', 'back': '-z', 'top': '+y', 'left': '-x', 'right': '+x'}
        rbox(self.m, self.s, (self.X(x0), self.Y(y1), z0), (self.X(x1), self.Y(y0), z1), {'+z': front or ('F', *r), '*': rest, **{names[k]: v for k, v in faces.items()}}, bevel, skip, shade)
    def quad(self, v, r, y0, y1, z, x0, x1, n=1, shade=1.0, mesh=None):
        a, b = (x0, x1) if n > 0 else (x1, x0); (mesh or self.m).poly([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], self.s.tex(v, [r[0], r[2], r[2], r[0]], [r[3], r[3], r[1], r[1]]), shade, (0, 0, n))
    def rod(self, pts, w, r, sides=6):
        """Bent pipe through points, painted from one small patch."""
        t = self.s.tex('F', [r[0], r[2], r[2], r[0]], [r[3], r[3], r[1], r[1]])
        for a, b in zip(pts, pts[1:]): beam(self.m, a, b, w, w, t, side=(0, 0, 1) if abs(b[2] - a[2]) < .02 else (1, 0, 0), ends=False)
    def save(self, name, **k): save_glb(out(name + '.glb'), name, self.m, self.s.atlas, **k)


def kitchenette():
    p = Prop('brave_guy_eyeprop_P10_office_kitchenette.png', 1024, 426, 188.4, 443, 203); p.views(F=((132, 34, 720, 446), 1.5), S=((1010, 32, 1202, 446), .85), B=((126, 528, 710, 934), .8)); Z = lambda px: (px - 1106) / 171
    wood = ('S', 1064, 300, 1190, 400); orange = ('F', 675, 295, 700, 400); slate = ('F', 200, 424, 500, 438); cream = ('F', 170, 270, 690, 280); dark = ('F', 540, 288, 655, 292); red = ('F', 160, 42, 690, 54); back = ('F', 370, 90, 480, 124)
    p.box((184, 288, 520, 420), -.30, Z(1190), wood, .012, '-y+y', side=wood); p.box((184, 417, 520, 443), -.30, Z(1194), slate, .012, '-y')
    p.box((184, 288, 706, 443), -.44, -.30, dark, .0, '-y+z', back=('B', 184, 750, 652, 930)); p.box((672, 288, 704, 443), -.44, Z(1190), orange, .015, '-y', side=('S', 1064, 292, 1190, 412)); p.box((520, 288, 530, 443), -.30, Z(1186), orange, .0, '-y-x'); p.box((150, 288, 184, 416), -.46, Z(1190), orange, .015, '-y', side=('S', 1064, 292, 1190, 412))
    p.box((147, 414, 184, 443), -.52, Z(1200), ('F', 150, 418, 180, 440), .02, '-y'); p.box((670, 414, 706, 443), -.52, Z(1200), ('F', 674, 418, 702, 440), .02, '-y')
    p.box((146, 257, 707, 287), -.47, Z(1200), cream, .03, shade=1.0, top=('B', 320, 640, 520, 850))
    p.box((535, 293, 662, 428), -.2, Z(1192), ('F', 560, 330, 650, 410), .03); p.box((547, 311, 559, 366), Z(1190), Z(1200), ('F', 549, 316, 557, 360), .008); p.box((262, 306, 274, 356), Z(1188), Z(1198), ('F', 264, 312, 272, 350), .008); p.box((291, 306, 302, 356), Z(1188), Z(1198), ('F', 293, 312, 300, 350), .008)
    # upper half
    p.box((186, 62, 668, 258), -.44, -.30, back, .0, '-y+y-x+x', front=back, back=('B', 184, 584, 652, 750))
    for a in (160, 662): p.box((a, 78, a + 29, 258), -.47, -.24, ('F', a + 3, 90, a + 26, 240), .015, '-y+y')
    for a in (150, 652): p.box((a, 57, a + 50, 82), -.52, -.18, ('F', a + 6, 62, a + 44, 76), .025); p.box((a + 7, 246, a + 42, 258), -.49, -.21, ('F', a + 10, 248, a + 38, 256), .01, '-y')
    p.box((134, 36, 719, 61), Z(1012), Z(1162), red, .03, shade=1.05); p.box((187, 128, 667, 144), -.30, Z(1142), ('F', 200, 131, 500, 141), .012, '-x+x')
    p.box((263, 80, 365, 128), -.27, .12, ('F', 275, 98, 355, 122), .015); p.box((507, 174, 640, 190), -.30, -.24, ('F', 512, 178, 634, 186), .008)
    p.box((402, 158, 488, 186), -.18, .22, ('F', 408, 162, 418, 180), .03); p.box((402, 184, 488, 258), -.18, .02, ('F', 406, 200, 412, 240), .01, '-y+y'); p.box((402, 246, 488, 259), -.18, .24, ('F', 408, 250, 482, 256), .015, '-y')
    tone = lambda x, y: p.s.tex('F', [x], [y])[0]
    lathe(p.m, (p.X(444), p.Y(246), .11), [(.075, 0), (.11, .05), (.10, .14), (.065, .20), (.075, .235)], lambda q: tone(444 + (q[0] - p.X(444)) * 170, 246 - (q[1] - p.Y(246)) * 200), 10, cap=(False, True))
    for px in (530, 574, 617): lathe(p.m, (p.X(px), p.Y(231), -.13), [(.06, 0), (.095, .02), (.095, .17), (.075, .17), (.07, .05), (0, .05)], lambda q, px=px: tone(px + (q[0] - p.X(px)) * 100, 226 - (q[1] - p.Y(231)) * 130), 10, cap=(False, False), shade=1.05); p.rod([A([p.X(px), p.Y(200), -.2]), A([p.X(px), p.Y(184), -.2])], .02, (534, 182, 538, 190))
    # sink and tap
    top = p.Y(257) + .004; p.m.poly([[p.X(206), top, .02], [p.X(354), top, .02], [p.X(354), top, .40], [p.X(206), top, .40]], p.s.tex('F', [225, 335, 335, 225], [260, 260, 253, 253]), .75, (0, 1, 0))
    for x0, x1, z0, z1 in ((206, 354, 0, .025), (206, 354, .40, .425), (206, 211, .02, .41), (349, 354, .02, .41)): p.box((x0, 254, x1, 258), z0, z1, ('F', 212, 251, 230, 254), .004, '-y', front=('F', 212, 251, 230, 254), shade=1.2)
    k = lambda px, py, z: A([p.X(px), p.Y(py), z]); p.rod([k(282, 257, -.10), k(282, 182, -.10), k(282, 168, -.04), k(282, 168, .08), k(282, 180, .13), k(282, 198, .13)], .045, (278, 190, 286, 215)); p.rod([k(282, 236, -.10), k(303, 236, -.10), k(303, 214, -.10)], .035, (278, 190, 286, 215))
    # plant
    lathe(p.m, (p.X(566), p.Y(128), -.05), [(.11, 0), (.17, .14), (.17, .165), (0, .15)], lambda q: tone(545 + (q[0] - p.X(566)) * 40, 118), 10, cap=(False, False)); rnd = np.random.default_rng(4)
    for i in range(26):
        a = rnd.uniform(-.4, np.pi + .4) if i % 3 else rnd.uniform(-np.pi, np.pi); r = rnd.uniform(.10, .30); h = rnd.uniform(.04, .16) - (max(0, r - .18) * 2.2 if np.sin(a) > -.1 else 0); c = A([p.X(568) + np.cos(a) * r * 1.05, p.Y(103) + h, -.05 + np.sin(a) * r]); d = A([np.cos(a), -.5, np.sin(a)]); d /= np.linalg.norm(d); w = np.cross(d, [0, 1, 0]); w /= np.linalg.norm(w); l = rnd.uniform(.13, .19); n = np.cross(w, d); uv = p.s.tex('F', [[572, 590, 586, 570], [596, 612, 606, 592]][i % 2], [[112, 100, 82, 94], [130, 122, 108, 116]][i % 2])
        for s in (1, -1): p.m.poly([c, c + d * l * .5 + w * l * .36, c + d * l, c + d * l * .5 - w * l * .36], uv, rnd.uniform(.85, 1.2) if s > 0 else .7, n * s if n[1] > 0 else -n * s)
    p.save('kitchenette')


def meeting():
    p = Prop('brave_guy_eyeprop_P11_conference_projection.png', 1024, 150.5, 163, 384, 1); p.views(F=((50, 170, 250, 388), 1.3), L=((322, 214, 734, 388), 1.6), D=((40, 564, 434, 874), .95), E=((644, 564, 1038, 874), .8)); s, m = p.s, p.m
    grain = ('F', 104, 202, 196, 240); rail = ('F', 88, 253, 212, 263); base = ('L', 344, 362, 372, 376); post = ('L', 346, 258, 372, 354); leg = ('L', 380, 292, 386, 375); navy = ('L', 392, 232, 462, 300)
    rbox(m, s, (-.42, .84, -1.4), (.42, .95, 1.4), {'z': ('F', 85, 252, 216, 264), 'x': rail, '+y': ('F', 104, 202, 196, 240), '*': post}, .03)
    for z in (-1, 1): rbox(m, s, (-.32, .10, z * 1.18 - .14), (.32, .85, z * 1.18 + .14), {'z': ('F', 100, 270, 202, 361), '*': post}, .015, '-y+y'); rbox(m, s, (-.36, 0, z * 1.18 - .18), (.36, .13, z * 1.18 + .18), {'z': ('F', 95, 364, 206, 382), '*': base}, .025, '-y')
    rbox(m, s, (-.05, .25, -1.05), (.05, .80, 1.05), {'*': ('L', 470, 256, 482, 340)}, .0, '-z+z', .8); q = lambda r: s.tex(r[0], [r[3], r[3], r[1], r[1]], [r[4], r[2], r[2], r[4]])
    for sx in (-1, 1):
        for i in range(3):
            z = (i - 1) * .74; rbox(m, s, (sx * .24, .46, z - .25), (sx * .56, .56, z + .25), {'*': ('L', 392, 310, 462, 324)}, .03, '', 1.05)
            beam(m, (sx * .535, .56, z), (sx * .585, 1.30, z), .50, .07, q(navy), side=(1, 0, 0)); beam(m, (sx * .584, 1.29, z), (sx * .588, 1.35, z), .42, .055, q(('L', 392, 226, 462, 232)), side=(1, 0, 0))
            for k in (-1, 1): beam(m, (sx * .56, 0, z + k * .27), (sx * .56, .78, z + k * .27), .05, .05, q(leg), ends=False); beam(m, (sx * .28, 0, z + k * .27), (sx * .28, .72, z + k * .27), .045, .045, q(leg), ends=False); beam(m, (sx * .24, .75, z + k * .27), (sx * .59, .78, z + k * .27), .07, .05, q(('F', 66, 273, 80, 283)), side=(0, 0, 1))
    p.save('meeting-table')
    n = Prop('brave_guy_eyeprop_P11_conference_projection.png', 1024, 237, 95.2, 871, 89.4); n.views(F=((40, 564, 434, 874), 1.6), B=((644, 564, 1038, 874), 1.0)); blue = ('F', 50, 640, 60, 800)
    for a in (47, 412): n.box((a, 584, a + 16, 866), -.09, .09, blue, .015, '-y+y'); n.box((a - 3, 861, a + 20, 871), -.15, .15, ('F', 46, 863, 66, 869), .015, '-y')
    n.box((42, 567, 432, 588), -.14, .14, blue, .035, top=('F', 60, 572, 410, 576), back=('F', 60, 572, 410, 582)); n.box((62, 830, 413, 849), -.08, .08, ('F', 80, 834, 400, 845), .012, '-x+x'); n.box((62, 586, 413, 832), -.07, .02, ('F', 80, 834, 400, 845), .0, '-y+y-x+x+z', back=('B', 666, 586, 1017, 832))
    glass = Mesh(); n.quad('F', (64, 591, 411, 829), n.Y(831), n.Y(587), .02, n.X(62), n.X(413), 1, 1.08, glass); n.save('projection-screen', extra=[(glass, 'screen', .6, 0)])


def message_wall():
    p = Prop('brave_guy_eyeprop_P12_comment_wall.png', 1280, 430, 103.9, 398, 99.6); p.views(F=((28, 116, 832, 401), 1.5), B=((30, 590, 828, 872), 1.0)); end = ('F', 132, 150, 290, 164); side = ('F', 98, 175, 112, 208)
    for f in (0, 1):
        g = lambda a, b: (a, b) if not f else (860 - b, 860 - a)
        for (a, b), y0, y1, z, bev, skip in ((g(42, 98), 164, 368, .13, .012, '-y+y'), (g(32, 104), 124, 167, .19, .035, ''), (g(30, 103), 364, 398, .19, .03, '-y')): p.box((a, y0, b, y1), -z, z, (('F', a + 8, y0 + 8, b - 8, y1 - 8)), bev, skip, back=('B', 858 - b, y0 + 473, 858 - a, y1 + 473), side=('F', a + 8, y0 + 6, b - 8, y1 - 6))
    p.box((95, 168, 766, 368), -.07, .05, side, .0, '-y+y-x+x', back=('B', 92, 641, 763, 841)); p.box((100, 364, 762, 397), -.12, .13, ('F', 130, 374, 700, 392), .02, '-y-x+x', back=('B', 96, 837, 760, 869)); p.box((100, 138, 762, 172), -.11, .12, end, .012, '-x+x', back=('B', 96, 612, 760, 645))
    e = p.s.tex('F', [320, 540, 540, 320], [132, 132, 124, 124]); p.s.scale('B', 428, -103.9, 871, 99.6)
    for pts in ([(100, 152), (100, 126), (152, 126), (168, 140), (168, 152)], [(692, 152), (692, 140), (708, 126), (760, 126), (760, 152)], [(288, 152), (290, 138), (306, 120), (552, 120), (569, 138), (571, 152)]): prism(p.m, p.s, pts, -.15, .16, e, bevel=.03)
    # phone, cord and cable stand clear of the board; so do the notes
    p.box((82, 210, 130, 311), .04, .17, ('F', 84, 214, 92, 300), .012); p.box((94, 218, 118, 302), .17, .235, ('F', 100, 230, 112, 290), .03)
    cord = [(106, 306), (108, 325), (118, 342), (138, 352), (158, 356), (174, 346), (172, 328), (156, 323), (142, 334), (148, 352), (170, 360)]; pts = [A([p.X(x), p.Y(y), .19 - .10 * i / 10]) for i, (x, y) in enumerate(cord)]; p.rod(pts, .055, (190, 359, 196, 363)); p.rod([A([p.X(170), p.Y(361), .08]), A([p.X(764), p.Y(361), .08])], .05, (220, 358, 340, 363))
    for x in (202, 353, 505, 657): p.box((x - 6, 351, x + 6, 369), .05, .12, ('F', x - 4, 354, x + 4, 366), .01)
    for c, ang in (((181, 212), -6), ((260, 226), 4), ((214, 285), 3), ((290, 318), 3), ((393, 220), -4), ((361, 291), -4), ((540, 211), -5), ((510, 288), 0), ((625, 248), 0), ((589, 320), 4), ((713, 224), 0), ((697, 306), -5)):
        t = np.radians(-ang); q = [A([c[0] + (x * np.cos(t) + y * np.sin(t)), c[1] + (-x * np.sin(t) + y * np.cos(t))]) for x, y in ((-26, 26), (26, 26), (26, -26), (-26, -26))]; uv = p.s.tex('F', [v[0] for v in q], [v[1] for v in q]); w = [[p.X(v[0]), p.Y(v[1]), .075 if i < 2 else .056] for i, v in enumerate(q)]; p.m.poly(w, uv, 1.08, (0, 0, 1)); p.m.poly([w[0], w[1], [w[1][0], w[1][1], .05], [w[0][0], w[0][1], .05]], uv, .5, (0, -1, 0))
    p.save('message-wall')


def executive():
    p = Prop('brave_guy_eyeprop_P13_executive_desk.png', 1280, 443, 119.6, 404, 134); p.views(F=((46, 186, 842, 408), 1.5), B=((42, 625, 802, 846), 1.0), S=((1026, 186, 1348, 408), 1.0)); s, m = p.s, p.m; wood = ('F', 400, 372, 560, 392); dark = ('B', 320, 725, 520, 795); gold = ('F', 90, 264, 800, 270); T = p.Y(258); side = ('S', 1072, 284, 1302, 398)
    p.box((49, 259, 838, 281), -1.0, 1.0, gold, .05, side=('S', 1030, 261, 1343, 279), back=('B', 47, 698, 798, 714), top=('B', 336, 730, 500, 790))
    lay = T + .006; m.poly([[p.X(262), lay, .72], [p.X(620), lay, .72], [p.X(620), lay, -.72], [p.X(262), lay, -.72]], s.tex('F', [290, 540, 540, 290], [255, 255, 244, 244]), 1.15, (0, 1, 0))
    for x0, x1, z0, z1 in ((262, 620, .72, .75), (262, 620, -.75, -.72), (262, 266, -.74, .74), (616, 620, -.74, .74)): p.box((x0, 255.5, x1, 258.5), z0, z1, gold, .002, '-y', front=gold)
    p.box((68, 280, 818, 392), .30, .82, wood, .01, '-y+y', back=dark, right=('S', 1072, 284, 1145, 398), left=('S', 1229, 284, 1302, 398))
    for a, b in ((68, 268), (618, 818)): p.box((a, 280, b, 392), -.82, .31, wood, .01, '-y+y+z', right=('S', 1145, 284, 1302, 398), left=('S', 1072, 284, 1229, 398), back=('B', 88, 718, 292, 822) if a > 400 else ('B', 552, 718, 758, 822))
    for x in (77, 246, 640, 809):
        for z in ((.84, -.84) if x in (77, 809) else (.84,)):
            lathe(m, (p.X(x), 0, z), [(.125, .10), (.125, .21), (.10, .23), (.098, .81), (.13, .84), (.13, .93)], lambda q, x=x: s.tex('F', [x + (q[0] - p.X(x)) * 105], [404 - q[1] * 134])[0], 10, cap=(False, False)); p.box((x - 27, 382, x + 27, 404), z - .21, z + .16 if z > 0 else z + .21, ('F', 60, 388, 108, 401), .025, '-y', front=('F', 54, 383, 112, 404))
    for x in (162, 655): p.box((x, 226, x + 97, 258), -.05, .55, ('F', x + 2, 230, x + 30, 248), .012, '-y', front=('F', x, 222, x + 97, 250)); p.box((x + 35, 224.5, x + 58, 258), -.056, .556, ('F', x + 38, 226, x + 54, 246), .008, '-y')
    c = A([p.X(604), T, .1]); tex = lambda q: s.tex('F', [604 + (q[0] - c[0]) * 118], [250 - (q[1] - T) * 118])[0]; lathe(m, c, [(.19, 0), (.19, .03), (.10, .06), (.06, .10)], tex, 12, cap=(False, True)); g = (600, 214, 608, 232)
    p.rod([c + [0, .08, 0], c + [0, .20, 0], c + [.08, .27, 0], c + [.06, .36, 0]], .05, g); p.box((542, 203, 632, 210), -.10, .30, ('F', 548, 205, 626, 208), .01); p.box((549, 189, 626, 205), -.07, .27, ('F', 560, 193, 616, 201), .06, '-y')
    p.save('executive-desk')


def bay():
    p = Prop('brave_guy_eyeprop_P14_frosted_partition.png', 1024, 309, 1, 380, 1); p.views(F=((36, 108, 582, 382), 1.8)); s, m, glass = p.s, p.m, Mesh(); H = 1.85; sy = 269 / H; Y = lambda py: (380 - py) / sy; steel = ('F', 52, 150, 74, 340); rail = ('F', 100, 124, 500, 132)
    def wall(a, b, cells, n):
        """A run of panels from a to b (floor points); n is the side it shows to the room."""
        a, b, n = A(a, float), A(b, float), A(n, float); d = b - a; xs = (232, 388) if cells == 2 else None
        for k in range(cells):
            p0, p1 = a + d * k / cells, a + d * (k + 1) / cells; r = (231, 134, 387, 371)
            for sg in (1, -1):
                o = n * sg * .035; q = [p0 + o, p1 + o] if sg > 0 else [p1 + o, p0 + o]; P = lambda c, y: [c[0], y, c[2]]
                m.poly([P(q[0], Y(371)), P(q[1], Y(371)), P(q[1], Y(285)), P(q[0], Y(285))], s.tex('F', [233, 386, 386, 233], [371, 371, 285, 285]), 1.0, n * sg); m.poly([P(q[0], Y(285)), P(q[1], Y(285)), P(q[1], Y(134)), P(q[0], Y(134))], s.tex('F', [228, 236, 236, 228], [270, 270, 150, 150]), .9, n * sg)
                i = (q[1] - q[0]) * .035; g = n * sg * .004; glass.poly([P(q[0] + i + g, Y(284)), P(q[1] - i + g, Y(284)), P(q[1] - i + g, Y(138)), P(q[0] + i + g, Y(138))], s.tex('F', [239, 379, 379, 239], [283, 283, 138, 138]), 1.1, n * sg)
        lo, hi = np.minimum(a, b) - np.abs(n) * .055, np.maximum(a, b) + np.abs(n) * .055
        rbox(m, s, (lo[0], Y(136), lo[2]), (hi[0], Y(118), hi[2]), {'*': rail}, .015); rbox(m, s, (lo[0] + abs(n[0]) * .01, Y(299), lo[2] + abs(n[2]) * .01), (hi[0] - abs(n[0]) * .01, Y(285), hi[2] - abs(n[2]) * .01), {'*': ('F', 100, 288, 220, 297)}, .008)
        for k in range(1, cells): c = a + d * k / cells; rbox(m, s, (c[0] - .045, 0.02, c[2] - .045), (c[0] + .045, Y(134), c[2] + .045), {'*': ('F', 228, 145, 236, 360)}, .01, '-y+y')
    x, z = .93, .68; wall((-x, 0, -z), (x, 0, -z), 3, (0, 0, 1)); wall((-x, 0, -z), (-x, 0, z), 2, (1, 0, 0)); wall((x, 0, -z), (x, 0, z), 2, (-1, 0, 0))
    for a in (-1, 1):
        for b in (-1, 1): rbox(m, s, (a * x - .085, .04, b * z - .085), (a * x + .085, H, b * z + .085), {'*': steel, 'y': ('F', 50, 114, 74, 122)}, .03, '-y'); rbox(m, s, (a * x - .115, 0, b * z - .115), (a * x + .115, .13, b * z + .115), {'*': ('F', 41, 361, 82, 378)}, .025, '-y')
    p.save('frosted-bay', extra=[(glass, 'frosted-glass', .35, 0)])


def elevator():
    p = Prop('brave_guy_eyeprop_P18_elevator_doors.png', 1024, 451, 138.1, 441, 131); p.views(F=((76, 18, 827, 443), 1.3), B=((76, 522, 825, 943), .95)); p.s.scale('B', 450.5, -138.1, 941, 131); stone = ('F', 92, 145, 146, 245); brass = ('F', 90, 112, 150, 128)
    p.box((155, 104, 746, 441), -.17, .06, brass, .0, '-y+y-x+x', back=('B', 155, 612, 746, 940)); p.box((444, 128, 465, 436), .05, .10, brass, .012, '-y+y')
    for r in ((157, 116, 169, 438), (734, 116, 745, 438), (157, 116, 745, 129)): p.box(r, .05, .13, brass, .015, '-y')
    for f in (0, 1):
        g = lambda a, b: (a, b) if not f else (902 - b, 902 - a)
        for (a, b), y0, y1, z, bev, skip in ((g(85, 155), 131, 408, .20, .02, '-y+y'), (g(79, 160), 106, 133, .245, .03, ''), (g(79, 160), 405, 441, .245, .03, '-y')): p.box((a, y0, b, y1), -z, z, (('F', a + 8, y0 + 6, b - 8, y1 - 6)) if y1 - y0 < 50 else stone, bev, skip, back=('B', a, y0 + 501, b, y1 + 501))
    e = p.s.tex('F', [200, 370, 370, 200], [50, 50, 41, 41])
    for pts in ([(80, 108), (80, 78), (92, 66), (165, 66), (165, 108)], [(737, 108), (737, 66), (810, 66), (822, 78), (822, 108)], [(148, 108), (148, 67), (184, 37), (718, 37), (754, 67), (754, 108)], [(378, 60), (394, 29), (508, 29), (524, 60)]): prism(p.m, p.s, pts, -.235, .235, e, bevel=.02)
    prism(p.m, p.s, [(413, 24), (492, 24), (476, 82), (429, 82)], .10, .275, p.s.tex('F', [420, 480, 480, 420], [36, 36, 28, 28]), back=None, bevel=.08); p.box((766, 263, 800, 318), .19, .25, ('F', 768, 268, 772, 312), .02); p.save('elevator')


def bed():
    p = Prop('brave_guy_eyeprop_P19_dorm_bed.png', 1024, 351.5, 240, 435, 252); p.views(S=((680, 96, 1354, 432), 1.3), F=((157, 240, 546, 438), 1.1), P=((262, 122, 440, 186), 1.4), B=((169, 562, 538, 925), .8)); s, m = p.s, p.m; Z = lambda px: (px - 1016) / 238.6; Y = lambda py: (428 - py) / 252; wood = ('S', 760, 340, 1200, 372); pale = ('F', 304, 300, 398, 368)
    def side(r, x0, x1, rest, bevel=.02, skip='', shade=1.0, g=4, end=None, **f): names = {'top': '+y', 'front': '+z', 'back': '-z'}; rbox(m, s, (x0, Y(r[3]), Z(r[0])), (x1, Y(r[1]), Z(r[2])), {'+x': ('S', (end or r[2]) - g, r[1] + g, r[0] + g, r[3] - g), '-x': ('S', r[0] + g, r[1] + g, (end or r[2]) - g, r[3] - g), '*': rest, **{names[k]: v for k, v in f.items()}}, bevel, skip, shade)
    for k in (-1, 1):
        for r, w, bv, sk, f in (((690, 172, 733, 272), .10, .015, '-y+y', ('B', 181, 662, 216, 770)), ((683, 124, 738, 151), .13, .03, '', ('B', 173, 603, 230, 632)), ((685, 149, 736, 174), .12, .02, '', ('B', 176, 636, 222, 660)), ((683, 270, 740, 304), .125, .02, '', ('B', 176, 774, 222, 808)), ((688, 302, 742, 388), .115, .015, '-y+y', ('B', 178, 814, 220, 876)), ((682, 385, 752, 428), .14, .035, '-y', ('B', 174, 882, 234, 920))):
            c = k * .66; side(r, c - w, c + w, f, bv, sk)
        for r, w, bv, sk, f in (((1298, 268, 1344, 390), .10, .015, '-y+y', ('F', 168, 322, 204, 388)), ((1295, 228, 1346, 270), .125, .035, '', ('F', 162, 270, 210, 314)), ((1296, 266, 1347, 303), .115, .02, '', ('F', 166, 320, 206, 340)), ((1284, 384, 1350, 428), .14, .035, '-y', ('F', 163, 394, 220, 433))):
            c = k * .66; side(r, c - w, c + w, f, bv, sk)
        side((738, 324, 1298, 384), k * .62 - .05, k * .62 + .05, wood, .015, '-z+z')
    s.scale('B', 353.5, -240, 922, 266); s.scale('F', 351.5, 240, 435, 252); eh = s.tex('S', [900, 908, 908, 900], [352, 352, 346, 346]); q = lambda pts, f: [A([(x - 353.5) / 240, (922 - y) / 266]) for x, y in pts]
    u = np.linspace(-1, 1, 13); hy = lambda k: 567 + 47 * abs(k) ** 2.2                                           # curved rail of the headboard, planks under it
    for z, n in ((Z(690), -1), (Z(735), 1)): 
        for a, b in zip(u, u[1:]): xa, xb = 353.5 + a * 134, 353.5 + b * 134; w = lambda x, y, t: [(x - 353.5) / 240, (922 - y) / 266, z + n * t]; tx = lambda *c: s.tex('B', [v[0] for v in c], [v[1] for v in c]); P1 = ((xa, 876), (xb, 876), (xb, hy(b) + 32), (xa, hy(a) + 32)); P2 = ((xa, hy(a) + 34), (xb, hy(b) + 34), (xb, hy(b)), (xa, hy(a))); m.poly([w(*c, 0) for c in P1], tx(*P1), 1, (0, 0, n)); m.poly([w(*c, .035) for c in P2], tx(*P2), 1.03, (0, 0, n)); m.poly([w(*P2[0], .035), w(*P2[1], .035), w(*P2[1], 0), w(*P2[0], 0)], eh, .6, (0, -1, 0))
    for a, b in zip(u, u[1:]): ya, yb = (922 - hy(a)) / 266, (922 - hy(b)) / 266; m.poly([[a * 134 / 240, ya, Z(735) + .035], [b * 134 / 240, yb, Z(735) + .035], [b * 134 / 240, yb, Z(690) - .035], [a * 134 / 240, ya, Z(690) - .035]], eh, 1.25, (0, 1, 0))
    fy = lambda k: 245 + 40 * abs(k) ** 2.2
    for z, n in ((Z(1332), 1), (Z(1302), -1)):
        for a, b in zip(u, u[1:]): xa, xb = 351.5 + a * 143, 351.5 + b * 143; w = lambda x, y, t: [p.X(x), p.Y(y), z + n * t]; tx = lambda *c: s.tex('F', [v[0] for v in c], [v[1] for v in c]); P1 = ((xa, 401), (xb, 401), (xb, fy(b) + 36), (xa, fy(a) + 36)); P2 = ((xa, fy(a) + 38), (xb, fy(b) + 38), (xb, fy(b)), (xa, fy(a))); m.poly([w(*c, 0) for c in P1], tx(*P1), 1, (0, 0, n)); m.poly([w(*c, .035) for c in P2], tx(*P2), 1.03, (0, 0, n)); m.poly([w(*P2[0], .035), w(*P2[1], .035), w(*P2[1], 0), w(*P2[0], 0)], eh, .6, (0, -1, 0))
    for a, b in zip(u, u[1:]): m.poly([[a * 143 / 240, p.Y(fy(a)), Z(1332) + .035], [b * 143 / 240, p.Y(fy(b)), Z(1332) + .035], [b * 143 / 240, p.Y(fy(b)), Z(1302) - .035], [a * 143 / 240, p.Y(fy(a)), Z(1302) - .035]], eh, 1.25, (0, 1, 0))
    linen = ('S', 760, 250, 830, 300); side((742, 232, 900, 326), -.60, .60, linen, .06, '-y'); violet = ('S', 960, 216, 1260, 300)
    side((912, 205, 1294, 349), -.70, .70, violet, .11, '-y', g=12, end=1268, top=('S', 940, 222, 1270, 312, 'r')); side((844, 200, 948, 346), -.715, .715, ('S', 868, 240, 905, 335), .11, '-y', g=12, top=('S', 868, 240, 905, 335, 'r'))
    # pillow: a cushion leaning on the headboard
    c = A([0, Y(196), Z(806)]); N, M = 12, 6; pt = lambda i, j: (lambda a, b: A([np.sign(np.cos(a)) * abs(np.cos(a)) ** .55 * .42 * np.cos(b) ** .6, np.sign(np.sin(a)) * abs(np.sin(a)) ** .55 * .20 * np.cos(b) ** .6, .135 * np.sin(b)]))(2 * np.pi * i / N, np.pi * (j / M - .5)); R = lambda v: c + A([v[0], v[1] * np.cos(.75) + v[2] * np.sin(.75) * 1, -v[1] * np.sin(.75) + v[2] * np.cos(.75)])
    for i in range(N):
        for j in range(M):
            q4 = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]; q4 = [v for k, v in enumerate(q4) if k == 0 or np.linalg.norm(v - q4[k - 1]) > 1e-6]
            if len(q4) < 3: continue
            m.poly([R(v) for v in q4], s.tex('P', [351 + v[0] * 175 for v in q4], [155 - v[1] * 110 for v in q4]), 1.03, R(sum(q4) / len(q4)) - c)
    p.save('dorm-bed')


if __name__ == '__main__':
    for f in sys.argv[2:] or ('kitchenette', 'meeting', 'message_wall', 'executive', 'bay', 'elevator', 'bed'): globals()[f]()
