"""29g-1: real game + local account Worker only. Pass the R6 Worker checkout path."""
from pathlib import Path
from runpy import run_path
from shutil import which
import secrets
import sys

from playwright.sync_api import expect, sync_playwright

fixture = run_path(str(Path(__file__).with_name('r4-account-e2e.py')))
Device, server, saved, api = (fixture[name] for name in ('Device','server','saved','api'))


def start(device):
    page = device.page
    device.go()
    page.locator('#device-register').click()
    page.locator('#account-continue').click()
    page.locator('#entry-go').click()
    begin = page.get_by_role('button',name='帶隊出發')
    if begin.is_visible():
        begin.click()
    expect(page.locator('#pause')).to_be_enabled()
    page.locator('#pause').focus()
    page.wait_for_timeout(350)


def hold(page, duration=5200, move=False):
    box = page.locator('#trail').bounding_box()
    x, y = box['x'] + box['width']*.35, box['y'] + box['height']*.58
    page.mouse.move(x,y)
    page.mouse.down()
    if move:
        page.mouse.move(x+24,y)
    page.wait_for_timeout(duration)
    page.mouse.up()


def run(browser,port,base):
    a = Device(browser,base)
    start(a)
    p = a.page
    def balance():
        return saved(port,a.key)['snapshot']['stones']
    prompt = p.locator('#transaction-confirm')
    assert balance() == 5_000_000
    hold(p, 700)
    hold(p, move=True)
    expect(prompt).not_to_be_visible()
    p.locator('#pause').focus()
    # A real touch sequence must work even while the finger is still down.
    touch = a.ctx.new_cdp_session(p)
    touch.send('Emulation.setTouchEmulationEnabled',{'enabled':True,'maxTouchPoints':2})
    touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':85,'y':225}]})
    expect(prompt).to_be_visible(timeout=6500)
    touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    touch.detach()
    expect(prompt).to_be_visible()
    expect(prompt.locator('[data-confirm-title]')).to_have_text('補充星石')
    expect(prompt.locator('[data-confirm-cost]')).to_have_text('+500,000 星石')
    expect(prompt.locator('[data-confirm-balance]')).to_have_text('5,500,000 星石')
    for width,height in [(320,568),(390,844)]:
        p.set_viewport_size({'width':width,'height':height})
        bounds = prompt.bounding_box()
        assert bounds['x']>=0 and bounds['y']>=0 and bounds['width']<=width and bounds['height']<=height
    prompt.locator('[value=cancel]').click()
    expect(prompt).not_to_have_class('ds-confirm pioneer-refill')
    expect(prompt.locator('dt').first).to_have_text('本次使用')
    assert balance() == 5_000_000
    hold(p)
    prompt.locator('[data-confirm-action]').click()
    expect(p.locator('#stones')).to_have_text('5,500,000')
    assert balance() == 5_500_000
    def fail_refill(route):
        if route.request.method=='PUT' and route.request.post_data_json.get('action')=='pioneer_refill':
            return route.fulfill(status=503,json={'error_code':'unavailable'})
        route.continue_()
    p.route('**/player/v1/me/save',fail_refill)
    hold(p)
    prompt.locator('[data-confirm-action]').click()
    expect(p.locator('#toast')).to_contain_text('未能確認')
    assert balance() == 5_500_000
    p.unroute('**/player/v1/me/save',fail_refill)
    # Drop the reply after a successful commit. The client must reconcile via GET.
    commits = []
    def lose_receipt(route):
        if route.request.method=='PUT' and route.request.post_data_json.get('action')=='pioneer_refill':
            commits.append(route.fetch().status)
            return route.abort()
        route.continue_()
    p.route('**/player/v1/me/save',lose_receipt)
    hold(p)
    prompt.locator('[data-confirm-action]').click()
    expect(p.locator('#stones')).to_have_text('6,000,000')
    assert commits == [200]
    p.unroute('**/player/v1/me/save',lose_receipt)
    p.reload()
    p.locator('#entry-go').click()
    expect(p.locator('#stones')).to_have_text('6,000,000')
    assert balance() == 6_000_000 and not a.errors, a.errors
    a.close()
    for _ in range(9):
        status,_ = api(port,'POST','/player/v1/accounts/register',secrets.token_urlsafe(32),{'season':'r6'})
        assert status == 201
    b = Device(browser,base)
    start(b)
    hold(b.page)
    expect(b.page.locator('#transaction-confirm')).not_to_be_visible()
    assert saved(port,b.key)['snapshot']['stones'] == 0 and not b.errors, b.errors
    b.close()
    print('PASS 29g-1: gesture, cancel, confirm, service failure, repeat, reload, 11th account')


if __name__=='__main__':
    with server(Path(sys.argv[1]).resolve()) as (port,base),sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        run(browser,port,base)
        browser.close()
