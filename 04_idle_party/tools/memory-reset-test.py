"""WO36: R6 memory reset in a browser. Every request is local or intercepted.

Default runs exercise both a loopback site and the Pages/CORS URL shape with the
isolated account fixture and a temporary SQLite archive. Set R6_WORKER_CHECKOUT
for an additional run against the actual account Worker with its in-memory D1.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import http.client
import json
import os
from pathlib import Path
from runpy import run_path
from shutil import which
import sqlite3
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlsplit
from uuid import UUID, uuid4

from playwright.sync_api import expect, sync_playwright
from registration_fixture import isolate_device_endpoints, register_for_test

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE.parent / 'server'))
import memory_archives

PAGES = 'https://littlebow11549.github.io'
REGISTRY = 'https://star-journey-device-registry.inwarddrive32.chatgpt.site'
GAME = '/04_idle_party/'
FAKE_ID = 'gh_' + 'c' * 64
DIALOG = '#memory-reset-dialog'


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def stored(page, key):
    return page.evaluate('k=>JSON.parse(localStorage.getItem(k))', key)


def station(page):
    page.locator('#dismiss').click()
    page.locator('.station-trigger').click()
    page.locator('#open-memory-reset').click()
    expect(page.locator(DIALOG)).to_be_visible()


def exercise(browser, site, archive_path, *, pages=False, worker_port=None):
    site_origin = PAGES if pages else site
    game = site_origin + (('/games' + GAME) if pages else GAME)
    api_origin = REGISTRY if pages else site
    ctx = browser.new_context(viewport={'width':320,'height':568}, locale='zh-TW', service_workers='block')

    def isolate(route):
        url = urlsplit(route.request.url)
        if pages and ('https://' + url.netloc == PAGES) and url.path.startswith('/games' + GAME):
            local = (ROOT / url.path.removeprefix('/games/')).resolve()
            if local.is_dir():
                local = local / 'index.html'
            if local.is_relative_to(HERE.parent) and local.is_file():
                return route.fulfill(path=local)
        if not pages and url.hostname == '127.0.0.1' and 'http://' + url.netloc == site:
            return route.continue_()
        return route.abort()

    # Install the deny-by-default route first: Playwright tries specific fixtures first.
    ctx.route('**/*', isolate)
    page = ctx.new_page()
    if not worker_port:
        isolate_device_endpoints(page)
    token, sent = [], []
    def observe(request):
        if request.url == api_origin + '/player/v1/accounts/register' and request.method == 'POST':
            token.append(request.headers['authorization'])
    ctx.on('request', observe)

    def archive(route):
        assert route.request.url == api_origin + memory_archives.ROUTE
        cors = {'Access-Control-Allow-Origin':site_origin,'Access-Control-Allow-Methods':'POST,OPTIONS',
                'Access-Control-Allow-Headers':'Content-Type,Authorization,X-Journey-Season'}
        if route.request.method == 'OPTIONS':
            return route.fulfill(status=204, headers=cors)
        assert route.request.method == 'POST' and route.request.headers['x-journey-season'] == 'r6'
        assert route.request.headers['authorization'] == token[0]
        record = route.request.post_data_json
        assert set(record) == {'request_id','snapshot'} and UUID(record['request_id']).version == 4
        data = record['snapshot']
        assert data['deviceUid'] == uid and data['season'] == 'r6'
        assert 'deviceKey' not in json.dumps(record) and token[0][7:] not in json.dumps(record)
        if worker_port:
            # Only this loopback test server can receive the fixture credential.
            conn = http.client.HTTPConnection('127.0.0.1',worker_port,timeout=10)
            try:
                conn.request('POST',memory_archives.ROUTE,json.dumps(record),{
                    'X-Journey-Season':'r6','Authorization':token[0],'Content-Type':'application/json'})
                response = conn.getresponse()
                status, receipt = response.status, json.loads(response.read())
            finally:
                conn.close()
        else:
            receipt = memory_archives.store(archive_path,uid,record,token[0][7:])
            status = 200 if receipt['duplicate'] else 201
        assert status == (200 if sent else 201), (status,receipt.get('error_code'))
        sent.append(record)
        if len(sent) == 1:
            return route.abort('failed')  # Server committed, browser lost the receipt.
        if len(sent) == 2:
            receipt = {**receipt,'public_uid':'SJ-0000000000000000'}
        return route.fulfill(status=status,json=receipt,headers=cors)

    ctx.route('**/player/v1/me/memory-archives',archive)
    try:
        page.goto(game+'?screen=daily')
        if worker_port:
            page.locator('#device-register').click()
            page.locator('#account-continue').click()
        else:
            register_for_test(page)
        page.locator('[data-claim-daily]').click()
        uid = page.locator('#station-public-uid').input_value()
        assert len(token) == 1 and token[0].startswith('Bearer ')
        key = 'idle_party.save.season-r6.v1.' + uid
        pending_key = key + '.archive-pending'
        # Seed the real R6 cache format while the page has released its writer lock.
        page.goto(game+'js/card-art.js')
        old = page.evaluate('''([key,id])=>{
          const c=JSON.parse(localStorage[key]);
          Object.assign(c.snapshot,{stones:1400,coins:703,tickets:5,bestDistance:145,stage:2,
            drawHistory:[{id:'runner-sr'}],deviceCredits:{publicUid:c.snapshot.deviceUid,serviceVersion:4,
            serviceCount:4,serviceStones:500,githubIds:[id],githubStones:900,recent:[]}});
          c.serial++;c.dirty=true;localStorage[key]=JSON.stringify(c);
          for(const suffix of ['.guide','.hint','.roster','.target']) localStorage[key+suffix]='on';
          localStorage['another-game.save']='untouched';localStorage['idle_party.save.preview.season-r3.v1']='preview';
          return c.snapshot;
        }''',[key,FAKE_ID])
        assert old['dailyRewards']['count']==1 and len(old['starterIds'])==5
        page.goto(game+'?screen=daily')
        station(page)
        page.locator('#memory-reset-cancel').click()
        page.locator('#open-memory-reset').click()
        page.locator('#memory-reset-next').click()
        page.keyboard.press('Escape')
        expect(page.locator(DIALOG)).to_be_hidden()
        assert not sent and stored(page,pending_key) is None and stored(page,key)['snapshot']['stones']==1400
        page.locator('#open-memory-reset').click()
        page.locator('#memory-reset-next').click()
        page.locator('#memory-reset-confirm').click()
        expect(page.locator('#memory-reset-status')).to_contain_text('仍保留')
        pending=stored(page,pending_key)
        assert len(sent)==1 and pending['snapshot']==sent[0]['snapshot'] and pending['request_id']==sent[0]['request_id']
        checkpoint = pending['checkpoint']
        assert checkpoint['epoch']>=1 and checkpoint['version']==stored(page,key)['version']
        if pages:
            standby=ctx.new_page();standby.goto(game)
            page.goto(game+'js/card-art.js');page.close();page=standby
        else:
            page.reload()
        expect(page.locator('#memory-reset-confirm')).to_contain_text('重試')
        page.locator('#memory-reset-confirm').click()
        expect(page.locator('#memory-reset-status')).to_contain_text('回執')
        assert len(sent)==2 and stored(page,key)['snapshot']['tickets']==5
        # Failure to persist the R6 applying marker must keep both the archive and progress recoverable.
        if not pages:
            page.evaluate('''()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
              if(k.endsWith('.archive-pending')&&JSON.parse(v).applying){Storage.prototype.setItem=original;
                throw new DOMException('full','QuotaExceededError');}return original.call(this,k,v);};}''')
            page.locator('#memory-reset-confirm').click()
            expect(page.locator('#memory-reset-status')).to_contain_text('空間不足')
            assert stored(page,key)['snapshot']['stones']==1400 and not stored(page,pending_key).get('applying')
        page.locator('#memory-reset-confirm').click()
        expect(page.locator('#entry-memory-reset-status')).to_be_visible(timeout=12000)
        assert len(sent)==(3 if pages else 4) and all(record==sent[0] for record in sent)
        request_id = sent[0]['request_id']
        assert page.locator('#station-public-uid').input_value()==uid and stored(page,pending_key) is None
        assert page.evaluate("([k])=>localStorage.getItem(k+'.target')===null && localStorage['another-game.save']==='untouched' && localStorage['idle_party.save.preview.season-r3.v1']==='preview'",[key])
        expected_floor={'serviceVersion':4,'githubIds':[FAKE_ID]}
        def check_fresh(s):
            assert s['season']=='r6' and s['deviceUid']==uid and s['memoryResetId']==request_id
            assert s['stones']==s['coins']==s['tickets']==s['bestDistance']==0 and s['stage']==1
            assert s['drawHistory']==[] and not s.get('dailyRewards') and not s.get('deviceCredits')
            assert s['starterIds']==old['starterIds'] and s['creditFloor']==expected_floor
        check_fresh(stored(page,key)['snapshot'])
        # Verify the authoritative save independently, then attempt a stale writer CAS.
        cloud = page.evaluate('''async ([origin,auth,old,cp,id])=>{
          const headers={Authorization:auth,'X-Journey-Season':'r6','Content-Type':'application/json'};
          const endpoint=origin+'/player/v1/me/save';
          const stale=await fetch(endpoint,{method:'PUT',headers,body:JSON.stringify({request_id:id,
            writer_epoch:cp.epoch,version:cp.version,snapshot:{...old,cloudWriteId:id}})});
          const remote=await (await fetch(endpoint,{headers})).json();return [stale.status,remote];
        }''',[api_origin,token[0],old,checkpoint,str(uuid4())])
        assert cloud[0]==409 and cloud[1]['version']>checkpoint['version']
        check_fresh(cloud[1]['snapshot'])
        # Simulate a stale cache from a suspended page. Opening reads D1's newer version.
        page.goto(game+'js/card-art.js')
        page.evaluate('''([key,old,cp])=>{const c=JSON.parse(localStorage[key]);
          localStorage[key]=JSON.stringify({...c,dirty:true,version:cp.version,epoch:cp.epoch,snapshot:old});}''',[key,old,checkpoint])
        page.goto(game)
        page.wait_for_function('(k)=>JSON.parse(localStorage[k])?.snapshot?.memoryResetId',arg=key)
        check_fresh(stored(page,key)['snapshot'])
        result=page.evaluate('''async ([key,uid,id])=>{const s=JSON.parse(localStorage[key]).snapshot;
          const {applyDeviceCredits}=await import('./js/device-credits.js');
          const result=applyDeviceCredits(s,{publicUid:uid,github:[{id,amount:900}],credits:[{
            entry_id:'tx_'+'a'.repeat(32),grant_id:'gr_'+'b'.repeat(32),wallet_version:4,credited_stones:500}]});
          return [result.ok,result.appliedStones,s.stones];}''',[key,uid,FAKE_ID])
        assert result==[True,0,0] and len(token)==1
        if not worker_port:
            with sqlite3.connect(archive_path) as db:
                rows=db.execute('SELECT request_id,snapshot FROM archives WHERE public_uid=?',(uid,)).fetchall()
            assert len(rows)==1 and rows[0][0]==request_id and json.loads(rows[0][1])==sent[0]['snapshot']
        print('PASS R6 memory reset:', 'real Worker + D1' if worker_port else 'isolated Pages' if pages else 'loopback + private SQLite',flush=True)
    finally:
        ctx.close()


if __name__=='__main__':
    with TemporaryDirectory() as tmp, ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT)) as web:
        Thread(target=web.serve_forever,daemon=True).start()
        try:
            archive = memory_archives.initialize(Path(tmp)/'test-ledger')
            with sync_playwright() as pw, pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which('chromium')) as browser:
                origin=f'http://127.0.0.1:{web.server_port}'
                exercise(browser,origin,archive)
                exercise(browser,origin,archive,pages=True)
                if checkout:=os.getenv('R6_WORKER_CHECKOUT'):
                    with run_path(str(HERE/'r4-account-e2e.py'))['server'](checkout) as (port,url):
                        exercise(browser,url.split(GAME)[0],None,worker_port=port)
        finally:
            web.shutdown()
