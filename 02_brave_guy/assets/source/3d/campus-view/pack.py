import numpy as np,shutil,os
from PIL import Image,ImageFilter
O='/tmp/claude-0/s/475839374800/scratchpad/bv/art/out/';R='/home/user/games-brave/02_brave_guy/assets/runtime/stage-art/campus-view/'
Image.open(O+'pano.png').convert('RGB').save(R+'horizon.webp',quality=86,method=6)
A=Image.new('RGBA',(1536,1024))
for i,k in enumerate(['blossom','leaf','white','pink','grass','wist']):
    im=np.array(Image.open(O+f'leaf_{k}.png').convert('RGBA')).astype(float);a=im[...,3:]/255
    rgb=im[...,:3]*a;w=a.copy();fill=np.zeros_like(rgb);have=np.zeros_like(a)
    for r in(1,2,4,8,16,40):   # bleed petal colour outwards so mip levels do not pick up a dark fringe
        b=lambda x:np.stack([np.array(Image.fromarray(x[...,c].astype('float32')).filter(ImageFilter.GaussianBlur(r))) for c in range(x.shape[2])],-1)
        bw=b(w);c=b(rgb)/np.maximum(bw,1e-5);m=(have<.5)&(bw>.004);fill=np.where(m,c,fill);have=np.where(m,1,have)
    solid=im[...,:3]*(a>.6)+fill*(a<=.6);mean=(rgb.sum((0,1))/w.sum());solid=np.where((have>.5)|(a>.6),solid,mean)
    A.paste(Image.fromarray(np.concatenate([np.clip(solid,0,255),im[...,3:]],-1).astype('uint8')),((i%3)*512,(i//3)*512))
A.save(R+'foliage.webp',quality=88,method=6,exact=True)
for f in('ground_paver.webp','ground_checker.webp','ground_grass.webp','campus_clock_tower.glb','campus_wing.glb','campus_greenhouse.glb','campus_kit.glb'):shutil.copy(O+f,R+f)
print({f:os.path.getsize(R+f) for f in sorted(os.listdir(R))},sum(os.path.getsize(R+f) for f in os.listdir(R)))
