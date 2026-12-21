"""Check permanent showcase art and every high-rarity reveal through the three real pools."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from os import getenv
from shutil import which
from threading import Thread
from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def check_receipt(surface, expected, height):
    receipt = surface.locator('.journal-rare-receipt')
    expect(receipt.locator('summary')).to_have_text(f'高稀有 {len(expected)} 張')
    receipt.locator('summary').click()
    rows = receipt.locator('li')
    for index, (position, tier, name) in enumerate(expected):
        expect(rows.nth(index)).to_have_text(f'{position:02d}{tier}{name}')
        expect(rows.nth(index)).to_be_in_viewport()
    receipt.locator('summary').click()
    for count in [1,10]:
        button=surface.locator(f'[data-repeat-count="{count}"]')
        expect(button).to_be_enabled()
        assert button.bounding_box()['y'] + button.bounding_box()['height'] <= height+1


def exercise(browser, base):
    height=568
    page=browser.new_page(viewport={'width':320,'height':height}, reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda err: errors.append(str(err)))
    page.goto(base+'?preview=1')
    register_for_test(page)
    key='idle_party.save.preview.season-r3.v1'
    page.wait_for_function('key=>Boolean(localStorage.getItem(key))',arg=key)
    page.goto(base+'js/card-art.js')
    page.evaluate("""key=>{
      const save=JSON.parse(localStorage.getItem(key));
      Object.assign(save,{stones:30000,tickets:0});
      localStorage.setItem(key,JSON.stringify(save))
    }""",key)
    page.goto(base+'?preview=1&screen=draw')
    panel=page.locator('#panel')
    journal=page.locator('.summon-journal')
    captures=Path(getenv("RECRUIT_SHOWCASE_EVIDENCE")) if getenv("RECRUIT_SHOWCASE_EVIDENCE") else None
    if captures: captures.mkdir(exist_ok=True,parents=True)
    widths=[]
    for hero,name in [('kuroha','梨栖・玄羽'),('neon','霓嵐・赫絲')]:
        poster=panel.locator(f'.pool-showcase [data-view-art="{hero}"]')
        expect(poster).to_contain_text('一般抽 0.25%')
        widths.append(poster.bounding_box()['width'])
        poster.click()
        viewer=page.locator('#card-viewer')
        expect(viewer.locator('h2')).to_have_text(name)
        img=viewer.locator('[data-art-image]')
        assert img.evaluate('async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]}')==[1024,1536]
        assert img.get_attribute('src').endswith(hero+'-card.webp')
        viewer.locator('[data-art-close]').click()
        expect(poster).to_be_focused()
    assert abs(widths[0]-widths[1])<1
    if captures: page.screenshot(path=captures/'常駐雙看板.png')
    for pool, tier in [('draw','UR'),('featured','RAINBOW'),('weapon','RAINBOW')]:
        panel.locator(f'.atlas-tabs [data-open="{pool}"]').click()
        for count in [1,10]:
            if pool=='draw':
                panel.locator('[data-pool-currency="stone"]').click()
            selector=f'[data-stone-draw="{count}"]' if pool=='draw' else f'[data-banner-kind="{pool}"][data-banner-count="{count}"]'
            page.emulate_media(reduced_motion='no-preference' if pool=='draw' and count==10 else 'reduce')
            panel.locator('#pool-order '+selector).evaluate("""button=>{
              const savedRandom=Math.random;
              let picks=[0.96,0,0.995,0,0.97,0]; // SSR, UR, SSR, then N
              Math.random=button.dataset.stoneDraw==='10' ? ()=>picks.shift()??0 : ()=>0.99999;
              try {button.click();} finally {Math.random=savedRandom;}
            }""")
            if pool=='draw' and count==10:
                # In normal-motion playback each rare pull receives its own reveal.
                for position,rank in [(1,'SSR'),(2,'UR'),(3,'SSR')]:
                    page.wait_for_function("""([pos,tier])=>{
                      const j=document.querySelector('.summon-journal');
                      return j?.querySelector('.journal-detail')?.dataset.rarity===tier &&
                        j.querySelector('.journal-count').textContent.startsWith(pos);
                    }""",arg=[f'{position:02d}',rank],timeout=7000)
                journal.locator('.journal-skip').click()
            if count==1:
                expect(journal.locator('.journal-detail')).to_have_attribute('data-rarity',tier)
                name=journal.locator('.journal-name').inner_text()
                prizes=[(1,tier,name)]
            else:
                tiles=journal.locator('.journal-grid .journal-prize')
                expect(tiles).to_have_count(3 if pool=='draw' else 10)
                prizes=[(int(tile.locator('.journal-number').inner_text()),tile.get_attribute('data-rarity'),
                         tile.locator('.journal-mini-name').inner_text()) for tile in tiles.all()]
            check_receipt(journal,prizes,height)
            journal.locator('.journal-action').click()
            result=panel.locator('.result-landing')
            expect(result.locator('.journal-prize')).to_have_count(len(prizes))
            check_receipt(result,prizes,height)
            if captures and pool=='draw' and count==10:
                result.locator('.journal-rare-receipt summary').click()
                page.screenshot(path=captures/'十連高稀有收錄.png')
            result.locator('.result-pool-link').click()
    assert not errors,errors
    browser.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            exercise(pw.chromium.launch(executable_path=which('chromium')),f'http://127.0.0.1:{server.server_port}/')
    print('PASS 320×568 paired permanent art, exact normal rates, all three paid pools, single/ten, each rare reveal, skipped & reduced-motion receipts and repeat controls.')
