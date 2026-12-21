"""Check summon ordering, full character art, wallet settlement and keyboard return."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
import re
from shutil import which
from threading import Thread

from registration_fixture import register_for_test
from roster_art_fixture import roster_art
from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def control_contrast(button):
    """The reported colors must be the actual opaque text surface, with no extra paint layer."""
    paint = button.evaluate("""b => {
        const s = getComputedStyle(b);
        return [s.color,s.backgroundColor,s.backgroundImage,s.opacity,
            getComputedStyle(b,'::before').content,getComputedStyle(b,'::after').content];
    }""")
    assert paint[2:] == ["none", "1", "none", "none"], paint
    def luminance(color):
        assert color.startswith("rgb("), color
        rgb = [int(i) / 255 for i in re.findall(r"\d+", color)]
        values = [v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in rgb]
        return sum(v * weight for v, weight in zip(values, [.2126,.7152,.0722]))
    lo, hi = sorted(luminance(color) for color in paint[:2])
    ratio = (hi+.05)/(lo+.05)
    assert ratio >= 4.5, (button.text_content(), paint, ratio)
    return round(ratio,2)


def fund_ten(page):
    panel = page.locator("#panel")
    panel.locator('[data-open="shop"]').first.click()
    panel.locator('[data-pack="chest"]').click()
    panel.locator("[data-confirm-pack]").click()
    panel.locator('[data-open="return-pool"]').click()


def inspect_art(page, button, hold=False):
    before = page.evaluate("""() => { const s=JSON.parse(localStorage.getItem('idle_party.save.dev.season-r3.v1'));
        return [s.stones,s.tickets,s.coins,s.pity,s.bannerPity,s.drawHistory,s.bannerHistory] }""")
    button.click()
    viewer = page.locator("#card-viewer")
    expect(viewer).to_be_visible()
    image = viewer.locator("[data-art-image]")
    image.evaluate("img => img.decode()")
    assert image.get_attribute("src") in {images["card"] for images in roster_art(page).values()}
    assert image.evaluate("i=>getComputedStyle(i).objectFit")=="contain"
    if hold:
        journal = page.locator(".summon-journal")
        count = journal.locator(".journal-count").text_content()
        # Longer than either rarity dwell must leave the exact reveal in place.
        page.wait_for_timeout(1750)
        expect(journal.locator(".journal-count")).to_have_text(count)
    page.keyboard.press("Escape")
    expect(viewer).to_have_count(0)
    expect(button).to_be_focused()
    after = page.evaluate("""() => { const s=JSON.parse(localStorage.getItem('idle_party.save.dev.season-r3.v1'));
        return [s.stones,s.tickets,s.coins,s.pity,s.bannerPity,s.drawHistory,s.bannerHistory] }""")
    assert before == after


def verify(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    portrait_requests = []
    page.on("request",lambda req: portrait_requests.append(req.url) if "/assets/runtime/pic/" in req.url else None)
    page.goto(url)
    register_for_test(page)
    panel = page.locator("#panel")
    cards=roster_art(page)
    journal = page.locator("dialog.summon-journal")
    panel.locator('[data-pool-currency="ticket"]').click()
    panel.locator('[data-ticket-draw="1"]').evaluate("b=>{const previous=Math.random; const picks=[0.995,0.375]; Math.random=()=>picks.shift()??0; try{b.click()}finally{Math.random=previous}}")
    expect(journal.locator('.journal-detail[data-rarity="UR"] .journal-name')).to_have_text("梨栖・玄羽")
    expect(journal.locator(".journal-detail img.journal-art")).to_have_attribute(
        "src", cards["kuroha"]["card"])
    expect(journal.locator(".journal-reward")).to_contain_text("1 星")
    inspect_art(page,journal.locator(".journal-art-open"))
    journal.get_by_role("button", name="完成").click()
    expect(panel.locator(".summon-results h3")).to_be_focused()
    expect(panel.locator(".summon-art")).to_have_attribute("src", cards["kuroha"]["card"])
    inspect_art(page,panel.locator(".summon-view-art"))
    panel.locator('[data-hero-guide="kuroha"]').first.click()
    expect(panel.locator(".archive-details .archive-detail-image")).to_have_attribute("src", cards["kuroha"]["card"])
    panel.locator('.panel-dock [data-destination="draw"]').click()

    fund_ten(page)
    panel.locator('[data-pool-currency="stone"]').click()
    page.evaluate("Math.random = () => 0")
    panel.locator('#pool-order [data-stone-draw="10"]').click()
    journal.get_by_role("button", name="看全部").first.click()
    tiles = journal.locator(".journal-tile")
    expect(tiles).to_have_count(10)
    assert tiles.locator(".journal-number").all_text_contents() == [f"{i:02d}" for i in range(1, 11)]
    # No 10-draw pity: ten low rolls stay N.
    expect(tiles.last).to_contain_text("N")
    inspect_art(page,journal.locator(".journal-tile-art").first)
    tiles.first.click()
    for button in [journal.locator(".journal-next"), journal.locator(".journal-action")]:
        page.mouse.move(0,0)
        control_contrast(button)
        button.hover()
        control_contrast(button)
        button.focus()
        control_contrast(button)
    journal.get_by_role("button",name="下一張").click()
    expect(journal.locator(".journal-count")).to_have_text("02 / 10")
    journal.get_by_role("button", name="返回招募總覽").click()
    tiles.last.click()
    expect(journal.locator(".journal-count")).to_have_text("10 / 10")
    inspect_art(page,journal.locator(".journal-art-open"))
    journal.get_by_role("button", name="返回招募總覽").click()
    expect(tiles.last).to_be_focused()
    journal.get_by_role("button", name="完成").click()
    page.reload()
    panel.locator('[data-pool-currency="ticket"]').click()
    expect(panel.locator('[data-ticket-draw="1"]')).to_be_enabled()
    save = page.evaluate("JSON.parse(localStorage.getItem('idle_party.save.dev.season-r3.v1'))")
    assert (save["tickets"], save["stones"], len(save["drawHistory"])) == (9, 0, 11)

    page.set_viewport_size({"width": 320, "height": 568})
    page.emulate_media(reduced_motion="reduce")
    fund_ten(page)
    panel.locator('[data-open="weapon"]').first.click()
    panel.locator('[data-banner-kind="weapon"][data-banner-count="10"]').click()
    expect(journal.locator(".journal-cover")).to_have_count(0)
    expect(tiles).to_have_count(10)
    tiles.first.click()
    expect(journal.locator(".journal-reward")).to_have_text(re.compile(r"(守護|輸出|治療|控場|全職) · 普攻 \+\d+"))
    control_contrast(journal.locator(".journal-next"))
    control_contrast(journal.locator(".journal-action"))
    expect(journal.locator("[data-journal-art]")).to_have_count(0)
    journal.get_by_role("button", name="返回招募總覽").click()
    journal.get_by_role("button", name="完成").click()
    expect(panel.locator(".ars-history h4")).to_be_focused()
    expect(panel.locator(".ars-panel [data-view-art]")).to_have_count(0)

    fund_ten(page)
    panel.locator('[data-open="featured"]').first.click()
    inspect_art(page,panel.locator('.art-trigger[data-view-art="queen"]'))
    page.emulate_media(reduced_motion="no-preference")
    page.evaluate("() => { const rolls = [.999, .999]; Math.random = () => rolls.shift() ?? 0; }")
    panel.locator('[data-banner-kind="featured"][data-banner-count="10"]').click()
    expect(journal.locator(".journal-special")).to_be_visible()
    inspect_art(page,journal.locator(".journal-art-open"),hold=True)
    expect(journal.locator(".journal-grid .is-revealed")).to_have_count(10)
    journal.get_by_role("button",name="完成").click()
    expect(panel.locator(".ars-result-hero button")).to_have_count(10)
    inspect_art(page,panel.locator(".ars-result-hero button").first)
    fund_ten(page)
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("Math.random = () => 0")
    panel.locator('[data-banner-kind="featured"][data-banner-count="1"]').click()
    expect(journal.locator(".journal-cover")).to_have_count(0)
    inspect_art(page,journal.locator(".journal-art-open"))
    journal.get_by_role("button",name="完成").click()
    expect(panel.locator(".ars-history h4")).to_be_focused()
    # A failed fresh R2 request must leave the viewer recoverable without
    # issuing a request for the retired atlas/folio character illustrations.
    page.route("**/"+cards["queen"]["card"],lambda route: route.abort())
    page.reload()
    panel.locator('[data-open="featured"]').first.click()
    trigger = panel.locator('.art-trigger[data-view-art="queen"]')
    expect(trigger).to_be_visible()
    # The entry screen legitimately preloads its poster before opening this viewer.
    portrait_requests.clear()
    trigger.click()
    expect(page.locator("#card-viewer [data-art-image]")).not_to_be_visible()
    expect(page.locator('#card-viewer [role="status"]')).to_contain_text("無法載入")
    page.locator("#card-viewer [data-art-close]").click()
    expect(panel.locator('.art-trigger[data-view-art="queen"]')).to_be_focused()
    hero_ids = cards.keys()
    old_requests = [src for src in portrait_requests if "/pic/archive/" in src or "/kuroha-key.webp" in src
                    or any(src.endswith(prefix+hero+".webp") for prefix in ("/pic/","/pic/atlas/") for hero in hero_ids)]
    assert not old_requests, old_requests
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
    print("PASS: normal/featured single and ten-pull viewers, skip, reduced motion, rare pause/resume, "
          "manual paging, weapon exclusion, focus, wallet persistence, and no retired art fallback")
