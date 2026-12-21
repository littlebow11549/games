"""R6 ordinary-account UI regression for the 300 level cap and independent campaign tracks."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from registration_fixture import isolate_device_endpoints, register_for_test


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def capture(page, size, name):
    path = getenv('ROUTE_LEVEL_EVIDENCE')
    if path:
        target = Path(path)
        target.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=target / f'{size}-{name}.png', animations='disabled')


def seed(page, base, key, scenario):
    # Patch a private, enrolled R6 save only while no game session can overwrite it.
    page.goto(base + 'js/model.js')
    page.evaluate("""async ([key, scenario]) => {
      const {createState,encounter} = await import('./model.js');
      const cache = JSON.parse(localStorage[key]), s = createState(false);
      Object.assign(s, {deviceUid:cache.snapshot.deviceUid,season:cache.snapshot.season,coins:2000000,savedAt:Date.now()});
      if (scenario === 'training') {
        for (const [id, level, xp] of [['pot',299,458472], ['bear',298,454650], ['runner',298,454650]]) {
          const member = s.party.find(h => h.id === id);
          if (member) {
            const maxHp = member.baseHp + 7 * (level - 1);
            Object.assign(member,{level,xp,maxHp,hp:maxHp,xpNext:level===299?458473:454652});
          }
          s.training[id] = {level,xp};
        }
      } else {
        const all = Array.from({length:500},(_,i)=>i+1);
        s.mainCampaign = {version:1,runs:{
          normal:{clears:all.slice(),position:{index:77,stage:5,distance:453,offset:0}},
          hard:{clears:all.slice(),position:{index:7,stage:1,distance:36,offset:0}},
          hell:{clears:all.slice(1)}
        }};
        s.mainDifficulty='hell';
        s.mainNodeIndex=1;
        if (scenario === 'last') {
          s.mainCampaign.runs.hell.clears=all.slice();
          s.mainCampaign.runs.nightmare={clears:all.slice(0,499)};
          s.mainDifficulty='nightmare';s.mainNodeIndex=500;s.stage=30;s.distance=2994;
        }
        encounter(s);
        s.enemy.hp=1;
        s.enemy.attackTimer=60;
        for (const h of s.party) {h.attackTimer=2.5;h.hold=true;}
        s.stationShelter='battle';s.phase='march';
      }
      cache.snapshot=s;cache.dirty=true;cache.serial++;
      localStorage.setItem(key,JSON.stringify(cache));
    }""", [key, scenario])


def snapshot(page, key):
    return page.evaluate('key=>JSON.parse(localStorage[key]).snapshot', key)


def verify_money(page, key, balance):
    page.wait_for_function('([key,coins])=>JSON.parse(localStorage[key]).snapshot.coins===coins',
                           arg=[key,balance],timeout=8000)


def enter(page, base):
    page.goto(base)
    entry=page.locator('#entry-go')
    expect(entry).to_be_enabled()
    entry.click()
    if page.get_by_role('button',name='帶隊出發').is_visible():
        page.get_by_role('button',name='帶隊出發').click()
    expect(page.locator('#entry-screen')).to_be_hidden()
    # Continue on the admission screen resumes the march. Pause before inspecting
    # this encounter so the 1-HP opponent cannot die during the test's UI review.
    expect(page.locator('#pause')).to_be_enabled()
    page.locator('#pause').click()
    expect(page.locator('#start')).to_be_visible()


def open_character_menu(page, base, screen):
    page.goto(base+'?screen='+screen)
    panel=page.locator('#panel')
    if not panel.is_visible():
        page.wait_for_function("""() => document.querySelector('#panel').open ||
            (!document.querySelector('#entry-screen').open && !document.querySelector('#device-enrollment').open) ||
            !document.querySelector('#entry-go').disabled""")
    if not panel.is_visible():
        if page.locator('#entry-screen').is_visible():
            page.locator('#entry-go').click()
        if page.get_by_role('button',name='帶隊出發').is_visible():
            page.get_by_role('button',name='帶隊出發').click()
        if screen=='training':
            page.locator('[data-destination="expeditions"]:visible').first.click()
            page.locator('#panel-body [data-open="material"]').click()
            page.locator('#panel-body [data-open="training"]').click()
        else:
            page.locator('[data-destination="roster"]:visible').first.click()
    expect(panel).to_have_attribute('data-screen',screen)
    return panel


def training(page, base, key, width):
    seed(page,base,key,'training')
    roster=open_character_menu(page,base,'roster')
    detail=page.locator('#hero-detail-modal')
    confirm=page.locator('#transaction-confirm')
    balance=2000000
    for hero, selector, cost in [('pot','[data-quick-single]',1),('bear','[data-quick-train]',458475)]:
        roster.locator(f'[data-inspect="{hero}"]').click()
        for button in ['[data-quick-single]','[data-quick-train]']:
            expect(detail.locator(button)).to_be_enabled()
        detail.locator(selector).click()
        expect(confirm.locator('[data-confirm-cost]')).to_contain_text(f'{cost:,}')
        expect(confirm.locator('[data-confirm-outcome]')).to_contain_text('300')
        confirm.get_by_role('button',name='取消').click()
        verify_money(page,key,balance)
        assert snapshot(page,key)['training'][hero]['level']<300
        detail.locator(selector).click()
        confirm.locator('[data-confirm-action]').click()
        balance-=cost
        expect(detail.locator('[data-quick-single]')).to_be_disabled()
        expect(detail.locator('[data-quick-train]')).to_be_disabled()
        verify_money(page,key,balance)
        assert snapshot(page,key)['training'][hero]=={'level':300,'xp':0}
        if hero=='pot':
            capture(page,width,'角色詳情滿級')
        detail.locator('[data-close-hero-detail]').click()

    panel=open_character_menu(page,base,'training')
    select=panel.locator('.train-select select')
    select.select_option('runner')
    for action,cost,level in [('[data-train-request]',2,299),('[data-train-max]',458473,300)]:
        panel.locator(action).click()
        prompt=confirm if action=='[data-train-request]' else panel.locator('.train-confirm')
        expect(prompt).to_contain_text(f'{cost:,}')
        expect(prompt).to_contain_text(f'Lv.{level}')
        prompt.locator('[data-train-cancel], [value=cancel]').click()
        verify_money(page,key,balance)
        panel.locator(action).click()
        if level==300:
            capture(page,width,'候補升到300確認')
        prompt.locator('[data-train-approve], [data-confirm-action]').click()
        balance-=cost
        verify_money(page,key,balance)
        assert snapshot(page,key)['training']['runner']=={'level':level,'xp':0}
    expect(panel.locator('.training-detail')).to_contain_text('Lv. 300 · 滿級')
    expect(panel.locator('[data-train-request]')).to_be_disabled()
    expect(panel.locator('[data-train-max]')).to_be_disabled()
    capture(page,width,'隊員養成滿級')
    open_character_menu(page,base,'training').locator('.train-select select').select_option('runner')
    expect(panel.locator('.training-detail')).to_contain_text('Lv. 300 · 滿級')
    verify_money(page,key,balance)
    stored=snapshot(page,key)
    assert [stored['training'][hero] for hero in ['pot','bear','runner']]==[{'level':300,'xp':0}]*3
    assert all(h['level']==300 for h in stored['party'] if h['id'] in ['pot','bear'])


def campaign(page, base, key, width):
    seed(page,base,key,'campaign')
    enter(page,base)
    page.locator('#field-map').click()
    panel=page.locator('#panel')
    select=panel.locator('[data-main-difficulty]')
    expect(select).to_have_value('hell')
    assert select.locator('option').all_text_contents()==['普通','困難','地獄']
    expect(panel.locator('.route-standings dd')).to_have_text(['500 / 500','500 / 500','499 / 500'])
    select.select_option('hard')
    expect(panel.locator('.main-route-difficulty-help')).to_contain_text('本場以地獄結算')
    page.wait_for_function("key=>JSON.parse(localStorage[key]).snapshot.pendingMainDifficulty==='hard'",arg=key)
    before=snapshot(page,key)
    assert before['mainDifficulty']=='hell' and before['enemy']['difficulty']=='hell'
    capture(page,width,'交戰中變更下場難度')
    # The pending switch is part of the enrolled account cache, even at the station.
    enter(page,base)
    page.locator('#field-map').click()
    expect(select).to_have_value('hard')
    expect(panel.locator('.main-route-difficulty-help')).to_contain_text('本場以地獄結算')
    page.keyboard.press('Escape')
    page.locator('#start').click()
    page.wait_for_function("""key => {
      const s=JSON.parse(localStorage[key]).snapshot;
      return s.mainDifficulty==='hard' && s.mainCampaign.runs.hell.clears.length===500;
    }""",arg=key,timeout=16000)
    if page.locator('#pause').is_enabled():
        page.locator('#pause').click()
    page.locator('#field-map').click()
    expect(select.locator('option')).to_have_text(['普通','困難','地獄','夢魘'])
    expect(panel.locator('.route-standings dd')).to_have_text(['500 / 500','500 / 500','500 / 500','0 / 500'])
    expect(panel.locator('.world-route-heading')).to_contain_text('1–07')
    select.select_option('normal')
    expect(panel.locator('.world-route-heading')).to_contain_text('2–27')
    select.select_option('nightmare')
    expect(panel.locator('.world-route-heading')).to_contain_text('夢魘')
    expect(panel.locator('.world-route-heading')).to_contain_text('1–01')
    assert panel.locator('.world-route-list > li').count()==10
    last=panel.locator('.world-route-list > li').last
    last.locator('summary').click()
    last.locator('.route-page-label select').select_option('41')
    last.locator('[data-route-level="50"]').click()
    expect(last.locator('.route-level-detail')).to_contain_text('朝暉門衛')
    expect(last.locator('.route-level-detail')).to_contain_text('未通關')
    top=panel.locator('.world-route-heading')
    top.scroll_into_view_if_needed()
    capture(page,width,'三難通關與夢魘')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert panel.locator('#panel-body').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    enter(page,base)
    page.locator('#field-map').click()
    expect(select).to_have_value('nightmare')
    expect(panel.locator('.route-standings dd')).to_have_text(['500 / 500','500 / 500','500 / 500','0 / 500'])
    assert len(set(snapshot(page,key)['mainCampaign']['runs']['hell']['clears']))==500


def final_world(page,base,key,width):
    seed(page,base,key,'last')
    enter(page,base)
    page.locator('#field-map').click()
    panel=page.locator('#panel')
    message=panel.locator('.route-world-complete')
    expect(panel.locator('.route-standings dd')).to_have_text(['500 / 500']*3+['499 / 500'])
    expect(message).to_be_hidden()
    assert message.text_content()==''
    expect(panel.locator('.world-route-heading')).to_contain_text('10–50')
    page.keyboard.press('Escape')
    page.locator('#start').click()
    text='已經環繞世界一週'
    expect(page.locator('#toast')).to_have_text(text,timeout=15000)
    if page.locator('#pause').is_enabled():
        page.locator('#pause').click()
    capture(page,width,'第2000關實際勝利')
    page.locator('#field-map').click()
    expect(message).to_be_visible()
    expect(message).to_have_text(text)
    expect(panel.locator('.route-standings dd')).to_have_text(['500 / 500']*4)
    capture(page,width,'四難2000關環繞世界一週')
    enter(page,base)
    page.locator('#field-map').click()
    expect(message).to_be_visible()
    expect(message).to_have_text(text)
    expect(panel.locator('.route-standings dd')).to_have_text(['500 / 500']*4)
    saved=snapshot(page,key)
    for name in ('normal','hard','hell','nightmare'):
        assert set(saved['mainCampaign']['runs'][name]['clears'])==set(range(1,501))


def exercise(browser, base, size):
    width,height=size
    ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=width<800,
                            is_mobile=width<800,locale='zh-TW',reduced_motion='reduce')
    # Production player services are inaccessible. R6 responses are private to this context.
    ctx.route('**/*',lambda r: r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.abort())
    page=ctx.new_page()
    page.set_default_timeout(7000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    try:
        isolate_device_endpoints(page)
        page.goto(base)
        register_for_test(page)
        key=page.wait_for_function(r"""() => Object.keys(localStorage).find(key =>
          /^idle_party\.save\.season-r6\.v1\.SJ-[A-F0-9]{16}$/.test(key) && JSON.parse(localStorage[key]).version>0)""").json_value()
        training(page,base,key,width)
        print(f'PASS {width}×{height}: both training/roster actions, cancel, receipts, 299→300, reload',flush=True)
        campaign(page,base,key,width)
        print(f'PASS {width}×{height}: live held battle, independent positions, last clear and persisted nightmare',flush=True)
        final_world(page,base,key,width)
        assert not errors,errors
        print(f'PASS {width}×{height}: 1999→2000, exact world completion message on win and reload',flush=True)
    finally:
        ctx.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server:
        thread=Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=which('chromium'))
                for size in [(320,568),(390,844),(1366,900)]:
                    exercise(browser,f'http://127.0.0.1:{server.server_port}/',size)
                browser.close()
        finally:
            server.shutdown()
            thread.join()
