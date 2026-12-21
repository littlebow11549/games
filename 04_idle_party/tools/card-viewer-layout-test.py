"""Verify equal viewport frames and uncropped real game art on phones and desktop."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test

ROOT=Path(__file__).resolve().parents[1]
SIZES=[(320,568),(390,844),(1366,900)]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass


def measure(page,source):
    dialog=page.locator('#card-viewer:modal')
    art=dialog.locator('[data-art-image]')
    expect(art).to_be_visible()
    p=art.evaluate("""async image=>{
      await image.decode();
      const stage=image.closest('[data-art-stage]'),d=stage.closest('dialog');
      const box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]};
      return {size:[innerWidth,innerHeight],frame:box(d),stage:box(stage),image:box(image),
        scale:[image.naturalWidth,image.naturalHeight],fit:getComputedStyle(image).objectFit,
        scroll:[stage.scrollWidth-stage.clientWidth,stage.scrollHeight-stage.clientHeight],
        source:image.getAttribute('src')};
    }""")
    with Image.open(ROOT/source) as original: assert p['scale']==list(original.size),(source,p)
    assert p['source']==source,(p,source)
    fx,fy,fw,fh=p['frame']; sx,sy,sw,sh=p['stage']; ix,iy,iw,ih=p['image']
    assert fw>160 and fh>220 and fx>=-1 and fy>=-1 and fx+fw<=p['size'][0]+1 and fy+fh<=p['size'][1]+1,p
    assert sw>100 and sh>150 and max(p['scroll'])<=1,p
    assert ix>=sx-1 and iy>=sy-1 and ix+iw<=sx+sw+1 and iy+ih<=sy+sh+1,p
    ratio=p['scale'][0]/p['scale'][1]
    assert p['fit']=='contain' or abs(iw/ih-ratio)<.01,p
    # Every image must use the same fitting area; either CSS contain or an
    # intrinsically sized element can implement it. Neither permits clipping.
    relative=min(sw/p['scale'][0],sh/p['scale'][1])
    displayed=(min(iw,ih*ratio),min(ih,iw/ratio))
    assert abs(displayed[0]-relative*p['scale'][0])<=2 and abs(displayed[1]-relative*p['scale'][1])<=2,p
    return p


def check(browser,base,size):
    width,height=size
    ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
    ctx.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.abort())
    page=ctx.new_page()
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'?dev=all&screen=draw');register_for_test(page)
    panel=page.locator('#panel')
    assets=page.evaluate("""async ()=>{const {ROSTER}=await import('./js/model.js');
      const {cardArt}=await import('./js/card-art.js');return Object.fromEntries(ROSTER.map(h=>[h.id,cardArt(h.id)]));}""")
    frames={}
    out=Path(getenv('CARD_VIEWER_EVIDENCE')) if getenv('CARD_VIEWER_EVIDENCE') else None
    if out:out.mkdir(parents=True,exist_ok=True)

    def inspect(trigger,source,label,rotate=False):
        trigger.click()
        measured=measure(page,source); frame=measured['frame']
        if not frames:frames['reference']=frame
        assert all(abs(x-y)<=1 for x,y in zip(frames['reference'],frame)),(size,label,frames['reference'],frame)
        if out and label in ('梨栖常駐展示','霓嵐常駐展示','霜垣橫向原稿'):
            page.screenshot(path=out/f'{width}-{label}.png')
        if rotate:
            page.set_viewport_size({'width':height,'height':width})
            page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            measure(page,source)
            page.set_viewport_size({'width':width,'height':height})
            page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            restored=measure(page,source)['frame']
            assert all(abs(x-y)<=1 for x,y in zip(frame,restored)),(frame,restored)
        page.keyboard.press('Escape')
        expect(page.locator('#card-viewer')).to_have_count(0)
        try:
            expect(trigger).to_be_focused()
        except AssertionError:
            raise AssertionError((size,label,'關閉後焦點',page.evaluate('document.activeElement?.outerHTML.slice(0,200)'))) from None
        return measured['scale']

    for hero,label in [('kuroha','梨栖常駐展示'),('neon','霓嵐常駐展示')]:
        panel.locator(f'[data-permanent-showcase="{hero}"]').click()
        inspect(panel.locator(f'.summon-banner [data-view-art="{hero}"]'),assets[hero],label)
    page.goto(base+'?dev=all&screen=archive')
    panel.locator('[data-guide-id="frostbear"]').click()
    inspect(panel.locator('.archive-details [data-view-art="frostbear"]'),assets['frostbear'],'霜垣直式立繪')
    landscape='assets/runtime/pic/archive/frostbear-archive.webp'
    size_of_sheet=inspect(panel.get_by_role('button',name='查看角色設定頁'),landscape,'霜垣橫向原稿',rotate=size==(390,844))
    assert size_of_sheet[0]>size_of_sheet[1]
    page.goto(base+'?dev=all&screen=roster')
    panel.locator('[data-inspect="selevna"]').click()
    inspect(page.locator('#hero-detail-modal [data-view-art="selevna"]'),assets['selevna'],'星宮名冊')
    page.goto(base+'?dev=all&screen=armory')
    panel.locator('[data-armory-hero]').select_option('kuroha')
    inspect(panel.locator('.kit-header [data-view-art="kuroha"]'),assets['kuroha'],'梨栖裝備')
    page.goto(base+'?dev=all&screen=training')
    panel.locator('.train-select select').select_option('neon')
    inspect(panel.locator('.train-hero [data-view-art="neon"]'),assets['neon'],'霓嵐養成')
    page.goto(base+'?dev=all&screen=draw')
    panel.locator('[data-pool-currency="ticket"]').click()
    page.evaluate('Math.random=()=>0')
    panel.locator('[data-ticket-draw="1"]').click()
    journal=page.locator('.summon-journal')
    hero=journal.locator('.journal-detail').get_attribute('data-hero')
    inspect(journal.locator('.journal-art-open'),assets[hero],'旅冊揭曉')
    journal.get_by_role('button',name='完成').click()
    inspect(panel.locator('.result-landing [data-view-art]').first,assets[hero],'招募結果')
    panel.locator('.result-pool-link').click()
    panel.locator('[data-open="history"]').click()
    inspect(panel.locator('.wish-history [data-view-art]').first,assets[hero],'招募歷史')
    assert not errors,errors
    print('PASS',size,'frame',frames['reference'],'10 real large-art entry points, landscape and portrait originals',flush=True)
    ctx.close()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as server:
        thread=Thread(target=server.serve_forever,daemon=True);thread.start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=which('chromium'))
                for size in SIZES:check(browser,f'http://127.0.0.1:{server.server_port}/',size)
                browser.close()
        finally:server.shutdown();thread.join()
