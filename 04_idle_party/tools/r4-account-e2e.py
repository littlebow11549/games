"""Run the actual browser game and account Worker on loopback against a fresh SQLite database.

python 04_idle_party/tools/r4-account-e2e.py /path/to/account-worker
"""
import argparse
import base64
import functools
import hashlib
import http.client
import json
import os
import uuid
import secrets
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from runpy import run_path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
R3_KEY = 'idle_party.save.season-r3.v1'
REWARD = 1_000_000


def api(port, method, path, secret=None, payload=None):
    connection = http.client.HTTPConnection('127.0.0.1', port, timeout=12)
    try:
        headers = {'Content-Type': 'application/json'} if payload is not None else {}
        if secret:
            headers['Authorization'] = 'Bearer ' + secret
        connection.request(method, path, json.dumps(payload) if payload is not None else None, headers)
        response = connection.getresponse()
        return response.status, json.loads(response.read())
    finally:
        connection.close()


def account(port, key):
    status, result = api(port, 'GET', '/player/v1/me/account', key)
    assert status == 200, (status, result)
    return result


def saved(port, key):
    status, result = api(port, 'GET', '/player/v1/me/save', key)
    assert status == 200, (status, result)
    return result


@contextmanager
def server(worker_checkout):
    worker = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', str(HERE / 'r4-test-worker.mjs'), str(worker_checkout)], stdout=subprocess.PIPE, text=True)
    try:
        worker_port = int(worker.stdout.readline().strip())
        class Site(SimpleHTTPRequestHandler):
            def log_message(self, *args): pass

            def proxy(self):
                conn = http.client.HTTPConnection('127.0.0.1', worker_port, timeout=15)
                try:
                    body = self.rfile.read(int(self.headers.get('Content-Length', '0')))
                    conn.request(self.command, self.path, body or None, dict(self.headers))
                    resp = conn.getresponse()
                    self.send_response(resp.status)
                    for key, value in resp.getheaders():
                        if key.lower() not in ('transfer-encoding', 'connection', 'content-length'):
                            self.send_header(key, value)
                    data = resp.read()
                    self.send_header('Content-Length', str(len(data)))
                    self.end_headers()
                    self.wfile.write(data)
                finally:
                    conn.close()

            def do_GET(self):
                if self.path.startswith(('/player/v1/', '/v1/')):
                    self.proxy()
                else:
                    super().do_GET()

            do_POST = proxy
            do_PUT = proxy
            do_OPTIONS = proxy

        with ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Site, directory=ROOT)) as site:
            Thread(target=site.serve_forever, daemon=True).start()
            try:
                yield worker_port, f'http://127.0.0.1:{site.server_port}/04_idle_party/'
            finally:
                site.shutdown()
    finally:
        worker.terminate()
        worker.wait(timeout=5)


class Device:
    def __init__(self, browser, base):
        self.key = None
        self.register_requests = 0
        self.base = base
        self.ctx = browser.new_context(viewport={'width':390,'height':844}, service_workers='block')
        # This fixture cannot send anything, including device enrollment, to public hosts.
        origin = urlsplit(base).netloc
        self.ctx.route('**/*', lambda route: route.continue_() if urlsplit(route.request.url).netloc == origin else route.abort())
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.set_default_timeout(12000)
        self.page.on('request', self.observe)

    def observe(self, request):
        if request.url.startswith(self.base.split('/04_idle_party')[0]+'/player/v1/'):
            if urlsplit(request.url).path.endswith('/accounts/register'):
                self.register_requests += 1
            value = request.headers.get('authorization','')
            if value.startswith('Bearer '): self.key = value[7:]

    def go(self, query=''):
        self.page.goto(self.base+query)

    def close(self):
        self.ctx.close()


def eventual(page, read, check, label, timeout=20):
    until = time.monotonic() + timeout
    while time.monotonic() < until:
        value = read()
        if check(value): return value
        page.wait_for_timeout(120)
    state=value.get('snapshot') or {}
    raise AssertionError((label, {k:state.get(k) for k in ('stage','mainNodeIndex','stones','coins','phase','distance')},page.locator('#entry-screen').get_attribute('data-mode')))


def fill_ranks(port, initial):
    # First place already belongs to real browser A. Ten independent installers race.
    keys = [secrets.token_urlsafe(32) for _ in range(10)]
    def register(key):
        return api(port,'POST','/player/v1/accounts/register',key,{'season':'r4'})
    with ThreadPoolExecutor(max_workers=10) as pool:
        responses=list(pool.map(register,keys))
    assert all(s in (200,201) for s,_ in responses),[(s,r.get('error')) for s,r in responses]
    results=[account(port,key) for key in keys]
    assert len({r['public_uid'] for r in results}) == 10
    assert sorted(r['reward']['rank'] for r in results if r['reward']['rank'] is not None) == list(range(2,11))
    assert sum(r['reward']['rank'] is None for r in results)==1
    assert all(r['reward']['stones'] == (0 if r['reward']['rank'] is None else REWARD) for r in results)
    for key,data in zip(keys,results):
        assert register(key)[0] in (200,201)
        assert account(port,key)['reward'] == data['reward']
        if data['reward']['rank'] in (10,None):
            reward=data['reward']['stones']
            snapshot={**initial,'deviceUid':data['public_uid'],'stones':reward}
            body={'request_id':str(uuid.uuid4()),'writer_epoch':data['writer_epoch'],'version':0,'snapshot':snapshot}
            for _ in range(2):
                status,response=api(port,'PUT','/player/v1/me/save',key,body)
                assert status==200 and response['version']==1,(status,response.get('error_code'))
            assert saved(port,key)['snapshot']['stones']==reward
    return [(r['reward']['rank'] or 11, r['reward']['stones']) for r in results]


def run(browser, port, base):
    a, b = Device(browser,base), Device(browser,base)
    old_key=base64.urlsafe_b64encode(bytes([0x3a])*32).decode().rstrip('=')
    old_uid='SJ-'+hashlib.sha256(('star-journey:device:v1:'+old_key).encode()).hexdigest()[:16].upper()
    legacy = {'version':1,'dev':False,'deviceUid':old_uid,'stones':771,'bestDistance':600,'coins':22}
    try:
        a.go('js/card-art.js')
        a.page.evaluate('''async ([key,state,oldKey]) => {
          localStorage.setItem(key,JSON.stringify(state));
          localStorage.setItem('other-game.progress','keep');
          await new Promise((resolve,reject)=>{
            const r=indexedDB.open('idle_party.device-identities',1);
            r.onupgradeneeded=()=>r.result.createObjectStore('devices');
            r.onerror=()=>reject(r.error);r.onsuccess=()=>{
              const db=r.result, tx=db.transaction('devices','readwrite');
              tx.objectStore('devices').put({registered:true,season:'r3',publicUid:state.deviceUid,deviceKey:oldKey},'normal');
              tx.oncomplete=()=>{db.close();resolve()}; tx.onerror=()=>reject(tx.error);
            };
          });
        }''',[R3_KEY,legacy,old_key])
        for query in ('?dev=all&screen=daily','?preview=1&screen=daily'):
            scope=Device(browser,base)
            try:
                scope.go(query)
                scope.page.locator('#device-register').click()
                expect(scope.page.locator('#panel')).to_be_visible()
                assert scope.register_requests==0
            finally:
                scope.close()
        a.go('?screen=daily')
        a.page.locator('#device-register').click()
        a.page.locator('#account-continue').click()
        expect(a.page.locator('[data-claim-daily]')).to_be_enabled()
        print('PASS browser creation, returning R3 device honored the R4 enrollment gate',flush=True)
        first=account(port,a.key)
        assert first['reward']=={'rank':1,'stones':REWARD},first['reward']
        uid=first['public_uid']
        assert uid!=old_uid
        checkpoint=saved(port,a.key)['snapshot']
        assert checkpoint['stones']==REWARD and checkpoint['bestDistance']==0 and checkpoint['coins']==0
        a.page.locator('[data-claim-daily]').click()
        eventual(a.page,lambda:saved(port,a.key),lambda r:r['snapshot']['coins']==20,'daily grant not synchronized')
        a.page.locator('.panel-dock [data-destination="draw"]').click()
        a.page.locator('.atlas-tabs [data-open="featured"]').click()
        a.page.locator('[data-banner-kind="featured"][data-banner-count="1"]').click()
        eventual(a.page,lambda:saved(port,a.key),lambda r:r['snapshot']['stones']==REWARD-160,'summon spend not synchronized')
        print('PASS browser claimed daily and spent stones',flush=True)
        a.go('?screen=roster')
        drag=run_path(str(HERE/'party-drag-test.py'))['drag']
        drag(a.page,'[data-slot-select="1"]','[data-slot-select="0"]',False)
        eventual(a.page,lambda:saved(port,a.key),lambda r:r['snapshot']['party'][0]['id']=='bear','formation not synchronized')
        assert json.loads(a.page.evaluate('key=>localStorage.getItem(key)',R3_KEY))==legacy
        assert a.page.evaluate("localStorage.getItem('other-game.progress')")=='keep'
        print('PASS browser swapped the two front seats',flush=True)
        a.go()
        a.page.locator('#entry-go').click()
        eventual(a.page,lambda:saved(port,a.key),lambda r:r['snapshot'].get('mainNodeIndex',0)>=2,'first route clear not synchronized',45)
        a.page.locator('#pause').click()
        a.page.locator('[data-open="station"]').first.click()
        a.page.locator('#issue-pair-code').click()
        code_field=a.page.locator('#pair-code-value')
        expect(code_field).to_be_visible()
        code=code_field.input_value()
        assert len(''.join(c for c in code if c.isalnum()))==12
        expected=saved(port,a.key)['snapshot']
        assert expected['mainNodeIndex']>=2
        print('PASS writer synchronized formation and actual field progress',flush=True)
        b.go('?screen=daily')
        b.page.locator('#account-use-existing').click()
        b.page.locator('#account-uid').fill(uid)
        b.page.locator('#account-code').fill(code.strip())
        b.page.locator('#account-pair').click()
        b.page.locator('#account-continue').click()
        expect(b.page.locator('[data-claim-daily]')).to_be_disabled()
        paired=account(port,b.key)
        assert b.key!=a.key and paired['public_uid']==uid and paired['reward']==first['reward']
        assert paired['is_writer'] and not account(port,a.key)['is_writer']
        for field in ['stones','coins','bestDistance','mainNodeIndex','stage','owned','bannerHistory']:
            assert saved(port,b.key)['snapshot'][field]==expected[field],field
        assert [h['id'] for h in saved(port,b.key)['snapshot']['party']]==[h['id'] for h in expected['party']]
        a.go('?screen=draw')
        a.page.locator('.atlas-tabs [data-open="featured"]').click()
        expect(a.page.locator('[data-banner-kind="featured"][data-banner-count="1"]')).to_be_disabled()
        b.page.reload(); expect(b.page.locator('[data-claim-daily]')).to_be_disabled()
        assert saved(port,b.key)['snapshot']['stones']==REWARD-160
        # Return through the normal title and station as the previous writer, then hand back control.
        a.go()
        a.page.locator('#entry-go').click()
        a.page.locator('[data-open="station"]').first.click()
        a.page.locator('#account-takeover').click()
        eventual(a.page,lambda:account(port,a.key),lambda r:r['is_writer'],'original device was unable to take over')
        assert not account(port,b.key)['is_writer']
        assert saved(port,a.key)['snapshot']['stones']==REWARD-160
        print('PASS explicit takeover through the normal title and station',flush=True)
        ranks=fill_ranks(port,checkpoint)
        assert not a.errors and not b.errors,(a.errors,b.errors)
        print('PASS R3 isolation; browser A enrolls rank 1, earns daily, spends 160, changes party; B pairs and resumes; outage-free reload does not duplicate balances; first ten incl. concurrent registrations receive the founder award; rank 11 receives zero.',flush=True)
        return sorted([(1,REWARD),*ranks])
    finally:
        a.close(); b.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('worker',type=Path)
    args=parser.parse_args()
    with server(args.worker.resolve()) as (port,base), sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which('chromium'))
        try:
            ranks=run(browser,port,base)
            print('Verified rank / gifted stones:',json.dumps(ranks))
        finally:
            browser.close()
