import sys,subprocess,numpy as np
from PIL import Image,ImageFilter
import five
PAL={'shenting':('3418f0','4a6cff','8ccaff'),'baizhi':('0a8a68','2ee6a2','d0ffdc'),'yueli':('cb8214','ffca48','fff2b4'),'hailan':('0757b4','16aee8','a8f7ff'),'shipo':('7c4a20','dc9c3a','ffe3a4')}
ns=sys.argv[1:]
for n in ns: five.write(n)
subprocess.run(['node','shot5.cjs',*ns],check=True)
c=lambda h:np.array([int(h[i:i+2],16) for i in(0,2,4)])/255
for n in ns:
    L=[Image.open(f'{n}_{k}.png').convert('L') for k in('outer','middle','beast')]
    Image.merge('RGB',[l.resize((1280,1280),Image.LANCZOS) for l in L]).save(f'circle_{n}.webp',quality=82,method=6)
    im=Image.fromarray(np.max([np.asarray(l) for l in L],0)).resize((1200,1200),Image.LANCZOS)
    g=lambda r:np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(float)[...,None]/255
    x=np.asarray(im).astype(float)[...,None]/255;a,b,d=map(c,PAL[n]);hot=np.clip((x-.5)/.45,0,1)
    o=b*x*.95+(d*.5+.5-b*.75)*hot*.95+b*g(3)*.4+a*g(11)*.8+a*g(34)*.55+np.array([.015,.015,.025])
    Image.fromarray((np.clip(o,0,1)*255).astype('uint8')).save(f'design_{n}.png')
