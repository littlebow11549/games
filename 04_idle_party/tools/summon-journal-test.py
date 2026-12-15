"""Check summon ordering, full character art, wallet settlement and keyboard return."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def fund_ten(page):
    panel = page.locator("#panel")
    panel.locator('[data-open="shop"]').first.click()
    panel.locator("[data-pack]").last.click()
    panel.locator("[data-confirm-pack]").click()
    panel.locator('[data-open="return-pool"]').click()


def verify(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(url)
    panel = page.locator("#panel")
    journal = page.locator("dialog.summon-journal")
    page.evaluate("Math.random = () => 0.999")
    panel.locator('[data-action="draw"]').click()
    expect(journal.locator('.journal-detail[data-rarity="UR"] .journal-name')).to_have_text("梨栖・玄羽")
    expect(journal.locator(".journal-detail img.journal-art")).to_have_attribute(
        "src", "assets/runtime/pic/heroes-r2/kuroha-card.webp")
    expect(journal.locator(".journal-reward")).to_contain_text("1 星")
    journal.get_by_role("button", name="完成").click()
    expect(panel.locator(".summon-results h3")).to_be_focused()
    expect(panel.locator(".summon-art")).to_have_attribute("src", "assets/runtime/pic/heroes-r2/kuroha-card.webp")
    panel.locator('[data-hero-guide="kuroha"]').first.click()
    expect(panel.locator(".archive-details img")).to_have_attribute("src", "assets/runtime/pic/heroes-r2/kuroha-card.webp")
    panel.locator('.panel-dock [data-destination="draw"]').click()

    fund_ten(page)
    page.evaluate("Math.random = () => 0")
    panel.locator('[data-stone-draw="10"]').click()
    journal.get_by_role("button", name="看全部").first.click()
    tiles = journal.locator(".journal-tile")
    expect(tiles).to_have_count(10)
    assert tiles.locator(".journal-number").all_text_contents() == [f"{i:02d}" for i in range(1, 11)]
    expect(tiles.last).to_contain_text("SSR")
    tiles.last.click()
    expect(journal.locator(".journal-count")).to_have_text("10 / 10")
    journal.get_by_role("button", name="返回招募總覽").click()
    expect(tiles.last).to_be_focused()
    journal.get_by_role("button", name="完成").click()
    page.reload()
    expect(panel.locator('[data-action="draw"]')).to_be_enabled()
    save = page.evaluate("JSON.parse(localStorage.getItem('idle_party.save.dev.v1'))")
    assert (save["tickets"], save["stones"], len(save["drawHistory"])) == (9, 0, 11)

    page.set_viewport_size({"width": 320, "height": 568})
    page.emulate_media(reduced_motion="reduce")
    fund_ten(page)
    panel.locator('[data-open="weapon"]').first.click()
    panel.locator('[data-banner-kind="weapon"][data-banner-count="10"]').click()
    expect(journal.locator(".journal-cover")).to_have_count(0)
    expect(tiles).to_have_count(10)
    tiles.first.click()
    expect(journal.locator(".journal-reward")).to_contain_text("取得武器")
    journal.get_by_role("button", name="返回招募總覽").click()
    journal.get_by_role("button", name="完成").click()
    expect(panel.locator(".ars-history h4")).to_be_focused()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(root))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=getenv("CHROMIUM_PATH") or which("chromium"))
                try:
                    verify(browser, f"http://127.0.0.1:{server.server_port}/04_idle_party/?dev=all&screen=draw")
                finally:
                    browser.close()
        finally:
            server.shutdown()
    print("PASS: booklet, breakthrough labels, UR, ordered ten-pull, immediate skip, "
          "weapon reveal, focus, reduced motion and persistent debit")
