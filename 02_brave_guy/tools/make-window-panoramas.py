"""Turns the painted window views (assets/source/pic/eye-view) into sheets for js/new-view/eye-view.js.

Left half: the painting. Right half: the same painting with its sun or moon painted out, used on the other
three walls, so the sun stands in one direction only. Run: python3 tools/make-window-panoramas.py
"""
import os
import numpy as np
from PIL import Image, ImageFilter
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=ROOT+'/assets/source/pic/eye-view/brave_guy_eyetex_view_%s.png';OUT=ROOT+'/assets/runtime/stage-art/outlook/'
# (centre x, centre y, radius x, radius y, shift of the patch that covers it) as fractions of the picture
COVER={'campus':[(.177,.232,.13,.09,.20)],'night':[(.129,.10,.10,.13,.20)],'sunset':[(.497,.44,.13,.17,.17)]}
def without(im,spots):
    a=np.asarray(im,np.float32);h,w,_=a.shape;out=a.copy()
    y,x=np.mgrid[0:h,0:w].astype(np.float32);low=lambda v:np.asarray(Image.fromarray(np.clip(v,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w*.035)),np.float32)
    for cx,cy,rx,ry,dx in spots:
        d=np.hypot((x/w-cx)/rx,(y/h-cy)/ry);k=np.clip((1-d)/.45,0,1);k=(k*k*(3-2*k))[...,None]
        # half the patch comes from each side, so the glow of the sky stays even across the join
        t=np.clip((x/w-cx)/rx*.5+.5,0,1);t=(t*t*(3-2*t))[...,None];right=np.roll(a,-int(dx*w),1);left=np.roll(a,int(dx*w),1)
        base=low(left)*(1-t)+low(right)*t;side=right if cx<.5 else left
        out=out*(1-k)+(base+(side-low(side)) if cx>.3 else right)*k
    return Image.fromarray(np.clip(out,0,255).astype(np.uint8))
for name in('campus','day','dusk','night','rift','sunset'):
    im=Image.open(SRC%name).convert('RGB');w,h=im.size
    if name in COVER:
        o=Image.new('RGB',(w*2,h));o.paste(im,(0,0));o.paste(without(im,COVER[name]),(w,0));im=o
    im.save(OUT+name+'.webp',quality=82,method=6);print(name,im.size,os.path.getsize(OUT+name+'.webp')//1024,'KB')

# ---- campusDay: the mountain range of the campus painting in daylight, for the open yards 1-1 and 1-3.
# A 120 degree sheet (26 above to 10 below eye level); the picture runs there and back, so it closes, the way back
# narrower and lower so that the two halves do not look like a mirror. The mask marks the land.
X0,X1,Y0,Y1=470,1284,122,304
RIDGE=[(100,250),(170,262),(230,250),(270,247),(330,266),(420,262),(470,262),(560,240),(675,220),(730,232),(770,216),(830,224),(900,205),(980,180),(1040,190),(1120,163),(1200,166),(1282,136),(1345,160)]
def day_range():
    im=np.asarray(Image.open(SRC%'campus').convert('RGB'),np.float32);g=im@np.array([.3,.55,.15],np.float32)
    g=np.asarray(Image.fromarray(g.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)),np.float32)
    top=[];last=None
    for x in range(X0,X1):                                 # follow the strongest step from bright sky to dark rock near the traced line
        y=int(np.interp(x,*zip(*RIDGE)));ys=np.arange(y-13,y+14);s=g[ys-3,x]-g[ys+3,x]-(0 if last is None else 1.6*np.abs(ys-last));last=ys[int(np.argmax(s))];top.append(last)
    top=np.convolve(np.pad(top,2,'edge'),[.1,.2,.4,.2,.1],'valid')
    c=im[Y0:Y1,X0:X1]/255;h,w,_=c.shape;y=np.arange(h,dtype=np.float32)[:,None];a=np.clip((y+Y0-top[None,:])/2+.5,0,1)
    c=c*np.array([.80,1.30,1.22]);l=c.mean(-1,keepdims=True);c=l+(c-l)*1.05
    far=np.clip(1-(y+Y0-top[None,:])/70,0,1)[...,None];c=c+(np.array([.66,.80,.95])-c)*(.16+.16*far)
    warm=np.clip(1-(np.arange(w)/260),0,1)[None,:,None];c=c*(1-warm*np.array([.10,.02,-.10]))
    W,H=2560,900;px=H/36;th=int(13.0*px);y1=int((26+5.0)*px);y0=y1-th
    t=(np.arange(W)+.5)/W;split=.56;src=np.where(t<split,t/split,(1-t)/(1-split))*(w-1)
    s2=lambda e0,e1,v:(lambda q:q*q*(3-2*q))(np.clip((v-e0)/(e1-e0),0,1))
    size=1-.34*s2(split-.02,split+.13,t)*(1-s2(.90,1.,t))   # height of the range, column by column
    pic=np.zeros((th,W,3),np.float32);al=np.zeros((th,W),np.float32);rows=(np.arange(th)+.5)/th
    full=np.concatenate([c,a[...,None]],-1).astype(np.float32)
    i0=np.clip(src.astype(int),0,w-2);fx=(src-i0)[:,None]
    for x in range(W):
        col=full[:,i0[x]]*(1-fx[x])+full[:,i0[x]+1]*fx[x];v=(1-(1-rows)/size[x])*h-.5
        for k in range(4):(pic[:,x,k:k+1] if k<3 else al[:,x:x+1])[:,0]=np.interp(v,np.arange(h),col[:,k],left=0 if k==3 else None)
    pic=np.asarray(Image.fromarray((np.clip(pic,0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.6,60,2)));al=(al*255).astype(np.uint8)
    out=np.zeros((H,W,3),np.uint8);out[:]=(150,190,225);out[y0:y1]=pic;out[y1:]=(96,142,92)
    for k in range(30):out[y1-30+k]=out[y1-30+k]*(1-k/30)+np.array([96,142,92])*(k/30)
    m=np.zeros((H,W),np.uint8);m[y0:y1]=al;m[y1:]=255
    # colour bleeds a little into the sky side, so soft edges stay clean
    for x in range(W):
        k=np.argmax(m[:,x]>200);out[:k,x]=out[min(H-1,k+1),x]
    # a bank of haze behind the range covers the soft little town that the yards' sky pictures carry on their horizon
    el=26-(np.arange(H)+.5)/px;q=np.clip((5.2-el)/3.4,0,1);q=(q*q*(3-2*q))[:,None];k=m/255.
    q=(np.ones((H,W))*q*255).astype(np.uint8)
    Image.fromarray(out).save(OUT+'campusDay.webp',quality=88,method=6)
    # mask: red the land, green the haze
    Image.fromarray(np.stack([m,q,q*0],-1)).resize((W//2,H//2),Image.BOX).save(OUT+'campusDay-sky.png',optimize=True)
    print('campusDay',os.path.getsize(OUT+'campusDay.webp')//1024,'KB')
    return out,m
day_range()

# ---- skies of 1-1 and 1-3 (360 degrees, 51.25 above to 5 below): the clouds of the painted day view under open blue
def day_sky(name,top,low,tint):
    im=Image.open(SRC%'day').convert('RGB').crop((0,0,1536,150));W,H=4096,640;px=H/56.25;w=W//4;h=int(17.5*px)
    c=np.asarray(im.resize((w,h),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2,50,2)),np.float32)/255
    c=np.concatenate([c,c[:,::-1]]*2,1);el=51.25-(np.arange(H)+.5)/px;t=np.clip((el-3)/42,0,1)[:,None,None]**.72
    base=(np.array(low)*(1-t)+np.array(top)*t)*np.ones((H,W,3))
    y0=int((51.25-21.5)*px);blue=c[:14].mean((0,1));own=np.concatenate([np.linspace(0,1,h)[:,None]]*3,1)[:,None,:]
    # how white each point is, against the painted blue of its own height
    row=np.percentile(c,20,axis=1)[:,None,:];k=np.clip((c.min(-1)-row.min(-1))/(np.maximum(.97-row.min(-1),.05)),0,1);k*=np.clip(np.linspace(0,1,h)/.12,0,1)[:,None]*np.clip((1-np.linspace(0,1,h))/.10,0,1)[:,None]
    white=np.clip(c+(1-c)*.25,0,1)*np.array(tint);part=base[y0:y0+h];base[y0:y0+h]=part+(white-part)*(k[...,None]**.8)
    Image.fromarray((np.clip(base,0,1)*255+.5).astype(np.uint8)).save(ROOT+'/assets/runtime/stage-art/scene-art-v2/textures/'+name+'.webp',quality=90,method=6);print(name)
day_sky('sky_1-1_yard',(.36,.56,.88),(.86,.90,.97),(1.,.965,.945))
day_sky('sky_1-3_yard',(.18,.46,.86),(.80,.91,.99),(1.,1.,1.))
