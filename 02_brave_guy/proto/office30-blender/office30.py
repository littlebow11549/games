# Build stage 3-0 (overtime office) in Blender from the accepted concept art, then render.
import bpy, bmesh, math, random, sys
from mathutils import Vector

random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/office30.png'
SAMPLES = int(sys.argv[sys.argv.index('--') + 2]) if '--' in sys.argv and len(sys.argv) > sys.argv.index('--') + 2 else 64

# ---------------- materials ----------------
def _bsdf(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

def pmat(name, c1, c2=None, rough=.6, metal=0., kind=None, scale=5., bump=.15, emit=None, estr=0., coat=0., sheen=0., transm=0., alpha=1.):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    N, L = m.node_tree.nodes, m.node_tree.links
    b = _bsdf(m)
    b.inputs['Base Color'].default_value = (*c1, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .15
    if sheen: b.inputs['Sheen Weight'].default_value = sheen
    if transm: b.inputs['Transmission Weight'].default_value = transm
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = estr
    if kind:
        tc = N.new('ShaderNodeTexCoord')
        if kind == 'wood':
            t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 10; t.inputs['Distortion'].default_value = .4
            mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.6, 18, .6)
            L.new(tc.outputs['Object'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], t.inputs['Vector']); out = t.outputs['Fac']
        elif kind == 'carpet':
            t = N.new('ShaderNodeTexBrick'); t.inputs['Scale'].default_value = scale; t.offset = 0; t.squash = 1
            t.inputs['Mortar Size'].default_value = .006; t.inputs['Color1'].default_value = (1, 1, 1, 1); t.inputs['Color2'].default_value = (.82, .82, .82, 1)
            t.inputs['Mortar'].default_value = (.45, .45, .45, 1)
            n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 260; n.inputs['Detail'].default_value = 3
            mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = .55
            L.new(tc.outputs['Object'], t.inputs['Vector']); L.new(tc.outputs['Object'], n.inputs['Vector'])
            L.new(t.outputs['Color'], mix.inputs[6]); L.new(n.outputs['Color'], mix.inputs[7])
            sep = N.new('ShaderNodeRGBToBW'); L.new(mix.outputs[2], sep.inputs['Color']); out = sep.outputs['Val']
        elif kind == 'knit':
            t = N.new('ShaderNodeTexWave'); t.wave_type = 'BANDS'; t.inputs['Scale'].default_value = scale; t.inputs['Distortion'].default_value = 2
            L.new(tc.outputs['Object'], t.inputs['Vector']); out = t.outputs['Fac']
        else:
            t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 8; t.inputs['Roughness'].default_value = .6
            L.new(tc.outputs['Object'], t.inputs['Vector']); out = t.outputs['Fac']
        if c2:
            r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*c2, 1); r.color_ramp.elements[1].color = (*c1, 1)
            r.color_ramp.elements[0].position = .25; r.color_ramp.elements[1].position = .75
            L.new(out, r.inputs['Fac']); L.new(r.outputs['Color'], b.inputs['Base Color'])
        if bump:
            bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02
            L.new(out, bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

M = dict(
    carpet=pmat('carpet', (.24, .23, .26), (.16, .15, .18), rough=.95, kind='carpet', scale=1.5, bump=.35),
    wall=pmat('wall', (.46, .42, .48), (.38, .34, .40), rough=.9, kind='noise', scale=3, bump=.08),
    ledge=pmat('ledge', (.56, .50, .56), (.46, .41, .47), rough=.7, kind='noise', scale=6, bump=.1),
    post=pmat('post', (.70, .66, .70), (.6, .56, .6), rough=.6, kind='noise', scale=8, bump=.08),
    fabric=pmat('fabric', (.44, .44, .52), (.36, .36, .44), rough=.95, kind='noise', scale=180, bump=.3, sheen=.6),
    fabricHero=pmat('fabricHero', (.62, .57, .54), (.52, .47, .45), rough=.95, kind='noise', scale=180, bump=.3, sheen=.6),
    trim=pmat('trim', (.58, .55, .6), rough=.5, metal=.1),
    deskTop=pmat('deskTop', (.50, .42, .34), (.40, .33, .26), rough=.45, kind='wood', scale=3, bump=.05, coat=.3),
    heroWood=pmat('heroWood', (.78, .58, .38), (.62, .43, .26), rough=.4, kind='wood', scale=3, bump=.05, coat=.5),
    deskBody=pmat('deskBody', (.46, .42, .42), rough=.6),
    heroBody=pmat('heroBody', (.80, .66, .50), (.70, .56, .42), rough=.55, kind='noise', scale=4, bump=.03),
    metal=pmat('metal', (.75, .75, .76), rough=.3, metal=1),
    darkMetal=pmat('darkMetal', (.12, .12, .13), rough=.35, metal=.8),
    plastic=pmat('plastic', (.07, .07, .08), rough=.4),
    chairFab=pmat('chairFab', (.40, .38, .42), (.32, .30, .34), rough=.95, kind='noise', scale=150, bump=.3, sheen=.5),
    heroChair=pmat('heroChair', (.58, .54, .52), (.48, .45, .43), rough=.95, kind='noise', scale=150, bump=.3, sheen=.5),
    screenOff=pmat('screenOff', (.02, .025, .035), rough=.15, emit=(.25, .35, .55), estr=.15),
    laptopScr=pmat('laptopScr', (.8, .82, .86), rough=.3, emit=(.85, .88, .95), estr=.6),
    binder=[pmat(f'binder{i}', c, rough=.5) for i, c in enumerate([(.55, .57, .6), (.45, .47, .5), (.65, .66, .68), (.38, .4, .44)])],
    paper=pmat('paper', (.85, .84, .8), rough=.85),
    glassWin=pmat('glassWin', (.12, .15, .22), rough=.25, emit=(.22, .3, .45), estr=.35),
    winFrame=pmat('winFrame', (.18, .18, .21), rough=.4, metal=.5),
    blind=pmat('blind', (.70, .70, .72), rough=.5),
    elevFrame=pmat('elevFrame', (.42, .41, .46), rough=.5, metal=.2),
    elevDoor=pmat('elevDoor', (.55, .53, .55), rough=.25, metal=.85),
    glow=pmat('glow', (1, .7, .35), emit=(1, .62, .28), estr=8),
    clockFace=pmat('clockFace', (.86, .84, .78), rough=.5),
    clockRim=pmat('clockRim', (.55, .40, .25), rough=.4, coat=.3),
    cabinet=pmat('cabinet', (.62, .58, .56), (.55, .51, .5), rough=.6, kind='noise', scale=5, bump=.03),
    pot=pmat('pot', (.82, .80, .76), rough=.4, coat=.2),
    leaf=pmat('leaf', (.16, .32, .14), (.10, .22, .09), rough=.5, kind='noise', scale=20, bump=.1),
    soil=pmat('soil', (.12, .08, .05), rough=1),
    red=pmat('red', (.65, .12, .08), rough=.35, coat=.4),
    gold=pmat('gold', (.85, .62, .25), rough=.25, metal=1),
    frameWood=pmat('frameWood', (.45, .28, .15), (.35, .2, .1), rough=.45, kind='wood', scale=6, bump=.03),
    print_=pmat('print', (.80, .74, .62), rough=.7),
    landscape=pmat('landscape', (.55, .62, .45), (.75, .7, .5), rough=.6, kind='noise', scale=3, bump=0),
    knit=pmat('knit', (.86, .82, .76), (.7, .66, .6), rough=.95, kind='knit', scale=40, bump=.6, sheen=.6),
    coffee=pmat('coffee', (.35, .18, .08), rough=.1, transm=.3),
    glass=pmat('glass', (.9, .92, .95), rough=.05, transm=1),
    bulb=pmat('bulb', (1, .85, .6), emit=(1, .78, .5), estr=40),
    bldg=pmat('bldg', (.04, .05, .09), rough=.9),
    bldgWin=pmat('bldgWin', (.9, .7, .35), emit=(1, .72, .38), estr=3),
    shrub=pmat('shrub', (.04, .08, .07), (.02, .05, .05), rough=.8, kind='noise', scale=6, bump=.4),
    book=pmat('book', (.75, .7, .6), rough=.6),
    straw=pmat('straw', (.5, .3, .2), rough=.4),
)

# ---------------- mesh helpers ----------------
def smooth(o, angle=.6):
    for p in o.data.polygons: p.use_smooth = True
    try:
        m = o.modifiers.new('ws', 'WEIGHTED_NORMAL'); m.keep_sharp = True
    except Exception: pass

def finish(o, mat, parent, bevel, seg, sub):
    if bevel:
        m = o.modifiers.new('bev', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.harden_normals = False
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF'); s.levels = s.render_levels = sub
    smooth(o)
    o.data.materials.append(mat)
    if parent: o.parent = parent
    return o

def box(size, loc, mat, parent=None, bevel=.015, seg=3, sub=0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, mat, parent, bevel, seg, sub)

def cyl(r, h, loc, mat, parent=None, r2=None, verts=32, rot=(0, 0, 0), bevel=0, seg=2):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=rot)
    return finish(bpy.context.object, mat, parent, bevel, seg, 0)

def sphere(r, loc, mat, parent=None, scale=(1, 1, 1), sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.object; o.scale = scale
    return finish(o, mat, parent, 0, 0, 0)

def group(loc, rotz=0):
    e = bpy.data.objects.new('grp', None); e.location = loc; e.rotation_euler = (0, 0, math.radians(rotz))
    sc.collection.objects.link(e); return e

def prism(points, z0, z1, mat, parent=None, bevel=.02):
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z0)) for x, y in points]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in ext['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co.z = z1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('prism'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('prism', me); sc.collection.objects.link(o)
    return finish(o, mat, parent, bevel, 3, 0)


def arc_pts(cx, cy, r, a0, a1, n=12):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]

def outline_round(w, h, rl, rr, rbl=0, rbr=0):
    """2D outline (x across, y up) with top-left/top-right radii rl/rr and optional bottom radii."""
    pts = []
    pts += arc_pts(-w / 2 + rbl, rbl, rbl, math.pi, 1.5 * math.pi) if rbl else [(-w / 2, 0)]
    pts += arc_pts(w / 2 - rbr, rbr, rbr, 1.5 * math.pi, 2 * math.pi) if rbr else [(w / 2, 0)]
    pts += arc_pts(w / 2 - rr, h - rr, rr, 0, .5 * math.pi) if rr else [(w / 2, h)]
    pts += arc_pts(-w / 2 + rl, h - rl, rl, .5 * math.pi, math.pi) if rl else [(-w / 2, h)]
    return pts

def panel(w, h, t, rl, rr, loc, rotz, mat, parent, bevel=.025):
    """Upright panel in its local XZ plane, thickness along local Y, base at z=0."""
    o = prism(outline_round(w, h, rl, rr), -t / 2, t / 2, mat, parent, bevel=bevel)
    o.rotation_euler = (math.pi / 2, 0, rotz); o.location = loc
    return o

def slab(w, d, t, r, loc, mat, parent, bevel=.012):
    """Horizontal slab with rounded corners (desk tops)."""
    pts = [(x, y - d / 2) for x, y in outline_round(w, d, r, r, r, r)]
    o = prism(pts, -t / 2, t / 2, mat, parent, bevel=bevel); o.location = loc
    return o

# ---------------- props ----------------
def chair(p, matf, scarf=False):
    for i in range(5):
        a = i * 2 * math.pi / 5
        box((.05, .3, .035), (math.sin(a) * .15, math.cos(a) * .15, .08), M['plastic'], p, rot=(0, 0, -a))
        sphere(.03, (math.sin(a) * .29, math.cos(a) * .29, .03), M['plastic'], p)
    cyl(.022, .3, (0, 0, .26), M['metal'], p)
    cyl(.04, .1, (0, 0, .13), M['plastic'], p)
    box((.5, .48, .09), (0, 0, .46), matf, p, bevel=.03, seg=2, sub=2)
    box((.05, .05, .3), (0, -.24, .55), M['plastic'], p)
    box((.46, .07, .52), (0, -.27, .86), matf, p, bevel=.03, seg=2, sub=2, rot=(math.radians(-8), 0, 0))
    for s in (-1, 1):
        box((.03, .03, .18), (s * .27, 0, .57), M['plastic'], p)
        box((.055, .26, .03), (s * .27, .02, .67), M['plastic'], p, bevel=.012, sub=1)
    if scarf:
        # knitted scarf draped over the backrest
        crv = bpy.data.curves.new('scarf', 'CURVE'); crv.dimensions = '3D'
        sp = crv.splines.new('BEZIER'); pts = [(.05, .05, .55), (.03, -.24, 1.16), (.02, -.36, .62)]
        sp.bezier_points.add(len(pts) - 1)
        for bp, co in zip(sp.bezier_points, pts):
            bp.co = co; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        crv.bevel_depth = .06; crv.bevel_resolution = 4; crv.resolution_u = 24
        o = bpy.data.objects.new('scarf', crv); sc.collection.objects.link(o); o.parent = p
        o.scale = (2.4, 1, 1); o.location = (-.05, 0, 0); o.data.materials.append(M['knit'])
        for end in ((.05 * 2.4 - .05, .05, .5), (.02 * 2.4 - .05, -.36, .57)):
            for k in range(7):
                cyl(.008, .09, (end[0] - .12 + k * .04, end[1], end[2] - .04), M['red'], p, verts=6)

def plant(p, h=.9, n=26, pot_r=.2):
    pts = [(0, 0), (pot_r * .85, 0), (pot_r, pot_r * 1.6), (pot_r * 1.05, pot_r * 1.6), (0, pot_r * 1.6)]
    cyl(pot_r * .85, pot_r * 1.6, (0, 0, pot_r * .8), M['pot'], p, r2=pot_r)
    cyl(pot_r * .95, .02, (0, 0, pot_r * 1.55), M['soil'], p)
    for i in range(n):
        a = random.uniform(0, 6.28); t = random.uniform(.25, 1)
        x, y = math.cos(a) * t * .28, math.sin(a) * t * .28
        z = pot_r * 1.6 + .1 + h * (1 - t * .6) * random.uniform(.6, 1)
        o = sphere(.11, (x, y, z), M['leaf'], p, scale=(1, .45, .12))
        o.rotation_euler = (random.uniform(-.6, .6), random.uniform(-.8, .8), a)

def monitor(p, x, y, mat=M['screenOff'], w=.62):
    box((.22, .16, .015), (x, y, .77), M['plastic'], p, bevel=.006)
    box((.04, .03, .26), (x, y + .02, .9), M['plastic'], p, bevel=.008)
    box((w, .03, w * .6), (x, y, 1.08), M['plastic'], p, bevel=.012)
    box((w - .03, .002, w * .6 - .03), (x, y - .016, 1.08), mat, p, bevel=0)

def workstation(loc, rotz, hero=False):
    p = group(loc, rotz)
    W = 3.2 if hero else 2.2
    PH = 1.5 if hero else 1.25
    fab = M['fabricHero'] if hero else M['fabric']
    # partitions: big arched tops like the concept art
    R = .42 if hero else .32
    panel(W, PH, .12, R, R, (0, .55, 0), 0, fab, p)
    for sx in (-1, 1):
        # side panel runs along local y (front = -y); round only its front-top corner
        L = 1.25
        o = panel(L, PH * .92, .12, R * .9 if sx < 0 else 0, 0 if sx < 0 else R * .9, (sx * W / 2, -.05, 0), math.pi / 2, fab, p)
        if sx < 0: o.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    # desk
    top = M['heroWood'] if hero else M['deskTop']
    body = M['heroBody'] if hero else M['deskBody']
    DW = W - .2
    slab(DW, .8, .06, .14, (0, .1, .735), top, p)
    peds = (-DW / 2 + .32, DW / 2 - .32) if hero else (DW / 2 - .3,)
    for px in peds:
        box((.5, .7, .7), (px, .12, .36), body, p, bevel=.01)
        for k in range(2):
            z = .2 + k * .3
            box((.46, .02, .26), (px, -.24, z), body, p, bevel=.008)
            box((.16, .025, .02), (px, -.26, z + .06), M['metal'], p, bevel=.006)
    if not hero:
        box((.05, .7, .7), (-DW / 2 + .06, .12, .36), body, p, bevel=.006)
        monitor(p, -.25, .35)
        box((.44, .15, .02), (-.25, .05, .77), M['plastic'], p, bevel=.006)
        sphere(.035, (.1, .05, .775), M['plastic'], p, scale=(.7, 1, .45))
        cyl(.04, .1, (.55, -.05, .8), M['pot'], p)
        for k, b in enumerate(M['binder'][:3]):
            box((.06, .26, .3), (.45 + k * .07, .38, .91), b, p, bevel=.006)
        chair(group((loc[0], loc[1], 0), rotz), M['chairFab']).location if False else None
        c = group((0, 0, 0)); c.parent = p; c.location = (-.05, -.6, 0); c.rotation_euler = (0, 0, math.radians(random.uniform(-25, 25)))
        chair(c, M['chairFab'])
    else:
        # framed awards on the partition
        def frame(x, z, w, h, inner):
            box((w, .04, h), (x, .5, z), M['frameWood'], p, bevel=.008)
            box((w - .08, .01, h - .08), (x, .48, z), inner, p, bevel=0)
        frame(0, 1.18, .6, .5, M['print_'])
        star = [(math.cos(i * math.pi / 5 + math.pi / 2) * (.1 if i % 2 == 0 else .042), math.sin(i * math.pi / 5 + math.pi / 2) * (.1 if i % 2 == 0 else .042)) for i in range(10)]
        o = prism(star, 0, .02, M['gold'], p, bevel=.004); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, .47, 1.2)
        bpy.ops.mesh.primitive_torus_add(major_radius=.16, minor_radius=.012, location=(0, .47, 1.2), rotation=(math.pi / 2, 0, 0))
        t = bpy.context.object; t.data.materials.append(M['gold']); t.parent = p; smooth(t)
        box((.26, .012, .04), (0, .47, .99), M['gold'], p, bevel=.004)
        frame(-.85, 1.05, .32, .36, M['print_']); cyl(.05, .02, (-.85, .465, 1.08), M['gold'], p, rot=(math.pi / 2, 0, 0))
        box((.03, .01, .1), (-.87, .47, .98), M['red'], p, bevel=0); box((.03, .01, .1), (-.83, .47, .98), M['red'], p, bevel=0)
        frame(-1.35, .98, .3, .3, M['print_'])
        frame(.85, 1.05, .32, .36, M['print_']); cyl(.035, .1, (.85, .46, 1.07), M['gold'], p, r2=.06); cyl(.03, .03, (.85, .46, 1.0), M['gold'], p)
        frame(1.35, .98, .34, .28, M['landscape'])
        # desk lamp
        L = group((0, 0, 0)); L.parent = p; L.location = (-.95, .3, .76)
        cyl(.1, .03, (0, 0, .015), M['red'], L)
        j1, j2 = Vector((0, 0, .03)), Vector((.12, -.05, .45))
        j3 = Vector((.38, -.12, .52))
        for a, b in ((j1, j2), (j2, j3)):
            d = b - a; o = cyl(.013, d.length, (a + b) / 2, M['red'], L, verts=12)
            o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        sphere(.022, j2, M['red'], L)
        sh = cyl(.12, .18, j3 + Vector((.03, 0, -.03)), M['red'], L, r2=.04, verts=32)
        sh.rotation_euler = (0, math.radians(-35), 0)
        sphere(.035, j3 + Vector((.06, 0, -.09)), M['bulb'], L)
        lamp = bpy.data.lights.new('lamp', 'SPOT'); lamp.energy = 260; lamp.color = (1, .72, .42); lamp.spot_size = math.radians(95); lamp.spot_blend = .8; lamp.shadow_soft_size = .05
        lo = bpy.data.objects.new('lamp', lamp); sc.collection.objects.link(lo); lo.parent = L; lo.location = j3 + Vector((.06, 0, -.1))
        lp = bpy.data.lights.new('lampfill', 'POINT'); lp.energy = 45; lp.color = (1, .7, .4); lp.shadow_soft_size = .2
        lf = bpy.data.objects.new('lampfill', lp); sc.collection.objects.link(lf); lf.parent = L; lf.location = j3 + Vector((.1, -.3, -.15))
        # laptop
        box((.42, .3, .015), (0, .1, .77), M['metal'], p, bevel=.006)
        lid = box((.42, .015, .28), (0, .26, .91), M['metal'], p, bevel=.006, rot=(math.radians(-12), 0, 0))
        box((.38, .002, .24), (0, .248, .91), M['laptopScr'], p, bevel=0, rot=(math.radians(-12), 0, 0))
        # notebook, pencils, iced coffee, file box
        box((.26, .2, .03), (-.45, -.05, .78), M['book'], p, bevel=.005, rot=(0, 0, .15))
        cyl(.045, .11, (-1.25, .3, .82), M['pot'], p)
        for k in range(4):
            o = cyl(.006, .17, (-1.25 + (k - 1.5) * .015, .3, .9), M['gold'] if k % 2 else M['red'], p, verts=6); o.rotation_euler = (random.uniform(-.2, .2), random.uniform(-.2, .2), 0)
        cyl(.045, .16, (.55, .1, .84), M['glass'], p, r2=.055)
        cyl(.043, .11, (.55, .1, .82), M['coffee'], p, r2=.05)
        o = cyl(.005, .26, (.56, .1, .95), M['straw'], p, verts=8); o.rotation_euler = (0, .15, 0)
        cyl(.07, .01, (.55, .1, .765), M['frameWood'], p)
        box((.36, .22, .14), (1.05, .25, .83), M['heroBody'], p, bevel=.008)
        for k in range(5):
            box((.32, .002, .2), (1.05, .2 + k * .02, .9), M['paper'], p, bevel=0, rot=(math.radians(random.uniform(-6, 6)), 0, 0))
        c = group((0, 0, 0)); c.parent = p; c.location = (0, -.65, 0); c.rotation_euler = (0, 0, math.radians(180))
        chair(c, M['heroChair'], scarf=True)
    return p

# ---------------- room ----------------
X0, X1, Y0, Y1 = -4.3, 4.3, -5.4, 5.4
CT, CB = .9, 1.5  # chamfers top / bottom
outline = [(X0 + CB, Y0), (X1 - CB, Y0), (X1, Y0 + CB), (X1, Y1 - CT), (X1 - CT, Y1), (X0 + CT, Y1), (X0, Y1 - CT), (X0, Y0 + CB)]
prism(outline, -.05, 0, M['carpet'], bevel=0)

# low perimeter ledges (cutaway walls) on sides and front; full wall at back
LH, LT = .5, .38
def ledge(a, b):
    a, b = Vector((*a, 0)), Vector((*b, 0)); d = b - a; n = Vector((-d.y, d.x, 0)).normalized()
    mid = (a + b) / 2 - n * LT / 2
    o = box((d.length, LT, LH), (mid.x, mid.y, LH / 2), M['ledge'], bevel=.04, seg=4)
    o.rotation_euler = (0, 0, math.atan2(d.y, d.x))
    box((d.length, LT + .06, .06), (mid.x, mid.y, LH + .02), M['post'], bevel=.025, seg=4).rotation_euler = (0, 0, math.atan2(d.y, d.x))
for i in (0, 1, 2, 6, 7):
    ledge(outline[i], outline[(i + 1) % 8])
for (x, y) in outline:
    c = Vector((x, y, 0)); n = Vector((x, y * .55, 0)).normalized() * .18
    box((.6, .6, .68), (x + n.x, y + n.y, .34), M['post'], bevel=.06, seg=4).rotation_euler = (0, 0, math.atan2(y, x))
    cyl(.09, .02, (x + n.x, y + n.y, .69), M['ledge'], verts=5)

# back wall with two windows and elevator
WH, WT, BY = 3.2, .3, Y1 + .15
def wall_x(x0, x1, z0, z1):
    box((x1 - x0, WT, z1 - z0), ((x0 + x1) / 2, BY, (z0 + z1) / 2), M['wall'], bevel=.01)
win = [(-2.9, -1.25), (1.25, 2.9)]
wall_x(X0 + CT, win[0][0], 0, WH); wall_x(win[1][1], X1 - CT, 0, WH)
wall_x(win[0][1], win[1][0], 0, WH)
for a, b in win:
    wall_x(a, b, 0, .55); wall_x(a, b, 2.75, WH)
    box((b - a, .04, 2.2), ((a + b) / 2, BY + .05, 1.65), M['glassWin'], bevel=0)
    for x in (a, (a + b) / 2, b): box((.07, .16, 2.2), (x, BY - .04, 1.65), M['winFrame'], bevel=.01)
    for z in (.55, 1.65, 2.75): box((b - a, .16, .07), ((a + b) / 2, BY - .04, z), M['winFrame'], bevel=.01)
    box((b - a + .1, .28, .05), ((a + b) / 2, BY - .2, .55), M['post'], bevel=.015)
# elevator
box((2.2, .25, 3.0), (0, BY - .2, 1.5), M['elevFrame'], bevel=.05, seg=4)
box((1.6, .2, 2.5), (0, BY - .25, 1.25), M['wall'], bevel=0)
for s in (-1, 1):
    box((.78, .06, 2.45), (s * .4, BY - .36, 1.23), M['elevDoor'], bevel=.008)
box((.012, .04, 2.42), (0, BY - .37, 1.23), M['glow'], bevel=0)
tri = [(-.07, 0), (.07, 0), (0, .1)]
o = prism(tri, 0, .02, M['glow'], bevel=0); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, BY - .33, 2.72)
el = bpy.data.lights.new('elev', 'AREA'); el.shape = 'RECTANGLE'; el.size = .08; el.size_y = 2.4; el.energy = 90; el.color = (1, .72, .4)
eo = bpy.data.objects.new('elev', el); sc.collection.objects.link(eo); eo.location = (0, BY - .45, 1.25); eo.rotation_euler = (math.radians(90), 0, 0)
ep = bpy.data.lights.new('elevpool', 'SPOT'); ep.energy = 220; ep.color = (1, .72, .42); ep.spot_size = math.radians(70); ep.spot_blend = 1
epo = bpy.data.objects.new('elevpool', ep); sc.collection.objects.link(epo); epo.location = (0, BY - .6, 2.4); epo.rotation_euler = (math.radians(40), 0, 0)

# chamfer walls: left with blinds window, right plain with clock
def diag_wall(a, b, window=False):
    a, b = Vector((*a, 0)), Vector((*b, 0)); d = b - a; ang = math.atan2(d.y, d.x); n = Vector((-d.y, d.x, 0)).normalized()
    mid = (a + b) / 2 - n * WT / 2
    if not window:
        o = box((d.length, WT, WH), (mid.x, mid.y, WH / 2), M['wall'], bevel=.01); o.rotation_euler = (0, 0, ang); return mid, ang, n
    for z0, z1 in ((0, .7), (2.7, WH)):
        o = box((d.length, WT, z1 - z0), (mid.x, mid.y, (z0 + z1) / 2), M['wall'], bevel=.01); o.rotation_euler = (0, 0, ang)
    g = box((d.length - .2, .04, 2.0), (mid.x + n.x * .05, mid.y + n.y * .05, 1.7), M['glassWin'], bevel=0); g.rotation_euler = (0, 0, ang)
    g.data.materials[0] = M['glassWin']
    for k in range(22):
        s = box((d.length - .25, .06, .012), (mid.x - n.x * .2, mid.y - n.y * .2, 2.62 - k * .07), M['blind'], bevel=0)
        s.rotation_euler = (math.radians(-30), 0, ang)
    return mid, ang, n
diag_wall(outline[5], outline[6], window=True)
mid, ang, n = diag_wall(outline[3], outline[4])
o = cyl(.32, .06, (mid.x - n.x * .2, mid.y - n.y * .2, 2.3), M['clockRim'], rot=(math.pi / 2, 0, ang));
cyl(.28, .065, (mid.x - n.x * .21, mid.y - n.y * .21, 2.3), M['clockFace'], rot=(math.pi / 2, 0, ang))

# back corner props
cab = group((3.05, 4.55, 0), -20)
box((1.3, .5, .78), (0, 0, .39), M['cabinet'], cab, bevel=.02)
for s in (-1, 1):
    box((.62, .02, .66), (s * .32, -.25, .4), M['cabinet'], cab, bevel=.01); box((.02, .03, .14), (s * .06, -.27, .5), M['metal'], cab)
for k in range(4): box((.09, .3, .32), (-.4 + k * .1, 0, .94), M['binder'][k], cab, bevel=.008)
pl = group((.35, 0, .78)); pl.parent = cab; plant(pl, h=.45, n=18, pot_r=.13)
pl2 = group((-2.75, 4.7, 0)); plant(pl2, h=.9, n=30, pot_r=.22)
pl3 = group((-1.9, Y1 + .3, .55)); plant(pl3, h=.6, n=18, pot_r=.14)

# workstations: left/right columns + hero desk
for y in (3.45, 1.15, -1.15):
    workstation((-3.55, y, 0), 90)
    workstation((3.55, y, 0), -90)
hg = workstation((0, -3.35, 0), 0, hero=True); hg.scale = (1.3, 1.3, 1.3)
# small trailing plant on the left middle partition
pl4 = group((-4.15, 1.8, 1.25)); plant(pl4, h=.25, n=12, pot_r=.1)

# ---------------- backdrop: night city + foreground shrubs ----------------
for i in range(16):
    x = -13 + i * 1.75 + random.uniform(-.3, .3); h = random.uniform(5, 13); w = random.uniform(1.2, 2.2); y = random.uniform(10, 14)
    box((w * 1.3, 1.5, h), (x * 1.2, y, h / 2 - 2), M['bldg'], bevel=0)
    for k in range(int(h * 3)):
        if random.random() < .7:
            box((.28, .02, .34), (x * 1.2 + random.uniform(-w * .65 + .2, w * .65 - .2), y - .76, random.uniform(1, h - 2.4)), M['bldgWin'], bevel=0)
gnd = box((60, 40, .1), (0, Y0 - 20.5, -.7), M['bldg'], bevel=0)
for cx in (-4.6, -2.6, 2.8, 4.8):
    for i in range(14):
        sphere(random.uniform(.22, .42), (cx + random.uniform(-.9, .9), Y0 - 1.0 + random.uniform(-.8, .3), random.uniform(-.5, .2)), M['shrub'], scale=(1.2, 1, .9), sub=3)
# ---------------- lighting ----------------
w = bpy.data.worlds.new('night'); sc.world = w
try: w.use_nodes = True
except Exception: pass
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs['Color'].default_value = (.045, .04, .08, 1); bg.inputs['Strength'].default_value = 1
moon = bpy.data.lights.new('moon', 'SUN'); moon.energy = .35; moon.color = (.7, .68, 1); moon.angle = math.radians(8)
mo = bpy.data.objects.new('moon', moon); sc.collection.objects.link(mo); mo.rotation_euler = (math.radians(40), math.radians(-25), math.radians(20))
amb = bpy.data.lights.new('ambient', 'AREA'); amb.shape = 'RECTANGLE'; amb.size = 8; amb.size_y = 10; amb.energy = 170; amb.color = (.78, .68, .82)
ao = bpy.data.objects.new('ambient', amb); sc.collection.objects.link(ao); ao.location = (0, 0, 6)
for y in (3.45, 1.15, -1.15):
    for x in (-3.1, 3.1):
        g = bpy.data.lights.new('scr', 'AREA'); g.size = .5; g.energy = 1.5; g.color = (.5, .65, 1)
        go = bpy.data.objects.new('scr', g); sc.collection.objects.link(go); go.location = (x, y, 1.1); go.rotation_euler = (0, math.radians(90 if x < 0 else -90), 0)

hl = bpy.data.lights.new('herowarm', 'AREA'); hl.size = 3; hl.energy = 60; hl.color = (1, .7, .45)
hlo = bpy.data.objects.new('herowarm', hl); sc.collection.objects.link(hlo); hlo.location = (0, -3.6, 2.6)
# ---------------- camera & render ----------------
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = 16.8
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -19.5, 19.0)
d = Vector((0, 1.6, 0)) - co.location; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = True
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
RX = int(sys.argv[sys.argv.index('--') + 3]) if '--' in sys.argv and len(sys.argv) > sys.argv.index('--') + 3 else 720
sc.render.resolution_x, sc.render.resolution_y = RX, RX * 16 // 9
sc.render.resolution_percentage = 100
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.view_settings.exposure = .45
sc.render.filepath = OUT
bpy.ops.wm.save_as_mainfile(filepath=OUT.rsplit('.', 1)[0] + '.blend')
bpy.ops.render.render(write_still=True)
print('DONE', OUT)
