"""Deterministic glTF 2.0 skeleton and clip exporter for Y-up, +Z assets."""
import numpy as np,sys,struct,json,importlib
from pathlib import Path
from scipy.spatial.transform import Rotation
from bake import normals
duration=dict(idle=2.4,move=1.,attack=1.,skill=1.6,hit=.5,death=1.4)
def arr(x):return np.asarray(x,dtype=float)
def put(a,x):a.append(x);return len(a)-1
class Rig:
 def __init__(s,k,far):
  s.path=Path('far/data' if far else 'data')
  a=np.load(s.path/(k+'.npz'));s.p=a['p'].astype(float);s.f=a['f']
  s.names=[];s.parent=[];s.piv=[];s.weights={};s.parts=[];s.float=False
 def bone(s,name,parent,pivot):
  assert name not in s.names
  s.parent.append(-1 if parent==None else s.names.index(parent));s.names.append(name);s.piv.append(arr(pivot))
 def weight(s,name,w):
  s.weights[name]=s.weights.get(name,0)+np.maximum(0,w)
 def prop(s,key,joint,center,scale,rot=(0,0,0),keep=None,transform=None):
  a=np.load(s.path/(key+'.npz'));p=a['p'].astype(float);f=a['f']
  p-=(p.min(0)+p.max(0))*.5
  if keep is not None:raise ValueError('cut gaps before unwrap')
  if transform:p=transform(p)
  p=Rotation.from_euler('xyz',rot,degrees=True).apply(p*arr(scale))+arr(center)
  s.parts.append((key,joint,p,f,None))
 def mesh(s,name,joint,p,f,col):s.parts.append((name,joint,arr(p),np.array(f),col))
 def setup(s):
  assert all(n in s.names for n in s.weights)
  w=np.array([np.broadcast_to(s.weights.get(n,0),len(s.p)) for n in s.names]).T
  s.j=np.argsort(-w,axis=1)[:,:4];s.w=np.take_along_axis(w,s.j,axis=1)
  assert s.w.sum(1).min()>1.e-8 and np.isfinite(s.w).all()
  s.w[s.w<1e-7]=0;s.j[s.w==0]=0
  s.w/=s.w.sum(1)[:,None]
  s.piv=arr(s.piv);s.parent=np.array(s.parent)
  s.local=s.piv.copy();s.local[1:]-=s.piv[s.parent[1:]]
 def frame(s,mod,clip,u,adjust=None):
  r,t=mod.pose(clip,u);assert not (set(r)|set(t))-set(s.names),str((set(r)|set(t))-set(s.names))
  rot=Rotation.from_euler('xyz',[r.get(n,(0,0,0)) for n in s.names],degrees=True)
  pos=s.local+arr([t.get(n,(0,0,0)) for n in s.names])
  if adjust is not None:pos+=adjust
  M=rot.as_matrix();P=pos.copy()
  for i,j in enumerate(s.parent):
   if j<0:continue
   P[i]=M[j]@P[i]+P[j];M[i]=M[j]@M[i]
  b=P-np.einsum('ijk,ik->ij',M,s.piv)
  v=np.zeros_like(s.p)
  for j,w in zip(s.j.T,s.w.T):v+=(np.einsum('ijk,ik->ij',M[j],s.p)+b[j])*w[:,None]
  if adjust is None and hasattr(mod,"contacts"):
   return s.frame(mod,clip,u,mod.contacts(s,clip,u,v,M))
  groups=[v]
  for name,j,p,_,_ in s.parts:
   i=s.names.index(j);groups.append(p@M[i].T+b[i])
  allp=np.concatenate(groups)
  if not s.float:
   dy=getattr(mod,'air',lambda c,u:0)(clip,u)-allp[:,1].min()
   pos[0,1]+=dy;allp[:,1]+=dy
  return rot.as_quat(),pos,allp
class Pack:
 def __init__(s,k,far=False):
  s.key=k
  s.bin=bytearray();s.db=d={x:[] for x in ['nodes','bufferViews','accessors','skins','meshes','materials','images','textures','animations']}
  d.update(asset=dict(version='2.0',generator='EW Tripo 4 • offline rig'),scene=0,scenes=[dict(nodes=[0])])
  r=Rig(k,far);mod=importlib.import_module(k);mod.rig(r);r.setup();s.r=r
  N=len(r.names);nodes=d['nodes']
  for n,tx in zip(r.names,r.local):nodes.append(dict(name=n,translation=tx.tolist()))
  for i,j in enumerate(r.parent):
   if j>=0:nodes[j].setdefault('children',[]).append(i)
  ibm=np.repeat(np.eye(4)[None],N,axis=0);ibm[:,3,:3]=-r.piv
  d['skins'].append(dict(joints=list(range(N)),skeleton=0,inverseBindMatrices=s.acc(ibm.reshape(N,16))))
  s.mat={};s.tri=0
  body=s.mesh(k,r.p,r.f,None,True)
  d['scenes'][0]['nodes'].append(put(nodes,dict(name='Beast_'+k,mesh=body,skin=0)))
  for name,parent,p,f,col in r.parts:
   idx=r.names.index(parent)
   nodes[idx].setdefault('children',[]).append(put(nodes,dict(name=name+'_'+str(len(nodes)),mesh=s.mesh(name,p-r.piv[idx],f,col,False))))
  s.stats={}
  for clip,seconds in duration.items():
   frames=np.linspace(0,1,2*int(np.ceil(seconds*15))+1)
   keys=[r.frame(mod,clip,float(u)) for u in frames]
   qs=arr([z[0] for z in keys]);ts=arr([z[1] for z in keys])
   mn=arr([z[2].min(0) for z in keys]);mx=arr([z[2].max(0) for z in keys])
   s.stats[clip]=[a.round(5).tolist() for a in (mn.min(0),mx.max(0))]
   for i in range(1,len(qs)):qs[i,(qs[i]*qs[i-1]).sum(1)<0]*=-1
   samp=[];ch=[];t=s.acc(frames*seconds,True)
   for j in range(N):
    for path,w,default in [('rotation',qs[:,j],arr([0,0,0,1])),('translation',ts[:,j],r.local[j])]:
     if np.max(np.abs(w-default))<1.e-7:continue
     idx=put(samp,dict(input=t,output=s.acc(w),interpolation='LINEAR'))
     ch.append(dict(sampler=idx,target=dict(node=j,path=path)))
   d['animations'].append(dict(name=clip,samplers=samp,channels=ch))
  d['scenes'][0]['extras']=dict(limits=s.stats)
 def blob(s,data):
  a=dict(buffer=0,byteOffset=len(s.bin),byteLength=len(data));s.bin.extend(data);s.bin.extend(bytes(-len(s.bin)%4))
  return put(s.db['bufferViews'],a)
 def acc(s,data,bounds=False,dt='f'):
  a=np.asarray(data,dtype=dt);assert np.isfinite(a).all()
  size=1 if a.ndim==1 else a.shape[-1]
  d=dict(bufferView=s.blob(a.tobytes()),count=len(a),componentType={'f':5126,'H':5123,'B':5121}[dt],type={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[size])
  if bounds:d.update(min=a.reshape(-1,size).min(0).tolist(),max=a.reshape(-1,size).max(0).tolist())
  if dt=="H":s.db["bufferViews"][d["bufferView"]]["target"]=34963
  return put(s.db['accessors'],d)
 def texture(s,name):
  src=put(s.db['images'],dict(bufferView=s.blob((s.r.path/name).read_bytes()),name=name,mimeType='image/jpeg'))
  return dict(index=put(s.db['textures'],dict(source=src)))
 def mesh(s,key,p,f,col,body):
  if col is None:
   a=np.load(s.r.path/(key+'_uv.npz'));I,F,U=map(a.get,['I','F','U'])
   if body and hasattr(s.r,"uvmesh"): I,F,U=s.r.uvmesh
   attrs=dict(TEXCOORD_0=s.acc(U))
  else:
   I=np.arange(len(p));F=f;attrs={}
  if key not in s.mat:
   if col is None:
    pbr=dict(baseColorTexture=s.texture(key+'_color.jpg'),metallicRoughnessTexture=s.texture(key+'_orm.jpg'))
    m=dict(name=key,pbrMetallicRoughness=pbr,normalTexture={**s.texture(key+'_normal.jpg'),'scale':.52})
   else:m=dict(name=key,pbrMetallicRoughness=dict(baseColorFactor=[*np.power(arr(col),2.2).tolist(),1],metallicFactor=.22,roughnessFactor=.45),doubleSided=True)
   s.mat[key]=put(s.db['materials'],m)
  norm=normals(p,f);norm[np.linalg.norm(norm,axis=1)<.5]=(0,1,0)
  attrs.update(POSITION=s.acc(p[I],True),NORMAL=s.acc(norm[I]))
  if body:attrs.update(JOINTS_0=s.acc(s.r.j[I],dt='B'),WEIGHTS_0=s.acc(s.r.w[I]))
  s.tri+=len(F)
  for i in attrs.values():s.db["bufferViews"][s.db["accessors"][i]["bufferView"]]["target"]=34962
  return put(s.db['meshes'],dict(name=key,primitives=[dict(attributes=attrs,indices=s.acc(F.ravel(),dt='H'),material=s.mat[key])]))
 def save(s,file):
  s.db['buffers']=[dict(byteLength=len(s.bin))]
  j=json.dumps(s.db,separators=(',',':'),allow_nan=False).encode();j+=b' '*(-len(j)%4)
  file.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(s.bin),len(j),0x4e4f534a)+j+struct.pack('<II',len(s.bin),0x004e4942)+s.bin)
  print(file,s.tri,'tris',len(s.r.names),'bones',file.stat().st_size,'bytes',s.stats)
if __name__=='__main__':
 for name in sys.argv[1:]:
  far=name.endswith('-far')
  Pack(name.split('-')[0],far).save(Path(name+'.glb'))
