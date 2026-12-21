"""Exercise the candidate's real codex, party, field portraits and banner at phone size."""
from os import environ
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright


class Files(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


root = Path(__file__).resolve().parents[1]
captures = Path(environ['ROSTER_QA_CAPTURES']) if environ.get('ROSTER_QA_CAPTURES') else None
if captures:
    captures.mkdir(parents=True,exist_ok=True)
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Files, directory=root))
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
base = f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page(viewport={'width':390, 'height':844}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda r: r.continue_() if urlparse(r.request.url).hostname=='127.0.0.1' else r.abort())
        page.goto(base+'?dev=all')
        page.locator('#device-register').click()
        page.locator('#entry-go').click()
        page.locator('.station-trigger').click()
        page.locator('#station-menu [data-codex-open]').click()
        expect(page.locator('#codex-roster-select option')).to_have_count(36)
        ids = page.locator('#codex-roster-select option').evaluate_all('(o)=>o.map(x=>x.value)')
        for key in ids:
            page.locator('#codex-roster-select').select_option(key)
            page.wait_for_function("""id=>{
                const i=document.querySelector('#codex-sheet');
                return !i.hidden && i.src.endsWith('/heroes-17a/'+id+'-card.webp') &&
                  i.naturalWidth===1024 && i.naturalHeight===1536;
            }""",arg=key,timeout=5000)
            expect(page.locator('#codex-skills dt')).to_have_count(4)
            if key in ('spring-crown','eclipse-bell'):
                expect(page.locator('#codex-role')).to_contain_text('尚未開放招募')
            if captures and key=='spring-crown':
                page.screenshot(path=str(captures/'泉冕-人物誌.png'))
        faces=page.locator('[data-codex-character] img').evaluate_all(
            'async imgs=>Promise.all(imgs.map(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]}))')
        assert all(size==[512,512] for size in faces),faces
        page.locator('[data-codex-close]').click()
        page.goto(base+'?dev=all&screen=roster')
        expect(page.locator('.atlas-card')).to_have_count(36)
        assert 'undefined' not in page.locator('#panel-body').inner_text()
        page.locator('[data-inspect="eclipse-bell"]').click()
        expect(page.locator('[data-inspected="eclipse-bell"]')).to_be_visible()
        if captures:
            page.screenshot(path=str(captures/'蝕律-隊員詳情.png'))
        # Call the production renderer with four actual, newly recruited squad members.
        fields=page.evaluate("""async ()=>{
          const {createScene}=await import('/js/scene.js');
          const {createState,act,encounter}=await import('/js/model.js');
          const state=createState(true);
          const keys=['reed-shield','eclipse-bell','kite-shot','spring-crown'];
          for(const [slot,id] of keys.entries()){
            if(!act(state,'swap',{slot,id}).ok)throw Error('Unable to place '+id);
          }
          encounter(state,true);
          const canvas=document.createElement('canvas');
          canvas.width=390;canvas.height=430;canvas.style='width:390px;height:430px';
          document.body.append(canvas);
          const ctx=canvas.getContext('2d'), original=ctx.drawImage.bind(ctx), painted=new Set();
          ctx.drawImage=(im,...rest)=>{
            if(im.src?.includes('/heroes-17a/'))painted.add(im.src.split('/').pop());
            return original(im,...rest);
          };
          const scene=createScene(canvas);
          for(let i=0;i<120 && painted.size<4;i++){
            scene.render(state,i/30);await new Promise(r=>setTimeout(r,40));
          }
          canvas.remove();
          return [...painted].sort();
        }""")
        assert fields==sorted(key+'-face.webp' for key in ['reed-shield','eclipse-bell','kite-shot','spring-crown']),fields
        page.goto(base+'?dev=all&screen=draw')
        page.locator('.atlas-tabs [data-open="featured"]').click()
        goals=page.locator('[data-featured-target]').evaluate_all('(e)=>e.map(n=>n.dataset.featuredTarget)')
        assert goals==['queen','frostbear'],goals
        assert not errors,errors
        print('PASS 36 codex cards (1024×1536), 36 independent 512² portraits, 144 skill entries, four new field pieces and original featured targets.')
        browser.close()
finally:
    server.shutdown()
    thread.join()
