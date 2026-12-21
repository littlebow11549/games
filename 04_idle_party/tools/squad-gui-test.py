"""Exercise the roster, sandbox shop and summon flows at two mobile sizes."""
import argparse
import functools
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlparse

from registration_fixture import register_for_test
from roster_art_fixture import roster_art
from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def saved(page):
    return page.evaluate("""() => {
        const uid = document.getElementById('station-public-uid').value.match(/SJ-[0-9A-F]{16}/)?.[0];
        const key = new URLSearchParams(location.search).get('preview') === '1'
            ? 'idle_party.save.preview.season-r3.v1' : 'idle_party.save.season-r6.v1.' + uid;
        const saved = JSON.parse(localStorage.getItem(key));
        return saved?.snapshot ?? saved;
    }""")


def check_layout(page):
    assert page.evaluate("""() => {
        const root = document.documentElement;
        const panel = document.querySelector('#panel-body');
        return root.scrollWidth <= innerWidth + 1 && panel.scrollWidth <= panel.clientWidth + 1;
    }"""), "Horizontal overflow in the page or open panel"


def check_current(page, destination):
    dock = page.locator(".panel-dock") if page.locator("#panel:modal").count() else page.locator("#game-dock")
    current = page.locator("#game-dock button[aria-current], .panel-dock button[aria-current]")
    expect(current).to_have_count(1)
    expect(current).to_have_attribute("aria-current", "page")
    expect(current).to_have_attribute("data-destination", destination)
    return dock


def check_dock(page):
    dock = check_current(page, "march")
    for destination in ["expeditions", "shop", "draw", "march", "roster"]:
        dock.locator(f'[data-destination="{destination}"]').tap()
        dock = check_current(page, destination)
        buttons = dock.get_by_role("button")
        expect(buttons).to_have_count(5)
        assert buttons.evaluate_all("""async buttons => {
            for (const button of buttons) {
                const image = button.querySelector('img.dock-emblem');
                if (!image) return false;
                await image.decode();
                const rect = button.getBoundingClientRect();
                const center = document.elementFromPoint(rect.x + rect.width/2, rect.y + rect.height/2);
                if (!image.naturalWidth || !image.src.endsWith('/nav-' + (button.dataset.destination==='expeditions'?'story':button.dataset.destination) + '.webp')
                    || rect.width < 44 || rect.height < 44 || rect.left < 0 || rect.right > innerWidth + 1
                    || rect.top < 0 || rect.bottom > innerHeight + 1 || !button.contains(center)) return false;
            }
            return true;
        }"""), f"Unusable dock icon or tap target in {destination}"


def check_card_viewer(page, trigger, hero_id, use_escape=False):
    if use_escape:
        trigger.evaluate('b=>b.click()')
    else:
        trigger.click()
    dialog = page.locator("#card-viewer:modal")
    expect(dialog).to_be_visible()
    image = dialog.locator("[data-art-image]")
    expect(image).to_have_attribute("src", roster_art(page)[hero_id]["card"])
    expect(image).to_be_visible()
    expect(image).to_have_css("object-fit", "cover")
    expect(dialog.locator("[data-art-close]")).to_be_focused()
    assert image.evaluate("i => i.clientWidth === i.parentElement.clientWidth && i.clientHeight === i.parentElement.clientHeight")
    if use_escape:
        page.keyboard.press("Escape")
    else:
        dialog.locator("[data-art-close]").click()
    expect(dialog).to_have_count(0)
    expect(trigger).to_be_focused()


def check_roster(page):
    artworks = roster_art(page)
    cards = page.locator(".atlas-card")
    expect(cards).to_have_count(5)
    expect(page.locator(".atlas-lead .atlas-hero-art img")).to_have_attribute(
        "src", artworks["pot"]["card"])
    page.get_by_role("checkbox", name="顯示未招募隊員").check()
    expect(cards).to_have_count(36)
    seats = page.locator(".atlas-seats button")
    expect(seats).to_have_count(4)
    top = page.locator(".atlas-lead").bounding_box()
    upper_edge = top["y"] + top["height"]
    for index, member in enumerate(saved(page)["party"]):
        seat = seats.nth(index)
        rect = seat.bounding_box()
        assert rect["y"] < upper_edge < rect["y"] + rect["height"]
        assert min(rect["width"], rect["height"]) >= 44
        seat.tap()
        expect(seat).to_have_attribute("aria-pressed", "true")
        expect(page.locator(".atlas-lead")).to_have_attribute("data-hero", member["id"])
    images = cards.locator("img").evaluate_all("""async images => {
        await Promise.all(images.map(image => image.decode()));
        return images.map(image => [image.closest('[data-inspect]').dataset.inspect, image.getAttribute('src'), image.naturalWidth]);
    }""")
    assert cards.locator("strong").evaluate_all("""names => names.every(name => {
        const text = document.createRange();
        text.selectNodeContents(name);
        const content = text.getBoundingClientRect();
        const bounds = name.getBoundingClientRect();
        return content.left >= bounds.left - 1 && content.right <= bounds.right + 1
            && content.bottom <= name.nextElementSibling.getBoundingClientRect().top + 1;
    })"""), "Card name is truncated"
    assert {id:src for id,src,width in images if width>0} == {id:art["face"] for id,art in artworks.items()}
    before = cards.evaluate_all("cards => cards.map(card => card.dataset.inspect)")
    for hero_id in before:
        card = page.locator(f'[data-inspect="{hero_id}"]')
        full_name = card.locator("strong").inner_text()
        if hero_id in (before[0],before[-1]):
            card.tap()
        else:
            card.evaluate("card=>card.click()")
        expect(page.locator("#hero-detail-title")).to_have_text(full_name)
        expect(page.locator(".role07")).to_have_attribute("data-inspected", hero_id)
        art = page.locator(".role07-art img")
        expect(art).to_have_attribute("src", artworks[hero_id]["card"])
        assert art.evaluate("async image => { await image.decode(); return image.naturalHeight > image.naturalWidth; }")
        if hero_id==before[-1]:
            check_card_viewer(page, page.locator(".role07-art"),hero_id)
        page.locator("[data-close-hero-detail]").evaluate("button=>button.click()")
    page.locator('.panel-dock [data-destination="march"]').click()
    page.locator('.station-trigger').click()
    page.locator('nav.station [data-open="archive"]').click()
    guide = page.locator(".archive-grid")
    expect(guide.locator("button")).to_have_count(36)
    for hero_id in before:
        guide.locator(f'[data-guide-id="{hero_id}"]').evaluate('b=>b.click()')
        art = page.locator(".archive-details .archive-detail-image")
        expect(art).to_have_attribute("src", artworks[hero_id]["card"])
        expect(page.locator(".archive-details .hero-skill-book dt")).to_have_count(4)
        check_card_viewer(page, page.locator(".archive-details [data-view-art]"), hero_id, use_escape=True)
        page.get_by_role("button", name="返回角色列表").evaluate('b=>b.click()')
    assert page.evaluate("""() => performance.getEntriesByType('resource').every(item =>
        !item.name.includes('/pic/archive/') && !item.name.includes('/archive-data.js') && !item.name.includes('/js/archive.js'))""")
    check_layout(page)
    page.locator('.panel-dock [data-destination="roster"]').click()
    page.get_by_role("combobox", name="隊員排序").select_option("level")
    expect(page.locator(".atlas-card").first).to_have_attribute("data-inspect", "pot")
    after = cards.evaluate_all("cards => cards.map(card => card.dataset.inspect)")
    assert before != after and set(before) == set(after)
    page.locator('[data-inspect="runner-sr"]').click()
    expect(page.locator(".role07-level")).to_contain_text("尚未招募")
    page.locator("[data-close-hero-detail]").click()
    page.locator('[data-slot-select="0"]').click()
    page.locator('[data-inspect=runner]').click()
    page.locator('[data-swap="runner"]').click()
    assert saved(page)["party"][0]["id"] == "runner"
    page.locator('.panel-dock [data-destination=expeditions]').click()
    page.locator('#panel-body [data-open=material]').click()
    page.locator('#panel-body [data-open=training]').click()
    page.locator('.train-select select').select_option('pot')
    check_current(page, "roster")
    expect(page.get_by_role("combobox", name="選擇培養隊員")).to_have_value("pot")
    expect(page.locator(".train-hero img")).to_have_attribute("src", artworks["pot"]["card"])
    check_card_viewer(page, page.locator(".train-hero [data-view-art]"), "pot")
    expect(page.locator("[data-train-request]")).to_be_enabled()
    check_layout(page)


def shop_and_summon(page):
    dock = page.locator(".panel-dock")
    dock.locator('[data-destination="shop"]').click()
    check_current(page, "shop")
    rows = page.locator(".shop-packs [data-pack]")
    expect(rows).to_have_count(8)
    boxes = [row.bounding_box() for row in rows.all()]
    assert all(a["y"] + a["height"] <= b["y"] + 1 for a, b in zip(boxes, boxes[1:]))
    for row in rows.all():
        pack_art = row.locator(".pack-art")
        pack_art.evaluate("img => img.decode()")
        assert row.bounding_box()["height"] >= 44
        assert row.evaluate("""el => {
            const count = el.querySelector('.pack-contents strong').getBoundingClientRect();
            return count.right < el.querySelector('.pack-price').getBoundingClientRect().left;
        }""")
        source = pack_art.get_attribute("src")
        row.evaluate("b=>b.click()")
        expect(page.locator(".pack-confirm-art")).to_have_attribute("src", source)
        expect(page.locator(".pack-confirm h3")).to_be_focused()
        page.locator("[data-cancel-pack]").click()
        expect(row).to_be_focused()
    assert saved(page)["stones"] == 0
    page.locator('[data-pack="vault"]').click()
    expect(page.locator(".pack-confirm-totals")).to_contain_text("20,000 星石")
    check_layout(page)
    # A repeated event for this same confirmation cannot credit a second purchase.
    page.get_by_role("button", name="確認領取").evaluate("""button => {button.click(); button.click()}""")
    expect(page.locator(".shop-receipt")).to_be_focused()
    expect(page.locator(".stone-wallet")).to_contain_text("20,000")
    assert saved(page)["stones"] == 20000
    chest = page.locator('[data-pack="chest"]')
    for _ in range(2):
        chest.click()
        page.locator('[data-confirm-pack="chest"]').click()
    assert saved(page)["stones"] == 23200
    check_layout(page)
    dock.locator('[data-destination="draw"]').click()
    artworks = roster_art(page)
    spotlight=page.locator('[data-permanent-showcase]')
    expect(spotlight).to_have_count(2)
    for hero in spotlight.evaluate_all("bs=>bs.map(b=>b.dataset.permanentShowcase)"):
        page.locator(f'[data-permanent-showcase="{hero}"]').click()
        expect(page.locator('.summon-banner img')).to_have_attribute("src", artworks[hero]["card"])
    page.locator('.atlas-tabs [data-open="featured"]').click()
    check_current(page, "draw")
    page.evaluate('Math.random=()=>0.01')
    page.locator('[data-banner-kind="featured"][data-banner-count="10"]').click()
    reveal = page.get_by_role("dialog", name="星圖旅冊")
    expect(reveal).to_be_visible()
    expect(reveal.locator(".journal-tile")).to_have_count(10)
    reveal.get_by_role("button", name="完成").click()
    result_cards = page.locator("#panel .result-landing [data-journal-index]")
    expect(result_cards).to_have_count(10)
    draws = saved(page)
    history = draws["bannerHistory"]["featured"]
    assert draws["stones"] == 21600
    assert result_cards.locator(".journal-mini-name").all_text_contents() == [
        name.split("（")[0] for name in history["names"]
    ]
    art_ids = page.locator("#panel .result-landing [data-view-art]").evaluate_all(
        "buttons => buttons.map(button => button.dataset.viewArt)")
    assert art_ids == history["ids"]
    return equip_weapon_draws(page, draws["stones"])


def equip_weapon_draws(page, balance):
    panel = page.locator('#panel:modal')
    expect(panel.locator('.atlas-tabs [data-open="limited"]')).to_have_count(0)
    # A fixed roll gives the striker's sling, so its compatibility stays deterministic.
    page.evaluate('Math.random=()=>0.15')
    for number in (1, 2):
        panel.locator('.atlas-tabs [data-open="weapon"]').click()
        check_current(page, "draw")
        panel.locator('[data-banner-kind="weapon"][data-banner-count="1"]').click()
        reveal = page.locator('.summon-journal:modal')
        reveal.get_by_role("button", name="完成").click()
        results = panel.locator('.result-landing [data-journal-index]')
        expect(results).to_have_count(1)
        state = saved(page)
        history = state["bannerHistory"]["weapon"]
        assert history["ids"] == ["flint-sling"]
        expect(results.locator(".journal-mini-name")).to_have_text(history["names"][0])
        assert state["stones"] == balance - 160 * number
        check_layout(page)
    assert saved(page)["weaponCounts"]["flint-sling"] == 2
    panel.locator('.panel-dock [data-destination="march"]').click()
    page.locator('.station-trigger').click()
    page.locator('#station-menu [data-open="armory"]').click()
    check_current(page, "roster")
    page.locator("[data-armory-hero]").select_option("runner")
    row = page.locator('.kit-inventory [data-kit-item="flint-sling"]')
    expect(row).to_have_attribute("data-compatible", "true")
    button = row.locator("[data-equip-weapon]")
    copy = button.get_attribute("data-equip-weapon")
    button.click()
    assert saved(page)["equippedWeapons"]["runner"] == copy
    check_layout(page)
    return copy


def train_bench(page):
    page.locator('.panel-dock [data-destination="roster"]').click()
    page.locator('.panel-dock [data-destination=expeditions]').click()
    page.locator('#panel-body [data-open=material]').click()
    page.locator('#panel-body [data-open=training]').click()
    page.locator('.train-select select').select_option('pot')
    check_current(page, "roster")
    expect(page.get_by_role("combobox", name="選擇培養隊員")).to_have_value("pot")
    balance = saved(page)["coins"]
    # The fixed ten-pull above guarantees duplicates.
    page.locator("[data-train-request]").click()
    page.locator("#transaction-confirm [value=cancel]").click()
    assert saved(page)["coins"] == balance
    page.locator("[data-train-request]").click()
    page.locator("#transaction-confirm [data-confirm-action]").click()
    expect(page.locator(".train-receipt")).to_contain_text("Lv.2")
    state = saved(page)
    assert state["coins"] == balance - 15 and state["training"]["pot"]["level"] == 2
    check_layout(page)


def check(browser, base, width, height):
    context = browser.new_context(viewport={"width": width, "height": height},
                                  has_touch=True, is_mobile=True, locale="zh-TW",
                                  reduced_motion="reduce")
    problems = []

    def local_only(route):
        if urlparse(route.request.url).netloc == urlparse(base).netloc:
            route.continue_()
        else:
            problems.append("External request: " + route.request.url)
            route.abort()

    context.route("**/*", local_only)
    try:
        # Self-service credits are only available in the local preview wallet.
        page=context.new_page()
        page.set_default_timeout(5000)
        page.goto(base+'/04_idle_party/?preview=1')
        register_for_test(page)
        page.on("pageerror", lambda error: problems.append(str(error)))
        page.on("response", lambda response: problems.append(str(response.status) + " " + response.url)
                if response.status >= 400 else None)
        page.locator('#entry-go').click()
        if page.get_by_role('button',name='帶隊出發').is_visible():
            page.get_by_role('button',name='帶隊出發').click()
        page.locator('#pause').click()
        check_dock(page)
        check_roster(page)
        equipped = shop_and_summon(page)
        train_bench(page)
        page.reload()
        expect(page.locator("#entry-go")).to_be_enabled()
        state = saved(page)
        assert state["party"][0]["id"] == "runner" and state["equippedWeapons"]["runner"] == equipped
        assert state["training"]["pot"]["level"] == 2 and state["stones"] == 21280
        assert not state["dev"] and state["bestDistance"] == 0
        assert not problems, problems
        print(f"PASS {width}×{height} roster, training, shop, summons, equipment and reload")
    finally:
        context.close()


def check_weapon_flow(browser, base, width, height):
    # This scenario uses only the private preview wallet and needs no populated games hub.
    with browser.new_context(viewport={"width":width,"height":height}, has_touch=True, reduced_motion="reduce") as context:
        page = context.new_page()
        page.goto(base + '/04_idle_party/?preview=1&screen=shop')
        register_for_test(page)
        page.locator('[data-pack="vial"]').click()
        page.locator('[data-confirm-pack="vial"]').click()
        expect(page.locator('.stone-wallet')).to_contain_text('480')
        page.locator('.panel-dock [data-destination="draw"]').click()
        copy = equip_weapon_draws(page, 480)
        page.reload()
        expect(page.locator('#entry-go')).to_be_enabled()
        state = saved(page)
        assert state['stones'] == 160 and state['equippedWeapons']['runner'] == copy
        print(f'PASS {width}×{height}: two weapon pulls, correct balance, compatible sling, armory and reload')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--weapons', action='store_true', help='Run only the dedicated 13b weapon scenario.')
    scenario = check_weapon_flow if parser.parse_args().weapons else check
    root = Path(__file__).resolve().parents[2]
    handler = functools.partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or which("chromium"))
                try:
                    for width, height in [(320, 568), (390, 844)]:
                        scenario(browser, f"http://127.0.0.1:{server.server_port}", width, height)
                finally:
                    browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
