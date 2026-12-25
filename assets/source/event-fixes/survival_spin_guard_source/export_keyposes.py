from PIL import Image, ImageDraw, ImageFont
import numpy as np
from scipy.ndimage import label, binary_dilation
import os,json,hashlib
from pathlib import Path
base=Path(__file__).parent
sheet=Image.open(base/'keyposes-original.png').convert('RGBA')
neutral=Image.open(base/'refs/source_images_survival_spin_SRC001_guard-rifle-v1_neutral.png').convert('RGBA')
out=base/'delivery';out.mkdir(exist_ok=True)
names=['anticipation','celebrate']
labels=[['共同待機','前傾蓄勢','深蹲期待','起身收勢'],['共同待機','蓄力預備','跳起歡呼','落地收拳']]
fc='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
font=ImageFont.truetype(fc,30,index=4);font2=ImageFont.truetype(fc,22,index=4)
records=[]
def clean_alpha(im):
    a=np.array(im); mask=a[:,:,3]>4
    cc,n=label(mask)
    counts=np.bincount(cc.ravel());counts[0]=0
    main=cc==counts.argmax()
    # Keep antialiased pixels up to two pixels from the connected silhouette.
    keep=binary_dilation(main,iterations=2)
    a[~keep]=0
    a[a[:,:,3]==0,:3]=0
    return Image.fromarray(a)
neutral_clean=clean_alpha(neutral)
# Scope keeps old source exactly, except invisible / isolated alpha noise away from the silhouette.
# Reuse neutral without any pose, RGB, scale, or anchor redesign.
for r,state in enumerate(names):
    d=out/f'survival_spin_guard_{state}';d.mkdir(exist_ok=True)
    neutral_clean.save(d/'key-00-neutral.png')
    records.append({'state':state,'key':'key-00-neutral.png','source':'existing CMS neutral (alpha stray pixels removed only)'})
    for c in range(3):
        y0=0 if r==0 else 497
        y1=497 if r==0 else 1024
        crop=clean_alpha(sheet.crop((c*512,y0,(c+1)*512,y1)))
        b=crop.getbbox()
        crop=crop.crop(b)
        scale=.94
        crop=crop.resize(tuple(round(k*scale) for k in crop.size),Image.Resampling.LANCZOS)
        # align to same foot-ground center; maintain height change, deliberate apex lift
        foot_center=[[272,260,240],[267,249,232]][r][c]
        ground_y=419 if r==1 and c==1 else 461
        canvas=Image.new('RGBA',(400,500))
        x=round(200-(foot_center-b[0])*scale)
        y=ground_y-crop.height
        canvas.alpha_composite(crop,(x,y))
        data=np.array(canvas);data[data[:,:,3]==0,:3]=0
        canvas=Image.fromarray(data)
        f=d/f'key-{c+1:02}.png';canvas.save(f)
        records.append({'state':state,'key':f.name,'source':'native pose from imagegen 1536x1024 full-body sheet','original_alpha_bbox':b,'scale':scale,'anchor_bottom_y':ground_y,'export_alpha_bbox':canvas.getbbox(),'edge_alpha_max':int(max(data[0,:,3].max(),data[-1,:,3].max(),data[:,0,3].max(),data[:,-1,3].max())),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
# one coherent board, no implied animation result
board=Image.new('RGB',(1670,1180),'#0c2320')
draw=ImageDraw.Draw(board)
draw.text((32,13),'AR-069  |  守衛動作關鍵姿勢提案',font=font,fill='#f8e8df')
draw.text((32,54),'既有待機基準 / 期待 / 慶祝   •   兩組各三張新原畫，尚未補間',font=font2,fill='#b5ccc6')
for r,state in enumerate(names):
    for c,f in enumerate(sorted((out/f'survival_spin_guard_{state}').glob('*.png'))):
        x=35+c*407;y=86+r*544
        draw.rounded_rectangle((x,y,x+396,y+535),radius=12,outline='#375a50',width=2,fill='#102c28')
        im=Image.open(f)
        board.paste(im,(x,y+5),im)
        draw.text((x+18,y+500),f'{r+1}.{c}  {labels[r][c]}',font=font2,fill='#f8e8df')
board.save(out/'survival_spin_guard_keypose_preview.png')
(out/'survival_spin_guard_metrics.json').write_text(json.dumps(records,indent=2,ensure_ascii=False))
