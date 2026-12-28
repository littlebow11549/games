import struct,json,hashlib,numpy as np,math,io
from pathlib import Path
from PIL import Image
D=Path(__file__).resolve().parent
p=D/'guardian_wenyao_unpatched.glb'
with p.open('rb') as f:
 mg,ver,total=struct.unpack('<4sII',f.read(12));assert mg==b'glTF' and ver==2
 ln,jt=struct.unpack('<II',f.read(8));assert jt==0x4e4f534a
 g=json.loads(f.read(ln));ln,bt=struct.unpack('<II',f.read(8));assert bt==0x004e4942
 b=bytearray(f.read(ln))
def view(aidx):
 a=g['accessors'][aidx];bv=g['bufferViews'][a['bufferView']];tp={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];dtype=np.dtype(tp);st=bv.get('byteStride',dtype.itemsize*n);offset=bv.get('byteOffset',0)+a.get('byteOffset',0)
 return np.ndarray((a['count'],n),dtype=dtype,buffer=b,offset=offset,strides=(st,dtype.itemsize))
expected={'idle':2.,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}
assert set(a['name'] for a in g['animations'])==set(expected)
details={}
touched={}
for anim in g['animations']:
 name=anim['name'];duration=expected[name];keys=[];rootpaths=[]
 for sam in anim['samplers']:
  idx=sam['input'];t=view(idx)[:,0]
  if idx not in touched:
   count=len(t);src=float(t[-1]-t[0])
   assert abs(src-math.ceil(duration*24-1e-6)/24)<.01,(name,idx,src,count)
   assert count==math.ceil(duration*24-1e-6)+1,(name,count)
   assert np.max(np.abs(t-np.arange(count)/24-t[0]))<.0002,(name,t)
   # keep exact 24 fps sample times then right-align the partial last interval to the brief's duration.
   t[:]=np.arange(count,dtype=np.float32)/24;t[-1]=duration
   a=g['accessors'][idx];a['min']=[0.];a['max']=[duration]
   touched[idx]=duration
  else:assert touched[idx]==duration
  keys.append(len(t))
 for ch in anim['channels']:
  node=g['nodes'][ch['target']['node']]
  if node.get('name')=='root' and ch['target']['path']=='translation':
   v=view(anim['samplers'][ch['sampler']]['output']);rootpaths.append(float(np.max(np.linalg.norm(v-v[0],axis=1))))
 details[name]={'duration_s':duration,'sample_counts':sorted(set(keys)),'sample_rate_hz':24,'root_translation_change_m':max(rootpaths) if rootpaths else 0,'channels':len(anim['channels'])}
assert len(g['meshes'])==1 and len(g['meshes'][0]['primitives'])==1 and len(g['skins'])==1
assert len(g['materials'])==1 and len(g['images'])==1
prim=g['meshes'][0]['primitives'][0];a=prim['attributes'];tris=g['accessors'][prim['indices']]['count']//3;assert 6000<=tris<=12000
p3=view(a['POSITION']);w=view(a['WEIGHTS_0']);jj=view(a['JOINTS_0'])
assert np.all(w>=0) and np.max(abs(w.sum(1)-1))<1e-5 and np.all((w>0).sum(1)<=4)
assert np.max(jj[w>0])<len(g['skins'][0]['joints'])
assert np.count_nonzero(w.sum(1)==0)==0
im=g['images'][0];v=g['bufferViews'][im['bufferView']];tex=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
size=Image.open(io.BytesIO(tex)).size;assert size==(1024,1024);(D/'Wenyao_color_1024.jpg').write_bytes(tex)
# geometry edge incidence using true coordinates after merging split glTF UV seams.
q=np.rint(p3*1e6).astype(np.int64);_,iv=np.unique(q,axis=0,return_inverse=True)
faces=iv[view(prim['indices'])[:,0]].reshape(-1,3);edges=np.sort(np.vstack([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]]),axis=1)
_,counts=np.unique(edges,axis=0,return_counts=True)
edge_stats={int(k):int(v) for k,v in zip(*np.unique(counts,return_counts=True))}
# verify scale and orientation; source head was +Z (Blender -Y), geometric bounds after export glTF.
bounds=[p3.min(0).tolist(),p3.max(0).tolist()]
assert abs(bounds[1][0]-bounds[0][0]-6)<.035
assert bounds[0][1]>.4
# actual muzzle tip measured on exported rest mesh (+Z max), not the origin or bbox-based guessed point
frontsel=p3[:,2]>(bounds[1][2]-.018)
mouth_tip=np.mean(p3[frontsel],axis=0).tolist()
js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(4-len(js)%4 if len(js)%4 else 0)
assert len(b)%4==0
out=D/'guardian_wenyao.glb';total=12+8+len(js)+8+len(b)
out.write_bytes(struct.pack('<4sII',b'glTF',2,total)+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(b),0x004e4942)+b)
assert total<=2*1024*1024,total
manifest=json.loads((D/'blender_qa.json').read_text());manifest.update({'file':out.name,'bytes':total,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'triangles':tris,'mesh_count':1,'materials':1,'texture_size':[1024,1024],'texture_count':1,'texture_mime':im['mimeType'],'bone_count':len(g['skins'][0]['joints']),'bone_names':[g['nodes'][i].get('name') for i in g['skins'][0]['joints']],'bbox_gltf_m':bounds,'ground_origin_m':[0,0,0],'nominal_body_center_y_m':1.8,'rest_mouth_tip_gltf_m':mouth_tip,'flying_clearance_y_m':bounds[0][1],'geometric_edge_incidence':edge_stats,'skin_max_weight_sum_error':float(np.max(abs(w.sum(1)-1))),'unweighted_vertices':0,'max_influences':int((w>0).sum(1).max()),'clips':details,'movement_guidance':'Swim-in-place, no foot lock. Keep root horizontally fixed. Suggested forward game speed 5.0 m/s (0.7s × 5 = 3.5m per cycle); tune to actual game without changing clip duration.','notes':['Unchanged approved shape (retopology only); source original color map preserved. One basecolor; no normal/metallic map because brief allows one atlas. Fin underside and mouth cavity have physical geometry. GLB sampling retains every 1/24 second except final fractional endpoint where required.']})
(D/'guardian_wenyao.glb.qa.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps({k:manifest[k] for k in ('bytes','triangles','bone_count','bbox_gltf_m','geometric_edge_incidence','clips')},indent=2))
