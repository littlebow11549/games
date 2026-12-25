from pathlib import Path
import json, hashlib
import numpy as np
from PIL import Image,ImageDraw
D=Path(__file__).parent
jobs=[
('hub_lucky_zh.png','lucky_wheel_title-zh.png','幸運轉盤','4bc8699ce9bf3fb7a80a6234612f02110331a9a5'),
('hub_christmas_zh_v2.png','christmas_star_title-zh.png','聖誕星願','deeb12ef4e1a8a13de92e67a360ec626241187c0')]
stats={}
for src,dst,title,git in jobs:
    img=Image.open(D/'refs'/src).convert('RGBA')
    a=np.array(img.getchannel('A'))
    bbox=Image.fromarray((a>=2).astype('uint8')*255).getbbox()
    # faint alpha=1 pixels around source Christmas canvas aren't artwork; keep full contour and a six-pixel boundary.
    left,top,right,bottom=bbox
    cropbox=(max(0,left-6),max(0,top-6),min(img.width,right+6),min(img.height,bottom+6))
    cropped=img.crop(cropbox)
    # Native artwork ≥ destination in both dimensions. Proportions locked; no stretching, no redesign.
    s=min(1320/cropped.width,448/cropped.height,1.0)
    sized=cropped.resize((round(cropped.width*s),round(cropped.height*s)),Image.Resampling.LANCZOS)
    out=Image.new('RGBA',(1380,480),(0,0,0,0))
    off=((1380-sized.width)//2,(480-sized.height)//2)
    out.paste(sized,off) # preserve alpha exactly; not paste via own alpha (which squares coverage)
    # zero undeclared RGB under completely transparent pixels.
    ar=np.array(out);ar[ar[:,:,3]==0,:3]=0;out=Image.fromarray(ar)
    out.save(D/dst,optimize=True)
    target=Image.open(D/dst)
    ag=np.asarray(target.getchannel('A'))
    box=target.getchannel('A').getbbox(); threshold=Image.fromarray((ag>=16).astype('uint8')*255).getbbox()
    stats[dst]={
        'title':title,'source':src,'source_git_blob_sha':git,
        'source_size':list(img.size),'crop_px':list(cropbox),'scale_ratio':s,
        'size':list(target.size),'mode':target.mode,'alpha0_pixels':int((ag==0).sum()),
        'alpha0_pct':float((ag==0).mean()*100),'alpha_min_max':[int(ag.min()),int(ag.max())],
        'alpha_bbox':list(box),'visible_alpha16_bbox':list(threshold),'canvas_border_alpha_max':int(max(ag[0].max(),ag[-1].max(),ag[:,0].max(),ag[:,-1].max())),
        'visible_width_at_230_px':(threshold[2]-threshold[0])*230/1380,
        'visible_height_at_230_px':(threshold[3]-threshold[1])*230/1380,
        'sha256':hashlib.sha256((D/dst).read_bytes()).hexdigest()
    }
    # Render actual 230 px and two contrasting opaque backgrounds; no change to deliverables.
    p=target.resize((230,80),Image.Resampling.LANCZOS)
    board=Image.new('RGB',(300,210),'#1a2542')
    for idx,bg in enumerate(('#1a2542','#f0eee8')):
        dr=ImageDraw.Draw(board);dr.rectangle((35,idx*105+11,264,idx*105+90),fill=bg)
        base=Image.new('RGBA',(230,80),bg);base.alpha_composite(p)
        board.paste(base.convert('RGB'),(35,idx*105+11))
    board.save(D/(dst.replace('.png','_230px_QA.png')))
(D/'metrics.json').write_text(json.dumps(stats,ensure_ascii=False,indent=2))
print(json.dumps(stats,ensure_ascii=False,indent=2))
