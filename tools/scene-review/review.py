"""Offline scene inspection for the games repository. See SKILL.md."""
import argparse
import hashlib
import json
import mimetypes
import shutil
import base64
import subprocess
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit, unquote

from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ORIGIN = "http://127.0.0.1:8173"
GAMES = {
    "01": ("01_memory_crash/index.html?classic", 390, 844),
    "02": ("02_brave_guy/play.html?dev=all", 390, 844),
    "03": ("03_endless_war/index.html?dev=all", 844, 390),
    "04": ("04_idle_party/field-review.html", 390, 430),
}
# Local virtual origin. No server socket, account cookies or remote services.
def serve(route, root, game, record):
    url = urlsplit(route.request.url)
    if url.scheme not in ("http", "https") or f"{url.scheme}://{url.netloc}" != ORIGIN:
        record["blocked"].append(url.hostname)
        return route.abort()
    rel = unquote(url.path).lstrip("/")
    if rel == "favicon.ico":
        return route.fulfill(status=204)
    if game == "04" and rel == GAMES["04"][0]:
        return route.fulfill(content_type="text/html",body="""<meta name="viewport" content="width=device-width, initial-scale=1"><style>*{margin:0}canvas{display:block;width:100vw;height:100vh}</style>
          <canvas id="trail"></canvas><script>window.reviewImages=new Set()
          window.Image=class extends Image{constructor(...a){super(...a);reviewImages.add(this)}}</script>""")
    if game == "03" and rel == "03_endless_war/data/asset-list.js":
        # Skip the background download of every chapter. Visible requests still hit disk.
        record["backgroundPreload"]=False
        return route.fulfill(content_type="text/javascript",body="globalThis.EW_ASSETS={};")
    path = (root/rel).resolve()
    if path.is_dir():
        path = (path/"index.html").resolve()
    if not path.is_relative_to(root) or not path.is_file() or any(
            x.startswith(".") for x in path.relative_to(root).parts):
        record["missing"].append(rel)
        return route.fulfill(status=404,body="Not found")
    mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
    if game == "04" and record.get("study") and rel=="04_idle_party/js/scene.js":
        # One local A/B variable. Do not change collision, combat state or shipped sources.
        code=path.read_text()
        old="front?3.7:1.0"
        if code.count(old)!=1:
            record["errors"].append("Formation study needs updated source")
            return route.abort()
        return route.fulfill(content_type=mime,body=code.replace(old,"front?3.7:0.1"))
    if game == "02" and rel == "02_brave_guy/js/main.js":
        # Add access only in this browser context, never to production JS.
        code = path.read_text() + "\nwindow.review3D={THREE,scene,renderer,camera};"
        return route.fulfill(content_type=mime,body=code)
    return route.fulfill(path=path,content_type=mime)

def capture(page, out, record, label, state=None, raw=None):
    expected = record["geometry"] if raw is not None else None
    if raw is None:
        raw=page.screenshot(timeout=20000)
    (out/(label+".png")).write_bytes(raw)
    im=Image.open(BytesIO(raw)).convert("L")
    size = [expected["width"], expected["height"]] if expected else record["pixels"]
    if list(im.size)!=size:
        raise ValueError(f"{label}: capture {im.size} differs from {size}")
    stat=ImageStat.Stat(im)
    record["shots"][label] = dict(size=im.size,sha256=hashlib.sha256(raw).hexdigest(),
        luma=round(stat.mean[0],2),deviation=round(stat.stddev[0],2),state=state)
    if stat.stddev[0]<2:
        raise ValueError("Nearly uniform frame: "+label)

def run(page, out, record, key, args):
    def shot(label, state=None):
        capture(page,out,record,label,state)
    if key == "04":
        page.evaluate((HERE/"field.js").read_text(),dict(region=args.region,time=args.time))
        record["movingFrameWithReadback"]=page.evaluate("bench()")
        for mode in ["march","advance","battle"]:
            state=page.evaluate("fieldShot",mode)
            if [state["width"],state["height"]]!=record["pixels"]:
                raise ValueError("Canvas and viewport sizes differ")
            shot(mode,state)
        if record["shots"]["advance"]["sha256"]==record["shots"]["march"]["sha256"]:
            raise ValueError("No movement")
    elif key == "01":
        # The start button floats continuously. Tap its centre rather than waiting for stillness.
        start=page.locator("#btnStart")
        start.wait_for(state="visible")
        box=start.bounding_box()
        page.touchscreen.tap(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
        if page.locator("#skipIntro").is_visible():
            page.locator("#skipIntro").click()
        for selector in ("#btnArcade","#btnCloseModal"):
            page.locator(selector).click()
        page.wait_for_selector("#board .gem.lit")
        page.wait_for_function("""()=>{const el=document.querySelector('#board .gem.lit')
         return el && Number(getComputedStyle(el, '::before').opacity)>.4}""",timeout=3000)
        shot("flash",page.evaluate("""()=>({gems:document.querySelectorAll('#board .gem').length,
            lit:[...document.querySelectorAll('#board .gem')].findIndex(g=>g.matches('.lit'))})"""))
        page.wait_for_selector("#board:not(.locked) .gem")
        page.wait_for_function("""()=>document.querySelector('.game-banner').getAnimations().every(a=>a.playState==='finished')
            && document.querySelector('#board:not(.locked)')""",timeout=3000)
        shot("turn",{"accepting":True})
    elif key == "02":
        page.wait_for_function("()=>window.__booted && window.__dev && window.review3D", timeout=90000)
        page.evaluate("()=>__dev.start('1-0','brave')")
        page.wait_for_function("""()=>{__dev.skipDialog();const s=__dev.state()
          return s.phase==='playing' && !s.dialog && s.time>1.4}""",timeout=90000)
        page.evaluate("()=>__dev.warp(0,0)")
        page.wait_for_function("()=> {const p=__dev.hero();return p.y>100 && p.y<innerHeight-120}")
        shot("play",page.evaluate("()=>({...__dev.state(),hero:__dev.hero()})"))
        passes=page.evaluate((HERE/"passes.js").read_text())
        record["geometry"]=passes["metadata"]
        for name in ("final","clay","wire"):
            capture(page,out,record,name,raw=base64.b64decode(passes["images"][name]))
    elif key == "03":
        frame=page.wait_for_selector("#ew-h5",state="attached").content_frame()
        frame.wait_for_selector('html[data-ready="1"]',state="attached",timeout=45000)
        frame.evaluate("()=>__dev.kaiju(1,{seed:5,onStart:b=>window.reviewBattle=b})")
        # Hold a real active simulation frame, then allow the host to composite it.
        frame.wait_for_function("""()=>{
            const b=window.reviewBattle
            if(b.ui!=='clash'||document.querySelectorAll('#kj.clashing .tg.on').length<2)return false
            cancelAnimationFrame(b.raf)
            return true
        }""",timeout=45000)
        frame.evaluate("""async ()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)}""")
        state=frame.evaluate("""()=>({...window.reviewBattle.snapshot(),seed:5,
            targets:document.querySelectorAll('#kj .tg.on').length})""")
        if state['ui']!='clash' or state['targets']<2:
            raise ValueError(f"Duel no longer active: {state}")
        shot("clash", state)
    else:
        page.wait_for_selector(args.ready,state="visible")
        page.evaluate("document.fonts.ready")
        shot("play",{"ready":args.ready})

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument("--root",type=Path,default=Path.cwd())
    cli.add_argument("--game",choices=[*GAMES,"all","custom"],default="all")
    cli.add_argument("--out",type=Path,required=True)
    cli.add_argument("--region",type=int,choices=range(1,11),default=10)
    cli.add_argument("--time",type=float,default=3.0)
    cli.add_argument("--study",action="store_true",help="Only in 04, test a wider row gap")
    cli.add_argument("--path")
    cli.add_argument("--ready")
    cli.add_argument("--dpr",choices=(1,2),default=1,type=int)
    cli.add_argument("--size",nargs=2,type=int)
    args=cli.parse_args()
    if args.game=="custom" and not(args.path and args.ready):
        cli.error("custom requires --path and --ready")
    if args.path:
        parts=urlsplit(args.path)
        if parts.scheme or parts.netloc or parts.path.startswith("/") or ".." in Path(unquote(parts.path)).parts:
            cli.error("Use a relative local path")
    if not 0<=args.time<=3600 or args.size and not all(100<=n<=4096 for n in args.size):
        cli.error("Invalid time or viewport")
    root=args.root.resolve()
    args.out.mkdir(parents=True,exist_ok=False)
    rev=subprocess.run(["git","rev-parse","HEAD"],cwd=root,capture_output=True,text=True).stdout.strip() if shutil.which("git") else ""
    report=dict(revision=rev,games={})
    good=True
    with sync_playwright() as pw, pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader"]) as browser:
        report["browser"]=browser.version
        for key in (GAMES if args.game=="all" else [args.game]):
            path,w,h=GAMES.get(key,(args.path,390,844))
            if args.size: w,h=args.size
            out=args.out/key
            out.mkdir()
            rec=dict(path=path,viewport=[w,h],pixels=[w*args.dpr,h*args.dpr],missing=[],blocked=[],errors=[],shots={})
            rec["study"]=(args.study and key=="04")
            report["games"][key]=rec
            ctx=browser.new_context(viewport=dict(width=w,height=h),has_touch=True,
                is_mobile=True,device_scale_factor=args.dpr,locale="zh-TW",service_workers="block")
            ctx.route("**/*",lambda r:serve(r,root,key,rec))
            ctx.route_web_socket("**/*",lambda ws:ws.close())
            if key=="01":
                ctx.add_init_script("""let seedForReview=19
                  Math.random=()=>((seedForReview=Math.imul(seedForReview,1664525)+1013904223>>>0)/4294967296)""")
                rec["seed"]=19
            page=ctx.new_page()
            page.set_default_timeout(20000)
            page.on("pageerror",lambda e:rec["errors"].append(str(e)[:300]))
            try:
                page.goto(ORIGIN+"/"+path,wait_until="domcontentloaded",timeout=60000)
                run(page,out,rec,key,args)
            except Exception as exc:
                rec["errors"].append(str(exc)[:500])
                try: page.screenshot(path=out/"debug.png",timeout=3000)
                except Exception: pass
            finally:
                ctx.close()
            rec["ok"]=bool(rec["shots"]) and not (rec["missing"] or rec["errors"])
            good &= rec["ok"]
            print(key, list(rec["shots"]), rec["errors"][:2], rec["missing"][:4],flush=True)
            (args.out/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False))
    raise SystemExit(0 if good else 1)

if __name__=="__main__":
    main()
