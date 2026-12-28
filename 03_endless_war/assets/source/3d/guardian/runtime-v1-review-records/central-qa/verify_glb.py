import sys, struct,json,io,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
EXPECTED={'idle':2.,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}
def verify(path):
 data=path.read_bytes();magic,ver,length=struct.unpack_from('<4sII',data)
 assert (magic,ver,length)==(b'glTF',2,len(data)),path
 jl,jt=struct.unpack_from('<II',data,12);assert jt==0x4e4f534a
 j=json.loads(data[20:20+jl]);bl,bt=struct.unpack_from('<II',data,20+jl);assert bt==0x004e4942
 payload=memoryview(data)[28+jl:28+jl+bl]
 def array(i,normalize=True):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype(T[a['componentType']]);n=N[a['type']]
  offset=v.get('byteOffset',0)+a.get('byteOffset',0)
  ar=np.ndarray((a['count'],n),dt,buffer=payload,offset=offset,strides=(v.get('byteStride',n*dt.itemsize),dt.itemsize)).copy()
  if normalize and a.get('normalized',False) and dt.kind in 'ui':
   ar=ar.astype(float)/np.iinfo(dt).max
  return ar
 meshes=j.get('meshes',[]);skins=j.get('skins',[]);nodes=j.get('nodes',[])
 trs=0;vert=0;weight_errors=0;influences=0;missing_attributes=0;max_weight_error=0;invalid_joints=0;bounds=[];nonfinite=0;edges_all=[]
 for mesh in meshes:
  for p in mesh['primitives']:
   if p.get('mode',4)!=4:raise ValueError('not tris')
   a=p['attributes'];pos=array(a['POSITION']);idx=array(p['indices'],False).reshape(-1,3) if 'indices' in p else np.arange(len(pos)).reshape(-1,3)
   trs+=len(idx);vert+=len(pos);bounds.append((pos.min(0).tolist(),pos.max(0).tolist()));nonfinite+=int((~np.isfinite(pos)).sum())
   if 'JOINTS_0' not in a or 'WEIGHTS_0' not in a:missing_attributes+=1
   else:
    w=array(a['WEIGHTS_0']);jo=array(a['JOINTS_0'],False)
    err=abs(w.sum(1)-1);max_weight_error=max(max_weight_error,float(err.max()));weight_errors+=int((err>.003).sum());influences=max(influences,int((w>1e-6).sum(1).max()))
    invalid_joints+=int(((jo>=len(skins[0]['joints']))&(w>0)).sum())
   _,unique=np.unique(np.rint(pos*1e6).astype(np.int64),axis=0,return_inverse=True)
   ix=unique[idx];ed=np.sort(np.vstack([ix[:,[0,1]],ix[:,[1,2]],ix[:,[2,0]]]),axis=1);_,count=np.unique(ed,axis=0,return_counts=True)
   edges_all.append({'geometric_boundary_edges':int((count==1).sum()),'geometric_nonmanifold_edges':int((count>2).sum()),'degenerate_triangles':int(np.sum(np.diff(np.sort(ix,axis=1),axis=1)==0))})
 imgs=[]
 for im in j.get('images',[]):
  v=j['bufferViews'][im['bufferView']];blob=bytes(payload[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]);withimg=Image.open(io.BytesIO(blob))
  imgs.append({'mime':im.get('mimeType'),'size':list(withimg.size),'bytes':len(blob),'sha256':hashlib.sha256(blob).hexdigest()})
 clips={}
 for anim in j.get('animations',[]):
  ts=[array(s['input']).flatten() for s in anim['samplers']]
  durations=[float(t.max()-t.min()) for t in ts]
  clips[anim.get('name','unnamed')]={'duration':max(durations),'input_min':min(float(x.min()) for x in ts),'max_samples':max(len(x) for x in ts),'channels':len(anim['channels']),'min_intervals':min(float(np.min(np.diff(t))) if len(t)>1 else 999 for t in ts)}
 skinnednodes=[n.get('name') for n in nodes if 'skin' in n and 'mesh' in n]
 bone_names=[nodes[k].get('name','') for k in skins[0]['joints']] if skins else []
 checks={'triangle_budget':6000<=trs<=12000,'one_mesh':len(meshes)==1,'single_skin':len(skins)==1 and len(skinnednodes)==1,'one_image_1024':len(imgs)==1 and imgs[0]['size']==[1024,1024],'bytes_2MB':len(data)<=2_000_000,'normalized_weights':weight_errors==0 and missing_attributes==0 and influences<=4 and invalid_joints==0,'finite_positions':nonfinite==0,'five_named_clips':set(clips)==set(EXPECTED),'timings':set(clips)==set(EXPECTED) and all(abs(clips[n]['duration']-expected)<=1/24+.001 for n,expected in EXPECTED.items())}
 return {'file':str(path),'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'triangles':trs,'vertices':vert,'bounds_local':bounds,'meshes':len(meshes),'skins':len(skins),'materials':len(j.get('materials',[])),'images':imgs,'bones':bone_names,'bone_count':len(bone_names),'skinned_nodes':skinnednodes,'weight_errors':weight_errors,'maximum_weight_error':max_weight_error,'max_influences':influences,'invalid_joints':invalid_joints,'nonfinite_positions':nonfinite,'geometry_edges':edges_all,'clips':clips,'checks':checks,'passes_all_structural':all(checks.values())}
results=[verify(Path(s)) for s in sys.argv[1:]]
print(json.dumps(results,ensure_ascii=False,indent=2))
if not all(x['passes_all_structural'] for x in results):sys.exit(2)
