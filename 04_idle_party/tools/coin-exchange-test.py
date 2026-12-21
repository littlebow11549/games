"""Check the shop flow with local-only accounts and the independent review wallet."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from registration_fixture import isolate_device_endpoints, register_for_test

GAME = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):
        pass


def check(browser, url, width, height):
    ctx = browser.new_context(viewport=dict(width=width,height=height),has_touch=width<600,
                              is_mobile=width<600,reduced_motion='reduce')
    ctx.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.abort())
    page = ctx.new_page()
    errors = []
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    isolate_device_endpoints(page)
    page.goto(url+'?dev=all&screen=shop')
    register_for_test(page)
    panel = page.locator('#panel[data-screen="shop"]')
    form = panel.locator('.coin-exchange')
    amount = form.locator('input')
    submit = form.locator('[type=submit]')
    dialog = page.locator('#transaction-confirm')
    wallet = panel.locator('.stone-wallet strong')
    def snap(name):
        if getenv('COIN_EVIDENCE'):
            page.screenshot(path=Path(getenv('COIN_EVIDENCE'))/f'{width}-{name}.png')
    expect(submit).to_be_disabled()
    panel.locator('[data-pack="chest"]').click()
    panel.locator('[data-confirm-pack="chest"]').click()
    expect(wallet).to_have_text('1,600')
    coins = int(form.locator('[data-coin-balance]').inner_text().replace(',',''))
    for value in ['', '0', '-1', '1.5', '1e2', '1601']:
        amount.fill(value)
        expect(submit).to_be_disabled()
    form.locator('[data-coin-preset="1000"]').click()
    expect(amount).to_have_value('1000')
    expect(submit).to_have_text('兌換 10,000 金幣')
    assert form.evaluate("""f=>f.scrollWidth<=f.clientWidth+1 &&
        [...f.querySelectorAll('button,input')].every(b=>b.getBoundingClientRect().height>=44)""")
    assert form.locator('[data-coin-preset]').evaluate_all('''buttons=>buttons.every(b=>{
        const range=document.createRange();
        range.selectNodeContents(b);
        return range.getClientRects().length===1 && b.scrollWidth<=b.clientWidth+1;
    })''')
    submit.click()
    expect(dialog.locator('[data-confirm-balance]')).to_have_text('600 星石')
    dialog.get_by_role('button',name='取消').click()
    expect(submit).to_be_focused()
    expect(wallet).to_have_text('1,600')
    expect(form.locator('[data-coin-balance]')).to_have_text(f'{coins:,}')
    amount.fill('37')
    submit.click()
    expect(dialog.locator('[data-confirm-balance]')).to_have_text('1,563 星石')
    expect(dialog.locator('[data-confirm-outcome]')).to_have_text(f'金幣餘額 {coins:,} → {coins+370:,}')
    snap('確認')
    dialog.locator('[data-confirm-action]').evaluate('b=>{b.click();b.click()}')
    expect(panel.locator('.shop-receipt')).to_contain_text('已使用 37 星石，獲得 370 金幣')
    expect(wallet).to_have_text('1,563')
    expect(form.locator('[data-coin-balance]')).to_have_text(f'{coins+370:,}')
    snap('完成')
    page.reload()
    expect(wallet).to_have_text('1,563')
    expect(form.locator('[data-coin-balance]')).to_have_text(f'{coins+370:,}')
    amount.fill('1563')
    submit.click()
    dialog.locator('[data-confirm-action]').click()
    expect(wallet).to_have_text('0')
    expect(form.locator('[data-coin-balance]')).to_have_text(f'{coins+16000:,}')
    expect(submit).to_be_disabled()
    assert not errors, errors
    ctx.close()
    print('PASS', width, height, 'manual entry, preset, cancel, double confirm, reload, exact spend')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=GAME)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=which('chromium'))
                for width,height in [(390,844),(320,568),(1366,900)]:
                    check(browser,f'http://127.0.0.1:{server.server_port}/',width,height)
                browser.close()
        finally:
            server.shutdown()
