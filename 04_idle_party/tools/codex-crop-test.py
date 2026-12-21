"""Check the actual painted codex crops, original-art modal and focus on resize."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from os import getenv
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat
from playwright.sync_api import expect, sync_playwright
from registration_fixture import isolate_device_endpoints, register_for_test

GAME = Path(__file__).resolve().parents[1]
EVIDENCE = Path(getenv('CODEX_CROP_EVIDENCE')) if getenv('CODEX_CROP_EVIDENCE') else None
EXAMPLES = {'queen':('瑟菲菈',.51,.29), 'frostbear':('霜垣',.63,.21), 'kuroha':('梨栖',.50,.28), 'yaocen':('曜岑',.60,.23)}


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def preview(page, hero, path, reference_path=None):
    selector=page.locator('#codex-roster-select')
    selector.focus()
    selector.select_option(hero)
    image = page.locator('#codex-sheet')
    expect(image).to_be_visible()
    result = image.evaluate("""async (img, file) => {
        await img.decode();
        if (img.currentSrc!==new URL(file,location.href).href) throw Error('wrong source');
        const button=img.closest('button'), frame=button.parentElement;
        const rect=e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height];
        return {frame:[frame.clientWidth,frame.clientHeight], size:[button.clientWidth,button.clientHeight],
            sheet:rect(img),button:rect(button),natural:[img.naturalWidth,img.naturalHeight],
            fit:getComputedStyle(img).objectFit, position:getComputedStyle(img).objectPosition};
    }""",path)
    assert result['fit']=='cover' and result['size']==result['frame'],(hero,result)
    assert all(abs(a-b)<=1 for a,b in zip(result['sheet'],result['button'])),(hero,result)
    button = page.locator('.codex-open-art')
    actual = Image.open(BytesIO(button.screenshot(animations='disabled'))).convert('RGB')
    with Image.open(reference_path or GAME/path) as art:
        assert list(art.size)==result['natural']
        w,h=result['size']
        scale=max(w/art.width,h/art.height)
        left,top=[float(v.removesuffix('px')) for v in result['position'].split()]
        assert left<=.01 and top<=.01 and left+scale*art.width>=w-.01 and top+scale*art.height>=h-.01
        if hero in EXAMPLES:
            name,x,y=EXAMPLES[hero]
            assert .09 < (x*art.width*scale+left)/w < .91
            assert .03 < (y*art.height*scale+top)/h < .71
        check_pixels(hero,actual,art,w,h,scale,left,top)
    return actual


def check_pixels(hero,actual,art,w,h,scale,left,top):
    box=(max(0,-left/scale),max(0,-top/scale),min(art.width,(w-left)/scale),min(art.height,(h-top)/scale))
    reference=art.convert('RGB').resize(actual.size,Image.Resampling.BILINEAR,box=box)
    # Compare physical pixels on all four sides, away from the rounded border.
    # A smaller centered button with empty side bands fails this comparison.
    expected_small=reference.resize((48,48),Image.Resampling.BILINEAR)
    actual_small=actual.resize((48,48),Image.Resampling.BILINEAR)
    diff=ImageChops.difference(actual_small,expected_small)
    for band in [(3,3,10,45),(38,3,45,45),(3,3,45,10),(3,38,45,45)]:
        assert max(ImageStat.Stat(diff.crop(band)).mean)<15,(hero,band,ImageStat.Stat(diff.crop(band)).mean)


def inspect_full(page, hero, path, width, reference_path=None):
    trigger=page.locator('.codex-open-art') if hero=='kuroha' else page.locator('[data-codex-zoom]')
    trigger.click()
    art=page.locator('#card-viewer:modal [data-art-image]')
    expect(art).to_be_visible()
    data=art.evaluate("""async i=>{
        await i.decode();
        const r=i.getBoundingClientRect(),s=i.closest('[data-art-stage]').getBoundingClientRect();
        return [i.getAttribute('src'),i.naturalWidth,i.naturalHeight,getComputedStyle(i).objectFit,
            ['left','right','top','bottom'].every(k=>Math.abs(r[k]-s[k])<1),
            s.width,s.height,getComputedStyle(i).objectPosition];
    }""")
    actual=Image.open(BytesIO(art.screenshot(animations='disabled'))).convert('RGB')
    with Image.open(reference_path or GAME/path) as original:
        assert data[:5]==[path,*original.size,'cover',True],data
        w,h,pos=data[5:]
        scale=max(w/original.width,h/original.height)
        x,y=[float(v.removesuffix('%'))/100 for v in pos.split()]
        left,top=(w-original.width*scale)*x,(h-original.height*scale)*y
        check_pixels(hero,actual,original,w,h,scale,left,top)
    if EVIDENCE and width==390 and hero in EXAMPLES:
        page.screenshot(path=EVIDENCE / f'{width}-{EXAMPLES[hero][0]}-放大立繪.png')
    page.keyboard.press('Escape')
    expect(trigger).to_be_focused()
    expect(page.locator('#codex-roster-select')).to_have_value(hero)
    return actual


def exercise(browser, base, size, landscape_control=False):
    width,height=size
    ctx=browser.new_context(viewport={'width':width,'height':height},
                            is_mobile=width<600,has_touch=width<600,reduced_motion='reduce')
    ctx.route('**/*',lambda route:route.continue_() if urlsplit(route.request.url).hostname=='127.0.0.1' else route.abort())
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    isolate_device_endpoints(page)
    # All 36 current hero cards are portrait. Supply Frostbear's real, landscape
    # sheet at his own art URL in a separate localhost context to exercise that
    # source orientation without changing the game or the published evidence.
    if landscape_control:
        landscape=GAME/'assets/runtime/pic/archive/frostbear-archive.webp'
        ctx.route('**/heroes-r2/frostbear-card.webp',lambda route:route.fulfill(path=landscape,content_type='image/webp'))
    page.goto(base)
    register_for_test(page)
    page.locator('#entry-go').click()
    guide=page.get_by_role('button',name='帶隊出發')
    if guide.is_visible():
        guide.click()
    if page.locator('#pause').is_enabled():
        page.locator('#pause').click()
    page.locator('.station-trigger').click()
    page.locator('#station-menu [data-codex-open]').click()
    cards=page.evaluate("""async()=>{
        const {ROSTER}=await import('./js/model.js');
        const {cardArt}=await import('./js/card-art.js');
        return ROSTER.map(h=>[h.id,h.name,cardArt(h.id)]);
    }""")
    assert len(cards)==36
    if landscape_control:
        path=next(r[2] for r in cards if r[0]=='frostbear')
        preview(page,'frostbear',path,reference_path=landscape)
        inspect_full(page,'frostbear',path,width,reference_path=landscape)
        assert not errors,errors
        ctx.close()
        print('PASS landscape source: actual 3000×2000 Frostbear sheet covers the quick preview and covers the portrait viewer.',flush=True)
        return
    apertures=set()
    full_sizes=set()
    proofs=[]
    for hero,name,path in cards:
        sample=preview(page,hero,path)
        apertures.add(sample.size)
        if EVIDENCE and hero in EXAMPLES:
            page.screenshot(path=EVIDENCE/f'{width}-{EXAMPLES[hero][0]}-人物誌.png')
        large=inspect_full(page,hero,path,width)
        full_sizes.add(large.size)
        if EVIDENCE and width==390:
            proofs.append((name,sample,large))
    assert len(full_sizes)==1,(size,full_sizes)
    assert len(apertures)==1,(size,apertures)
    for index,caption,h in [(1,'預覽',153),(2,'放大立繪',392)]:
        if not proofs:
            continue
        w=196
        board=Image.new('RGB',(6*w,6*(h+27)),'#251d2d')
        draw=ImageDraw.Draw(board)
        font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',15,index=3)
        for i,row in enumerate(proofs):
            name,sample=row[0],row[index]
            x,y=(i%6)*w,(i//6)*(h+27)
            sample.thumbnail((w-4,h),Image.Resampling.LANCZOS)
            board.paste(sample,(x+(w-sample.width)//2,y))
            draw.text((x+7,y+h+2),name,font=font,fill='#ffe8c8')
        board.save(EVIDENCE/f'390-36位角色{caption}對照.webp',lossless=True)
    if width==1366:
        # A desktop resize changes the crop axis; the existing selection must reframe.
        hero='yaocen'
        path=next(row[2] for row in cards if row[0]==hero)
        preview(page,hero,path)
        page.set_viewport_size({'width':730,'height':650})
        page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        before=page.locator('#codex-sheet').evaluate('i=>getComputedStyle(i).objectPosition')
        preview(page,hero,path)
        after=page.locator('#codex-sheet').evaluate('i=>getComputedStyle(i).objectPosition')
        assert before==after,(before,after)
    assert not errors,errors
    print(f'PASS {width}×{height}: 36 physical edge-to-edge previews {apertures}, 36 full portraits {full_sizes} and keyboard return.',flush=True)
    ctx.close()


if __name__=='__main__':
    if EVIDENCE:
        EVIDENCE.mkdir(parents=True,exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=GAME)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=which('chromium'))
                for size in [(320,568),(390,844),(1366,900)]:
                    exercise(browser,f'http://127.0.0.1:{server.server_port}/',size)
                exercise(browser,f'http://127.0.0.1:{server.server_port}/',(1366,900),landscape_control=True)
                browser.close()
        finally:
            server.shutdown()
