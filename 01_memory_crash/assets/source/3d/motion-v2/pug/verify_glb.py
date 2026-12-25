import json,struct,numpy as np,hashlib
from pathlib import Path
from scipy.spatial.transform import Rotation as Rot
D=Path(__file__).parent;p=D/'Pug_Captain_Motion_v2.glb';b=p.read_bytes();n,t=struct.unpack_from('<II',b,12);g=json.loads(b[20:20+n]);data=b[28+n:]
def get(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]
 return np.ndarray((a['count'],n),dtype=dt,buffer=data,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',n*np.dtype(dt).itemsize),np.dtype(dt).itemsize)).copy()
nodes=g['nodes'];ids={n['name']:i for i,n in enumerate(nodes)};parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
def mat(n,vals):
 if 'matrix' in n and not vals:return np.array(n['matrix']).reshape(4,4).T
 t=vals.get('translation',n.get('translation',[0,0,0]));r=vals.get('rotation',n.get('rotation',[0,0,0,1]));s=vals.get('scale',n.get('scale',[1,1,1]));m=np.eye(4);m[:3,:3]=Rot.from_quat(r).as_matrix()@np.diag(s);m[:3,3]=t;return m
def angle(m,n):return float(np.degrees((Rot.from_matrix(m[:3,:3]).inv()*Rot.from_matrix(n[:3,:3])).magnitude()))
report={}
for a in g['animations']:
 ts={};keytimes=[]
 for ch in a['channels']:
  s=a['samplers'][ch['sampler']];i=ch['target']['node'];path=ch['target']['path'];tt=get(s['input']).ravel();v=get(s['output'])
  if path=='weights':v=v.reshape(len(tt),-1)
  ts[i,path]=(tt,v);keytimes.append(tt[-1])
 dur=max(keytimes);out=[]
 for frame in range(round(dur*30)+1):
  tm=frame/30;vals={}
  for (i,path),(tt,v) in ts.items():
   idx=np.argmin(abs(tt-tm));vals.setdefault(i,{})[path]=v[idx]
  wm={}
  def wmget(i):
   if i not in wm:wm[i]=(wmget(parents[i]) if i in parents else np.eye(4))@mat(nodes[i],vals.get(i,{}))
   return wm[i]
  out.append({k:wmget(ids[k]) for k in ['hips','spine','chest','head','ear.L','ear.R','foot.L','foot.R','Sword_Socket.R']})
 base=out[0]
 dic={'duration':float(dur),'frames_including_endpoint':len(out),'max_world_angle_degrees':{k:round(max(angle(base[k],z[k]) for z in out),2) for k in base},'max_world_height_change_m':{k:round(max(z[k][1,3]-base[k][1,3] for z in out),4) for k in base},'min_world_height_change_m':{k:round(min(z[k][1,3]-base[k][1,3] for z in out),4) for k in base},'loop_endpoint_matrix_error':round(max(np.abs(z-base[k]).max() for k,z in out[-1].items()),7)}
 dic['ear_local_max_degrees']={k:round(max(angle(np.linalg.inv(base['head'])@base[k],np.linalg.inv(z['head'])@z[k]) for z in out),2) for k in ['ear.L','ear.R']}
 dic['foot_ground_xz_drift_m']={k:round(max(np.linalg.norm((z[k][:3,3]-base[k][:3,3])[[0,2]]) for z in out if abs(z[k][1,3]-base[k][1,3])<.002),5) for k in ['foot.L','foot.R']}
 if a['name']=='slash':dic['contact_frame']=6;dic['contact_time_s']=.2;dic['chest_rotation_at_contact_deg']=round(angle(base['chest'],out[6]['chest']),2);dic['sword_socket_at_contact']=out[6]['Sword_Socket.R'][:3,3].tolist()
 report[a['name']]=dic
report['assets']={'glb_sha256':hashlib.sha256(b).hexdigest(),'size_bytes':len(b),'skin_bones':len(g['skins'][0]['joints']),'triangulated_faces':sum(g['accessors'][pr['indices']]['count']//3 for me in g['meshes'] for pr in me['primitives']), 'transmission_extension_present':'KHR_materials_transmission' in g.get('extensionsUsed',[])}
print(json.dumps(report,indent=2));(D/'actual_glb_metrics.json').write_text(json.dumps(report,indent=2))
