import os,struct,json,numpy as np,hashlib,io
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))
p=D+'/guardian_jiuwei.glb';raw=open(p,'rb').read();l=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+l]);blob=raw[28+l:]
T={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def accessor(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=np.dtype(T[a['componentType']]);n=N[a['type']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',t.itemsize*n)
 x=np.ndarray((a['count'],n),dtype=t,buffer=blob,offset=offset,strides=(stride,t.itemsize))
 if a.get('normalized'):x=x.astype(float)/np.iinfo(t).max
 return x
pr=j['meshes'][0]['primitives'][0];pos=accessor(pr['attributes']['POSITION']);w=accessor(pr['attributes']['WEIGHTS_0']);joint=accessor(pr['attributes']['JOINTS_0'])
skin=j['skins'][0];names=[j['nodes'][i]['name'] for i in skin['joints']]
tails=[n for n in names if n.startswith('T') and n[1:3].isdigit()]
anim={}
for a in j['animations']:
 inputs={s['input'] for s in a['samplers']};ts=[accessor(i).ravel() for i in inputs];anim[a['name']]={'min_time':float(min(x.min() for x in ts)),'max_time':float(max(x.max() for x in ts)),'sample_count':sorted(set(len(x) for x in ts))}
im=j['images'][0];v=j['bufferViews'][im['bufferView']];picture=Image.open(io.BytesIO(blob[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))
qa={'file':os.path.basename(p),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'mesh_count':len(j['meshes']),'skin_count':len(j['skins']),'primitive_count':len(j['meshes'][0]['primitives']),'triangles':int(len(accessor(pr['indices']))/3),'exported_vertex_count_uv_splits':len(pos),'joints':len(names),'joint_names':names,'tail_joint_count':len(tails),'weighted_vertex_count':int(sum(w.sum(1)>0)),'weight_sum_min_max':[float(w.sum(1).min()),float(w.sum(1).max())],'weight_joint_max':int(joint.max()),'image_count':len(j['images']),'image_dimensions':list(picture.size),'image_format':picture.format,'animation':anim,'world':json.load(open(D+'/exported_metadata.json')),'raw_sections_0.275_before':next(x.strip() for x in open(D+'/sections_before.txt') if x.startswith('0.275 ')),'repaired_sections_0.275':next(x.strip() for x in open(D+'/sections_after.txt') if x.startswith('0.275 ')),'exported_sections_0.275':next(x.strip() for x in open(D+'/sections_final.txt') if x.startswith('0.275 ')),'pose_quality':json.load(open(D+'/pose_qa.json')),'run_measured_speed_mps':1.239,'run_effective_stride_m_per_cycle':.8673,'original_unmodified_sha256':'df677900937f59153554d6db28d0ec1be6c86a778309520c2a144a27a7105d57','paid_points':0,'known_issues':['Source asymmetry of shorter left four tips retained. Tail fan topology verified with rear slice at source y=.275; 9 components.','Minimum model ground -0.893mm, submillimeter rest tolerance. Physical contact of four toe surfaces in stance ~-1 to +7mm, transition briefly up ~22mm.','Local lip and throat deformation has high maximum edge stretch (4.40 isolated edge), 99.9 percentile all motions below 1.66; this result is a candidate and is not a game integration acceptance.','Original 4K normal/roughness omitted to meet one 1024 texture specification.']}
json.dump(qa,open(D+'/qa_manifest.json','w'),ensure_ascii=False,indent=2)
print({k:qa[k] for k in ['bytes','sha256','mesh_count','skin_count','primitive_count','triangles','joints','tail_joint_count','weight_sum_min_max','weighted_vertex_count','image_dimensions','image_format','animation']})
