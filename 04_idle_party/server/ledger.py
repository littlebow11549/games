"""SQLite ledger for the local, immediate-delivery service."""
import base64
import hashlib
import json
import re
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from time import time

MAX_AMOUNT = 10_000
MAX_RECIPIENTS = 200
MAX_TOTAL = 100_000
MAX_BALANCE = 2**53 - 1

SCHEMA = """
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS players (
    public_uid TEXT PRIMARY KEY, balance INTEGER NOT NULL DEFAULT 0 CHECK(balance BETWEEN 0 AND 9007199254740991),
    version INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS credentials (
    digest TEXT PRIMARY KEY, actor TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN('issuer','viewer','player')),
    public_uid TEXT REFERENCES players(public_uid), expires_at INTEGER NOT NULL,
    CHECK((role='player')=(public_uid IS NOT NULL)));
CREATE TABLE IF NOT EXISTS devices (
    digest TEXT PRIMARY KEY, public_uid TEXT NOT NULL UNIQUE REFERENCES players(public_uid),
    registered_at TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0 CHECK(revoked IN (0,1)));
CREATE TABLE IF NOT EXISTS grants (
    grant_id TEXT PRIMARY KEY, actor TEXT NOT NULL, request_key TEXT NOT NULL, request_hash TEXT NOT NULL,
    amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 10000), reason_code TEXT NOT NULL,
    title TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(actor,request_key));
CREATE TABLE IF NOT EXISTS ledger (
    entry_id TEXT PRIMARY KEY, grant_id TEXT NOT NULL REFERENCES grants(grant_id),
    public_uid TEXT NOT NULL REFERENCES players(public_uid), credited_stones INTEGER NOT NULL CHECK(credited_stones>0),
    balance_after INTEGER NOT NULL CHECK(balance_after>=0), wallet_version INTEGER NOT NULL,
    delivered_at TEXT NOT NULL, UNIQUE(grant_id,public_uid), UNIQUE(public_uid,wallet_version));
CREATE TABLE IF NOT EXISTS inbox (
    message_id TEXT PRIMARY KEY, entry_id TEXT NOT NULL UNIQUE REFERENCES ledger(entry_id), first_read_at TEXT);
CREATE INDEX IF NOT EXISTS ledger_player ON ledger(public_uid,delivered_at);
CREATE INDEX IF NOT EXISTS grants_date ON grants(created_at);
"""


class ApiError(Exception):
    def __init__(self, status, code):
        super().__init__(code)
        self.status = status
        self.code = code


def now():
    return datetime.now(timezone.utc).isoformat(timespec="microseconds")


def ident(prefix):
    return prefix + secrets.token_hex(16)


@contextmanager
def connect(path):
    db = sqlite3.connect(path, timeout=5)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    try:
        with db:
            yield db
    finally:
        db.close()


def initialize(path):
    with connect(path) as db:
        db.executescript(SCHEMA)

def register_device(db, data):
    if not isinstance(data, dict) or set(data) != {"public_uid", "device_key"}:
        raise ApiError(422, "invalid_device_registration")
    key = data["device_key"]
    if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9_-]{43}", key):
        raise ApiError(422, "invalid_device_key")
    raw = base64.urlsafe_b64decode(key + "=")
    if len(raw) != 32 or base64.urlsafe_b64encode(raw).rstrip(b"=").decode() != key:
        raise ApiError(422, "invalid_device_key")
    uid = "SJ-" + hashlib.sha256(("star-journey:device:v1:" + key).encode("ascii")).hexdigest()[:16].upper()
    if data["public_uid"] != uid:
        raise ApiError(422, "device_uid_mismatch")
    digest = hashlib.sha256(key.encode("ascii")).hexdigest()
    db.execute("BEGIN IMMEDIATE")
    existing = db.execute("SELECT revoked FROM devices WHERE digest=?", (digest,)).fetchone()
    if existing:
        if existing["revoked"]:
            raise ApiError(403, "device_revoked")
        return wallet(db, uid) | {"duplicate": True}
    if (db.execute("SELECT 1 FROM players WHERE public_uid=?", (uid,)).fetchone() or
            db.execute("SELECT 1 FROM credentials WHERE digest=?", (digest,)).fetchone()):
        raise ApiError(409, "device_identity_conflict")
    db.execute("INSERT INTO players(public_uid) VALUES(?)", (uid,))
    db.execute("INSERT INTO devices(digest,public_uid,registered_at) VALUES(?,?,?)", (digest,uid,now()))
    return wallet(db, uid) | {"duplicate": False}


def revoke(db, actor):
    count = db.execute("DELETE FROM credentials WHERE actor=?", (actor,)).rowcount
    if actor.startswith("player/"):
        count += db.execute("UPDATE devices SET revoked=1 WHERE public_uid=? AND revoked=0", (actor[7:],)).rowcount
    return count


def issue(db, role, staff_id=None, public_uid=None, ttl=None):
    if role not in ("issuer", "viewer", "player"):
        raise ValueError("unknown role")
    if role == "player":
        if public_uid is None:
            public_uid = "SJ-" + secrets.token_hex(8).upper()
            db.execute("INSERT INTO players(public_uid) VALUES(?)", (public_uid,))
        elif not db.execute("SELECT 1 FROM players WHERE public_uid=?", (public_uid,)).fetchone():
            raise ValueError("unknown player")
        actor = "player/" + public_uid
    else:
        if not staff_id or not re.fullmatch(r"[A-Za-z0-9_.-]{1,64}", staff_id):
            raise ValueError("provide a non-identifying staff ID")
        actor = "staff/" + staff_id
    ttl = ttl if ttl is not None else (30*86400 if role == "player" else 8*3600)
    token = secrets.token_urlsafe(32)
    digest = hashlib.sha256(token.encode()).hexdigest()
    revoke(db, actor)
    db.execute("INSERT INTO credentials VALUES(?,?,?,?,?)", (digest, actor, role, public_uid, int(time()) + ttl))
    return token, public_uid


def authenticate(db, header):
    method, _, token = (header or "").partition(" ")
    if method.lower() != "bearer" or not re.fullmatch(r"[A-Za-z0-9_-]{43}", token):
        raise ApiError(401, "authentication_required")
    digest = hashlib.sha256(token.encode()).hexdigest()
    user = db.execute("SELECT actor,role,public_uid,'credential' AS source FROM credentials WHERE digest=? AND expires_at>?",
                      (digest, int(time()))).fetchone()
    if not user:
        user = db.execute("SELECT 'player/'||public_uid AS actor,'player' AS role,public_uid,'device' AS source FROM devices WHERE digest=? AND revoked=0",
                          (digest,)).fetchone()
    if not user:
        raise ApiError(401, "invalid_or_expired_credential")
    return user


def text_field(payload, key, limit):
    value = payload.get(key)
    if not isinstance(value, str) or not value.strip() or len(value) > limit:
        raise ApiError(422, "invalid_" + key)
    return value.strip()


def normalize(payload, key):
    if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9._:-]{8,128}", key):
        raise ApiError(422, "invalid_idempotency_key")
    if not isinstance(payload, dict) or set(payload) != {"public_uids", "amount", "reason_code", "title", "body"}:
        raise ApiError(422, "invalid_grant_fields")
    amount = payload["amount"]
    if type(amount) is not int or not 1 <= amount <= MAX_AMOUNT:
        raise ApiError(422, "invalid_amount")
    targets = payload["public_uids"]
    if not isinstance(targets, list) or not 1 <= len(targets) <= MAX_RECIPIENTS:
        raise ApiError(422, "invalid_recipient_count")
    if not all(isinstance(uid, str) and re.fullmatch(r"SJ-[0-9A-F]{16}", uid.strip()) for uid in targets):
        raise ApiError(422, "invalid_public_uid")
    uids = sorted({uid.strip() for uid in targets})
    if amount * len(uids) > MAX_TOTAL:
        raise ApiError(422, "grant_total_exceeded")
    if payload["reason_code"] not in ("activity", "maintenance", "compensation", "other"):
        raise ApiError(422, "invalid_reason_code")
    body = payload["body"]
    if not isinstance(body, str) or len(body) > 240:
        raise ApiError(422, "invalid_body")
    return dict(public_uids=uids, amount=amount, reason_code=payload["reason_code"],
                title=text_field(payload, "title", 80), body=body.strip())


def grant_detail(db, grant_id):
    g = db.execute("SELECT grant_id,actor,amount,reason_code,title,body,created_at FROM grants WHERE grant_id=?",
                   (grant_id,)).fetchone()
    if not g:
        raise ApiError(404, "not_found")
    recipients = [dict(row) for row in db.execute("""
        SELECT l.public_uid,l.credited_stones,l.balance_after,l.wallet_version,l.entry_id,l.delivered_at,i.message_id,i.first_read_at
        FROM ledger l JOIN inbox i USING(entry_id) WHERE grant_id=? ORDER BY l.public_uid""", (grant_id,))]
    return dict(g) | dict(state="completed", recipient_count=len(recipients), total_stones=g["amount"]*len(recipients),
                          recipients=recipients)


def send(db, actor, key, payload):
    grant = normalize(payload, key)
    signature = hashlib.sha256(json.dumps(grant, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
    db.execute("BEGIN IMMEDIATE")
    existing = db.execute("SELECT grant_id,request_hash FROM grants WHERE actor=? AND request_key=?",
                          (actor, key)).fetchone()
    if existing:
        if existing["request_hash"] != signature:
            raise ApiError(409, "idempotency_conflict")
        return grant_detail(db, existing["grant_id"]) | {"duplicate": True}
    grant_id, timestamp = ident("gr_"), now()
    db.execute("INSERT INTO grants VALUES(?,?,?,?,?,?,?,?,?)",
               (grant_id, actor, key, signature, grant["amount"], grant["reason_code"], grant["title"], grant["body"], timestamp))
    for uid in grant["public_uids"]:
        player = db.execute("SELECT balance,version FROM players WHERE public_uid=?", (uid,)).fetchone()
        if not player:
            raise ApiError(422, "unknown_player")
        balance, version = player["balance"] + grant["amount"], player["version"] + 1
        if balance > MAX_BALANCE:
            raise ApiError(422, "balance_limit_exceeded")
        entry_id = ident("tx_")
        db.execute("UPDATE players SET balance=?,version=? WHERE public_uid=?", (balance, version, uid))
        db.execute("INSERT INTO ledger VALUES(?,?,?,?,?,?,?)",
                   (entry_id, grant_id, uid, grant["amount"], balance, version, timestamp))
        db.execute("INSERT INTO inbox(message_id,entry_id) VALUES(?,?)", (ident("msg_"), entry_id))
    return grant_detail(db, grant_id) | {"duplicate": False}


def wallet(db, uid):
    return dict(db.execute("SELECT public_uid,balance,version FROM players WHERE public_uid=?", (uid,)).fetchone()) | {"currency": "star_stone"}


def inbox(db, uid, offset=0):
    rows = db.execute("""SELECT g.grant_id,g.title,g.body,l.entry_id,l.credited_stones,l.balance_after,l.wallet_version,
                         l.delivered_at,i.message_id,i.first_read_at FROM inbox i JOIN ledger l USING(entry_id)
                         JOIN grants g USING(grant_id) WHERE l.public_uid=? ORDER BY l.delivered_at DESC,l.entry_id
                         LIMIT 100 OFFSET ?""", (uid, offset))
    return {"messages": [dict(row) for row in rows]}


def credits(db, uid, after):
    rows = db.execute("""SELECT g.grant_id,g.title,g.body,l.entry_id,l.credited_stones,l.balance_after,l.wallet_version,
        l.delivered_at,i.message_id,i.first_read_at FROM ledger l JOIN grants g USING(grant_id) JOIN inbox i USING(entry_id)
        WHERE l.public_uid=? AND l.wallet_version>? ORDER BY l.wallet_version LIMIT 101""", (uid,after))
    records = [dict(row) for row in rows]
    return {"public_uid": uid, "credits": records[:100], "has_more": len(records)>100}


def read(db, uid, message_id):
    db.execute("BEGIN IMMEDIATE")
    row = db.execute("SELECT i.first_read_at FROM inbox i JOIN ledger l USING(entry_id) WHERE message_id=? AND public_uid=?",
                     (message_id, uid)).fetchone()
    if not row:
        raise ApiError(404, "not_found")
    first = row["first_read_at"] or now()
    db.execute("UPDATE inbox SET first_read_at=? WHERE message_id=?", (first, message_id))
    return {"message_id": message_id, "first_read_at": first}
