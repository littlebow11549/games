import bpy, bmesh, math, sys, os, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import sin,cos,pi,radians
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(D,'weld_near.blend'))
m=next(o for o in bpy.context.scene.objects if o.type=='MESH');m.name='Zhulong_body';bpy.context.view_layer.objects.active=m
# all coordinates are normalized to height 1 before converting to meters
print('base',len(m.data.vertices),len(m.data.polygons),list(m.dimensions),flush=True)
# Split mouth at lip level only, retaining original per-loop UV. Physical jaw opening, with a dark cavity between the distinct upper and lower rows.
bm=bmesh.new();bm.from_mesh(m.data)
# Add local facial edges before splitting, keeping every other region untouched.
facial=[e for e in bm.edges if all(abs(v.co.x)<.040 and v.co.y<-.110 and .831<v.co.z<.911 for v in e.verts)]
if facial:bmesh.ops.subdivide_edges(bm,edges=facial,cuts=2,use_grid_fill=True,smooth=0)
bmesh.ops.triangulate(bm,faces=list(bm.faces))
region=[f for f in bm.faces if all(abs(v.co.x)<.022 and v.co.y<-.116 and .846<v.co.z<.876 for v in f.verts)]
geom=set(region)
for f in region: geom.update(f.edges);geom.update(f.verts)
if geom:
 res=bmesh.ops.bisect_plane(bm,geom=list(geom),dist=1e-7,plane_co=(0,0,.8602),plane_no=(0,0,1),clear_inner=False,clear_outer=False)
 cut=[e for e in res['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and abs(e.verts[0].co.x)<.016 and abs(e.verts[1].co.x)<.016 and e.verts[0].co.y<-.122 and e.verts[1].co.y<-.122]
 print('mouth cut edges',len(cut),flush=True)
 if cut: bmesh.ops.split_edges(bm,edges=cut)
 bmesh.ops.triangulate(bm,faces=list(bm.faces))
bm.verts.index_update()
mouth_lower=set()
mouth_upper=set()
for v in bm.verts:
 if abs(v.co.z-.8602)<.000003 and abs(v.co.x)<.016 and v.co.y<-.122 and v.link_faces:
  mean=sum(sum(q.co.z for q in f.verts)/len(f.verts) for f in v.link_faces)/len(v.link_faces)
  (mouth_lower if mean<.8602 else mouth_upper).add(v.index)
print('mouth edge rows',len(mouth_lower),len(mouth_upper),flush=True)
bm.to_mesh(m.data);bm.free();m.data.update()
# smooth normals following actual topology
for p in m.data.polygons:p.use_smooth=True
# bone setup
S=9.0
bones={
'root':((0,0,0),(0,0,.11),None),'coil_base':((0,0,.06),(0,0,.20),'root'),
'coil_L':((.12,0,.1),(.255,.05,.15),'coil_base'),'coil_R':((-.12,0,.1),(-.255,.05,.15),'coil_base'),
'coil_back':((0,.08,.09),(0,.24,.12),'coil_base'),'tail_tip':((.19,.08,.09),(.30,.15,.10),'coil_L'),
'spine01':((0,-.17,.28),(0,-.16,.42),'coil_base'),'spine02':((0,-.16,.42),(0,-.11,.56),'spine01'),
'spine03':((0,-.11,.56),(0,-.073,.68),'spine02'),'neck':((0,-.073,.68),(0,-.055,.82),'spine03'),
'head':((0,-.055,.82),(0,-.079,.94),'neck'),'jaw':((0,-.105,.861),(0,-.139,.844),'head'),
'eyelid_L':((.018,-.128,.900),(.018,-.128,.886),'head'),'eyelid_R':((-.018,-.128,.900),(-.018,-.128,.886),'head'),
'hair_L':((.03,-.04,.88),(.125,.02,.79),'head'),'hair_R':((-.03,-.04,.88),(-.125,.02,.79),'head')}
adata=bpy.data.armatures.new('AR112_Zhulong_skeleton');rig=bpy.data.objects.new('AR112_Zhulong_rig',adata);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);m.select_set(False)
bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 e=adata.edit_bones.new(n);e.head=Vector(a)*S;e.tail=Vector(b)*S
 if p:e.parent=adata.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True
# helpers for actual vertex weighting. Keep root at ground level and gradual overlaps between contiguous spine bones.
def sm(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def weights(v):
 x,y,z=v;w={}
 if z<.29:
  amt=sm(.025,.11,z);w['root']=1-amt
  if z>.21:
   t=sm(.21,.29,z);w['spine01']=amt*t;amt*=1-t
  side=sm(.09,.24,abs(x));back=sm(.06,.20,y);l='coil_L' if x>=0 else 'coil_R'; tip=sm(.22,.30,x)*sm(.02,.08,y)
  w['coil_base']=amt*(1-side)*(1-back);w[l]=amt*side*(1-tip);w['tail_tip']=amt*side*tip;w['coil_back']=amt*(1-side)*back
 else:
  locs=[(.32,'spine01'),(.47,'spine02'),(.61,'spine03'),(.75,'neck'),(.86,'head')]
  if z>=.86:w['head']=1
  elif z<=.32:w['spine01']=1
  else:
   for (a,n),(b,q) in zip(locs,locs[1:]):
    if a<=z<b:t=sm(a,b,z);w[n]=1-t;w[q]=t;break
  if .817<z<.865 and y<-.088 and abs(x)<.038:
   chance=(1 if z<.8602 else 0)*sm(.819,.842,z)*sm(.088,.130,-y)*(1-sm(.009,.027,abs(x)))
   if chance>.001:
    for n in tuple(w):w[n]*=1-chance
    w['jaw']=chance
  if z>.77 and abs(x)>.035 and y>-.08:
   h=sm(.035,.12,abs(x))*sm(.77,.83,z)*.65
   for n in tuple(w):w[n]*=1-h
   w['hair_L' if x>0 else 'hair_R']=h
 w=dict(sorted(((n,t) for n,t in w.items() if t>.0001),key=lambda q:-q[1])[:4]);s=sum(w.values());return {n:t/s for n,t in w.items()} if s else {'root':1}
def bind(obj,fn):
 obj.parent=rig;mod=obj.modifiers.new('AR112_skin','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True
 groups={n:obj.vertex_groups.new(name=n) for n in bones}
 for v in obj.data.vertices:
  w=fn(v.co)
  if obj==m and v.index in mouth_lower:
   q=1-sm(.009,.016,abs(v.co.x));w={'jaw':q,'head':1-q}
  elif obj==m and v.index in mouth_upper:w={'head':1}
  for n,t in w.items():groups[n].add([v.index],t,'REPLACE')
  v.co*=S
 obj.data.update()
# sample face before scale for geometrically seated mouth cavity and eyelids
bvh=BVHTree.FromObject(m,bpy.context.evaluated_depsgraph_get())
def front(x,z):
 p=bvh.ray_cast(Vector((x,-.4,z)),Vector((0,1,0)))[0];return p.y if p is not None else -.12
# simple material adapters
skin=m.data.materials[0]
def mat(name,col,rough=.7,emission=0):
 q=bpy.data.materials.new(name);q.use_nodes=True;bs=q.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=rough
 if emission:bs.inputs['Emission Color'].default_value=(*col,1);bs.inputs['Emission Strength'].default_value=emission
 return q
cavity=mat('Zhulong_mouth_interior',(.06,.008,.012),.9)
# Upper and lower rows share initial seam, spread through jaw. Inside back wall stays on head.
verts=[];faces=[];xs=[-.014,-.010,-.005,0,.005,.010,.014]
for row in range(3):
 for x in xs:
  t=1-(abs(x)/.014)**2;z=.8602+(.0004*t if row==0 else -.0004*t if row==1 else 0);y=front(x,.8602)+(.0012 if row<2 else .007);verts.append((x,y,z))
for i in range(len(xs)-1):
 a=i;b=i+1;faces.extend([(a,b,b+7,a+7),(a+7,b+7,b+14,a+14),(a+14,b+14,b,a)])
def mesh(name,verts,faces,material):
 d=bpy.data.meshes.new(name);d.from_pydata(verts,[],faces);d.update();o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);d.materials.append(material)
 for p in d.polygons:p.use_smooth=True
 return o
mouth=mesh('Zhulong_physical_mouth_cavity',verts,faces,cavity)
# weight row 1 only to jaw. Original mouth seam central head region receives jaw weighting.
idx={'i':0}
def mw(v):
 i=idx['i'];idx['i']+=1;q=1-sm(.008,.014,abs(v.x));return {'jaw':q,'head':1-q} if 7<=i<14 else {'head':1}
bind(mouth,mw)
# derive eyelid skin color from original face texture through original material UV interpolation (fallback neutral warm complexion)
# Physical lid strips pivot vertically on eyelid bones; currently eyes have narrow original sockets.
# Sample the original skin UV from a cheek and use its original basecolor, rather than painting a flat foreign patch.
from mathutils.geometry import barycentric_transform
uvdata=m.data.uv_layers.active.data
lidmat=skin.copy();lidmat.name='Zhulong_eyelid_original_skin'
bs=next(n for n in lidmat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
# Keep source basecolor, remove unrelated shading normal for smooth lid curvature.
for socket in ('Normal','Metallic','Roughness'):
 for lk in list(bs.inputs[socket].links):lidmat.node_tree.links.remove(lk)
bs.inputs['Roughness'].default_value=.75;bs.inputs['Metallic'].default_value=0
lashmat=mat('Zhulong_eyelid_lash',(.055,.023,.019),.9)
def uv_at(x,z):
 p,n,i,d=bvh.ray_cast(Vector((x,-.4,z)),Vector((0,1,0)))
 if p is None:return (.5,.5)
 poly=m.data.polygons[i];vs=list(poly.vertices);li=list(poly.loop_indices)
 if len(vs)!=3:return uvdata[li[0]].uv[:]
 pts=[m.data.vertices[v].co for v in vs];uvs=[Vector((*uvdata[j].uv,0)) for j in li]
 q=barycentric_transform(p,*pts,*uvs);return (q.x,q.y)
for side,sign in [('L',1),('R',-1)]:
 cx=sign*.018;verts=[];faces=[];cols=15;rows=6
 for row in range(rows):
  t=row/(rows-1)
  for i in range(cols):
   j=i/(cols-1);x=cx+(j-.5)*.028;z=.8994-.0151*t*max(0,sin(pi*j))**.42-.0004*sin(pi*j);y=front(x,z)-.0028;verts.append((x,y,z))
 for r in range(rows-1):
  for i in range(cols-1):a=r*cols+i;faces.append((a,a+1,a+cols+1,a+cols))
 o=mesh('Zhulong_eyelid_'+side,verts,faces,lidmat);layer=o.data.uv_layers.new(name='UVMap');sample=uv_at(sign*.020,.877)
 for loop in layer.data:loop.uv=sample
 bind(o,lambda v,n='eyelid_'+side:{n:1})
 # Delicate real closed-lid seam, tapered toward the corners.
 lv=[];lf=[]
 for row in range(2):
  for i in range(1,cols-1):
   x,y,z=verts[(rows-1)*cols+i];lv.append((x,y-.00015,z+row*.00045*sin(pi*i/(cols-1))))
 for i in range(cols-3):lf.append((i,i+1,i+cols-1,i+cols-2))
 o=mesh('Zhulong_lash_'+side,lv,lf,lashmat);bind(o,lambda v,n='eyelid_'+side:{n:1})
# Separate controlled material groups (small geometric accents only, no effects or halos); rest colors subdued.
# use material groups on original mesh regions instead of new glowing objects; normals and original PBR maps preserved.
for name,strength in [('Zhulong_Day_Emissive',.05),('Zhulong_Night_Emissive',.035)]:
 q=skin.copy();q.name=name;bs=next(n for n in q.node_tree.nodes if n.type=='BSDF_PRINCIPLED');bs.inputs['Emission Color'].default_value=(.18,.035,.015,1);bs.inputs['Emission Strength'].default_value=strength;m.data.materials.append(q)
# Select only small eye-socket regions; rest original appearance unaffected.
for p in m.data.polygons:
 c=p.center
 if .887<c.z<.899 and .008<abs(c.x)<.027 and c.y<-.125:p.material_index=1 if c.x>0 else 2
bind(m,weights)
# Keyframed animation, root never translated. Eyelid y scales from thin open strip to full closed geometry.
scene=bpy.context.scene;scene.render.fps=24
for p in rig.pose.bones:p.rotation_mode='XYZ'
def pose(frame,ch=None,eyes=0):
 ch=ch or {}
 for p in rig.pose.bones:
  p.rotation_euler=(0,0,0);p.location=(0,0,0);p.scale=(1,1,1)
  if p.name.startswith('eyelid_'):p.scale.y=.025+.975*eyes
 for n,val in ch.items():
  r=rig.pose.bones[n];r.rotation_euler=tuple(radians(k) for k in val)
 for p in rig.pose.bones:
  p.keyframe_insert('rotation_euler',frame=frame,group=p.name);p.keyframe_insert('location',frame=frame,group=p.name);p.keyframe_insert('scale',frame=frame,group=p.name)
def action(name,frames,loop=False):
 a=bpy.data.actions.new(name);a.use_fake_user=True;rig.animation_data_create();rig.animation_data.action=a
 for f,v,e in frames:pose(f,v,e)
 a.use_frame_range=True;a.frame_start=frames[0][0];a.frame_end=frames[-1][0]
 return a
U={'neck':(-6,0,0),'head':(-7,0,0)}
A={**U,'spine02':(2,0,-3),'spine03':(1,0,-2),'head':(-8,0,2),'hair_L':(1,0,4),'hair_R':(1,0,-4)}
B={**U,'spine02':(-2,0,3),'spine03':(-1,0,2),'head':(-7,0,-2),'hair_L':(-1,0,-4),'hair_R':(-1,0,4)}
action('idle',[(1,U,0),(20,A,0),(39,U,0),(58,B,0),(77,U,0)])
action('move',[(1,U,0),(8,{**U,'coil_L':(4,0,8),'coil_R':(-4,0,-5),'tail_tip':(0,0,14),'spine01':(0,0,-5),'spine02':(0,0,7),'spine03':(0,0,-7)},0),(15,U,0),(22,{**U,'coil_R':(4,0,-8),'coil_L':(-4,0,5),'tail_tip':(0,0,-14),'spine01':(0,0,5),'spine02':(0,0,-7),'spine03':(0,0,7)},0),(29,U,0)])
windup={**U,'spine02':(-12,0,0),'spine03':(-10,0,0),'neck':(-18,0,0),'head':(-10,0,0),'jaw':(4,0,0)}
strike={'spine01':(3,0,0),'spine02':(10,0,0),'spine03':(14,0,0),'neck':(12,0,0),'head':(-17,0,0),'jaw':(11,0,0),'hair_L':(0,0,13),'hair_R':(0,0,-13)}
action('attack',[(1,U,0),(11,windup,0),(18,strike,0),(24,{**strike,'jaw':(8,0,0)},0),(39,U,0)])
action('skill',[(1,U,0),(13,{**windup,'spine01':(-5,0,0)},1),(24,{**strike,'spine02':(8,0,15),'spine03':(12,0,-18),'head':(-8,0,15)},1),(36,{**strike,'spine02':(7,0,-14),'spine03':(9,0,13),'head':(-9,0,-10),'jaw':(8,0,0)},1),(51,U,0)])
action('hit',[(1,U,0),(5,{**U,'spine02':(-15,0,0),'spine03':(-9,0,9),'neck':(-16,0,0),'head':(10,0,-5),'jaw':(7,0,0)},1),(17,U,0)])
dying={'spine01':(14,0,0),'spine02':(31,0,12),'spine03':(29,0,-13),'neck':(26,0,0),'head':(18,0,0),'jaw':(9,0,0),'hair_L':(4,0,-6),'hair_R':(4,0,6)}
action('death',[(1,U,0),(15,{**windup,'jaw':(15,0,0)},0),(39,{**dying,'spine01':(7,0,0),'spine02':(24,0,12)},1),(61,dying,1)])
action('close_eyes',[(1,U,0),(5,U,.35),(11,U,1)])
action('open_eyes',[(1,U,1),(6,U,.35),(11,U,0)])
action('recover',[(1,dying,1),(12,{**dying,'spine02':(16,0,7),'spine03':(13,0,-6),'neck':(13,0,0),'head':(2,0,0)},.7),(31,U,0)])
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
# reset rest pose for export, actual actions retained with fake user
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in rig.children:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'zhulong_rig_near.blend'))
print('saved rig',len(m.data.polygons),'actions',list(bpy.data.actions.keys()),flush=True)
