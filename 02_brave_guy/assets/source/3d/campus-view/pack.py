import numpy as np,shutil,os,sys
from PIL import Image,ImageFilter
O,R=sys.argv[1],sys.argv[2]
A=Image.new('RGBA',(1536,1024))
for i,k in enumerate(['blossom','leaf','white','pink','grass','wist']):
    im=np.array(Image.open(O+f'leaf_{k}.png').convert('RGBA')).astype(float);a=im[...,3:]/255
    rgb=im[...,:3]*a;w=a.copy();fill=np.zeros_like(rgb);have=np.zeros_like(a)
    for r in(1,2,4,8,16,40):
        n=int(3*r)+1;g=np.exp(-.5*(np.arange(-n,n+1)/r)**2);g/=g.sum()
        def b(x,g=g,n=n):
            for ax in(0,1):
                q=np.pad(x,[(n,n) if i==ax else (0,0) for i in range(3)],'edge');L=q.shape[ax]
                F=np.fft.irfft(np.fft.rfft(q,L*2,axis=ax)*np.fft.rfft(g,L*2).reshape([-1 if i==ax else 1 for i in range(3)]),L*2,axis=ax)
                x=np.take(F,np.arange(2*n,2*n+x.shape[ax]),axis=ax)
            return x
        bw=b(w);c=b(rgb)/np.maximum(bw,1e-5);m=(have<.5)&(bw>.004);fill=np.where(m,c,fill);have=np.where(m,1,have)
    solid=im[...,:3]*(a>.6)+fill*(a<=.6);mean=(rgb.sum((0,1))/w.sum());solid=np.where((have>.5)|(a>.6),solid,mean)
    A.paste(Image.fromarray(np.concatenate([np.clip(solid,0,255),im[...,3:]],-1).astype('uint8')),((i%3)*512,(i//3)*512))
A.save(R+'foliage.webp',quality=88,method=6,exact=True)
for f in('ground_paver.webp','ground_checker.webp','ground_grass.webp','campus_clock_tower.glb','campus_wing.glb','campus_greenhouse.glb','campus_kit.glb'):shutil.copy(O+f,R+f)
print({f:os.path.getsize(R+f) for f in sorted(os.listdir(R))},sum(os.path.getsize(R+f) for f in os.listdir(R)))
