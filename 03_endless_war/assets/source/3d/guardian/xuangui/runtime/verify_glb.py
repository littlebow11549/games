import json, struct, math, pathlib, hashlib, io
import numpy as np
from PIL import Image
D=pathlib.Path(__file__).resolve().parent
P=D/'guardian_xuangui.glb'
raw=P.read_bytes()
magic,version,bsize=struct.unpack('<4sII',raw[:12]);assert magic==b'glTF' and version==2 and bsize==len(raw)
ln,ctype=struct.unpack('<II',raw[12:20]);assert ctype==0x4e4f534a
j=json.loads(raw[20:20+ln]);z=20+ln;bl,bt=struct.unpack('<II',raw[z:z+8]);assert bt==0x004e4942
b=bytearray(raw[z+8:z+8+bl])
def dtype(t):return {5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8,5120:np.int8,5122:np.int16}[t]
def arr(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];pos=v.get('byteOffset',0)+a.get('byteOffset',0)
 n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
 dt=np.dtype(dtype(a['componentType']))
 if v.get('byteStride',n*dt.itemsize)==n*dt.itemsize:
  return np.ndarray((a['count'],n),dtype=dt,buffer=b,offset=pos)
 return np.ndarray((a['count'],n),dtype=dt,buffer=b,offset=pos,strides=(v['byteStride'],dt.itemsize))
# Dense sampled 24fps authoring; exact request durations are not all an integer frame count.
# Scale only the time channel, keeping the clip endpoint pose and smooth sequence unchanged.
durations={'idle':2.,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}
used={}; timings={}
for anim in j['animations']:
 name=anim['name'];expected=durations[name];m=n=0;counts=set()
 for samp in anim['samplers']:
  i=samp['input'];ts=arr(i)
  if i in used:
   assert used[i]==expected
  else:
   a=float(ts.flat[0]);z=float(ts.flat[-1]);assert z>a
   ts[:]=(ts-a)*expected/(z-a);used[i]=expected
   j['accessors'][i]['min']=[float(ts.flat[0])];j['accessors'][i]['max']=[float(ts.flat[-1])]
  m=max(m,float(ts.flat[-1]));counts.add(len(ts))
 timings[name]={'seconds':m,'key_counts':sorted(counts),'duration_requested':expected,'endpoint_exact':abs(m-expected)<1e-6}
# Rewrite original GLB preserving all other buffer bytes and UV/geometry. JSON and BIN padded to 4 bytes.
js=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
b+=b'\0'*(-len(b)%4)
out=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(b),0x004e4942)+b
P.write_bytes(out)
# geometry validation
assert len(j['meshes'])==1 and len(j['meshes'][0]['primitives'])==1
prim=j['meshes'][0]['primitives'][0];faces=arr(prim['indices']).reshape(-1,3)
pos=arr(prim['attributes']['POSITION']).copy()
weights=arr(prim['attributes']['WEIGHTS_0']).copy()
joint0=arr(prim['attributes']['JOINTS_0']).copy()
if j['accessors'][prim['attributes']['WEIGHTS_0']].get('normalized'):
 weights=weights/np.iinfo(weights.dtype).max
q=np.round(pos.astype(np.float64)*1e5).astype(np.int64)
u,inv=np.unique(q,axis=0,return_inverse=True);g=inv[faces]
edge=np.vstack([g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]);edge.sort(axis=1)
es,c=np.unique(edge,axis=0,return_counts=True)
img_info=[]
for im in j.get('images',[]):
 v=j['bufferViews'][im['bufferView']];off=v.get('byteOffset',0);data=b[off:off+v['byteLength']]
 im2=Image.open(io.BytesIO(data));img_info.append({'mime':im['mimeType'],'size':list(im2.size),'bytes':len(data)})
joint_names=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']]
rootnode=[i for i,n in enumerate(j['nodes']) if n.get('name')=='root'][0]
root_translations=[]
for a in j['animations']:
 for ch in a['channels']:
  if ch['target']['node']==rootnode and ch['target']['path']=='translation':
   vv=arr(a['samplers'][ch['sampler']]['output']);root_translations.append((a['name'],float(np.max(np.abs(vv-vv[0])))))
report={
 'original_sha256':'209ee757c3b20a0a6da7f8c478ebad754fd7c023748568c297757ef930c50bb6',
 'candidate_sha256':hashlib.sha256(out).hexdigest(),'bytes':len(out),'triangles':len(faces),
 'meshes':len(j['meshes']),'primitives':len(j['meshes'][0]['primitives']),'materials':len(j['materials']),'textures':img_info,
 'skins':len(j['skins']),'joints':len(joint_names),'joint_names':joint_names,
 'weight_sum_range':[float(weights.sum(axis=1).min()),float(weights.sum(axis=1).max())],
 'unweighted_count':int(sum(weights.sum(axis=1)<.999)),
 'max_influences':int((weights>1e-6).sum(axis=1).max()),
 'bounds_y_up':{'min':pos.min(0).tolist(),'max':pos.max(0).tolist(),'dimensions':(pos.max(0)-pos.min(0)).tolist()},
 'geometric_weld_count':len(u),'geometry_boundary_edges':int(sum(c==1)),'geometry_nonmanifold_edges':int(sum(c>2)),
 'animations':timings,'root_track_max_displacement':root_translations,
 'scale_policy':'Uniform 6.99x, preserves approved morphology and <=7m length. Original ratio implies shell-body height ~2.25m, shorter than 2.8m target; no nonuniform stretch.',
 'clip_policy':'Author in 24fps grid with exact first and last pose, rescale time accessor to precise requested duration (max ~0.017s correction); GLB sampled ~24fps.',
 'run_stride_design_world_m':.043*6.99/.63,
 'run_speed_design_mps':.043*6.99/.63/.7,
 'stance_ratio':.63
}
assert 6000<=len(faces)<=12000, len(faces)
assert len(out)<=2*1024*1024,len(out)
assert img_info[0]['size']==[1024,1024] and len(img_info)==1
assert set(timings)==set(durations) and all(q['endpoint_exact'] for q in timings.values())
assert report['unweighted_count']==0
(D/'guardian_xuangui.glb.qa.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
print(json.dumps(report,ensure_ascii=False,indent=2))
