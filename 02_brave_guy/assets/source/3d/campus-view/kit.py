# Campus kit: shared painterly materials, 2D-profile helpers and the colour bake used by every 1-1 prop.
import bpy,bmesh,math,random,sys,os
from mathutils import Vector,noise,Matrix
OUT=os.environ.get('KIT_OUT','/tmp/claude-0/s/475839374800/scratchpad/bv/art/out/');os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;random.seed(11);MAT={};SRC={};parts=[]
def node(nt,t,**k):
    n=nt.nodes.new(t)
    for a,v in k.items():
        if a=='inp':
            for q,x in v.items():n.inputs[q].default_value=x
        else:setattr(n,a,v)
    return n
def lk(nt,v,s):
    if hasattr(v,'links'):nt.links.new(v,s)
    elif isinstance(v,tuple):s.default_value=(*v,1) if len(s.default_value)==4 else v
    else:s.default_value=v
def ramp(nt,fac,stops,interp='LINEAR'):
    r=node(nt,'ShaderNodeValToRGB');cr=r.color_ramp;cr.interpolation=interp
    while len(cr.elements)<len(stops):cr.elements.new(.5)
    for el,(p,c) in zip(cr.elements,stops):el.position=p;el.color=(*c,1)
    lk(nt,fac,r.inputs[0]);return r.outputs[0]
def mix(nt,f,a,b,mode='MIX'):
    m=node(nt,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    for s,v in((m.inputs[0],f),(m.inputs[6],a),(m.inputs[7],b)):lk(nt,v,s)
    return m.outputs[2]
def M(nt,op,a,b=0,c=False):
    m=node(nt,'ShaderNodeMath',operation=op,use_clamp=c)
    for s,v in zip(m.inputs,(a,b)):lk(nt,v,s)
    return m.outputs[0]
def lin(h):
    h=h.lstrip('#');return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(0,2,4))
def noisen(nt,pos,s,d=5):
    n=node(nt,'ShaderNodeTexNoise',inp={'Scale':s,'Detail':d,'Roughness':.58});nt.links.new(pos,n.inputs['Vector']);return n.outputs[0]
def comb(nt,x,y,z=0):
    c=node(nt,'ShaderNodeCombineXYZ')
    for s,v in zip(c.inputs,(x,y,z)):lk(nt,v,s)
    return c.outputs[0]
def rnd(nt,x,y,seed=0):
    w=node(nt,'ShaderNodeTexWhiteNoise',noise_dimensions='3D');nt.links.new(comb(nt,x,y,seed),w.inputs[0]);return w.outputs[0]
AO_D=[1.1];OFF={}
def group(name,off,fn):
    n=len(parts);fn();OFF[name]=off
    for o in parts[n:]:o.data.transform(Matrix.Translation(off));o['grp']=name
def material(name,kind,c1,c2,c3,**o):
    """painterly albedo: broad tint + pattern + worn bevel light + ambient occlusion + soft vertical gradient"""
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;L=nt.links
    geo=node(nt,'ShaderNodeNewGeometry');pos=geo.outputs['Position'];p=node(nt,'ShaderNodeSeparateXYZ');L.new(pos,p.inputs[0]);X,Y,Z=p.outputs
    nz=node(nt,'ShaderNodeSeparateXYZ');L.new(geo.outputs['Normal'],nz.inputs[0]);NX,NY,NZ=nz.outputs
    # horizontal coordinate that follows whichever way the wall faces
    side=M(nt,'GREATER_THAN',M(nt,'ABSOLUTE',NX),M(nt,'ABSOLUTE',NY));U=M(nt,'ADD',M(nt,'MULTIPLY',X,M(nt,'SUBTRACT',1,side)),M(nt,'MULTIPLY',Y,side))
    big=noisen(nt,pos,o.get('big',.55));mid=noisen(nt,pos,o.get('mid',3.2));fine=noisen(nt,pos,14)
    A,B,C=(lin(q) for q in(c1,c2,c3))
    col=ramp(nt,M(nt,'ADD',M(nt,'MULTIPLY',big,.6),M(nt,'MULTIPLY',mid,.4)),[(.34,A),(.5,B),(.66,C)])
    dark=tuple(v*.42 for v in A);pat=o.get('pat')
    if pat=='block':
        h=o.get('h',.55);w=o.get('w',1.1);j=o.get('j',.035)
        row=M(nt,'FLOOR',M(nt,'DIVIDE',Z,h));u=M(nt,'ADD',M(nt,'DIVIDE',U,w),M(nt,'MULTIPLY',M(nt,'MODULO',M(nt,'ABSOLUTE',row),2),.5));cu=M(nt,'FLOOR',u)
        fu=M(nt,'MULTIPLY',M(nt,'SUBTRACT',.5,M(nt,'ABSOLUTE',M(nt,'SUBTRACT',M(nt,'FRACT',u),.5))),w);fz=M(nt,'MULTIPLY',M(nt,'SUBTRACT',.5,M(nt,'ABSOLUTE',M(nt,'SUBTRACT',M(nt,'FRACT',M(nt,'DIVIDE',Z,h)),.5))),h)
        d=M(nt,'MINIMUM',fu,fz);d=M(nt,'ADD',d,M(nt,'MULTIPLY',M(nt,'SUBTRACT',fine,.5),.03));seam=M(nt,'SUBTRACT',1,M(nt,'MULTIPLY',d,1/j,True))
        r=rnd(nt,cu,row);col=mix(nt,M(nt,'MULTIPLY',r,.42),col,C);col=mix(nt,M(nt,'MULTIPLY',M(nt,'GREATER_THAN',r,.72),.35),col,A)
        lit=M(nt,'MULTIPLY',M(nt,'SUBTRACT',1,M(nt,'MULTIPLY',M(nt,'ABSOLUTE',M(nt,'SUBTRACT',d,j*1.7)),1/j,True)),.35);col=mix(nt,lit,col,tuple(min(1,v*1.35) for v in C));col=mix(nt,M(nt,'MULTIPLY',seam,.62),col,dark)
    if pat=='tile':
        # barrel tiles: rows run down the slope whichever way the roof faces
        w=o.get('w',.46);h=o.get('h',.55);slope=M(nt,'DIVIDE',Z,o.get('sin',.55))
        v=M(nt,'DIVIDE',slope,h);row=M(nt,'FLOOR',v);u=M(nt,'DIVIDE',U,w);cu=M(nt,'FLOOR',u);fu=M(nt,'FRACT',u);fv=M(nt,'FRACT',v)
        r=rnd(nt,cu,row,3);col=mix(nt,M(nt,'MULTIPLY',r,.7),col,C);col=mix(nt,M(nt,'MULTIPLY',M(nt,'GREATER_THAN',r,.8),.55),col,A)
        a=M(nt,'ABSOLUTE',M(nt,'SUBTRACT',fu,.5))               # 0 at crown, .5 in the gutter
        gut=M(nt,'MULTIPLY',M(nt,'SUBTRACT',a,.30),5.2,True);col=mix(nt,M(nt,'MULTIPLY',gut,.80),col,tuple(q*.30 for q in A))
        crown=M(nt,'SUBTRACT',1,M(nt,'MULTIPLY',M(nt,'ABSOLUTE',M(nt,'SUBTRACT',fu,.40)),7,True));col=mix(nt,M(nt,'MULTIPLY',crown,.42),col,tuple(min(1,q*1.5+.05) for q in C))
        lipd=M(nt,'ADD',fv,M(nt,'MULTIPLY',M(nt,'MULTIPLY',a,a),.55)) # curved lower edge casts a line on the row below
        lip=M(nt,'MULTIPLY',M(nt,'SUBTRACT',lipd,.80),6,True);col=mix(nt,M(nt,'MULTIPLY',lip,.72),col,tuple(q*.26 for q in A))
        edge0=M(nt,'SUBTRACT',1,M(nt,'MULTIPLY',fv,7,True));col=mix(nt,M(nt,'MULTIPLY',edge0,.38),col,tuple(min(1,q*1.45+.04) for q in C))
    if pat=='plank':
        w=o.get('w',.24);u=M(nt,'DIVIDE',U if not o.get('flat') else Z,w);cu=M(nt,'FLOOR',u);fu=M(nt,'SUBTRACT',.5,M(nt,'ABSOLUTE',M(nt,'SUBTRACT',M(nt,'FRACT',u),.5)))
        col=mix(nt,M(nt,'MULTIPLY',rnd(nt,cu,0,5),.6),col,C);g=node(nt,'ShaderNodeTexNoise',inp={'Scale':3,'Detail':4});L.new(comb(nt,M(nt,'MULTIPLY',X,7),M(nt,'MULTIPLY',Y,7),Z),g.inputs['Vector']);col=mix(nt,M(nt,'MULTIPLY',g.outputs[0],.35),col,A)
        col=mix(nt,M(nt,'MULTIPLY',M(nt,'SUBTRACT',1,M(nt,'MULTIPLY',fu,12,True)),.75),col,dark)
    if pat=='plaster':
        st=M(nt,'MULTIPLY',M(nt,'SUBTRACT',mid,.56),6,True);col=mix(nt,M(nt,'MULTIPLY',st,.3),col,A)
        drip=noisen(nt,comb(nt,M(nt,'MULTIPLY',U,2.4),0,M(nt,'MULTIPLY',Z,.25)),1.5);col=mix(nt,M(nt,'MULTIPLY',M(nt,'SUBTRACT',drip,.52),1.6,True),col,A)
    # bevel light
    bev=node(nt,'ShaderNodeBevel',samples=6,inp={'Radius':o.get('bev',.05)});dot=node(nt,'ShaderNodeVectorMath',operation='DOT_PRODUCT');L.new(bev.outputs[0],dot.inputs[0]);L.new(geo.outputs['Normal'],dot.inputs[1])
    edge=M(nt,'MULTIPLY',M(nt,'SUBTRACT',1,dot.outputs['Value']),7,True)
    col=mix(nt,M(nt,'MULTIPLY',edge,o.get('edge',.55)),col,tuple(min(1,q*1.35+.07) for q in C))
    if o.get('emit'):
        fin=col
        if o.get('pane'):
            # lit window: warm bottom, brighter centre, muntins are real geometry
            g=M(nt,'FRACT',M(nt,'DIVIDE',M(nt,'SUBTRACT',Z,o['pane'][0]),o['pane'][1]));fin=ramp(nt,g,[(0,lin('#ffb347')),(.45,lin('#ffd98a')),(1,lin('#ffe9b8'))]);fin=mix(nt,M(nt,'MULTIPLY',M(nt,'SUBTRACT',mid,.5),1.2,True),fin,lin('#f08a3c'))
    else:
        ao=node(nt,'ShaderNodeAmbientOcclusion',samples=16,inp={'Distance':AO_D[0]}).outputs['AO'];ao2=node(nt,'ShaderNodeAmbientOcclusion',samples=8,inp={'Distance':.22}).outputs['AO']
        fin=mix(nt,1,col,ramp(nt,ao,[(0,lin('#5a3f5e')),(.55,lin('#c9a7a8')),(.92,(1,1,1))]),'MULTIPLY')
        fin=mix(nt,1,fin,ramp(nt,ao2,[(.1,lin('#7c5668')),(.75,(1,1,1))]),'MULTIPLY')
        if o.get('moss'):
            low=M(nt,'MULTIPLY',M(nt,'SUBTRACT',1,M(nt,'DIVIDE',Z,o['moss']),True),M(nt,'MULTIPLY',M(nt,'SUBTRACT',mid,.40),3,True));fin=mix(nt,M(nt,'MULTIPLY',low,.75),fin,lin('#7d8b52'))
    e=node(nt,'ShaderNodeEmission');L.new(fin,e.inputs[0]) if hasattr(fin,'links') else lk(nt,fin,e.inputs[0])
    L.new(e.outputs[0],[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0].inputs[0]);m['emit']=1 if o.get('emit') else 0;MAT[name]=m;return m
# ---- palette: 1-1 concept sheet (peach stone, terracotta, sage lockers, cherry, brass)
material('plaster','w','#e3b98d','#f2d3a6','#fbe6c3',pat='plaster',moss=1.6)
material('stone','s','#c79a78','#e2bd96','#f3d9b4',pat='block',h=.5,w=1.0,moss=.9)
material('trim','s','#d2a883','#edcda5','#fbe7c6',big=1.3,bev=.06,edge=.7)
material('roof','r','#a43d2c','#c9583c','#e58055',pat='tile')
material('wood','w','#5a3322','#7d4a2c','#a76c3f',pat='plank',bev=.03)
material('sage','g','#4f7358','#6d9470','#93b48b',big=1.1,bev=.03,edge=.75)
material('iron','i','#2b3b3a','#3d5450','#5d7a70',bev=.02,edge=.8)
material('brass','b','#8a5320','#c98a32','#f2c766',bev=.03,edge=.9,big=1.6)
material('dark','d','#3a2436','#4d3142','#5f4150',edge=.1)
material('paper','p','#efe0bd','#fbf1d8','#fffaf0',edge=.1,bev=.01)
material('red','q','#a62c33','#cf3f3f','#ec6a5b',edge=.6,bev=.02)
material('purple','v','#7a62a8','#9b84c8','#c3b0e4',edge=.5)
material('leaf','l','#4c7a3c','#74a048','#a9c65f',big=2,mid=9,edge=.4,bev=.05)
material('soil','l','#4c2f28','#5f3d30','#7a5340',mid=9)
material('face','f','#f6e6bd','#fff3d2','#fffbe9',edge=.2)
material('glow','w','#ffb347','#ffd98a','#ffe9b8',emit=1)
def obj(name,bm,mat):
    me=bpy.data.meshes.new(name);bm.normal_update();bm.to_mesh(me);bm.free();o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);me.materials.append(MAT[mat]);parts.append(o);return o
def box(c,s,mat,rot=None,taper=1,bevel=0):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        k=taper if v.co.z>0 else 1;v.co=Vector((v.co.x*s[0]*k,v.co.y*s[1]*k,v.co.z*s[2]))
    if bevel:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bevel,segments=1,affect='EDGES')
    if rot:bm.transform(Matrix.Rotation(rot[1],4,rot[0]))
    bm.transform(Matrix.Translation(c));return obj('box',bm,mat)
def lathe(c,prof,mat,seg=12,sq=False):
    bm=bmesh.new();rows=[];off=math.pi/4 if sq else 0;seg=4 if sq else seg;k=math.sqrt(2) if sq else 1
    for r,h in prof:rows.append([bm.verts.new((0,0,h))] if r==0 else [bm.verts.new((math.cos(off+2*math.pi*i/seg)*r*k,math.sin(off+2*math.pi*i/seg)*r*k,h)) for i in range(seg)])
    for a,b in zip(rows,rows[1:]):
        for i in range(seg):
            j=(i+1)%seg;q=list(dict.fromkeys([a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]))
            if len(q)>2:bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.transform(Matrix.Translation(c));return obj('lathe',bm,mat)
def arc(cx,zs,w,z0,n=8,kind='round'):
    """closed arch outline: feet at z0, springing at zs"""
    r=w/2;pts=[(cx-r,z0),(cx-r,zs)]
    for i in range(1,n):
        a=math.pi-math.pi*i/n;pts.append((cx+math.cos(a)*r,zs+math.sin(a)*r*(1 if kind=='round' else .55)))
    return pts+[(cx+r,zs),(cx+r,z0)]
def plate(outline,holes,y,depth,mat,bev=0,M4=None):
    """extruded XZ profile with holes, front at y-depth/2"""
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=depth/2;cu.bevel_depth=bev;cu.bevel_resolution=0
    for ring in [outline]+holes:
        sp=cu.splines.new('POLY');sp.points.add(len(ring)-1);sp.use_cyclic_u=True
        for q,(a,b) in zip(sp.points,ring):q.co=(a,b,0,1)
    o=bpy.data.objects.new('p',cu);sc.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.transform((M4 or Matrix.Identity(4))@Matrix.Translation((0,y,0))@Matrix.Rotation(math.pi/2,4,'X'));bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return obj('plate',bm,mat)
def poly(verts,faces,mat):
    bm=bmesh.new();v=[bm.verts.new(p) for p in verts]
    for f in faces:bm.faces.new([v[i] for i in f])
    return obj('poly',bm,mat)
def xform(objs,mx):
    for o in objs:o.data.transform(mx)
def since(n):return parts[n:]
def finish(name,size=1024,cull=None,samples=12,separate=None,smooth=35):
    """join, cull faces nobody can see, unwrap, bake colour and export GLB + WebP"""
    names=[]
    for o in parts:
        a=o.data.color_attributes.new('Col','FLOAT_COLOR','CORNER');k=o.data.materials[0]['emit'] if len(o.data.materials) else 0
        for d in a.data:d.color=(k,0,0,1)
    bpy.ops.object.select_all(action='DESELECT')
    if separate:
        for i,o in enumerate(parts):
            g=o.vertex_groups.new(name=o.get('grp','x'));g.add(range(len(o.data.vertices)),1,'REPLACE')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();ob=bpy.context.object;ob.name=name;ob.data.name=name
    bm=bmesh.new();bm.from_mesh(ob.data);bm.faces.ensure_lookup_table();bm.normal_update()
    if not os.environ.get('LOOK'):
        from mathutils.bvhtree import BVHTree
        tree=BVHTree.FromBMesh(bm);dirs=[Vector((math.cos(i*2.39996)*math.sqrt(1-((i+.5)/48*2-1)**2),math.sin(i*2.39996)*math.sqrt(1-((i+.5)/48*2-1)**2),(i+.5)/48*2-1)) for i in range(48)];bur=[]
        for f in bm.faces:
            c=f.calc_center_median();ps=[c.lerp(v.co,.8) for v in f.verts]+[c]
            if not any(d.dot(f.normal)>.05 and d.z>-.3 and tree.ray_cast(q+f.normal*.01,d)[0] is None for q in ps for d in dirs):bur.append(f)
        print('buried',len(bur));bmesh.ops.delete(bm,geom=bur,context='FACES')
    if cull:
        kill=[f for f in bm.faces if cull(f.normal,f.calc_center_median())];bmesh.ops.delete(bm,geom=kill,context='FACES')
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]);bm.to_mesh(ob.data);bm.free()
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth))
    print('TRIS',name,sum(len(p.vertices)-2 for p in ob.data.polygons),[round(q,2) for q in ob.dimensions],flush=True)
    if os.environ.get('LOOK'):return ob
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0025);bpy.ops.object.mode_set(mode='OBJECT')
    im=bpy.data.images.new('b',size,size,alpha=False);im.colorspace_settings.name='sRGB'
    for m in ob.data.materials:
        nt=m.node_tree;t=nt.nodes.new('ShaderNodeTexImage');t.image=im;nt.nodes.active=t
    sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=False;sc.render.bake.margin=6
    bpy.ops.object.bake(type='EMIT');im.filepath_raw=OUT+name+'.png';im.file_format='PNG';im.save()
    bpy.ops.wm.save_as_mainfile(filepath=OUT+name+'.blend');export(name,ob,separate);return ob
def export(name,ob,separate=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(OUT+name+'.png',check_existing=False);nt.links.new(n.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.9
    ca=nt.nodes.new('ShaderNodeVertexColor');ca.layer_name='Col'
    ob.data.materials.clear();ob.data.materials.append(m)
    for p in ob.data.polygons:p.material_index=0
    bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
    if separate:
        for g in [g.name for g in ob.vertex_groups]:
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT');ob.vertex_groups.active_index=ob.vertex_groups[g].index;bpy.ops.object.vertex_group_select();bpy.ops.mesh.separate(type='SELECTED');bpy.ops.object.mode_set(mode='OBJECT')
            new=[o for o in bpy.context.selected_objects if o!=ob][0];new.name=g;new.data.name=g;new.data.transform(Matrix.Translation(-Vector(OFF.get(g,(0,0,0)))));bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
        bpy.data.objects.remove(ob)
        for o in sc.objects:
            if o.type=='MESH':o.select_set(True);o.vertex_groups.clear()
    bpy.ops.export_scene.gltf(filepath=OUT+name+'.glb',use_selection=True,export_image_format='WEBP',export_image_quality=86,export_vertex_color='ACTIVE',export_all_vertex_colors=True)
    print('OK',name,os.path.getsize(OUT+name+'.glb'),flush=True)
def look(file,cam,at,res=(640,800),lens=45,spp=24):
    sc.render.engine='CYCLES';sc.cycles.samples=spp;sc.cycles.use_denoising=True;sc.render.resolution_x,sc.render.resolution_y=res;sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.7,.95,1)
    for m in MAT.values(): # preview: emission colour through a lit diffuse
        nt=m.node_tree;e=[n for n in nt.nodes if n.type=='EMISSION'][0];out=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]
        if m['emit']:continue
        d=nt.nodes.new('ShaderNodeBsdfDiffuse');nt.links.new(e.inputs[0].links[0].from_socket,d.inputs[0]);nt.links.new(d.outputs[0],out.inputs[0])
    l=bpy.data.lights.new('s','SUN');l.energy=4;l.color=(1,.86,.66);l.angle=.03;o=bpy.data.objects.new('s',l);o.rotation_euler=(Vector((.6,.75,-.8))).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
    c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);o.location=cam;o.rotation_euler=(Vector(at)-Vector(cam)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o);sc.camera=o;sc.render.filepath=OUT+file;bpy.ops.render.render(write_still=True)
