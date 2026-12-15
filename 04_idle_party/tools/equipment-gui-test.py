"""Exercise six equipment slots from the title and reload an upgraded v1 save."""
import functools
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from registration_fixture import register_for_test
from playwright.sync_api import sync_playwright, expect


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify(browser, base, width):
    context = browser.new_context(viewport={"width": width, "height": 844}, has_touch=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base)
    register_for_test(page)
    page.wait_for_function("localStorage.getItem('idle_party.save.season-r3.v1')")
    # Edit the legacy save between sessions so the outgoing writer cannot overwrite the fixture.
    page.goto(base + "js/card-art.js")
    page.evaluate("""() => {
        const saved = JSON.parse(localStorage.getItem('idle_party.save.season-r3.v1'));
        saved.weaponCounts={'copper-lance':1};
        saved.equippedWeapons={pot:'copper-lance:1'};
        delete saved.recruitCopies;
        localStorage.setItem('idle_party.save.season-r3.v1',JSON.stringify(saved));
    }""")
    page.goto(base)
    page.locator("#entry-go").click()
    page.get_by_role("button",name="帶隊出發").click()
    page.locator("#pause").click()
    page.locator('[data-open="station"]').click()
    page.locator('#station-menu [data-open="armory"]').click()
    expect(page.locator(".kit-header p")).to_contain_text("裝備 1 / 6 件")
    expect(page.locator('[data-kit-slot="weapon"]')).to_contain_text("銅脈長槍")
    page.locator('[data-gear-kit]').click()
    for item in ["courier-cap","wayfarer-cape","brass-glove","trail-boots","trail-compass"]:
        page.locator('.kit-inventory [data-equip-gear="'+item+':1"]').click()
    expect(page.locator(".kit-header p")).to_contain_text("裝備 6 / 6 件")
    page.locator("[data-armory-hero]").select_option("bear")
    page.locator('.kit-inventory [data-equip-gear="courier-cap:1"]').click()
    expect(page.locator('[data-kit-slot="head"]')).to_contain_text("飛郵風帽")
    page.locator("[data-armory-hero]").select_option("pot")
    page.locator('.kit-inventory [data-equip-gear="courier-cap:1"]').click()
    page.reload()
    page.locator("#entry-go").click()
    page.locator("#pause").click()
    page.locator('[data-open="station"]').click()
    page.locator('#station-menu [data-open="armory"]').click()
    expect(page.locator(".kit-header p")).to_contain_text("裝備 6 / 6 件")
    expect(page.locator('[data-gear-kit]')).to_have_count(0)
    expect(page.locator('[data-kit-slot="weapon"]')).to_contain_text("銅脈長槍")
    assert page.locator("#panel-body").evaluate("(p)=>p.scrollWidth<=p.clientWidth+1")
    assert page.evaluate("localStorage.getItem('idle_party.save.preview.season-r3.v1')") is None
    assert page.evaluate("typeof window.__dev") == "undefined"
    page.locator('[data-kit-slot="head"] button').click()
    expect(page.locator(".kit-header p")).to_contain_text("裝備 5 / 6 件")
    page.locator('.kit-inventory [data-equip-gear="courier-cap:1"]').click()
    expect(page.locator(".kit-header p")).to_contain_text("裝備 6 / 6 件")
    if os.getenv("EQUIPMENT_SCREENSHOT") and width==390:
        page.locator("#panel-body").evaluate("p=>p.scrollTop=0")
        page.screenshot(path=os.environ["EQUIPMENT_SCREENSHOT"])
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    server = ThreadingHTTPServer(("127.0.0.1",0), functools.partial(QuietHandler,directory=str(root)))
    thread = Thread(target=server.serve_forever,daemon=True)
    thread.start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=which("chromium") or which("google-chrome"),
                                         args=["--no-sandbox"])
            for width in [320,390]:
                verify(browser,f"http://127.0.0.1:{server.server_port}/04_idle_party/",width)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print("PASS: 320/390px title-to-armory flow, preserved weapon-only save, six slots, transfer, unequip, reload and preview save isolation.")
