"""Check the mounted material board, actual writer lock and failed-write retry in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from registration_fixture import isolate_device_endpoints, register_for_test


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


SAVE = "idle_party.save.season-r3.v1"


def snapshot(page):
    return page.evaluate("key => JSON.parse(localStorage.getItem(key))", SAVE)


def check(browser, base, width, height):
    context = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce")
    page = context.new_page()
    problems = []
    page.on("pageerror", lambda exc: problems.append(str(exc)))
    isolate_device_endpoints(page)
    page.goto(base + "?screen=material")
    register_for_test(page)
    board = page.locator(".material-expeditions")
    expect(board.locator(".mat-route")).to_have_count(3)
    expect(board.locator(".mat-head")).to_contain_text("3 / 3")
    assert all(not btn.is_enabled() for btn in board.locator('[data-mat="materialSweep"]').all())
    # A normal seeded R3 save with the actual third field cleared. No material clears are fabricated.
    page.goto(base + "js/model.js")
    page.evaluate("""key => {
      const s=JSON.parse(localStorage.getItem(key)); s.bestDistance=900; s.distance=900; s.stage=10;
      for(const h of s.party) { h.level=22;h.maxHp+=147;h.hp=h.maxHp; }
      localStorage.setItem(key,JSON.stringify(s));
    }""", SAVE)
    page.goto(base)
    page.locator("#entry-go").click()
    page.locator('button.station-trigger[data-open="station"]').click()
    mode = page.locator('#panel [data-open="material"]')
    mode.first.click()
    start=board.locator('[data-mat="materialStart"][data-mat-stage="treasury"]')
    sweep=board.locator('[data-mat="materialSweep"][data-mat-stage="treasury"]')
    expect(start).to_be_enabled()
    expect(sweep).to_be_disabled()
    page.evaluate("""() => {
      const old=Storage.prototype.setItem;
      window.restoreWrite=()=>{Storage.prototype.setItem=old};
      Storage.prototype.setItem=function(k,v){
        if(k==='idle_party.save.season-r3.v1') throw new DOMException('quota','QuotaExceededError');
        return old.call(this,k,v);
      };
    }""")
    start.click()
    expect(board.locator(".mat-feedback")).to_contain_text("存檔失敗")
    assert not snapshot(page).get("materialLedger")
    page.evaluate("restoreWrite()")
    page.wait_for_timeout(425)
    start.click()
    expect(board.locator(".mat-head")).to_contain_text("2 / 3")
    first=snapshot(page)
    off_view=context.new_page()
    off_view.goto(base+"?screen=material")
    expect(off_view.locator(".material-expeditions")).to_contain_text("此分頁為唯讀")
    expect(off_view.locator("[data-mat-basic]")).to_be_disabled()
    off_view.close()
    page.bring_to_front()
    basic=board.locator("[data-mat-basic]")
    for _ in range(10):
        if board.locator(".mat-terminal").count():
            break
        basic.click()
        page.wait_for_function("""() => !!document.querySelector('.mat-terminal') ||
          document.querySelector('[data-mat-basic]')?.disabled === false""")
    expect(board.locator(".mat-terminal")).to_contain_text("手動通關")
    assert snapshot(page)["materialLedger"]["stock"]["treasury"]==1
    last=snapshot(page)
    assert last["distance"]!=first["distance"] or last["phase"]!=first["phase"] or last["stage"]!=first["stage"], (first["distance"],last["distance"])
    page.goto(base+"?screen=material")
    expect(board.locator(".mat-terminal")).to_contain_text("手動通關")
    board.locator('[data-mat="materialLeave"]').click()
    expect(sweep).to_be_enabled()
    for kind in ["foundry","workshop"]:
        expect(board.locator(f'[data-mat="materialSweep"][data-mat-stage="{kind}"]')).to_be_disabled()
    sweep.evaluate("b=>{b.click();b.click()}")
    state=snapshot(page)
    assert state["materialLedger"]["stock"]["treasury"]==2 and state["materialLedger"]["spent"]==2
    expect(board.locator(".mat-head")).to_contain_text("1 / 3")
    evidence=getenv("MATERIAL_EVIDENCE")
    if evidence:
        Path(evidence).mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(Path(evidence)/f'{width}x{height}-materials.png'))
    assert page.evaluate("document.querySelector('#panel-body').scrollWidth<=document.querySelector('#panel-body').clientWidth+1")
    page.wait_for_timeout(425)
    exchange=board.locator('[data-mat="materialExchange"][data-mat-stage="treasury"]')
    wallet=state["coins"]
    exchange.click()
    assert snapshot(page)["coins"]==wallet+60
    assert not problems,problems
    context.close()


if __name__=="__main__":
    root=Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser=playwright.chromium.launch(executable_path=getenv("CHROMIUM_PATH") or which("chromium"))
                try:
                    for dimensions in [(320,568),(390,844)]:
                        check(browser,f"http://127.0.0.1:{server.server_port}/04_idle_party/",*dimensions)
                finally:
                    browser.close()
        finally:
            server.shutdown()
    print("PASS #26 Chromium 320/390: real start, write failure/retry, two tabs, concurrent road, manual victory, reload, unlocked sweep, single credit and exchange")
