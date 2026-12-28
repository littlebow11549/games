from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from hashlib import sha256
import json
r=Path(__file__).parent
# Pick latest visually accepted source (selected by hand after looking at all views).
selected={
 'P10': ('office_kitchenette','P10.png'),
 'P11': ('conference_projection','P11_v2.png'),
 'P12': ('comment_wall','P12_v2.png'),
 'P13': ('executive_desk','P13_v2.png'),
 'P14': ('frosted_partition','P14_v2.png'),
 'P15': ('crystal_ribs_obsidian_throne','P15_v2.png'),
}
board=Image.new('RGB',(1800,1240),(24,27,42));d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
rows=[]
for i,(k,(name,src)) in enumerate(selected.items()):
 im=Image.open(r/'originals'/src).convert('RGB');native=list(im.size);out=r/'ref'/f'brave_guy_eyeprop_{k}_{name}.png'
 if im.size==(1536,1024):
  # No resampling or reencoding if already RGB PNG exact.
  out.write_bytes((r/'originals'/src).read_bytes())
 else:
  im.thumbnail((1536,1024),Image.Resampling.LANCZOS)
  b=Image.new('RGB',(1536,1024),im.getpixel((0,0)));b.paste(im,((1536-im.width)//2,(1024-im.height)//2));b.save(out)
 rows.append(dict(id=k,name=out.name,mother=src,native=native,final=list(Image.open(out).size),sha256=sha256(out.read_bytes()).hexdigest(),source_sha256=sha256((r/'originals'/src).read_bytes()).hexdigest(),views=8 if k in ['P11','P15'] else 4,review='concept only; engineering dimensions in AR071 control'))
 im=Image.open(out);im.thumbnail((860,535));x=(i%3)*600+20;y=(i//3)*620+28
 im.thumbnail((560,490));board.paste(im,(x,y));d.text((x,y+im.height+14),f'{k}  {name}',fill='#eee6d3',font=font)
board.save(r/'qa/p10-p15_overview.png')
(r/'qa/manifest.json').write_text(json.dumps(rows,indent=2))
print(json.dumps(rows,indent=2))
