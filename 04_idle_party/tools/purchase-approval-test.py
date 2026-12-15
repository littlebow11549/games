"""Player and GM purchase flow against the real loopback service and a fresh SQLite database.

Only the hosted GM shell, its already-authenticated session status and the unrelated
public device/mailbox lookup are fixtures. All purchase requests, authentication,
approvals, approved pages and legacy credits go through grant_service HTTP.
"""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

GAME = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(GAME / "server"))
import grant_service
import ledger

SAVE = "idle_party.save.season-r3.v1"
GM_PATH = "/v1/gm/"
PACKS = json.loads((GAME / "assets/records/idle_party_stone-packs.json").read_text())["packs"]
GM_HTML = """<header class="mast-inner"><div class="env-tools"></div></header>
<main><section class="banner"></section><form id="grants"><input id="batch"><button id="lookup"></button></form></main>"""


def state(page):
    return page.evaluate("key => JSON.parse(localStorage.getItem(key))", SAVE)


def assert_wallet(page, amount, cursor):
    page.wait_for_function("""([key,amount,cursor]) => {
        const save = JSON.parse(localStorage.getItem(key));
        return save?.stones === amount && (save.purchaseLedger?.after ?? 0) === cursor;
    }""", arg=[SAVE, amount, cursor])


def isolate(context, base, token=None):
    def route_external(route):
        req = route.request
        url = urlsplit(req.url)
        if req.url.startswith(base + "/"):
            return route.continue_()
        cors = {"Access-Control-Allow-Origin": base, "Access-Control-Allow-Headers": "Authorization,Content-Type",
                "Access-Control-Allow-Methods": "GET,POST,OPTIONS"}
        if url.hostname == "raw.githubusercontent.com" and url.path.endswith("/ops/grants-v1.json"):
            return route.fulfill(json={"schema": 1, "season": "r3", "recipients": {}}, headers=cors)
        if url.hostname != "star-journey-device-registry.inwarddrive32.chatgpt.site":
            return route.abort()
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=cors)
        if url.path == "/v1/devices" and req.method == "POST":
            return route.fulfill(status=201, json={"registered": True, "uid": req.post_data_json["uid"]}, headers=cors)
        if not token or req.headers.get("authorization") != "Bearer " + token:
            return route.fulfill(status=401, json={"error": "test_session_required"}, headers=cors)
        if url.path == GM_PATH + "panel":
            return route.fulfill(content_type="text/html", body=GM_HTML, headers=cors)
        if url.path == GM_PATH + "status":
            return route.fulfill(json={"active": True}, headers=cors)
        if url.path in (GM_PATH + "purchases", GM_PATH + "purchases/approve"):
            response = route.fetch(url=base + url.path + ("?" + url.query if url.query else ""))
            return route.fulfill(status=response.status, body=response.body(),
                                 headers={**cors, "Content-Type": "application/json"})
        return route.abort()
    context.route("**/*", route_external)


def shop(page):
    page.locator("#game-dock [data-destination=shop]").click()
    expect(page.locator("[data-pack=chest]")).to_be_visible()


def request_pack(page, pack):
    page.locator(f"[data-pack={pack}]").click()
    page.locator(f"[data-confirm-pack={pack}]").click()


def wait_submission(page, count):
    page.wait_for_function("""([key,count]) => {
        const q = JSON.parse(localStorage.getItem(key))?.purchaseLedger;
        return q && !q.outbox && q.submitted.length === count;
    }""", arg=[SAVE, count])
    return state(page)["purchaseLedger"]["submitted"][-1]["id"]


def snap(page, directory, name):
    if directory:
        page.screenshot(path=str(directory / (name + ".png")))


def run(base, db_path, browser, directory):
    player_ctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True,
                                     is_mobile=True, locale="zh-TW", reduced_motion="reduce")
    isolate(player_ctx, base)
    player = player_ctx.new_page()
    player.goto(base + "/04_idle_party/")
    player.locator("#device-register").click()
    player.locator(".entry-dismiss").click()
    # Existing R3 players may have a real identity and a save predating purchaseLedger.
    player.goto(base + "/player/v1/status")
    player.evaluate("""key=>{const s=JSON.parse(localStorage.getItem(key));
        delete s.purchaseLedger;localStorage.setItem(key,JSON.stringify(s));}""", SAVE)
    player.goto(base + "/04_idle_party/")
    player.locator("#entry-go").click()
    shop(player)
    original = state(player)
    uid, starting = original["deviceUid"], original["stones"]

    # Drop only the first response after SQLite has accepted the order. Reopening
    # the player must retry the same request_id rather than create a second order.
    requests = []
    def lose_first_receipt(route):
        requests.append(route.request.post_data_json["request_id"])
        response = route.fetch()
        assert response.ok, response.status
        if len(requests) == 1:
            return route.abort()
        return route.fulfill(response=response)
    player_ctx.route(base + "/player/v1/me/purchases", lose_first_receipt)
    with player.expect_request(base + "/player/v1/me/purchases"):
        request_pack(player, "chest")
    player.wait_for_function("k=>!!JSON.parse(localStorage.getItem(k)).purchaseLedger?.outbox", arg=SAVE)
    assert_wallet(player, starting, 0)
    player.reload()
    order = wait_submission(player, 1)
    assert len(requests) >= 2 and len(set(requests)) == 1
    with ledger.connect(db_path) as db:
        assert db.execute("SELECT COUNT(*) FROM purchases WHERE public_uid=?", (uid,)).fetchone()[0] == 1
        token, _ = ledger.issue(db, "issuer", "purchase-ui-qa")
    # Close the player so its next login is the first opportunity to receive the approval.
    player.close()

    gm_ctx = browser.new_context(viewport={"width": 1100, "height": 800}, locale="zh-TW")
    isolate(gm_ctx, base, token)
    gm = gm_ctx.new_page()
    gm.goto(base + "/player/v1/status")
    gm.evaluate("t=>sessionStorage.setItem('star-journey.gm.session.v1',t)", token)
    gm.goto(base + "/04_idle_party/admin/github.html")
    gm.locator("[data-gm-purchases]").click()
    row = gm.locator(f'[data-purchase-id="{order}"]')
    expect(row).to_contain_text(uid)
    expect(row).to_contain_text("待核准")
    expect(row).to_contain_text("1,600")
    snap(gm, directory, "gm-pending")
    row.locator("[data-purchase-approve]").click()
    receipt = gm.locator("[data-purchase-receipt]")
    expect(receipt).to_contain_text(order)
    expect(receipt).to_contain_text("已核准")
    expect(row.locator("[data-purchase-approve]")).to_have_count(0)
    snap(gm, directory, "gm-approved")

    # Repeating the approval HTTP command must leave its delivery sequence unchanged.
    repeated = gm.request.post(base + GM_PATH + "purchases/approve", data={"id": order},
                               headers={"Authorization": "Bearer " + token})
    assert repeated.ok and repeated.json()["purchase"]["sequence"] == 1
    price, stones = 300, PACKS["chest"]["stones"]
    player = player_ctx.new_page()
    player.goto(base + "/04_idle_party/")
    notice = player.locator("#purchase-success")
    expect(notice).to_be_visible()
    expect(notice).to_contain_text("購買成功")
    expect(notice).to_contain_text(f"NT${price:,}")
    expect(notice).to_contain_text(f"{stones:,} 星石")
    assert_wallet(player, starting + stones, 1)
    snap(player, directory, "player-approved")
    # Reload before acknowledgment: the unread message survives, the money is already settled.
    player.reload()
    expect(notice).to_be_visible()
    assert_wallet(player, starting + stones, 1)
    player.locator("#purchase-ack").click()
    player.reload()
    expect(player.locator("#entry-go")).to_be_enabled()
    assert_wallet(player, starting + stones, 1)
    expect(notice).not_to_be_visible()
    assert state(player)["purchaseLedger"]["notices"] == []
    with ledger.connect(db_path) as db:
        credits = ledger.credits(db, uid, 0)
        assert not credits["credits"], "Purchase also entered the legacy credit stream"
        assert db.execute("SELECT COUNT(*) FROM purchases WHERE public_uid=?", (uid,)).fetchone()[0] == 1
    print(f"PASS NT${price:,} / {stones:,} stars: receipt loss, old save, repeat approval and 3 logins")
    # Two pending orders are approved while the player is in the background.
    # A visibility event models returning to the tab without a second login.
    player.locator("#entry-go").click()
    shop(player)
    waiting = []
    for count, pack in enumerate(["cart", "chest"], start=1):
        request_pack(player, pack)
        waiting.append(wait_submission(player, count))
    player.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
        document.dispatchEvent(new Event('visibilitychange'));}""")
    gm.locator("[data-purchase-refresh]").click()
    for purchase_id in reversed(waiting):
        item = gm.locator(f'[data-purchase-id="{purchase_id}"]')
        item.locator("[data-purchase-approve]").click()
        expect(receipt).to_contain_text(purchase_id)
        expect(receipt).to_contain_text("已核准")
        expect(item.locator("[data-purchase-approve]")).to_have_count(0)
    assert_wallet(player, starting + stones, 1)
    expect(notice).not_to_be_visible()
    player.evaluate("()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}")
    total = starting + 2 * stones + PACKS["cart"]["stones"]
    assert_wallet(player, total, 3)
    first, second = reversed(waiting)
    assert [i["id"] for i in state(player)["purchaseLedger"]["notices"]] == [first, second]
    expect(notice).to_contain_text("NT$300")
    player.locator("#purchase-ack").click()
    expect(notice).to_contain_text("NT$1,500")
    expect(notice).to_contain_text("8,000")
    player.reload()
    expect(notice).to_contain_text("NT$1,500")
    assert_wallet(player, total, 3)
    player.locator("#purchase-ack").click()
    assert state(player)["purchaseLedger"]["notices"] == []
    with ledger.connect(db_path) as db:
        assert not ledger.credits(db, uid, 0)["credits"]
    print("PASS background/foreground, reverse approval order, interrupted acknowledgment, separate credit streams")

    for mode, query in [("preview", "?preview=1&screen=shop"), ("dev", "?dev=all&screen=shop")]:
        preview = player_ctx.new_page()
        purchase_calls = []
        preview.on("request", lambda req: purchase_calls.append(req.method) if "/me/purchases" in req.url else None)
        preview.goto(base + "/04_idle_party/" + query)
        preview.locator("#device-register").click()
        expect(preview.locator("[data-pack=chest]")).to_be_visible()
        key = f"idle_party.save.{mode}.season-r3.v1"
        previous = preview.evaluate("k=>JSON.parse(localStorage.getItem(k)).stones", key)
        request_pack(preview, "chest")
        preview.wait_for_function("([k,n])=>JSON.parse(localStorage.getItem(k)).stones===n", arg=[key,previous+stones])
        assert purchase_calls == []
        preview.close()
    assert_wallet(player, total, 3)
    print("PASS preview and dev purchases stay simulated and leave the formal wallet unchanged")
    gm_ctx.close()
    player_ctx.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as tmp, ExitStack() as stack:
        db_path = Path(tmp) / "purchases.sqlite"
        server = stack.enter_context(grant_service.server(db_path, 0, []))
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        stack.callback(thread.join)
        stack.callback(server.shutdown)
        pw = stack.enter_context(sync_playwright())
        browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
        stack.callback(browser.close)
        run(f"http://127.0.0.1:{server.server_port}", db_path, browser, args.screenshots)


if __name__ == "__main__":
    main()
