"""Build the offline 17d review from the same role catalog and art resolver as the game."""
import argparse
import base64
import html
import io
import json
import math
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

GAME = Path(__file__).resolve().parents[1]
RANKS = ['N','R','SR','SSR','UR','RAINBOW']
DUTIES = {'guard':'守護','attack':'輸出','heal':'治療','control':'控場'}
ROWS = {'front':'前排','back':'後排'}
INK = '#1e2634'
PAPER = '#fcfaf5'
BORDER = '#d3cbbd'
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
FONT_BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
COLORS = {'N':'#546554','R':'#245f80','SR':'#68568c','SSR':'#80601d','UR':'#763e7b','RAINBOW':'#345975'}


def catalog():
    query = """
      import {ROSTER} from './js/model.js';
      import {cardArt,cardPortrait} from './js/card-art.js';
      import {expansionProfiles} from './js/roster-expansion.js';
      const incoming=new Set(expansionProfiles.map(h=>h.id));
      console.log(JSON.stringify(ROSTER.filter(hero=>incoming.has(hero.id)).map(({id,name,rarity,row,duty,role,upcoming})=>({
        id,name,rarity,row,duty,role,upcoming,card:cardArt(id),face:cardPortrait(id)
      }))));
    """
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',query],cwd=GAME,text=True))


def thumb(path, size):
    with Image.open(path) as image:
        image.thumbnail(size,Image.Resampling.LANCZOS)
        buf=io.BytesIO()
        image.save(buf,format='WEBP',lossless=True,method=4)
    return base64.b64encode(buf.getvalue()).decode('ascii')


def verified(rows):
    assert len(rows)==len({h['id'] for h in rows})==23
    known={}
    for h in rows:
        hero=h['id']
        expected,card_size,face_size='assets/runtime/pic/heroes-17d/',(1024,1536),(512,512)
        assert h['rarity'] in RANKS and h['duty'] in DUTIES and h['row'] in ROWS,h
        for kind,size in [('card',card_size),('face',face_size)]:
            path=GAME/h[kind]
            assert h[kind]==expected+hero+'-'+kind+'.webp',(hero,kind,h[kind])
            with Image.open(path) as image:
                image.load()
                assert image.size==size and image.format=='WEBP',(path,image.size)
            # Equality detects accidental reuse across roles and any old v17a card still presented as a redraw.
            raw=path.read_bytes()
            former=GAME/'assets/runtime/pic/heroes-17a'/path.name
            assert not former.is_file() or raw!=former.read_bytes(),(hero,kind,'舊版圖相同')
            assert raw not in known,(path,known.get(raw))
            known[raw]=h[kind]
    return rows


def font(size,bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT,size,index=3)


def sheets(rows,out):
    by_tier=sorted(rows,key=lambda h:RANKS.index(h['rarity']))
    for rarity in RANKS:
        group=[h for h in by_tier if h['rarity']==rarity]
        cols=min(len(group),5)
        if len(group)==6: cols=3
        if len(group)==8: cols=4
        layout_rows=math.ceil(len(group)/cols)
        tw,th,margin,gap=312,540,32,14
        content_width=cols*tw+(cols-1)*gap
        width=max(530,2*margin+content_width)
        canvas=Image.new('RGB',(width,132+layout_rows*th+(layout_rows-1)*gap+30),PAPER)
        draw=ImageDraw.Draw(canvas)
        draw.text((margin,17),'星之旅途　角色立繪審稿',fill=INK,font=font(34,True))
        draw.text((margin,76),f'{rarity}　／　{len(group)} 位',fill=COLORS[rarity],font=font(22,True))
        draw.line((margin,113,canvas.width-margin,113),fill=BORDER,width=2)
        for i,h in enumerate(group):
            x=(width-content_width)//2+(i%cols)*(tw+gap); y=132+(i//cols)*(th+gap)
            with Image.open(GAME/h['card']) as art:
                art.thumbnail((tw,440),Image.Resampling.LANCZOS)
                canvas.paste(art,(x+(tw-art.width)//2,y))
            draw.text((x+4,y+452),h['name'],fill=INK,font=font(24,True))
            draw.text((x+4,y+490),h['role'],fill='#4a4a48',font=font(16))
        canvas.save(out/(rarity+'-立繪接觸表.webp'),lossless=True,method=4)

    board=Image.new('RGB',(6*216+48,4*242+102),PAPER)
    draw=ImageDraw.Draw(board)
    draw.text((24,17),'星之旅途　23 人頭像',font=font(36,True),fill=INK)
    for i,h in enumerate(by_tier):
        x=24+(i%6)*216
        y=90+(i//6)*242
        with Image.open(GAME/h['face']) as face:
            face.thumbnail((185,185),Image.Resampling.LANCZOS)
            board.paste(face,(x+(204-face.width)//2,y))
        draw.text((x+5,y+193),h['rarity']+'　'+h['name'],font=font(16,True),fill=COLORS[h['rarity']])
    board.save(out/'頭像-23人對照.webp',lossless=True,method=4)


CSS="""
:root{color-scheme:light;--ink:#202938;--muted:#58606c;--paper:#fcfaf5;--rule:#c9c4b9;--accent:#164e58}*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font-family:"Noto Sans TC","PingFang TC","Microsoft Jhenghei",sans-serif;line-height:1.45}
main{max-width:1520px;margin:auto;padding:clamp(16px,4vw,58px)}
header{border-bottom:2px solid var(--ink);padding-bottom:18px}h1{font-family:Georgia,"Noto Serif TC","Songti TC",serif;font-size:clamp(30px,4vw,56px);margin:4px 0 7px;line-height:1.17}header p{margin:0;color:var(--muted)}
nav{display:flex;gap:6px;flex-wrap:wrap;padding:20px 0}button{font:inherit;cursor:pointer;color:inherit}
nav button,.controls button,#close{min-height:44px;padding:6px 13px;background:#fffdf7;border:1px solid var(--rule);border-radius:5px}
nav button[aria-pressed=true],.controls button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:white}button:focus-visible{outline:3px solid #0862a2;outline-offset:3px}
.tier h2{margin:21px 0 12px;font-size:22px;border-bottom:1px solid var(--rule);padding-bottom:8px}.tier h2 span{color:var(--muted);font-size:15px;font-weight:400}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(190px,100%),1fr));gap:14px}.card{display:flex;flex-direction:column;text-align:left;min-width:0;padding:0;border:1px solid var(--rule);background:#fffefb;border-radius:5px;overflow:hidden}
.card:hover{border-color:var(--accent)}.thumb{width:100%;height:auto;aspect-ratio:2/3;display:block;object-fit:contain;background:#eeeae4}.name{padding:10px 11px 1px;font-size:18px}.meta{padding:2px 11px 10px;color:var(--muted);font-size:14px}.status{display:block;padding:0 11px 10px;color:#165661;font-weight:bold;font-size:13px}
[hidden]{display:none!important}dialog{width:min(96vw,1200px);max-width:100vw;max-height:96dvh;margin:auto;padding:0;color:var(--ink);background:#fcfbf6;border:1px solid var(--ink);border-radius:9px}dialog::backdrop{background:#111823da}
.modal-top{display:flex;justify-content:space-between;align-items:center;padding:8px 14px;gap:10px;border-bottom:1px solid var(--rule)}.modal-top h2{margin:0;font-size:clamp(17px,2vw,27px)}#info{margin:2px 0 0;color:var(--muted);font-size:14px}
.stage{display:flex;align-items:center;justify-content:center;background:#ebe7de;width:100%;height:min(67dvh,840px);overflow:auto}.stage img{display:block;width:100%;height:100%;object-fit:contain}.stage.zoom{display:block}.stage.zoom img{width:auto;height:auto;max-width:none;max-height:none;margin:0 auto}
.controls{padding:8px;display:flex;flex-wrap:wrap;justify-content:center;gap:6px}kbd{font:inherit}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media(max-width:600px){main{padding:14px}.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.name{font-size:15px}.meta,.status{font-size:12px}dialog{width:100%;max-height:98dvh}.stage{height:60dvh}.controls button{padding:6px 9px}.modal-top{padding:7px 10px}}
"""

SCRIPT="""
const rows=JSON.parse(document.getElementById('data').textContent);
const dialog=document.getElementById('viewer'),art=document.getElementById('full'),stage=document.querySelector('.stage');
const cards=[...document.querySelectorAll('.card')],tabs=[...document.querySelectorAll('nav button')];
let selected=0,kind='card',activeRank='全部',origin;
const current=()=>rows[selected];
function show(){
 const r=current(),label=kind==='card'?'完整立繪':'角色頭像';
 document.getElementById('who').textContent=r.name+'　'+r.rarity;
 document.getElementById('info').textContent=[r.row,r.role,r.status,r.upcoming?'尚未開放招募':''].filter(Boolean).join('　／　');
 art.hidden=true;art.alt=r.name+'・'+label;
 const source='data:image/webp;base64,'+document.getElementById(r.id+'-'+kind).textContent;
 art.src=source;art.decode().then(()=>{if(art.getAttribute('src')===source)art.hidden=false;},()=>{if(art.getAttribute('src')===source)document.getElementById('info').textContent='這張圖片未能載入';});
 stage.classList.remove('zoom');stage.scrollTo(0,0);
 document.getElementById('zoom').setAttribute('aria-pressed','false');
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===kind));
}
for(const b of cards)b.addEventListener('click',()=>{
    origin=b;selected=Number(b.dataset.i);kind='card';dialog.showModal();show();
});
document.getElementById('close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{art.removeAttribute('src');art.hidden=true;if(origin)origin.focus({preventScroll:true});});
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{kind=b.dataset.view;show()};
function move(delta){const list=rows.map((r,i)=>[r,i]).filter(([r])=>activeRank==='全部'||activeRank===r.rarity).map(([,i])=>i);
    selected=list[(list.indexOf(selected)+delta+list.length)%list.length];show()}
document.getElementById('prev').onclick=()=>move(-1);document.getElementById('next').onclick=()=>move(1);
dialog.addEventListener('keydown',ev=>{if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();move(ev.key==='ArrowLeft'?-1:1);}});
document.getElementById('zoom').onclick=ev=>{ev.currentTarget.setAttribute('aria-pressed',String(stage.classList.toggle('zoom')));stage.scrollTo(0,0)};
for(const b of tabs)b.onclick=()=>{activeRank=b.dataset.rank;for(const t of tabs)t.setAttribute('aria-pressed',String(t===b));
   for(const block of document.querySelectorAll('.tier'))block.hidden=activeRank!=='全部'&&block.dataset.rank!==activeRank;};
"""


def build(rows,out):
    art_bytes=[]
    sections=[]
    ordered=sorted(rows,key=lambda h:RANKS.index(h['rarity']))
    nav=''.join(f'<button type="button" data-rank="{rank}" aria-pressed="{str(rank=="全部").lower()}">{rank}</button>' for rank in ['全部',*RANKS])
    summary=[]
    for rank in RANKS:
        cards=[]
        for i,h in enumerate(ordered):
            if h['rarity']!=rank:continue
            hero=h['id']; name=html.escape(h['name'])
            status=''
            purpose=html.escape(h['role'])
            card=GAME/h['card']
            for kind in ['card','face']:
                source=base64.b64encode((GAME/h[kind]).read_bytes()).decode('ascii')
                art_bytes.append('<script type="application/octet-stream" id="'+hero+'-'+kind+'">'+source+'</script>')
            descriptor=status or ('尚未開放招募' if h.get('upcoming') else '')
            badge=f'<span class="status">{descriptor}</span>' if descriptor else ''
            cards.append(f'<button type="button" class="card" data-i="{i}" data-id="{hero}" aria-haspopup="dialog" aria-label="查看{name} {rank}"><img class="thumb" width="224" height="336" src="data:image/webp;base64,{thumb(card,(224,336))}" loading="lazy" alt=""><b class="name">{name}</b><span class="meta">{ROWS[h["row"]]}・{purpose}</span>{badge}</button>')
            summary.append({**{key:h[key] for key in ('id','name','rarity','role')},'upcoming':bool(h.get('upcoming')),'row':ROWS[h['row']],'status':status})
        sections.append(f'<section class="tier" data-rank="{rank}"><h2>{rank}　<span>{len(cards)} 位</span></h2><div class="grid">{"".join(cards)}</div></section>')
    metadata=json.dumps(summary,ensure_ascii=False).replace('<','\\u003c')
    body='''<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>星之旅途｜角色立繪審稿</title><style>'''+CSS+'''</style></head><body><main><header><h1>星之旅途・新增角色立繪審稿</h1><p>新增 23 位隊員　／　點選角色可查看完整立繪與頭像。</p></header><nav aria-label="依稀有度篩選">'''+nav+'</nav>'+''.join(sections)+'''</main><dialog id="viewer" aria-labelledby="who" aria-describedby="info"><div class="modal-top"><div><h2 id="who"></h2><p id="info"></p></div><button type="button" id="close" autofocus>關閉</button></div><div class="stage"><img id="full" alt="" hidden></div><div class="controls"><button type="button" id="prev" aria-label="上一位角色">← 上一位</button><button type="button" data-view="card">立繪</button><button type="button" data-view="face">頭像</button><button type="button" id="zoom" aria-pressed="false">原始尺寸</button><button type="button" id="next" aria-label="下一位角色">下一位 →</button></div></dialog><script type="application/json" id="data">'''+metadata+'</script>'
    path=out/'星之旅途-23位新增角色立繪審稿.html'
    with path.open('w',encoding='utf-8') as stream:
        stream.write(body)
        for entry in art_bytes:stream.write(entry)
        stream.write('<script>'+SCRIPT+'</script></body></html>')
    sheets(ordered,out)
    print(path)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    roster=verified(catalog())
    args.output.mkdir(parents=True,exist_ok=True)
    build(roster,args.output)
