#!/usr/bin/env python3
"""Local same-origin operations API and isolated admin UI. Python 3.10+."""
import argparse
import json
import mimetypes
import os
import re
import sqlite3
import sys
from time import monotonic
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

import ledger
import memory_archives
import purchases

GAME = Path(__file__).resolve().parents[1]
READ_ROLES = ("issuer", "viewer")
ALLOWED_STATIC = {".html", ".js", ".css", ".svg", ".png", ".webp", ".json", ".ico", ".ogg", ".mp3", ".woff2"}


def authorize(user, roles):
    if user["role"] not in roles:
        raise ledger.ApiError(403, "forbidden")


def offset_value(query):
    val = query.get("offset", ["0"])[0]
    if not re.fullmatch(r"[0-9]{1,8}", val):
        raise ledger.ApiError(422, "invalid_offset")
    return int(val)


def dispatch(db, actor, method, path, query, key, payload):
    if path.startswith("/v1/gm/"):
        authorize(actor, READ_ROLES)
        if path == "/v1/gm/purchases" and method == "GET":
            return 200, purchases.recent(db, query)
        if path == "/v1/gm/purchases/approve" and method == "POST":
            authorize(actor, ("issuer",))
            return 200, purchases.approve(db, actor["actor"], payload)
    if path.startswith("/ops/"):
        authorize(actor, READ_ROLES)
        if path == "/ops/v1/session" and method == "GET":
            return 200, {"mode": "service", "role": actor["role"], "actor": actor["actor"]}
        if path == "/ops/v1/players" and method == "GET":
            uid = query.get("public_uid", [""])[0]
            if not re.fullmatch(r"SJ-[0-9A-F]{16}", uid):
                raise ledger.ApiError(422, "exact_player_uid_required")
            rows = db.execute("SELECT public_uid,balance,version FROM players WHERE public_uid=?", (uid,))
            return 200, {"players": [dict(row) for row in rows]}
        if path == "/ops/v1/grants" and method == "POST":
            authorize(actor, ("issuer",))
            body = ledger.send(db, actor["actor"], key, payload)
            return (200 if body["duplicate"] else 201), body
        if path == "/ops/v1/grants" and method == "GET":
            offset = offset_value(query)
            uid = query.get("public_uid", [""])[0]
            sql = """SELECT g.grant_id,g.actor,g.amount,g.reason_code,g.title,g.body,g.created_at,
                'completed' AS state,COUNT(l.entry_id) AS recipient_count,SUM(l.credited_stones) AS total_stones
                FROM grants g JOIN ledger l USING(grant_id)"""
            args = []
            if uid:
                sql += " WHERE g.grant_id IN (SELECT grant_id FROM ledger WHERE public_uid=?)"
                args.append(uid)
            sql += " GROUP BY g.grant_id ORDER BY g.created_at DESC,g.grant_id LIMIT 100 OFFSET ?"
            return 200, {"grants": [dict(row) for row in db.execute(sql, [*args, offset])], "offset": offset, "limit": 100}
        match = re.fullmatch(r"/ops/v1/grants/(gr_[0-9a-f]{32})", path)
        if match and method == "GET":
            return 200, ledger.grant_detail(db, match[1])
    if path.startswith("/player/"):
        authorize(actor, ("player",))
        uid = actor["public_uid"]
        if path in ("/player/v1/me/purchases", "/player/v1/me/purchases/approved"):
            if actor["source"] != "device":
                raise ledger.ApiError(403, "registered_device_required")
            if path == "/player/v1/me/purchases" and method == "POST":
                return purchases.request(db, uid, payload)
            if path == "/player/v1/me/purchases/approved" and method == "GET":
                return 200, purchases.approved(db, uid, query)
        if method == "GET" and path in ("/player/v1/me", "/player/v1/me/wallet"):
            return 200, ledger.wallet(db, uid)
        if path == "/player/v1/me/inbox" and method == "GET":
            return 200, ledger.inbox(db, uid, offset_value(query))
        if path == "/player/v1/me/credits" and method == "GET":
            after = query.get("after_version", ["0"])[0]
            if not re.fullmatch(r"[0-9]{1,15}", after):
                raise ledger.ApiError(422, "invalid_wallet_version")
            return 200, ledger.credits(db, uid, int(after))
        match = re.fullmatch(r"/player/v1/me/inbox/(msg_[0-9a-f]{32})/read", path)
        if method == "PUT" and match:
            return 200, ledger.read(db, uid, match[1])
    raise ledger.ApiError(404, "not_found")


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Player identifiers and request payloads are not written to access logs.
        pass

    def finish_response(self, status, data, mime="application/json; charset=utf-8"):
        if not isinstance(data, bytes):
            data = json.dumps(data, ensure_ascii=False, allow_nan=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        if getattr(self, "cors_origin", None):
            self.send_header("Access-Control-Allow-Origin", self.cors_origin)
            self.send_header("Vary", "Origin")
            if self.command == "OPTIONS":
                self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT")
                self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.end_headers()
        if status != 204:
            self.wfile.write(data)

    def serve_static(self, path):
        if path in ("/", "/04_idle_party/admin"):
            self.send_response(302)
            self.send_header("Location", "/04_idle_party/admin/")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if path in ("/04_idle_party/", "/04_idle_party/index.html"):
            return self.finish_response(200, (GAME/"index.html").read_bytes(), "text/html; charset=utf-8")
        for route, root in (("/04_idle_party/admin/", GAME/"admin"), ("/04_idle_party/assets/runtime/", GAME/"assets/runtime"),
                            ("/04_idle_party/js/", GAME/"js"), ("/04_idle_party/css/", GAME/"css")):
            if not path.startswith(route):
                continue
            rel = unquote(path[len(route):])
            file = (root / (rel or "index.html")).resolve()
            if file.is_relative_to(root) and file.suffix.lower() in ALLOWED_STATIC and file.is_file():
                mime = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
                self.finish_response(200, file.read_bytes(), mime)
                return
        raise ledger.ApiError(404, "not_found")

    def process(self):
        try:
            hosts = {f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}"}
            host = self.headers.get("Host", "")
            origin = self.headers.get("Origin")
            parsed = urlsplit(self.path)
            self.cors_origin = origin if parsed.path.startswith("/player/v1/") and origin in self.server.player_origins else None
            if host not in hosts or (origin and origin != "http://" + host and not self.cors_origin):
                raise ledger.ApiError(403, "untrusted_origin")
            if self.command == "OPTIONS":
                if not self.cors_origin:
                    raise ledger.ApiError(403, "untrusted_origin")
                return self.finish_response(204, b"")
            if self.command == "GET" and parsed.path == "/player/v1/status":
                return self.finish_response(200, {"service":"star-journey-player", "version":1})
            if not parsed.path.startswith(("/ops/", "/player/", "/v1/gm/")) and self.command == "GET":
                return self.serve_static(parsed.path)
            with ledger.connect(self.server.database) as db:
                registration = self.command == "POST" and parsed.path == "/player/v1/device/register"
                user = None if registration else ledger.authenticate(db, self.headers.get("Authorization"))
                archive_upload = self.command == "POST" and parsed.path == memory_archives.ROUTE
                if archive_upload and user["source"] != "device":
                    raise ledger.ApiError(403, "registered_device_required")
                payload = None
                if self.command == "POST":
                    if self.headers.get_content_type() != "application/json":
                        raise ledger.ApiError(415, "json_required")
                    length = self.headers.get("Content-Length", "")
                    limit = memory_archives.MAX_BODY if archive_upload else 32_768
                    if not re.fullmatch(r"[0-9]{1,7}", length) or not 0 < int(length) <= limit:
                        raise ledger.ApiError(413, "invalid_body_length")
                    try:
                        raw = self.rfile.read(int(length))
                        if len(raw) != int(length):
                            raise ledger.ApiError(422, "incomplete_json")
                        payload = json.loads(raw)
                    except (ValueError, UnicodeError, RecursionError):
                        raise ledger.ApiError(422, "invalid_json") from None
                if registration:
                    body = ledger.register_device(db, payload)
                    status = 200 if body["duplicate"] else 201
                elif archive_upload:
                    body = memory_archives.store(self.server.archives, user["public_uid"], payload,
                                                 self.headers["Authorization"].partition(" ")[2])
                    status = 200 if body["duplicate"] else 201
                elif self.command == "GET" and parsed.path == "/ops/v1/memory-archives":
                    authorize(user, READ_ROLES)
                    query = parse_qs(parsed.query)
                    body = memory_archives.summaries(self.server.archives, query.get("public_uid", [""])[0],
                                                     offset_value(query))
                    status = 200
                else:
                    status, body = dispatch(db, user, self.command, parsed.path, parse_qs(parsed.query),
                                            self.headers.get("Idempotency-Key"), payload)
            # The transaction has committed before its success is visible to the client.
            self.finish_response(status, body)
        except ledger.ApiError as exc:
            self.finish_response(exc.status, {"error_code": exc.code, "request_id": ledger.ident("req_")})
        except sqlite3.OperationalError as exc:
            transient = getattr(exc, "sqlite_errorcode", None) in (sqlite3.SQLITE_BUSY, sqlite3.SQLITE_LOCKED)
            self.finish_response(503 if transient else 500, {"error_code": "storage_unavailable", "request_id": ledger.ident("req_")})
        except sqlite3.DatabaseError:
            self.finish_response(500, {"error_code": "transaction_failed", "request_id": ledger.ident("req_")})

    do_GET = do_POST = do_PUT = do_OPTIONS = process


class ArchiveServer(ThreadingHTTPServer):
    # Called by serve_forever even when no client connects. A failed sweep is retried.
    def service_actions(self):
        if monotonic() >= self.next_sweep:
            self.next_sweep = monotonic() + 1
            try:
                memory_archives.purge(self.archives)
            except sqlite3.Error:
                print("Private archive cleanup deferred after a storage error.", file=sys.stderr)
            else:
                self.next_sweep = monotonic() + self.sweep_interval


def server(database, port, player_origins=()):
    for origin in player_origins:
        parsed = urlsplit(origin)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password or origin != "https://"+parsed.netloc or "*" in origin:
            raise ValueError("player origin must be an exact HTTPS origin without a path")
    ledger.initialize(database)
    with ledger.connect(database) as db:
        db.executescript(purchases.SCHEMA)
    archives = memory_archives.initialize(database)
    srv = ArchiveServer(("127.0.0.1", port), Handler)
    srv.archives = archives
    srv.sweep_interval = 30
    srv.next_sweep = monotonic() + srv.sweep_interval
    srv.database = database
    srv.player_origins = frozenset(player_origins)
    return srv


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", required=True, type=Path, help="private SQLite file outside the repository")
    commands = parser.add_subparsers(dest="cmd", required=True)
    run = commands.add_parser("serve")
    run.add_argument("--port", type=int, default=8765)
    run.add_argument("--player-origin", action="append", default=[], help="allow this exact HTTPS origin for player routes only")
    issue = commands.add_parser("issue", help="issue or rotate a local operator/player credential")
    issue.add_argument("--role", choices=["issuer","viewer","player"], required=True)
    issue.add_argument("--staff-id", help="stable, non-identifying staff code")
    issue.add_argument("--uid", help="reissue access to an already provisioned player after operator verification")
    issue.add_argument("--token-out", type=Path, required=True, help="new private file outside the repository")
    revoke = commands.add_parser("revoke", help="invalidate every token for the selected actor")
    revoke.add_argument("actor", help="staff/<operator> or player/<public_uid>")
    args = parser.parse_args()
    os.umask(0o077)
    private_paths = [args.db] + ([args.token_out] if args.cmd == "issue" else [])
    if any(path.resolve().is_relative_to(GAME.parent) for path in private_paths):
        parser.error("choose a private database and credential path outside the repository")
    if args.cmd == "issue" and ((args.role == "player" and args.staff_id) or (args.role != "player" and args.uid)):
        parser.error("choose --staff-id for staff or --uid for an existing player")
    args.db.parent.mkdir(parents=True, exist_ok=True)
    if args.cmd == "serve":
        with server(args.db, args.port, args.player_origin) as http:
            print(f"Open http://127.0.0.1:{http.server_port}/04_idle_party/admin/", flush=True)
            http.serve_forever()
    else:
        ledger.initialize(args.db)
        with ledger.connect(args.db) as db:
            if args.cmd == "revoke":
                count = ledger.revoke(db, args.actor)
                print(f"Revoked {count} credential(s)")
                return
            token, uid = ledger.issue(db, args.role, args.staff_id, args.uid)
            # 'x' stops a typo from replacing an existing secret and rolls back issuance.
            with args.token_out.open("x",encoding="ascii") as f:
                f.write(token + "\n")
        print("Credential saved to private file." + (f" Player UID: {uid}" if uid else ""))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as err:
        sys.exit(str(err))
