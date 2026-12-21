"""Check permanent showcase art and every high-rarity reveal through the three real pools."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from os import getenv
from shutil import which
from PIL import Image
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
    page.clock.set_fixed_time('2026-12-21T04:00:00Z')
    errors=[]
    page.on('pageerror',lambda err: errors.append(str(err)))
    hero_requests=[]
    page.on('request',lambda req: hero_requests.append(req.url) if '/pic/heroes-' in req.url else None)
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
    arts=page.evaluate("""async ()=>{
      const {ROSTER}=await import('./js/model.js');
      const {cardArt,cardPortrait}=await import('./js/card-art.js');
      return Object.fromEntries(ROSTER.map(h=>[h.id,{card:cardArt(h.id),face:cardPortrait(h.id)}]));
    }""")
    widths=[]
    for hero,name in [('kuroha','梨栖・玄羽'),('neon','霓嵐・赫絲')]:
        tab=panel.locator(f'[data-permanent-showcase="{hero}"]')
        widths.append(tab.bounding_box()['width'])
        before=page.evaluate("key=>JSON.parse(localStorage.getItem(key)).recruitMileage",key)
        tab.click()
        assert before==page.evaluate("key=>JSON.parse(localStorage.getItem(key)).recruitMileage",key)
        expect(tab).to_have_attribute('aria-pressed','true')
        expect(panel.locator('.ars-targets legend')).to_contain_text('只更換展示')
        expect(panel.locator('.ars-target-rates li',has_text=name)).to_contain_text('一般 0.35% · 下一抽 0.35%')
        expect(panel.locator('.ars-permanent-guarantee')).to_contain_text('4 位常駐 UR 均分，每位 25%')
        expect(panel.locator('.recruit-rates-lead')).to_contain_text('心櫻療癒' if hero=='kuroha' else '霓光連擊')
        poster=panel.locator(f'.summon-banner [data-view-art="{hero}"]')
        if captures:
            tab.scroll_into_view_if_needed()
            page.screenshot(path=captures/(name+'-切換展示.png'))
        poster.scroll_into_view_if_needed()
        banner_box=panel.locator('.summon-banner').bounding_box()
        if captures: page.screenshot(path=captures/(name+'-常駐池.png'))
        poster.click()
        viewer=page.locator('#card-viewer')
        expect(viewer.locator('h2')).to_have_text(name)
        img=viewer.locator('[data-art-image]')
        original=viewer.locator('[data-art-image]').evaluate('async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]}')
        with Image.open(Path(__file__).resolve().parents[1]/arts[hero]['card']) as asset:
            assert list(asset.size)==original
        assert img.get_attribute('src')==arts[hero]['card']
        if captures: page.screenshot(path=captures/(name+'-常駐看板原畫.png'))
        viewer.locator('[data-art-close]').click()
        expect(poster).to_be_focused()
    assert abs(widths[0]-widths[1])<1
    panel.locator('.atlas-tabs [data-open="featured"]').click()
    if captures: page.screenshot(path=captures/'限定角色池.png')
    banner=panel.locator('.summon-banner')
    expect(banner).to_be_visible()
    assert all(abs(banner.bounding_box()[key]-banner_box[key])<1 for key in ['width','height'])
    for pool, tier in [('draw','UR'),('featured','RAINBOW'),('weapon','RAINBOW')]:
        panel.locator(f'.atlas-tabs [data-open="{pool}"]').click()
        for count in [1,10]:
            if pool=='draw':
                panel.locator('[data-pool-currency="stone"]').click()
            selector=f'[data-stone-draw="{count}"]' if pool=='draw' else f'[data-banner-kind="{pool}"][data-banner-count="{count}"]'
            page.emulate_media(reduced_motion='no-preference' if pool=='draw' and count==10 else 'reduce')
            panel.locator('#pool-order '+selector).evaluate("""button=>{
              const savedRandom=Math.random;
              let picks=[0.995,0.375,0.995,0.125,0.97,0]; // UR 梨栖, UR 霓嵐, SSR, then N
              Math.random=button.dataset.stoneDraw==='10' ? ()=>picks.shift()??0 : ()=>0.99999;
              try {button.click();} finally {Math.random=savedRandom;}
            }""")
            if pool=='draw' and count==10:
                # In normal-motion playback each rare pull receives its own reveal.
                for position,rank in [(1,'UR'),(2,'UR'),(3,'SSR')]:
                    page.wait_for_function("""([pos,tier])=>{
                      const j=document.querySelector('.summon-journal');
                      return j?.querySelector('.journal-detail')?.dataset.rarity===tier &&
                        j.querySelector('.journal-count').textContent.startsWith(pos);
                    }""",arg=[f'{position:02d}',rank],timeout=7000)
                    if position in (1,2):
                        id,name=('kuroha','梨栖') if position==1 else ('neon','霓嵐')
                        detail=journal.locator('.journal-detail')
                        expect(detail).to_have_attribute('data-hero',id)
                        pic=detail.locator('.journal-art')
                        expect(pic).to_have_attribute('src',arts[id]['card'])
                        pic.evaluate('img=>img.decode()')
                        if captures: page.screenshot(path=captures/(f'十連-{position:02d}-UR-{name}.png'))
                journal.locator('.journal-foot').get_by_role('button',name='看全部',exact=True).click()
            if count==1:
                expect(journal.locator('.journal-detail')).to_have_attribute('data-rarity',tier)
                name=journal.locator('.journal-name').inner_text()
                prizes=[(1,tier,name)]
            else:
                tiles=journal.locator('.journal-grid .journal-prize')
                expect(tiles).to_have_count(3 if pool=='draw' else 10)
                prizes=[(int(tile.locator('.journal-number').inner_text()),tile.get_attribute('data-rarity'),
                         tile.locator('.journal-mini-name').inner_text()) for tile in tiles.all()]
            if pool=='draw' and count==10:
                for id,num in [('kuroha',0),('neon',1)]:
                    expect(journal.locator('.journal-tile').nth(num).locator('.journal-art')).to_have_attribute('src',arts[id]['face'])
                assert [r[2] for r in prizes[:2]]==['梨栖・玄羽','霓嵐・赫絲']
            check_receipt(journal,prizes,height)
            journal.locator('.journal-action').click()
            result=panel.locator('.result-landing')
            expect(result.locator('.journal-prize')).to_have_count(len(prizes))
            check_receipt(result,prizes,height)
            if captures and pool=='draw' and count==10:
                result.locator('.journal-rare-receipt summary').click()
                page.screenshot(path=captures/'十連高稀有收錄.png')
            result.locator('.result-pool-link').click()
    allowed={p for h in arts.values() for p in h.values()}
    assert all(any(url.endswith('/'+p) for p in allowed) for url in hero_requests),hero_requests
    assert not errors,errors
    browser.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            exercise(pw.chromium.launch(executable_path=which('chromium')),f'http://127.0.0.1:{server.server_port}/')
    print('PASS 320×568 paired permanent art, exact normal rates, all three paid pools, single/ten, each rare reveal, skipped & reduced-motion receipts and repeat controls.')
