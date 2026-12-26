import subprocess as sp,json,hashlib,pathlib,struct,os
from PIL import Image
from simplify import src as R,ids
P='03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1'
rev='74206d994dd88eae0816c27a3100257401852ebe'
if not __debug__: raise RuntimeError("Run without -O to verify all hashes")
def get(p):return sp.check_output(['git','show',rev+':'+P+'/'+p])
data=[]
for folder in ids.values():
 m=folder+'/manifest.json'
 path=m.rsplit('/',1)[0]+'/';d=R/path;d.mkdir(exist_ok=True,parents=True)
 a=json.loads(get(m));(d/'manifest.json').write_bytes(get(m))
 dest=d/a['original'];assert not dest.exists(),dest;h=hashlib.sha256()
 with dest.open('wb') as f:
  for i,t in enumerate(a['parts'],1):
   assert t['file'].endswith('part%03d'%i)
   b=get(path+t['file']);assert len(b)==t['bytes'] and hashlib.sha256(b).hexdigest()==t['sha256']
   h.update(b);f.write(b)
 assert h.hexdigest()==a['sha256'] and dest.stat().st_size==a['bytes']
 with dest.open('rb') as f:
  tag,ver,n,l,c=struct.unpack('<4sIII4s',f.read(20));assert tag==b'glTF' and ver==2 and n==a['bytes']
  gl=json.loads(f.read(l));off=f.tell()+8
  (d/'header.json').write_text(json.dumps(gl,indent=2))
  for i,t in enumerate(a['textures']):
   b=get(path+t['file']);assert hashlib.sha256(b).hexdigest()==t['sha256']
   z=gl['bufferViews'][gl['images'][i]['bufferView']];f.seek(off+z.get('byteOffset',0));assert f.read(z['byteLength'])==b
   p=d/t['file'];p.parent.mkdir(exist_ok=True);p.write_bytes(b)
   with Image.open(p) as im:assert im.size==(4096,4096)
 row=dict(path=path,sha256=h.hexdigest(),triangles=a['triangles'],bytes=n,parts=len(a['parts']),textures=len(a['textures']),nodes=len(gl['nodes']),skins=[len(s['joints']) for s in gl.get('skins',[])],animations=[s.get('name') for s in gl.get('animations',[])])
 data.append(row);print(row,flush=True)
(R/'verified-new.json').write_text(json.dumps(data,indent=2))
