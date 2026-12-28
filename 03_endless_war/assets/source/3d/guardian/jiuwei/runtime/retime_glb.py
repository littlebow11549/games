import struct,json,pathlib,io
import numpy as np
from PIL import Image
p=pathlib.Path(__file__).with_name('guardian_jiuwei.glb');b=p.read_bytes();n,t=struct.unpack_from('<II',b,12);j=json.loads(b[20:20+n]);bl,bt=struct.unpack_from('<II',b,20+n);buf=bytearray(b[28+n:28+n+bl])
duration={'idle':2.,'run':.7,'wave':.4,'heavy':.6,'sweep':.8};seen={}
for a in j['animations']:
 for i in set(s['input'] for s in a['samplers']):
  assert seen.get(i,a['name'])==a['name'];seen[i]=a['name']
  acc=j['accessors'][i];bv=j['bufferViews'][acc['bufferView']];off=bv.get('byteOffset',0)+acc.get('byteOffset',0);arr=np.frombuffer(buf,dtype='<f4',count=acc['count'],offset=off);t=arr.copy()
  arr[:]=(t-t[0])*duration[a['name']]/(t[-1]-t[0]);arr[0]=0;arr[-1]=duration[a['name']]
  acc['min']=[0.];acc['max']=[float(arr[-1])]
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4);buf+=b'\0'*((-len(buf))%4)
p.write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(buf))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf)
print('retimed exact',duration,'bytes',p.stat().st_size)
