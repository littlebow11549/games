"""Export the linked bestiary and its print edition from the approved game art."""
import json,sys,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True,parents=True)
cards=json.loads((root/'assets/records/idle_party_bestiary.json').read_text())
assets=root/'assets/runtime/pic'
def monster(c):return (assets/'monsters-art10'/(c['id']+'.webp')).as_uri()
def scene(c):return (assets/'expedition-25e'/(c['region']+'.webp')).as_uri()

css="""
@page{size:1200px 800px;margin:0}
*{box-sizing:border-box}
body{margin:0;background:#1a1826;color:#282038;font-family:'Noto Sans CJK TC';-webkit-print-color-adjust:exact}
a{color:inherit;text-decoration:none}
article{width:1200px;height:800px;position:relative;overflow:hidden;break-after:page;background:#fbf5e9}
article:last-child{break-after:auto}
h1,h2,h3,p{margin:0}
h1,h2,h3{font-family:'Noto Serif CJK TC';font-weight:900}
header,footer{display:flex;align-items:center;justify-content:space-between}
header{padding:26px 48px 20px;border-bottom:1px solid #cabda9;font-size:20px;font-weight:700;letter-spacing:3px}
header b{font:normal 15px Georgia;letter-spacing:4px;color:#936331}
footer{position:absolute;bottom:0;left:48px;right:48px;height:58px;border-top:1px solid #cabda9;font-size:16px;letter-spacing:2px}
footer b{font:italic 20px Georgia}
.cover{background:#1c192e;color:#ffefcd}
.cover:before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#19172a 1%,#19172adc 35%,#19172a26 90%),linear-gradient(0deg,#19172a 0%,transparent 69%),var(--sky) center 36%/cover}
.cover:after{content:'';position:absolute;inset:26px;border:1px solid #e2bb765e;pointer-events:none}
.cover section{position:absolute;left:83px;top:185px;z-index:1}
.cover h1{font-size:107px;letter-spacing:8px;line-height:1.4;text-shadow:0 3px 18px #24142e}
.cover p{letter-spacing:8px;font:700 26px 'Noto Serif CJK TC';color:#f7d396}
.cover em{font:19px Georgia;letter-spacing:6px;color:#edd2ab}
.cover img{position:absolute;right:39px;top:67px;width:650px;height:650px;object-fit:contain;filter:drop-shadow(6px 12px 18px #1e102886)}
.cover aside{position:absolute;bottom:78px;left:83px;font-size:19px;letter-spacing:3px}
.cover aside span{color:#f4c989}
.index{background:#241e34;color:#fff1d0}
.index header,.index footer{border-color:#ad8a616e}
.index header b{color:#edca93}
.index main{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(5,117px);grid-auto-flow:column;column-gap:30px;row-gap:8px;margin:20px 38px}
.group{display:grid;grid-template-columns:153px 1fr 1fr 1fr;align-items:center;background:#332942;border:1px solid #59445e;border-radius:7px;padding:6px 9px}
.group h3{font-size:21px;margin:3px 0 4px}
.group div{padding-left:9px;border-left:2px solid #deae75}
.group span{font:italic 18px Georgia;color:#efc689}
.group a{text-align:center;font-size:16px;color:#f6ecf2}
.group a:last-child{color:#ffd389}
.group img{display:block;height:71px;width:100%;object-fit:contain;margin-bottom:3px}
.entry main{display:grid;grid-template-columns:505px 1fr;gap:45px;margin:32px 48px 0}
.figure{height:598px;position:relative;border-radius:5px;overflow:hidden;background:linear-gradient(180deg,#1c142e45,#1a192f6b 54%,#191629df),var(--sky) center/cover}
.figure:before{content:'';position:absolute;inset:12px;border:1px solid #ffebaf90}
.figure img{position:absolute;top:55px;left:17px;width:471px;height:465px;object-fit:contain;filter:drop-shadow(1px 6px 5px #180d2b80)}
.figure p{position:absolute;bottom:26px;left:30px;color:#fff6d6;letter-spacing:3px;font-weight:700;font-size:17px}
.meta{display:flex;align-items:center;justify-content:space-between;color:#835326;letter-spacing:2px;font-size:17px;font-weight:700}
.meta span{font:italic 22px Georgia}
.entry h2{font-size:56px;letter-spacing:4px;line-height:1.45;margin:3px 0 0}
.entry h3{font-size:19px;letter-spacing:2px;color:#795029;margin-bottom:7px}
.tag{color:#fff6d9;background:#42334d;padding:7px 15px;display:inline-block;font-size:17px;letter-spacing:2px}
.story{font:600 22px/1.75 'Noto Serif CJK TC';margin:20px 0}
.block{border-top:1px solid #d6c7b3;padding:14px 0}
.block p{font-size:18px;line-height:1.55}
.row{display:grid;grid-template-columns:97px 1fr;gap:5px 0;border-top:1px solid #d6c7b3;padding:16px 0 0;font-size:18px;line-height:1.55}
.row strong{color:#795029}
.rule{font-weight:700}
"""
def field(c):return f"""style="--sky:url('{scene(c)}')" """
def sheet(body,css=css):return f'<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>星之旅途｜遠征怪物誌</title><style>{css}</style><body>{body}</body></html>'
cover=f"""<article class="cover" {field(cards[0])}><section><p>星之旅途　／　遠征手記</p><h1>怪物誌</h1><em>FIELD BESTIARY</em></section><img src="{monster(cards[2])}"><aside>十個地區　<span>✦</span>　二十種巡獸　<span>✦</span>　十位首領</aside></article>"""
table='<article id="list" class="index"><header>十區索引　／　遠征怪物誌<b>01 — 30　 ·　 FIELD INDEX</b></header><main>'
for n in range(10):
    group=cards[n*3:n*3+3]
    table+=f'<section class="group"><div><span>{n+1:02d}</span><h3>{group[0]["zone"]}</h3></div>'
    for j,c in enumerate(group):
        table+=f'<a href="#id{n*3+j}"><img src="{monster(c)}">{c["name"]}</a>'
    table+='</section>'
table+='</main><footer>每區由左至右為兩種巡獸與第 50 關首領。每個地區各有 50 關。<b>星之旅途　✦　30</b></footer></article>'
entries=''
for i,c in enumerate(cards):
    name=c['name']
    where=c['where']+'，共 '+str(c['count'])+' 場。'
    side=f'<strong>副本</strong><div>{c["side"]}</div>' if c['side'] else ''
    hint=f'<p>{c["hint"]}</p>' if c['hint'] else ''
    entries+=f"""<article class="entry" id="id{i}"><header><a href="#list">星之旅途　／　遠征怪物誌</a><b>FIELD　{1+i//3:02d}　 ·　 {c['zone']}</b></header>
    <main><section class="figure" {field(c)}><img src="{monster(c)}"><p>✦　{c['zone']}　／　{c['kind']}</p></section>
    <section><div class="meta">{c['kind']}　／　{c['type']}<span>No. {1+i:02d}</span></div><h2>{name}</h2>
    <div class="tag">{c['mark']}</div>
    <p class="story">{c['story']}</p><div class="block"><h3>造型設計</h3><p>{c['look']}</p></div>
    <div class="block"><h3>戰鬥機制</h3><p class="rule">{c['tell']}</p>{hint}</div>
    <div class="row"><strong>各難度</strong><div>{where}</div>{side}</div></section></main>
    <footer><a href="#list">‹　返回十區索引</a><div>角色設定稿　／　{c['zone']}</div><b>{i+1:02d}　/　30</b></footer></article>"""
with sync_playwright() as pw,pw.chromium.launch(executable_path=shutil.which('chromium')) as browser:
    page=browser.new_page(viewport={'width':1200,'height':800},device_scale_factor=2)
    base='http://127.0.0.1/print/'
    page.route(base+'**',lambda r:r.fulfill(path=assets/r.request.url[len(base):]))
    def render(data):
        page.set_content(sheet(data).replace(assets.as_uri()+'/',base))
        page.evaluate("document.fonts.ready")
        assert page.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
    render(cover+table+entries)
    assert page.evaluate("""Array.from(document.querySelectorAll('.entry')).every(e=>e.querySelector('.row').getBoundingClientRect().bottom < e.querySelector('footer').getBoundingClientRect().top-4)""")
    page.pdf(path=out/'星之旅途-遠征怪物誌.pdf',prefer_css_page_size=True,print_background=True)
    render(table)
    page.screenshot(path=out/'十區怪物總覽.png')
