"""Device purchase requests and their separate per-player approval stream."""
import json
import re
from pathlib import Path

import ledger

CATALOG = Path(__file__).resolve().parents[1] / "assets/records/idle_party_stone-packs.json"
PACKS = {key: item["stones"] for key, item in json.loads(CATALOG.read_text(encoding="utf-8"))["packs"].items()}
PAGE_SIZE = 50
FIELDS = "id,public_uid,pack_id,amount,status,sequence,created_at,approved_at"
UUID_PATTERN = r"[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}"
SCHEMA = """
CREATE TABLE IF NOT EXISTS purchases (
    id TEXT PRIMARY KEY,
    public_uid TEXT NOT NULL REFERENCES players(public_uid),
    request_id TEXT NOT NULL,
    pack_id TEXT NOT NULL,
    amount INTEGER NOT NULL CHECK(amount > 0),
    created_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved')),
    sequence INTEGER,
    approved_at TEXT,
    approved_by TEXT,
    UNIQUE(public_uid,request_id),
    UNIQUE(public_uid,sequence),
    CHECK((status='pending' AND sequence IS NULL AND approved_at IS NULL AND approved_by IS NULL)
       OR (status='approved' AND sequence IS NOT NULL AND sequence>0 AND approved_at IS NOT NULL AND approved_by IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS purchases_review_order ON purchases(
    (status='approved'),
    (CASE WHEN status='pending' THEN created_at END),
    approved_at DESC,id);
"""


def number(query, key, default, minimum, maximum):
    values = query.get(key, [str(default)])
    if len(values) != 1 or not re.fullmatch(r"[0-9]{1,16}", values[0]):
        raise ledger.ApiError(422, "invalid_" + key)
    val = int(values[0])
    if not minimum <= val <= maximum:
        raise ledger.ApiError(422, "invalid_" + key)
    return val


def request(db, uid, payload):
    if not isinstance(payload, dict) or set(payload) != {"request_id", "pack_id"}:
        raise ledger.ApiError(422, "invalid_purchase")
    key, pack = payload["request_id"], payload["pack_id"]
    if not isinstance(key, str) or not re.fullmatch(UUID_PATTERN, key):
        raise ledger.ApiError(422, "invalid_request_id")
    if not isinstance(pack, str) or pack not in PACKS:
        raise ledger.ApiError(422, "invalid_pack_id")
    key = key.lower()
    db.execute("BEGIN IMMEDIATE")
    row = db.execute("SELECT " + FIELDS + " FROM purchases WHERE public_uid=? AND request_id=?", (uid, key)).fetchone()
    if row:
        if row["pack_id"] != pack:
            raise ledger.ApiError(409, "purchase_request_conflict")
        return 200, {"purchase":dict(row)}
    order = ledger.ident("pur_")
    db.execute("INSERT INTO purchases(id,public_uid,request_id,pack_id,amount,created_at) VALUES(?,?,?,?,?,?)",
               (order, uid, key, pack, PACKS[pack], ledger.now()))
    return 201, {"purchase":dict(db.execute("SELECT " + FIELDS + " FROM purchases WHERE id=?", (order,)).fetchone())}


def approve(db, actor, payload):
    if not isinstance(payload, dict) or set(payload) != {"id"} or not isinstance(payload["id"], str):
        raise ledger.ApiError(422, "invalid_purchase_id")
    order = payload["id"]
    db.execute("BEGIN IMMEDIATE")
    row = db.execute("SELECT " + FIELDS + " FROM purchases WHERE id=?", (order,)).fetchone()
    if not row:
        raise ledger.ApiError(404, "purchase_not_found")
    if row["status"] == "pending":
        seq = db.execute("SELECT COALESCE(MAX(sequence),0)+1 FROM purchases WHERE public_uid=?",
                         (row["public_uid"],)).fetchone()[0]
        db.execute("UPDATE purchases SET status='approved',sequence=?,approved_at=?,approved_by=? WHERE id=?",
                   (seq, ledger.now(), actor, order))
        row = db.execute("SELECT " + FIELDS + " FROM purchases WHERE id=?", (order,)).fetchone()
    return {"purchase":dict(row)}


def recent(db, query):
    limit = number(query, "limit", 50, 1, 100)
    offset = number(query, "offset", 0, 0, 99_999_999)
    rows = db.execute("SELECT " + FIELDS + """ FROM purchases
        ORDER BY (status='approved'), (CASE WHEN status='pending' THEN created_at END),
                 approved_at DESC,id LIMIT ? OFFSET ?""", (limit+1,offset)).fetchall()
    return {"purchases":[dict(row) for row in rows[:limit]], "has_more":len(rows)>limit}


def approved(db, uid, query):
    after = number(query, "after", 0, 0, 2**53-1)
    rows = db.execute("""SELECT id,pack_id,amount,sequence FROM purchases
        WHERE public_uid=? AND sequence>? ORDER BY sequence LIMIT ?""", (uid, after, PAGE_SIZE+1)).fetchall()
    return {"purchases":[dict(row) for row in rows[:PAGE_SIZE]], "has_more":len(rows)>PAGE_SIZE}
