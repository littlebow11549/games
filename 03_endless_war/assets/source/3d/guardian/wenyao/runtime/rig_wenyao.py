import bpy,bmesh,os,math,sys,json
import numpy as np
from mathutils import Vector,Quaternion
from math import sin,cos,pi,radians
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=D+'/wenyao_reduced.blend')
m=next(o for o in bpy.context.scene.objects if o.type=='MESH')
m.name='Wenyao_body'
bpy.context.view_layer.objects.active=m
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
print('base',len(m.data.vertices),len(m.data.polygons),m.dimensions[:],flush=True)
if len(m.data.polygons)>10900:
 mod=m.modifiers.new('Jaw_budget','DECIMATE');mod.ratio=10800/len(m.data.polygons);mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
 print('body tri after jaw budget',len(m.data.polygons),flush=True)
def sm(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def lip(v):return v.z+.12*v.y-.1175
# Mouth follows measured dark diagonal source lip line. Source side view shows tip z .178 at y=-.50, hinge z .160 at y=-.355.
# Split the upper and lower lip mesh; the original visible UV loops are preserved.
bm=bmesh.new();bm.from_mesh(m.data)
region_edges=[e for e in bm.edges if all(v.co.y<-.34 and abs(lip(v.co))<.012 for v in e.verts)]
crossings=[e for e in bm.edges if all(v.co.y<-.352 for v in e.verts) and lip(e.verts[0].co)*lip(e.verts[1].co)<0]
print('precut crossings',len(crossings),flush=True)
if len(crossings)<12 and region_edges:bmesh.ops.subdivide_edges(bm,edges=region_edges,cuts=1,use_grid_fill=True,smooth=0)
bmesh.ops.triangulate(bm,faces=list(bm.faces))
region=[f for f in bm.faces if all(v.co.y<-.337 for v in f.verts)]
geom=set(region)
for f in region:geom.update(f.edges);geom.update(f.verts)
res=bmesh.ops.bisect_plane(bm,geom=list(geom),dist=1e-7,plane_co=(0,-.5,.1775),plane_no=(0,.12,1),clear_inner=False,clear_outer=False)
cut=[e for e in res['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and all(v.co.y<-.352 for v in e.verts)]
print('jaw seam cut edges',len(cut),flush=True)
if len(cut)<3:raise RuntimeError('Unexpected absent lip topology')
bmesh.ops.split_edges(bm,edges=cut)
# Boundary seam edges are capped by two inward-facing dark fans, anchored just behind the lip hinge.
layer=bm.loops.layers.uv.active
mat=m.data.materials[0]
bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
image=bs.inputs['Base Color'].links[0].from_node.image
pixels=np.empty(image.size[0]*image.size[1]*4,dtype=np.float32);image.pixels.foreach_get(pixels);pixels=pixels.reshape(-1,4)
# select very dark cool color from original atlas, avoid transparent/default pixels or exact black
rgb=pixels[:,:3];lum=rgb.mean(axis=1);score=np.abs(lum-.075)+.2*np.maximum(0,rgb[:,0]-rgb[:,2]);score[pixels[:,3]<.8]+=5
ix=int(np.argmin(score));dark_uv=((ix%image.size[0]+.5)/image.size[0],(ix//image.size[0]+.5)/image.size[1])
print('mouth interior atlas texel',dark_uv,rgb[ix].tolist(),flush=True)
boundary=[e for e in bm.edges if e.is_boundary and all(abs(lip(v.co))<.000006 and v.co.y<-.351 for v in e.verts)]
face_groups={'upper':[],'lower':[]}
for e in boundary:
 vals=[lip(v.co) for f in e.link_faces for v in f.verts]
 side='lower' if sum(vals)<0 else 'upper';face_groups[side].append(e)
upper=set();lower=set();interior_upper=set();interior_lower=set()
for side,edges in face_groups.items():
 if len(edges)<2:continue
 center=bm.verts.new((0,-.345,.158+(.001 if side=='upper' else -.001)))
 (interior_upper if side=='upper' else interior_lower).add(center)
 for e in edges:
  a,b=e.verts
  (upper if side=='upper' else lower).update([a,b])
  # preserve front-face winding opposite from the neighboring surface
  try:f=bm.faces.new((a,b,center))
  except ValueError:continue
  for l in f.loops:l[layer].uv=dark_uv
  f.material_index=0
bmesh.ops.triangulate(bm,faces=list(bm.faces))
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.verts.index_update();bm.verts.ensure_lookup_table()
UP={v.index for v in upper};LO={v.index for v in lower};IU={v.index for v in interior_upper};IL={v.index for v in interior_lower}
print('jaw upper/lower rows and caps',len(UP),len(LO),len(IU),len(IL),'tris',len(bm.faces),flush=True)
bm.to_mesh(m.data);bm.free();m.data.update()
for p in m.data.polygons:p.use_smooth=True
S=6/.8486639261245728
# body center approx z .172; preserve shape and translate the fish above ground.
ZOFF=1.8-.172*S
def W(v):return Vector((v[0]*S,v[1]*S,v[2]*S+ZOFF))
bones={}
def add(n,a,b,p=None):bones[n]=(a,b,p)
add('root',(0,0,-ZOFF/S),(0,0,.10-ZOFF/S))
add('body01',(0,-.18,.175),(0,-.025,.174),'root')
add('body02',(0,-.025,.174),(0,.105,.172),'body01')
add('body03',(0,.105,.172),(0,.205,.169),'body02')
add('body04',(0,.205,.169),(0,.285,.158),'body03')
add('head',(0,-.18,.175),(0,-.425,.179),'body01')
add('jaw',(0,-.342,.158),(0,-.488,.177),'head')
add('tail_base',(0,.268,.158),(0,.355,.157),'body04')
add('tail_upper',(0,.330,.164),(0,.485,.286),'tail_base')
add('tail_lower',(0,.330,.148),(0,.472,.010),'tail_base')
for side,s in [('L',1),('R',-1)]:
 add('chest_fin01_'+side,(s*.047,-.191,.179),(s*.156,-.158,.193),'body01')
 add('chest_fin02_'+side,(s*.156,-.158,.193),(s*.285,-.089,.204),'chest_fin01_'+side)
 add('chest_fin03_'+side,(s*.285,-.089,.204),(s*.419,.020,.277),'chest_fin02_'+side)
 add('pelvic_fin_'+side,(s*.036,-.195,.121),(s*.159,-.067,.008),'body01')
 add('rear_pelvic_'+side,(s*.029,-.045,.132),(s*.130,.053,.082),'body02')
adata=bpy.data.armatures.new('AR114_Wenyao_Skeleton');rig=bpy.data.objects.new('AR114_Wenyao_Rig',adata);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);m.select_set(False)
bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 e=adata.edit_bones.new(n);e.head=W(a);e.tail=W(b)
 if p:e.parent=adata.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True
def chainweights(x,centers):
 if x<=centers[0][0]:return {centers[0][1]:1.}
 if x>=centers[-1][0]:return {centers[-1][1]:1.}
 for (a,n),(b,q) in zip(centers,centers[1:]):
  if a<=x<b:
   t=sm(a,b,x);return {n:1-t,q:t}
def blend(w,v,amount):
 amount=max(0,min(1,amount))
 for n in tuple(w):w[n]*=1-amount
 for n,t in v.items():w[n]=w.get(n,0)+amount*t
def weight(v,idx):
 x,y,z=v;ax=abs(x);side='L' if x>=0 else 'R'
 # longitudinal body and broad caudal fin.
 w=chainweights(y,[(-.29,'head'),(-.145,'body01'),(.035,'body02'),(.155,'body03'),(.235,'body04'),(.302,'tail_base')])
 if y>.28:
  t=sm(.282,.345,y)
  upper=sm(.142,.178,z);blend(w,{'tail_upper':upper,'tail_lower':1-upper},t)
 # The broad chest wings originate slightly behind the gill. Use x/z/y boundaries
 # measured from source point cloud; lower pelvic fins get own bones, not wing influence.
 av=sm(.048,.103,ax)
 wing=av*sm(.075,.130,z)*(1-sm(.055,.118,y))
 if ax>.158 and y<.1 and z>.10:wing=max(wing,sm(.145,.188,ax))
 wingchain=chainweights(ax,[(.085,'chest_fin01_'+side),(.208,'chest_fin02_'+side),(.355,'chest_fin03_'+side)])
 blend(w,wingchain,wing)
 pelvic=sm(.038,.072,ax)*(1-sm(.080,.127,z))*(1-sm(-.015,.05,y))*(1-sm(.19,.25,ax))
 blend(w,{'pelvic_fin_'+side:1},pelvic)
 rear=sm(.034,.066,ax)*(1-sm(.088,.15,z))*sm(-.13,-.055,y)*(1-sm(.135,.205,y))
 blend(w,{'rear_pelvic_'+side:1},rear)
 if y<-.337 and lip(v)<.000004:
  amt=1-sm(-.397,-.342,y);blend(w,{'jaw':1},amt)
 if idx in UP:w={'head':1}
 elif idx in LO:
  amt=1-sm(-.397,-.342,y);w={'jaw':amt,'head':1-amt}
 elif idx in IU:w={'head':1}
 elif idx in IL:w={'head':1}
 w=dict(sorted(((n,t) for n,t in w.items() if t>.00001),key=lambda q:-q[1])[:4]);s=sum(w.values())
 return {n:t/s for n,t in w.items()}
groups={n:m.vertex_groups.new(name=n) for n in bones}
jointstats={n:0 for n in bones}
for v in m.data.vertices:
 w=weight(v.co,v.index)
 for n,t in w.items():groups[n].add([v.index],t,'REPLACE');jointstats[n]+=1
 v.co=W(v.co)
m.parent=rig;mod=m.modifiers.new('AR114_skin','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=False
m.data.update()
print('joint weighted verts',jointstats,flush=True)
scene=bpy.context.scene;scene.render.fps=24;scene.render.fps_base=1
basis={p.name:p.bone.matrix_local.to_quaternion() for p in rig.pose.bones}
for p in rig.pose.bones:p.rotation_mode='QUATERNION'
AXES=[Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))]
def pose(t,kind):
 # global rest axes (X=pitch, Y=longitudinal roll, Z=yaw); convert to each bone's rest-space.
 ch={n:[0.,0.,0.] for n in bones}
 def setr(n,x=0,y=0,z=0):ch[n]=[x,y,z]
 def fin(side,flap,feather,forward):
  s=1 if side=='L' else -1
  # wings rotate across the fish's long axis; oppositely-signed y roll raises/lowers both.
  setr('chest_fin01_'+side,0,-s*flap,s*-forward)
  setr('chest_fin02_'+side,0,-s*feather,s*-forward*.28)
  setr('chest_fin03_'+side,0,-s*feather*.55,s*-forward*.12)
  setr('pelvic_fin_'+side,0,-s*flap*.22,s*-forward*.24)
  setr('rear_pelvic_'+side,0,s*feather*.17,s*-forward*.14)
 # Idle baseline includes minor tail bank; every attack returns to same neutral.
 roll=3;tailroll=-22
 bob=0.
 if kind=='idle':
  q=sin(2*pi*t);q2=sin(2*pi*t-pi*.3)+sin(pi*.3)
  roll=3+4*q;tailroll=-22+12*q
  bob=.105*(1-cos(2*pi*t))
  fin('L',13*q,5*q2,0);fin('R',-11*q,-5*q2,0)
  setr('body02',z=3*q);setr('body03',z=-4*q);setr('body04',z=5*q)
 elif kind=='run':
  phase=2*pi*t
  roll=3+8*sin(phase);tailroll=-22+18*sin(phase)
  bob=.16*(1-cos(4*pi*t))/2
  fin('L',20*sin(phase),8*sin(phase),3*sin(phase));fin('R',18*sin(phase),7*sin(phase),3*sin(phase))
  setr('body02',z=6*sin(phase));setr('body03',z=-9*sin(phase));setr('body04',z=12*sin(phase))
  setr('head',x=-4*sin(pi*t)**2,z=-2*sin(phase))
 elif kind in ('wave','heavy','sweep'):
  # piecewise eased strike envelope, same exact first and last pose as idle.
  def curve(points):
   for (a,u),(b,v) in zip(points,points[1:]):
    if a<=t<=b:
     k=sm(a,b,t);return u+(v-u)*k
   return points[-1][1]
  if kind=='wave':
   flap=curve([(0,0),(.24,18),(.50,-26),(.72,5),(1,0)]);forward=curve([(0,0),(.24,-4),(.50,11),(1,0)])
   fin('L',flap,flap*.38,forward);fin('R',flap*.80,flap*.27,forward)
   bob=curve([(0,0),(.25,.09),(.53,-.06),(1,0)]);setr('head',x=curve([(0,0),(.25,-6),(.5,7),(1,0)]))
   setr('jaw',x=curve([(0,0),(.30,2),(.52,7),(1,0)]))
  if kind=='heavy':
   flap=curve([(0,0),(.25,27),(.52,-30),(.78,9),(1,0)]);forward=curve([(0,0),(.25,-6),(.52,14),(1,0)])
   fin('L',flap,flap*.26,forward);fin('R',flap,flap*.26,forward)
   bob=curve([(0,0),(.25,.16),(.52,-.09),(1,0)]);setr('head',x=curve([(0,0),(.25,-8),(.52,10),(1,0)]));setr('jaw',x=curve([(0,0),(.25,4),(.52,12),(1,0)]))
  if kind=='sweep':
   forward=curve([(0,0),(.22,-13),(.54,27),(.73,19),(1,0)])
   flap=curve([(0,0),(.22,19),(.54,-13),(.73,-4),(1,0)])
   fin('L',flap,flap*.28,forward);fin('R',flap,flap*.28,forward)
   bob=curve([(0,0),(.22,.08),(.54,.1),(1,0)]);setr('head',x=curve([(0,0),(.25,-7),(.54,8),(1,0)]));setr('jaw',x=curve([(0,0),(.3,4),(.54,10),(1,0)]))
  tailroll+=curve([(0,0),(.25,-6),(.52,10),(1,0)])
 setr('body01',y=roll);setr('tail_base',y=tailroll,z=4*sin(2*pi*t) if kind in ('idle','run') else 0)
 setr('tail_upper',x=3*sin(2*pi*t) if kind in ('idle','run') else 0)
 setr('tail_lower',x=-3*sin(2*pi*t) if kind in ('idle','run') else 0)
 for p in rig.pose.bones:
  rot=Quaternion()
  for axis,angle in zip(AXES,ch[p.name]):rot=Quaternion(axis,radians(angle))@rot
  b=basis[p.name];p.rotation_quaternion=b.inverted()@rot@b
  p.location=(0,0,0)
  if p.name=='body01':p.location=b.inverted()@Vector((0,0,bob))
  p.scale=(1,1,1)
# Use ceil end frame; GLB time patch will set the last sample to exact requested duration without modifying earlier 24Hz samples.
clipdur={'idle':2.,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}
rig.animation_data_create()
for name,dur in clipdur.items():
 a=bpy.data.actions.new(name);a.use_fake_user=True;rig.animation_data.action=a;nf=math.ceil(dur*24-1e-6)
 for f in range(0,nf+1):
  t=min(1.,f/(dur*24))
  pose(t,name)
  for p in rig.pose.bones:
   for prop in ('rotation_quaternion','location','scale'):p.keyframe_insert(prop,frame=1+f,group=p.name)
 # Ensure quaternion samples interpolate continuously and stay near authored pose.
 for fc in a.fcurves:
  for kp in fc.keyframe_points:kp.interpolation='LINEAR'
 a.use_frame_range=True;a.frame_start=1;a.frame_end=1+nf
# mesh deform QA on source animation
qa={}
v0=np.array([v.co[:] for v in m.data.vertices],dtype=np.float32)
edges=np.array([e.vertices[:] for e in m.data.edges],dtype=np.int32)
length0=np.linalg.norm(v0[edges[:,0]]-v0[edges[:,1]],axis=1)
for name,dur in clipdur.items():
 a=bpy.data.actions[name];rig.animation_data.action=a;lo,hi=map(int,a.frame_range);qa[name]={}
 low=1e6;high=-1e6;mx=0;max_p95=0;peak=0;start=None;end=None
 for f in range(lo,hi+1):
  scene.frame_set(f);ev=m.evaluated_get(bpy.context.evaluated_depsgraph_get());mesh=ev.to_mesh()
  v=np.array([q.co[:] for q in mesh.vertices],dtype=np.float32);ev.to_mesh_clear()
  low=min(low,float(v[:,2].min()));high=max(high,float(v[:,2].max()))
  ratios=np.linalg.norm(v[edges[:,0]]-v[edges[:,1]],axis=1)/np.maximum(length0,1e-8)
  valid=length0>.005
  max_p95=max(max_p95,float(np.quantile(ratios[valid],.95)));peak=max(peak,float(ratios[valid].max()))
  mx=max(mx,float(rig.pose.bones['root'].location.length))
  if f==lo:start=v.copy()
  if f==hi:end=v.copy()
 qa[name]={'duration_s':dur,'authored_end_frame':hi,'min_y_m':low,'max_y_m':high,'max_root_translation_m':mx,'max_edge_stretch_p95':max_p95,'max_edge_stretch_gt5mm':peak,'start_end_max_delta_m':float(np.linalg.norm(end-start,axis=1).max())}
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);m.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=D+'/guardian_wenyao.blend')
# Export exactly one mesh, one material, one 1024 basecolor texture.
rig.animation_data.action=None
for p in rig.pose.bones:p.rotation_quaternion=Quaternion();p.location=(0,0,0);p.scale=(1,1,1)
scene.frame_set(1)
bpy.ops.export_scene.gltf(filepath=D+'/guardian_wenyao_unpatched.glb',export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_optimize_animation_size=False,export_all_influences=False,export_apply=False,export_image_format='JPEG',export_jpeg_quality=92)
json.dump({'source_sha256':'b6712f76b0ad3b44f1c00df51bb5de5f206e0a95f87bb9d26149f4d3c3aab4ad','body_center_m':1.8,'span_m':6,'normalized_source_scale':S,'offset_y_m':ZOFF,'mouth_cut_edges':len(cut),'upper_lip_vertices':len(UP),'lower_lip_vertices':len(LO),'joint_weighted_vertex_count':jointstats,'source_animation_qa':qa},open(D+'/blender_qa.json','w'),indent=2)
print('saved',len(m.data.polygons),len(bones),qa,flush=True)
