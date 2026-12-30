"""Run on loopback with an isolated account Worker and a mobile WebKit or Chromium context."""
import argparse
from pathlib import Path
from runpy import run_path
from shutil import which
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

fixture = run_path(str(Path(__file__).with_name('r4-account-e2e.py')))


def check(browser, mobile, base):
    ctx = browser.new_context(**mobile, service_workers='block')
    origin = urlsplit(base).netloc
    ctx.route('**/*', lambda route: route.continue_()
              if urlsplit(route.request.url).netloc == origin else route.abort())
    p = ctx.new_page()
    errors = []
    p.on('pageerror',lambda err: errors.append(str(err)))
    p.set_default_timeout(12000)
    try:
        p.goto(base)
        p.locator('#device-register').tap()
        p.locator('#account-continue').tap()
        p.locator('#entry-go').tap()
        begin = p.get_by_role('button',name='帶隊出發')
        if begin.is_visible():
            begin.tap()
        expect(p.locator('#pause')).to_be_enabled()
        for selector, editable in [('#coins',False),('#trail',False),('#trail-title',False),
                                   ('#station-public-uid',True),('#pair-code-value',True)]:
            element = p.locator(selector)
            style = element.evaluate("""el => {
                const s = getComputedStyle(el);
                return s.webkitUserSelect || s.userSelect;
            }""")
            assert style == ('text' if editable else 'none'), (selector,style)
            for event in ['selectstart','contextmenu']:
                allowed = element.evaluate("""(el,type) => el.dispatchEvent(
                  new Event(type,{bubbles:true,cancelable:true}))""",event)
                assert allowed == editable, (selector,event,allowed)
        expect(p.locator('#trail')).to_have_css('touch-action','none')
        box = p.locator('#trail').bounding_box()
        p.mouse.move(box['x']+box['width']*.4,box['y']+box['height']*.58)
        p.mouse.down()
        prompt = p.locator('#transaction-confirm')
        expect(prompt).to_be_visible(timeout=7000)
        p.mouse.up()
        expect(prompt.locator('[data-confirm-title]')).to_have_text('補充星石')
        assert p.evaluate('getSelection().isCollapsed && Math.abs(visualViewport.scale - 1) < 0.01')
        prompt.locator('[value=cancel]').tap()
        expect(p.locator('#stones')).to_have_text('5,000,000')
        p.locator('.station-trigger').tap()
        field = p.locator('#station-public-uid')
        field.select_text()
        assert field.evaluate('el=>el.selectionEnd-el.selectionStart===el.value.length && el.value.length>0')
        p.locator('#station-menu [data-codex-open]').tap()
        p.locator('[data-codex-zoom]').tap()
        expect(p.locator('#card-viewer [data-art-image]')).to_be_visible()
        assert not errors,errors
        print('PASS',browser.browser_type.name, p.viewport_size, 'selection, 5s hold, account copy, art viewer')
    except Exception:
        print(errors,p.locator('body').inner_text()[:260])
        raise
    finally:
        ctx.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('worker',type=Path)
    parser.add_argument('--webkit',action='store_true')
    args=parser.parse_args()
    with fixture['server'](args.worker.resolve()) as (_,base), sync_playwright() as pw:
        browser=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if args.webkit
                 else pw.chromium.launch(executable_path=which('chromium')))
        check(browser,pw.devices['iPhone 13'],base)
        browser.close()
