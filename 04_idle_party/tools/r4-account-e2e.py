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
REWARD = 5_000_000


def api(port, method, path, secret=None, payload=None, *, season='r6'):
    connection = http.client.HTTPConnection('127.0.0.1', port, timeout=12)
    try:
        headers = {'Content-Type': 'application/json'} if payload is not None else {}
        if season and path!='/player/v1/season':
            headers['X-Journey-Season']=season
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
        self.season_headers = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.set_default_timeout(12000)
        self.page.on('request', self.observe)

    def observe(self, request):
        if request.url.startswith(self.base.split('/04_idle_party')[0]+'/player/v1/'):
            if urlsplit(request.url).path.endswith('/accounts/register'):
                self.register_requests += 1
            if not urlsplit(request.url).path.endswith('/season') and request.method!='OPTIONS':
                self.season_headers.append((urlsplit(request.url).path,request.headers.get('x-journey-season')))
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
        return api(port,'POST','/player/v1/accounts/register',key,{'season':'r6'})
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


RETIRED_UID='SJ-5678ABCDEF005678'
RETIRED_KEY=base64.urlsafe_b64encode(bytes([0x5a])*32).decode().rstrip('=')


def verify_retirement(device,port):
    status,season=api(port,'GET','/player/v1/season',season=None)
    assert status==200 and season['season']=='r6' and season['active'] and season['rewards_claimed']==0
    for stale_header in (None,'r5'):
        status,reply=api(port,'POST','/player/v1/accounts/register',RETIRED_KEY,{'season':'r5'},season=stale_header)
        assert status==410 and reply['error_code']=='season_retired'
    status,_=api(port,'GET','/player/v1/me/save',RETIRED_KEY)
    assert status==401
    status,reply=api(port,'POST','/player/v1/accounts/register',RETIRED_KEY,{'season':'r6'})
    assert status==410 and reply['error_code']=='device_retired'
    assert api(port,'GET','/player/v1/season')[1]['rewards_claimed']==0
    # A suspended old client can leave both an R5 account cache and identity in the browser.
    # The new title must require enrollment and the first save must come from an R6 identifier.
    device.go('js/card-art.js')
    device.page.evaluate("""async ([uid,deviceKey])=>{
      const record={registered:true,season:'r5',publicUid:uid,deviceKey};
      const old=(await import('./model.js')).createState(false);
      Object.assign(old,{season:'r5',deviceUid:uid,stones:71011,stage:12,distance:1100});
      localStorage.setItem('idle_party.save.season-r5.v1.'+uid,JSON.stringify({epoch:1,version:1,serial:0,dirty:false,snapshot:old}));
      await new Promise((resolve,reject)=>{
        const r=indexedDB.open('idle_party.device-identities',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('devices');
        r.onerror=()=>reject(r.error);r.onsuccess=()=>{
          const db=r.result, tx=db.transaction('devices','readwrite');
          tx.objectStore('devices').put(record,'normal.r5');tx.oncomplete=()=>{db.close();resolve()};
          tx.onerror=()=>reject(tx.error);
        };
      });
    }""",[RETIRED_UID,RETIRED_KEY])


def verify_opening(device, cloud, *, legacy=False):
    """Compare the visible four seats and the actual five owned cards with the saved account."""
    page=device.page
    cards=page.locator('.atlas-card[data-owned="true"]')
    expect(cards).to_have_count(5)
    visible=cards.evaluate_all("(cards)=>cards.map(card=>({id:card.dataset.member,rank:card.dataset.rarity,name:card.querySelector('strong').textContent}))")
    positions=page.locator('[data-slot-select]').evaluate_all("(seats)=>seats.map(seat=>seat.dataset.member)")
    assert sorted(row['id'] for row in visible)==sorted(cloud['owned'])
    assert positions==[h['id'] for h in cloud['party']]
    assert [h['row'] for h in cloud['party']]==['front','front','back','back']
    assert len(set(cloud['owned'])-set(positions))==1
    if legacy:
        assert any(row['id']=='bear' and row['rank']=='SSR' for row in visible)
    else:
        assert len({row['name'] for row in visible})==5
        assert all(row['rank'] in ('N','R','SR') for row in visible)
        old_roles={'pot':'guard','runner':'attack','runner-sr':'attack','medic':'heal','flag':'control','nilo':'control'}
        assert {h.get('duty',old_roles.get(h['id'])) for h in cloud['party']}=={'guard','attack','heal','control'}
        assert sorted(cloud['starterIds'])==sorted(cloud['owned'])
    return sorted(cloud['owned']),positions


def pair_browser(device, uid, code):
    device.go('?screen=roster')
    device.page.locator('#account-use-existing').click()
    device.page.locator('#account-uid').fill(uid)
    device.page.locator('#account-code').fill(code)
    device.page.locator('#account-pair').click()
    device.page.locator('#account-continue').click()


def run_starters(browser, port, base):
    a,b,returning=Device(browser,base),Device(browser,base),Device(browser,base)
    try:
        verify_retirement(a,port)
        a.go('?screen=roster')
        a.page.locator('#device-register').click()
        expect(a.page.locator('#account-reward')).to_contain_text('第 1 位')
        expect(a.page.locator('#account-reward')).to_contain_text(f'{REWARD:,} 星石')
        a.page.locator('#account-continue').click()
        expect(a.page.locator('.atlas-card')).to_have_count(5)
        first=saved(port,a.key)
        uid=first['public_uid']
        state=first['snapshot']
        assert first['season']==state['season']=='r6'
        assert uid!=RETIRED_UID and first['version']>=1 and state['stones']==REWARD
        assert a.key!=RETIRED_KEY
        assert a.page.evaluate("uid=>Boolean(localStorage.getItem('idle_party.save.season-r6.v1.'+uid))",uid)
        initial=verify_opening(a,state)
        expected_ids=a.page.evaluate("""async uid=>{
          const model=await import('./js/model.js');
          return model.createAccountStart(uid).starterIds;
        }""",uid)
        assert state['starterIds']==expected_ids
        if where:=os.environ.get('STARTER_EVIDENCE'):
            out=Path(where);out.mkdir(parents=True,exist_ok=True)
            a.page.screenshot(path=out/'01-新帳號-五人編隊.png')
        a.page.reload()
        assert verify_opening(a,saved(port,a.key)['snapshot'])==initial

        a.go()
        a.page.locator('#entry-go').click()
        begin=a.page.get_by_role('button',name='帶隊出發')
        if begin.is_visible(): begin.click()
        a.page.locator('#pause').click()
        a.page.locator('.station-trigger').click()
        a.page.locator('#issue-pair-code').click()
        code_field=a.page.locator('#pair-code-value')
        expect(code_field).to_be_visible()
        pair_browser(b,uid,code_field.input_value())
        expect(b.page.locator('.atlas-card')).to_have_count(5)
        restored=saved(port,b.key)
        assert b.key!=a.key and restored['public_uid']==uid
        assert restored['is_writer'] and not account(port,a.key)['is_writer']
        assert restored['snapshot']['starterIds']==expected_ids
        assert verify_opening(b,restored['snapshot'])==initial
        b.page.reload()
        assert verify_opening(b,saved(port,b.key)['snapshot'])==initial
        if where:
            b.page.screenshot(path=out/'02-另一裝置-同一編隊.png')

        # Ordinary and featured UI rolls may give rarities excluded from the first five.
        b.page.locator('.panel-dock [data-destination="draw"]').click()
        b.page.locator('[data-pool-currency="stone"]').click()
        b.page.evaluate("Math.random=()=>0.99999")
        b.page.locator('[data-stone-draw="1"]').click()
        expect(b.page.locator('.journal-detail')).to_have_attribute('data-rarity','UR')
        b.page.locator('.summon-journal').get_by_role('button',name='完成').click()
        b.page.locator('.atlas-tabs [data-open="featured"]').click()
        b.page.locator('[data-banner-count="1"][data-banner-kind="featured"]').click()
        expect(b.page.locator('.journal-detail')).to_have_attribute('data-rarity','RAINBOW')
        b.page.locator('.summon-journal').get_by_role('button',name='完成').click()
        progressed=eventual(b.page,lambda:saved(port,b.key),lambda row:len(row['snapshot']['owned'])==7,'draws not persisted')
        assert progressed['snapshot']['starterIds']==expected_ids
        assert progressed['snapshot']['stones']==REWARD-320

        # Store an authentic pre-change v1 lineup on a separate existing R6 account.
        # Pairing a fresh browser restores its old SSR and its trained level, including data
        # from before starterIds existed. The two device contexts have independent storage.
        key=secrets.token_urlsafe(32)
        status,legacy_account=api(port,'POST','/player/v1/accounts/register',key,{'season':'r6'})
        assert status==201
        older=b.page.evaluate("""async uid=>{
          const legacy=(await import('./js/model.js')).createState(false);
          delete legacy.starterIds;
          legacy.training.bear={level:6,xp:4};
          const bear=legacy.party.find(h=>h.id==='bear');
          Object.assign(bear,{level:6,xp:4,maxHp:bear.baseHp+35,hp:bear.baseHp+35});
          return {...legacy,season:'r6',deviceUid:uid,savedAt:Date.now()};
        }""",legacy_account['public_uid'])
        for version,stones in enumerate([legacy_account['reward']['stones'],1237]):
            older['stones']=stones
            status,ack=api(port,'PUT','/player/v1/me/save',key,{'request_id':str(uuid.uuid4()),
                'version':version,'writer_epoch':legacy_account['writer_epoch'],'snapshot':older})
            assert status==200,ack
        status,invitation=api(port,'POST','/player/v1/me/pair-code',key,{})
        assert status==200
        pair_browser(returning,legacy_account['public_uid'],invitation['code'])
        expect(returning.page.locator('.atlas-card')).to_have_count(5)
        previous=saved(port,returning.key)['snapshot']
        verify_opening(returning,previous,legacy=True)
        assert previous['owned']==older['owned'] and previous['training']==older['training']
        assert previous['stones']==1237
        returning.page.reload()
        verify_opening(returning,saved(port,returning.key)['snapshot'],legacy=True)

        dev=Device(browser,base)
        try:
            dev.go('?dev=all&screen=roster')
            dev.page.locator('#device-register').click()
            catalog=dev.page.evaluate("async ()=>(await import('./js/model.js')).ROSTER.length")
            assert catalog in (13,36)
            expect(dev.page.locator('.atlas-card[data-owned="true"]')).to_have_count(catalog)
            assert dev.register_requests==0
        finally:dev.close()
        for device in (a,b,returning):
            assert device.season_headers and all(header=='r6' for _,header in device.season_headers),device.season_headers
        assert not a.errors and not b.errors and not returning.errors,(a.errors,b.errors,returning.errors)
        print(f'PASS normal R6 + Worker/SQLite: five on signup, same opening on reload and device pairing, same-season SSR save retained, fresh UR and RAINBOW recruits, {catalog} review cards.')
    finally:
        for device in (a,b,returning):device.close()


def capture_receipt(page, name):
    if where := os.environ.get('ACCOUNT_EVIDENCE'):
        out = Path(where)
        out.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=out / (name+'.png'))


def run_boundary(browser, port, base):
    # Ranks 1–9 are concurrent independent registrations. Use real first-time
    # browser entry for each side of the final-seat boundary, on a fresh DB.
    keys = [secrets.token_urlsafe(32) for _ in range(9)]
    def register(key):
        return api(port,'POST','/player/v1/accounts/register',key,{'season':'r6'})
    with ThreadPoolExecutor(max_workers=9) as pool:
        seeded = list(pool.map(register,keys))
    assert all(status==201 for status,_ in seeded)
    grants = [account(port,key)['reward'] for key in keys]
    assert sorted(r['rank'] for r in grants)==list(range(1,10))
    assert all(r['stones']==REWARD for r in grants)
    for rank, stones in [(10,REWARD),(None,0)]:
        device = Device(browser,base)
        try:
            device.go()
            device.page.locator('#device-register').click()
            receipt = device.page.locator('#account-reward')
            if rank:
                expect(receipt).to_contain_text('第 10 位')
                expect(receipt).to_contain_text(f'{REWARD:,} 星石')
            else:
                expect(receipt).to_contain_text('一般開局')
                expect(receipt).to_contain_text('0 星石')
            capture_receipt(device.page, '第十席登記' if rank else '第十一位一般登記')
            device.page.locator('#account-continue').click()
            initial = eventual(device.page,lambda:saved(port,device.key),lambda r:r.get('snapshot') is not None,'missing first save')
            assert initial['reward']=={'rank':rank,'stones':stones}
            assert initial['snapshot']['stones']==stones
            uid = initial['public_uid']
            device.page.reload()
            expect(device.page.locator('#entry-go')).to_be_enabled()
            expect(device.page.locator('#device-register')).not_to_be_visible()
            restored=saved(port,device.key)
            assert restored['public_uid']==uid and restored['snapshot']['stones']==stones
            assert account(port,device.key)['reward']==initial['reward']
            assert api(port,'GET','/player/v1/season')[1]['rewards_claimed']==10
            assert device.register_requests==1 and not device.errors
        finally:
            device.close()
    print('PASS ordinary R6 signup UI: rank 10 sees and saves 5,000,000; rank 11 sees and saves zero; reload keeps the same UID and does not register again.',flush=True)


def run_takeover(browser,port,base):
    a,b,c=[Device(browser,base) for _ in range(3)]
    def invite(device):
        page=device.page
        page.locator('.station-trigger').click()
        page.locator('#issue-pair-code').click()
        code=page.locator('#pair-code-value')
        expect(code).to_be_visible()
        return code.input_value()
    try:
        a.go()
        page=a.page
        page.locator('#device-register').click()
        page.locator('#account-continue').click()
        page.locator('#entry-go').click()
        uid=account(port,a.key)['public_uid']
        pair_browser(b,uid,invite(a))
        expect(b.page.locator('#panel')).to_be_visible()
        initial=saved(port,b.key)['snapshot']
        a.go()
        expect(page.locator('#entry-go')).to_have_text('繼續遠征')
        expect(page.locator('#entry-location')).to_contain_text('另一台會暫停')
        assert account(port,b.key)['is_writer']
        page.route('**/player/v1/me/writer',lambda route:route.abort(),times=1)
        page.locator('#entry-go').click()
        button=page.locator('#field-takeover')
        expect(page.locator('#writer-detail')).to_contain_text('同步未完成')
        expect(button).to_be_enabled()
        assert account(port,b.key)['is_writer']
        button.click()
        expect(page.locator('#writer-prompt')).to_be_hidden()
        expect(page.locator('#pause')).to_be_enabled()
        assert account(port,a.key)['is_writer'] and not account(port,b.key)['is_writer']
        current=saved(port,a.key)['snapshot']
        for key in ['deviceUid','coins','stones','starterIds','distance']:
            assert current[key]==initial[key],key
        b.go()
        expect(b.page.locator('#entry-location')).to_contain_text('另一台會暫停')
        b.page.locator('#entry-go').click()
        expect(b.page.locator('#pause')).to_be_enabled()
        assert account(port,b.key)['is_writer'] and not account(port,a.key)['is_writer']
        expect(button).to_be_visible(timeout=16000)
        for width,height in [(320,568),(390,844)]:
            page.set_viewport_size({'width':width,'height':height})
            page.wait_for_timeout(250)
            expect(button).to_be_in_viewport(ratio=1)
            if folder:=os.environ.get('TAKEOVER_EVIDENCE'):
                page.screenshot(path=Path(folder)/f'{width}-readonly.png')
        button.click()
        expect(page.locator('#pause')).to_be_enabled()
        assert account(port,a.key)['is_writer']
        print('PASS one-tap title and field A/B/A, retry and single writer',flush=True)
        old=a.key
        pair_browser(c,uid,invite(a))
        expect(c.page.locator('#panel')).to_be_visible()
        assert account(port,c.key)['is_writer'] and not account(port,b.key)['is_writer']
        assert api(port,'GET','/player/v1/me/account',old)[0]==401
        expect(page.locator('#account-login-pane')).to_be_visible(timeout=18000)
        expect(page.locator('#account-status')).to_contain_text('已登出')
        expect(page.locator('#account-uid')).to_have_value(uid)
        c.go()
        c.page.locator('#entry-go').click()
        page.locator('#account-code').fill(invite(c))
        page.locator('#account-pair').click()
        page.locator('#account-continue').click()
        assert a.key!=old and account(port,a.key)['is_writer']
        assert api(port,'GET','/player/v1/me/account',b.key)[0]==401
        assert account(port,c.key)['public_uid']==uid
        assert api(port,'GET','/player/v1/season')[1]['rewards_claimed']==1
        assert not a.errors and not b.errors and not c.errors,(a.errors,b.errors,c.errors)
        print('PASS third login retires the first even after takeover, re-pair retires second, same reward seat')
    finally:
        for device in [a,b,c]: device.close()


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
        expect(a.page.locator('#account-reward')).to_contain_text('第 1 位')
        expect(a.page.locator('#account-reward')).to_contain_text(f'{REWARD:,} 星石')
        a.page.locator('#account-continue').click()
        expect(a.page.locator('[data-claim-daily]')).to_be_enabled()
        print('PASS browser creation, returning R3 device honored the R6 enrollment gate',flush=True)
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
        trainee=checkpoint['party'][0]['id']
        coins_before=saved(port,a.key)['snapshot']['coins']
        a.go('?screen=training')
        training=a.page.locator('#panel')
        training.locator('.train-select select').select_option(trainee)
        training.locator('[data-train-request]').click()
        expect(a.page.locator('#transaction-confirm [data-confirm-cost]')).to_contain_text('15 金幣')
        a.page.locator('#transaction-confirm [data-confirm-action]').click()
        eventual(a.page,lambda:saved(port,a.key),
                 lambda r:r['snapshot']['training'].get(trainee,{}).get('level')==2 and r['snapshot']['coins']==coins_before-15,
                 'level purchase did not persist')
        capture_receipt(a.page,'指定升級雲端存檔')
        a.go('?screen=roster')
        drag=run_path(str(HERE/'party-drag-test.py'))['drag']
        drag(a.page,'[data-slot-select="1"]','[data-slot-select="0"]',False)
        eventual(a.page,lambda:saved(port,a.key),lambda r:r['snapshot']['party'][0]['id']==checkpoint['party'][1]['id'],'formation not synchronized')
        assert json.loads(a.page.evaluate('key=>localStorage.getItem(key)',R3_KEY))==legacy
        assert a.page.evaluate("localStorage.getItem('other-game.progress')")=='keep'
        print('PASS browser swapped the two front seats',flush=True)
        a.go()
        a.page.locator('#entry-go').click()
        eventual(a.page,lambda:saved(port,a.key),lambda r:r['snapshot'].get('mainNodeIndex',0)>=2,'first route clear not synchronized',45)
        a.page.locator('#pause').click()
        a.page.locator('#field-map').click()
        route=a.page.locator('#panel')
        expect(route.locator('[data-main-difficulty]')).to_have_value('normal')
        expect(route.locator('.world-route-list > li')).to_have_count(10)
        route.locator('[data-open-realms]').click()
        for realm in ['stelove','Aphason']:
            route.locator(f'[data-realm="{realm}"]').click()
            expect(route.locator('[data-realm-inspect]')).to_have_text('查看傳聞')
            route.locator('[data-realm-inspect]').click()
            expect(route.locator('[data-realm-lore-back]')).to_be_visible()
            route.locator('[data-realm-lore-back]').click()
        route.locator('[data-realm="populove"]').click()
        route.locator('[data-realm-inspect]').click()
        expect(route.locator('.world-route-list > li')).to_have_count(10)
        a.page.keyboard.press('Escape')
        expect(route).not_to_be_visible()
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
        assert api(port,'GET','/player/v1/season')[1]['rewards_claimed']==1
        assert paired['is_writer'] and not account(port,a.key)['is_writer']
        for field in ['stones','coins','bestDistance','mainNodeIndex','stage','owned','bannerHistory','training','mainCampaign']:
            assert saved(port,b.key)['snapshot'][field]==expected[field],field
        assert [h['id'] for h in saved(port,b.key)['snapshot']['party']]==[h['id'] for h in expected['party']]
        a.go('?screen=draw')
        a.page.locator('.atlas-tabs [data-open="featured"]').click()
        expect(a.page.locator('[data-banner-kind="featured"][data-banner-count="1"]')).to_be_disabled()
        b.page.reload(); expect(b.page.locator('[data-claim-daily]')).to_be_disabled()
        assert saved(port,b.key)['snapshot']['stones']==REWARD-160
        # The previous device may resume directly from the title.
        a.go()
        a.page.locator('#entry-go').click()
        expect(a.page.locator('#pause')).to_be_enabled()
        eventual(a.page,lambda:account(port,a.key),lambda r:r['is_writer'],'original device was unable to take over')
        assert not account(port,b.key)['is_writer']
        assert saved(port,a.key)['snapshot']['stones']==REWARD-160
        print('PASS explicit takeover through the normal title',flush=True)
        ranks=fill_ranks(port,checkpoint)
        assert not a.errors and not b.errors,(a.errors,b.errors)
        print('PASS R3 isolation; browser A enrolls rank 1, earns daily, spends 160, changes party; B pairs and resumes; outage-free reload does not duplicate balances; first ten incl. concurrent registrations receive the founder award; rank 11 receives zero.',flush=True)
        return sorted([(1,REWARD),*ranks])
    finally:
        a.close(); b.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('worker',type=Path)
    parser.add_argument('--starters',action='store_true',help='verify the random opening, cross-device resume and pre-change roster')
    parser.add_argument('--boundary',action='store_true',help='verify rank 10 and 11 by fresh browser enrollment')
    parser.add_argument('--takeover',action='store_true',help='verify read-only field and explicit device takeover')
    args=parser.parse_args()
    with server(args.worker.resolve()) as (port,base), sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which('chromium'))
        try:
            if args.takeover:
                run_takeover(browser,port,base)
            elif args.boundary:
                run_boundary(browser,port,base)
            elif args.starters:
                run_starters(browser,port,base)
            else:
                ranks=run(browser,port,base)
                print('Verified rank / gifted stones:',json.dumps(ranks))
        finally:
            browser.close()
