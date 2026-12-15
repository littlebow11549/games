"""Exercise the actual map, five added battle scenes and R3 save continuity in Chromium."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from registration_fixture import isolate_device_endpoints, register_for_test

SAVE = 'idle_party.save.season-r3.v1'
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


def stage_save(page, base, index, legacy=False):
    # Prepare an encounter off the game page with production constructors. The
    # actual account UI stays on its regular URL and has no practice controls.
    page.goto(base+'js/model.js')
    page.evaluate("""async ([key,index,legacy]) => {
        const {createState,act} = await import('./model.js');
        const {DUNGEONS} = await import('./dungeons.js');
        const previous=JSON.parse(localStorage.getItem(key));
        const state=createState(true);
        act(state,'visitDungeon',{index:legacy?0:index});
        delete state.practiceStage;
        state.dev=false;
        state.deviceUid=previous.deviceUid;
        state.bestDistance=(state.stage-1)*100;
        state.worldRoute.cleared=DUNGEONS.slice(0,index).map(d=>d.id);
        state.tickets=9;
        if (legacy) {
            delete state.worldRoute;
            state.stage=18; state.bestDistance=1700; state.distance=1800;
            state.enemy.hp=413;
        }
        state.savedAt=Date.now();
        state.enemy.heavyTimer=.8;
        for (const member of state.party) member.hold=true;
        localStorage.setItem(key,JSON.stringify(state));
    }""",[SAVE,index,legacy])
    page.goto(base)
    expect(page.locator('#entry-go')).to_be_enabled()
    page.locator('#entry-go').click()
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
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda exc: errors.append(str(exc)))
        isolate_device_endpoints(page)
        page.goto(base)
        register_for_test(page)
        regions=enumerate(REGIONS,start=5) if width==390 else [(9,REGIONS[-1])]
        for index,(slug,name,boss) in regions:
            stage_save(page,base,index)
            expect(page.locator('#trail-title')).to_have_text(name)
            expect(page.locator('#map-count')).to_contain_text(f'{index+1} / 10')
            expect(page.locator('#enemy-name')).to_have_text(boss)
            expect(page.locator('#enemy-tell')).to_contain_text('秒',timeout=4000)
            if width == 667:
                placement = page.evaluate('''() => {
                  const r=s=>document.querySelector(s).getBoundingClientRect(),
                    field=r('#trail'),party=r('.party'),enemy=r('#enemy'),map=r('.map-base');
                  return {stacked: field.bottom<=party.top+1, h:field.height / Number(getComputedStyle(document.documentElement).zoom),
                    separated: enemy.bottom<map.top, canScroll: document.querySelector('.party').scrollHeight>=party.height};
                }''')
                assert placement['stacked'] and placement['h']>=160 and placement['separated'] and placement['canScroll'],placement
                expect(page.locator('#squad .unit')).to_have_count(4)
            capture(page,f'{width}-{index+1}-{slug}-warning')
            panel,active=open_map(page)
            expect(active.locator('summary strong')).to_have_text(name)
            expect(active.locator('.world-route-detail h4')).to_contain_text(boss)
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
            stage_save(page,base,0,legacy=True)
            expect(page.locator('#trail-title')).to_have_text('霧嶺古道')
            expect(page.locator('#map-count')).to_contain_text('第 2 輪')
            expect(page.locator('#enemy-name')).to_have_text('銅角遺衛')
            panel,_=open_map(page)
            expect(panel.locator('.world-route-heading small')).to_contain_text('地區首通 5 / 10')
            expect(panel.locator('.world-route-state',has_text='未首通')).to_have_count(5)
            capture(page,'390-migrated-route')
            page.reload()
            expect(page.locator('#entry-location')).to_contain_text('霧嶺古道')
            state=page.evaluate('key=>JSON.parse(localStorage.getItem(key))',SAVE)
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
