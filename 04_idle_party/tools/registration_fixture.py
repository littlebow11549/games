"""Exercise actual enrollment while keeping synthetic identities off public services."""
import re
import secrets
from urllib.parse import urlsplit

def isolate_device_endpoints(page):
    context = page.context
    if getattr(context, "_star_device_routes", False):
        return
    context._star_device_routes = True
    # Older gameplay checks run against a static file server. Give those checks a
    # private in-memory account; the account integration suite uses the real Worker.
    accounts = {}

    def account_api(route):
        request = route.request
        path = urlsplit(request.url).path.removeprefix("/player/v1/")
        token = request.headers.get("authorization")
        account = accounts.get(token)
        if path == "season":
            return route.fulfill(json={"season":"r5","active":True,"rewards_total":10,"rewards_claimed":10})
        if request.headers.get("x-journey-season") != "r5":
            return route.fulfill(status=409, json={"error_code":"season_mismatch"})
        if path == "accounts/register" and token:
            if request.post_data_json != {"season":"r5"}:
                return route.fulfill(status=409, json={"error_code":"season_mismatch"})
            if account is None:
                account = {"season":"r5","public_uid":"SJ-"+secrets.token_hex(8).upper(),
                           "reward":{"rank":None,"stones":0},"writer_epoch":1,
                           "version":0,"is_writer":True,"snapshot":None}
                accounts[token] = account
            return route.fulfill(status=201,json=account)
        if not account:
            return route.fulfill(status=401,json={"error_code":"registered_device_required"})
        if path == "me/save" and request.method == "PUT":
            put = request.post_data_json
            if put["version"] != account["version"]:
                return route.fulfill(status=409,json={"error_code":"save_version_conflict"})
            account["version"] += 1
            account["snapshot"] = put["snapshot"]
        return route.fulfill(json=account)

    context.route(re.compile(r"/player/v1/(?:season|accounts/register|me/(?:save|account))(?:[?]|$)"),account_api)
    context.route("**/player/v1/status", lambda route: route.fulfill(status=200, content_type="text/html", body=""))
    context.route(re.compile(r"^https://raw\.githubusercontent\.com/littlebow11549/games/.+/ops/grants-v1\.json(?:\?|$)"),
                  lambda route: route.fulfill(status=200, json={"schema":1,"season":"r3","recipients":{}}))
    context.route(re.compile(r"^https://raw\.githubusercontent\.com/littlebow11549/games/.+/ops/grants-r5\.json(?:\?|$)"),
                  lambda route: route.fulfill(status=200, json={"schema":1,"season":"r5","recipients":{}}))
    def registry(route):
        headers = {"Access-Control-Allow-Origin":"*", "Access-Control-Allow-Methods":"POST,OPTIONS",
                   "Access-Control-Allow-Headers":"Content-Type"}
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers=headers)
        uid = route.request.post_data_json["uid"]
        return route.fulfill(status=201, headers=headers, json={"uid":uid, "registered":True, "created":True})
    context.route(re.compile(r"^https://[^/]+\.chatgpt\.site/v1/devices(?:\?|$)"), registry)

def register_for_test(page):
    isolate_device_endpoints(page)
    page.locator("#device-register").click()
    page.wait_for_function("document.querySelector('#device-enrollment').hidden || document.querySelector('#account-continue')?.getClientRects().length")
    if page.locator("#account-continue").is_visible():
        page.locator("#account-continue").click()
    page.locator("#device-enrollment").wait_for(state="hidden")
