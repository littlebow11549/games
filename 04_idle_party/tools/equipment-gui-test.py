"""Run the normal R6 entry with an isolated account holding pre-duty equipment."""
from decimal import Decimal
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright
from registration_fixture import isolate_device_endpoints, register_for_test


class Files(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture(page, name):
    if directory := environ.get("EQUIPMENT_EVIDENCE"):
        target = Path(directory)
        target.mkdir(exist_ok=True, parents=True)
        page.screenshot(path=target/(name+".png"), animations="disabled")


def check(browser, base, width, height):
    ctx=browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce")
    page=ctx.new_page()
    page.clock.set_fixed_time('2026-12-21T04:00:00Z')
    page.set_default_timeout(6500)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    ctx.route("**/*", lambda r:r.continue_() if urlparse(r.request.url).hostname=="127.0.0.1" else r.abort())
    isolate_device_endpoints(page)
    page.goto(base)
    register_for_test(page)
    key=page.wait_for_function(r"""() => Object.keys(localStorage).find(k=>
        /^idle_party\.save\.season-r6\.v1\.SJ-[0-9A-F]{16}$/.test(k) &&
        JSON.parse(localStorage[k])?.version>0)""").json_value()
    # Leave the game so only this synthetic fixture sets up the pre-upgrade save.
    page.goto(base+"js/model.js")
    page.evaluate("""async key => {
        const cache=JSON.parse(localStorage[key]);
        const {createState}=await import(new URL('model.js',location.href));
        // This scenario reproduces a saved party from before role restrictions and random enrollment.
        const state=createState(false);
        Object.assign(state,{season:cache.snapshot.season,deviceUid:cache.snapshot.deviceUid});
        cache.snapshot=state;
        const {GEAR,WEAPON_LIST}=await import(new URL('equipment-catalog.js',location.href));
        Object.assign(state,{stones:1860,weaponCounts:Object.fromEntries(WEAPON_LIST.map(w=>[w.id,1])),
          gearCounts:Object.fromEntries(GEAR.map(w=>[w.id,1])),equippedWeapons:{pot:'copper-lance:1'},
          equippedGear:{},recruitMileage:{permanent:99,featured:199,weapon:198},featuredGuaranteed:true,
          bannerHistory:{weapon:{names:['驛路短刀'],ids:['trail-knife']},limited:{names:['回聲星杖'],ids:['well-scepter']}}});
        // An older save with 999 unworn copies must reopen below the new limit.
        state.weaponCounts['trail-knife']+=958;
        state.gearCounts['plume-beret']++;
        state.bagFull=true;
        state.owned.push('forge-tortoise');
        cache.dirty=true;cache.serial++;
        localStorage.setItem(key,JSON.stringify(cache));
    }""",key)

    page.goto(base)
    page.locator("#entry-go").click()
    if page.get_by_role("button", name="帶隊出發").is_visible():
        page.get_by_role("button", name="帶隊出發").click()
    page.locator("#pause").click()
    page.locator(".station-trigger").click()
    page.locator('#station-menu [data-open="armory"]').click()
    panel=page.locator("#panel")
    stock=panel.locator(".kit-inventory")
    head=panel.locator(".kit-header p")
    hero=panel.locator("[data-armory-hero]")
    expect(head).to_contain_text("1 / 6")
    expect(panel.locator(".kit-bag-head strong")).to_have_text("999 / 1000")
    expect(panel.locator(".kit-bag progress")).to_have_attribute("max","1000")
    expect(panel.locator(".kit-bag-toggle")).to_contain_text("背包滿 1000 件時自動販賣")
    expect(panel.locator(".kit-bag-warn")).to_have_count(0)
    expect(page.locator("#phase")).not_to_contain_text("背包已滿")
    panel.locator(".kit-bag").scroll_into_view_if_needed()
    capture(page,f"{width}-背包容量")
    panel.locator("#panel-body").evaluate("p=>p.scrollTop=0")
    expect(panel.locator('[data-kit-slot="weapon"]')).to_contain_text("銅脈長槍")
    expect(stock.locator('[data-kit-item="copper-lance"]')).to_contain_text("舊版穿戴")
    expect(stock.locator('[data-kit-item="tuning-fork"] button')).to_have_count(0)
    art=stock.locator("[data-kit-item] img")
    async_decode="""async images=>Promise.all(images.map(async node=>{
        const art=new Image();art.src=node.src;await art.decode();
        return [node.closest('[data-kit-item]').dataset.kitItem,art.naturalWidth,art.naturalHeight];
    }))"""
    dimensions=art.evaluate_all(async_decode)
    assert len(dimensions)==41 and all(w>0 and h>0 for _,w,h in dimensions),dimensions
    assert len({id for id,w,h in dimensions})==41
    def saved():
        return page.evaluate("k=>JSON.parse(localStorage[k]).snapshot",key)
    coins=saved()["coins"]
    picker=page.locator("#bag-sale")
    panel.locator("[data-sell-select]").click()
    expect(picker.locator('[data-sale-id="copper-lance"],[data-sale-id="astral-bow"],[data-sale-id="prism-astrolabe"]')).to_have_count(0)
    expect(picker.locator("[data-sale-review]")).to_be_disabled()
    picker.locator('[data-sale-max="trail-knife"]').click()
    qty=picker.locator('[data-sale-count="trail-knife"]')
    expect(qty).to_have_value("959")
    qty.fill("960")
    expect(picker.locator("[data-sale-review]")).to_be_disabled()
    qty.fill("2")
    capture(page,f"{width}-手動販賣")
    picker.locator('[data-sale-id="plume-beret"]').check()
    expect(picker.locator("[data-sale-total]")).to_contain_text("50 金幣")
    assert picker.evaluate("d=>[d,...d.querySelectorAll('.sale-scroll,.sale-row')].every(n=>n.scrollWidth<=n.clientWidth+1)")
    picker.locator("[data-sale-review]").click()
    expect(picker.locator(".sale-line")).to_have_count(2)
    picker.locator("[data-sale-back]").click()
    expect(qty).to_have_value("2")
    picker.locator("[data-sale-cancel]").click()
    expect(picker).to_have_count(0)
    assert saved()["coins"]==coins and saved()["weaponCounts"]["trail-knife"]==959
    panel.locator("[data-sell-select]").click()
    picker.locator('[data-sale-id="trail-knife"]').check()
    qty.fill("2")
    picker.locator('[data-sale-id="plume-beret"]').check()
    picker.locator("[data-sale-review]").click()
    capture(page,f"{width}-販賣核對")
    picker.locator("[data-sale-confirm]").click()
    expect(panel.locator(".kit-bag-head strong")).to_have_text("996 / 1000")
    assert saved()["coins"]==coins+50 and saved()["gearCounts"]["plume-beret"]==1
    expand=panel.locator("[data-expand-bag]")
    confirm=page.locator("#transaction-confirm")
    expand.click()
    expect(confirm.locator("[data-confirm-cost]")).to_have_text("100 星石")
    expect(confirm.locator("[data-confirm-balance]")).to_have_text("1,760 星石")
    capture(page,f"{width}-擴充背包")
    confirm.locator('[value="cancel"]').click()
    assert saved()["stones"]==1860
    expand.click()
    confirm.locator("[data-confirm-action]").click()
    expect(panel.locator(".kit-bag-head strong")).to_have_text("996 / 1100")
    expect(panel.locator(".kit-bag progress")).to_have_attribute("max","1100")
    assert saved()["stones"]==1760 and saved()["bagCapacity"]==1100
    panel.locator("#panel-body").evaluate("p=>p.scrollTop=0")
    for member,weapon,duty in [("pot","halo-aegis","守護"),("runner","comet-saber","輸出"),
                                ("medic","spring-harp","治療"),("flag","eclipse-gong","控場")]:
        hero.select_option(member)
        expect(head).to_contain_text(duty)
        # Manual equipment, then auto-equipping all six, followed by a universal weapon.
        specific=stock.locator('[data-kit-item="'+weapon+'"]')
        specific.get_by_role("button").click()
        expect(panel.locator('[data-kit-slot="weapon"] button')).to_have_count(1)
        panel.locator('[data-auto-equip="'+member+'"]').click()
        expect(head).to_contain_text("6 / 6")
        rainbow=stock.locator('[data-kit-item="prism-astrolabe"]')
        if rainbow.get_by_role("button").count():
            rainbow.get_by_role("button").click()
        expect(panel.locator('[data-kit-slot="weapon"]')).to_contain_text("四象星儀")
        panel.locator("#panel-body").evaluate("p=>p.scrollTop=0")
        if member=="flag":
            capture(page,f"{width}-控場裝備全職武器")
        specific.get_by_role("button").click()
        expect(panel.locator('[data-kit-slot="weapon"] [data-equip-weapon]')).to_have_attribute("data-equip-weapon",weapon+":1")
        panel.locator("#panel-body").evaluate("p=>p.scrollTop=0")
        if width==390 or member=="pot":
            capture(page,f"{width}-{duty}六槽")
        if member=="flag":
            rainbow.get_by_role("button").click()
            expect(panel.locator('[data-kit-slot="weapon"]')).to_contain_text("四象星儀")
    # Rejected offers never generate a button; a transfer moves the actual copy.
    hero.select_option("pot")
    expect(stock.locator('[data-kit-item="copper-lance"] button')).to_have_count(0)
    expect(stock.locator('[data-kit-item="copper-lance"]')).to_contain_text("職業不符")
    hero.select_option("forge-tortoise")
    stock.locator('[data-kit-item="courier-cap"] button').click()
    hero.select_option("pot")
    expect(panel.locator('[data-kit-slot="head"]')).to_contain_text("空位")
    stock.locator('[data-kit-item="courier-cap"] button').click()
    expect(panel.locator('[data-kit-slot="head"]')).to_contain_text("飛郵風帽")

    # Both public bookmarks now open the same pool; the old records remain visible.
    page.goto(base+"?screen=limited")
    expect(panel).to_have_attribute("data-screen","weapon")
    expect(panel.locator('.atlas-tabs [data-open="weapon"]')).to_have_count(1)
    expect(panel.locator('.atlas-tabs [data-open="limited"]')).to_have_count(0)
    expect(panel.locator('.ars-history')).to_have_count(2)
    panel.locator(".ars-rates summary").click()
    odds=panel.locator("[data-weapon-odds]")
    meter=panel.locator('[data-mileage="weapon"]')
    expect(meter).to_contain_text('198 / 200')
    expect(meter).not_to_contain_text('里程券')
    expect(odds).to_have_count(41)
    for slot, count in [('主武器',21),('頭飾',4),('披肩',4),('手套',4),('鞋靴',4),('護符',4)]:
        expect(odds.locator('small').filter(has_text=slot)).to_have_count(count)
    assert odds.evaluate_all('rows=>rows.every(r=>r.scrollWidth <= r.clientWidth+1)')
    values=odds.locator("strong").all_text_contents()
    assert values == ['5.556%']*9+['1.842%']*19+['2.5%']*4+['1%']*4+['0.225%']*4+['0.1%'],values
    totals=panel.locator('.ars-tier header strong').all_text_contents()
    assert sum(Decimal(v.removeprefix('合計 ').strip('%')) for v in totals)==100,totals
    for weapon in ["tide-glaive","well-scepter","prism-astrolabe"]:
        expect(panel.locator('[data-weapon-odds="'+weapon+'"]')).to_have_count(1)
    odds.first.scroll_into_view_if_needed()
    capture(page,f"{width}-武器池機率")
    panel.locator(".ars-rates summary").click()
    panel.locator('#panel-body').evaluate("p=>p.scrollTop=0")
    capture(page,f"{width}-武器池")

    page.evaluate("Math.random=()=>0.9999")
    panel.locator('[data-banner-count="1"][data-banner-kind="weapon"]').click()
    journal=page.locator('.summon-journal')
    expect(journal.locator(".journal-name")).to_have_text("四象星儀")
    expect(journal.locator(".journal-reward")).to_contain_text("全職")
    capture(page,f"{width}-彩虹單抽")
    journal.get_by_role("button",name="完成").click()
    page.goto(base+"?screen=weapon")
    expect(panel).to_have_attribute("data-screen","weapon")
    expect(meter).to_contain_text('199 / 200')
    expect(panel.locator('.recruit-rates-lead')).to_contain_text('下一抽 100%')
    capture(page,f"{width}-下一抽保底")
    page.evaluate("Math.random=()=>0.8")
    panel.locator('[data-banner-count="10"][data-banner-kind="weapon"]').click()
    see_all=journal.locator(".journal-foot").get_by_role("button",name="看全部",exact=True)
    if see_all.is_visible():
        see_all.click()
    expect(journal.locator(".journal-tile")).to_have_count(10)
    expect(journal.locator('.journal-tile').first).to_contain_text('四象星儀')
    expect(journal.locator('.journal-tile').first).to_contain_text('200抽保底')
    expect(journal.locator('.journal-tile').nth(1)).to_contain_text('披肩')
    expect(journal.locator('[data-repeat-count="1"]')).to_be_disabled()
    expect(journal.locator('[data-repeat-count="10"]')).to_be_disabled()
    capture(page,f"{width}-十連")
    journal.get_by_role("button",name="完成").click()
    page.goto(base+"?screen=weapon")
    expect(panel.locator('[data-banner-count="1"]')).to_be_disabled()
    expect(panel.locator('[data-banner-count="10"]')).to_be_disabled()
    state=page.evaluate("k=>JSON.parse(localStorage[k]).snapshot",key)
    assert state["stones"]==0 and state["bagCapacity"]==1100 and state["bagRevision"]==1
    assert sum(state["weaponCounts"].values())==23+956
    assert sum(state["gearCounts"].values())==29
    assert state["gearCounts"]["signal-mantle"]==10
    expect(meter).to_contain_text("9 / 200")
    assert state["weaponCounts"]["prism-astrolabe"]==3
    assert state["equippedWeapons"]["flag"]=="prism-astrolabe:1",state["equippedWeapons"]
    assert state["recruitMileage"]=={"permanent":99,"featured":199,"weapon":209} and state["featuredGuaranteed"] is True
    assert state["bannerHistory"]["limited"]["ids"]==["well-scepter"]
    assert len(state["bannerHistory"]["weapon"]["ids"])==10
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && document.querySelector('#panel-body').scrollWidth<=document.querySelector('#panel-body').clientWidth+1")
    assert page.evaluate("typeof window.__dev")== "undefined"
    assert not errors,errors
    ctx.close()


if __name__=="__main__":
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(("127.0.0.1",0),partial(Files,directory=str(root))) as server:
        thread=Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=which("chromium") or which("google-chrome"))
                for size in [(320,568),(390,844)]:
                    check(browser,f"http://127.0.0.1:{server.server_port}/",*size)
                browser.close()
        finally:
            server.shutdown()
            thread.join()
    print("PASS: normal R6 mobile UI, 999/1000 bag, old save, four duties, manual/auto/transfer, legacy route, six rarities, full odds, single and ten draws.")
