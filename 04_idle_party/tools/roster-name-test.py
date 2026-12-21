"""15b-1: ordinary roster, complete one-line names and a portrait without caption overlays."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify(browser, url, width, height):
    with browser.new_context(viewport={'width':width,'height':height},
                             is_mobile=True,has_touch=True) as context:
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(url+'?screen=roster')
        register_for_test(page)
        panel=page.locator('#panel')
        name=panel.locator('.roster-name')
        seat=panel.locator('[data-slot-select="1"]')
        member=seat.evaluate('''async button=>{
          const {ROSTER}=await import('./js/model.js');
          const hero=ROSTER.find(h=>h.id===button.dataset.member);
          return {id:hero.id,name:hero.name,role:hero.role};
        }''')
        seat.tap()
        expect(name).to_have_text(member['name'])
        expect(panel.locator('.atlas-lead .atlas-caption')).to_have_count(0)
        expect(panel.locator('.atlas-lead button:not([data-auto-preview])')).to_have_count(0)
        expect(panel.locator('.atlas-funds')).to_be_visible()
        # Both edges are covered by the same decoded artwork with no fading mask.
        assert panel.locator('.atlas-lead').evaluate("""frame => {
          const img=frame.querySelector('.atlas-hero-art img');
          const a=frame.getBoundingClientRect(), b=img.getBoundingClientRect();
          return Math.abs(a.left-b.left)<=1 && Math.abs(a.right-b.right)<=1 &&
            getComputedStyle(img).maskImage==='none' && getComputedStyle(img).objectFit==='cover';
        }""")
        expect(panel.locator('.roster-meta')).to_contain_text(member['role'])
        page.wait_for_function("document.querySelector('.atlas-lead img').naturalWidth > 0")
        out=os.environ.get('ROSTER_SCREENSHOTS')
        if out:
            page.screenshot(path=Path(out)/f'roster-name-{width}.png')
        panel.locator('[data-party-unowned]').check()
        ids=panel.locator('[data-inspect]').evaluate_all("cards=>cards.map(card=>card.dataset.inspect)")
        for hero in ids:
            card=panel.locator(f'[data-inspect="{hero}"]')
            label=card.locator('strong').text_content()
            # Click each card through the existing handler; this also covers heroes below the fold.
            card.evaluate('button=>button.click()')
            expect(name).to_have_text(label)
            assert name.evaluate("""el => {
              const r=new Range();r.selectNodeContents(el);
              const rects=r.getClientRects(), bounds=el.getBoundingClientRect();
              const art=document.querySelector('.sj-roster .atlas-lead').getBoundingClientRect();
              const seats=document.querySelector('.sj-roster .atlas-seats').getBoundingClientRect();
              const room=rects[0], strip=el.closest('.roster-identity').getBoundingClientRect();
              const auto=document.querySelector('.roster-auto button').getBoundingClientRect();
              return rects.length===1 && room.left>=bounds.left && room.right<=bounds.right &&
                el.scrollWidth<=el.clientWidth+1 && strip.top>=art.top+art.height*.45 &&
                strip.bottom<seats.top && auto.left>=bounds.right;

            }"""), f'{width}px: clipped, wrapped or overlapping name {label}'
            expect(panel.locator('.atlas-lead img')).to_have_attribute('alt',label)
        assert len(ids)>10 and 'bear' in ids  # The long SSR name is still checked on its roster card.
        page.goto(url+'?screen=training')
        panel.get_by_role('combobox',name='選擇培養隊員').select_option(member['id'])
        expect(panel.locator('.atlas-lead .atlas-caption h3')).to_have_text(member['name'])
        expect(panel.locator('.atlas-lead [data-view-art]')).to_be_visible()
        assert not errors, errors
        print(f'PASS {width}×{height}: {len(ids)} character names, roster portrait and training boundary')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=Path(__file__).resolve().parents[1])) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox'])
            for width,height in [(320,568),(390,844),(430,932)]:
                verify(browser,url,width,height)
            browser.close()
