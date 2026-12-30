from simplify import read,src,ids
import numpy as np, ctypes as C,sys,time
from PIL import Image
from scipy.ndimage import distance_transform_edt
def normals(p,f):
 n=np.zeros_like(p);a,b,c=p[f].transpose(1,0,2)
 fn=np.cross(b-a,c-a);fn/=np.maximum(np.linalg.norm(fn,axis=1)[:,None],1e-10)
 for i in range(3):np.add.at(n,f[:,i],fn)
 return n/np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-10)
def bake(k,far_color=None):
 t=time.time()
 root='data/'+k
 a=np.load(root+'.npz');p=a['p'];f=a['f']
 atlas=np.load(root+'_uv.npz');I,F,U=map(atlas.get,['I','F','U'])
 size=2048 if k in ['kui','mini','pao','di'] else 256 if k=='shard' else 512
 if __import__("os").getcwd().endswith("/far"):size=max(128,size//2)
 if far_color:size=1536
 hp,hn,hu,hf=read(k)
 pix=np.zeros((size,size,8),np.float32)
 v,n=p[I],normals(p,f)[I];ptr=lambda x:C.c_void_p(x.ctypes.data)
 assert all(x.flags.c_contiguous and x.dtype.itemsize==4 for x in [v,n,F,U,hp,hn,hu,hf])
 C.CDLL('./project.so').transfer(len(hp),ptr(hp),ptr(hn),ptr(hu),len(hf),ptr(hf),len(F),ptr(v),ptr(n),ptr(U),ptr(F),size,ptr(pix))
 good=pix[:,:,4]>0
 assert good.any()
 hits=pix[good];x,y,z=hits[:,5:].T
 u,v=np.clip((hits[:,:2]*4096).astype('i4'),0,4095).T
 rgb,orm=[np.asarray(Image.open(src/ids[k]/'textures'/('embedded_texture_%d.jpg'%i)))[v,u,:3].astype('f4')/255 for i in [1,2]]
 # Standardize delit Tripo base maps under warm key and cool bounce.
 l=rgb@np.array([.28,.59,.13],dtype='f4')
 sat={'kui':1.29,'pao':1.32,'mini':1.18,'di':1.13}.get(k,1.1)
 rgb=(l[:,None]+(rgb-l[:,None])*sat)
 rgb=((rgb-.41)*1.10+.41)
 R,G,B=rgb.T
 if k=='mini':
  crystal=(R>G*1.54)&(R>.4)&(y>.26)
  rgb[crystal]*=(1.25,.81,.58);orm[crystal,1]=.19;orm[crystal,2]=.18
  mouth=(abs(y-.294+.15*abs(x))<.0028)&(abs(x)<.047)&(z>.376)
  rgb[mouth]*=(.36,.22,.25)
 if k=='kui':
  hair=(B>R)&(l>.44)
  rgb[hair]*=(.98,.92,1.08)
  rgb[(abs(y-.857+.282*abs(x))<.0020)&(abs(x)<.033)&(z>.36)]*=(.30,.17,.3)
 if k=='pao':
  pink=(R>G*1.45)&(B>G*1.22)
  rgb[pink]*=(1.22,.85,1.2);orm[pink,1]=.24
  rgb[(l<.42)&(~pink)]*=.90
 if k=='di':
  rgb*=(1.09,1.04,1.09)
 orm[:,1]=np.clip(orm[:,1],.19,.89);orm[:,2]=np.minimum(orm[:,2],.6)
 normal=hits[:,2:5];normal=normal/np.maximum(np.linalg.norm(normal,axis=1)[:,None],.0001)
 # Extend nearest valid texel into island padding so mips do not leak black.
 iy,ix=distance_transform_edt(~good,return_distances=False,return_indices=True)
 for name,colors in [('color',rgb),('orm',orm),('normal',normal*.5+.5)]:
  image=np.empty((size,size,3),np.uint8);image[good]=np.clip(colors*255+.5,0,255).astype('u1')
  if far_color:
   # Reproject the original 4K model directly into the released far UVs.
   Image.fromarray(image[iy,ix]).save(far_color,'WEBP',quality=87,method=6)
   break
  Image.fromarray(image[iy,ix]).save(root+'_'+name+'.jpg',quality=93 if name=='color' else 87,subsampling=0)
 print(k,size,round(good.mean(),3),round(time.time()-t,2),flush=True)
if __name__=='__main__':
 for k in sys.argv[1:]:bake(k)
