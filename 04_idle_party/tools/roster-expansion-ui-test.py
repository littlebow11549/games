"""Exercise the candidate's real codex, party, field portraits and banner at phone size."""
from os import environ
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlparse
from PIL import Image
from playwright.sync_api import expect, sync_playwright
from roster_art_fixture import roster_art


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
        page.clock.set_fixed_time('2026-12-21T04:00:00Z')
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
        tiers = {'RAINBOW':4, 'UR':4, 'SSR':4, 'SR':6, 'R':8, 'N':10}
        groups = page.locator('#codex-roster-select optgroup').evaluate_all(
            'gs=>gs.map(g=>[g.label,g.children.length])')
        assert groups == [[tier,n] for tier,n in tiers.items()],groups
        roster = page.evaluate("""async()=> (await import('./js/model.js')).ROSTER.map(h=>[h.id,h.rarity])""")
        expected = [[key,rank] for tier in tiers for key,rank in roster if rank==tier]
        rail = page.locator('[data-codex-character]')
        assert rail.evaluate_all("""bs=>bs.map(b=>[b.dataset.codexCharacter,
            b.closest('.codex-rarity-group').getAttribute('aria-label')])""") == expected
        assert ids == [key for key,_ in expected]
        select = page.locator('#codex-roster-select')
        expect(select).to_have_value(ids[0])
        expect(page.locator('#codex-rank')).to_have_text('RAINBOW')
        if captures:
            expect(page.locator('#codex-sheet')).to_be_visible()
            page.screenshot(path=str(captures/'01-彩虹組.png'))
        rail.nth(3).focus()
        for key,position in [('ArrowRight',4),('ArrowLeft',3),('End',35),('Home',0)]:
            page.keyboard.press(key)
            expect(rail.nth(position)).to_be_focused()
            expect(rail.nth(position)).to_have_attribute('aria-pressed','true')
            expect(select).to_have_value(ids[position])
            expect(page.locator('#codex-rank')).to_have_text(expected[position][1])
            if captures and position==4:
                expect(page.locator('#codex-sheet')).to_be_visible()
                page.screenshot(path=str(captures/'02-跨組切換.png'))
        art = roster_art(page)
        expected_faces={}
        frame_sizes=set()
        assert set(art)==set(ids)
        for key in ids:
            with Image.open(root/urlparse(art[key]['face']).path.lstrip('/')) as face:
                expected_faces[key]=[art[key]['face'],*face.size]
            with Image.open(root/urlparse(art[key]['card']).path.lstrip('/')) as card:
                card_width,card_height=card.size
            page.locator('#codex-roster-select').select_option(key)
            page.wait_for_function("""([path,width,height])=>{
                const i=document.querySelector('#codex-sheet');
                return !i.hidden && i.currentSrc===new URL(path,document.baseURI).href &&
                  i.naturalWidth===width && i.naturalHeight===height;
            }""",arg=[art[key]['card'],card_width,card_height],timeout=5000)
            frame=page.locator('#gate-codex .codex-image').evaluate("""frame=>{
                const image=frame.querySelector('#codex-sheet');
                return [frame.clientWidth,frame.clientHeight,getComputedStyle(image).objectFit];
            }""")
            assert frame[0]>0 and frame[1]>0 and frame[2]=='cover', (key,frame)
            frame_sizes.add(tuple(frame[:2]))
            expect(page.locator('#codex-skills dt')).to_have_count(4)
            if key in ('spring-crown','eclipse-bell'):
                expect(page.locator('#codex-role')).to_contain_text('限定輪替中')
            if captures and key=='spring-crown':
                page.screenshot(path=str(captures/'泉冕-人物誌.png'))
        assert len(frame_sizes)==1,frame_sizes
        page.locator('.codex-open-art').click()
        viewer=page.locator('#card-viewer:modal')
        original=viewer.locator('[data-art-image]')
        expect(original).to_be_visible()
        assert original.evaluate("""(im,path)=>im.currentSrc===new URL(path,document.baseURI).href &&
            getComputedStyle(im).objectFit==='cover'""",art[ids[-1]]['card'])
        viewer.locator('[data-art-close]').click()
        expect(page.locator('#codex-roster-select')).to_have_value(ids[-1])
        faces=page.locator('[data-codex-character] img').evaluate_all('''async imgs=>
            Object.fromEntries(await Promise.all(imgs.map(async i=>{
                await i.decode();
                return [i.closest('[data-codex-character]').dataset.codexCharacter,
                        [i.getAttribute('src'),i.naturalWidth,i.naturalHeight]];
            })))''')
        assert faces==expected_faces,faces
        page.locator('[data-codex-close]').click()
        opener = page.locator('#station-menu [data-codex-open]')
        expect(opener).to_be_focused()
        opener.click()
        expect(select).to_have_value(ids[-1])
        expect(rail).to_have_count(36)
        page.locator('[data-codex-close]').click()
        page.locator('#station-menu [data-open="archive"]').click()
        grid = page.locator('.archive-grid')
        expect(grid).to_be_visible()
        assert grid.locator('[data-guide-id]').evaluate_all('bs=>bs.map(b=>b.dataset.guideId)') == ids
        assert grid.locator('.archive-tier').evaluate_all(
            'hs=>hs.map(h=>[h.firstChild.data,h.lastChild.textContent])') == [[t,f'{n} 位'] for t,n in tiers.items()]
        if captures:
            page.screenshot(path=str(captures/'角色圖鑑.png'))
        for hero_id, rarity in [('runner-sr','SR'),('runner','N')]:
            card = grid.locator(f'[data-guide-id="{hero_id}"]')
            card.click()
            expect(page.locator('.archive-details h3')).to_have_text('林澈')
            assert page.locator('.archive-details > small').inner_text().startswith(rarity)
            page.locator('.archive-details > button').first.click()
            expect(card).to_be_focused()
        page.goto(base+'?dev=all&screen=roster')
        expect(page.locator('.atlas-card')).to_have_count(36)
        assert 'undefined' not in page.locator('#panel-body').inner_text()
        page.locator('[data-inspect="eclipse-bell"]').click()
        expect(page.locator('[data-inspected="eclipse-bell"]')).to_be_visible()
        if captures:
            page.screenshot(path=str(captures/'蝕律-隊員詳情.png'))
        # Call the production renderer with four actual, newly recruited squad members.
        fighters=['reed-shield','eclipse-bell','kite-shot','spring-crown']
        fields=page.evaluate("""async keys=>{
          const {createScene}=await import('/js/scene.js');
          const {createState,act,encounter}=await import('/js/model.js');
          const state=createState(true);
          const sheets=new Set(keys.map(id=>new URL('assets/runtime/pic/combat-r3/'+id+'.webp',document.baseURI).href));
          for(const [slot,id] of keys.entries()){
            if(!act(state,'swap',{slot,id}).ok)throw Error('Unable to place '+id);
          }
          encounter(state,true);
          const canvas=document.createElement('canvas');
          canvas.width=390;canvas.height=430;canvas.style='width:390px;height:430px';
          document.body.append(canvas);
          const ctx=canvas.getContext('2d'), original=ctx.drawImage.bind(ctx), painted=new Set();
          ctx.drawImage=(im,...rest)=>{
            if(sheets.has(im.src))painted.add(new URL(im.src).pathname);
            return original(im,...rest);
          };
          const scene=createScene(canvas);
          for(let i=0;i<120 && painted.size<4;i++){
            scene.render(state,i/30);await new Promise(r=>setTimeout(r,40));
          }
          canvas.remove();
          return [...painted].sort();
        }""",fighters)
        assert fields==sorted('/assets/runtime/pic/combat-r3/'+key+'.webp' for key in fighters),fields
        page.goto(base+'?dev=all&screen=draw')
        page.locator('.atlas-tabs [data-open="featured"]').click()
        goals=page.locator('[data-featured-target]').evaluate_all('(e)=>e.map(n=>n.dataset.featuredTarget)')
        assert goals==['queen','frostbear'],goals
        assert not errors,errors
        print('PASS 36 codex cards and 36 portraits at their actual source sizes, 144 skill entries, four new field pieces and original featured targets.')
        browser.close()
finally:
    server.shutdown()
    thread.join()
