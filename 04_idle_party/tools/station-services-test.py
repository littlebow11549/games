import sys
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from shutil import which
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'tools'))
from registration_fixture import isolate_device_endpoints,register_for_test
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
names=['每日補給','隊員裝備','寵物','角色圖鑑','星門人物誌','操作說明']
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server:
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=which('chromium'))
  for w,h in [(390,844),(320,568),(1366,900)]:
   c=b.new_context(viewport={'width':w,'height':h},is_mobile=w<600,has_touch=w<600,reduced_motion='reduce')
   c.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.abort())
   p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(6000)
   isolate_device_endpoints(p)
   p.goto(f'http://127.0.0.1:{server.server_port}/');register_for_test(p)
   p.locator('#entry-go').click()
   if p.get_by_role('button',name='帶隊出發').is_visible():p.get_by_role('button',name='帶隊出發').click()
   expect(p.locator('#pause')).to_be_enabled();p.locator('#pause').click();expect(p.locator('#start')).to_be_visible()
   p.locator('.station-trigger').click()
   nav=p.locator('nav.station')
   buttons=nav.locator('button');assert buttons.all_text_contents()==names
   nav.scroll_into_view_if_needed()
   boxes=buttons.evaluate_all('bs=>bs.map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.height)]})')
   assert len({r[0] for r in boxes})==2 and len({r[1] for r in boxes})==3,(w,boxes)
   assert boxes[0][1]==boxes[1][1]<boxes[2][1]==boxes[3][1]<boxes[4][1]==boxes[5][1]
   nav.get_by_role('button',name='每日補給').click()
   panel=p.locator('#panel');expect(panel).to_have_attribute('data-screen','daily')
   body=panel.locator('#panel-body')
   claim=body.get_by_role('button',name='領取 20 金幣')
   expect(body.locator('button')).to_have_count(1)
   expect(claim).to_be_enabled()
   claim.click()
   expect(claim).to_be_disabled()
   expect(body.locator('button')).to_have_count(1)
   expect(body.locator('[role=status]')).to_contain_text('今天已領取')
   panel.locator('[data-destination="roster"]').click()
   panel.locator('[data-inspect]').first.click()
   detail=p.locator('#hero-detail-modal')
   expect(detail.locator('[data-quick-single]')).to_be_visible()
   expect(detail.locator('[data-quick-train]')).to_be_visible()
   detail.locator('[data-close-hero-detail]').click()
   panel.locator('[data-destination="expeditions"]').click()
   panel.locator('[data-open="material"]').click()
   panel.locator('.mat-links [data-open="training"]').click()
   expect(panel).to_have_attribute('data-screen','training')
   panel.locator('[data-train-request]').click();expect(p.locator('#transaction-confirm [data-confirm-action]')).to_be_visible()
   p.locator('#transaction-confirm [value=cancel]').click()
   panel.locator('[data-destination="expeditions"]').click();expect(panel).to_have_attribute('data-screen','expeditions')
   panel.locator('[data-open="material"]').click();expect(panel).to_have_attribute('data-screen','material')
   start=panel.locator('[data-mat="materialStart"]:enabled').first
   start.click()
   expect(panel.locator('[data-mat-basic]')).to_be_visible()
   assert not errors,errors
   print('PASS',w,h,boxes,'daily claim only; roster upgrades; material→training confirm/cancel; expeditions→material live combat',flush=True)
   c.close()
  b.close()
 server.shutdown()
