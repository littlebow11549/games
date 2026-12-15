"""Shop checkout and browser Back/Forward Cache re-entry on the normal mobile route."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import os
from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def back_to_shop(page, game, seconds):
    # Real browser navigation releases and reacquires the writer lock. Only elapsed time is advanced.
    page.evaluate('(seconds) => { window.shopAwayMs=seconds*1000; }', seconds)
    page.goto(game + 'js/season.js')
    page.evaluate('history.back()')
    page.wait_for_function("""seconds => window.shopCacheReturn && window.shopAwayMs===0 &&
      JSON.parse(localStorage['idle_party.save.season-r3.v1']).offline?.awaySeconds>=seconds""", arg=seconds)
    expect(page.locator('#entry-screen')).not_to_be_visible()
    expect(page.locator('#panel[open][data-screen="shop"] .shop-receipt')).to_contain_text('1,600 星石已入帳')
    expect(page.locator('.stone-wallet strong')).to_have_text('1,600')
    return page.evaluate("JSON.parse(localStorage['idle_party.save.season-r3.v1'])")


def run(browser, game):
    page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, locale='zh-TW')
    # The same JS realm must survive navigation; a fresh document cannot pass the BFCache assertion.
    page.add_init_script("""const systemNow=Date.now; let offset=0;
      Date.now=()=>systemNow()+offset;
      function advanceClock(){if(window.shopAwayMs){offset+=window.shopAwayMs;window.shopAwayMs=0;}}
      document.addEventListener('resume',advanceClock,true);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)advanceClock();},true);
      window.addEventListener('pageshow',e=>{if(e.persisted){advanceClock();window.shopCacheReturn=true;}},true);""")
    page.goto(game)
    register_for_test(page)
    expect(page.locator('#entry-go')).to_be_enabled()
    page.goto(game + 'js/season.js')
    page.evaluate("""const key='idle_party.save.season-r3.v1', state=JSON.parse(localStorage[key]);
      Object.assign(state,{stage:46,bestDistance:4500,distance:4501,savedAt:Date.now()});
      localStorage[key]=JSON.stringify(state);""")
    page.goto(game)
    page.locator('#entry-go').click()
    page.locator('#pause').click()
    page.locator('#game-dock [data-destination="shop"]').click()
    page.locator('[data-pack="chest"]').click()
    page.locator('[data-confirm-pack="chest"]').evaluate('button=>{button.click();button.click();}')
    expect(page.locator('.shop-receipt')).to_contain_text('1,600 星石已入帳')
    baseline = page.evaluate("JSON.parse(localStorage['idle_party.save.season-r3.v1'])")
    assert baseline['stones'] == 1600

    short = back_to_shop(page, game, 5)
    short_report = short['offline']
    assert 5 <= short_report['awaySeconds'] < 60 and short_report['coins'] > 0
    assert short['coins'] == baseline['coins'] + short_report['coins']
    # A genuine long return also waits for the still-open shop, then reports its own settlement once.
    long = back_to_shop(page, game, 120)
    long_report = long['offline']
    assert 120 <= long_report['awaySeconds'] < 180
    assert long['coins'] == short['coins'] + long_report['coins']
    page.locator('.panel-dock [data-destination="march"]').click()
    report = page.locator('#entry-screen[open][data-mode="return"]')
    expect(report.locator('.entry-summary')).to_contain_text('離線 2 分鐘')
    expect(report.locator('dd').first).to_have_text('+' + str(long_report['coins']))
    report.get_by_role('button', name='繼續遠征').click()
    expect(report).not_to_be_visible()
    page.locator('#game-dock [data-destination="shop"]').click()
    expect(page.locator('.stone-wallet strong')).to_have_text('1,600')
    assert page.evaluate("JSON.parse(localStorage['idle_party.save.season-r3.v1']).coins") == long['coins']
    page.close()
    print('PASS 390×844 normal shop: one 1,600-stone credit, receipt survives short and long real BFCache returns, each absence settled once')


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as srv, sync_playwright() as pw:
        Thread(target=srv.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'),
                                     ignore_default_args=['--disable-back-forward-cache'])
        try:
            run(browser, f'http://127.0.0.1:{srv.server_port}/04_idle_party/')
        finally:
            browser.close()
            srv.shutdown()
