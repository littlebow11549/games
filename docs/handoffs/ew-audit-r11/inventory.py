"""Generate the public review index from captured counts, never guessed scene budgets."""
import json
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parents[2]/'03_endless_war'
dest=root/'review/ew-audit/detail'
def load(file):return json.loads((here/file).read_text())
glb=load('glb.json')
hero=load('heroes.json')
props=load('props.json')
mon={r['key']:r['counts'] for n in ['beasts','cast'] for r in load(n+'.json')['rows']}
names={r['id']:r['nameZh'] for r in json.loads((root/'data/combat/enemies.json').read_text())['enemies']}
names.update(mini='小型巨獸',pao='狍鴞',kui='夔',di='帝江',model08='畢方',beast01='朱厭・決戰',beast02='相柳',guard='核心守衛',zhulong='燭龍',jiuwei='九尾狐',wenyao='文鰩',xuangui='旋龜',miner='礦工',yanlie='嚴烈')
names['beast01-maze']='朱厭・迷宮'
rows=[]
def add(key,title,group,pic,note,after=None,before=None,status='網格與材質'):
 d=glb.get(key,{})
 maps=d.get('maps',{})
 size=max((max(q) for q in maps.get('baseColor',[])),default=0)
 rows.append(dict(key=key,title=title,group=group,pic=pic,note=note,after=after,before=before or d.get('tri'),size=size,normal='normal' in maps,status=status))
for i,(name,id) in enumerate(zip('衛焰 沈霆 白芷 月璃 海瀾 石破'.split(),'weiyan shenting baizhi yueli hailan shipo'.split())):
 art=next(m for m in hero if m['id']==id and m['trial'] and not m['close'])
 note='曲面補強與服裝紋理。沿用原色圖，臉與手仍有簡化。'
 if i==1:note='槍身由六邊改為十六邊，加上分段握把和金屬束環。面數僅計人物。'
 if i in [3,4]:note='原件缺少法線圖。沿用色圖，增加衣摺、織紋與表面起伏。'
 if i==5:note='沿用成年造型，強化肩膀及衣甲起伏。盾面另列。'
 add('model0'+str(i+1),name,'隊員','hero'+str(i),note,art['meshes'][0][1])
add('model06-shield','石破・盾','隊員','hero5','看下方全身版本。重建盾緣曲面，增加甲片凹凸。',next(t[1] for t in art['meshes'] if t[0]=='Shipo_Shield'))
for key,counts in mon.items():
 f=next((k for k in glb if k.split('/')[-1]==key),key)
 group='巨獸與變身'
 note='沿原骨架和 UV 細化輪廓與凹槽。增加表面紋路，保留原色圖。'
 if counts[1]['projected']:note='近景版用 Tripo 原高模校正曲面，加上凹槽和微紋。沿用 2K 烘焙色圖。'
 if key.startswith('enemy') or key=='guard':group='敵人'
 if key in ['miner','yanlie']:group='其他人物'
 if key.startswith('enemy'):note='原件只有 1K 色圖。依外皮增加局部起伏與粗糙度，細化長邊。'
 if key=='enemy08':note='程式組裝機甲。增加立體零件，統計含組裝部件。'
 add(f,names[key],group,key,note,counts[1]['tris'],counts[0]['tris'],'高模投射' if counts[1]['projected'] else '網格與材質')
for id,name in zip(['pickup-shard','pickup-loot','pickup-supply','prop_stormtrain_head','prop_stormtrain_car','prop_echostele','prop_stormguardian','boathouse-fishing-boat-tripo-v2','prop_nestcore'],['世界碎片','戰利品','補給','列車車頭','列車車廂','回聲碑','守護像','船屋漁船','巢核']):
 a,b=props[id]
 status='網格與材質' if a['tri']!=b['tri'] else '僅材質'
 note='補上金屬與粗糙度遮罩。'+('沿切線補強外輪廓，保留 UV 接縫。' if status!='僅材質' else '保留原模型，遠景差異較小。')
 if id=='pickup-shard':status='倒影試樣';note='沿用 AR-061 原始網格、薄片厚度和缺角。以遊戲既有車站與列車畫面作鏡面倒影，獨立三視圖尚待核對。'
 add(id,name,'道具與載具',id,note,b['tri'],a['tri'],status)
for f in glb:
 if f in [r['key'] for r in rows]:continue
 if f.startswith('stage'):
  i=f[-1]
  add(f,'中央車站' if i=='1' else '反應爐街區','場景原檔','r37-field-1-1' if i=='1' else None,'保留原 GLB。另在場景層加入建築細節、飾件和材質。',status='場景層')
 elif f.endswith('-far'):
  add(f,names[f.split('/')[-1][:-4]]+'・遠景','輕量版本',None,'保留原始遠景檔以控制負載。近景投射數據不套用至此檔。',status='原檔保留')
 else:
  assert f=='half-sunken-fishing-boat'
  add(f,'舊版半沉漁船','輕量版本',None,'舊模型無色圖。船屋已採用另一艘 Tripo 漁船。',status='未啟用')
assert len(glb)==47 and len(rows)==48 and len(set(r['key'] for r in rows))==48
assert all((dest/'pairs'/(r['pic']+'.webp')).is_file() for r in rows if r['pic'])
(dest/'inventory.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')
