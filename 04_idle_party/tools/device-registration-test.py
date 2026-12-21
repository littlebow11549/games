"""R6 admission screen tests. All requests stay on a private loopback fixture."""
import argparse
import os
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
UID = "SJ-AABBCCDDEEFF0001"
CODE = "AABBCCDDEE01"
R3 = "idle_party.save.season-r3.v1"
R5 = "idle_party.save.season-r5.v1.SJ-FFFFFFFFFFFFFFFF"
OLD_CREDENTIAL = "K" * 43


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def copyfile(self, source, output):
        try:
            super().copyfile(source, output)
        except (BrokenPipeError, ConnectionResetError):
            # Navigating away cancels still-loading scene artwork.
            pass


class FakeAccount:
    def __init__(self, context):
        self.active = True
        self.season = "r6"
        self.rank = 1
        self.accounts = {}
        self.calls = []
        self.fail_season = False
        self.lost_response = False
        self.bad_receipt = False
        self.code = CODE
        context.route("**/*", self.route)

    def route(self, route):
        req = route.request
        url = urlsplit(req.url)
        if url.hostname != "127.0.0.1":
            return route.abort()
        if not url.path.startswith("/player/v1/"):
            return route.continue_()
        path = url.path.removeprefix("/player/v1/")
        key = req.headers.get("authorization", "")
        self.calls.append((req.method, path, key))
        if path == "season":
            assert not key
            if self.fail_season:
                return route.abort()
            return route.fulfill(json={"active": self.active, "season": self.season})
        if path != "status" and req.headers.get("x-journey-season") != "r6":
            return route.fulfill(status=409, json={"error_code":"season_mismatch"})
        if path in ("status", "me/credits"):
            return route.fulfill(status=404, json={})
        assert re.fullmatch(r"Bearer [A-Za-z0-9_-]{43}", key)
        if path in ("accounts/register", "accounts/pair"):
            assert req.method == "POST"
            if path == "accounts/pair" and req.post_data_json != {"public_uid": UID, "code": self.code}:
                return route.fulfill(status=403, json={"error_code": "invalid_pair_code"})
            if path == "accounts/register":
                assert req.post_data_json == {"season": "r6"}
            if key not in self.accounts:
                self.accounts[key] = dict(public_uid=UID, season="r6", version=0, writer_epoch=1, is_writer=True,
                                          snapshot=None, reward={"rank": self.rank, "stones": 5_000_000 if self.rank else 0})
            if self.lost_response:
                self.lost_response = False
                return route.abort()
            if self.bad_receipt:
                return route.fulfill(json={**self.accounts[key], "reward": {"rank": 11, "stones": 5_000_000}})
        if key not in self.accounts:
            return route.fulfill(status=401, json={"error_code": "registered_device_required"})
        data = self.accounts[key]
        if path == "me/save" and req.method == "PUT":
            data["version"] += 1
            data["snapshot"] = req.post_data_json["snapshot"]
        if path == "me/visits":
            return route.fulfill(json={"recorded": True})
        if path == "me/pair-code":
            from datetime import datetime, timedelta, timezone
            expires = (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()
            return route.fulfill(json={"public_uid": UID, "expires_at": expires, "code": CODE})
        return route.fulfill(json=data)


def capture(page, folder, name):
    if folder:
        folder.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(folder / (name + ".png")), animations="disabled")


def inside(page, selector):
    rect = page.locator(selector).bounding_box()
    assert rect is not None and rect["width"] > 0 and rect["height"] > 0
    viewport = page.viewport_size
    assert rect["x"] >= -1 and rect["y"] >= -1 and rect["x"] + rect["width"] <= viewport["width"] + 1
    assert rect["y"] + rect["height"] <= viewport["height"] + 1, (selector, rect, viewport)


def check_registration_layout(page):
    expect(page.locator("#account-create-pane")).not_to_contain_text("5,000,000")
    assert page.locator("html").get_attribute("data-review-hero") is None
    stage = page.locator("#entry-screen .entry-stage")
    art = stage.evaluate("""e => {
      const poster = getComputedStyle(e, '::before');
      return [poster.backgroundImage, parseFloat(poster.height)];
    }""")
    assert "kuroha-key.webp" in art[0] and "throne.webp" not in art[0]
    assert art[1] >= page.viewport_size["height"] * .4, art
    actions = ["#device-register", "#account-use-existing"]
    for action in actions:
        inside(page, action)
    create, login = [page.locator(a).bounding_box() for a in actions]
    assert min(create["height"], login["height"]) >= 44
    assert abs(create["width"] - login["width"]) <= 1
    assert create["y"] + create["height"] <= login["y"]


def test_gate(browser, base, folder):
    context = browser.new_context(viewport={"width": 390, "height": 844})
    api = FakeAccount(context)
    page = context.new_page()
    page.goto(base + "js/model.js")
    page.evaluate("""async ([key,retired,oldKey]) => {
        localStorage.setItem(retired, JSON.stringify({version:12,snapshot:{stones:9999}}));
        localStorage.setItem(key, '{"stones":576}');
        await new Promise((resolve,reject) => {
          const req=indexedDB.open('idle_party.device-identities',1);
          req.onupgradeneeded=()=>req.result.createObjectStore('devices');
          req.onerror=()=>reject(req.error);
          req.onsuccess=()=>{const db=req.result, tx=db.transaction('devices','readwrite');
            const store = tx.objectStore('devices');
            store.put({registered:true,season:'r3',publicUid:'SJ-0000000000000011'},'normal');
            store.put({registered:true,admitted:true,season:'r5',deviceKey:oldKey,publicUid:'SJ-FFFFFFFFFFFFFFFF'},'normal.r5');
            tx.oncomplete=()=>{db.close();resolve()};};
        });
    }""", [R3,R5,OLD_CREDENTIAL])
    api.active = False
    page.goto(base + "?screen=daily")
    expect(page.locator("#account-retry")).to_be_visible()
    expect(page.locator("#device-register")).to_be_hidden()
    expect(page.locator("#entry-content")).to_be_hidden()
    assert [path for _, path, _ in api.calls] == ["season"]
    capture(page, folder, "390-before-season")
    api.active = True
    api.season = "r5"
    page.locator("#account-retry").click()
    expect(page.locator("#account-status")).to_contain_text("R6 更新中")
    assert all(path == "season" for _,path,_ in api.calls)
    api.season = "r6"
    api.fail_season = True
    page.locator("#account-retry").click()
    expect(page.locator("#account-status")).to_contain_text("暫時無法讀取")
    api.fail_season = False
    page.locator("#account-retry").click()
    expect(page.locator("#device-register")).to_be_visible()
    expect(page.locator("#panel")).to_be_hidden()
    assert all(method == "GET" for method, _, _ in api.calls)
    assert page.evaluate("key=>localStorage.getItem(key)", R3) == '{"stones":576}'
    capture(page, folder, "390-registration")
    check_registration_layout(page)
    api.lost_response = True
    page.locator("#device-register").click()
    expect(page.locator("#account-retry")).to_be_visible()
    expect(page.locator("#entry-content")).to_be_hidden()
    page.locator("#account-retry").click()
    expect(page.locator("#account-reward")).to_contain_text("5,000,000")
    assert len([p for _, p, _ in api.calls if p == "accounts/register"]) == 1
    capture(page, folder, "390-registration-receipt")
    page.reload()
    expect(page.locator("#account-reward")).to_contain_text("5,000,000")
    page.locator("#account-continue").click()
    expect(page.locator("#station-public-uid")).to_have_value(UID)
    page.goto(base)
    expect(page.locator("#station-public-uid")).to_have_value(UID)
    assert len([p for _, p, _ in api.calls if p == "accounts/register"]) == 1
    page.goto(base + "?screen=roster")
    expect(page.locator("#panel")).to_be_visible()
    page.locator('.panel-dock [data-destination="march"]').click()
    page.locator('[data-open="station"]').first.click()
    page.locator("#issue-pair-code").click()
    expect(page.locator("#pair-code-value")).to_have_value(CODE)
    expect(page.locator("#pair-code-status")).to_contain_text("有效至本機時間")
    capture(page, folder, "390-station-pair-code")
    assert page.evaluate("code => !JSON.stringify(localStorage).includes(code)", CODE)
    page.locator('.panel-dock [data-destination="march"]').click()
    expect(page.locator("#pair-code-value")).to_have_value("")
    api.fail_season = True
    page.goto(base)
    expect(page.locator("#account-retry")).to_be_visible()
    expect(page.locator("#entry-content")).to_be_hidden()
    assert page.evaluate("key=>localStorage.getItem(key)", R3) == '{"stones":576}'
    assert all(key != 'Bearer ' + OLD_CREDENTIAL for _, _, key in api.calls)
    assert page.evaluate("key=>JSON.parse(localStorage.getItem(key)).snapshot.stones", R5) == 9999
    context.close()


def test_modes(browser, base, folder):
    for dimensions in ((320, 568), (667, 375)):
        width, height = dimensions
        context = browser.new_context(viewport={"width": width, "height": height})
        api = FakeAccount(context)
        api.rank = None
        page = context.new_page()
        page.goto(base)
        expect(page.locator("#account-use-existing")).to_be_visible()
        if height > width:
            check_registration_layout(page)
            capture(page, folder, f"{width}-registration")
        page.locator("#account-use-existing").click()
        inside(page, "#account-pair")
        capture(page, folder, f"{width}-pairing")
        page.locator("#account-uid").fill(UID.lower())
        page.locator("#account-code").fill("xyz")
        page.locator("#account-pair").click()
        expect(page.locator("#account-status")).to_contain_text("12 位")
        assert not any(p == "accounts/pair" for _, p, _ in api.calls)
        page.locator("#account-code").fill("000000000000")
        page.locator("#account-pair").click()
        expect(page.locator("#account-status")).to_contain_text("過期")
        expect(page.locator("#entry-content")).to_be_hidden()
        page.locator("#account-code").fill("aabb ccdd-ee01")
        page.locator("#account-code").press("Enter")
        expect(page.locator("#account-reward")).to_contain_text("一般開局")
        expect(page.locator("#account-result-uid")).to_have_text(UID)
        page.locator("#account-continue").click()
        expect(page.locator("#station-public-uid")).to_have_value(UID)
        assert not any(p == "accounts/register" for _, p, _ in api.calls)
        page.goto(base + "?screen=roster")
        page.locator('.panel-dock [data-destination="march"]').click()
        page.locator('[data-open="station"]').first.click()
        page.locator("#issue-pair-code").click()
        expect(page.locator("#pair-code-value")).to_have_value(CODE)
        page.locator("#copy-pair-code").scroll_into_view_if_needed()
        inside(page, "#copy-pair-code")
        inside(page, "#pair-code-value")
        capture(page, folder, f"{width}-station")
        for query in ("?dev=all", "?preview=1"):
            before = len([1 for _, p, _ in api.calls if p in ("accounts/register", "accounts/pair", "season", "me/account")])
            page.goto(base + query)
            page.locator("#device-register").click()
            expect(page.locator("#entry-content")).to_be_visible()
            expect(page.locator("#account-station")).to_be_hidden()
            after = len([1 for _, p, _ in api.calls if p in ("accounts/register", "accounts/pair", "season", "me/account")])
            assert after == before
        context.close()

    context = browser.new_context()
    api = FakeAccount(context)
    api.bad_receipt = True
    page = context.new_page()
    page.add_init_script("""const open=indexedDB.open.bind(indexedDB);
      indexedDB.open=(...args)=>{if(!sessionStorage.getItem('allow'))throw Error('quota');return open(...args)}""")
    page.goto(base)
    expect(page.locator("#account-retry")).to_be_visible()
    assert not api.accounts
    page.evaluate("sessionStorage.setItem('allow','yes')")
    page.locator("#account-retry").click()
    page.locator("#device-register").click()
    expect(page.locator("#account-retry")).to_be_visible()
    expect(page.locator("#entry-content")).to_be_hidden()
    context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or which("chromium"))
                base = f"http://127.0.0.1:{server.server_port}/04_idle_party/"
                test_gate(browser, base, args.screenshots)
                test_modes(browser, base, args.screenshots)
                browser.close()
        finally:
            server.shutdown()
    print("PASS explicit R6 registration, no R3 or R5 migration, outage/inactive retry, lost reply recovery, both reward tiers, pairing checks, confirmed-device reconnect, preview/dev isolation and portrait fit")
