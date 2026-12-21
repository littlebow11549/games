"""Exercise real dungeon canvases with a local review party, never a public account."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

def run(browser,base,width,height,mode):
    ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion=mode)
    ctx.route('**/*',lambda route: route.continue_() if urlsplit(route.request.url).netloc==urlsplit(base).netloc else route.abort())
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e: (errors.append(str(e)),print(e,flush=True)))
    page.set_default_timeout(15000)
    dest=os.environ.get('DUNGEON_EVIDENCE')
    def capture(name):
        if dest:
            page.screenshot(path=Path(dest)/f'{width}-{name}.png')
    page.goto(base+'?dev=all&screen=expeditions')
    register_for_test(page)
    # Use a trained review team to finish the vault branch without manual healing.
    expect(page.locator('[data-side-start="boss"]')).to_be_visible()
    page.goto(base+'js/model.js')
    page.evaluate("""()=>{
      const key='idle_party.save.dev.season-r3.v1';
      const s=JSON.parse(localStorage[key]);
      for(const hero of s.party) { hero.level=28; hero.maxHp+=200; hero.hp=hero.maxHp; }
      localStorage[key]=JSON.stringify(s);
    }""")
    for kind in ['boss','supply','explore','material']:
        page.goto(base+'?dev=all&screen='+('material' if kind=='material' else 'expeditions'))
        if kind=='material':
            page.locator('[data-mat="materialStart"]').first.click()
            page.locator('[data-mat-basic]').click()
            page.wait_for_timeout(680)
            capture('material')
            expect(page.locator('.mat-terminal')).to_be_visible()
            break
        page.locator('[data-side-start="'+kind+'"]').click()
        canvas=page.locator('canvas.side-field')
        expect(canvas).to_be_visible()
        if kind=='supply':
            first=canvas.element_handle()
        page.wait_for_timeout(310 if kind=='supply' else 725)
        capture(kind)
        if kind=='supply':
            expect(page.locator('.side-arena')).to_have_attribute('data-room','supply/2/')
            assert canvas.evaluate('(canvas,first)=>canvas===first',first)
            page.wait_for_timeout(250)
            capture('room2')
        elif kind=='explore':
            page.locator('[data-side-route="vault"]').click()
            expect(canvas).to_have_attribute('data-art-zone','vault')
            page.wait_for_timeout(300)
            capture('vault')
        if kind=='boss':
            canvas.evaluate("""node=>{
              new MutationObserver(()=>window.outcome=node.dataset.outcome)
                .observe(node,{attributes:true,attributeFilter:['data-outcome']})
            }""")
            page.locator('[data-side-slot="1"][data-side-cast="ultimate"]').click()
            if mode=='no-preference':
                canvas.scroll_into_view_if_needed()
                page.wait_for_selector('canvas[data-outcome="victory"]')
                page.wait_for_timeout(230)
                capture('fall')
        expect(page.locator('.side-result')).to_have_attribute('data-result','won',timeout=22000)
        if kind=='boss':
            assert page.evaluate('window.outcome')=='victory'
        page.locator('[data-side-leave]').click()
        expect(page.locator('#panel')).to_be_hidden()
    assert not errors,errors
    ctx.close()
    print('PASS',width,mode,'boss, supply rooms, vault choice and material',flush=True)

if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        try:
            for size in [(390,844,'no-preference'),(320,568,'reduce')]:
                run(browser,f'http://127.0.0.1:{server.server_port}/04_idle_party/',*size)
        finally:
            browser.close()
            server.shutdown()
