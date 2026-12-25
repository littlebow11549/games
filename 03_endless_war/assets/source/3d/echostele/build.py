import bpy,bmesh,math,random,sys
from mathutils import Vector,noise,Matrix
D='/tmp/claude-0/s/475839374800/scratchpad/stele/'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;random.seed(7);MAT={}
def mesh(name,bm,mat):
    me=bpy.data.meshes.new(name);bm.normal_update();bm.to_mesh(me);bm.free();o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);me.materials.append(MAT[mat]);return o
# ---------- materials (Blender: z up, front = -y) ----------
def node(nt,t,**k):
    n=nt.nodes.new(t)
    for a,v in k.items():
        if a=='inp':
            for q,x in v.items():n.inputs[q].default_value=x
        else:setattr(n,a,v)
    return n
def ramp(nt,fac,stops):
    r=node(nt,'ShaderNodeValToRGB');cr=r.color_ramp
    while len(cr.elements)<len(stops):cr.elements.new(.5)
    for el,(p,c) in zip(cr.elements,stops):el.position=p;el.color=(*c,1)
    nt.links.new(fac,r.inputs[0]);return r.outputs[0]
def mix(nt,f,a,b,mode='MIX'):
    m=node(nt,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    for s,v in((m.inputs[0],f),(m.inputs[6],a),(m.inputs[7],b)):
        if hasattr(v,'links'):nt.links.new(v,s)
        else:s.default_value=v if not isinstance(v,tuple) else (*v,1)
    return m.outputs[2]
def math_(nt,op,a,b=0,clamp=False):
    m=node(nt,'ShaderNodeMath',operation=op,use_clamp=clamp)
    for s,v in zip(m.inputs,(a,b)):
        if hasattr(v,'links'):nt.links.new(v,s)
        else:s.default_value=v
    return m.outputs[0]
def material(name,kind):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;L=nt.links;bs=nt.nodes['Principled BSDF']
    geo=node(nt,'ShaderNodeNewGeometry');sep=node(nt,'ShaderNodeSeparateXYZ');L.new(geo.outputs['Position'],sep.inputs[0])
    nz=node(nt,'ShaderNodeSeparateXYZ');L.new(geo.outputs['Normal'],nz.inputs[0])
    bev=node(nt,'ShaderNodeBevel',samples=8,inp={'Radius':.022 if kind=='stone' else .009})
    # edge mask: how far the bevelled normal departs from the true one
    dot=node(nt,'ShaderNodeVectorMath',operation='DOT_PRODUCT');L.new(bev.outputs[0],dot.inputs[0]);L.new(geo.outputs['Normal'],dot.inputs[1])
    edge=math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',1,dot.outputs['Value']),7,True)
    ao=node(nt,'ShaderNodeAmbientOcclusion',samples=12,inp={'Distance':.32});aov=ao.outputs['AO']
    n1=node(nt,'ShaderNodeTexNoise',inp={'Scale':3.2,'Detail':8,'Roughness':.62});L.new(geo.outputs['Position'],n1.inputs['Vector'])
    n2=node(nt,'ShaderNodeTexNoise',inp={'Scale':22,'Detail':6,'Roughness':.6});L.new(geo.outputs['Position'],n2.inputs['Vector'])
    top=math_(nt,'MULTIPLY',nz.outputs[2],.5,True);emis=None
    def img(f,u,v,ext='CLIP'):
        c=node(nt,'ShaderNodeCombineXYZ');L.new(u,c.inputs[0]);L.new(v,c.inputs[1]);t=node(nt,'ShaderNodeTexImage',extension=ext,interpolation='Cubic');t.image=bpy.data.images.load(D+f,check_existing=True);t.image.colorspace_settings.name='Non-Color';L.new(c.outputs[0],t.inputs[0]);return t.outputs[0]
    face=math_(nt,'GREATER_THAN',math_(nt,'ABSOLUTE',nz.outputs[1]),.8)
    if kind=='stone':
        col=ramp(nt,n1.outputs[0],[(.32,(.018,.022,.060)),(.48,(.048,.058,.135)),(.55,(.062,.074,.165)),(.72,(.125,.140,.265))])
        col=mix(nt,math_(nt,'MULTIPLY',n2.outputs[0],.22),col,(.15,.165,.30))
        vo=node(nt,'ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE',inp={'Scale':5.5});wp=node(nt,'ShaderNodeVectorMath',operation='ADD');sc_=node(nt,'ShaderNodeVectorMath',operation='SCALE');sc_.inputs[3].default_value=.22;L.new(n1.outputs[1],sc_.inputs[0]);L.new(geo.outputs['Position'],wp.inputs[0]);L.new(sc_.outputs[0],wp.inputs[1]);L.new(wp.outputs[0],vo.inputs['Vector'])
        vc=node(nt,'ShaderNodeTexVoronoi',inp={'Scale':5.5});L.new(wp.outputs[0],vc.inputs['Vector']);vs_=node(nt,'ShaderNodeSeparateColor');L.new(vc.outputs['Color'],vs_.inputs[0])
        seam=math_(nt,'SUBTRACT',1,math_(nt,'MULTIPLY',vo.outputs[0],16,True),True)
        col=mix(nt,math_(nt,'MULTIPLY',vs_.outputs[0],.42),col,(.030,.036,.092));col=mix(nt,math_(nt,'MULTIPLY',seam,.45),col,(.016,.018,.05))
        u=math_(nt,'DIVIDE',math_(nt,'ADD',sep.outputs[0],.6),1.2);v=math_(nt,'DIVIDE',math_(nt,'SUBTRACT',sep.outputs[2],.2),2.4)
        rel=img('relief.png',u,v);gl=math_(nt,'MULTIPLY',img('glow.png',u,v),face)
        slab=math_(nt,'MULTIPLY',face,math_(nt,'GREATER_THAN',sep.outputs[2],.8))
        cut=math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',.57,rel),2.4,True),slab)
        col=mix(nt,cut,col,(.012,.012,.036))
        col=mix(nt,math_(nt,'MULTIPLY',top,.55),col,(.19,.22,.42))          # cool sky light on tops
        col=mix(nt,math_(nt,'MULTIPLY',edge,.75),col,(.36,.40,.62))         # worn edges
        # violet bounce near the disc
        d=node(nt,'ShaderNodeVectorMath',operation='DISTANCE');c=node(nt,'ShaderNodeCombineXYZ');L.new(sep.outputs[0],c.inputs[0]);L.new(sep.outputs[2],c.inputs[2]);L.new(c.outputs[0],d.inputs[0]);d.inputs[1].default_value=(0,0,1.4)
        near=math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',.72,d.outputs['Value']),1.5,True),face)
        col=mix(nt,near,col,mix(nt,1,col,(2.4,1.5,3.8),'MULTIPLY'))
        height=math_(nt,'ADD',math_(nt,'MULTIPLY',rel if False else math_(nt,'MULTIPLY',rel,slab),.9),math_(nt,'ADD',math_(nt,'MULTIPLY',n2.outputs[0],.22),math_(nt,'MULTIPLY',seam,-.16)));rough,metal=.62,0
        emis=(math_(nt,'MULTIPLY',gl,1),(.36,.10,1))
    elif kind=='brass':
        col=ramp(nt,n1.outputs[0],[(.3,(.20,.075,.018)),(.52,(.46,.21,.05)),(.72,(.72,.40,.12))])
        band=math_(nt,'MULTIPLY',math_(nt,'LESS_THAN',math_(nt,'ABSOLUTE',math_(nt,'SUBTRACT',sep.outputs[2],.63)),.072),math_(nt,'LESS_THAN',math_(nt,'ABSOLUTE',nz.outputs[2]),.3))
        x=math_(nt,'ADD',math_(nt,'MULTIPLY',sep.outputs[0],1.9),math_(nt,'MULTIPLY',sep.outputs[1],1.9));rel=img('band.png',x,math_(nt,'DIVIDE',math_(nt,'SUBTRACT',sep.outputs[2],.558),.144),'REPEAT')
        cut=math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',.57,rel),2.6,True),band);col=mix(nt,cut,col,(.045,.016,.012))
        col=mix(nt,math_(nt,'MULTIPLY',top,.8),col,(.98,.66,.27));col=mix(nt,math_(nt,'MULTIPLY',edge,.9),col,(1,.78,.40))
        low=math_(nt,'POWER',math_(nt,'SUBTRACT',1,aov,True),1.0);col=mix(nt,math_(nt,'MULTIPLY',low,.35),col,(.05,.16,.17)) # verdigris in recesses
        height=math_(nt,'ADD',math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',rel,band),.7),math_(nt,'MULTIPLY',n2.outputs[0],.06));rough,metal=.36,.55
    elif kind=='dish':
        col=ramp(nt,n1.outputs[0],[(.3,(.016,.012,.05)),(.7,(.05,.04,.13))]);height=math_(nt,'MULTIPLY',n2.outputs[0],.1);rough,metal=.4,.1
        col=mix(nt,math_(nt,'MULTIPLY',edge,.6),col,(.42,.26,.8))
    else: # glow
        t=math_(nt,'ADD',math_(nt,'MULTIPLY',nz.outputs[2],.35),.5,True);col=ramp(nt,t,[(.1,(.10,.018,.42)),(.5,(.27,.055,.88)),(.95,(.62,.34,1))]);col=mix(nt,math_(nt,'MULTIPLY',edge,.9),col,(.95,.85,1))
        height=math_(nt,'MULTIPLY',n2.outputs[0],.05);rough,metal=.2,0;emis=(1,None)
    col=mix(nt,1,col,ramp(nt,aov,[(.0,(.16,.13,.26)),(.62,(.72,.70,.82)),(1,(1.0,1.0,1.0))]),'MULTIPLY') if kind!='glow' else col
    bump=node(nt,'ShaderNodeBump',inp={'Strength':.85,'Distance':.022});L.new(height,bump.inputs['Height']);L.new(bev.outputs[0],bump.inputs['Normal']);L.new(bump.outputs[0],bs.inputs['Normal'])
    L.new(col,bs.inputs['Base Color']);r=math_(nt,'ADD',rough-.12,math_(nt,'MULTIPLY',n2.outputs[0],.24));L.new(r,bs.inputs['Roughness']);bs.inputs['Metallic'].default_value=metal
    ecol=(0,0,0)
    if emis:
        f,c=emis;src=mix(nt,f,(0,0,0),c) if c else col;L.new(src,bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.75;ecol=src
    m['k']=kind;MAT[kind]=m;m_nodes[kind]=(col,ecol,r,metal)
m_nodes={}
for k in('stone','brass','dish','glow'):material(k,k)
# ---------- geometry ----------
def prism(name,rings,mat):
    """rings: list of (z,halfw,halfd,cut) stacked chamfered rectangles"""
    bm=bmesh.new();prev=None
    for z,w,d,c in rings:
        pts=[(-w+c,-d),(w-c,-d),(w,-d+c),(w,d-c),(w-c,d),(-w+c,d),(-w,d-c),(-w,-d+c)];vs=[bm.verts.new((x,y,z)) for x,y in pts]
        if prev:
            for i in range(8):bm.faces.new((prev[i],prev[(i+1)%8],vs[(i+1)%8],vs[i]))
        else:bm.faces.new(vs[::-1])
        prev=vs
    bm.faces.new(prev);return mesh(name,bm,mat)
prism('base',[(0,.76,.47,.12),(.13,.76,.47,.12),(.17,.70,.41,.11)],'stone')
prism('trim',[(.17,.665,.375,.1),(.225,.665,.375,.1)],'brass')
prism('step',[(.225,.63,.34,.09),(.36,.60,.31,.085),(.40,.56,.27,.07)],'stone')
# slab: broken-crown outline, extruded, tapered and chipped
out=[(-.5,.38),(-.485,.9),(-.47,1.5),(-.455,2.0),(-.36,2.18),(-.25,2.40),(-.13,2.33),(-.06,2.12),(.02,1.99),(.08,2.14),(.12,2.24),(.24,2.27),(.33,2.12),(.45,1.93),(.47,1.45),(.485,.9),(.5,.38)]
bm=bmesh.new();f=[];
for s in(-1,1):f.append([bm.verts.new((x,s*(.215-.035*(z-.38)/2),z)) for x,z in out])
n=len(out)
for i in range(n):bm.faces.new((f[0][(i+1)%n],f[0][i],f[1][i],f[1][(i+1)%n]))
bm.faces.new(f[0]);bm.faces.new(f[1][::-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
long=[e for e in bm.edges if abs(e.verts[0].co.y-e.verts[1].co.y)<.05 and min(v.co.z for v in e.verts)>.37 and (e.verts[0].co-e.verts[1].co).length>.05 and not(abs(e.verts[0].co.z-.38)<.001 and abs(e.verts[1].co.z-.38)<.001)]
bmesh.ops.bevel(bm,geom=long,offset=.05,segments=1,affect='EDGES')
bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.3 and abs(e.verts[0].co.x)>.35 and abs(e.verts[1].co.x)>.35],cuts=3)
bmesh.ops.triangulate(bm,faces=[q for q in bm.faces if len(q.verts)>4])
for v in bm.verts:
    if v.co.z>.8 and (abs(v.co.x)>.36 or v.co.z>1.95):
        k=noise.noise_vector(v.co*7)*.026;v.co+=Vector((k.x-math.copysign(max(0,noise.noise(v.co*11))*.05,v.co.x),k.y*.6,k.z))
mesh('slab',bm,'stone')
# brass band and corner straps
prism('band',[(.555,.52,.236,.06),(.57,.535,.25,.06),(.69,.533,.248,.06),(.705,.517,.234,.06)],'brass')
prism('foot',[(.39,.535,.25,.06),(.445,.52,.235,.06)],'brass')
def lathe(name,prof,mat,seg,y,sgn,z=1.4):
    bm=bmesh.new();rows=[]
    for r,h in prof:
        rows.append([bm.verts.new((0,sgn*(y+h),z))] if r==0 else [bm.verts.new((math.cos(2*math.pi*i/seg)*r,sgn*(y+h),z+math.sin(2*math.pi*i/seg)*r)) for i in range(seg)])
    for a,b in zip(rows,rows[1:]):
        for i in range(seg):
            j=(i+1)%seg;q=[a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]];q=list(dict.fromkeys(q))
            if len(q)>2:bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    # open shells: make them face outwards
    c=sum((f.normal.y*f.calc_area() for f in bm.faces))
    if c*sgn<0:bmesh.ops.reverse_faces(bm,faces=bm.faces)
    return mesh(name,bm,mat)
for s,seg in((-1,28),(1,16)):
    y=.185
    lathe('ring',[(.425,-.02),(.425,.045),(.40,.075),(.355,.075),(.335,.045),(.335,.012)],'brass',seg,y,s)
    lathe('dish',[(.335,.014),(.29,.02),(.29,.034)] ,'dish',seg,y,s)
    lathe('g1',[(.292,.030),(.262,.030)],'glow',seg,y,s)
    lathe('r2',[(.262,.022),(.262,.056),(.215,.056),(.205,.03)],'brass',seg,y,s)
    lathe('g2',[(.207,.032),(.172,.032)],'glow',seg,y,s)
    lathe('r3',[(.172,.024),(.166,.056),(.122,.056),(.112,.034)],'brass',seg,y,s)
    lathe('eye',[(.114,.034),(.092,.075),(.05,.105),(0,.115)],'glow',12 if s<0 else 8,y,s)
    for k in range(8 if s<0 else 4):  # studs on the outer ring
        a=(k+.5)*math.pi*2/(8 if s<0 else 4);bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=6,radius1=.026,radius2=.014,depth=.03,matrix=Matrix.Translation((math.cos(a)*.378,s*(y+.086),1.4+math.sin(a)*.378))@Matrix.Rotation(math.pi/2*(1 if s<0 else -1),4,'X'));mesh('stud',bm,'brass')
# crystal shards standing in the cleft
for x,z,h,r,rx,ry in((.0,1.90,.60,.09,0,.06),(.06,1.93,.42,.06,.22,.30),(-.05,1.95,.42,.055,.26,-.24),(.02,1.95,.38,.055,-.32,.1)):
    bm=bmesh.new();M=Matrix.Translation((x,0,z))@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rx,4,'X');a=[bm.verts.new(M@Vector((math.cos(i*math.pi/3)*r*.7,math.sin(i*math.pi/3)*r*.7,0))) for i in range(6)];b=[bm.verts.new(M@Vector((math.cos(i*math.pi/3)*r,math.sin(i*math.pi/3)*r,h*.68))) for i in range(6)];t=bm.verts.new(M@Vector((r*.2,0,h)))
    for i in range(6):bm.faces.new((a[i],a[(i+1)%6],b[(i+1)%6],b[i]));bm.faces.new((b[i],b[(i+1)%6],t))
    mesh('crystal',bm,'glow')
# cloud-scroll shoulders: square brass bar rolled into a volute
for s in(-1,1):
    pts=[Vector((s*.47,0,.98)),Vector((s*.50,0,1.3)),Vector((s*.49,0,1.6)),Vector((s*.475,0,1.79))];cx,cz=s*.585,1.92
    for i in range(15):
        a=math.pi+.35-i*.52;r=.135*(1-i/18);pts.append(Vector((cx+s*math.cos(a)*r,0,cz+math.sin(a)*r)))
    bm=bmesh.new();prev=None
    for i,p in enumerate(pts):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized();nrm=Vector((t.z,0,-t.x));w=.034*(.45+.55*min(1,i/3))*(1-.35*max(0,i-10)/9);dp=.12*(.5+.5*min(1,i/3))*(1-.3*max(0,i-8)/11)
        vs=[bm.verts.new(p+nrm*a*w+Vector((0,b*dp,0))) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]
        if prev:
            for k in range(4):bm.faces.new((prev[k],prev[(k+1)%4],vs[(k+1)%4],vs[k]))
        else:bm.faces.new(vs[::-1])
        prev=vs
    bm.faces.new(prev);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);mesh('volute',bm,'brass')
objs=[o for o in sc.objects if o.type=='MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();ob=bpy.context.object;ob.name='prop_echostele'
print('TRIS',sum(len(p.vertices)-2 for p in ob.data.polygons),'dims',ob.dimensions[:])
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
