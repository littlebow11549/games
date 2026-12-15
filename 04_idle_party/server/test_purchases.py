import hashlib
import json
import secrets
import subprocess
import uuid
from concurrent.futures import ThreadPoolExecutor

import grant_service
import ledger
import purchases
from test_grant_service import LocalHttpTest


class PurchaseHttpTest(LocalHttpTest):
    def setUp(self):
        with ledger.connect(self.path) as db:
            self.issuer, _ = ledger.issue(db, "issuer", "purchase-qa")
            self.viewer, _ = ledger.issue(db, "viewer", "purchase-trace")
            self.legacy_player, _ = ledger.issue(db, "player")
        self.device, self.uid = self.register()
        self.other, self.other_uid = self.register()

    def register(self):
        key = secrets.token_urlsafe(32)
        uid = "SJ-" + hashlib.sha256(("star-journey:device:v1:" + key).encode()).hexdigest()[:16].upper()
        self.assertEqual(self.fetch("POST", "/player/v1/device/register", data={"public_uid":uid,"device_key":key})[0], 201)
        return key, uid

    def order(self, pack, request=None, token=None):
        return self.fetch("POST", "/player/v1/me/purchases", token or self.device,
                          {"pack_id":pack,"request_id":request or str(uuid.uuid4())})

    def approve(self, order, token=None):
        return self.fetch("POST", "/v1/gm/purchases/approve", token or self.issuer, {"id":order})

    def feed(self, after=0, token=None):
        return self.fetch("GET", "/player/v1/me/purchases/approved?after=" + str(after), token or self.device)

    def test_authorization_prices_and_validation(self):
        script = "import {STONE_PACKS} from './js/shop.js';console.log(JSON.stringify(Object.fromEntries(STONE_PACKS.map(p=>[p.id,p.stones]))))"
        shop = json.loads(subprocess.check_output(["node","--input-type=module","-e",script],cwd=grant_service.GAME))
        self.assertEqual(shop,purchases.PACKS)
        self.assertEqual(len(shop),8)
        for pack, amount in shop.items():
            code, body = self.order(pack)
            self.assertEqual(code,201)
            self.assertEqual(body["purchase"]["amount"],amount)
        self.assertEqual(self.fetch("GET","/v1/gm/purchases",self.device)[0],403)
        self.assertEqual(self.fetch("GET","/v1/gm/purchases")[0],401)
        code, body = self.fetch("GET","/v1/gm/purchases?limit=1",self.viewer)
        self.assertEqual((code,len(body["purchases"])),(200,1))
        order = body["purchases"][0]["id"]
        self.assertEqual(self.approve(order,self.viewer)[0],403)
        self.assertEqual(self.order("petal",token=self.legacy_player)[0],403)
        self.assertEqual(self.feed(token=self.legacy_player)[0],403)
        self.assertEqual(self.order("invalid")[0],422)
        self.assertEqual(self.order("petal","not-a-uuid")[0],422)
        self.assertEqual(self.fetch("POST","/player/v1/me/purchases",self.device,
                                   {"pack_id":"vault","request_id":str(uuid.uuid4()),"amount":1})[0],422)
        self.assertEqual(self.feed(-1)[0],422)
        self.assertEqual(self.fetch("GET","/v1/gm/purchases?limit=101",self.viewer)[0],422)

    def test_retries_concurrency_and_stream_isolation(self):
        key = str(uuid.uuid4())
        with ThreadPoolExecutor(max_workers=6) as pool:
            responses = list(pool.map(lambda _:self.order("chest",key),range(6)))
        self.assertEqual(sorted(status for status,_ in responses),[200]*5+[201])
        ids = {r["purchase"]["id"] for _,r in responses}
        self.assertEqual(len(ids),1)
        order = ids.pop()
        self.assertEqual(self.order("box",key)[0],409)
        self.assertEqual(self.feed()[1],{"purchases":[],"has_more":False})
        with ThreadPoolExecutor(max_workers=6) as pool:
            replies = list(pool.map(lambda _:self.approve(order),range(6)))
        self.assertTrue(all(code==200 and r["purchase"]["sequence"]==1 for code,r in replies))
        self.assertEqual(self.order("chest",key)[1]["purchase"]["status"],"approved")
        code, second = self.order("vault",key,self.other)
        self.assertEqual(code,201)
        self.assertEqual(self.approve(second["purchase"]["id"])[1]["purchase"]["sequence"],1)
        pending = [self.order("petal")[1]["purchase"]["id"] for _ in range(5)]
        with ThreadPoolExecutor(max_workers=5) as pool:
            approvals = list(pool.map(self.approve,pending))
        self.assertEqual(sorted(r["purchase"]["sequence"] for _,r in approvals),list(range(2,7)))
        self.assertEqual([p["id"] for p in self.feed(token=self.other)[1]["purchases"]],[second["purchase"]["id"]])
        self.assertEqual(self.feed(6)[1],{"purchases":[],"has_more":False})
        self.assertEqual(self.feed()[1]["purchases"][0],{"id":order,"amount":1600,"pack_id":"chest","sequence":1})
        wallet = self.fetch("GET","/player/v1/me/wallet",self.device)[1]
        self.assertEqual((wallet["balance"],wallet["version"]),(0,0))
        with ledger.connect(self.path) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM ledger WHERE public_uid=?",(self.uid,)).fetchone()[0],0)

    def test_gm_pagination_reviews_oldest_first(self):
        orders = [self.order("pouch")[1]["purchase"]["id"] for _ in range(55)]
        for order in [orders[0], orders[1]]:
            self.approve(order)
        all_rows = []
        while True:
            path = "/v1/gm/purchases?limit=50&offset=" + str(len(all_rows))
            code, body = self.fetch("GET",path,self.viewer)
            self.assertEqual(code,200)
            all_rows.extend(body["purchases"])
            if not body["has_more"]:
                break
            self.assertEqual(len(body["purchases"]),50)
        first_approved = next(i for i,row in enumerate(all_rows) if row["status"]=="approved")
        self.assertGreaterEqual(first_approved,53)
        self.assertTrue(all(row["status"]=="approved" for row in all_rows[first_approved:]))
        owned = [row["id"] for row in all_rows if row["public_uid"]==self.uid]
        self.assertEqual(owned,orders[2:]+[orders[1],orders[0]])
        self.assertEqual(self.fetch("GET","/v1/gm/purchases?offset=-1",self.viewer)[0],422)

    def test_no_gaps_across_pages(self):
        for _ in range(purchases.PAGE_SIZE+1):
            order = self.order("petal")[1]["purchase"]["id"]
            self.assertEqual(self.approve(order)[0],200)
        first = self.feed()[1]
        self.assertTrue(first["has_more"])
        self.assertEqual([p["sequence"] for p in first["purchases"]],list(range(1,purchases.PAGE_SIZE+1)))
        second = self.feed(first["purchases"][-1]["sequence"])[1]
        self.assertFalse(second["has_more"])
        self.assertEqual([p["sequence"] for p in second["purchases"]],[purchases.PAGE_SIZE+1])
