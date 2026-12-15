"""Verify one clean R3 season per device and isolate game receipts from test traffic."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import json, os, re
from playwright.sync_api import sync_playwright, expect
from registration_fixture import isolate_device_endpoints

SAVE='idle_party.save.season-r3.v1'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

def storage(page, key):
    return page.evaluate("key => localStorage.getItem(key)",key)

def ready(page):
    page.locator('#device-register').click()
    expect(page.locator('#device-enrollment')).to_be_hidden()
    expect(page.locator('#station-public-uid')).to_have_value(re.compile(r'^SJ-[A-F0-9]{16}$'))
    return page.locator('#station-public-uid').input_value()

def check(browser, base):
    context=browser.new_context(viewport={'width':390,'height':844},locale='zh-TW')
    main=context.new_page();isolate_device_endpoints(main)
    main.goto(base+'js/card-art.js')
    main.evaluate("""() => {
        localStorage.setItem('idle_party.save.v1',JSON.stringify({stones:999,coins:888,savedAt:100}));
        for (const k of ['clock','guide','hint']) localStorage.setItem('idle_party.'+k+'.v1','yes');
        localStorage.setItem('idle_party.music.v1','off');localStorage.setItem('other-game.progress','keep');
    }""")
    main.goto(base+'?screen=daily')
    expect(main.locator('#device-register')).to_be_visible()
    expect(main.locator('#panel')).not_to_be_visible()
    assert storage(main,SAVE) is None
    other=context.new_page();isolate_device_endpoints(other);other.goto(base)
    expect(other.locator('#device-register')).to_be_visible()
    # Both outstanding calls start before either page has observed the other's enrollment.
    main.locator('#device-register').evaluate('b=>b.click()')
    other.locator('#device-register').evaluate('b=>b.click()')
    for page in (main,other):expect(page.locator('#station-public-uid')).to_have_value(re.compile('^SJ-'))
    uid=main.locator('#station-public-uid').input_value()
    assert other.locator('#station-public-uid').input_value()==uid
    assert json.loads(storage(main,SAVE))['deviceUid']==uid
    assert (json.loads(storage(main,SAVE))['stones'],json.loads(storage(main,SAVE))['coins'])==(0,0)
    assert all(storage(main,'idle_party.'+key+'.v1') is None for key in ['save','guide','hint','clock'])
    assert storage(main,'idle_party.music.v1')=='off' and storage(main,'other-game.progress')=='keep'
    other.close()
    expect(main.locator('#panel [data-claim-daily]')).to_be_enabled()
    main.locator('#panel [data-claim-daily]').click()
    assert json.loads(storage(main,SAVE))['coins']==20
    main.reload()
    expect(main.locator('#panel [data-claim-daily]')).to_be_disabled()
    assert main.locator('#station-public-uid').input_value()==uid
    assert json.loads(storage(main,SAVE))['coins']==20
    for query,key in [('?preview=1&screen=roster','idle_party.save.preview.season-r3.v1'),('?dev=all&screen=draw','idle_party.save.dev.season-r3.v1')]:
        main.goto(base+query)
        expect(main.locator('#device-register')).to_be_visible()
        assert storage(main,key) is None
        scoped_uid=ready(main)
        assert scoped_uid!=uid and json.loads(storage(main,key))['deviceUid']==scoped_uid
        assert json.loads(storage(main,SAVE))['coins']==20
    fresh=browser.new_context();denied=fresh.new_page();isolate_device_endpoints(denied)
    denied.goto(base+'js/card-art.js')
    denied.evaluate("localStorage.setItem('idle_party.save.v1','retain-until-ready')")
    denied.add_init_script("""(() => {const set=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){
        if(k==='idle_party.save.season-r3.v1' && !sessionStorage.getItem('permit'))throw new Error('quota');
        return set.call(this,k,v);
    };})()""")
    denied.goto(base+'?screen=shop')
    denied.locator('#device-register').click()
    expect(denied.locator('#device-enrollment [role=status]')).to_contain_text('登記尚未完成')
    assert storage(denied,'idle_party.save.v1')=='retain-until-ready' and storage(denied,SAVE) is None
    expect(denied.locator('#panel[open]')).to_have_count(0)
    denied.evaluate("sessionStorage.setItem('permit','yes')")
    new_uid=ready(denied)
    assert new_uid!=uid and storage(denied,'idle_party.save.v1') is None
    denied.reload();expect(denied.locator('#panel')).to_be_visible()
    assert denied.locator('#station-public-uid').input_value()==new_uid
    fresh.close();context.close()
    print('PASS normal/deep link, explicit registration, concurrent tabs one ID, old season reset once, preferences/other game retained, official/preview/dev isolated, quota failure and retry, second device different ID')

def unavailable_storage_check(browser, base):
    context=browser.new_context()
    page=context.new_page()
    isolate_device_endpoints(page)
    page.add_init_script('''const open=indexedDB.open.bind(indexedDB);
        indexedDB.open=(...args)=>{if(!sessionStorage.getItem('enable-idb'))throw new DOMException('Blocked','SecurityError');return open(...args)};''')
    page.goto(base+'?screen=draw')
    page.locator('#device-register').click()
    expect(page.locator('#device-enrollment [role=status]')).to_contain_text('登記尚未完成')
    assert storage(page,SAVE) is None
    expect(page.locator('#panel')).not_to_be_visible()
    page.evaluate("sessionStorage.setItem('enable-idb','yes')")
    context.set_offline(True)
    ready(page)
    expect(page.locator('#panel')).to_be_visible()
    expect(page.locator('#device-sync-status')).to_contain_text('等待同步')
    context.set_offline(False)
    expect(page.locator('#device-sync-status')).to_contain_text('已同步至登記冊')
    page.goto(base+'js/card-art.js')
    page.evaluate("localStorage.removeItem('idle_party.save.season-r3.v1')")
    page.goto(base+'?screen=draw')
    expect(page.locator('#device-register')).to_be_visible()
    page.locator('#device-register').click()
    expect(page.locator('#device-enrollment [role=status]')).to_contain_text('本季存檔無法讀取')
    assert storage(page,SAVE) is None
    context.close()
    print('PASS IndexedDB refusal cannot bypass registration, offline confirmed device can play, reconnect syncs; missing bound save never silently resets')

def registry_check(browser, base):
    context=browser.new_context(viewport={'width':390,'height':844})
    page=context.new_page()
    isolate_device_endpoints(page)
    page.add_init_script('''const now=Date.now.bind(Date);
        Date.now=()=>now() + Number(sessionStorage.getItem('test-clock-offset') || 0);''')
    posts=[]
    def stub(route):
        headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS',
                 'Access-Control-Allow-Headers':'Content-Type'}
        if route.request.method=='OPTIONS':
            return route.fulfill(status=204,headers=headers)
        assert route.request.method=='POST' and 'authorization' not in route.request.headers
        payload=route.request.post_data_json
        assert set(payload)=={'uid','proof'} and re.fullmatch(r'[a-f0-9]{64}',payload['proof'])
        assert payload['uid']=='SJ-'+payload['proof'][:16].upper()
        posts.append(payload)
        if len(posts)==1:
            return route.fulfill(status=503,headers=headers,json={'error':'temporarily offline'})
        acknowledged=len(posts)>2
        return route.fulfill(status=200,headers=headers,json={'uid':payload['uid'],'registered':acknowledged,'created':False})
    target='https://star-journey-device-registry.inwarddrive32.chatgpt.site/v1/devices'
    page.route(target,stub)
    page.goto(base)
    uid=ready(page)
    page.get_by_role('button',name='跳過引導，直接出發').click()
    page.locator('#pause').click()
    page.locator('[data-open=station]').click()
    refresh=page.locator('#refresh-device-credits')
    status=page.locator('#device-sync-status')
    def pending():
        expect(refresh).to_be_enabled()
        expect(status).to_contain_text('等待同步')
    pending()
    assert len(posts)==1 and posts[0]['uid']==uid
    refresh.click()
    pending()
    assert len(posts)==1
    page.evaluate("sessionStorage.setItem('test-clock-offset','20000')")
    refresh.click()
    pending()
    assert len(posts)==2
    page.evaluate("sessionStorage.setItem('test-clock-offset','52000')")
    refresh.click()
    expect(status).to_contain_text('已同步至登記冊')
    assert len(posts)==3 and posts[0]==posts[1]==posts[2]
    page.reload()
    expect(status).to_contain_text('已同步至登記冊')
    assert len(posts)==3 and storage(page,SAVE) is not None
    page.locator('#entry-go').click()
    page.locator('[data-open=station]').click()
    context.set_offline(True)
    refresh.click()
    expect(refresh).to_be_enabled()
    expect(status).to_contain_text('已同步至登記冊')
    context.close()
    print('PASS registry POST uses only public proof and UID, outages/invalid receipt stay pending, backoff, duplicate acknowledgement and reload/offline preserve successful registration')

if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as srv:
        Thread(target=srv.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which('chromium'))
                try:
                    url=f'http://127.0.0.1:{srv.server_port}/04_idle_party/'
                    check(browser,url)
                    registry_check(browser,url)
                    unavailable_storage_check(browser,url)
                finally:browser.close()
        finally:srv.shutdown()
