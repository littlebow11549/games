exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/kit.py').read())
# Cards rendered from real petals and leaves: blossom, leaf spray, white bush, pink/violet bush, grass, hanging wisteria.
W=sys.argv[-1];rn=random.Random({'blossom':1,'leaf':2,'white':3,'pink':4,'grass':5,'wist':6}[W])
def paint(name,c,sh,em=.35):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();o=node(nt,'ShaderNodeOutputMaterial');at=node(nt,'ShaderNodeAttribute',attribute_name='C')
    d=node(nt,'ShaderNodeBsdfDiffuse');e=node(nt,'ShaderNodeEmission');a=node(nt,'ShaderNodeAddShader');tr=node(nt,'ShaderNodeBsdfTranslucent');b=node(nt,'ShaderNodeMixShader',inp={0:.3})
    nt.links.new(at.outputs[0],d.inputs[0]);nt.links.new(at.outputs[0],tr.inputs[0]);nt.links.new(d.outputs[0],b.inputs[1]);nt.links.new(tr.outputs[0],b.inputs[2]);nt.links.new(at.outputs[0],e.inputs[0]);e.inputs[1].default_value=em;nt.links.new(b.outputs[0],a.inputs[0]);nt.links.new(e.outputs[0],a.inputs[1]);nt.links.new(a.outputs[0],o.inputs[0]);return m
mt=paint('p',0,0,.42);bm=bmesh.new();cl=bm.loops.layers.float_color.new('C')
def face(ps,c):
    f=bm.faces.new([bm.verts.new(p) for p in ps])
    for l in f.loops:l[cl]=(*c,1)
def jit(c,a=.1):k=1+rn.uniform(-a,a);return tuple(min(1,q*k) for q in c)
def frame(n):
    n=n.normalized();t=n.cross(Vector((0,0,1)));t=t.normalized() if t.length>.1 else Vector((1,0,0));b=n.cross(t);a=rn.uniform(0,6.28);return t*math.cos(a)+b*math.sin(a),b*math.cos(a)-t*math.sin(a),n
def flower(p,n,r,cols,cen):
    t,b,n=frame(n);c0=lin(rn.choice(cols))
    for k in range(5):
        a=k*2*math.pi/5;d=t*math.cos(a)+b*math.sin(a);s=b*math.cos(a)-t*math.sin(a);c=jit(c0,.09);cc=tuple(q*.80 for q in c)
        face([p,p+d*r*.45+s*r*.30+n*r*.12,p+d*r*.88+s*r*.34+n*r*.24,p+d*r*.94+n*r*.18,p+d*r*.88-s*r*.34+n*r*.24,p+d*r*.45-s*r*.30+n*r*.12],c if k%2 else tuple(q*.95 for q in c))
    for k in range(6):a=k*1.047;d=t*math.cos(a)+b*math.sin(a);face([p+n*r*.13+d*r*.05,p+n*r*.2+d*r*.24+b*r*.035,p+n*r*.2+d*r*.24-b*r*.035],lin(cen))
def leaf(p,d,n,L,w,cols):
    d=d.normalized();s=d.cross(n).normalized();c=jit(lin(rn.choice(cols)),.14)
    for q in(-1,1):face([p,p+d*L*.35+s*q*w*.5+n*w*.18,p+d*L*.7+s*q*w*.38+n*w*.12,p+d*L-n*w*.2,p+d*L*.5-n*w*.02],c if q>0 else tuple(k*.80 for k in c))
def shell(R,sq=1,bias=.75):
    while 1:
        v=Vector((rn.gauss(0,1),rn.gauss(0,1),rn.gauss(0,1))).normalized()
        if v.y<.35:return Vector((v.x*R,v.y*R*.7,v.z*R*sq))*rn.uniform(bias,1.0),v
PINK=('#f7a9c6','#fbc3d6','#fddbe6','#f28db4','#fff0f3');GR=('#4f8a3a','#6fa844','#93c155','#3d7237','#b4d36a')
if W=='blossom':
    for i in range(7):
        a=i*.9;c=Vector((math.cos(a)*.48*(i>0),0,math.sin(a)*.42*(i>0)));R=rn.uniform(.34,.46)
        for k in range(70):v,n=shell(R,.92);flower(c+v,n+Vector((0,-.55,.2)),rn.uniform(.085,.135),PINK,'#d9476f')
        for k in range(7):v,n=shell(R*1.05);leaf(c+v,n+Vector((0,0,-.3)),Vector((0,-1,.2)),.2,.1,('#8fae4a','#a86a4a'))
if W=='leaf':
    for i in range(7):
        a=i*.9+.4;c=Vector((math.cos(a)*.47*(i>0),0,math.sin(a)*.42*(i>0)));R=rn.uniform(.36,.47)
        for k in range(150):v,n=shell(R,.9,.6);leaf(c+v*.9,n+Vector((rn.uniform(-.6,.6),-.2,rn.uniform(-.9,.3))),(n+Vector((0,-.6,.6))).normalized(),rn.uniform(.16,.25),rn.uniform(.09,.13),GR)
if W in('white','pink'):
    for k in range(560):
        v,n=shell(.86,.78,.6);v.z-=.12
        if v.z<-.82:continue
        leaf(v,n+Vector((rn.uniform(-.6,.6),-.1,rn.uniform(-.4,.7))),(n+Vector((0,-.6,.5))).normalized(),rn.uniform(.15,.24),rn.uniform(.08,.12),GR)
    cols=(('#ffffff','#fff6e0','#ffeef2'),'#eeb53a') if W=='white' else (('#e874a8','#f49ac0','#b48be0','#d9b7f2'),'#ffdc73')
    for k in range(78):v,n=shell(.93,.80,.93);v.z-=.12;flower(v,n+Vector((0,-.7,.35)),rn.uniform(.075,.125),*cols)
if W=='grass':
    for k in range(64):
        x=rn.uniform(-.8,.8);h=rn.uniform(.7,1.7)*(1-abs(x)*.45);b=rn.uniform(-.5,.5)+x*.35;y=rn.uniform(-.2,.2);c=jit(lin(rn.choice(GR)),.12);w=rn.uniform(.03,.055)
        P=[Vector((x*.75+b*t*t*.8,y,-.96+h*t)) for t in(0,.3,.6,.85,1)]
        for i in range(4):
            wa=w*(1-(i/4)**1.6);wb=w*(1-((i+1)/4)**1.6);s=.62+.12*i
            q=[P[i]+Vector((-wa,0,0)),P[i]+Vector((wa,0,0)),P[i+1]+Vector((wb,0,0)),P[i+1]+Vector((-wb-.0005,0,0))];face(q,tuple(t*s for t in c))
    for k in range(7):flower(Vector((rn.uniform(-.6,.6),-.3,rn.uniform(-.5,.35))),Vector((rn.uniform(-.3,.3),-1,.6)),.085,('#fff6e0','#f7a9c6','#c3a0ee'),'#eeb53a')
if W=='wist':
    for i in range(9):
        x=-.8+i*.2;L=rn.uniform(.9,1.75)
        for k in range(int(46*L)):
            t=rn.random();r=.13*(1-t)**.7+.02;a=rn.uniform(0,6.28);flower(Vector((x+math.cos(a)*r,math.sin(a)*r,.72-t*L)),Vector((math.cos(a),-.8,-.1)),rn.uniform(.05,.08),('#b79ae6','#d3bdf5','#9277d0','#eedffc'),'#ffe08a')
    for k in range(260):leaf(Vector((rn.uniform(-.95,.95),rn.uniform(-.25,.2),rn.uniform(.55,.92))),Vector((rn.uniform(-1,1),-.3,rn.uniform(-1,.4))),Vector((0,-.8,.6)),rn.uniform(.15,.23),.09,GR)
me=bpy.data.meshes.new('f');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('f',me);sc.collection.objects.link(o);me.materials.append(mt)
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.film_transparent=True;sc.render.resolution_x=sc.render.resolution_y=512;sc.view_settings.view_transform='Standard';sc.render.image_settings.color_mode='RGBA'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.72,.66,.86,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
l=bpy.data.lights.new('s','SUN');l.energy=2.6;l.color=(1,.90,.72);l.angle=.15;q=bpy.data.objects.new('s',l);q.rotation_euler=Vector((.5,.7,-.9)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(q)
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=2.0;q=bpy.data.objects.new('c',c);q.location=(0,-5,0);q.rotation_euler=(math.pi/2,0,0);sc.collection.objects.link(q);sc.camera=q;sc.render.filepath=OUT+'leaf_'+W+'.png';bpy.ops.render.render(write_still=True)
