"""Verify roster drag, alternative buttons and filter using the normal browser UI."""
import functools
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from registration_fixture import register_for_test
from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def party(page):
    return page.evaluate("JSON.parse(localStorage.getItem('idle_party.save.season-r3.v1')).party.map(h=>h.id)")


def center(locator):
    rect = locator.bounding_box()
    return (round(rect['x'] + rect['width']/2), round(rect['y'] + rect['height']/2))


def drag(page, source, dest, touch=False, cancel=False):
    button = page.locator(source)
    button.scroll_into_view_if_needed()
    # A box can intersect the viewport while its center is covered by the panel header.
    # Raw CDP touch events must begin on the same visible member a player would pick up.
    hits_source = '''el => {
        const r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(Math.round(r.x+r.width/2), Math.round(r.y+r.height/2)));
    }'''
    if not button.evaluate(hits_source):
        button.evaluate("el => el.scrollIntoView({block:'center', behavior:'instant'})")
    assert button.evaluate(hits_source), f'Drag start is covered: {source}'
    x, y = center(button)
    if touch:
        cdp = page.context.new_cdp_session(page)
        def send(kind, xy=None):
            pts = [{'x':xy[0], 'y':xy[1], 'id':0}] if xy else []
            cdp.send('Input.dispatchTouchEvent', {'type':kind, 'touchPoints':pts})
        send('touchStart', (x,y))
        page.locator('.party-drag-token').wait_for()
    else:
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+9,y,steps=2)
        page.locator('.party-drag-token').wait_for()
    a, b = center(page.locator(dest))
    if touch:
        send('touchMove',(a,b))
        send('touchCancel' if cancel else 'touchEnd')
        cdp.detach()
    else:
        page.mouse.move(a,b,steps=4)
        if cancel:
            page.keyboard.press('Escape')
        page.mouse.up()
    expect(page.locator('.party-drag-token')).to_have_count(0)


def test(browser, base, touch):
    context=browser.new_context(viewport={'width':390 if touch else 1100,'height':844},
                                is_mobile=touch,has_touch=touch,device_scale_factor=1)
    page=context.new_page()
    try:
        # Direct access to the ordinary roster with no dev or preview flags.
        page.goto(base+'?screen=roster')
        register_for_test(page)
        cards=page.locator('.atlas-card')
        box=page.get_by_role('checkbox',name='顯示未招募隊員')
        expect(box).not_to_be_checked()
        expect(cards).to_have_count(5)
        expect(page.locator('.atlas-card[data-rank=RAINBOW]')).to_have_count(0)
        initial=party(page)
        state=page.evaluate("localStorage.getItem('idle_party.save.season-r3.v1')")
        box.check()
        expect(cards).to_have_count(12)
        page.locator('[data-inspect=queen]').click()
        expect(page.locator('.atlas-lead')).to_have_attribute('data-hero','queen')
        box.uncheck()
        expect(cards).to_have_count(5)
        expect(page.locator('.atlas-lead')).to_have_attribute('data-hero',initial[0])
        assert page.evaluate("localStorage.getItem('idle_party.save.season-r3.v1')")==state
        box.check()
        page.reload()
        expect(box).to_be_checked()
        expect(cards).to_have_count(12)
        box.uncheck()
        drag(page,'[data-inspect=runner]','[data-slot-select="2"]',touch)
        assert party(page)==initial
        drag(page,'[data-inspect=runner]','[data-slot-select="0"]',touch,cancel=True)
        assert party(page)==initial
        if touch:
            # A normal vertical swipe on an owned card scrolls instead of picking it up.
            surface=page.locator('#panel-body')
            surface.evaluate('el=>el.scrollTop=100')
            tile=page.locator('[data-inspect=runner]')
            tile.scroll_into_view_if_needed()
            start=surface.evaluate('el=>el.scrollTop')
            x,y=center(tile)
            gesture=context.new_cdp_session(page)
            for kind, dy in [('touchStart',0),('touchMove',-20),('touchMove',-50),('touchMove',-85),('touchEnd',0)]:
                points=[] if kind=='touchEnd' else [{'x':x,'y':y+dy,'id':1}]
                gesture.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
            gesture.detach()
            page.wait_for_function('v=>document.querySelector("#panel-body").scrollTop>v+15',arg=start)
            expect(page.locator('.party-drag-token')).to_have_count(0)
            assert party(page)==initial
            # Stop inertia by deliberately tapping the visible sorting label.
            page.locator('.atlas-title h3').tap()
        # Count successful persistence writes made by the next actual drop.
        page.evaluate("""() => {window.rosterWrites=0; const store=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){if(k==='idle_party.save.season-r3.v1')window.rosterWrites++;return store.call(this,k,v)}}""")
        drag(page,'[data-inspect=runner]','[data-slot-select="0"]',touch)
        assert party(page)==['runner','bear','flag','medic']
        assert page.evaluate('window.rosterWrites')==1
        drag(page,'[data-slot-select="0"]','[data-slot-select="1"]',touch)
        assert party(page)==['bear','runner','flag','medic']
        drag(page,'[data-inspect=bear]','[data-slot-select="1"]',touch)
        assert party(page)==['runner','bear','flag','medic']
        # Accessible keyboard alternative uses the same swap command.
        page.locator('[data-slot-select="0"]').press('Enter')
        page.locator('[data-swap="pot"]').press('Enter')
        assert party(page)==initial
        page.reload()
        expect(box).not_to_be_checked()
        assert party(page)==initial
        # Independent tabs see the preference change without changing the party.
        other=context.new_page()
        other.goto(base+'?screen=roster')
        other_box=other.get_by_role('checkbox',name='顯示未招募隊員')
        expect(other_box).not_to_be_checked()
        other_box.check()
        expect(box).to_be_checked()
        expect(cards).to_have_count(12)
        assert party(page)==initial
        other.close()
        page.goto(base+'?preview=1&screen=roster')
        register_for_test(page)
        expect(box).not_to_be_checked()
        # Denied preference storage leaves the checkbox usable for this page session.
        page.add_init_script("""const readPref=Storage.prototype.getItem, writePref=Storage.prototype.setItem;
            Storage.prototype.getItem=function(k){if(k.includes('.ui.showUnowned.'))throw Error('denied');return readPref.call(this,k)};
            Storage.prototype.setItem=function(k,v){if(k.includes('.ui.showUnowned.'))throw Error('denied');return writePref.call(this,k,v)};""")
        page.reload()
        expect(box).not_to_be_checked()
        box.check()
        expect(cards).to_have_count(12)
        print('PASS:', 'touch' if touch else 'mouse', 'owned filter, persistence, tabs, keyboard, cancel, same-row swaps and one save per drop')
    finally:
        context.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]
    handler=functools.partial(Handler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which('chromium'))
        try:
            for touch in (False,True):
                test(browser,f'http://127.0.0.1:{server.server_port}/04_idle_party/',touch)
        finally:
            browser.close()
