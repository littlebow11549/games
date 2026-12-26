import numpy as np,json,struct,ctypes as C,sys,time,os
from pathlib import Path
src=Path(os.environ.get('EW_SRC',Path(__file__).resolve().parent/'sources')).resolve()
ids=dict(zip(['mini','kui','pao','di','banner','pendant','vial','clock','bells','shard'],['body/01-miniboss01','body/02-kui','body/03-paoxiao','body/04-dijiang','props/01-banner','props/02-pendant','props/03-vial','props/04-clock','props/04-bells','props/04-shard']))
targets=dict(zip(ids,[17600,18000,18900,15800,620,490,560,1540,1650,104]))
def read(k):
 d=src/ids[k];m=json.loads((d/'manifest.json').read_text());file=d/m['original']
 with open(file,'rb') as f:
  f.seek(12);n=struct.unpack('<I',f.read(4))[0];f.read(4);gl=json.loads(f.read(n))
 off=n+28
 def buf(i,stride):
  a=gl['accessors'][i];v=gl['bufferViews'][a['bufferView']];return np.memmap(file,dtype='f4' if i!=4 else 'u4',mode='r',offset=off+v['byteOffset']+a.get('byteOffset',0),shape=(a['count'] if i!=4 else a['count']//3,stride))
 return buf(0,3),buf(1,3),buf(3,2),buf(4,3)
def simplify(k):
 start=time.time();p,n,uv,f=read(k)
 lib=C.CDLL('./simp.so');ptr=lambda a:C.c_void_p(a.ctypes.data)
 U=C.c_size_t;P=C.c_void_p
 lib.meshopt_generateVertexRemap.argtypes=[P,P,U,P,U,U]
 lib.meshopt_simplifyWithUpdate.argtypes=[P,U,P,U,U,P,U,P,U,P,U,C.c_float,C.c_uint,P]
 remap=np.empty(len(p),np.uint32)
 count=lib.meshopt_generateVertexRemap(ptr(remap),None,len(p),ptr(p),len(p),12)
 v=np.empty((count,3),np.float32);v[remap]=p;idx=remap[f]
 x,y,z=v.T
 lock=np.zeros(count,'u1')
 if k=='kui': lock[(y>.80)&(z>.33)]=4
 if k=='pao':lock[(y>.785)&(z>.347)]=4
 if k=='mini':lock[(z>.35)&(abs(x)<.065)]=4
 err=C.c_float()
 out=lib.meshopt_simplifyWithUpdate(ptr(idx),idx.size,ptr(v),len(v),12,None,0,None,0,ptr(lock),targets[k]*3,C.c_float(1.),64|8,C.byref(err))
 j,r=np.unique(idx[:out//3],return_inverse=True)
 low=v[j];faces=r.reshape(-1,3).astype('u4')
 low[:,1]-=low[:,1].min()
 print(k,len(low),len(faces),low.min(0),low.max(0),sum(lock[j]>0),err.value,time.time()-start,flush=True)
 np.savez('data/'+k+'.npz',p=low,f=faces)
if __name__=='__main__':
 for k in sys.argv[1:]: simplify(k)
