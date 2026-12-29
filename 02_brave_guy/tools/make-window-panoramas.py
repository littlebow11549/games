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
for name in('campus','dusk','night','rift','sunset'):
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

# ---- cityDay: the modern city of the dusk painting at noon, for 3-7, so that every office floor looks out on the same town. Clouds from the painted day view
def city_day():
    im=Image.open(SRC%'dusk').convert('RGB');a=np.asarray(im,np.float32);H,W,_=a.shape
    s=np.asarray(im.filter(ImageFilter.GaussianBlur(.8)),np.float32);d=s[...,1]-s[...,0]
    y=np.arange(H)[:,None];wall=(d>-9)|(s[...,2]<118);wall[:282]=False                 # facades are greener or duller than the violet sky
    top=np.zeros(W,int)
    for x in range(W):                                                               # highest row from which the column stays city down to the horizon
        k=np.cumsum(wall[:508,x][::-1])/np.arange(1,509);ok=np.nonzero((k>.86)&wall[:508,x][::-1])[0];top[x]=507-(ok[-1] if len(ok) else 0)
    # left half traced by hand, (first column, roof row); each roof then snaps to the nearest painted edge
    TRACE=[(0,438),(25,432),(39,438),(59,470),(68,466),(77,470),(85,457),(125,400),(139,392),(161,378),(163,392),(168,399),(185,370),(187,399),(200,402),(212,413),(224,317),
      (255,301),(267,292),(277,300),(286,296),(315,307),(367,470),(381,455),(402,445),(410,425),(412,445),(418,440),(429,445),(437,479),(450,473),(466,479),(471,467),(488,458),
      (505,453),(525,412),(537,409),(600,392),(641,473),(653,460),(674,490),(680,479),(688,490),(698,440),(710,437),(726,440),(740,486),(759,465),(799,461),(840,500),(848,488),(858,None),(1367,433),(1379,428),(1399,429),(1420,None)]
    lum=s.mean(-1);edge=np.abs(np.diff(lum,axis=0,prepend=lum[:1]))
    for (x0,r0),(x1,_) in zip(TRACE,TRACE[1:]):
        if r0 is None:continue
        for x in range(x0,x1):
            q=r0
            if x0==224:q=317-(x-224)*10/84                                            # the tall tower is drawn in perspective
            if x0==315:q=307+(x-315)*10/52
            q=int(round(q));top[x]=q-3+int(edge[q-3:q+4,x].argmax())
    city=np.clip((y-top[None,:])+.5,0,1).astype(np.float32);city=np.asarray(Image.fromarray((city*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)),np.float32)/255
    c=a/255;l=c@np.array([.35,.45,.20],np.float32)
    lamp=np.clip((c[...,0]-c[...,2]-.045)/.06,0,1)*np.clip((c[...,0]-.36)/.10,0,1)          # lit windows go dark by day: glass with a little sky
    w=c[...,0]-c[...,2];soft=np.asarray(Image.fromarray(((w+1)*127).astype(np.uint8)).filter(ImageFilter.MedianFilter(15)),np.float32)/127-1
    wall=np.ones((H,W));wall[500:560,604:700]=0;wall[505:600,1118:1205]=0;wall[545:775,585:790]=0   # sunlit concrete
    lamp=np.maximum(lamp,np.clip((w-soft-.05)/.05,0,1)*np.clip((c[...,0]-.33)/.06,0,1)*(y<700)*wall)                 # small far windows, warmer than the wall around them
    lamp[545:775,704:784]=0;lamp[890:,858:918]=0                                     # two walls in full sun are no lamps
    lamp=np.asarray(Image.fromarray((lamp*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8)),np.float32)/255
    leaf=np.clip((c[...,1]-np.maximum(c[...,0],c[...,2]))/.03+.6,0,1)*(l<.32)
    g=np.clip(c*np.array([1.50,1.70,1.12]),0,1.7);day=1-np.exp(-(g/.55)**1.5)            # white balance, then a bright shoulder
    m=day.mean(-1,keepdims=True);day=m+(day-m)*1.25;day=np.clip(day,0,1)**.86*np.array([1.03,1.,.955]);day[...,2]=np.maximum(day[...,2],day[...,0]-.13);day[...,1]=np.maximum(day[...,1],day[...,0]-.05)
    glass=np.array([.45,.54,.60])+(l[...,None]-.6)*.55+.16*np.clip((600-y)/80,0,1)[...,None];day=day+(glass-day)*lamp[...,None]
    green=np.array([.30,.50,.24])*(.55+2.3*l[...,None]);day=day+(green-day)*(leaf*.8)[...,None]
    far=np.clip((640-y)/190,0,1)*np.clip((c[...,2]-c[...,0]-.10)/.16,0,1);day=day+(np.array([.70,.83,.95])-day)*(.52*far)[...,None]   # noon haze over the far blocks
    v=np.clip(y/505,0,1)[...,None]**1.1;out=np.ones((H,W,3))*(np.array([.20,.51,.90])*(1-v)+np.array([.80,.92,.99])*v)
    sky=Image.open(SRC%'day').convert('RGB')
    def clouds(box,at,size,flip=False,gain=1):                                       # lift the painted clouds off their blue
        p=sky.crop(box);p=(p.transpose(Image.FLIP_LEFT_RIGHT) if flip else p).resize(size,Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2,50,2))
        p=np.asarray(p,np.float32)/255;row=np.percentile(p[...,0],25,axis=1)[:,None];k=np.clip((p[...,0]-row-.04)/np.maximum(.90-row,.1),0,1)**.8*gain
        h=size[1];u=np.arange(h)[:,None]/h;k=k*np.clip((1-u)/.12,0,1)
        if at[1]>0:k=k*np.clip(u/.12,0,1)
        if size[0]<W:w=np.arange(size[0])[None,:]/size[0];k=k*np.clip(np.minimum(w,1-w)/.06,0,1)
        part=out[at[1]:at[1]+h,at[0]:at[0]+size[0]];part+=(np.clip(p*1.03,0,1)-part)*k[...,None]
    clouds((318,0,1240,146),(0,0),(W,243));clouds((636,70,962,152),(930,262),(456,115),True,.9);clouds((636,70,962,152),(400,300),(326,82),False,.7)
    out=out*(1-city[...,None])+np.clip(day,0,1)*city[...,None]
    Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8)).save(OUT+'cityDay.webp',quality=86,method=6);print('cityDay')
city_day()
