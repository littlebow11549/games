from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
from pathlib import Path
import math,json,hashlib
p=Path(__file__).parent if '__file__' in globals() and __file__ != '<stdin>' else Path.cwd();N=3;W,H=768,341;sz=(W*N,H*N)
def scale(x):return int(round(x*N))
def alpha_mask_text(lines,fontfile):
 # build distinct typographic composition, preserving actual glyphs (no AI text errors).
 C=Image.new('L',(2200*N,520*N));d=ImageDraw.Draw(C);base=220 if len(lines)==1 else 170;font=ImageFont.truetype(fontfile,base*N)
 dims=[d.textbbox((0,0),s,font=font,stroke_width=scale(2.5)) for s in lines];height=sum(b[3]-b[1] for b in dims)-scale(8)*(len(lines)-1);y=(C.height-height)//2
 for s,b in zip(lines,dims):
  width=b[2]-b[0];d.text(((C.width-width)//2-b[0],y-b[1]),s,font=font,fill=255,stroke_width=scale(2.5),stroke_fill=255);y+=b[3]-b[1]-scale(8)
 C=C.crop(C.getbbox());C=C.filter(ImageFilter.MaxFilter(5));C=C.resize((round(C.width*min(scale(650)/C.width,scale(218)/C.height)),round(C.height*min(scale(650)/C.width,scale(218)/C.height))),Image.Resampling.LANCZOS)
 # slight angular shearing creates the existing arcade/comic motion treatment.
 off=round(C.height*.16);C=C.transform((C.width+off,C.height),Image.Transform.AFFINE,(1,.16,-off,0,1,0),Image.Resampling.BICUBIC);C=C.rotate(3.5,Image.Resampling.BICUBIC,expand=True);C=C.crop(C.getbbox())
 m=Image.new('L',sz);m.paste(C,((sz[0]-C.width)//2,(sz[1]-C.height)//2-scale(9)));return m
def dil(m,r):return m.filter(ImageFilter.MaxFilter(2*scale(r)+1))
def shift(m,x,y):return ImageChops.offset(m,scale(x),scale(y))
def solid(canvas,mask,col):canvas.alpha_composite(Image.new('RGBA',sz,col), (0,0)) if False else canvas.paste(col,(0,0,sz[0],sz[1]),mask)
def layered(canvas,mask,col):
 im=Image.new('RGBA',sz,col);im.putalpha(mask);canvas.alpha_composite(im)
def polygon(canvas,pts,fill,outline,width):
 d=ImageDraw.Draw(canvas);pp=[(scale(x),scale(y)) for x,y in pts];d.polygon(pp,fill=fill);d.line(pp+[pp[0]],fill=outline,width=scale(width),joint='curve')
def title(locale,lines,font):
 m=alpha_mask_text(lines,font);c=Image.new('RGBA',sz)
 # restrained two comic accents and green energy streaks, modeled on existing system palette.
 for points in [[(140,100),(98,49),(175,71),(194,18),(221,72),(282,48),(253,111)],[(485,268),(524,316),(538,271),(610,308),(582,255),(639,234),(549,225)]]:
  polygon(c,points,'#f9ad20','#160d12',4)
 for pos in [(414,13),(82,281)]:
  x,y=pos;pts=[(x,y+40),(x+85,y),(x+61,y+19),(x+129,y+11),(x+34,y+52),(x+48,y+30)];polygon(c,pts,'#70ee15','#175231',3);polygon(c,[(x+18,y+35),(x+77,y+7),(x+59,y+25),(x+101,y+17),(x+37,y+43),(x+45,y+30)],'#eaff65','#a5f542',1)
 # black silhouette plus burgundy 3D extrusion down-left, then amber bevel and saturated orange/red faces.
 ex=Image.new('L',sz)
 for i in range(1,20):ex=ImageChops.lighter(ex,shift(m,-i*.39,i*.91))
 layered(c,dil(ex,9),'#14090f');layered(c,dil(ex,4),'#3c0738');layered(c,ex,'#a11130');layered(c,dil(m,10),'#100b0a');layered(c,dil(m,5),'#ffb423');layered(c,dil(m,2),'#ffdd65')
 g=Image.new('RGBA',sz);dg=ImageDraw.Draw(g);bb=m.getbbox();stops=[(0,(255,231,90)),(.23,(255,183,12)),(.58,(250,69,7)),(.88,(218,22,15)),(1,(255,100,8))]
 for y in range(bb[1],bb[3]):
  v=(y-bb[1])/max(1,bb[3]-bb[1]-1);i=next((j for j in range(len(stops)-1) if stops[j][0]<=v<=stops[j+1][0]),len(stops)-2);a,aa=stops[i];b,bb2=stops[i+1];t=(v-a)/(b-a);col=tuple(round(aa[k]*(1-t)+bb2[k]*t) for k in range(3));dg.line((0,y,sz[0],y),fill=col+(255,))
 g.putalpha(m);c.alpha_composite(g);hi=ImageChops.subtract(m,shift(m,0,2.5));layered(c,hi,'#fff3b0');return c.resize((W,H),Image.Resampling.LANCZOS)
zh='C:/Windows/Fonts/msjhbd.ttc';en='C:/Windows/Fonts/arialbi.ttf';ja=zh
out={}
for lang,lines,font in [('zh',['危機襲來'],zh),('en',['DANGER','INCOMING'],en),('ja',['危機襲来'],ja)]:
 im=title(lang,lines,font);fn=f'brave_guy_danger_incoming_{lang}_v2';im.save(p/(fn+'.png'));im.save(p/(fn+'.webp'),lossless=True,method=4);out[lang]=fn
# Empty inventory: a clean utility pouch with flap and clasp, no ribbon/currency/healing indicator.
P=4;im=Image.new('RGBA',(192*P,192*P));d=ImageDraw.Draw(im);C='#c6dad7';w=12*P
def L(pts):d.line([(round(x*P),round(y*P)) for x,y in pts],fill=C,width=w,joint='curve')
def R(x0,y0,x1,y1,r):d.rounded_rectangle((x0*P,y0*P,x1*P,y1*P),radius=r*P,outline=C,width=w)
R(64,23,128,61,15);R(32,56,160,163,23);L([(34,88),(70,112),(122,112),(158,88)]);R(83,102,109,127,5);im=im.resize((192,192),Image.Resampling.LANCZOS);im.save(p/'brave_guy_gui_item_glyph_empty_v2.png')
svg='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="192" height="192"><g fill="none" stroke="#c6dad7" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><rect x="64" y="23" width="64" height="38" rx="15"/><rect x="32" y="56" width="128" height="107" rx="23"/><path d="M34 88l36 24h52l36-24"/><rect x="83" y="102" width="26" height="25" rx="5"/></g></svg>''';(p/'brave_guy_gui_item_glyph_empty_v2.svg').write_text(svg,encoding='utf-8')
# visual proof over actual dark UI palette, 34px icon size too.
board=Image.new('RGB',(768,3*341+140),(31,36,49));d=ImageDraw.Draw(board)
for i,l in enumerate(['zh','en','ja']):
 a=Image.open(p/(out[l]+'.png'));board.paste(a,(0,i*341),a)
board.paste(im.resize((108,108)),(20,1028),im.resize((108,108)));tiny=im.resize((34,34));board.paste(tiny,(160,1060),tiny);board.save(p/'ui-correction-overview.jpg',quality=94)
print('Three exact localized titles + true alpha inventory pouch; 768x341 and 192x192.')
