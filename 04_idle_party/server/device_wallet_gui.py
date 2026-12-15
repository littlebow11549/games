"""Browser-to-SQLite test plus isolated static-Pages delivery using the release client."""
import hashlib
import json
import os
import tempfile
import threading
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit
from urllib.request import Request,urlopen
from playwright.sync_api import expect,sync_playwright
import grant_service
import ledger

SAVE = "idle_party.save.season-r3.v1"
RAW = "https://raw.githubusercontent.com/littlebow11549/games/refs/heads/star-journey-gm/04_idle_party/ops/grants-v1.json"
PAGES = "https://littlebow11549.github.io"
BATCH = "gh_" + hashlib.sha256(b"device-wallet-qa").hexdigest()


def run(browser, server, token, static):
    base="http://127.0.0.1:"+str(server.server_port)
    origin=PAGES if static else base
    page=browser.new_page(viewport={"width":390,"height":844})
    errors=[]; page.on("pageerror", lambda err:errors.append(str(err)))
    recipients={}; queries=[]; private_requests=[]
    def mailbox(route):
        req=route.request
        assert req.url.split("?")[0]==RAW and req.method=="GET"
        assert not req.post_data and not req.headers.get("authorization") and not req.headers.get("cookie")
        queries.append(req.url)
        return route.fulfill(json={"schema":1,"season":"r3","recipients":recipients},
                             headers={"Access-Control-Allow-Origin":"*","Content-Type":"application/json"})
    page.route(RAW+"*",mailbox)
    # The public roster is independent of this isolated delivery test.
    page.route("https://*.chatgpt.site/**",lambda route:route.fulfill(status=201,json={"ok":True,"registered":True}))
    if static:
        def site(route):
            path=urlsplit(route.request.url).path
            if path.startswith("/player/"):
                private_requests.append(path)
                return route.fulfill(status=404,body="")
            with urlopen(base+path) as reply:
                return route.fulfill(status=reply.status,body=reply.read(),content_type=reply.headers.get_content_type())
        page.route(PAGES+"/**",site)
    page.goto(origin+"/04_idle_party/?screen=draw")
    page.locator("#device-register").click()
    uid=page.locator("#station-public-uid")
    page.wait_for_function("document.querySelector('#station-public-uid').value.startsWith('SJ-')")
    public=uid.input_value()
    slot=hashlib.sha256(("star-journey:recipient:v1:"+public).encode()).hexdigest()
    recipients[slot]=[{"id":BATCH,"amount":203}]
    if not static:
        for _ in range(100):
            with ledger.connect(server.database) as db:
                found=db.execute("SELECT 1 FROM players WHERE public_uid=?",(public,)).fetchone()
            if found: break
            page.wait_for_timeout(40)
        assert found
        data={"public_uids":[public],"amount":297,"reason_code":"activity","body":"","title":"遠征補給"}
        req=Request(base+"/ops/v1/grants",method="POST",data=json.dumps(data).encode(),
                    headers={"Content-Type":"application/json","Idempotency-Key":ledger.ident("qa_"),"Authorization":"Bearer "+token})
        with urlopen(req) as result: assert result.status==201
    total=203 if static else 500
    page.reload()
    page.wait_for_function("([key,total])=> JSON.parse(localStorage.getItem(key))?.stones===total",arg=[SAVE,total])
    for _ in range(2): page.evaluate("dispatchEvent(new Event('online'))")
    page.reload()
    expect(page.locator("#device-register")).not_to_be_visible()
    page.wait_for_function("document.querySelector('#station-public-uid').value.startsWith('SJ-')")
    assert uid.input_value()==public
    saved=page.evaluate("k=>JSON.parse(localStorage.getItem(k))",SAVE)
    assert saved["stones"]==total and saved["deviceCredits"]["githubIds"]==[BATCH]
    assert saved["deviceCredits"]["serviceCount"]==(0 if static else 1)
    assert len(saved["deviceCredits"]["recent"])==(1 if static else 2)
    assert not errors and not private_requests and queries,(errors,private_requests)
    page.close()


if __name__=="__main__":
    with tempfile.TemporaryDirectory() as d:
        with grant_service.server(Path(d)/"qa.sqlite",0) as server:
            with ledger.connect(server.database) as db:
                issuer,_=ledger.issue(db,"issuer","browser-test")
            threading.Thread(target=server.serve_forever,daemon=True).start()
            try:
                with sync_playwright() as p:
                    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or which("chromium"))
                    try:
                        for static in [False,True]: run(browser,server,issuer,static)
                    finally:
                        browser.close()
            finally:
                server.shutdown()
    print("PASS genuine browser registration, real GM service credit, isolated Pages mailbox, reload/retry deduplication and credential separation")
