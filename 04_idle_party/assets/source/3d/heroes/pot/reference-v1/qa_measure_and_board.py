from pathlib import Path
import shutil, hashlib, json, zipfile
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy.ndimage import label
root=Path('/workspace/shared/ar110/ar101'); stage=root/'stage'
target=stage/'docs/art-requests/refs/ar101-star-heroes'
source=stage/'04_idle_party/assets/source/3d/heroes/pot/reference-v1'
handoff=stage/'docs/handoffs'
for p in (target,source,handoff):p.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for src,dst in [('native-turnaround-final.png','pot_turnaround_v1.png'),('native-pan-final.png','pot_pan_v1.png')]:
    shutil.copy2(root/src,target/dst)
    assert sha(root/src)==sha(target/dst)
for name in ['native-turnaround-first.png','native-turnaround-belt-fix.png','native-pan-first.png','generation-prompts.json','AR101_design_plan.md']:
    shutil.copy2(root/name,source/name)
def measure(p,n):
    im=Image.open(p).convert('RGB'); a=np.array(im)
    m=((a.max(2).astype(int)-a.min(2))>30)|(a.mean(2)<105)|(a.mean(2)>190)
    lab,k=label(m); count=np.bincount(lab.ravel()); order=np.argsort(count[1:])[-n:]+1
    boxes=[]
    for idx in order:
        y,x=np.where(lab==idx); boxes.append([int(x.min()),int(y.min()),int(x.max()),int(y.max())])
    boxes.sort(key=lambda b:b[0])
    return dict(size=list(im.size),mode=Image.open(p).mode,bboxes_inclusive=boxes,heights=[b[3]-b[1]+1 for b in boxes],widths=[b[2]-b[0]+1 for b in boxes],bottoms=[b[3] for b in boxes],gaps=[boxes[i+1][0]-boxes[i][2]-1 for i in range(n-1)],sha256=sha(p),bytes=p.stat().st_size)
body=measure(target/'pot_turnaround_v1.png',4);pan=measure(target/'pot_pan_v1.png',3)
assert body['size']==[2172,724] and pan['size']==[1774,887]
assert min(body['gaps'])>=40 and min(pan['gaps'])>=100
assert max(body['heights'])-min(body['heights'])<=5
assert max(body['bottoms'])-min(body['bottoms'])<=1
assert max(pan['heights'])-min(pan['heights'])<=5
for a in [body,pan]:
    assert min(b[0] for b in a['bboxes_inclusive'])>0 and min(b[1] for b in a['bboxes_inclusive'])>0 and max(b[2] for b in a['bboxes_inclusive'])<a['size'][0]-1 and max(b[3] for b in a['bboxes_inclusive'])<a['size'][1]-1
# head landmarks checked visually in actual native images, from hair crest to chin.
chin_y=[273,273,None,272]
ratios=[round(body['heights'][i]/(chin_y[i]-body['bboxes_inclusive'][i][1]+1),3) if chin_y[i] else None for i in range(4)]
assert all(2.5<=x<=3 for x in ratios if x is not None)
body['head_ratio_hair_to_chin_manual']=ratios
body['chin_y_manual']=chin_y
body['front_back_hand_finger_count_visual']=[5,5,5,5]
body['profile_visible_finger_count_visual']=[5,5]
body['view_order']=['front','nose_left','back','nose_right']
body['belt_geometry']='Front viewer-left hammer/towel, viewer-right brass tools; back viewer-right hammer/towel, viewer-left brass tools; profiles match. Small detail/strap width varies slightly.'
pan['view_order']=['interior','edge-on','underside'];pan['repair_plate']='front lower viewer-right and back lower viewer-left same repair site; six rivets both; visible edge on profile'
pan['rim_diameter_pixels_front_back']=pan['widths'][0],pan['widths'][2]
qa={'tool':'PIL RGB analysis, connected foreground components heuristic max-channel spread >30 or luminance <105 or >190; manual landmark visual inspection, not real geometric 3D orthography validation','body':body,'pan':pan,'prior_candidates':[dict(file=p.name,sha256=sha(p),bytes=p.stat().st_size) for p in sorted(source.glob('native-*.png'))],'references':[dict(file=p.name,sha256=sha(p)) for p in (root/'pot-card.webp',root/'pot-back.webp',root/'battle.webp')],'points':0,'runtime_changes':False}
(target/'AR101_QA_v1.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
# Review board, never used as a model source, only smaller proportional panel displays.
W=1920; H=1570
canvas=Image.new('RGB',(W,H),(23,27,37));d=ImageDraw.Draw(canvas)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
fontb='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def txt(x,y,s,sz=28,color=(244,238,226),bold=False):
    d.text((x,y),s,font=ImageFont.truetype(fontb if bold else font,sz),fill=color)
def cropfit(p,box):
    i=Image.open(p).convert('RGB');i.thumbnail((box[2]-box[0],box[3]-box[1]),Image.Resampling.LANCZOS);x=box[0]+(box[2]-box[0]-i.width)//2;y=box[1]+(box[3]-box[1]-i.height)//2;canvas.paste(i,(x,y));return x,y,i.width,i.height
txt(48,28,'AR-101｜星之旅途　陶阿圓建模設定 v1',38,bold=True)
txt(50,84,'圖稿候選（非模型）｜原生尺寸保存｜0 點｜等待熊隊長確認',22,color=(194,205,214))
txt(48,139,'01 角色 T 字四視圖｜正面・左向・背面・右向',28,bold=True)
cropfit(target/'pot_turnaround_v1.png',(48,182,1872,790))
for x,s in [(300,'正面'),(735,'左向'),(1130,'背面'),(1580,'右向')]: txt(x,794,s,21)
txt(48,850,'02 平底鍋｜鍋內・側面・鍋底',28,bold=True)
cropfit(target/'pot_pan_v1.png',(48,892,1280,1500))
txt(1307,900,'既有角色原畫',24,bold=True)
cropfit(root/'pot-card.webp',(1307,942,1550,1420))
cropfit(root/'pot-back.webp',(1558,1010,1872,1354))
txt(50,1510,'原稿保留：四視圖 2172 × 724｜鍋三視圖 1774 × 887',23)
canvas.save(target/'AR101_review_board_v1.png')
print(json.dumps({'body':body,'pan':pan},ensure_ascii=False,indent=2))
