import numpy as np, sys
from PIL import Image, ImageFilter
W,H=4096,640
OFF=[float(a) for a in (sys.argv[3] if len(sys.argv)>3 else '1.3,0,4.7').split(',')]
R='/home/user/wt-circle/02_brave_guy/assets/runtime/stage-art/'
rs=np.random.RandomState(11)
perm=rs.rand(64,64,64).astype(np.float32)
def noise(p):
    i=np.floor(p).astype(np.int32);f=(p-i).astype(np.float32);f=f*f*f*(f*(f*6-15)+10);i&=63;j=(i+1)&63
    g=lambda a,b,c:perm[a,b,c]
    x0,y0,z0=i[...,0],i[...,1],i[...,2];x1,y1,z1=j[...,0],j[...,1],j[...,2];u,v,w=f[...,0],f[...,1],f[...,2]
    a=g(x0,y0,z0)*(1-u)+g(x1,y0,z0)*u;b=g(x0,y1,z0)*(1-u)+g(x1,y1,z0)*u
    c=g(x0,y0,z1)*(1-u)+g(x1,y0,z1)*u;d=g(x0,y1,z1)*(1-u)+g(x1,y1,z1)*u
    return (a*(1-v)+b*v)*(1-w)+(c*(1-v)+d*v)*w
def fbm(p,n):
    s=0;a=.5;t=0
    for k in range(n):s=s+a*noise(p+k*7.3);t+=a;a*=.52;p=p*2.07
    return s/t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
lat=np.radians(51.25-(np.arange(H)+.5)/H*56.25)[:,None]*np.ones((1,W));lon=((np.arange(W)+.5)/W-.5)[None,:]*2*np.pi*np.ones((H,1))
d=np.stack([np.sin(lon)*np.cos(lat),np.sin(lat),-np.cos(lon)*np.cos(lat)],-1).astype(np.float32)
sun=np.array([-.080,.088,-1.]);sun/=np.linalg.norm(sun)
ang=np.degrees(np.arccos(np.clip(d@sun,-1,1)));L=np.degrees(lat)
C=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)/255
def ramp(x,st):
    xs=[a for a,_ in st];cs=np.array([C(b) for _,b in st]);return np.stack([np.interp(x,xs,cs[:,k]) for k in range(3)],-1)
sky=ramp(L,[(-5,'#f3a274'),(1.5,'#f7a870'),(4.5,'#e98d86'),(7,'#c97fa6'),(10,'#a272b6'),(14,'#8069bd'),(22,'#6c65bb'),(51,'#5f60b2')])
near=np.exp(-(ang/7.2)**1.15)[...,None]
sky=sky*(1-near)+near*C('#ffc873')
# clouds on a shell: stretched along the horizon, swept up towards the right
def field(dd,oct=6):
    k=1/(np.maximum(dd[...,1],-.02)+.24);x=dd[...,0]*k;z=dd[...,2]*k
    q=np.stack([x*1.25+.35*z,np.full_like(x,3.1),z*1.25*1.25-.30*x],-1)
    w=fbm(q*2.0+5,3)[...,None]-.5
    return fbm(q*3.3+w*1.6+np.array(OFF),oct)
f=field(d);t=sun-(d@sun)[...,None]*d;t/=np.linalg.norm(t,axis=-1,keepdims=True)+1e-5
g=field(d+t.astype(np.float32)*.012,5);g2=field(d+t.astype(np.float32)*.032,4)
cover=ss(.505,.585,f)*ss(4.5,8,L)
thin=ss(.44,.52,f)*ss(4,8,L)*.30
light=np.clip(.50+(f-g)*6.5+(f-g2)*2.6,0,1)
lo=ramp(ang,[(0,'#f0a070'),(12,'#d08496'),(26,'#a176b4'),(120,'#8a74b8')]);mid=ramp(ang,[(0,'#ffc67e'),(14,'#f9a688'),(34,'#e898a8'),(120,'#d293b8')]);hi=ramp(ang,[(0,'#fff0b4'),(14,'#ffdca0'),(34,'#ffcba2'),(120,'#f7bcb4')])
l=light[...,None];cl=np.where(l<.5,lo+(mid-lo)*l*2,mid+(hi-mid)*(l*2-1))
img=sky+(mid-sky)*thin[...,None];img=img+(cl-img)*(cover*.95)[...,None]
# far wooded hills with a village, from the first stage's own horizon strip, sunk in warm mist
o=Image.open(R+'campus-view/horizon.webp').convert('RGB');sw,sh=o.size
deg=sh/56.25;top=int((51.25-4.4)*deg);strip=o.crop((0,top,sw,sh))
def rows(a):return int((51.25-a)/56.25*H)
s=np.asarray(strip.resize((W,H-rows(8.5)),Image.LANCZOS),np.float32)/255
lum=s@np.array([.3,.55,.15],np.float32);n=s.shape[0]
xs=np.arange(W)/W*2*np.pi
ridge=6.0+1.1*np.sin(xs*3+1)+.8*np.sin(xs*7+2.2)+.45*np.sin(xs*17+.4)
yy=L[rows(8.5):];r=noise(np.stack([np.cos(lon)*46,L*1.3+9,np.sin(lon)*46],-1))[rows(8.5):]
a=1-ss(-.30,.18,yy-(ridge[None,:]-.9+r*1.5))
red=np.clip((s[...,0]-s[...,1])*4-.25,0,1)*(s[...,0]>.55)
green=np.stack([lum*.72+.02,lum*.80,lum*.46+.07],-1)*.56
col=green*(1-red[...,None])+red[...,None]*np.stack([lum*.98,lum*.50,lum*.44],-1)
m=np.exp(-(ang[rows(8.5):]/22)**1.2)[...,None]
mist=C('#97708a')*(1-m)+C('#ffc67a')*m
k=(.22+.26*ss(1,7.5,yy))[...,None]+m*.26
col=col*(1-k)+mist*k
b=img[rows(8.5):];img[rows(8.5):]=b*(1-a[...,None])+col*a[...,None]
im=Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8))
im.save(sys.argv[1],quality=90,method=6)
im.crop((1870,150,2230,600)).resize((720,900)).save(sys.argv[2].replace('.png','_v.png'));v=Image.new('RGB',(2048,320*1+520));v.paste(im.resize((2048,320)),(0,0));v.paste(im.crop((1300,120,2800,640)).resize((1500,520)),(0,320));v.save(sys.argv[2])
