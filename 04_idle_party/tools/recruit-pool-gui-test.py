"""Run through the regular 100th and both selectable limited 200th pulls in real Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test
from roster_art_fixture import roster_art


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture(page, name):
    directory=getenv("RECRUIT_EVIDENCE")
    if directory:
        path=Path(directory)
        path.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(path/(name+".png")))


def check(browser, url, goal, width):
    page=browser.new_page(viewport={"width":width,"height":844},reduced_motion="reduce")
    page.clock.set_fixed_time('2026-12-21T04:00:00Z')
    problems=[]
    page.on("pageerror",lambda e:problems.append(str(e)))
    page.goto(url)
    register_for_test(page)
    panel=page.locator("#panel")
    expect(panel.locator("[data-mileage=permanent]")).to_be_visible()
    page.add_init_script("""(() => {
      const k='idle_party.save.preview.season-r3.v1',s=JSON.parse(localStorage.getItem(k));
      if (!sessionStorage.getItem('boundary-scenario')) {
        Object.assign(s,{stones:400,tickets:1,pity:9,recruitMileage:{permanent:99,featured:199},bannerPity:{featured:9}});
        localStorage.setItem(k,JSON.stringify(s));sessionStorage.setItem('boundary-scenario','1');
      }
      Math.random=()=>0;
    })()""")
    page.reload()
    permanent=panel.locator("[data-mileage=permanent]")
    expect(permanent).to_contain_text("99 / 100")
    capture(page,goal+"-permanent-99")
    expect(panel.locator('.ars-target-rates li').first).to_contain_text('下一抽 25%')
    details=panel.locator(".pool-odds")
    details.locator("summary").click()
    assert '瑟菲菈' not in details.text_content() and '霜垣' not in details.text_content() and '賽蕾芙娜' in details.text_content()
    details.locator("summary").click()
    panel.locator('[data-pool-currency="ticket"]').click()
    panel.locator('[data-ticket-draw="1"]').click()
    journal=page.locator(".summon-journal")
    expect(journal.locator(".journal-detail")).to_have_attribute("data-rarity","UR")
    journal.get_by_role("button",name="完成").click()
    expect(permanent).to_contain_text("0 / 100")
    panel.locator('[data-open="featured"]').first.click()
    target=panel.locator('[data-featured-target="'+goal+'"]')
    target.click()
    expect(target).to_have_attribute("aria-pressed","true")
    limited=panel.locator("[data-mileage=featured]")
    expect(limited).to_contain_text("199 / 200")
    for subject in ['queen','frostbear']:
        trigger=panel.locator('[data-featured-target="'+subject+'"]')
        trigger.click()
        expect(limited).to_contain_text("199 / 200")
        expect(panel.locator(".ars-target-rates li").filter(has_text=trigger.locator("strong").text_content())).to_contain_text("下一抽 100%")
    target.click()
    page.reload()
    panel.locator('[data-open="featured"]').first.click()
    expect(target).to_have_attribute("aria-pressed","true")
    assert panel.locator(".summon-banner [data-view-art]").get_attribute("data-view-art")==goal
    capture(page,goal+"-limited-199")
    panel.locator(".summon-banner [data-view-art]").click()
    img=page.locator("#card-viewer [data-art-image]")
    img.evaluate("im=>im.decode()")
    expect(img).to_have_attribute("src",roster_art(page)[goal]['card'])
    capture(page,goal+"-full-art")
    page.locator("#card-viewer [data-art-close]").click()
    # The 10-draw pity was removed on 2026-12-15; only the 200th roll is fixed.
    expect(panel.locator(".pool-odds")).not_to_contain_text("10 抽保底")
    panel.locator('[data-banner-kind="featured"][data-banner-count="1"]').click()
    expect(journal.locator(".journal-detail")).to_have_attribute("data-hero",goal)
    expect(journal.locator(".journal-reward")).to_contain_text("第 200 抽保底")
    capture(page,goal+"-limited-200-result")
    expect(journal.locator(".journal-tier")).to_contain_text("RAINBOW · 虹彩")
    assert journal.locator(".journal-seal use").get_attribute("href").endswith("#prism-regalia")
    journal.get_by_role("button",name="完成").click()
    expect(limited).to_contain_text("0 / 200")
    expect(panel.locator(".ars-history")).to_contain_text(target.locator("strong").text_content())
    save=page.evaluate("JSON.parse(localStorage.getItem('idle_party.save.preview.season-r3.v1'))")
    assert save['recruitMileage']=={'permanent':100,'featured':200} and save['stones']==240 and goal in save['owned']
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && document.querySelector('#panel-body').scrollWidth<=document.querySelector('#panel-body').clientWidth+1")
    thumb=page.locator(".panel-dock [data-destination=roster]")
    thumb.click()
    expect(panel.locator('[data-inspect="'+goal+'"]')).to_be_visible()
    assert not problems,problems
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser=playwright.chromium.launch(executable_path=getenv("CHROMIUM_PATH") or which("chromium"))
                try:
                    for target,width in [('queen',320),('frostbear',390)]:
                        check(browser,f'http://127.0.0.1:{server.server_port}/04_idle_party/?preview=1&screen=draw',target,width)
                finally:
                    browser.close()
        finally:
            server.shutdown()
    print('PASS regular UR, both selected guarantees, saved selection, independence, rainbow reveal, roster, original art and mobile layout')
