from PIL import Image,ImageDraw
from pathlib import Path
import json, hashlib
p=Path(__file__).resolve().parent.parent
records=[]
files=sorted((p/'native').glob('*.png'))
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
for f in files:
    src=p/'refs'/('plate_'+f.stem+'.webp')
    im=Image.open(f).convert('RGB')
    w,h=im.size
    if (w,h) not in [(940,1672),(940,1673)]:raise ValueError((f.name,im.size))
    crop=im.crop((0,0,940,1672))
    final=Image.new('RGB',(941,1672))
    final.paste(crop)
    final.paste(crop.crop((939,0,940,1672)),(940,0))
    outfile=p/'targets'/('brave_guy_atmo_'+f.stem+'.png')
    final.save(outfile,optimize=True)
    assert Image.open(outfile).size==(941,1672)
    assert final.crop((0,0,940,1672)).tobytes()==crop.tobytes()
    assert final.crop((940,0,941,1672)).tobytes()==crop.crop((939,0,940,1672)).tobytes()
    records.append({'filename':outfile.name,'reference':src.name,'reference_sha256':sha(src),'native':f.name,'native_sha256':sha(f),'native_dimensions':[w,h],'target_dimensions':[941,1672],'normalization':'repeat rightmost 1-pixel column; exclude last native row only if 1673; no scaling','sha256':sha(outfile),'color_mode':'RGB','visual_check':'before/after paired: recognisable camera angle, avatar placement, floor motif and walkable geometry; finer texture and lighting changed; minute generative deviations possible; target not runtime QA'})
(p/'qa'/'manifest.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
b=Image.new('RGB',(7*230,2*425),'#14212c');d=ImageDraw.Draw(b)
for i,f in enumerate(files):
 target=p/'targets'/('brave_guy_atmo_'+f.stem+'.png')
 im=Image.open(target);im.thumbnail((225,400))
 x=(i//2)*230;y=(i%2)*425
 b.paste(im,(x,y));d.text((x+3,y+402),f.stem,fill='white')
b.save(p/'qa'/'target_overview.png')
print(len(records), 'targets verified exact pixels')
