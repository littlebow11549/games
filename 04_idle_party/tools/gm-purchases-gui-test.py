"""Exercise GM paging and approval receipts with an isolated, mutable 112-order queue."""
import functools
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def check(browser, origin):
    page = browser.new_page(viewport={"width": 390, "height": 844}, locale="zh-TW")
    try:
        page.goto(origin + "/04_idle_party/admin/")
        expect(page.locator("[data-gm-purchases]")).to_have_count(0)
        page.evaluate("""async () => {
            const {mountPurchaseQueue} = await import('./purchase-queue.js');
            const orders = Array.from({length:112}, (_, id) => ({
                id:id+1, status:id < 56 ? 'pending' : 'approved',
                public_uid:'SJ-0123456789ABCDEF', amount:80, pack_id:'petal',
                created_at:'2026-12-15T08:00:00Z'
            }));
            window.offsets = [];
            window.writes = [];
            window.failNextPage = false;
            const request = async (path, options = {}) => {
                if (options.method === 'POST') {
                    if (path !== 'purchases/approve') throw Error('Unexpected route');
                    window.writes.push(options.body.id);
                    const item = orders.find(o => o.id === options.body.id);
                    item.status = 'approved';
                    return {purchase:item};
                }
                const url = new URL(path, location.href);
                const limit = Number(url.searchParams.get('limit'));
                const offset = Number(url.searchParams.get('offset'));
                if (limit !== 50) throw Error('Unexpected limit');
                window.offsets.push(offset);
                if (window.failNextPage) {window.failNextPage = false; throw Error('Offline');}
                const sorted = [...orders].sort((a,b) => Number(b.status === 'pending') -
                    Number(a.status === 'pending') || a.id-b.id);
                return {purchases:sorted.slice(offset,offset+limit),has_more:offset+limit<orders.length};
            };
            mountPurchaseQueue(document.querySelector('main'),request,new AbortController().signal);
        }""")
        page.locator("[data-gm-purchases]").click()
        rows = page.locator("[data-purchase-id]")
        more = page.locator("[data-purchase-more]")
        expect(rows).to_have_count(50)
        expect(more).to_be_visible()
        page.evaluate("window.failNextPage=true")
        more.click()
        expect(page.get_by_text("讀取申請失敗",exact=False)).to_be_visible()
        expect(rows).to_have_count(50)
        more.click()
        expect(rows).to_have_count(100)
        more.click()
        expect(rows).to_have_count(112)
        expect(more).to_be_hidden()
        assert page.evaluate("JSON.stringify(offsets) === '[0,50,50,100]'")
        page.locator('[data-purchase-approve="55"]').click()
        expect(page.locator("[data-purchase-receipt]")).to_contain_text("回執 55 · 已核准")
        expect(rows).to_have_count(50)
        assert page.evaluate("offsets.at(-1) === 0 && JSON.stringify(writes) === '[55]'")
        more.click()
        expect(page.locator('[data-purchase-id="55"]')).to_contain_text("已核准")
        expect(page.locator('[data-purchase-approve="55"]')).to_have_count(0)
        expect(page.locator('[data-purchase-approve="56"]')).to_be_visible()
    finally:
        page.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=which("chromium"))
                check(browser, f"http://127.0.0.1:{server.server_port}")
                browser.close()
            print("PASS 112 purchases, retry, paging, approval receipt and first-page refresh")
        finally:
            server.shutdown()
