"""Planar projection from an approved four-view sheet: every face samples the painted view it faces.
Coordinates are read on a copy of the sheet 1500 px wide. Side view: +Z to the right, used for both flanks."""
import os
import numpy as np
from PIL import Image
from glbkit import Mesh, chamfer_box, light, save_glb

REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../ref')


class Sheet:
    def __init__(self, name, size=1024, scale=None):
        self.im = Image.open(os.path.join(REF, name)).convert('RGB'); self.k = self.im.width / 1500; self.size = size
        self.zoom = scale or 1.0; self.atlas = Image.new('RGB', (size, size), (120, 100, 90)); self.at = {}; self.x = self.y = self.row = 0; self.map = {}

    def view(self, name, box, zoom=1.0):
        """Pack one crop, with a two pixel gutter."""
        z = self.k * self.zoom * zoom; w, h = round((box[2] - box[0]) * z), round((box[3] - box[1]) * z)
        if self.x + w > self.size: self.x = 0; self.y += self.row + 4; self.row = 0
        assert self.y + h <= self.size, (name, 'does not fit', self.y + h)
        self.atlas.paste(self.im.crop([round(v * self.k) for v in box]).resize((w, h), Image.LANCZOS), (self.x, self.y))
        self.at[name] = (self.x - box[0] * z, self.y - box[1] * z, z, box); self.x += w + 4; self.row = max(self.row, h)

    def erase(self, name, hole, patch):
        """Cover something that is built as real geometry with a stretch of plain surface from the same view."""
        ox, oy, z, _ = self.at[name]; q = lambda b: [round(o + v * z) for o, v in zip((ox, oy, ox, oy), b)]; h = q(hole)
        self.atlas.paste(self.atlas.crop(q(patch)).resize((h[2] - h[0], h[3] - h[1]), Image.LANCZOS), (h[0], h[1]))

    def tex(self, name, px, py):
        ox, oy, z, b = self.at[name]
        px = np.clip(np.asarray(px, float), b[0] + 1, b[2] - 1); py = np.clip(np.asarray(py, float), b[1] + 1, b[3] - 1)
        return np.stack([(ox + px * z) / self.size, (oy + py * z) / self.size], -1)

    def scale(self, name, u0, su, y0, sy):
        """Metres to sheet pixels for one view: px = u0 + u * su, py = y0 - y * sy."""
        self.map[name] = (u0, su, y0, sy)

    def project(self, name, u, y):
        u0, su, y0, sy = self.map[name]; return self.tex(name, u0 + np.asarray(u) * su, y0 - np.asarray(y) * sy)

    def planar(self, front, side, back=None, top=None):
        """uv(points, normal) for a box: each face takes the view it faces; tops take a swatch rectangle."""
        def uv(p, n):
            if abs(n[2]) > .5: return self.project(back if back and n[2] < 0 else front, p[:, 0], p[:, 1])
            if abs(n[0]) > .5: return self.project(side, p[:, 2], p[:, 1])
            return self.patch(*(top or ('wood',)))(p, n)
        return uv

    def patch(self, name, r=None):
        """Stretch one painted rectangle over each face."""
        r = r or self.at[name][3]
        def uv(p, n):
            a = int(np.argmax(np.abs(n))); u, v = {0: (2, 1), 1: (0, 2), 2: (0, 1)}[a]; lo, hi = p.min(0), p.max(0); k = (p - lo) / np.maximum(hi - lo, 1e-6)
            return self.tex(name, r[0] + k[:, u] * (r[2] - r[0]), r[3] - k[:, v] * (r[3] - r[1]))
        return uv


def beam(m, a, b, w, t, uv, side=(0, 0, 1), shade=1.0, ends=True):
    """Straight timber from a to b: width w, thickness t along `side`."""
    a, b = np.asarray(a, float), np.asarray(b, float); d = (b - a) / np.linalg.norm(b - a); s = np.asarray(side, float); s = s - d * (s @ d); s /= np.linalg.norm(s); u = np.cross(s, d)
    c = lambda e, i, j: e + u * w / 2 * i + s * t / 2 * j
    for n, q in ((s, [(a, -1, 1), (b, -1, 1), (b, 1, 1), (a, 1, 1)]), (-s, [(a, -1, -1), (b, -1, -1), (b, 1, -1), (a, 1, -1)]), (u, [(a, 1, -1), (b, 1, -1), (b, 1, 1), (a, 1, 1)]), (-u, [(a, -1, -1), (b, -1, -1), (b, -1, 1), (a, -1, 1)])):
        m.poly([c(*v) for v in q], uv, light(n) * shade, n)
    if ends:
        for e, n in ((a, -d), (b, d)): m.poly([c(e, -1, -1), c(e, 1, -1), c(e, 1, 1), c(e, -1, 1)], uv, light(n) * shade, n)


def lathe(m, c, rings, uv, sides=12, axis=1, shade=1.0, cap=(False, True), twist=0.0):
    """Turned solid. rings: (radius, offset along axis). uv(point) -> texture coordinate, sampled per vertex."""
    c = np.asarray(c, float); ax = np.zeros(3); ax[axis] = 1; p1, p2 = [np.eye(3)[i] for i in range(3) if i != axis]
    a = np.linspace(0, 2 * np.pi, sides + 1) + twist; o = [p1 * np.cos(t) + p2 * np.sin(t) for t in a]
    pt = lambda r, h, i: c + o[i] * r + ax * h
    for (r0, h0), (r1, h1) in zip(rings, rings[1:]):
        for i in range(sides):
            q = [pt(r0, h0, i), pt(r0, h0, i + 1), pt(r1, h1, i + 1), pt(r1, h1, i)]
            sl = ax * (r0 - r1) + (o[i] + o[i + 1]) / 2 * (h1 - h0); sl = sl / max(np.linalg.norm(sl), 1e-9)
            keep = [q[0], q[1]] + ([q[2], q[3]] if r1 > 1e-6 else [q[2]]) if r0 > 1e-6 else [q[0], q[2], q[3]]
            m.poly(keep, [uv(v) for v in keep], light(sl) * shade, sl)
    for on, (r, h), s in ((cap[0], rings[0], -1), (cap[1], rings[-1], 1)):
        if on and r > 1e-6: q = [pt(r, h, i) for i in range(sides)]; m.poly(q, [uv(v) for v in q], light(ax * s) * shade, ax * s)
