"""Inspect all 500 live map nodes and the final nightmare gate at 320×568."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from os import getenv
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import expect,sync_playwright
from registration_fixture import register_for_test


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass


def open_map(page):
    page.locator('#entry-go').click()
    guide=page.get_by_role('button',name='帶隊出發')
    if guide.is_visible():
        guide.click()
    page.locator('#field-map').click()
    panel=page.locator('#panel:modal')
    expect(panel.locator('.world-route')).to_be_visible()
    return panel


def inspect_realms(page,panel,complete,capture):
    trigger=panel.locator('[data-open-realms]')
    trigger.click()
    atlas=panel.locator('.realm-atlas')
    expect(atlas).to_be_visible()
    chart=atlas.locator('.realm-chart')
    assert chart.locator('img').evaluate('async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]}')==[1024,1536]
    expect(panel.locator('[data-main-difficulty]')).to_be_hidden()
    if complete:
        expect(atlas.locator('footer h4')).to_have_text('已經環繞世界一週')
        expect(atlas.locator('footer p')).to_contain_text('2,000')
    else:
        expect(atlas.locator('footer p')).to_contain_text('普通')
        assert '已經環繞世界一週' not in atlas.inner_text()
    if capture: page.screenshot(path=capture)
    assert atlas.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    for realm,title in [('stelove','時代熱・光之次元'),('Aphason','Aphason・最終之地')]:
        marker=atlas.locator(f'[data-realm="{realm}"]')
        marker.click()
        expect(marker).to_have_attribute('aria-pressed','true')
        expect(atlas.locator('footer p')).to_contain_text('尚未開放')
        action=atlas.locator('[data-realm-inspect]')
        expect(action).to_have_text('查看傳聞')
        action.click()
        expect(atlas.locator('.realm-lore h4')).to_have_text(title)
        assert atlas.locator('.realm-lore button').count()==1
        page.keyboard.press('Escape')
        expect(chart).to_be_visible()
        expect(panel).to_be_visible()
    atlas.locator('[data-realm-back]').click()
    expect(trigger).to_be_focused()
    trigger.click()
    atlas.locator('[data-realm-inspect]').click()
    expect(panel.locator('[data-main-difficulty]')).to_be_visible()


def run(browser,base):
    page=browser.new_page(viewport={'width':320,'height':568},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda err: errors.append(str(err)))
    page.goto(base)
    register_for_test(page)
    panel=open_map(page)
    rows=panel.locator('.world-route-list>li')
    expect(rows).to_have_count(10)
    picker=panel.locator('[data-main-difficulty]')
    assert picker.locator('option').all_text_contents()==['普通','困難','地獄']
    assert '夢魘' not in panel.inner_text()
    assert panel.locator('[data-visit]').count()==0
    expect(panel.locator('.route-world-complete')).to_be_hidden()
    evidence=Path(getenv('CAMPAIGN_UI_EVIDENCE')) if getenv('CAMPAIGN_UI_EVIDENCE') else None
    if evidence:
        evidence.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=evidence/'一般進度與關卡.png')
    inspect_realms(page,panel,False,evidence/'三界世界地圖.png' if evidence else None)
    for i in range(10):
        row=rows.nth(i)
        entry=row.locator('details')
        if entry.get_attribute('open') is None:
            entry.locator('summary').click()
        for start in range(1,51,10):
            row.locator('.route-page-label select').select_option(str(start))
            assert row.locator('[data-route-level]').all_text_contents()==[f'{n:02d}' for n in range(start,start+10)]
        row.locator('[data-route-level="50"]').click()
        boss=row.locator('h4').inner_text().split()[-1]
        expect(row.locator('.route-level-detail')).to_contain_text(f'第 50 關 · {boss}')
        row.locator('summary').click()
    assert panel.locator('#panel-body').evaluate('body=>body.scrollWidth<=body.clientWidth+1')
    # A synthetic, isolated preview save makes the exact 1,499/1,500 threshold observable.
    page.close()
    page=browser.new_page(viewport={'width':320,'height':568},reduced_motion='reduce')
    page.on('pageerror',lambda err: errors.append(str(err)))
    page.goto(base+'?preview=1')
    register_for_test(page)
    key='idle_party.save.preview.season-r3.v1'
    page.wait_for_function('key=>Boolean(localStorage.getItem(key))',arg=key)
    page.goto(base+'js/model.js')
    page.evaluate("""key=>{
      const s=JSON.parse(localStorage.getItem(key)), all=Array.from({length:500},(_,i)=>i+1);
      s.mainDifficulty='normal'; s.mainCampaign={version:1,runs:{
        normal:{clears:all},hard:{clears:all},hell:{clears:all.slice(1)}
      }};
      s.savedAt=Date.now();localStorage.setItem(key,JSON.stringify(s));
    }""",key)
    page.goto(base+'?preview=1')
    panel=open_map(page)
    assert '夢魘' not in panel.inner_text()
    expect(panel.locator('.route-standings')).to_contain_text('499 / 500')
    page.goto(base+'js/model.js')
    page.evaluate("""async key=>{
      const {advance,encounter}=await import('./model.js');
      const s=JSON.parse(localStorage.getItem(key));
      s.mainDifficulty='hell';s.mainNodeIndex=1;s.stage=1;s.distance=0;s.phase='march';s.worldRoute.stageOffset=0;
      delete s.stationShelter;
      encounter(s);for(const mob of [s.enemy,...s.enemy.pack.others])mob.hp=1;
      for(const hero of s.party){hero.hp=hero.maxHp;hero.attackTimer=0;hero.hold=false;}
      for(let i=0;i<10&&!s.mainCampaign.runs.hell.clears.includes(1);i++)advance(s,0.4);
      if(!s.mainCampaign.runs.hell.clears.includes(1))throw Error('final real victory not credited');
      s.savedAt=Date.now();localStorage.setItem(key,JSON.stringify(s));
    }""",key)
    page.goto(base+'?preview=1')
    panel=open_map(page)
    picker=panel.locator('[data-main-difficulty]')
    assert picker.locator('option').all_text_contents()==['普通','困難','地獄','夢魘']
    picker.select_option('nightmare')
    expect(panel.locator('.world-route-heading>p',has_text='夢魘　0 / 500')).to_be_visible()
    expect(picker).to_have_value('nightmare')
    assert len(panel.locator('.route-standings div').all())==4
    if evidence:
        page.screenshot(path=evidence/'全通後夢魘.png')
    page.keyboard.press('Escape')
    expect(page.locator('#panel')).to_be_hidden()
    page.goto(base+'js/model.js')
    page.evaluate("""key=>{
      const s=JSON.parse(localStorage.getItem(key)), all=Array.from({length:500},(_,i)=>i+1);
      s.mainDifficulty='normal'; s.mainCampaign.runs.nightmare={clears:all.slice(0,-1)};
      s.savedAt=Date.now();localStorage.setItem(key,JSON.stringify(s));
    }""",key)
    page.goto(base+'?preview=1')
    panel=open_map(page)
    expect(panel.locator('.route-standings')).to_contain_text('499 / 500')
    expect(panel.locator('.route-world-complete')).to_be_hidden()
    assert '已經環繞世界一週' not in panel.inner_text()
    page.goto(base+'js/model.js')
    page.evaluate("""async key=>{
       const s=JSON.parse(localStorage.getItem(key)), {encounter}=await import('./model.js');
       Object.assign(s,{mainDifficulty:'nightmare',mainNodeIndex:500,stage:30,distance:3000,phase:'march'});
       s.worldRoute.stageOffset=0;delete s.stationShelter;
       encounter(s);s.enemy.hp=1;
       for (const hero of s.party){hero.hp=hero.maxHp;hero.attackTimer=0;hero.hold=false;}
       s.savedAt=Date.now();localStorage.setItem(key,JSON.stringify(s));
    }""",key)
    page.goto(base+'?preview=1')
    page.locator('#entry-go').click()
    toast=page.locator('#toast')
    expect(toast).to_have_text('已經環繞世界一週')
    expect(toast).to_be_visible()
    if evidence:
        page.screenshot(path=evidence/'全服征途完成-遠征通知.png')
    page.locator('#field-map').click()
    completion=page.locator('.route-world-complete')
    expect(completion).to_have_text('已經環繞世界一週')
    expect(completion).to_be_visible()
    page.reload()
    panel=open_map(page)
    expect(panel.locator('.route-world-complete')).to_have_text('已經環繞世界一週')
    expect(panel.locator('.route-world-complete')).to_be_visible()
    if evidence:
        page.screenshot(path=evidence/'四難全通-重開地圖.png')
    inspect_realms(page,panel,True,evidence/'三界全通.png' if evidence else None)
    assert not errors,errors
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=which('chromium'))
            run(browser,f'http://127.0.0.1:{server.server_port}/')
            browser.close()
    print('PASS 320×568 production map, 10×50 nodes, 10 live boss names, separate difficulty ledgers, hidden at 1,499 and visible after final credited battle; 1,999/2,000 reward, live HUD and reloaded persistent map; no horizontal overflow.')
