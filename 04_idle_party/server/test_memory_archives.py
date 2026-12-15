"""Synthetic loopback integration tests for pre-reset saves and their expiry."""
import hashlib
import json
import secrets
import tempfile
import threading
import time
import unittest
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import grant_service
import ledger
import memory_archives as archives


def instant(date):
    return datetime.fromisoformat(date).astimezone(timezone.utc)


class ArchivesTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.database = Path(self.temp.name) / "wallet.sqlite"
        self.now = instant("2028-01-31T03:45:11.125+08:00")
        self.clock = patch.object(archives, "utc_now", lambda: self.now)
        self.clock.start()
        self.addCleanup(self.clock.stop)
        self.start()
        self.addCleanup(self.stop)
        self.key = secrets.token_urlsafe(32)
        self.uid = "SJ-" + hashlib.sha256(("star-journey:device:v1:" + self.key).encode()).hexdigest()[:16].upper()
        self.assertEqual(self.fetch("POST", "/player/v1/device/register",
                                    {"public_uid": self.uid, "device_key": self.key})[0], 201)
        self.request_id = str(uuid.uuid4())
        self.body = {"request_id": self.request_id, "snapshot": {"version": 1, "deviceUid": self.uid,
                     "title": "只屬於封存的標記", "stones": 37}}
        self.summary = "/ops/v1/memory-archives?public_uid=" + self.uid
        with ledger.connect(self.database) as db:
            self.viewer, _ = ledger.issue(db, "viewer", "archive-qa")
            self.issuer, _ = ledger.issue(db, "issuer", "second-archive-qa")
            self.non_device, _ = ledger.issue(db, "player")

    def start(self):
        self.srv = grant_service.server(self.database, 0, ["https://littlebow11549.github.io"])
        self.thread = threading.Thread(target=self.srv.serve_forever, kwargs={"poll_interval": .01})
        self.thread.start()

    def stop(self):
        self.srv.shutdown()
        self.thread.join()
        self.srv.server_close()

    def fetch(self, method, route, payload=None, token=None, headers=None):
        hdr = {"Content-Type": "application/json", **(headers or {})}
        if token:
            hdr["Authorization"] = "Bearer " + token
        req = Request(f"http://127.0.0.1:{self.srv.server_port}" + route, method=method, headers=hdr,
                      data=json.dumps(payload, ensure_ascii=False).encode() if payload is not None else None)
        try:
            resp = urlopen(req, timeout=5)
        except HTTPError as exc:
            resp = exc
        with resp:
            return resp.status, json.load(resp)

    def upload(self, body=None):
        return self.fetch("POST", archives.ROUTE, self.body if body is None else body, self.key)

    def test_isolated_authenticated_archive_and_staff_summary(self):
        for credential, code in ((None, 401), (self.uid, 401), (self.non_device, 403),
                                  (self.viewer, 403), (self.issuer, 403)):
            self.assertEqual(self.fetch("POST", archives.ROUTE, self.body, credential)[0], code)
        status, receipt = self.upload()
        self.assertEqual(status, 201)
        self.assertEqual(receipt["expires_at"], "2028-02-28T19:45:11.125Z")
        self.assertEqual(receipt["archived_at"], "2028-01-30T19:45:11.125Z")
        for staff in (self.viewer, self.issuer):
            code, page = self.fetch("GET", self.summary, token=staff)
            self.assertEqual((code, len(page["archives"])), (200, 1))
            fields = {"public_uid", "request_id", "archived_at", "expires_at", "bytes"}
            self.assertEqual(set(page["archives"][0]), fields)
        self.assertEqual(self.fetch("GET", self.summary + "&offset=1", token=self.viewer)[1]["archives"], [])
        self.assertEqual(self.fetch("GET", "/ops/v1/memory-archives", token=self.viewer)[0], 422)
        self.assertEqual(self.fetch("GET", self.summary, token=self.key)[0], 403)
        self.assertEqual(self.fetch("GET", archives.ROUTE, token=self.key)[0], 404)
        self.assertEqual(self.fetch("GET", "/04_idle_party/server/archives.sqlite3")[0], 404)
        marker = self.body["snapshot"]["title"].encode()
        self.assertTrue(marker in self.srv.archives.read_bytes())
        self.assertNotIn(marker, self.database.read_bytes())
        self.assertEqual(self.srv.archives.stat().st_mode & 0o777, 0o600)
        self.assertEqual(self.srv.archives.parent.stat().st_mode & 0o777, 0o700)
        self.assertEqual(self.fetch("GET", "/player/v1/me/wallet", token=self.key)[1]["balance"], 0)

    def test_concurrent_replay_and_snapshot_validation(self):
        with ThreadPoolExecutor(max_workers=6) as pool:
            result = list(pool.map(lambda _: self.upload(), range(6)))
        self.assertEqual(sorted(row[0] for row in result), [200]*5+[201])
        snapshot = self.body["snapshot"]
        self.assertEqual(self.upload(self.body | {"snapshot": dict(reversed(list(snapshot.items())))})[0], 200)
        self.assertEqual(self.upload(self.body | {"snapshot": snapshot | {"stones": 52}})[0], 409)
        self.assertEqual(self.upload(self.body | {"snapshot": {"deviceUid": "SJ-1234567890ABCDEF"}})[0], 422)
        self.assertEqual(self.upload(self.body | {"snapshot": {"x": [{"device_key": self.key}]}})[0], 422)
        self.assertEqual(self.upload(self.body | {"snapshot": {"x": [self.key]}})[0], 422)
        self.assertEqual(self.upload(self.body | {"request_id": "local-test"})[0], 422)
        huge = {"request_id": self.request_id, "snapshot": {"s": "x"*archives.MAX_BODY}}
        # Reject declared oversized uploads before consuming their body.
        headers = {"Content-Length": str(archives.MAX_BODY + 1)}
        self.assertEqual(self.fetch("POST", archives.ROUTE, {}, self.key, headers)[0], 413)
        with self.assertRaises(ledger.ApiError) as error:
            archives.validate(self.uid, huge, self.key)
        self.assertEqual(error.exception.status, 413)
        with ledger.connect(self.database) as db:
            ledger.revoke(db, "player/" + self.uid)
        self.assertEqual(self.upload()[0], 401)

    def test_failed_save_rolls_back_replay_marker_and_other_players_are_isolated(self):
        with archives.connection(self.srv.archives) as db:
            db.execute("""CREATE TRIGGER synthetic_error BEFORE INSERT ON archives
                          BEGIN SELECT RAISE(ABORT,'test failure'); END""")
        self.assertEqual(self.upload()[0], 500)
        with archives.connection(self.srv.archives) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM used_requests").fetchone()[0], 0)
            db.execute("DROP TRIGGER synthetic_error")
        self.assertEqual(self.upload()[0], 201)
        other = secrets.token_urlsafe(32)
        uid = "SJ-" + hashlib.sha256(("star-journey:device:v1:" + other).encode()).hexdigest()[:16].upper()
        self.fetch("POST", "/player/v1/device/register", {"public_uid": uid, "device_key": other})
        self.assertEqual(self.fetch("POST", archives.ROUTE, self.body, other)[0], 422)
        second = self.body | {"snapshot": {"deviceUid": uid, "stones": 1}}
        self.assertEqual(self.fetch("POST", archives.ROUTE, second, other)[0], 201)
        self.assertEqual([s["public_uid"] for s in self.fetch("GET", self.summary, token=self.viewer)[1]["archives"]],
                         [self.uid])

    def test_no_traffic_cleanup_and_nonrenewable_expired_operation(self):
        self.upload()
        self.now = instant("2028-02-29T03:45:11.125+08:00")
        self.srv.next_sweep = 0
        # Only local file reads, no HTTP. The idle serve_forever loop erases the content itself.
        marker = self.body["snapshot"]["title"].encode()
        deadline = time.monotonic() + 2
        while marker in self.srv.archives.read_bytes() and time.monotonic() < deadline:
            time.sleep(.025)
        self.assertNotIn(marker, self.srv.archives.read_bytes())
        self.assertNotIn(self.uid.encode(), self.srv.archives.read_bytes())
        self.assertEqual(self.fetch("GET", self.summary, token=self.viewer)[1]["archives"], [])
        self.assertEqual(self.upload()[0], 410)

    def test_restart_purges_missed_expiry_and_summaries_hide_due_saves(self):
        self.upload()
        self.now = instant("2028-02-29T03:45:11.124+08:00")
        self.assertEqual(len(self.fetch("GET", self.summary, token=self.viewer)[1]["archives"]), 1)
        self.now = instant("2028-02-29T03:45:11.125+08:00")
        self.assertEqual(self.fetch("GET", self.summary, token=self.viewer)[1]["archives"], [])
        self.assertEqual(self.upload()[0], 410)
        self.stop()
        self.start()
        with archives.connection(self.srv.archives) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM archives").fetchone()[0], 0)
        self.assertEqual(self.upload()[0], 410)

    def test_calendar_rollover(self):
        for start, end in [("2027-01-31", "2027-02-28"), ("2028-01-31", "2028-02-29"),
                           ("2028-12-31", "2029-01-31"), ("2026-03-30", "2026-04-30")]:
            self.assertEqual(archives.calendar_expiry(instant(start + "T00:01:02+08:00")),
                             instant(end + "T00:01:02+08:00"))


if __name__ == "__main__":
    unittest.main()
