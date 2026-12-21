"""Read a real offline report on mobile and desktop using independent, local account fixtures."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from shutil import which
import os
import time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
from registration_fixture import isolate_device_endpoints, register_for_test

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def check(browser,url,width,height):
    context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,
        has_touch=width<500,locale='zh-TW',device_scale_factor=1,service_workers='block')
    origin=urlsplit(url).netloc
    context.route('**/*',lambda route:route.continue_() if urlsplit(route.request.url).netloc==origin else route.abort())
    # Keep the test's simulated absence separate from delays caused by rendering or CPU contention.
    now=int(time.time()*1000)
    context.add_init_script(f'Date.now = () => {now};')
    page=context.new_page()
    isolate_device_endpoints(page)
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(url)
    register_for_test(page)
    expect(page.locator('#entry-go')).to_be_enabled(timeout=20000)
    uid=page.locator('#account-result-uid').text_content()
    key='idle_party.save.season-r6.v1.'+uid
    page.wait_for_function('key=>JSON.parse(localStorage.getItem(key))?.version>0',arg=key)
    # Prepare nine cleared milestones in the enrolled account, off the game page.
    page.goto(url+'js/card-art.js')
    opening=page.evaluate("""([key,uid]) => {
      const cache=JSON.parse(localStorage[key]), s=cache.snapshot;
      if (s.season!=='r6' || s.deviceUid!==uid) throw Error('unexpected account snapshot');
      Object.assign(s,{bestDistance:900,distance:900,stage:10,savedAt:Date.now()-15*3600000});
      cache.dirty=true;
      cache.serial++;
      localStorage.setItem(key,JSON.stringify(cache));
      return {coins:s.coins,party:s.party.map(h=>h.id)};
    }""",[key,uid])
    page.goto(url)
    panel=page.locator('#entry-screen[data-mode=return]')
    expect(panel.locator('.entry-summary')).to_have_text('15 小時 · 熟路訓練已入帳',timeout=20000)
    expect(panel.locator('.return-cap')).to_have_text('已達 12 小時上限 · 本次計入 12 小時')
    expect(panel.locator('.entry-rewards dt')).to_have_text(['金幣','每人經驗'])
    expect(panel.locator('.entry-rewards dd')).to_have_text(['+2,640','+2,160'])
    def read_save():
        return page.evaluate('key=>JSON.parse(localStorage[key]).snapshot',key)

    credited=read_save()
    receipt=credited['lastOffline']
    assert (receipt['awaySeconds'],receipt['seconds'],receipt['coins'])==(54000,43200,2640)
    assert credited['coins']==opening['coins']+2640
    assert [h['id'] for h in receipt['heroes']]==opening['party']
    assert all((h['from'],h['to'],h['xp'],h['xpGained'])==(1,28,0,2160)
               for h in receipt['heroes'])
    primary=panel.get_by_role('button',name='繼續遠征')
    summary=panel.locator('summary')
    for element in [primary,summary]:
        expect(element).to_be_visible()
        assert element.bounding_box()['height']>=44
    shots=os.environ.get('STAR_RETURN_SCREENSHOTS')
    if shots:
        output=Path(shots);output.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(output/f'return-{width}.png'))
    summary.press('Enter')
    people=panel.locator('.entry-return-party li')
    expect(people).to_have_count(4)
    assert all('+2,160 經驗' in x for x in people.all_inner_texts())
    assert all('Lv.1 → Lv.28' in x for x in people.all_inner_texts())
    page.wait_for_function("Array.from(document.querySelectorAll('.entry-return-party img')).every(i=>i.naturalWidth>0)")
    rect=primary.bounding_box()
    assert rect['y']+rect['height']<=height+1
    assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth')
    if shots:page.screenshot(path=str(output/f'party-{width}.png'))
    secondary=context.new_page()
    secondary.goto(url)
    expect(secondary.locator('#entry-go')).to_have_text('另一分頁正在遠征',timeout=20000)
    expect(secondary.locator('#entry-go')).to_be_disabled()
    expect(secondary.locator('#entry-screen[data-mode=return]')).to_have_count(0)
    secondary.close()
    assert read_save()['coins']==credited['coins']
    primary.click()
    expect(panel).not_to_be_visible()
    page.locator('#pause').click()
    page.locator('.station-trigger').click()
    page.locator('#station-menu [data-open=daily]').click()
    page.locator('[data-claim-daily]').click()
    expect(panel).not_to_be_visible()
    after=read_save()
    assert after['coins']==credited['coins']+20
    assert after['lastOffline']==receipt
    page.reload()
    expect(page.locator('#entry-screen[data-mode=title] #entry-go')).to_be_enabled()
    assert read_save()['coins']==after['coins']
    assert read_save()['lastOffline']==receipt
    page.locator('#entry-go').click()
    page.locator('.station-trigger').click()
    page.locator('#station-menu [data-open="camp"]').click()
    expect(page.locator('#panel-body')).to_contain_text('上次離線 15 小時，計入 12 小時（已達 12 小時上限）')
    assert not errors,errors
    context.close()
    print(f'PASS {width}×{height}: 15h away, 12h credited, +2,640 coins and 4×2,160 XP '
          '(Lv.1→28); reader, reload and camp preserve one receipt, daily adds 20 coins.',flush=True)

if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'))
        try:
            for viewport in [(320,568),(390,844),(1366,900)]:
                check(browser,f'http://127.0.0.1:{server.server_port}/04_idle_party/',*viewport)
        finally:browser.close();server.shutdown()
