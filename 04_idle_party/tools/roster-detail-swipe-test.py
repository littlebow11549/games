"""Touch the roster's production detail view, including native scroll and tap behaviour."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def point(el, xf=.5, yf=.5):
    r=el.bounding_box()
    return (r['x']+r['width']*xf,r['y']+r['height']*yf)


def check(browser, base, width, height):
    context=browser.new_context(viewport={'width':width,'height':height},has_touch=True,is_mobile=True,
                                reduced_motion='reduce')
    page=context.new_page()
    page.goto(base+'?screen=roster')
    register_for_test(page)
    panel=page.locator('#panel')
    modal=panel.locator('#hero-detail-modal:modal')
    cards=panel.locator('.sj-roster .atlas-grid [data-inspect]')
    viewer=page.locator('#card-viewer:modal')
    rail=modal.locator('[data-role-gear-row]')
    art=modal.locator('.role07-art')
    ids=lambda: cards.evaluate_all('cards=>cards.map(b=>b.dataset.inspect)')
    selected=lambda id: expect(modal.locator('.role07')).to_have_attribute('data-inspected',id)
    cdp=context.new_cdp_session(page)
    def send(kind,points):
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[
            {'x':x,'y':y,'id':idx+1} for idx,(x,y) in enumerate(points)]})
    def swipe(el,dx,dy,xf=.65,yf=.44):
        x,y=point(el,xf,yf)
        assert el.evaluate('(e,[x,y])=>e.contains(document.elementFromPoint(x,y))',[x,y])
        send('touchStart',[(x,y)])
        for at in [.18,.45,.72,1]:
            send('touchMove',[(x+dx*at,y+dy*at)])
        send('touchEnd',[])

    expect(cards.nth(1)).to_be_visible()
    owned=ids()
    assert len(owned)>=2
    cards.first.tap()
    selected(owned[0])
    swipe(art,70,2)
    selected(owned[0])
    expect(viewer).to_have_count(0)
    swipe(art,-76,3)
    selected(owned[1])
    expect(viewer).to_have_count(0)
    expect(modal.locator('#hero-detail-title')).to_be_focused()

    swipe(modal.locator('.role07-id h3'),68,2,xf=.2)
    selected(owned[0])
    swipe(art,-24,0)
    selected(owned[0])
    expect(viewer).to_have_count(0)
    art.tap()
    expect(viewer).to_be_visible()
    viewer.locator('[data-art-close]').tap()
    selected(owned[0])
    expect(art).to_be_focused()

    modal.locator('[data-detail-fold=skills] > summary').tap()
    modal.evaluate("el=>el.scrollTo({top:0,behavior:'instant'})")
    # Let the native vertical fling finish before sending a separate horizontal gesture.
    modal.evaluate('''el=>{window.detailScrolled = false;
        el.addEventListener("scrollend",()=>{window.detailScrolled=true},{once:true})}''')
    swipe(art,3,-127,yf=.60)
    page.wait_for_function("window.detailScrolled && document.querySelector('#hero-detail-modal').scrollTop>15")
    selected(owned[0])
    rail.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    expect(rail).to_be_in_viewport(ratio=0.95)
    swipe(rail,-110,0,xf=.72)
    page.wait_for_function("document.querySelector('[data-role-gear-row]').scrollLeft>15")
    selected(owned[0])

    modal.evaluate('el=>el.scrollTo({top:0,behavior:"instant"})')
    pet=modal.locator('[data-role-tab=pet]')
    pet.tap()
    expect(pet).to_have_attribute('aria-pressed','true')
    swipe(pet,-70,2)
    selected(owned[0])
    expect(pet).to_have_attribute('aria-pressed','true')
    # A second finger must invalidate the gesture even when it is released first.
    x,y=point(art,.68,.45)
    send('touchStart',[(x,y)])
    send('touchStart',[(x,y),(x+10,y+40)])
    send('touchMove',[(x-72,y),(x-62,y+40)])
    send('touchEnd',[])
    selected(owned[0])
    expect(viewer).to_have_count(0)
    modal.locator('[data-close-hero-detail]').tap()
    expect(cards.first).to_be_focused()

    panel.locator('[data-party-unowned]').check()
    panel.locator('[data-party-sort]').select_option('level')
    all_ids=ids()
    assert len(all_ids)>len(owned)
    cards.nth(len(all_ids)-2).tap()
    swipe(art,-70,3)
    selected(all_ids[-1])
    swipe(art,-70,3)
    selected(all_ids[-1])
    expect(viewer).to_have_count(0)
    modal.locator('[data-close-hero-detail]').tap()
    expect(cards.last).to_be_focused()
    expect(cards.last).to_be_in_viewport()
    panel.locator('[data-party-unowned]').uncheck()
    # Native hold-and-drop between front seats continues to update the formation.
    seats=panel.locator('.atlas-seats [data-slot-select]')
    first=seats.nth(0)
    second=seats.nth(1)
    initial=[first.get_attribute('data-member'),second.get_attribute('data-member')]
    first.scroll_into_view_if_needed()
    start=point(first)
    dest=point(second)
    send('touchStart',[start])
    expect(page.locator('.party-drag-token')).to_be_visible()
    send('touchMove',[dest])
    send('touchEnd',[])
    expect(first).to_have_attribute('data-member',initial[1])
    expect(second).to_have_attribute('data-member',initial[0])
    expect(modal).to_have_count(0)
    context.close()
    print(f'PASS {width}×{height}: filtered order, boundaries, art, controls, scroll, equipment and formation drag')


if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw,pw.chromium.launch(executable_path=getenv('CHROMIUM_PATH') or which('chromium')) as browser:
            for width,height in [(320,568),(390,844)]:
                check(browser,f'http://127.0.0.1:{server.server_port}/04_idle_party/',width,height)
        server.shutdown()
