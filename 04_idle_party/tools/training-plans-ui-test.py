"""R6.3 tests against a private enrollment and wallet, with all remote traffic blocked."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from runpy import run_path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from registration_fixture import isolate_device_endpoints, register_for_test

route=run_path(str(Path(__file__).with_name('route-level-gui-test.py')))
open_menu, snapshot, capture = (route[k] for k in ('open_character_menu','snapshot','capture'))


def check(browser,base,width,height):
    ctx=browser.new_context(viewport=dict(width=width,height=height),has_touch=width<600,
                            is_mobile=width<600,locale='zh-TW',reduced_motion='reduce')
    ctx.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.abort())
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(7000)
    isolate_device_endpoints(p)
    p.goto(base)
    register_for_test(p)
    key=p.wait_for_function(r"""() => Object.keys(localStorage).find(k =>
          /^idle_party\.save\.season-r6\.v1\.SJ-[A-F0-9]{16}$/.test(k) && JSON.parse(localStorage[k]).version>0)""").json_value()
    p.goto(base+'js/model.js')
    p.evaluate("""async key=>{
      const {createState}=await import('./model.js');
      const cache=JSON.parse(localStorage[key]),s=createState(false);
      Object.assign(s,{deviceUid:cache.snapshot.deviceUid,season:cache.snapshot.season,coins:41,stones:10,savedAt:Date.now()});
      s.party[0].xp=6;
      s.training.pot={level:1,xp:6};
      cache.snapshot=s;cache.dirty=true;cache.serial++;
      localStorage.setItem(key,JSON.stringify(cache));
    }""",key)
    panel=open_menu(p,base,'roster')
    detail=p.locator('#hero-detail-modal')
    panel.locator('[data-inspect=pot]').click()
    single=detail.locator('[data-quick-single]')
    expect(single).to_have_text('指定升級')
    dialog=p.locator('#transaction-confirm')
    target=dialog.locator('[data-target-level]')
    approve=dialog.locator('[data-confirm-action]')
    def wallet():
        s=snapshot(p,key)
        return s['coins'],s['stones'],[h['level'] for h in s['party']]
    def fits():
        assert dialog.evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        assert dialog.evaluate("""d=>{const box=d.getBoundingClientRect(), frame=document.body.getBoundingClientRect();
          return box.left>=frame.left-1 && box.right<=frame.right+1 && box.top>=frame.top-1 && box.bottom<=frame.bottom+1
            && d.querySelector('[data-confirm-action]').getBoundingClientRect().bottom<=box.bottom+1}""")
    single.click()
    for value in ('','1.5','0','1','301','3e1','300'):
        target.fill(value)
        expect(approve).to_be_disabled()
    target.fill('4')
    expect(dialog.locator('[data-confirm-cost]')).to_have_text('54 金幣')
    expect(dialog.locator('[data-confirm-balance]')).to_have_text('7 金幣')
    fits()
    capture(p,width,'指定升級')
    approve.click()
    expect(approve).to_have_text('兌換並升級')
    expect(dialog.locator('[data-confirm-cost]')).to_have_text('2 星石')
    expect(dialog.locator('[data-confirm-balance]')).to_have_text('8 星石')
    capture(p,width,'確認補差額')
    dialog.locator('[value=cancel]').click()
    assert wallet()==(41,10,[1,1,1,1]),wallet()
    single.click()
    target.fill('4')
    approve.click()
    expect(approve).to_have_text('兌換並升級')
    approve.click()
    expect(detail.locator('[data-quick-receipt]')).to_contain_text('Lv.4')
    assert wallet()==(7,8,[4,1,1,1]),wallet()
    detail.locator('[data-close-hero-detail]').click()
    panel=open_menu(p,base,'roster')
    assert wallet()==(7,8,[4,1,1,1])
    panel.locator('[data-train-team]').click()
    expect(approve).to_be_disabled()
    dialog.locator('[value=cancel]').click()
    p.goto(base+'js/model.js')
    p.evaluate("""key=>{
      const cache=JSON.parse(localStorage[key]);cache.snapshot.coins=106;
      cache.serial++;cache.dirty=true;localStorage.setItem(key,JSON.stringify(cache));
    }""",key)
    panel=open_menu(p,base,'roster')
    team=panel.locator('[data-train-team]')
    team.click()
    expect(dialog.locator('.level-rows b')).to_have_text(['Lv.4','1 → 3','1 → 3','1 → 3'])
    expect(dialog.locator('[data-confirm-cost]')).to_have_text('105 金幣')
    target.fill('2')
    expect(dialog.locator('[data-confirm-cost]')).to_have_text('45 金幣')
    dialog.locator('[value=cancel]').click()
    assert wallet()==(106,8,[4,1,1,1])
    team.click()
    fits()
    capture(p,width,'隊伍平均升級')
    approve.click()
    expect(panel.locator('[data-team-receipt]')).to_contain_text('共提升 6 級')
    assert wallet()==(1,8,[4,3,3,3]),wallet()
    open_menu(p,base,'training')
    assert wallet()==(1,8,[4,3,3,3])
    assert not errors,errors
    ctx.close()
    print('PASS',width,'target, insufficient funds, cancel, exchange + upgrade, team budget, reload',flush=True)


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(route['Quiet'],directory=root)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=which('chromium'))
                for size in [(390,844),(320,568),(667,375),(1366,900)]:
                    check(browser,f'http://127.0.0.1:{server.server_port}/',*size)
                browser.close()
        finally:
            server.shutdown()
