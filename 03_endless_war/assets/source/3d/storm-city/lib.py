import bpy,bmesh,math,random,os
from mathutils import Vector,noise,Matrix
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/'
MAT={};OUT={}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);return bpy.context.scene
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
def mt(nt,op,a,b=0,clamp=False):
    m=node(nt,'ShaderNodeMath',operation=op,use_clamp=clamp)
    for s,v in zip(m.inputs,(a,b)):
        if hasattr(v,'links'):nt.links.new(v,s)
        else:s.default_value=v
    return m.outputs[0]
def material(name,ramp_,edge=(.5,.5,.6),top=None,rough=.5,metal=0,bevel=.012,grain=.1,glow=None,relief=None,noise_=2.2,ground=None,uvrelief=None,edgef=.75):
    """relief: (file,u axis,u0,u1,v axis,v0,v1,normal axis,min facing,ink,ink strength,glow mask file,glow colour)
       uvrelief: (file,uscale,vscale,ink) driven by the sweep UV layer"""
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;L=nt.links;bs=nt.nodes['Principled BSDF']
    geo=node(nt,'ShaderNodeNewGeometry');P=node(nt,'ShaderNodeSeparateXYZ');L.new(geo.outputs['Position'],P.inputs[0]);N=node(nt,'ShaderNodeSeparateXYZ');L.new(geo.outputs['Normal'],N.inputs[0])
    bev=node(nt,'ShaderNodeBevel',samples=6,inp={'Radius':bevel});dot=node(nt,'ShaderNodeVectorMath',operation='DOT_PRODUCT');L.new(bev.outputs[0],dot.inputs[0]);L.new(geo.outputs['Normal'],dot.inputs[1])
    ed=mt(nt,'MULTIPLY',mt(nt,'SUBTRACT',1,dot.outputs['Value']),7,True)
    ao=node(nt,'ShaderNodeAmbientOcclusion',samples=10,inp={'Distance':.4}).outputs['AO']
    n1=node(nt,'ShaderNodeTexNoise',inp={'Scale':noise_,'Detail':7,'Roughness':.6});L.new(geo.outputs['Position'],n1.inputs['Vector'])
    n2=node(nt,'ShaderNodeTexNoise',inp={'Scale':20,'Detail':5,'Roughness':.6});L.new(geo.outputs['Position'],n2.inputs['Vector'])
    up=mt(nt,'MULTIPLY',N.outputs[2],1,True);col=ramp(nt,n1.outputs[0],ramp_);h=mt(nt,'MULTIPLY',n2.outputs[0],grain);em=(0,0,0)
    def tex(f,u,v,ext):
        c=node(nt,'ShaderNodeCombineXYZ');L.new(u,c.inputs[0]);L.new(v,c.inputs[1]);t=node(nt,'ShaderNodeTexImage',extension=ext,interpolation='Cubic');t.image=bpy.data.images.load(D+f,check_existing=True);t.image.colorspace_settings.name='Non-Color';L.new(c.outputs[0],t.inputs[0]);return t.outputs[0]
    if top:col=mix(nt,mt(nt,'MULTIPLY',up,.55),col,top)
    if relief:
        f,ua,u0,u1,va,v0,v1,na,mn,ink,ks,gf,gc=relief;ax='XYZ'
        u=mt(nt,'DIVIDE',mt(nt,'SUBTRACT',P.outputs[ax.index(ua)],u0),u1-u0);v=mt(nt,'DIVIDE',mt(nt,'SUBTRACT',P.outputs[ax.index(va)],v0),v1-v0)
        face=mt(nt,'GREATER_THAN',N.outputs[2] if na=='Z' else mt(nt,'ABSOLUTE',N.outputs[ax.index(na)]),mn);rel=tex(f,u,v,'EXTEND');cut=mt(nt,'MULTIPLY',mt(nt,'MULTIPLY',mt(nt,'SUBTRACT',.55,rel),2.4,True),face)
        col=mix(nt,mt(nt,'MULTIPLY',cut,ks),col,ink);h=mt(nt,'ADD',h,mt(nt,'MULTIPLY',mt(nt,'MULTIPLY',rel,face),.8))
        if gf:
            g=mt(nt,'MULTIPLY',tex(gf,u,v,'EXTEND'),face);em=mix(nt,g,(0,0,0),gc);col=mix(nt,g,col,gc)
    if uvrelief:
        f,us,vs,ink=uvrelief;uv=node(nt,'ShaderNodeUVMap',uv_map='sweep');s=node(nt,'ShaderNodeSeparateXYZ');L.new(uv.outputs[0],s.inputs[0]);rel=tex(f,mt(nt,'MULTIPLY',s.outputs[0],us),mt(nt,'MULTIPLY',s.outputs[1],vs),'REPEAT')
        col=mix(nt,mt(nt,'MULTIPLY',mt(nt,'SUBTRACT',.62,rel),1.8,True),col,ink);col=mix(nt,mt(nt,'MULTIPLY',mt(nt,'SUBTRACT',rel,.62),1.5,True),col,edge);h=mt(nt,'ADD',h,mt(nt,'MULTIPLY',rel,.9))
    col=mix(nt,mt(nt,'MULTIPLY',ed,edgef),col,edge)
    if ground:col=mix(nt,mt(nt,'MULTIPLY',mt(nt,'SUBTRACT',ground,P.outputs[2]),.9/ground,True),col,mix(nt,1,col,(.42,.40,.62),'MULTIPLY'))
    if glow:
        t=mt(nt,'ADD',mt(nt,'MULTIPLY',N.outputs[2],.35),.5,True);col=ramp(nt,t,glow);col=mix(nt,mt(nt,'MULTIPLY',ed,.8),col,glow[-1][1]);em=col
    else:col=mix(nt,1,col,ramp(nt,ao,[(0,(.15,.13,.27)),(.6,(.70,.69,.82)),(1,(1.,1.,1.))]),'MULTIPLY')
    b=node(nt,'ShaderNodeBump',inp={'Strength':.8,'Distance':.02});L.new(h,b.inputs['Height']);L.new(bev.outputs[0],b.inputs['Normal']);L.new(b.outputs[0],bs.inputs['Normal'])
    L.new(col,bs.inputs['Base Color']);r=mt(nt,'ADD',rough-.1,mt(nt,'MULTIPLY',n2.outputs[0],.2));L.new(r,bs.inputs['Roughness']);bs.inputs['Metallic'].default_value=metal
    bs.inputs['Emission Color'].default_value=(0,0,0,1)
    if hasattr(em,'links'):L.new(em,bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value=.75;MAT[name]=m;OUT[name]=(col,em,r,metal)
VIOLET=[(.1,(.10,.018,.42)),(.5,(.27,.055,.88)),(.95,(.62,.34,1))];CYAN=[(.1,(.01,.10,.30)),(.5,(.03,.36,.78)),(.95,(.35,.85,1))];AMBER=[(.1,(.45,.10,.01)),(.5,(.95,.34,.04)),(.95,(1,.70,.25))]
BRASS=dict(ramp_=[(.3,(.20,.075,.018)),(.52,(.46,.21,.05)),(.72,(.72,.40,.12))],edge=(1,.78,.40),top=(.98,.66,.27),rough=.36,metal=.55,bevel=.009,grain=.05)
def put(name,bm,mat,fix=True):
    if fix:bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    for q in(mat if isinstance(mat,(list,tuple)) else [mat]):me.materials.append(MAT[q])
    return o
def box(x,y,z,w,d,h,mat,cut=0,taper=1,rot=None):
    bm=bmesh.new();rows=[]
    for zz,k in((-h/2,1),(h/2,taper)):
        a,b=w/2*k,d/2*k;c=cut*k;pts=[(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)] if c else [(-a,-b),(a,-b),(a,b),(-a,b)]
        rows.append([bm.verts.new((rot@Vector((p,q,zz)) if rot else Vector((p,q,zz)))+Vector((x,y,z))) for p,q in pts])
    n=len(rows[0])
    for i in range(n):bm.faces.new((rows[0][i],rows[0][(i+1)%n],rows[1][(i+1)%n],rows[1][i]))
    bm.faces.new(rows[0][::-1]);bm.faces.new(rows[1]);return put('box',bm,mat)
def lathe(prof,mat,seg,M=Matrix()):
    bm=bmesh.new();rows=[[bm.verts.new(M@Vector((0,0,h)))] if r==0 else [bm.verts.new(M@Vector((math.cos(2*math.pi*i/seg)*r,math.sin(2*math.pi*i/seg)*r,h))) for i in range(seg)] for r,h in prof]
    for a,b in zip(rows,rows[1:]):
        for i in range(seg):
            j=(i+1)%seg;q=list(dict.fromkeys([a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]))
            if len(q)>2:bm.faces.new(q)
    return put('lathe',bm,mat)
def sweep(pts,rad,mat,seg=8,flat=1,up=Vector((0,0,1)),cap=True):
    """tube along pts; rad(t)->(rx,ry). Writes a sweep UV: u around, v metres along."""
    bm=bmesh.new();uv=bm.loops.layers.uv.new('sweep');prev=None;dist=0;n=len(pts)
    for i,p in enumerate(pts):
        t=(pts[min(i+1,n-1)]-pts[max(i-1,0)]).normalized();s=t.cross(up).normalized();w=s.cross(t);rx,ry=rad(i/(n-1))
        vs=[bm.verts.new(p+s*math.cos(a)*rx+w*math.sin(a)*ry) for a in[2*math.pi*k/seg for k in range(seg)]];d0=dist
        if i:dist+=(p-pts[i-1]).length
        if prev:
            for k in range(seg):
                f=bm.faces.new((prev[k],prev[(k+1)%seg],vs[(k+1)%seg],vs[k]))
                for l,q in zip(f.loops,((k/seg,d0),((k+1)/seg,d0),((k+1)/seg,dist),(k/seg,dist))):l[uv].uv=q
        elif cap:bm.faces.new(vs[::-1])
        prev=vs
    if cap:bm.faces.new(prev)
    return put('sweep',bm,mat)
def curve(ctrl,n):
    """Catmull-Rom through control points"""
    c=[Vector(p) for p in ctrl];c=[c[0]*2-c[1]]+c+[c[-1]*2-c[-2]];o=[]
    m=len(c)-3
    for i in range(n):
        t=i/(n-1)*m;k=min(int(t),m-1);u=t-k;a,b,d,e=c[k:k+4];o.append(.5*((2*b)+(d-a)*u+(2*a-5*b+4*d-e)*u*u+(3*b-a-3*d+e)*u**3))
    return o
def join(name,smooth=40):
    sc=bpy.context.scene;objs=[o for o in sc.objects if o.type=='MESH'];bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=max(objs,key=lambda o:len(o.data.uv_layers));bpy.ops.object.join();ob=bpy.context.object;ob.name=name
    print('TRIS',name,sum(len(p.vertices)-2 for p in ob.data.polygons),[round(v,2) for v in ob.dimensions]);bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth));return ob
def look(cam,aim,out,res=(620,620),spp=20,lens=50):
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=spp;sc.cycles.use_denoising=True;sc.render.resolution_x,sc.render.resolution_y=res;sc.view_settings.view_transform='Standard';w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.07,.075,.19,1);w.node_tree.nodes['Background'].inputs[1].default_value=1.4;A=Vector(aim);k=(Vector(cam)-A).length/5
    for loc,e,c in(((-3,-4,5),420,(1,.86,.72)),((3.5,2,3.5),420,(.55,.5,1)),((2.5,-3,1),70,(.6,.4,1))):
        l=bpy.data.lights.new('l','AREA');l.energy=e*k*k;l.color=c;l.size=2*k;o=bpy.data.objects.new('l',l);o.location=A+Vector(loc)*k;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
    c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);o.location=cam;o.rotation_euler=(A-Vector(cam)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o);sc.camera=o;sc.render.filepath=D+out;bpy.ops.render.render(write_still=True)
def bake(ob,W,name,size=1024):
    sc=bpy.context.scene;u=ob.data.uv_layers.new(name='bake');ob.data.uv_layers.active=u;u.active_render=True
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.004,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
    sc.render.engine='CYCLES';sc.cycles.samples=8 if W=='normal' else 12;sc.cycles.use_denoising=False;sc.render.bake.margin=8
    im=bpy.data.images.new('b',size,size,alpha=False);im.colorspace_settings.name='sRGB' if W in('color','emit') else 'Non-Color'
    for k,(col,em,r,metal) in OUT.items():
        nt=MAT[k].node_tree;t=nt.nodes.new('ShaderNodeTexImage');t.image=im;nt.nodes.active=t
        if W!='normal':
            e=nt.nodes.new('ShaderNodeEmission');o=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0];src=col if W=='color' else em
            if W=='orm':
                c=nt.nodes.new('ShaderNodeCombineColor');c.inputs[0].default_value=1;nt.links.new(r,c.inputs[1]);c.inputs[2].default_value=metal;src=c.outputs[0]
            if hasattr(src,'links'):nt.links.new(src,e.inputs[0])
            else:e.inputs[0].default_value=(*src,1)
            nt.links.new(e.outputs[0],o.inputs[0])
    bpy.ops.object.bake(type='NORMAL' if W=='normal' else 'EMIT');im.filepath_raw=D+f'{name}_{W}.png';im.file_format='PNG';im.save()
    if W=='color':bpy.ops.wm.save_as_mainfile(filepath=D+name+'.blend')
    print('ok',name,W)
def pack(name):
    bpy.ops.wm.open_mainfile(filepath=D+name+'.blend');ob=bpy.data.objects[name]
    for f in('color','emit','orm','normal'):Image.open(D+f'{name}_{f}.png').convert('RGB').save(D+f'{name}_{f}.png')
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];L=nt.links
    def t(f,cs):
        n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(D+f'{name}_{f}.png');n.image.colorspace_settings.name=cs;return n.outputs[0]
    L.new(t('color','sRGB'),b.inputs['Base Color']);L.new(t('emit','sRGB'),b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1
    s=nt.nodes.new('ShaderNodeSeparateColor');L.new(t('orm','Non-Color'),s.inputs[0]);L.new(s.outputs[1],b.inputs['Roughness']);L.new(s.outputs[2],b.inputs['Metallic']);n=nt.nodes.new('ShaderNodeNormalMap');L.new(t('normal','Non-Color'),n.inputs[1]);L.new(n.outputs[0],b.inputs['Normal'])
    ob.data.materials.clear();ob.data.materials.append(m)
    for p in ob.data.polygons:p.material_index=0
    for q in[q.name for q in ob.data.uv_layers if q.name!='bake']:ob.data.uv_layers.remove(ob.data.uv_layers[q])
    bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.ops.export_scene.gltf(filepath=D+name+'.glb',use_selection=True,export_image_format='WEBP',export_image_quality=85);print('glb',name,os.path.getsize(D+name+'.glb'))
