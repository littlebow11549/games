# Tileable hand-painted ground: peach ashlar paving, lilac checker, grass.
import numpy as np
from PIL import Image
O='/tmp/claude-0/s/475839374800/scratchpad/bv/art/out/'
def fn(n,beta,seed,lo=1,hi=1e9):
    r=np.random.default_rng(seed);f=np.fft.fftfreq(n)*n;k=np.hypot(*np.meshgrid(f,f));k[0,0]=1
    a=np.where((k>=lo)&(k<=hi),k**-beta,0);a[0,0]=0;x=np.fft.ifft2(np.fft.fft2(r.normal(size=(n,n)))*a).real;x-=x.min();return x/x.max()
def h(s):return np.array([int(s[i:i+2],16)/255 for i in(1,3,5)])
def mix(a,b,t):return a+(b-a)*t[...,None] if np.ndim(t)==2 else a+(b-a)*t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def stones(n,rects,cols,seed,joint,jw=.010,round_=.02):
    r=np.random.default_rng(seed);y,x=np.mgrid[0:n,0:n]/n;w1=(fn(n,2.2,seed+1)-.5)*.010;w2=(fn(n,2.2,seed+2)-.5)*.010;img=np.zeros((n,n,3));img[:]=h(joint)
    big=fn(n,1.7,seed+3);mid=fn(n,1.2,seed+4,6);fine=fn(n,.6,seed+5,24)
    for (x0,y0,x1,y1,c) in rects:
        for ox in(-1,0,1):
            for oy in(-1,0,1):
                if x1+ox<-.02 or x0+ox>1.02 or y1+oy<-.02 or y0+oy>1.02:continue
                X=x+w1-ox;Y=y+w2-oy;cx,cy=(x0+x1)/2,(y0+y1)/2;hx,hy=(x1-x0)/2-jw/2-round_,(y1-y0)/2-jw/2-round_
                d=np.hypot(np.maximum(abs(X-cx)-hx,0),np.maximum(abs(Y-cy)-hy,0))-round_+(fine-.5)*.0045
                m=ss(.0022,-.0022,d)
                if m.max()==0:continue
                base=mix(h(cols[c][0]),h(cols[c][1]),np.clip(big*.55+mid*.45+r.uniform(-.28,.28),0,1));base=base*(1+(fine-.5)[...,None]*.10)
                nx=(X-cx)/(hx+round_);ny=(Y-cy)/(hy+round_)
                e=ss(-.017,-.002,d);up=ss(-.2,.9,-(nx+ny)*.5)*e;dn=ss(-.2,.9,(nx+ny)*.5)*e   # lit upper-left lip, shaded lower-right lip
                base=mix(base,h('#fff3d8'),up*.50);base=mix(base,h(joint),dn*.42)
                base=base*(1+(-.05*(nx+ny))[...,None])
                img=mix(img,base,m)
    crack=ss(.012,.0,abs(fn(n,1.8,seed+8)-.52))*ss(.6,.75,fn(n,2.2,seed+9));img=mix(img,h(joint),crack*.35)
    return np.clip(img,0,1)
def save(a,f,q=90):Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(O+f,quality=q,method=6);print(f)
r=np.random.default_rng(5)
# ashlar rows with changing widths, 6 rows over 6.4 m
rects=[];rows=6
for j in range(rows):
    ws=r.choice([1,1.35,1.6,.8],size=5);ws=ws/ws.sum();x=r.uniform(0,1)
    for w in ws:rects.append((x%1,j/rows,x%1+w,(j+1)/rows,int(r.integers(0,3))));x+=w
save(stones(1024,rects,[('#e6bd95','#f3d3ab'),('#dcb08a','#ecc79d'),('#eec7a0','#fae0bd')],11,'#b08a72',jw=.007,round_=.016),'ground_paver.webp')
rects=[(i/4,j/4,(i+1)/4,(j+1)/4,(i+j)%2) for i in range(4) for j in range(4)]
save(stones(512,rects,[('#a08fc6','#b8a7d9'),('#ecd3bd','#f8e6cf')],21,'#8a749c',jw=.012,round_=.022),'ground_checker.webp')
# grass: painterly strokes in three depths
n=512;big=fn(n,1.9,31);mid=fn(n,1.3,32,5);g=mix(h('#5f8f3f'),h('#8fb652'),big*.5+mid*.5)
def strokes(g,cnt,cols,L,w,seed):
    r=np.random.default_rng(seed);yy,xx=np.mgrid[0:n,0:n]
    for _ in range(cnt):
        x0,y0=r.uniform(0,n,2);a=r.normal(-1.57,.45);l=r.uniform(.6,1.3)*L;c=h(cols[r.integers(len(cols))])
        k=int(l+w+3);sx=(np.arange(int(x0)-k,int(x0)+k));sy=(np.arange(int(y0)-k,int(y0)+k));X,Y=np.meshgrid(sx,sy);dx,dy=X-x0,Y-y0
        t=(dx*np.cos(a)+dy*np.sin(a))/l;d=abs(-dx*np.sin(a)+dy*np.cos(a)+5*(t*t-.3));m=ss(w*(1-np.clip(t,0,1))+.6,w*(1-np.clip(t,0,1))-.6,d)*(t>0)*(t<1)*(.45+.55*t)
        ix=np.ix_(sy%n,sx%n);g[ix]=mix(g[ix],c,m*.8)
    return g
g=strokes(g,1500,['#4b7a35','#578a3a'],24,2.6,1);g=strokes(g,1500,['#7fae48','#94bf56','#6c9d42'],22,2.2,2);g=strokes(g,520,['#b6d56c','#c9df83'],17,1.7,3)
save(g,'ground_grass.webp')
w=Image.new('RGB',(1536,512))
for i,f in enumerate(['ground_paver','ground_checker','ground_grass']):w.paste(Image.open(O+f+'.webp').resize((512,512)),(i*512,0))
w.save(O+'look_tiles.png')
