"""19e/15b: check the real roster, its exits, and neighbouring screens."""
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from registration_fixture import register_for_test


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, base, width, screenshot=None):
    with browser.new_context(viewport={'width': width, 'height': 844},
                             is_mobile=True, has_touch=True) as context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        local = base.split('/', 3)[:3]
        origin = '/'.join(local)
        context.route('**/*', lambda route: route.continue_() if
                      route.request.url.startswith(origin+'/') else route.abort())
        page.goto(base+'?screen=roster')
        register_for_test(page)
        panel = page.locator('#panel')
        expect(panel).to_have_attribute('data-screen', 'roster')
        expect(panel.get_by_role('heading', name='調整編隊')).to_be_visible()
        expect(panel.get_by_role('button', name='關閉', exact=True)).to_have_count(0)
        expect(panel.locator('.atlas-lead [data-view-art]')).to_be_hidden()
        expect(panel.locator('.atlas-funds')).to_be_visible()
        expect(panel.locator('[data-slot-select]')).to_have_count(4)
        expect(panel.locator('.atlas-card').first).to_be_visible()
        panel.locator('[data-slot-select="1"]').tap()
        expect(panel.locator('[data-slot-select="1"]')).to_have_attribute('aria-pressed','true')
        expect(panel.locator('.panel-dock [data-destination="roster"]')).to_have_attribute('aria-current','page')
        if screenshot:
            expect(panel.locator('.atlas-hero-art img')).to_have_js_property('complete', True)
            assert panel.locator('.atlas-hero-art img').evaluate('img => img.naturalWidth > 0')
            page.screenshot(path=screenshot)
        expect(panel.locator('.atlas-sheet [data-open="training"], .atlas-sheet [data-open="armory"]')).to_have_count(0)
        page.goto(base+'?screen=training')
        expect(panel).to_have_attribute('data-screen', 'training')
        expect(panel.locator('#dismiss')).to_be_visible()
        expect(panel.locator('.atlas-lead [data-view-art]')).to_be_visible()
        panel.locator('.panel-dock [data-destination="roster"]').tap()
        expect(panel.locator('#dismiss')).to_be_hidden()
        panel.locator('.panel-dock [data-destination="march"]').tap()
        expect(panel).to_be_hidden()
        page.locator('#game-dock [data-destination="roster"]').tap()
        expect(panel).to_be_visible()
        page.keyboard.press('Escape')
        expect(panel).to_be_hidden()
        assert not errors, errors
        print(f'PASS {width}px: roster controls, selection, training controls, dock and Escape')


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=root))
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--no-sandbox'])
        base = os.environ.get('BASE_URL', f'http://127.0.0.1:{server.server_port}/')
        for width in (320, 390):
            check(browser, base, width, sys.argv[1] if width == 390 and len(sys.argv) > 1 else None)
        browser.close()
    server.shutdown()
