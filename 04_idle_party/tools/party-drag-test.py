"""Verify roster drag, alternative buttons and filter using the normal browser UI."""
import functools
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit
from registration_fixture import isolate_device_endpoints, register_for_test
from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def snapshot(page, key):
    return page.evaluate('key=>JSON.parse(localStorage[key]).snapshot', key)


def party(page, key):
    return [member['id'] for member in snapshot(page, key)['party']]


def slot(index):
    return f'[data-slot-select="{index}"]'


def card(hero):
    return f'[data-inspect="{hero}"]'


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
    origin = urlsplit(base).netloc
    context.route('**/*',lambda route:route.continue_() if urlsplit(route.request.url).netloc==origin else route.abort())
    page=context.new_page()
    isolate_device_endpoints(page)
    try:
        # Direct access to the ordinary roster with no dev or preview flags.
        page.goto(base+'?screen=roster')
        register_for_test(page)
        cards=page.locator('.atlas-card')
        box=page.get_by_role('checkbox',name='顯示未招募隊員')
        expect(box).not_to_be_checked()
        expect(cards).to_have_count(5)
        expect(page.locator('.atlas-card[data-rank=RAINBOW]')).to_have_count(0)
        uid=page.locator('#station-public-uid').input_value()
        key='idle_party.save.season-r6.v1.'+uid
        state=snapshot(page,key)
        assert state['deviceUid']==uid and state['season']=='r6'
        initial=party(page,key)
        assert initial==state['starterIds'][:4] and len(set(state['owned']))==5
        reserve=state['starterIds'][4]
        roster=page.evaluate("async()=>Object.fromEntries((await import('./js/model.js')).ROSTER.map(h=>[h.id,h.row]))")
        assert len(roster)==36
        first=0 if roster[reserve]=='front' else 2
        alternate=first+1
        invalid=2 if first==0 else 0
        replaced=initial.copy();replaced[first]=reserve
        switched=replaced.copy();switched[first],switched[alternate]=switched[alternate],switched[first]
        box.check()
        expect(cards).to_have_count(len(roster))
        page.locator('[data-inspect=queen]').click()
        expect(page.locator('#hero-detail-modal [data-inspected]')).to_have_attribute('data-inspected','queen')
        page.locator('#hero-detail-modal [data-close-hero-detail]').click()
        box.uncheck()
        expect(cards).to_have_count(5)
        expect(page.locator('.atlas-lead')).to_have_attribute('data-hero',initial[0])
        current=snapshot(page,key)
        assert {k:v for k,v in current.items() if k!='savedAt'}=={k:v for k,v in state.items() if k!='savedAt'}
        box.check()
        page.reload()
        expect(box).to_be_checked()
        expect(cards).to_have_count(len(roster))
        box.uncheck()
        drag(page,card(reserve),slot(invalid),touch)
        assert party(page,key)==initial
        drag(page,card(reserve),slot(first),touch,cancel=True)
        assert party(page,key)==initial
        if touch:
            # A normal vertical swipe on an owned card scrolls instead of picking it up.
            surface=page.locator('#panel-body')
            surface.evaluate('el=>el.scrollTop=100')
            tile=page.locator(card(reserve))
            tile.scroll_into_view_if_needed()
            start, limit = surface.evaluate('el=>[el.scrollTop,el.scrollHeight-el.clientHeight]')
            # A random fifth starter may sort on the last row. Swipe toward the side
            # with enough remaining scroll instead of pushing against the bottom.
            direction = -1 if limit-start >= 80 else 1
            assert max(start,limit-start)>=80
            x,y=center(tile)
            gesture=context.new_cdp_session(page)
            for kind, dy in [('touchStart',0),('touchMove',20*direction),('touchMove',50*direction),('touchMove',85*direction),('touchEnd',0)]:
                points=[] if kind=='touchEnd' else [{'x':x,'y':y+dy,'id':1}]
                gesture.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
            gesture.detach()
            page.wait_for_function('([start,d])=>(start-document.querySelector("#panel-body").scrollTop)*d>15',arg=[start,direction])
            expect(page.locator('.party-drag-token')).to_have_count(0)
            assert party(page,key)==initial
            # Stop inertia by deliberately tapping the visible sorting label.
            page.locator('.atlas-title h3').tap()
        # Count successful persistence writes made by the next actual drop.
        # R6 acknowledgments can also rewrite the cache. A gameplay write advances its serial.
        page.evaluate("""key=>{window.rosterWrites=0; const store=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){if(k===key && JSON.parse(v).serial > JSON.parse(this.getItem(k)).serial)
            window.rosterWrites++;return store.call(this,k,v)}}""",key)
        drag(page,card(reserve),slot(first),touch)
        assert party(page,key)==replaced
        assert page.evaluate('window.rosterWrites')==1
        drag(page,slot(first),slot(alternate),touch)
        assert party(page,key)==switched
        drag(page,card(initial[alternate]),slot(alternate),touch)
        assert party(page,key)==replaced
        # Restore the original party solely with keyboard actions.
        page.locator(slot(first)).press('Enter')
        page.locator(card(initial[first])).press('Enter')
        page.locator(f'[data-swap="{initial[first]}"]').press('Enter')
        assert party(page,key)==initial
        page.reload()
        expect(box).not_to_be_checked()
        assert party(page,key)==initial
        # Independent tabs see the preference change without changing the party.
        other=context.new_page()
        other.goto(base+'?screen=roster')
        other_box=other.get_by_role('checkbox',name='顯示未招募隊員')
        expect(other_box).not_to_be_checked()
        other_box.check()
        expect(box).to_be_checked()
        expect(cards).to_have_count(len(roster))
        assert party(page,key)==initial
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
        expect(cards).to_have_count(len(roster))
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
