"""15c: ordinary roster, quote confirmation, selected-hero equipment and button placement."""
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test
from runpy import run_path

ROOT=Path(__file__).resolve().parents[1]
Quiet=run_path(str(ROOT/'tools/roster-name-test.py'))['QuietHandler']
KEY='idle_party.save.season-r3.v1'


def verify(browser, url, width, height):
    with browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True) as ctx:
        ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
        page=ctx.new_page()
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(url+'?screen=roster')
        register_for_test(page)
        expect(page.locator('.sj-roster')).to_be_visible()
        page.goto(url+'js/card-art.js')
        page.evaluate("""key => {
          const s=JSON.parse(localStorage.getItem(key));
          Object.assign(s,{coins:25,weaponCounts:{'copper-lance':2},
            equippedWeapons:{pot:'copper-lance:1'},savedAt:Date.now()});
          localStorage.setItem(key,JSON.stringify(s));
        }""", KEY)
        page.goto(url+'?screen=roster')
        panel=page.locator('#panel')
        panel.locator('[data-slot-select="1"]').tap()
        name=panel.locator('.roster-name')
        auto=panel.get_by_role('button',name='自動編隊',exact=True)
        expect(name).to_have_text('鋼爐・貝恩霍夫')
        assert auto.bounding_box()['x'] >= name.bounding_box()['x']+name.bounding_box()['width']
        expect(auto.locator('.roster-auto-label')).to_have_text('自動編隊')
        expect(panel.get_by_role('button',name='隊員養成',exact=True)).to_have_count(0)
        expect(panel.get_by_role('button',name='隊員裝備',exact=True)).to_have_count(0)
        assert auto.evaluate("""b => {
          const label=b.querySelector('.roster-auto-label'), outer=b.getBoundingClientRect();
          const text=label.getBoundingClientRect(), style=getComputedStyle(b);
          const icon=getComputedStyle(b,'::after');
          return outer.right-text.right>=10 && text.left-outer.left>=10+parseFloat(icon.width)+5 &&
            Math.abs((text.top+text.bottom)-(outer.top+outer.bottom))<=2 &&
            style.fontStyle==='normal' && style.whiteSpace==='nowrap' && outer.height>=44;
        }"""), 'auto formation label and icon must fit inside the double rim'
        out=os.environ.get('QUICK_SCREENSHOTS')
        if out and width==390:
            page.wait_for_function("document.querySelector('.atlas-lead img').naturalWidth > 0")
            page.screenshot(path=Path(out)/'auto-right-390.png')
        auto.tap()
        expect(panel.get_by_role('button',name='確認套用')).to_be_visible()
        panel.get_by_role('button',name='取消預覽').tap()
        panel.locator('[data-inspect="bear"]').tap()
        train=panel.get_by_role('button',name='一鍵養成')
        gear=panel.get_by_role('button',name='一鍵裝備')
        expect(train).to_be_enabled()
        expect(gear).to_be_enabled()
        if out and width==390:
            page.screenshot(path=Path(out)/'hero-quick-390.png')
        quote=[]
        def cancel(d):
            quote.append(d.message)
            d.dismiss()
        page.once('dialog',cancel)
        train.tap()
        assert quote and '15 金幣' in quote[0] and '剩餘 10' in quote[0]
        saved=lambda:page.evaluate('key=>JSON.parse(localStorage.getItem(key))',KEY)
        assert saved()['coins']==25
        page.once('dialog',lambda d:d.accept())
        train.tap()
        expect(panel.locator('[data-quick-receipt]')).to_contain_text('升至 Lv.2')
        expect(train).to_be_disabled()
        assert saved()['coins']==10 and saved()['party'][1]['level']==2 and saved()['party'][0]['level']==1
        gear.tap()
        expect(panel.locator('.hero-detail-gear')).to_contain_text('銅脈長槍')
        assert saved()['equippedWeapons']=={'pot':'copper-lance:1','bear':'copper-lance:2'}
        assert saved()['coins']==10
        gear.tap()
        expect(panel.locator('[data-quick-receipt]')).to_contain_text('已是最合適')
        panel.locator('[data-party-unowned]').check()
        panel.locator('[data-inspect="queen"]').tap()
        expect(train).to_have_count(0)
        expect(gear).to_have_count(0)
        page.reload()
        expect(panel.locator('.atlas-card')).not_to_have_count(0)
        assert saved()['equippedWeapons']['bear']=='copper-lance:2' and saved()['party'][1]['level']==2
        assert not errors,errors
        print(f'PASS {width}px: layout, cancel/confirm, gear isolation, unowned guard and reload')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox'])
            for width,height in [(320,568),(390,844)]:
                verify(browser,url,width,height)
            browser.close()
