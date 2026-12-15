"""Private pre-reset save store. Exclude its directory from longer-lived backup policies."""
import calendar
import hashlib
import json
import os
import re
import sqlite3
import stat
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

from ledger import ApiError

ROUTE = "/player/v1/me/memory-archives"
MAX_BODY = 2 * 1024 * 1024
TAIPEI = timezone(timedelta(hours=8))
REQUEST_ID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}")
SECRET_FIELDS = {"devicekey", "authorization", "credential", "accesstoken", "refreshtoken", "password", "proof"}
SCHEMA = """
PRAGMA journal_mode=DELETE;
CREATE TABLE IF NOT EXISTS archives (
    operation BLOB PRIMARY KEY, public_uid TEXT NOT NULL, request_id TEXT NOT NULL,
    archived_at TEXT NOT NULL, expires_at TEXT NOT NULL, snapshot BLOB NOT NULL);
CREATE INDEX IF NOT EXISTS archive_expiry ON archives(expires_at);
CREATE INDEX IF NOT EXISTS archive_uid ON archives(public_uid, archived_at);
-- This opaque replay marker cannot restore a snapshot or identify a player by itself.
CREATE TABLE IF NOT EXISTS used_requests (operation BLOB PRIMARY KEY) WITHOUT ROWID;
"""


def utc_now():
    return datetime.now(timezone.utc)


def timestamp(value):
    return value.astimezone(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def calendar_expiry(value):
    local = value.astimezone(TAIPEI)
    year, month = (local.year + 1, 1) if local.month == 12 else (local.year, local.month + 1)
    day = min(local.day, calendar.monthrange(year, month)[1])
    return local.replace(year=year, month=month, day=day)


@contextmanager
def connection(path):
    db = sqlite3.connect(path, timeout=5)
    db.row_factory = sqlite3.Row
    try:
        db.execute("PRAGMA secure_delete=ON")
        db.execute("PRAGMA temp_store=MEMORY")
        with db:
            yield db
    finally:
        db.close()


def initialize(ledger_path):
    directory = Path(str(ledger_path) + ".memory-archives")
    directory.mkdir(mode=0o700, exist_ok=True)
    permissions = directory.lstat().st_mode
    if not stat.S_ISDIR(permissions) or permissions & 0o077:
        raise ValueError("memory archive directory must be private (mode 0700)")
    path = directory / "archives.sqlite3"
    descriptor = os.open(path, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    try:
        permissions = os.fstat(descriptor).st_mode
        if not stat.S_ISREG(permissions) or permissions & 0o077:
            raise ValueError("memory archive file must be private (mode 0600)")
    finally:
        os.close(descriptor)
    with connection(path) as db:
        db.executescript(SCHEMA)
    purge(path)
    return path


def purge(path):
    with connection(path) as db:
        db.execute("DELETE FROM archives WHERE expires_at<=?", (timestamp(utc_now()),))


def validate(uid, body, bearer):
    if not isinstance(body, dict) or set(body) != {"request_id", "snapshot"}:
        raise ApiError(422, "invalid_archive_fields")
    key, snapshot = body["request_id"], body["snapshot"]
    if not isinstance(key, str) or not REQUEST_ID.fullmatch(key):
        raise ApiError(422, "invalid_archive_request_id")
    if not isinstance(snapshot, dict) or not snapshot or snapshot.get("deviceUid", uid) != uid:
        raise ApiError(422, "invalid_archive_snapshot")
    pending = [snapshot]
    while pending:
        node = pending.pop()
        if isinstance(node, dict):
            if any(re.sub(r"[_-]", "", name).lower() in SECRET_FIELDS for name in node):
                raise ApiError(422, "archive_contains_credentials")
            pending.extend(node.values())
        elif isinstance(node, list):
            pending.extend(node)
        elif isinstance(node, str) and bearer in node:
            raise ApiError(422, "archive_contains_credentials")
    try:
        data = json.dumps(snapshot, ensure_ascii=False, sort_keys=True, allow_nan=False,
                          separators=(",", ":")).encode("utf-8")
    except (ValueError, UnicodeError, RecursionError):
        raise ApiError(422, "invalid_archive_snapshot") from None
    if len(data) > MAX_BODY:
        raise ApiError(413, "invalid_body_length")
    return key, data


def store(path, uid, body, bearer):
    key, data = validate(uid, body, bearer)
    operation = hashlib.sha256((uid + "/" + key).encode("ascii")).digest()
    with connection(path) as db:
        db.execute("BEGIN IMMEDIATE")
        now = utc_now()
        created = timestamp(now)
        # Receipt replay is immutable and cannot renew the original retention window.
        prior = db.execute("SELECT archived_at, expires_at, snapshot FROM archives WHERE operation=?",
                           (operation,)).fetchone()
        if prior:
            if prior["expires_at"] <= created:
                raise ApiError(410, "archive_expired")
            if prior["snapshot"] != data:
                raise ApiError(409, "archive_request_conflict")
            return {"public_uid": uid, "request_id": key, "archived_at": prior["archived_at"],
                    "expires_at": prior["expires_at"], "duplicate": True}
        if db.execute("SELECT 1 FROM used_requests WHERE operation=?", (operation,)).fetchone():
            raise ApiError(410, "archive_expired")
        expires = timestamp(calendar_expiry(now))
        db.execute("INSERT INTO used_requests VALUES(?)", (operation,))
        db.execute("INSERT INTO archives VALUES(?,?,?,?,?,?)", (operation, uid, key, created, expires, data))
        return {"public_uid": uid, "request_id": key, "archived_at": created, "expires_at": expires,
                "duplicate": False}


def summaries(path, uid, offset):
    if not re.fullmatch(r"SJ-[0-9A-F]{16}", uid):
        raise ApiError(422, "exact_player_uid_required")
    with connection(path) as db:
        result = db.execute("""SELECT request_id,public_uid,archived_at,expires_at,length(snapshot) AS bytes
                            FROM archives WHERE public_uid=? AND expires_at>?
                            ORDER BY archived_at DESC,request_id LIMIT 100 OFFSET ?""",
                            (uid, timestamp(utc_now()), offset))
        return {"archives": [dict(row) for row in result], "offset": offset, "limit": 100}
