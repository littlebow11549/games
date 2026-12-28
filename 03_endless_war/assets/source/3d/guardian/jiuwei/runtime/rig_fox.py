import bpy,bmesh,sys,os,math,json,struct,numpy as np
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, radians
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=D+'/fox_repaired40k.blend')
m=next(o for o in bpy.context.scene.objects if o.type=='MESH')
m.name='Guardian_jiuwei'
bpy.context.view_layer.objects.active=m
bpy.ops.object.select_all(action='DESELECT');m.select_set(True)
mod=m.modifiers.new('game_mesh','DECIMATE');mod.ratio=11100/len(m.data.polygons);mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
print('reduced game topology',len(m.data.vertices),len(m.data.polygons),flush=True)
# Physical mouth seam: subdivide the narrow muzzle zone before splitting lower lip.
bm=bmesh.new();bm.from_mesh(m.data)
front_edges=[e for e in bm.edges if all(abs(v.co.x-.023)<.042 and v.co.y<-.415 and .33<v.co.z<.417 for v in e.verts)]
if front_edges:bmesh.ops.subdivide_edges(bm,edges=front_edges,cuts=1,use_grid_fill=True,smooth=0)
bmesh.ops.triangulate(bm,faces=list(bm.faces))
region=[f for f in bm.faces if all(abs(v.co.x-.022)<.042 and v.co.y<-.425 and .335<v.co.z<.391 for v in f.verts)]
geom=set(region)
for f in region:geom.update(f.edges);geom.update(f.verts)
# z = .365 + .16*(y+.49) gives slightly elevated rear lip; seam stays on muzzle, not along cheeks.
def lip(v):return v.z-(.365+.16*(v.y+.49))
if geom:
 res=bmesh.ops.bisect_plane(bm,geom=list(geom),dist=1e-7,plane_co=(.022,-.49,.365),plane_no=(0,-.16,1),clear_inner=False,clear_outer=False)
 cut=[e for e in res['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and all(v.co.y<-.437 and abs(v.co.x-.022)<.039 for v in e.verts)]
 if cut:bmesh.ops.split_edges(bm,edges=cut)
 print('physical lip seam edges',len(cut),flush=True)
bmesh.ops.triangulate(bm,faces=list(bm.faces));bm.verts.index_update()
lower=set();upper=set()
for v in bm.verts:
 if abs(lip(v.co))<2e-5 and v.co.y<-.437 and abs(v.co.x-.022)<.040 and v.link_faces:
  k=sum(sum(lip(q.co) for q in f.verts)/len(f.verts) for f in v.link_faces)/len(v.link_faces)
  (lower if k<0 else upper).add(v.index)
print('mouth seam lower/upper',len(lower),len(upper),flush=True)
bm.to_mesh(m.data);bm.free();m.data.update()
# One 1024 image and one material, use original albedo, no baked FX. Darkest original nontransparent pixel provides mouth-interior UV.
skin=m.data.materials[0];bs=next(n for n in skin.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
imgnode=next(l.from_node for l in bs.inputs['Base Color'].links if l.from_node.type=='TEX_IMAGE')
image=imgnode.image
for sock in ('Normal','Metallic','Roughness','Alpha','Emission Color','Emission Strength','Specular IOR Level'):
 if sock in bs.inputs:
  for l in list(bs.inputs[sock].links):skin.node_tree.links.remove(l)
bs.inputs['Roughness'].default_value=.76;bs.inputs['Metallic'].default_value=.0;bs.inputs['Alpha'].default_value=1
for n in list(skin.node_tree.nodes):
 if n.type=='TEX_IMAGE' and n!=imgnode:skin.node_tree.nodes.remove(n)
image.scale(1024,1024)
# Save compact atlas; glTF preserves the source color pixels with only resize/JPEG.
image.filepath_raw=D+'/guardian_jiuwei_basecolor_1024.jpg';image.file_format='JPEG';image.save();image.pack()
px=np.empty(1024*1024*4,dtype=np.float32);image.pixels.foreach_get(px);px=px.reshape((1024,1024,4))
# choose stable deep nose/interior pigment away from UV border, avoid pure black empty atlas
rgb=px[:,:,:3];lum=rgb.mean(2)
valid=(px[:,:,3]>.98)&(lum>.012)&(lum<.14)&(rgb.max(2)-rgb.min(2)<.12)
iy,ix=np.unravel_index(np.argmin(np.where(valid,lum,1)),lum.shape)
darkuv=((ix+.5)/1024,(iy+.5)/1024);print('mouth dark atlas pixel',darkuv,rgb[iy,ix].tolist(),flush=True)
# cap interior from physical lower/upper seam with dark UV; two surfaces share exactly the same skin/material.
# Keep lower and upper exterior lip vertices separate and add a small internal fan to each row.
bm=bmesh.new();bm.from_mesh(m.data);bm.verts.ensure_lookup_table();uv=bm.loops.layers.uv.active
if lower and upper:
 for group,is_lower in [(lower,True),(upper,False)]:
  bm.verts.ensure_lookup_table()
  selected=[bm.verts[i] for i in group if i<len(bm.verts)]
  ring_edges=[e for e in bm.edges if e.is_boundary and all(v in selected for v in e.verts)]
  if ring_edges:
   center=Vector((.022,-.418,.364 if is_lower else .378))
   c=bm.verts.new(center)
   for e in ring_edges:
    try:
     f=bm.faces.new([e.verts[0],e.verts[1],c])
     for l in f.loops:l[uv].uv=darkuv
    except ValueError:pass
 # retain vertex order mapping via bmesh index update before rebuild
 bm.verts.index_update()
 new_low={v.index for v in bm.verts if v.index in lower or (v.co.y<-.413 and v.co.y>-.423 and abs(v.co.z-.364)<.0001 and abs(v.co.x-.022)<.0001)}
 new_up={v.index for v in bm.verts if v.index in upper}
 bmesh.ops.triangulate(bm,faces=list(bm.faces));bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m.data);bm.free();lower,upper=new_low,new_up
else:bm.free()
m.data.update()
for f in m.data.polygons:f.use_smooth=True
S=3.9/.5897156000137329
# bone paths in measured source unit coordinates. All local normalization performed by uniform scaling.
paths={
'T01_Llow':[(.015,.016,.265),(-.053,.100,.195),(-.150,.220,.163),(-.277,.315,.190)],
'T02_Lmidlower':[(.015,.016,.275),(-.067,.100,.260),(-.181,.221,.255),(-.296,.331,.290)],
'T03_Lmidupper':[(.016,.016,.291),(-.071,.100,.335),(-.201,.222,.356),(-.262,.328,.436)],
'T04_Lhigh':[(.017,.018,.310),(-.049,.102,.405),(-.136,.225,.450),(-.194,.293,.540)],
'T05_center':[(.023,.017,.314),(.026,.110,.448),(.027,.239,.522),(.029,.405,.585)],
'T06_Rhigh':[(.026,.017,.310),(.082,.102,.394),(.150,.230,.443),(.218,.433,.505)],
'T07_Rmidupper':[(.027,.017,.291),(.095,.100,.333),(.195,.230,.352),(.270,.460,.410)],
'T08_Rmidlower':[(.028,.016,.275),(.102,.100,.257),(.195,.230,.256),(.306,.481,.302)],
'T09_Rlow':[(.027,.016,.255),(.089,.100,.196),(.171,.231,.183),(.276,.499,.191)],
}
# skeleton coordinates rest and source branch labels
bones={
'root':((0,0,0),(0,0,.09),None),
'pelvis':((.02,-.103,.276),(.02,-.025,.285),'root'),
'spine':((.02,-.103,.276),(.02,-.250,.274),'pelvis'),
'chest':((.02,-.250,.274),(.02,-.345,.305),'spine'),
'neck':((.02,-.345,.305),(.02,-.390,.389),'chest'),
'head':((.02,-.390,.389),(.02,-.449,.405),'neck'),
'jaw':((.022,-.414,.378),(.022,-.489,.357),'head'),
}
legs={}
for side,x in [('L',-.025),('R',.067)]:
 for limb in ['fore','hind']:
  if limb=='fore':
   pts=[(x,-.323,.285),(x,-.325,.145),(x,-.352,.036),(x,-.390,.014)]
   parent='chest'
  else:
   pts=[(x,-.105,.290),(x,-.073,.185),(x,.010,.117),(x,-.023,.032),(x,-.077,.013)]
   parent='pelvis'
  names=[]
  for i,(a,b) in enumerate(zip(pts,pts[1:])):
   n=limb+'_'+side+'_'+['upper','lower','hock','toe'][i] if limb=='hind' else limb+'_'+side+'_'+['upper','lower','toe'][i];bones[n]=(a,b,parent);names.append(n);parent=n
  legs[limb+'_'+side]=(pts,names)
for name,pts in paths.items():
 parent='pelvis'
 for i,(a,b) in enumerate(zip(pts,pts[1:]),1):
  n=f'{name}_{i:02d}';bones[n]=(a,b,parent);parent=n
# Build rest skeleton in meters while body kept source coords during weight extraction.
adata=bpy.data.armatures.new('AR114_jiuwei_skeleton');rig=bpy.data.objects.new('Guardian_jiuwei_rig',adata);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;m.select_set(False);rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 eb=adata.edit_bones.new(n);eb.head=Vector(a)*S;eb.tail=Vector(b)*S
 if p:eb.parent=adata.edit_bones[p]
 eb.use_deform=n!='root'
bpy.ops.object.mode_set(mode='OBJECT')
rig.show_in_front=True
# Compute nearest positions along chains. Near shared root blend between tail and pelvis; farther away no cross-tail blending.
def sm(a,b,x):t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def lerpweights(vals,t,names):
 if len(names)==1:return {names[0]:1}
 if t<=vals[0]:return {names[0]:1}
 if t>=vals[-1]:return {names[-1]:1}
 for i in range(len(vals)-1):
  if vals[i]<=t<=vals[i+1]:
   k=sm(vals[i],vals[i+1],t);return {names[i]:1-k,names[i+1]:k}
def near_chain(v,pts):
 p=[Vector(q) for q in pts];dist=1e9;best_i=0;best_t=0;ls=[(b-a).length for a,b in zip(p,p[1:])];cum=[0]
 for l in ls:cum.append(cum[-1]+l)
 for i,(a,b) in enumerate(zip(p,p[1:])):
  t=max(0,min(1,(v-a).dot(b-a)/(b-a).length_squared));q=a+(b-a)*t
  d=(q-v).length
  if d<dist:dist=d;best_i=i;best_t=t
 return dist,cum[best_i]+ls[best_i]*best_t,[(cum[i]+cum[i+1])*.5 for i in range(len(ls))]
def merge(a,b,t):
 out={}
 for n,w in a.items():out[n]=out.get(n,0)+w*(1-t)
 for n,w in b.items():out[n]=out.get(n,0)+w*t
 return out
def bodyweights(v):
 x,y,z=v
 # axial path: rear pelvis, torso, chest, neck, head.
 d,t,vals=near_chain(v,[(.02,-.020,.285),(.02,-.103,.276),(.02,-.250,.274),(.02,-.345,.305),(.02,-.390,.389),(.02,-.449,.405)])
 w=lerpweights(vals,t,['pelvis','spine','chest','neck','head'])
 if y<-.407 and z>.32:
  headAmt=sm(.407,.448,-y);w=merge(w,{'head':1},headAmt)
  # lower muzzle smooth near corner, fixed skull above lip
  jawAmt=sm(.414,.447,-y)*(1-sm(-.003,.005,lip(v)))*sm(.328,.350,z)
  if jawAmt>0:w=merge(w,{'jaw':1},jawAmt)
 if z<.235 and y<.045:
  # four limbs; exact side, nearest front/hind and gradual shoulder/hip blending.
  side='L' if x<.021 else 'R'
  name=('fore' if y<-.205 else 'hind')+'_'+side;pts,names=legs[name]
  dl,t,ls=near_chain(v,pts)
  # below .18 the mesh is actual separate limbs. Upper body blends into limb near hip/shoulder.
  tleg=(1-sm(.172,.242,z));tleg*=1-sm(.012,.058,y) if name.startswith('hind') else 1
  if z>.13:tleg*=sm(.002,.025,abs(x-.021))
  if y>.013 and abs(x-.021)<.026 and z>.115:tleg*=0.1
  w=merge(w,lerpweights(ls,t,names),tleg)
 return w
# Build actual geometry graph. The cut y=.275 has exactly nine loops; each outer tail
# component is assigned one label, then geodesic distances resolve touching surface ambiguity near fan root.
import heapq
vv=[v.co.copy() for v in m.data.vertices];adj=[[] for _ in vv]
for e in m.data.edges:
 i,j=e.vertices;w=(vv[i]-vv[j]).length;adj[i].append((j,w));adj[j].append((i,w))
def components(cut):
 valid={i for i,v in enumerate(vv) if v.y>cut};cs=[]
 while valid:
  i=valid.pop();q=[i];c=[i]
  while q:
   u=q.pop()
   for j,w in adj[u]:
    if j in valid:valid.remove(j);q.append(j);c.append(j)
  if len(c)>8:cs.append(c)
 return cs
for cut in [.272,.275,.278,.280,.283,.269,.265,.26]:
 cs=components(cut);print('outer branch components',cut,[len(c) for c in cs],flush=True)
 if len(cs)==9:break
else:raise RuntimeError('Final mesh tail graph did not yield exactly nine branches')
# matching branch component to known centerline by near-section centroid, not by far-tip curling
pn=list(paths);assigned={}
for c in cs:
 near=[vv[i] for i in c if vv[i].y<cut+.018]
 if len(near)<4:near=[vv[i] for i in c]
 center=sum(near,Vector())/len(near)
 # nearest branch mean measured from source section y=.275
 anchors={'T01_Llow':(-.203,.275,.148),'T02_Lmidlower':(-.238,.275,.251),'T03_Lmidupper':(-.230,.275,.379),'T04_Lhigh':(-.157,.275,.502),'T05_center':(.029,.275,.527),'T06_Rhigh':(.172,.275,.431),'T07_Rmidupper':(.235,.275,.352),'T08_Rmidlower':(.231,.275,.265),'T09_Rlow':(.191,.275,.178)}
 n=min(pn,key=lambda n:(Vector(anchors[n])-center).length)
 if n in assigned:raise RuntimeError('Duplicate geodesic tail label '+n)
 assigned[n]=c
 print('branch',n,len(c),'center',tuple(center),flush=True)
# Dijkstra distance to each labeled exclusive outer component, restricting to tail and torso root neighborhood.
# For every exclusive seed, hard assignment protects all adjacent vertices on that branch.
dist=np.full((len(pn),len(vv)),1e10,dtype=np.float64)
outer={}
for k,n in enumerate(pn):
 h=[]
 for i in assigned[n]:
  dist[k,i]=0;h.append((0,i));outer[i]=k
 heapq.heapify(h)
 while h:
  d,i=heapq.heappop(h)
  if d!=dist[k,i]:continue
  for j,w in adj[i]:
   if vv[j].y<.004:continue
   t=d+w
   if t<dist[k,j]:dist[k,j]=t;heapq.heappush(h,(t,j))
def weights(v,index):
 w=bodyweights(v)
 if index in lower:return {'jaw':1}
 if index in upper:return {'head':1}
 if v.y>.008:
  ranked=sorted(range(len(pn)),key=lambda k:dist[k,index])
  if index in outer:chosen=[outer[index]]
  else:chosen=ranked[:2]
  k=chosen[0];n=pn[k];d,t,ls=near_chain(v,paths[n])
  tailW=sm(.012,.12,v.y)
  if v.y>.13:tailW=1
  if v.y<.145 and v.z<.205 and abs(v.x-.022)<.05:tailW*=sm(.025,.075,abs(v.x-.022))
  chain=lerpweights(ls,t,[f'{n}_{i:02d}' for i in [1,2,3]])
  if len(chosen)>1:
   k2=chosen[1];n2=pn[k2];d2,t2,ls2=near_chain(v,paths[n2]);other=lerpweights(ls2,t2,[f'{n2}_{i:02d}' for i in [1,2,3]])
   # geodesic ties only at physically joined surfaces. Smooth over 3.3cm in source units.
   mix=(1-sm(.002,.035,dist[k2,index]-dist[k,index]))*.5
   chain=merge(chain,other,mix)
  w=merge(w,chain,tailW)
 w={n:a for n,a in sorted(w.items(),key=lambda p:-p[1])[:4] if a>.0001}
 norm=sum(w.values())
 return {n:a/norm for n,a in w.items()} if norm else {'pelvis':1}
groups={n:m.vertex_groups.new(name=n) for n in bones}
for v in m.data.vertices:
 w=weights(v.co,v.index)
 for n,k in w.items():groups[n].add([v.index],k,'REPLACE')
 v.co*=S
m.parent=rig
mod=m.modifiers.new('Guardian_joint_skin','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True
m.data.update()
scene=bpy.context.scene;scene.render.fps=24;scene.render.fps_base=1
for p in rig.pose.bones:p.rotation_mode='QUATERNION'
def worldrot(n,axis,angle):
 rest=rig.data.bones[n].matrix_local.to_quaternion()
 return rest.inverted()@Quaternion(Vector(axis),radians(angle))@rest
def turn(n,x=0,z=0):rig.pose.bones[n].rotation_quaternion=worldrot(n,(1,0,0),x)@worldrot(n,(0,0,1),z)
def reset():
 for p in rig.pose.bones:p.rotation_quaternion=(1,0,0,0);p.location=(0,0,0);p.scale=(1,1,1)
def tailpose(n,a,b,c,z1=0,z2=0,z3=0):turn(n+'_01',a,z1);turn(n+'_02',b,z2);turn(n+'_03',c,z3)
def set_head(bow=0,jaw=0,tilt=0):
 turn('neck',bow*.45,tilt*.4);turn('head',bow*.55,tilt*.6);turn('jaw',jaw)
def bone_mat(n,head,tail):
 head=Vector(head)*S;tail=Vector(tail)*S
 b=rig.data.bones[n];rest=b.matrix_local.to_quaternion();rv=b.tail_local-b.head_local;tv=tail-head
 q=rv.rotation_difference(tv)
 rig.pose.bones[n].matrix=Matrix.Translation(head)@(q@rest).to_matrix().to_4x4()
 bpy.context.view_layer.update()
def solveleg(key,phase,stride,bob):
 pts,names=legs[key];A,B,C=map(Vector,pts[:3]);x=float(A.x);A.z+=bob
 # hind lower leg+hock: hock trajectory determined from ankle offset, then two-link solve
 if phase<.58:
  y=-stride/2+stride*phase/.58;lift=0
 else:
  t=(phase-.58)/.42;y=stride/2-stride*(t*t*(3-2*t));lift=.042*sin(pi*t)
 target=Vector(pts[-2]);target.y+=y;target.z+=lift
 if len(names)==4:
  restC=Vector(pts[2]);ank0=Vector(pts[3]);C=target+(restC-ank0)
 else:C=target
 L1=(Vector(pts[1])-Vector(pts[0])).length;L2=(Vector(pts[2])-Vector(pts[1])).length
 d=C-A;dist=d.length;maxd=L1+L2-.0005
 if dist>maxd:C=A+d*maxd/dist;d=C-A;dist=d.length
 u=d.normalized();proj=(L1*L1-L2*L2+dist*dist)/(2*dist);h=math.sqrt(max(.0000001,L1*L1-proj*proj))
 perp=Vector((0,-u.z,u.y));perp.normalize()
 # choose knee sign matching source pose.
 restA=Vector(pts[0]);restB=Vector(pts[1]);restC=Vector(pts[2]);ru=(restC-restA).normalized();rp=Vector((0,-ru.z,ru.y)).normalized();sg=1 if (restB-restA).dot(rp)>0 else -1
 B=A+u*proj+perp*h*sg
 bone_mat(names[0],A,B);bone_mat(names[1],B,C)
 if len(names)==4:
  ankle=C+(Vector(pts[3])-Vector(pts[2]));bone_mat(names[2],C,ankle);toe=ankle+(Vector(pts[4])-Vector(pts[3]));bone_mat(names[3],ankle,toe)
 else:
  toe=C+(Vector(pts[3])-Vector(pts[2]));bone_mat(names[2],C,toe)
 return C
# exact animation lengths represented at 24fps with nearest integral samples, post-retime exported timestamps by endpoint.
durations={'idle':2.0,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}
frames={n:round(d*24) for n,d in durations.items()}
def shape(anim,t):
 reset()
 if anim=='idle':
  cyc=sin(t*2*pi);set_head(bow=.9*cyc,tilt=.8*sin(2*pi*t))
  for i,n in enumerate(paths):
   a=sin(2*pi*t+i*.42);b=sin(2*pi*t+i*.42-.72);tailpose(n,1.4*a,2.3*b,3.5*b,1.9*a,1.7*b,1.8*b)
 elif anim=='run':
  # alternating diagonal stance/flight with linear constant support foot scan.
  bob=-.012+.004*(1-cos(4*pi*t));rig.pose.bones['root'].location.y=bob*S;bpy.context.view_layer.update()
  set_head(-1.1*cos(4*pi*t),2+1.5*sin(2*pi*t),0)
  for i,n in enumerate(paths):
   a=sin(4*pi*t+i*.30);tailpose(n,-2.3+2.6*a,2.4*a,4.4*a,.9*a,1.2*a,1.5*a)
  for n in legs:
   offset=0 if n in ('fore_L','hind_R') else .5
   solveleg(n,(t+offset)%1,.076,bob)
 elif anim=='wave':
  # 3 tails sling toward front, wind up before strike, hold recoil then settle.
  envelope=sin(pi*t)**1.4;strike=envelope*sin(pi*min(1,max(0,(t-.17)/.76))) if .17<t<.93 else 0
  set_head(5*envelope,12*strike,-3*envelope)
  chosen=['T04_Lhigh','T05_center','T06_Rhigh']
  for i,n in enumerate(paths):
   if n in chosen:tailpose(n,5*envelope+10*strike,9*strike,15*strike,0,0,0)
   else:tailpose(n,-2.5*envelope,-3*envelope,-3*envelope)
 elif anim=='heavy':
  envelope=sin(pi*t)**1.3;wind=-sin(pi*t/.34)*8 if t<.34 else 0
  strike=sin(pi*(t-.27)/.67)**1.2 if .27<t<.94 else 0
  set_head(5*envelope,17*strike)
  for i,n in enumerate(paths):
   side=-1 if i>4 else 1
   tailpose(n,wind+8*strike,15*strike,13*strike,side*3*envelope,side*3*strike)
 elif anim=='sweep':
  env=sin(pi*t)**.8;set_head(18*env,4*env)
  for i,n in enumerate(paths):
   if i==4:tailpose(n,6*env,7*env,5*env)
   else:
    sign=1 if i<4 else -1;tailpose(n,1.5*env,3*env,4*env,sign*8*env,sign*5*env,sign*4*env)
 # End nonrun attacks at same neutral pose, idle starts/ends equal.
 if t==0 or t==1:
  if anim in ('wave','heavy','sweep'):reset()
  if anim in ('idle','run') and t==1:shape(anim,0)
def make_action(n):
 a=bpy.data.actions.new(n);a.use_fake_user=True;rig.animation_data_create();rig.animation_data.action=a
 for f in range(frames[n]+1):
  scene.frame_set(f+1);t=f/frames[n]
  shape(n,t)
  for p in rig.pose.bones:
   p.keyframe_insert('rotation_quaternion',frame=f+1,group=p.name);p.keyframe_insert('location',frame=f+1,group=p.name);p.keyframe_insert('scale',frame=f+1,group=p.name)
 a.use_frame_range=True;a.frame_start=1;a.frame_end=frames[n]+1
 # linear 24Hz samples prevent interpolation overshoot.
 for fc in a.fcurves:
  for kp in fc.keyframe_points:kp.interpolation='LINEAR'
 print('action',n,frames[n],flush=True)
for n in durations:make_action(n)
rig.animation_data.action=None;reset();scene.frame_set(1)
# source files use same material and glTF is one mesh one skin.
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=D+'/guardian_jiuwei.blend')
bpy.ops.export_scene.gltf(filepath=D+'/guardian_jiuwei.glb',export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_all_influences=False,export_apply=False,export_image_format='JPEG')
print('final',len(m.data.polygons),len(m.data.vertices),len(adata.bones),flush=True)
