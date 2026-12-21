"""Exercise the public hub's Star Journey entry on a local copy of the site."""
import functools
import os
import subprocess
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit

from registration_fixture import isolate_device_endpoints, register_for_test
from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def sparse_hub_files(root):
    # The game-only sparse checkout omits the hub scripts that populate the game cards and carousel.
    paths = ["assets/js/hub.js", "assets/js/carousel.js"]
    missing = [path for path in paths if not (root / path).is_file()]
    if not missing:
        return {}
    env = {**os.environ, "GIT_NO_LAZY_FETCH": "1", "GIT_ALLOW_PROTOCOL": "file"}
    entries = subprocess.check_output(["git", "ls-files", "-t", "--", *missing],
                                      cwd=root, env=env, text=True).splitlines()
    return {path: subprocess.check_output(["git", "show", f"HEAD:{path}"], cwd=root, env=env)
            for path in missing if f"S {path}" in entries}


def prepare_party(game):
    # Use known members for the drag and recommendation checks, while exercising
    # normal R6 registration, admission, cloud cache, and the public launch URL.
    url = game.url
    uid = game.locator("#account-result-uid").text_content()
    key = "idle_party.save.season-r6.v1." + uid
    game.wait_for_function("k => JSON.parse(localStorage.getItem(k))?.version > 0", arg=key)
    game.goto(url + "js/model.js")
    game.evaluate("""async key => {
        const {createState} = await import('./model.js');
        const cache = JSON.parse(localStorage.getItem(key));
        const {season, deviceUid} = cache.snapshot;
        cache.snapshot = {...createState(false), season, deviceUid, savedAt: Date.now()};
        cache.serial++;
        cache.dirty = true;
        localStorage.setItem(key, JSON.stringify(cache));
    }""", key)
    game.goto(url)


def check(browser, base, width, height, hub_files):
    context = browser.new_context(viewport={"width": width, "height": height},
                                  locale="zh-TW", reduced_motion="reduce", service_workers="block")
    try:
        page = context.new_page()
        origin = urlsplit(base).netloc
        context.route("**/*", lambda route: route.continue_()
                      if urlsplit(route.request.url).netloc == origin else route.abort())
        for path, content in hub_files.items():
            context.route(f"**/{path}*", lambda route, _request, content=content:
                          route.fulfill(body=content, content_type="text/javascript"))
        isolate_device_endpoints(page)
        page.goto(base)
        card = page.locator('[data-game-id="star-journey"] h3 a')
        expect(card).to_have_attribute("href", "04_idle_party/")
        expect(page.locator(".star-feature .brave-banner-play")).to_have_attribute("href", "04_idle_party/")
        with page.expect_popup() as popup:
            card.click()
        game = popup.value
        register_for_test(game)
        prepare_party(game)
        start = game.locator("#entry-go")
        expect(start).to_be_enabled(timeout=20000)
        title = game.locator("#entry-screen").bounding_box()
        scale = min(1, height / 640) if width > height else 1
        assert title["width"] < title["height"] <= height + 1, title
        assert abs(2 * title["x"] + title["width"] - width) < 2
        assert abs(2 * title["y"] + title["height"] - height) < 2
        start.click()
        if game.locator("#entry-screen[data-mode=guide]").is_visible():
            game.get_by_role("button", name="帶隊出發").click()
        expect(game.locator("#entry-screen")).not_to_be_visible()
        assert game.url.split("#")[0].endswith("/04_idle_party/")
        game.locator("#pause").click()
        game.get_by_role("button", name="驛站", exact=True).click()
        game.locator("#station-menu [data-codex-open]").click()
        codex = game.locator("#gate-codex")
        expect(codex).to_be_visible()
        box = codex.bounding_box()
        assert title["x"] <= box["x"] and box["x"] + box["width"] <= title["x"] + title["width"] + 1
        codex.locator("[data-codex-close]").click()
        game.locator(".panel-dock [data-destination=march]").click()
        dock = game.locator("#game-dock")
        expect(dock).to_be_visible()
        field = game.locator("body").bounding_box()
        short_landscape = width > height and height < 640
        assert all(abs(field[key] - title[key]) <= 1 for key in field), (field, title)
        arena = game.locator(".battlefield").bounding_box()
        party = game.locator(".party").bounding_box()
        assert arena["height"] > 0 and arena["y"] + arena["height"] <= party["y"] + 1
        assert dock.bounding_box()["y"] + dock.bounding_box()["height"] <= height + 1
        assert game.evaluate("document.documentElement.scrollHeight <= innerHeight + 1")
        assert game.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        skills = game.locator("#squad .skill")
        expect(skills).to_have_count(4)
        for skill in skills.all():
            if short_landscape:
                skill.scroll_into_view_if_needed()
            rect = skill.bounding_box()
            assert rect["height"] >= 44 * scale - 0.1 and rect["width"] >= 44 * scale - 0.1
            assert rect["y"] + rect["height"] <= dock.bounding_box()["y"] + 1
            if short_landscape:
                assert rect["y"] >= party["y"] - 1
                skill.click()
                expect(game.locator("#battle-skills")).to_be_visible()
                game.locator("#battle-skills .back-to-squad").click()
        expect(dock.get_by_role("button")).to_have_count(5)
        for item in dock.get_by_role("button").all():
            box = item.bounding_box()
            assert box["width"] >= 44 * scale - 0.1 and box["height"] >= 44 * scale - 0.1
            assert item.evaluate("""e => {const r = e.getBoundingClientRect();
                return e.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));}""")
        dock.locator("[data-destination=roster]").click()
        panel = game.locator("#panel").bounding_box()
        assert all(abs(panel[key] - title[key]) <= 1 for key in panel), (panel, title)
        front = game.locator("[data-slot-select='0']")
        expect(front).to_have_attribute("data-member", "pot")
        # The seats move into a sticky drop zone when the card is picked up.
        source = game.locator("[data-inspect=runner]")
        source.hover()
        bounds = source.bounding_box()
        game.mouse.down()
        try:
            game.mouse.move(bounds["x"] + bounds["width"] / 2 + 10, bounds["y"] + bounds["height"] / 2)
            expect(front).to_have_attribute("data-drop-ready", "")
            front.hover()
        finally:
            game.mouse.up()
        expect(front).to_have_attribute("data-member", "runner")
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
    hub_files = sparse_hub_files(root)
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
                        check(browser, f"http://127.0.0.1:{server.server_port}/#games", width, height, hub_files)
                finally:
                    browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
