"""Exercise WO36 against isolated browser identities and intercepted player services."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import json
import os
import sqlite3
import sys
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from uuid import UUID
from playwright.sync_api import sync_playwright, expect
from registration_fixture import isolate_device_endpoints

ROOT = Path(__file__).resolve().parents[2]
SAVE = 'idle_party.save.season-r3.v1'
UID = '#station-public-uid'
PANEL = '#memory-reset-dialog'
FAKE_ID = 'gh_' + 'c' * 64


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def stored(page, key):
    return page.evaluate('k => localStorage.getItem(k)', key)


def station(page):
    page.locator('#dismiss').click()
    expect(page.locator('#panel')).to_be_hidden()
    page.locator('.station-trigger').click()
    page.locator('#open-memory-reset').click()
    expect(page.locator(PANEL)).to_be_visible()


def confirm(page):
    page.locator('#memory-reset-next').click()
    page.locator('#memory-reset-confirm').click()


def exercise(browser, url, pages=False):
    ctx = browser.new_context(viewport={'width':320,'height':568}, locale='zh-TW')
    if pages:
        def static(route):
            target = (ROOT/urlsplit(route.request.url).path.lstrip('/')).resolve()
            if target.is_dir():
                target = target/'index.html'
            if target.is_relative_to(ROOT/'04_idle_party') and target.is_file():
                return route.fulfill(path=target)
            return route.abort()
        ctx.route('https://synthetic-test.github.io/**',static)
    main = ctx.new_page()
    isolate_device_endpoints(main)
    ctx.route('**/player/v1/status', lambda r: r.fulfill(json={'service':'star-journey-player','version':1}))
    ctx.route('**/player/v1/device/register', lambda r: r.fulfill(json={'public_uid':r.request.post_data_json['public_uid']}))
    ctx.route('**/player/v1/me/credits?*', lambda r: r.fulfill(json={'public_uid':uid,'credits':[],'has_more':False}))
    sent = []

    def archive(route):
        endpoint='https://star-journey-device-registry.inwarddrive32.chatgpt.site' if pages else url.split('/04_idle_party')[0]
        assert route.request.url == endpoint+'/player/v1/me/memory-archives'
        cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST,OPTIONS',
              'Access-Control-Allow-Headers':'Content-Type,Authorization'}
        if route.request.method=='OPTIONS':
            return route.fulfill(status=204, headers=cors)
        record = route.request.post_data_json
        assert set(record) == {'request_id','snapshot'} and UUID(record['request_id']).version == 4
        assert record['snapshot']['deviceUid'] == uid and 'deviceKey' not in json.dumps(record)
        assert route.request.headers['authorization'].startswith('Bearer ')
        assert route.request.headers['authorization'][7:] not in json.dumps(record)
        sent.append(record)
        if len(sent) == 1:
            return route.abort('failed')  # The server may already have accepted this request.
        receipt = {'public_uid':uid,'request_id':record['request_id'],'archived_at':'2026-12-17T00:00:00Z',
                   'expires_at':'2027-01-17T00:00:00Z','duplicate':True}
        if len(sent) == 2:
            receipt['public_uid'] = 'SJ-0000000000000000'
        return route.fulfill(status=200,json=receipt,headers=cors)

    ctx.route('**/player/v1/me/memory-archives', archive)
    uid = ''
    main.goto(url+'?screen=daily')
    main.locator('#device-register').click()
    expect(main.locator('#device-enrollment')).to_be_hidden()
    uid = main.locator(UID).input_value()
    main.locator('[data-claim-daily]').click()
    # Seed a richer old game while no session holds a writer lock on this page.
    main.goto(url+'js/card-art.js')
    before = main.evaluate("""([key,uid,gid]) => {
      const old=JSON.parse(localStorage.getItem(key));
      Object.assign(old,{stones:1400,coins:703,tickets:5,bestDistance:145,stage:2,
        drawHistory:[{id:'runner-sr'}],deviceCredits:{publicUid:uid,serviceVersion:4,
        serviceCount:4,serviceStones:500,githubIds:[gid],githubStones:900,recent:[]}});
      localStorage.setItem(key,JSON.stringify(old));
      for(const k of ['idle_party.guide.season-r3.v1','idle_party.hint.season-r3.v1','idle_party.ui.featuredTarget.normal'])
        localStorage.setItem(k,'yes');
      localStorage.setItem('another-game.save','untouched');
      localStorage.setItem('idle_party.save.preview.season-r3.v1','preview');
      return JSON.stringify(old);
    }""",[SAVE,uid,FAKE_ID])
    main.goto(url+'?screen=daily')
    station(main)
    main.locator('#memory-reset-cancel').click()
    assert not sent and json.loads(stored(main,SAVE))['stones'] == 1400
    main.locator('#open-memory-reset').click()
    main.locator('#memory-reset-next').click()
    main.keyboard.press('Escape')
    expect(main.locator(PANEL)).to_be_hidden()
    assert not sent and stored(main,SAVE+'.archive-pending') is None

    main.locator('#open-memory-reset').click()
    confirm(main)
    expect(main.locator('#memory-reset-status')).to_contain_text('仍保留')
    assert len(sent)==1 and json.loads(stored(main,SAVE))['coins']==703
    assert json.loads(stored(main,SAVE+'.archive-pending'))==sent[0]
    if pages:
        # A standby tab takes the writer lock and offers recovery when the first page leaves.
        standby=ctx.new_page()
        standby.goto(url)
        main.goto(url+'js/card-art.js')
        main.close()
        main=standby
    else:
        main.reload()
    expect(main.locator('#memory-reset-confirm')).to_contain_text('重試')
    main.locator('#memory-reset-confirm').click()
    expect(main.locator('#memory-reset-status')).to_contain_text('回執')
    assert len(sent)==2 and json.loads(stored(main,SAVE))['tickets']==5
    if not pages:
        main.evaluate('''() => {
           const write=Storage.prototype.setItem;
           Storage.prototype.setItem=function(k,v){
             if(k.endsWith('.generation')) {
               Storage.prototype.setItem=write;
               throw new DOMException('full','QuotaExceededError');
             }
             return write.call(this,k,v);
           };
        }''')
        main.locator('#memory-reset-confirm').click()
        expect(main.locator('#memory-reset-status')).to_contain_text('空間不足')
        assert json.loads(stored(main,SAVE))['stones']==1400 and stored(main,SAVE+'.generation') is None
    follower=ctx.new_page()
    follower.goto(url)
    main.bring_to_front()
    main.locator('#memory-reset-confirm').click()
    expect(main.locator('#entry-memory-reset-status')).to_be_visible()
    assert len(sent)==(3 if pages else 4) and all(record==sent[0] for record in sent)
    assert sent[0]['snapshot']['drawHistory']==[{'id':'runner-sr'}]
    assert main.locator(UID).input_value()==uid
    assert stored(main,SAVE) is None and stored(main,SAVE+'.archive-pending') is None
    assert stored(main,'idle_party.ui.featuredTarget.normal') is None
    assert stored(main,'another-game.save')=='untouched' and stored(main,'idle_party.save.preview.season-r3.v1')=='preview'
    active_key=main.evaluate("async () => (await import('./js/season.js')).seasonKeys().save")
    assert active_key!=SAVE and stored(main,active_key)
    fresh=json.loads(stored(main,active_key))
    assert fresh['deviceUid']==uid and fresh['stones']==fresh['coins']==fresh['tickets']==fresh['bestDistance']==0
    assert fresh['stage']==1 and fresh['drawHistory']==[] and not fresh.get('dailyRewards')
    assert not fresh.get('deviceCredits') and fresh['creditFloor']=={'serviceVersion':4,'githubIds':[FAKE_ID]}
    # An unupdated suspended build might still write the old, hard-coded save on pagehide.
    follower.evaluate("([k,v])=>localStorage.setItem(k,v)",[SAVE,before])
    follower.close()
    main.reload()
    expect(main.locator(UID)).to_have_value(uid)
    assert json.loads(stored(main,active_key))['stones']==0
    assert stored(main,SAVE) is None
    result=main.evaluate("""async ([k,uid,id])=>{
       const next=JSON.parse(localStorage.getItem(k));
       const {applyDeviceCredits}=await import('./js/device-credits.js');
       const receipt=applyDeviceCredits(next,{publicUid:uid,github:[{id,amount:900}]});
       return [receipt.appliedStones,next.stones];
    }""",[active_key,uid,FAKE_ID])
    assert result == [0,0]
    ctx.close()


def integrated_service(browser):
    sys.path.insert(0,str(ROOT/'04_idle_party/server'))
    import grant_service
    with TemporaryDirectory() as tmp:
        ledger=Path(tmp)/'players.sqlite'
        with grant_service.server(ledger,0,[]) as service:
            Thread(target=service.serve_forever,daemon=True).start()
            ctx=browser.new_context(viewport={'width':390,'height':844},locale='zh-TW')
            try:
                page=ctx.new_page()
                isolate_device_endpoints(page)
                ctx.unroute('**/player/v1/status')
                page.goto(f'http://127.0.0.1:{service.server_port}/04_idle_party/?screen=daily')
                page.locator('#device-register').click()
                page.locator('[data-claim-daily]').click()
                uid=page.locator(UID).input_value()
                station(page)
                confirm(page)
                expect(page.locator('#entry-memory-reset-status')).to_be_visible()
                with sqlite3.connect(service.archives) as db:
                    rows=db.execute("SELECT public_uid,snapshot FROM archives").fetchall()
                assert len(rows)==1 and rows[0][0]==uid and json.loads(rows[0][1])['coins']==20
                assert page.locator(UID).input_value()==uid and page.locator('#coins').inner_text()=='0'
            finally:
                ctx.close()
                service.shutdown()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which('chromium'))
                try:
                    exercise(browser,f'http://127.0.0.1:{server.server_port}/04_idle_party/')
                    exercise(browser,'https://synthetic-test.github.io/04_idle_party/',pages=True)
                    integrated_service(browser)
                finally:
                    browser.close()
        finally:
            server.shutdown()
    print('PASS memory reset: double consent/cancel, lost and invalid receipts, durable idempotent retry, same UID, fresh progress, stale-tab fence no duplicate GM credit, simulated Pages service and real loopback ledger')
