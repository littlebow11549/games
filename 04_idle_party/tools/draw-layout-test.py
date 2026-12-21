"""Check three draw pools on five viewport sizes using an isolated preview save and real controls."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from PIL import Image
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from registration_fixture import isolate_device_endpoints, register_for_test


SIZES = [(320, 568), (390, 844), (768, 1024), (1366, 768), (667, 375)]
POOLS = ('draw', 'featured', 'weapon')
SAVE = 'idle_party.save.preview.season-r3.v1'
EVIDENCE = os.getenv('DRAW_LAYOUT_EVIDENCE')


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture(page, name):
    if EVIDENCE:
        page.screenshot(path=Path(EVIDENCE) / (name + '.png'), animations='disabled')


def wallet(page):
    return page.evaluate('key => JSON.parse(localStorage.getItem(key)).stones', SAVE)


def install_funds(page, base):
    page.goto(base + '?preview=1')
    register_for_test(page)
    page.goto(base + 'js/model.js')
    page.evaluate("""key => {
        const state = JSON.parse(localStorage.getItem(key));
        state.stones = 50000;
        state.tickets = 1;
        localStorage.setItem(key, JSON.stringify(state));
    }""", SAVE)
    page.goto(base + '?preview=1')
    page.locator('#entry-go').click()
    page.locator('#game-dock [data-destination=draw]').click()
    page.evaluate('Math.random = () => 0.30')


MEASURE = """(el, card) => {
        if (!el.isConnected) return null;
        const r = el.getBoundingClientRect();
        const margin = 1;
        let left = 0, right = innerWidth, top = 0, bottom = innerHeight;
        for (let a = el.parentElement; a; a = a.parentElement) {
            const style = getComputedStyle(a), ar = a.getBoundingClientRect();
            if (/(auto|scroll|hidden|clip)/.test(style.overflowX)) {
                left = Math.max(left, ar.left); right = Math.min(right, ar.right);
            }
            if (/(auto|scroll|hidden|clip)/.test(style.overflowY)) {
                top = Math.max(top, ar.top); bottom = Math.min(bottom, ar.bottom);
            }
            // A modal is painted in the top layer outside ancestor clipping.
            if (a.matches(':modal')) break;
        }
        const point = document.elementFromPoint(r.x + r.width*.5, r.y + r.height*.53);
        const hit = !!point && (el.contains(point) || (card && el.closest('.journal-slot')?.contains(point)));
        return {x:r.x, y:r.y, w:r.width, h:r.height, bottom:r.bottom, clipped:
            r.left < left-margin || r.right>right+margin || r.top<top-margin || r.bottom>bottom+margin, hit};
    }"""


def measurable(locator, label, card=False):
    """Playwright clicks can silently scroll. Check the visible area and hit target first."""
    box = locator.evaluate(MEASURE, card)
    if box is None:
        # A completed purchase can replace this control during the first repaint.
        expect(locator).to_be_visible()
        box = locator.evaluate(MEASURE, card)
    assert box is not None and box['w'] > 0 and box['h'] > 0 and not box['clipped'] and box['hit'], (label, box)
    return box


def check_portrait_frame(surface, label):
    geom = surface.evaluate("""el => {
      const r = el.getBoundingClientRect(), f = document.body.getBoundingClientRect();
      return {left:r.left, right:r.right, top:r.top, bottom:r.bottom,
              frameLeft:f.left, frameRight:f.right, frameTop:f.top, frameBottom:f.bottom,
              frameWidth:f.width, frameHeight:f.height, viewportWidth:innerWidth, viewportHeight:innerHeight};
    }""")
    assert geom['frameWidth'] <= geom['frameHeight'] + 1, (label, geom)
    assert abs(geom['frameLeft'] + geom['frameRight'] - geom['viewportWidth']) <= 2, (label, geom)
    assert geom['frameTop'] >= -1 and geom['frameBottom'] <= geom['viewportHeight'] + 1, (label, geom)
    assert geom['left'] >= geom['frameLeft'] - 1 and geom['right'] <= geom['frameRight'] + 1, (label, geom)
    assert geom['top'] >= geom['frameTop'] - 1 and geom['bottom'] <= geom['frameBottom'] + 1, (label, geom)


def check_repeat(surface, label):
    measurements = []
    for count in (1, 10):
        button = surface.locator(f'[data-repeat-count="{count}"]')
        expect(button).to_have_count(1)
        measurements.append(measurable(button, f'{label} repeat {count}'))
    return measurements


def check_ten(surface, label):
    slots = surface.locator('.journal-grid > .journal-slot')
    expect(slots).to_have_count(10)
    # Field progress can repaint an open panel. Inspect all cards in the same browser task.
    report = surface.evaluate("""root => {
        const measure = """ + MEASURE + """;
        return [...root.querySelectorAll('.journal-grid > .journal-slot')].map(slot => {
            const tile = slot.querySelector('.journal-tile');
            const card = tile.getBoundingClientRect();
            const labels = ['.journal-mini-name', '.journal-mini-status', '.journal-mini-tier'].map(selector => {
                const el = tile.querySelector(selector);
                if (!el) return {selector};
                const r = el.getBoundingClientRect();
                const hit = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                return {selector, card:card.toJSON(), rect:r.toJSON(), name:tile.innerText, text:el.textContent.trim(), readable:parseFloat(getComputedStyle(el).fontSize),
                    inside:r.left>=card.left-1 && r.right<=card.right+1 && r.top>=card.top-1 && r.bottom<=card.bottom+1,
                    hit:tile.contains(hit)};
            });
            return {box:measure(tile,true), labels};
        });
    }""")
    assert len(report) == 10, (label, len(report))
    positions = []
    for number, item in enumerate(report, 1):
        box = item['box']
        assert box['w'] > 0 and box['h'] > 0 and not box['clipped'] and box['hit'], (label, number, box)
        for detail in item['labels']:
            assert detail.get('text') and detail['inside'] and detail['hit'] and detail['readable'] >= 8, (
                label, number, detail)
        positions.append(box)
    assert len({round(p['x']) for p in positions}) == 2, (label, 'portrait columns')
    assert len({round(p['y']) for p in positions}) == 5, (label, 'portrait rows')
    return positions


def check_rarity_art(surface, width, seen):
    for tile in surface.locator('.journal-grid .recruit-framed[data-rarity]').all():
        rarity = tile.get_attribute('data-rarity')
        if rarity in seen:
            continue
        badge = tile.locator('.recruit-rank')
        expect(badge).to_have_count(1)
        expect(badge).to_be_visible()
        styles = tile.evaluate("""element => {
            const parts = [element,...element.querySelectorAll('*')], values=[];
            for(const p of parts){
                if(p.src) values.push(p.src);
                for(const pseudo of [null,'::before','::after']){
                    const css=getComputedStyle(p,pseudo);
                    values.push(css.borderImageSource,css.backgroundImage,css.maskImage);
                }
            }
            return values.join(' ');
        }""")
        key = rarity.lower()
        assert 'frame-'+key+'.svg' in styles and 'crest-'+key+'.svg' in styles, (width, rarity, styles)
        seen.add(rarity)
        if EVIDENCE and width == 390:
            tile.screenshot(path=Path(EVIDENCE)/f'rarity-{rarity}.png')


def opened_journal(page, count):
    journal = page.locator('.summon-journal:modal')
    expect(journal).to_be_visible()
    if count == 10:
        skip = journal.locator('.journal-foot').get_by_role('button',name='看全部',exact=True)
        if skip.is_visible():
            skip.click()
        expect(journal.locator('.journal-grid .journal-tile')).to_have_count(10)
    return journal


def pool_button(panel, pool, count):
    selector = f'[data-stone-draw="{count}"]' if pool == 'draw' else (
        f'[data-banner-kind="{pool}"][data-banner-count="{count}"]')
    return panel.locator(selector).first


def finish(page):
    journal = page.locator('.summon-journal:modal')
    journal.get_by_role('button', name='完成', exact=True).click()
    expect(journal).to_have_count(0)


def run_case(page, size):
    width, height = size
    panel = page.locator('#panel:modal')
    geometry = []
    seen_rarities = set()
    assert panel.locator('.atlas-tabs [data-open]').evaluate_all(
        'tabs=>tabs.map(t=>t.dataset.open)'
    ) == list(POOLS)
    for pool in POOLS:
        tab = panel.locator(f'.atlas-tabs [data-open="{pool}"]').first
        tab.click()
        if pool == 'draw':
            panel.locator('[data-pool-currency="stone"]').click()
        first, ten = pool_button(panel, pool, 1), pool_button(panel, pool, 10)
        check_portrait_frame(panel, f'{size} {pool} purchase')
        initial = [measurable(first, f'{size} {pool} initial one'),
                   measurable(ten, f'{size} {pool} initial ten')]
        if pool == 'featured':
            capture(page, f'{width}x{height}-pool')
        before = wallet(page)
        if pool == 'draw':
            page.evaluate('() => {const rolls=[.15,0,.65,0,.9,0,.97,0,.995,0];let i=0;Math.random=()=>rolls[i++ % rolls.length];}')
        elif pool == 'featured':
            page.evaluate('Math.random=()=>.999')
        ten.click()
        journal = opened_journal(page, 10)
        assert wallet(page) == before - 1600, (size, pool, 'ten wallet')
        check_portrait_frame(journal, f'{size} {pool} journal')
        positions = check_ten(journal, f'{size} {pool} journal')
        if pool == 'draw':
            original = journal.locator('.journal-tile-art').first
            original.click()
            viewer = page.locator('#card-viewer:modal')
            expect(viewer).to_be_visible()
            check_portrait_frame(viewer, f'{size} original card art')
            art = viewer.locator('[data-art-image]')
            expect(art).to_be_visible()
            src=art.get_attribute('src')
            with Image.open(Path(__file__).resolve().parents[1]/src) as card:
                assert art.evaluate('image=>[image.naturalWidth,image.naturalHeight]')==list(card.size)
            if size == (390, 844):
                for rotated_width, rotated_height in ((844,390),(390,844)):
                    page.set_viewport_size({'width':rotated_width,'height':rotated_height})
                    page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))')
                    check_portrait_frame(viewer, f'{rotated_width}x{rotated_height} rotated card art')
                    expect(art).to_be_visible()
            page.keyboard.press('Escape')
            expect(original).to_be_focused()
        check_rarity_art(journal, width, seen_rarities)
        actions = check_repeat(journal, f'{size} {pool} journal')
        assert min(a['y'] for a in actions) >= max(p['bottom'] for p in positions) - 1, (size,pool,'actions cover cards')
        assert not page.locator('#card-viewer[open]').count()
        if width in (320,390,667) or pool == 'draw':
            capture(page, f'{width}x{height}-{pool}-ten')
        finish(page)
        result = panel.locator('.result-landing')
        expect(result).to_be_visible()
        check_portrait_frame(panel, f'{size} {pool} settled result')
        check_ten(result, f'{size} {pool} finished')
        final_actions = check_repeat(result, f'{size} {pool} finished')
        if pool == 'draw':
            capture(page,f'{width}x{height}-finished')
        elif pool == 'featured' and width == 320:
            capture(page,'320x568-featured-finished')
        # This is a new purchase. The separate 30 ms double-tap cases exercise the 500 ms guard.
        page.wait_for_timeout(550)
        result.locator('[data-repeat-count="1"]').click()
        single = opened_journal(page, 1)
        check_portrait_frame(single, f'{size} {pool} single')
        check_repeat(single, f'{size} {pool} single')
        assert wallet(page) == before - 1760, (size,pool,'single wallet')
        if pool == 'featured' and width == 390:
            capture(page,'390x844-featured-single')
        finish(page)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), size
        geometry.append({
            'pool': pool, 'visible_cards': len(positions),
            'initial_button_bottoms': [round(button['bottom']) for button in initial],
            'journal_button_bottoms': [round(button['bottom']) for button in actions],
            'finished_button_bottoms': [round(button['bottom']) for button in final_actions],
        })
    assert seen_rarities == {'N','R','SR','SSR','UR','RAINBOW'}, (size, seen_rarities)
    panel.locator('.panel-dock [data-destination=expeditions]').click()
    expect(panel.locator('[data-side-start]').first).to_be_visible()
    panel.locator('.panel-dock [data-destination=draw]').click()
    expect(panel.locator('.atlas-tabs')).to_be_visible()
    return geometry


def main():
    if EVIDENCE:
        Path(EVIDENCE).mkdir(parents=True, exist_ok=True)
    repo = Path(__file__).resolve().parents[2]
    handler = partial(Quiet, directory=str(repo))
    report = []
    with ThreadingHTTPServer(('127.0.0.1',0), handler) as server, sync_playwright() as api:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        browser = api.chromium.launch(executable_path=which('chromium'))
        try:
            base=f'http://127.0.0.1:{server.server_port}/04_idle_party/'
            for width,height in SIZES:
                context=browser.new_context(viewport={'width':width,'height':height}, is_mobile=width<800,
                    has_touch=width<800, device_scale_factor=1, reduced_motion='reduce', locale='zh-TW')
                try:
                    page=context.new_page()
                    page.clock.set_fixed_time('2026-12-21T04:00:00Z')
                    page.set_default_timeout(8000)
                    errors=[]
                    page.on('pageerror', lambda error: errors.append(str(error)))
                    isolate_device_endpoints(page)
                    if width < 800 and width > height:
                        page.goto(base + '?preview=1')
                        expect(page.locator('#portrait-lock:modal')).to_be_visible()
                        capture(page, f'{width}x{height}-orientation-lock')
                        page.set_viewport_size({'width':height,'height':width})
                        expect(page.locator('#portrait-lock:modal')).to_have_count(0)
                        report.append({'width':width,'height':height,'guard':'rotate-to-portrait'})
                        print(f'PASS {width}x{height}: landscape guard clears on rotation',flush=True)
                    else:
                        install_funds(page,base)
                        report.append({'width':width,'height':height,'pools':run_case(page,(width,height))})
                        print(f'PASS {width}x{height}: three pools, both actions and ten visible results',flush=True)
                    assert not errors,errors
                finally:
                    context.close()
        finally:
            browser.close()
            server.shutdown()
            thread.join()
    if EVIDENCE:
        (Path(EVIDENCE)/'layout.json').write_text(json.dumps(report,indent=2)+'\n')


if __name__ == '__main__':
    main()
