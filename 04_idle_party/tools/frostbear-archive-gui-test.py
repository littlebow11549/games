"""Check Frostbear release against the normal entry, original save keys and 320/390/430px UI."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import os
from runpy import run_path
from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

ROOT=Path(__file__).resolve().parents[1]
drag=run_path(str(ROOT/'tools/party-drag-test.py'))['drag']
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT)) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which('chromium'),args=['--no-sandbox'])
        for width in [320,390,430]:
            context=browser.new_context(viewport={'width':width,'height':844 if width>=390 else 568},has_touch=True)
            context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
            page=context.new_page()
            failures=[]
            page.on('pageerror',lambda e:failures.append(str(e)))
            page.on('response',lambda r: failures.append(r.url) if r.url.startswith(url) and r.status>=400 else None)
            page.goto(url+'/?screen=roster',wait_until='domcontentloaded')
            register_for_test(page)
            page.locator('.atlas-grid').wait_for()
            page.close()
            setup=context.new_page()
            setup.route('**/qa-fixture',lambda r:r.fulfill(status=200,content_type='text/html',body='Local fixture'))
            setup.goto(url+'/qa-fixture')
            setup.evaluate("""() => {
              const k='idle_party.save.season-r3.v1', s=JSON.parse(localStorage.getItem(k));
              // Legacy shape predates the new character and retains selected goal/mileage and its own device ID.
              Object.assign(s,{stones:720,tickets:6,bestDistance:200,recruitMileage:{permanent:57,featured:198}});
              localStorage.setItem(k,JSON.stringify(s));
            }""")
            setup.close()
            page=context.new_page()
            page.on('pageerror',lambda e:failures.append(str(e)))
            page.on('response',lambda r: failures.append(r.url) if r.url.startswith(url) and r.status>=400 else None)
            page.goto(url+'/?screen=roster',wait_until='domcontentloaded')
            page.locator('.atlas-grid').wait_for()
            assert page.evaluate("""() => {const s=JSON.parse(localStorage.getItem('idle_party.save.season-r3.v1'));return s.stones===720 && s.tickets===6 && s.recruitMileage.featured===198 && !s.owned.includes('frostbear') && s.party[0].id==='pot'}""")
            page.close()
            setup=context.new_page()
            setup.route('**/qa-fixture',lambda r:r.fulfill(status=200,content_type='text/html',body='Local fixture'))
            setup.goto(url+'/qa-fixture')
            setup.evaluate("""() => {
              const k='idle_party.save.season-r3.v1', s=JSON.parse(localStorage.getItem(k));
              s.owned.push('frostbear');
              localStorage.setItem(k,JSON.stringify(s));
            }""")
            setup.close()
            page=context.new_page()
            page.on('pageerror',lambda e:failures.append(str(e)))
            page.on('response',lambda r: failures.append(r.url) if r.url.startswith(url) and r.status>=400 else None)
            page.goto(url+'/?screen=roster',wait_until='domcontentloaded')
            card=page.locator('.atlas-card[data-member=frostbear]')
            drag(page,'.atlas-card[data-member=frostbear]','[data-slot-select="0"]',True)
            expect(page.locator('[data-slot-select="0"]')).to_have_attribute('data-member','frostbear')
            page.reload(wait_until='domcontentloaded')
            expect(page.locator('[data-slot-select="0"]')).to_have_attribute('data-member','frostbear')
            card.scroll_into_view_if_needed()
            assert card.evaluate("""card => {
              const face=card.querySelector('.atlas-face').getBoundingClientRect();
              const rank=card.querySelector('.atlas-rarity'), r=rank.getBoundingClientRect();
              const slot=card.querySelector('.ds-seat-order').getBoundingClientRect();
              const role=card.querySelector('.atlas-role').getBoundingClientRect();
              return rank.textContent==='RAINBOW' && r.right<=face.right+1 && slot.top>r.bottom && slot.right<role.left;
            }"""),f'{width}px badge overlap'
            if os.getenv('FB_SCREENSHOTS') and width==390:card.screenshot(path=os.path.join(os.environ['FB_SCREENSHOTS'],'roster.png'))
            page.goto(url+'/?screen=archive',wait_until='domcontentloaded')
            page.locator('[data-guide-id=frostbear]').click()
            button=page.get_by_role('button',name='查看角色設定頁')
            button.click()
            modal=page.locator('#card-viewer:modal')
            expect(modal.get_by_role('status')).to_have_text('3000 × 2000 px')
            expect(modal.locator('[data-art-image]')).to_have_attribute('alt','霜垣・奧洛繁中角色設定頁')
            modal.get_by_role('button',name='原始尺寸').click()
            assert modal.locator('[data-art-stage]').evaluate('el=>el.scrollWidth>el.clientWidth && el.scrollHeight>el.clientHeight')
            modal.get_by_role('button',name='關閉').click()
            expect(button).to_be_focused()
            assert not failures,failures
            print(f'PASS {width}px: old progress retained, Frostbear rarity/order/role separated, archive decode/zoom/focus.')
            context.close()
        browser.close()
