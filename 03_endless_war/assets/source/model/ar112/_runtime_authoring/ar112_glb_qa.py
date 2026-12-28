import json,struct,glob,os,math,numpy as np,io,hashlib
from PIL import Image
root='/workspace/scratch/1c6b0a45a654'
files=[root+'/zhulong-runtime/AR112_beast05_near.glb',root+'/zhulong-runtime/AR112_beast05_far.glb']+glob.glob(root+'/ar112-human-runtime/AR112_*_game.glb')+[root+'/ar112-human-runtime/AR112_npc_miner01_game_variants.glb']
results={}
for p in files:
 raw=open(p,'rb').read();magic,ver,size=struct.unpack_from('<III',raw);assert magic==0x46546c67 and size==len(raw);l,t=struct.unpack_from('<II',raw,12);g=json.loads(raw[20:20+l]);bl,bt=struct.unpack_from('<II',raw,20+l);buf=raw[28+l:28+l+bl]
 def acc(idx):
  a=g['accessors'][idx];v=g['bufferViews'][a['bufferView']];dt={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',np.dtype(dt).itemsize*n);return np.ndarray((a['count'],n),dtype=np.dtype(dt).newbyteorder('<'),buffer=buf,offset=off,strides=(stride,np.dtype(dt).itemsize)).copy()
 tris=[];minw=1;maxw=0;unweighted=0;maxinf=0;allweights=0
 for m in g['meshes']:
  f=0
  for pr in m['primitives']:
   f+=g['accessors'][pr['indices']]['count']//3;att=pr['attributes']
   if 'WEIGHTS_0'in att:
    w=acc(att['WEIGHTS_0']);allweights+=len(w)
    if w.dtype.kind in 'ui':w=w/np.iinfo(w.dtype).max
    sm=w.sum(axis=1);unweighted+=int((sm<1e-6).sum());minw=min(minw,float(sm.min()));maxw=max(maxw,float(sm.max()));maxinf=max(maxinf,int((w>1e-6).sum(axis=1).max()))
  tris.append({'mesh':m.get('name',''),'triangles':f})
 imgs=[]
 for im in g.get('images',[]):
  b=g['bufferViews'][im['bufferView']];d=buf[b.get('byteOffset',0):b.get('byteOffset',0)+b['byteLength']];a=Image.open(io.BytesIO(d));imgs.append({'name':im.get('name'), 'size':list(a.size),'format':a.format})
 animations={}
 for a in g.get('animations',[]):
  ex=max(float(acc(s['input']).max()) for s in a['samplers']); animations[a['name']]={'duration_s':round(ex,4),'channels':len(a['channels'])}
 nodes=[n.get('name') for n in g['nodes']]
 r={'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'triangles_by_mesh':tris,'triangles_total':sum(f['triangles'] for f in tris),'joints':[len(s['joints'])for s in g['skins']],'textures':imgs,'weight_vertices':allweights,'weight_sum_min':minw,'weight_sum_max':maxw,'max_influences':maxinf,'unweighted':unweighted,'animations':animations,'special_nodes':[n for n in nodes if n and any(q in n.lower()for q in ('shield','lamp','weakpoint','jaw','eyelid','coat'))],'materials':[{'name':m.get('name'),'alphaMode':m.get('alphaMode'),'emissiveFactor':m.get('emissiveFactor')}for m in g['materials']],'variant_names':[v['name']for v in g.get('extensions',{}).get('KHR_materials_variants',{}).get('variants',[])]}
 assert allweights and unweighted==0 and maxinf<=4 and .998<minw<=1.001 and .999<=maxw<1.002
 results[os.path.basename(p)]=r;print(os.path.basename(p),r['triangles_total'],r['joints'],[t['size'] for t in imgs],len(animations),'maxwt',maxinf,'sum',round(minw,5),round(maxw,5),'special',r['special_nodes'])
json.dump(results,open(root+'/ar112-runtime-glb-qa.json','w'),ensure_ascii=False,indent=2)
