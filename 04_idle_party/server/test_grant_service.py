import json
import hashlib
import secrets
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen

import ledger
import grant_service


class LocalHttpTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.path = Path(cls.temp.name)/"test.sqlite"
        cls.server = grant_service.server(cls.path, 0, ["https://littlebow11549.github.io"])
        cls.base = "http://127.0.0.1:" + str(cls.server.server_port)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.thread.join()
        cls.server.server_close()
        cls.temp.cleanup()

    def fetch(self, method, path, token=None, data=None, key=None, extra=None):
        headers = {"Content-Type": "application/json", **(extra or {})}
        if token:
            headers["Authorization"] = "Bearer " + token
        if key:
            headers["Idempotency-Key"] = key
        req = Request(self.base+path, method=method, headers=headers,
                      data=json.dumps(data).encode() if data is not None else None)
        try:
            res = urlopen(req, timeout=5)
        except HTTPError as err:
            res = err
        with res:
            return res.status, json.load(res)


class GrantServiceTest(LocalHttpTest):
    def setUp(self):
        with ledger.connect(self.path) as db:
            self.issuer, _ = ledger.issue(db, "issuer", "operator")
            self.viewer, _ = ledger.issue(db, "viewer", "observer")
            self.player, self.uid = ledger.issue(db, "player")
            self.other, self.uid2 = ledger.issue(db, "player")
            self.expired, _ = ledger.issue(db, "viewer", "expired", ttl=-1)
        self.payload = dict(public_uids=[self.uid, self.uid2, self.uid], amount=160,
                            reason_code="maintenance", title="遠征補給", body="維護後補給")
        self.key = ledger.ident("test_")

    def send(self, payload=None, key=None):
        return self.fetch("POST", "/ops/v1/grants", self.issuer,
                          self.payload if payload is None else payload, self.key if key is None else key)

    def balances(self):
        return [self.fetch("GET", "/player/v1/me/wallet", token)[1]["balance"] for token in (self.player,self.other)]

    def test_delivery_query_restart_read(self):
        code, g = self.send()
        self.assertEqual((code, g["recipient_count"], g["total_stones"]), (201, 2, 320))
        self.assertEqual(self.balances(), [160,160])
        row = self.fetch("GET","/player/v1/me/inbox",self.player)[1]["messages"][0]
        msg = "/player/v1/me/inbox/"+row["message_id"]+"/read"
        self.assertEqual(self.fetch("PUT",msg,self.other)[0],404)
        status, first = self.fetch("PUT",msg,self.player)
        self.assertEqual(status,200)
        self.assertEqual(self.fetch("PUT",msg,self.player)[1],first)
        self.assertEqual(self.balances(),[160,160])
        self.assertEqual(self.fetch("GET","/ops/v1/grants?public_uid="+self.uid,self.viewer)[1]["grants"][0]["grant_id"],g["grant_id"])
        detail = self.fetch("GET","/ops/v1/grants/"+g["grant_id"],self.viewer)[1]
        received = next(r for r in detail["recipients"] if r["public_uid"] == self.uid)
        self.assertEqual(received["first_read_at"], first["first_read_at"])
        self.assertEqual(self.fetch("GET","/ops/v1/players?public_uid="+self.uid,self.viewer)[1]["players"][0]["balance"],160)
        # New DB connection + reissued player bearer recover the same history and revoke old access.
        with ledger.connect(self.path) as db:
            fresh, _ = ledger.issue(db,"player",public_uid=self.uid)
        self.assertEqual(self.fetch("GET","/player/v1/me/wallet",fresh)[1]["balance"],160)
        self.assertEqual(self.fetch("GET","/player/v1/me/wallet",self.player)[0],401)

    def test_concurrent_duplicate_and_conflict(self):
        with ThreadPoolExecutor(max_workers=6) as pool:
            responses = list(pool.map(lambda _:self.send(),range(6)))
        self.assertEqual(sorted(code for code,_ in responses),[200]*5+[201])
        self.assertEqual(len({g["grant_id"] for _,g in responses}),1)
        self.assertEqual(sum(not g["duplicate"] for _,g in responses),1)
        reordered = self.payload | {"public_uids":[self.uid2,self.uid]}
        self.assertTrue(self.send(reordered)[1]["duplicate"])
        self.assertEqual(self.send(self.payload | {"amount":161})[0],409)
        self.assertEqual(self.balances(),[160,160])

    def test_authorization_validation(self):
        for token, status in ((None,401),("bad",401),(self.expired,401),(self.player,403),(self.viewer,403)):
            self.assertEqual(self.fetch("POST","/ops/v1/grants",token,self.payload,self.key)[0],status)
        self.assertEqual(self.fetch("GET","/player/v1/me/wallet",self.issuer)[0],403)
        self.assertEqual(self.fetch("GET","/ops/v1/session",self.issuer,extra={"Origin":"https://unrelated.example"})[0],403)
        self.assertEqual(self.fetch("GET","/ops/v1/players",self.issuer)[0],422)
        for amount in (0, -1, 1.5, True, "10", 10001):
            self.assertEqual(self.send(self.payload | {"amount":amount})[0],422)
        for fields in ({"public_uids":[]},{"public_uids":[self.uid]*201},{"reason_code":"invalid"},
                       {"body":"x"*241},{"title":""},{"public_uids":["unknown"]}):
            self.assertEqual(self.send(self.payload | fields)[0],422)
        self.assertEqual(self.send(key="short")[0],422)
        ids=["SJ-"+f"{n:016X}" for n in range(11)]
        self.assertEqual(self.send(self.payload | {"amount":10000,"public_uids":ids})[1]["error_code"],"grant_total_exceeded")
        self.assertEqual(self.balances(),[0,0])

    def test_transaction_rollback_after_first_recipient(self):
        first,last = sorted([self.uid,self.uid2])
        # Inject a database failure on the second recipient's inbox insertion, after both wallet updates.
        with ledger.connect(self.path) as db:
            db.execute("CREATE TRIGGER fail_inbox BEFORE INSERT ON inbox "
                       "WHEN (SELECT public_uid FROM ledger WHERE entry_id=NEW.entry_id) = '"+last+"' "
                       "BEGIN SELECT RAISE(ABORT,'test failure'); END")
        try:
            self.assertEqual(self.send()[0],500)
            self.assertEqual(self.balances(),[0,0])
            with ledger.connect(self.path) as db:
                self.assertEqual(db.execute("SELECT count(*) FROM grants WHERE request_key=?",(self.key,)).fetchone()[0],0)
                self.assertEqual(db.execute("SELECT count(*) FROM ledger WHERE public_uid IN (?,?)",(first,last)).fetchone()[0],0)
        finally:
            with ledger.connect(self.path) as db:
                db.execute("DROP TRIGGER fail_inbox")
        self.assertEqual(self.send()[0],201)
        self.assertEqual(self.balances(),[160,160])

    def test_single_boundaries_and_private_files(self):
        payload = self.payload | {"public_uids":[self.uid], "amount":10000, "body":""}
        self.assertEqual(self.send(payload)[0],201)
        self.assertEqual(self.balances(),[10000,0])
        # Only admin UI and public runtime assets may be served.
        self.assertEqual(self.fetch("GET","/04_idle_party/admin/"+quote("../server/ledger.py"))[0],404)
        self.assertEqual(self.fetch("GET","/04_idle_party/server/ledger.py")[0],404)
        with ledger.connect(self.path) as db:
            db.execute("UPDATE players SET balance=? WHERE public_uid=?",(ledger.MAX_BALANCE,self.uid))
        self.assertEqual(self.send(payload,key=ledger.ident("test_"))[1]["error_code"],"balance_limit_exceeded")

    def test_device_idempotency_receipts_and_revocation(self):
        secret = secrets.token_urlsafe(32)
        uid = "SJ-" + hashlib.sha256(("star-journey:device:v1:" + secret).encode()).hexdigest()[:16].upper()
        reg = {"public_uid":uid,"device_key":secret}
        route = "/player/v1/device/register"
        with ThreadPoolExecutor(max_workers=5) as pool:
            results = list(pool.map(lambda _:self.fetch("POST",route,data=reg),range(5)))
        self.assertEqual(sorted(code for code,_ in results),[200,200,200,200,201])
        self.assertTrue(all(row["public_uid"] == uid and row["balance"] == 0 for _,row in results))
        self.assertEqual(self.fetch("POST",route,data=reg | {"device_key":secrets.token_urlsafe(32)})[0],422)
        self.assertEqual(self.fetch("POST",route,data={"public_uid":uid})[0],422)
        self.assertEqual(self.fetch("GET","/player/v1/me/wallet",uid)[0],401)
        self.assertEqual(self.fetch("GET","/ops/v1/session",secret)[0],403)
        grant = self.payload | {"public_uids":[uid],"amount":125}
        self.assertEqual(self.send(grant)[0],201)
        self.assertEqual(self.send(grant)[0],200)
        self.assertEqual(self.send(grant,key=ledger.ident("new_"))[0],201)
        self.assertEqual(self.fetch("POST",route,data=reg)[1]["balance"],250)
        page = "/player/v1/me/credits?after_version="
        data = self.fetch("GET",page+"0",secret)[1]
        self.assertEqual([(r["wallet_version"],r["credited_stones"]) for r in data["credits"]],[(1,125),(2,125)])
        self.assertEqual(self.fetch("GET",page+"1",secret)[1]["credits"],data["credits"][1:])
        self.assertEqual(self.fetch("GET",page+"2",secret)[1]["credits"],[])
        self.assertEqual(self.fetch("GET",page+"0",self.other)[1]["credits"],[])
        self.assertEqual(self.fetch("GET",page+"-2",secret)[0],422)
        with ledger.connect(self.path) as db:
            self.assertEqual(ledger.revoke(db,"player/"+uid),1)
        self.assertEqual(self.fetch("POST",route,data=reg)[0],403)
        self.assertEqual(self.fetch("GET",page+"0",secret)[0],401)

    def test_registered_player_origin_is_scoped(self):
        origin="https://littlebow11549.github.io"
        request=Request(self.base+"/player/v1/status",method="OPTIONS",
                        headers={"Origin":origin,"Access-Control-Request-Method":"POST"})
        with urlopen(request) as res:
            self.assertEqual(res.status,204)
            self.assertEqual(res.headers["Access-Control-Allow-Origin"],origin)
        self.assertEqual(self.fetch("GET","/ops/v1/session",self.issuer,extra={"Origin":origin})[0],403)
        self.assertEqual(self.fetch("GET","/player/v1/status",extra={"Origin":"https://unrelated.example"})[0],403)


if __name__ == "__main__":
    unittest.main()
