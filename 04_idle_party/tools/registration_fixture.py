"""Exercise actual enrollment while keeping synthetic identities off public services."""
import re

def isolate_device_endpoints(page):
    context = page.context
    if getattr(context, "_star_device_routes", False):
        return
    context._star_device_routes = True
    context.route("**/player/v1/status", lambda route: route.fulfill(status=200, content_type="text/html", body=""))
    context.route(re.compile(r"^https://raw\.githubusercontent\.com/littlebow11549/games/.+/ops/grants-v1\.json(?:\?|$)"),
                  lambda route: route.fulfill(status=200, json={"schema":1,"season":"r3","recipients":{}}))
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
    page.locator("#device-enrollment").wait_for(state="hidden")
