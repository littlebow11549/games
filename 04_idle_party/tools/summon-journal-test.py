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
    assert image.evaluate("i=>getComputedStyle(i).objectFit")=="cover"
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
    page.clock.set_fixed_time("2026-12-21T04:00:00Z")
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
    journal.locator(".journal-foot").get_by_role("button", name="看全部", exact=True).click()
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
    panel.locator('[data-banner-kind="weapon"][data-banner-count="10"]').evaluate(
        "b=>{const old=Math.random;Math.random=()=>0;try{b.click()}finally{Math.random=old}}")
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
    # Return from the ten-card reveal to the full-width previous-pull rows.
    panel.locator(".result-pool-link").click()
    rows=panel.locator(".ars-history > ul > li.ars-result-hero > button")
    expect(rows).to_have_count(10)
    boxes=rows.evaluate_all("""items=>items.map(b=>{
        const list=b.closest('ul').getBoundingClientRect(), r=b.getBoundingClientRect();
        return [r.left-list.left,list.right-r.right,b.querySelector('img').getBoundingClientRect().left,
                b.querySelector('small').getBoundingClientRect().right,b.scrollWidth-b.clientWidth];
    })""")
    assert all(abs(l)<1 and abs(r)<1 and x==boxes[0][2] and end==boxes[0][3] and overflow<=1
               for l,r,x,end,overflow in boxes),boxes
    inspect_art(page,rows.first)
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


def fixed_frame(browser, base, width, height):
    """Measure the real paid flows, including both exits on a paused rare reveal."""
    page = browser.new_page(viewport={"width":width,"height":height},reduced_motion="no-preference")
    page.clock.set_fixed_time("2026-12-21T04:00:00Z")
    page.goto(base+"?preview=1")
    register_for_test(page)
    key="idle_party.save.preview.season-r3.v1"
    page.wait_for_function("key=>!!localStorage.getItem(key)",arg=key)
    page.goto(base+"js/card-art.js")
    page.evaluate("""key=>{
        const saved=JSON.parse(localStorage.getItem(key));
        Object.assign(saved,{stones:30000,tickets:0});
        localStorage.setItem(key,JSON.stringify(saved));
    }""",key)
    page.goto(base+"?preview=1&screen=draw")
    panel=page.locator("#panel:modal")
    journal=page.locator(".summon-journal:modal")
    results=panel.locator(".result-landing")
    folder=getenv("SUMMON_JOURNAL_EVIDENCE")
    if folder: Path(folder).mkdir(parents=True,exist_ok=True)
    def snap(name):
        if folder: page.screenshot(path=str(Path(folder)/f"{width}-{name}.png"))
    def saved():
        return page.evaluate("""k=>{
            const s=JSON.parse(localStorage.getItem(k));
            return [s.stones,s.recruitMileage,s.drawHistory,s.bannerHistory];
        }""",key)
    def geometry(surface,selectors):
        return surface.evaluate("""(s,selectors)=>selectors.map(sel=>{
            const e=sel?s.querySelector(sel):s, r=e.getBoundingClientRect();
            return [r.left,r.top,r.width,r.height].map(v=>Math.round(v));
        })""",selectors)
    def same(left,right):
        assert all(abs(x-y)<=1 for a,b in zip(left,right) for x,y in zip(a,b)),(left,right)
    def visible_controls(surface):
        for b in surface.locator("button:is(.journal-skip,.journal-action,.journal-next,.journal-buy):visible").all():
            expect(b).to_be_in_viewport(ratio=1)
    journal_layout=[None,".journal-stage",".journal-repeat",".journal-foot",".journal-action"]
    landing_layout=[None,".journal-grid",".journal-repeat"]
    reference=settled=None
    for pool,count,leave in [
        ("draw",10,"skip"),("draw",1,"skip"),("featured",10,"all"),
        ("weapon",1,"all"),("weapon",10,"skip"),("featured",1,"skip")]:
        panel.locator(f'.atlas-tabs [data-open="{pool}"]').click()
        if pool=="draw": panel.locator('[data-pool-currency="stone"]').click()
        attr=f'data-stone-draw="{count}"' if pool=="draw" else f'data-banner-count="{count}"'
        before=saved()
        button=panel.locator(f"#pool-order [{attr}]")
        button.evaluate("""button=>{
            const original=Math.random;
            let picks=[0.975,0,0.99999,0,0.995,0,0.999,0];
            Math.random=()=>picks.shift()??0;
            try {button.click()} finally {Math.random=original}
        }""")
        expect(journal.locator(".journal-cover")).to_be_visible()
        current=geometry(journal,journal_layout)
        if reference is None: reference=current
        else: same(reference,current)
        expect(journal.locator(".journal-mast").get_by_role("button",name="略過",exact=True)).to_be_visible()
        if count==10:
            expect(journal.locator(".journal-foot").get_by_role("button",name="看全部",exact=True)).to_be_visible()
        paid=saved()
        assert paid[0]==before[0]-160*count,(pool,count,paid[0],before[0])
        if pool=="draw" and count==10: snap("01-封面")
        if pool=="draw" and count==10:
            special=journal.locator(".journal-special")
            expect(special).to_be_visible()
            same(reference,geometry(journal,journal_layout))
            visible_controls(journal)
            snap("02-稀有特寫")
            reward=special.locator(".journal-reward")
            # Long localized rewards scroll inside the caption while navigation stays fixed.
            reward.evaluate("e=>e.textContent=e.textContent.repeat(20)")
            assert special.locator(".journal-caption").evaluate("e=>e.scrollHeight>e.clientHeight")
            same(reference,geometry(journal,journal_layout))
        if leave=="skip":
            journal.locator(".journal-skip").evaluate("button=>{button.click();button.click()}")
        else:
            if count==10:
                journal.locator(".journal-action").click()
                expect(journal.locator(".journal-grid .is-revealed")).to_have_count(count)
                same(reference,geometry(journal,journal_layout))
                visible_controls(journal)
                snap("03-旅冊總覽")
                journal.locator(".journal-tile").first.click()
                expect(journal.locator(".journal-detail")).to_be_visible()
                same(reference,geometry(journal,journal_layout))
                journal.locator(".journal-action").click()
            journal.get_by_role("button",name="完成",exact=True).click()
        expect(journal).to_have_count(0)
        expect(results.locator(".journal-tile")).to_have_count(count)
        expect(results.locator(".result-title")).to_be_focused()
        assert saved()==paid
        results.scroll_into_view_if_needed()
        current=geometry(results,landing_layout)
        if settled is None: settled=current
        else: same(settled,current)
        assert all(top>=-1 and top+h<=height+1 for _,top,_,h in current),current
        for n in (1,10): expect(results.locator(f'[data-repeat-count="{n}"]')).to_be_in_viewport(ratio=1)
        if pool=="draw" and count==10: snap("04-略過後十張結果")
        if pool=="draw" and count==1: snap("05-單抽結果")
    page.close()
    print(f"PASS {width}×{height}: stable frame, stage, actions and receipt; all three pools settled once")


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(root))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=getenv("CHROMIUM_PATH") or which("chromium"))
                try:
                    base=f"http://127.0.0.1:{server.server_port}/04_idle_party/"
                    for w,h in [(320,568),(390,844),(1366,900)]:
                        fixed_frame(browser,base,w,h)
                    verify(browser,base+"?dev=all&screen=draw")
                finally:
                    browser.close()
        finally:
            server.shutdown()
    print("PASS: normal/featured single and ten-pull viewers, skip, reduced motion, rare pause/resume, "
          "manual paging, weapon exclusion, focus, wallet persistence, and no retired art fallback")
