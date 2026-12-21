"""Exercise the actual map, five added battle scenes and legacy route continuity for an enrolled account in Chromium."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from registration_fixture import isolate_device_endpoints, register_for_test

OUTPUT = os.getenv('WORLD_ROUTE_EVIDENCE')
REGIONS = [
    ('glass-marsh','鏡蘆淺灘','鏡沼鷺王'),
    ('ember-kiln','暮火陶窯','熔心窯偶'),
    ('wind-viaduct','長風懸橋','斷索風隼'),
    ('moon-belfry','望月鐘塔','沉月鐘靈'),
    ('dawn-gate','曙星天門','朝暉門衛'),
]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture(page, name):
    if OUTPUT:
        page.screenshot(path=Path(OUTPUT)/(name+'.png'), animations='disabled')


def stage_save(page, base, key, index, legacy=False):
    # Prepare an encounter off the game page with production constructors. The
    # actual account UI stays on its regular URL and has no practice controls.
    page.goto(base+'js/model.js')
    page.evaluate("""async ([key,index,legacy]) => {
        const {createState,encounter} = await import('./model.js');
        const {DUNGEONS} = await import('./dungeons.js');
        const {mainNode,SUBLEVELS_PER_DISTRICT} = await import('./main-route.js');
        const cache=JSON.parse(localStorage[key]);
        const state=createState(false);
        const node=mainNode((index+1)*SUBLEVELS_PER_DISTRICT,'fixed-district');
        Object.assign(state,{deviceUid:cache.snapshot.deviceUid,season:cache.snapshot.season,
            mainNodeIndex:node.index,stage:node.legacyWorldStage,distance:node.distance,
            bestDistance:(node.legacyWorldStage-1)*100,tickets:9,savedAt:Date.now()});
        state.worldRoute.cleared=DUNGEONS.slice(0,index).map(d=>d.id);
        state.mainCampaign.runs.normal={clears:Array.from({length:node.index-1},(_,i)=>i+1)};
        encounter(state);
        if (legacy) {
            delete state.worldRoute;
            delete state.mainCampaign;
            delete state.mainNodeIndex;
            state.stage=18; state.bestDistance=1700; state.distance=1800;
            state.enemy.hp=413;
        }
        state.enemy.heavyTimer=.8;
        for (const member of state.party) member.hold=true;
        cache.snapshot=state;
        cache.dirty=true;
        cache.serial++;
        localStorage.setItem(key,JSON.stringify(cache));
    }""",[key,index,legacy])
    page.goto(base)
    expect(page.locator('#entry-go')).to_be_enabled()
    page.locator('#entry-go').click()
    guide=page.get_by_role('button',name='帶隊出發')
    if guide.is_visible():
        guide.click()
    expect(page.locator('#entry-screen')).to_be_hidden()


def open_map(page):
    page.locator('#field-map').click()
    panel=page.locator('#panel:modal')
    expect(panel.locator('.world-route-list li')).to_have_count(10)
    expect(panel.locator('[data-visit]')).to_have_count(0)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    active=panel.locator('.world-route-list li[aria-current="location"]')
    expect(active.locator('details')).to_have_attribute('open','')
    return panel,active


def run(browser, base, dimensions):
    width,height=dimensions
    context=browser.new_context(viewport={'width':width,'height':height},
                                is_mobile=width<800,has_touch=width<800,reduced_motion='reduce',locale='zh-TW')
    try:
        context.route('**/*',lambda r: r.continue_() if urlsplit(r.request.url).netloc==urlsplit(base).netloc else r.abort())
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda exc: errors.append(str(exc)))
        isolate_device_endpoints(page)
        page.goto(base)
        expect(page).to_have_title('星之旅途')
        if width==667:
            gate=page.locator('#portrait-lock:modal')
            expect(gate).to_be_visible()
            expect(gate).to_contain_text('請轉回直式遊玩')
            page.keyboard.press('Escape')
            expect(gate).to_be_visible()
            capture(page,'667-orientation-lock')
            page.set_viewport_size({'width':height,'height':width})
            expect(gate).to_have_count(0)
        register_for_test(page)
        key=page.wait_for_function(r"""() => Object.keys(localStorage).find(key =>
          /^idle_party\.save\.season-r6\.v1\.SJ-[A-F0-9]{16}$/.test(key) && JSON.parse(localStorage[key]).version>0)""").json_value()
        regions=enumerate(REGIONS,start=5) if width==390 else [(9,REGIONS[-1])]
        for index,(slug,name,boss) in regions:
            stage_save(page,base,key,index)
            expect(page.locator('#trail-title')).to_have_text(name)
            expect(page).to_have_title('星之旅途')
            expect(page.locator('#map-count')).to_contain_text(f'{index+1}/10')
            expect(page.locator('#enemy-name')).to_have_text(boss)
            expect(page.locator('#enemy-tell')).to_contain_text('秒',timeout=4000)
            if width == 667:
                placement = page.evaluate('''() => {
                  const r=s=>document.querySelector(s).getBoundingClientRect(),
                    field=r('#trail'),party=r('.party'),enemy=r('#enemy'),
                    separate=b=>enemy.right<=b.left || b.right<=enemy.left ||
                      enemy.bottom<=b.top || b.bottom<=enemy.top;
                  return {stacked:field.bottom<=party.top+1,h:field.height,
                    separated:separate(r('#distance')) && separate(r('#pause'))};
                }''')
                assert placement['stacked'] and placement['h']>=160 and placement['separated'],placement
                expect(page.locator('#squad .unit')).to_have_count(4)
            capture(page,f'{width}-{index+1}-{slug}-warning')
            panel,active=open_map(page)
            expect(active.locator('summary strong')).to_have_text(name)
            expect(active.locator('.world-route-detail h4')).to_contain_text(boss)
            for level in (17,34):
                active.locator('.route-page-label select').select_option(str(level//10*10+1))
                active.locator(f'[data-route-level="{level}"]').click()
                expect(active.locator('.route-level-detail')).to_contain_text(f'第 {level} 關 · 精英 ')
            last=panel.locator('.world-route-list li').last
            last.locator('summary').focus()
            last.locator('summary').press('Enter')
            expect(last.locator('.world-route-detail h4')).to_contain_text('朝暉門衛')
            # Return to the actual current district's summary for the map screenshot.
            active.locator('summary').scroll_into_view_if_needed()
            if index==9:
                if not active.locator('.world-route-detail').is_visible():
                    active.locator('summary').click()
                capture(page,f'{width}-map-tenth-region')
            page.keyboard.press('Escape')
            expect(panel).to_be_hidden()
            expect(page.locator('#field-map')).to_be_focused()
            if width == 667:
                party=page.locator('.party')
                fourth=party.locator('#squad .unit').last
                expect(fourth.locator('progress')).to_be_visible()
                fourth.locator('.skill').click()
                expect(page.locator('#battle-skills')).to_be_visible()
                expect(party.locator('[data-cast-skill]')).to_have_count(3)
                party.locator('.back-to-squad').click()
                expect(fourth.locator('.skill')).to_be_visible()
        if width==390:
            stage_save(page,base,key,0,legacy=True)
            expect(page.locator('#trail-title')).to_have_text('霧嶺古道')
            expect(page).to_have_title('星之旅途')
            expect(page.locator('#map-count')).to_contain_text('第2輪')
            expect(page.locator('#enemy-name')).to_have_text('銅角遺衛')
            panel,_=open_map(page)
            expect(panel.locator('.world-route-heading small')).to_contain_text('第 2 輪 · 主線第 1 / 10 部')
            expect(panel.locator('.world-route-state',has_text='已通關')).to_have_count(5)
            expect(panel.locator('.world-route-state',has_text='0 / 50')).to_have_count(5)
            capture(page,'390-migrated-route')
            page.reload()
            expect(page.locator('#entry-location')).to_contain_text('霧嶺古道')
            state=page.evaluate('key=>JSON.parse(localStorage[key]).snapshot',key)
            assert state['stage']==18 and state['bestDistance']==1700 and state['tickets']==9
            assert state['worldRoute']['stageOffset']==15 and len(state['worldRoute']['cleared'])==5
        assert not errors,errors
        print(f'PASS {width}×{height}: travel map, battle warnings and keyboard controls',flush=True)
    finally:
        context.close()


def main():
    if OUTPUT: Path(OUTPUT).mkdir(parents=True,exist_ok=True)
    root=Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as api:
                browser=api.chromium.launch(executable_path=which('chromium'))
                try:
                    base=f'http://127.0.0.1:{server.server_port}/04_idle_party/'
                    for dimensions in [(320,568),(375,667),(390,844),(667,375),(1366,768)]:
                        run(browser,base,dimensions)
                finally:
                    browser.close()
        finally:
            server.shutdown()


if __name__=='__main__':
    main()
