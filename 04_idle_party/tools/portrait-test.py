"""Exercise the public hub's Star Journey entry on a local copy of the site."""
import functools
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from registration_fixture import register_for_test
from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, base, width, height):
    context = browser.new_context(viewport={"width": width, "height": height},
                                  locale="zh-TW", reduced_motion="reduce")
    try:
        page = context.new_page()
        page.goto(base)
        card = page.locator('[data-game-id="star-journey"] h3 a')
        expect(card).to_have_attribute("href", "04_idle_party/")
        expect(page.locator(".star-feature .brave-banner-play")).to_have_attribute("href", "04_idle_party/")
        with page.expect_popup() as popup:
            card.click()
        game = popup.value
        register_for_test(game)
        start = game.locator("#entry-go")
        expect(start).to_be_enabled()
        title = game.locator("#entry-screen").bounding_box()
        assert abs(title["width"] - min(width, 1440)) < 1
        assert abs(title["height"] - height) < 1
        assert abs(2 * title["x"] + title["width"] - width) < 2
        game.get_by_role("button", name="跳過引導，直接出發").click()
        assert game.url.split("#")[0].endswith("/04_idle_party/")
        game.locator("#pause").click()
        dock = game.locator("#game-dock")
        expect(dock).to_be_visible()
        field = game.locator("body").bounding_box()
        short_landscape = width >= 500 and height <= 500 and width > height
        portrait_mobile = width <= 600 and height >= width
        frame_width = width if portrait_mobile else min(width, 460, max(288, height * 0.61))
        frame_height = height if portrait_mobile else min(height, 920)
        if short_landscape:
            # The live field expands into two columns. Dialogs keep their portrait frame.
            arena = game.locator(".battlefield").bounding_box()
            party = game.locator(".party").bounding_box()
            assert field["width"] == min(width, 960)
            assert abs(2 * field["x"] + field["width"] - width) <= 1
            assert arena["x"] + arena["width"] <= party["x"] + 1
        else:
            assert abs(field["width"] - frame_width) < 1
            assert abs(field["height"] - frame_height) < 1
            assert abs(2 * field["x"] + field["width"] - width) < 2
            assert abs(2 * field["y"] + field["height"] - height) < 2
        assert dock.bounding_box()["y"] + dock.bounding_box()["height"] <= height + 1
        assert game.evaluate("document.documentElement.scrollHeight <= innerHeight + 1")
        assert game.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        skills = game.locator("#squad .skill")
        expect(skills).to_have_count(4)
        for skill in skills.all():
            if short_landscape:
                skill.scroll_into_view_if_needed()
            rect = skill.bounding_box()
            assert rect["height"] >= 44 and rect["width"] >= 44
            assert rect["y"] + rect["height"] <= dock.bounding_box()["y"] + 1
            if short_landscape:
                assert rect["y"] >= party["y"] - 1
                skill.click()
                expect(game.locator("#battle-skills")).to_be_visible()
                game.locator("#battle-skills .back-to-squad").click()
        expect(dock.get_by_role("button")).to_have_count(5)
        for item in dock.get_by_role("button").all():
            box = item.bounding_box()
            assert box["width"] >= 44 and box["height"] >= 44
            assert item.evaluate("""e => {const r = e.getBoundingClientRect();
                return e.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));}""")
        dock.locator("[data-open=roster]").click()
        if short_landscape:
            panel = game.locator("#panel").bounding_box()
            assert abs(panel["width"] - frame_width) < 1
            assert abs(panel["height"] - frame_height) < 1
            assert abs(2 * panel["x"] + panel["width"] - width) < 2
        game.locator("[data-swap=runner]").click()
        game.locator("[data-auto-preview]").click()
        expect(game.locator(".formation-preview li img")).to_have_count(4)
        assert game.locator(".formation-preview h3").evaluate("e => document.activeElement === e")
        game.locator("[data-auto-apply]").click()
        game.locator(".panel-dock [data-destination=march]").click()
        expect(game.locator("#squad .unit").first).to_contain_text("陶阿圓")
        expect(game.locator("#cover")).to_be_visible()
        print(f"PASS {width}x{height}: game frame, four reachable skills, five dock buttons, squad preview and apply")
    finally:
        context.close()


def main():
    root = Path(__file__).resolve().parents[2]
    handler = functools.partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                executable = os.environ.get("CHROMIUM_PATH") or which("chromium")
                browser = playwright.chromium.launch(executable_path=executable)
                try:
                    for width, height in [(390, 844), (320, 568), (1696, 1469),
                                          (1280, 720), (768, 1024), (844, 390)]:
                        check(browser, f"http://127.0.0.1:{server.server_port}/#games", width, height)
                finally:
                    browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
