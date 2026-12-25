import bpy,json,math,numpy as np,sys
from pathlib import Path
D=Path(__file__).parent/(sys.argv[-1] if sys.argv[-1] in ('near','far') else 'near')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(D/'Pug_Captain_Full.glb'))
rig=next(o for o in bpy.data.objects if o.type=='ARMATURE');body=max((o for o in bpy.data.objects if o.type=='MESH' and o.data.shape_keys),key=lambda o:len(o.data.vertices));helmet=bpy.data.objects['Helmet_Detachable']
s=bpy.context.scene
rest=np.array([v.co[:] for v in body.data.vertices])
# GLTF reimport gives coordinates in Blender conventions.
print('REST',rest.min(0),rest.max(0),'helm matrix',helmet.matrix_world,flush=True)
profile=np.array([(.553,.224,.201),(.58,.278,.242),(.62,.318,.283),(.68,.367,.324),(.74,.384,.344),(.82,.391,.349),(.90,.374,.333),(.98,.331,.297),(1.05,.267,.244),(1.105,.181,.168),(1.137,.095,.088),(1.148,.002,.002)])
# vertex source arm regions, and foot soles for planted motion
armmask=(np.abs(rest[:,0])>.245)&(rest[:,2]>.34)&(rest[:,2]<.54)
footmask=(rest[:,2]<.014)
headmask=(rest[:,2]>.61)
# mesh edges uniquely compare stretching to rest. Most edges stay rigid; deformation near joints is meaningful.
edges=np.array([e.vertices[:] for e in body.data.edges],int);elen=np.linalg.norm(rest[edges[:,0]]-rest[edges[:,1]],axis=1);mask=elen>.003
def choose(n):
 for o in [rig]+[x.shape_keys for x in bpy.data.meshes if x.shape_keys and x.shape_keys.animation_data]:
  ad=o.animation_data;ad.action=None
  for t in ad.nla_tracks:t.mute=t.name!=n
def pts():
 e=body.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh()
 arr=np.array([(e.matrix_world@v.co)[:] for v in m.vertices]);e.to_mesh_clear();return arr
def metrics(n,frames):
 choose(n);vals=[]
 for f in frames:
  s.frame_set(f);bpy.context.view_layer.update();arr=pts();mi=arr.min(0);ma=arr.max(0)
  im=np.array(helmet.matrix_world.inverted());h=arr@im[:3,:3].T+im[:3,3]
  def ratio(a):
   rX=np.interp(a[:,2],profile[:,0],profile[:,1]);rY=np.interp(a[:,2],profile[:,0],profile[:,2]);return np.sqrt((a[:,0]/rX)**2+(a[:,1]/rY)**2)
  arms=h[armmask];ra=ratio(arms);ar=(arms[:,2]>.575)&(arms[:,2]<1.147)&(ra<.985)
  heads=h[headmask];rh=ratio(heads);headcross=(heads[:,2]>.60)&(rh>1.01)
  lengths=np.linalg.norm(arr[edges[:,0]]-arr[edges[:,1]],axis=1);rat=lengths[mask]/elen[mask];delta=lengths[mask]-elen[mask]
  maxidx=np.where(mask)[0][np.argmax(delta)];loc=rest[edges[maxidx]].mean(0);vals.append({'worst_edge_rest':loc.tolist(),'f':f,'floor':float(mi[2]),'feet_mean_z':float(arr[footmask,2].mean()),'foot_x_range':[float(arr[footmask,0].min()),float(arr[footmask,0].max())],'arm_inside_helmet':int(ar.sum()),'head_outside_helmet':int(headcross.sum()),'max_edge_ratio':float(rat.max()),'stretch_over_10mm':int((delta>.01).sum()),'max_stretch_mm':float(delta.max()*1000),'bounds':[mi.tolist(),ma.tolist()]})
 return vals
report={}
for n in [t.name for t in rig.animation_data.nla_tracks]:
 choose(n); tr=next(t for t in rig.animation_data.nla_tracks if t.name==n);f0=int(tr.strips[0].frame_start);f1=int(tr.strips[0].frame_end)
 print(n,f0,f1,flush=True)
 report[n]=metrics(n,range(f0,f1+1))
 print('SUMMARY',n,{key:max(x[key] for x in report[n]) for key in ['arm_inside_helmet','head_outside_helmet','stretch_over_10mm','max_stretch_mm']},'min floor',min(x['floor'] for x in report[n]),'max floor',max(x['floor'] for x in report[n]),flush=True)
json.dump(report,open(D/'rig_qa.json','w'),indent=2)
