from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import hashlib, json, numpy as np
p=Path(__file__).resolve().parents[1]
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
records=[]
files=sorted((p/'native').glob('*.png'))
for f in files:
    ref=p/'refs'/f.name.replace('brave_guy_atmo','plate').replace('.png','.webp')
    a=Image.open(f).convert('RGB'); b=Image.open(ref).convert('RGB')
    output=p/'targets'/f.name
    if a.size==(940,1672):
        out=Image.new('RGB',(941,1672));out.paste(a,(0,0));out.paste(a.crop((939,0,940,1672)),(940,0))
        operation='copy rightmost column 1px; no resize'
    elif a.size in [(940,1673),(941,1673)]:
        out=Image.new('RGB',(941,1672));out.paste(a.crop((0,0,a.width,1672)),(0,0))
        if a.width==940:out.paste(a.crop((939,0,940,1672)),(940,0))
        operation='crop bottom 1px; copy edge if needed; no resize'
    elif a.size==(941,1672):
        out=a;operation='none'
    else:
        print('UNEXPECTED SIZE',f.name,a.size)
        continue
    out.save(output,compress_level=3)
    records.append(dict(filename=f.name,plate=ref.name,plate_sha256=sha(ref),native_size=list(a.size),native_sha256=sha(f),target_size=list(out.size),target_sha256=sha(output),conversion=operation,original_pixels_preserved=bool(np.array_equal(np.array(a)[:1672],np.array(out)[:,:a.width]))))
for i,(suffix,order) in enumerate([('compare-entry','entry'),('compare-boss','boss')]):
    selected=[r for r in records if r['filename'].endswith(order+'.png')]
    if not selected:continue
    w,h=195,347
    board=Image.new('RGB',(w*4+30,h*((len(selected)+1)//2)+72*((len(selected)+1)//2)),(17,21,32));d=ImageDraw.Draw(board)
    for j,r in enumerate(selected):
        x=10+(j%2)*400;y=(j//2)*(h+72)+10
        d.text((x,y),r['filename'].replace('brave_guy_atmo_','').replace('.png','')+' | BASE                  TARGET',fill=(232,216,184))
        a=Image.open(p/'refs'/r['plate']);b=Image.open(p/'targets'/r['filename'])
        a.thumbnail((w,h),Image.Resampling.LANCZOS);b.thumbnail((w,h),Image.Resampling.LANCZOS)
        board.paste(a,(x,y+22));board.paste(b,(x+w+5,y+22))
    board.save(p/'qa'/(suffix+'.jpg'),quality=92)
w,h=195,347
board=Image.new('RGB',(w*6+70,(h+35)*2+40),(17,21,32));d=ImageDraw.Draw(board)
d.text((10,10),'AR-075 TARGETS | six stages | entry / boss',fill=(232,216,184))
for i,s in enumerate(['1-0','1-1','1-3','1-4','2-1','3-0']):
    for j,k in enumerate(['entry','boss']):
        f=p/'targets'/f'brave_guy_atmo_{s}_{k}.png'
        if not f.exists():continue
        x=10+i*(w+10);y=35+j*(h+35)
        d.text((x,y),s+' '+k,fill=(232,216,184))
        im=Image.open(f);im.thumbnail((w,h),Image.Resampling.LANCZOS);board.paste(im,(x,y+16))
board.save(p/'qa'/'contact.jpg',quality=92)
(p/'qa'/'manifest.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
print(len(records),'validated')
