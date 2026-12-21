"""Exercise the production road projection with a fixed camera path and real party art."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from os import getenv
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=getenv('FIELD_EVIDENCE')
class Files(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def check(browser,w,h,dpr,missing=False):
    page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=dpr)
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.route('**/probe',lambda r:r.fulfill(content_type='text/html',body='<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas id="trail"></canvas>'))
    page.goto(f'http://127.0.0.1:{server.server_port}/probe')
    ids=page.evaluate("""async()=>{
      const {createScene}=await import('./js/scene.js');
      const {createState,act}=await import('./js/model.js');
      const {DUNGEONS}=await import('./js/dungeons.js');
      const c=document.querySelector('canvas');
      const s=createState(true);
      for(const [slot,id] of ['frostbear','yaocen','queen','kuroha'].entries()) act(s,'swap',{slot,id});
      const scene=createScene(c,{party:s.party});
      let clock=0;
      window.frame=()=>{scene.render(s,clock+=.11);return c.hasAttribute('data-painted-field')};
      window.moveToRegion=i=>{
        s.stage=(i+1)*3;s.distance=300*(i+1)-32;s.phase='march';s.enemy=null;s.mainNodeIndex=i*50+46;
        return frame();
      };
      window.battle=i=>{act(s,'visitDungeon',{index:i});s.enemy.windup=1;frame();return s.phase;};
      window.advanceField=()=>{s.distance+=.55;frame()};
      window.end=()=>scene.destroy();
      return DUNGEONS.map(d=>d.id)
    }""")
    def capture(name):
        if OUT:
            page.screenshot(path=str(Path(OUT)/(str(w)+'-'+name+'.png')))
    if missing:
        # Fresh page prevents a previously decoded stone tile masking the 404.
        page.route('**/expedition-25e/stone.webp',lambda r:r.fulfill(status=404,body='missing'))
        page.evaluate("""()=>{
          const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage;
          window.observed=new Set();
          ctx.drawImage=function(source,...args){
            if(source.src) observed.add(source.src.split('/').pop());
            if(source.width===512 && source.height===1024)observed.add('fallback-deck');
            return draw.call(this,source,...args);
          }
        }""")
        page.evaluate('moveToRegion',9)
        page.wait_for_function("""()=>{frame();return ['dawn-gate.webp','sun-pillar.webp','fallback-deck'].every(x=>observed.has(x))}""",timeout=4500)
        assert not page.evaluate('frame()')
        assert page.evaluate('battle',9)=='battle'
        assert not errors,errors
        page.evaluate('end()')
        page.close()
        print('PASS 404 preserves district art and projected deck')
        return
    held=[]
    page.route('**/expedition-25e/stone.webp',lambda r:held.append(r),times=1)
    for i in [9,*range(9)]:
        page.evaluate('moveToRegion',i)
        if i==9:
            page.wait_for_function("performance.getEntriesByType('resource').some(e=>e.name.endsWith('/sun-pillar.webp'))")
            assert held and not page.evaluate('frame()')
            held.pop().continue_()
        page.wait_for_function('frame()',timeout=4500)
        if i==9:
            files=page.evaluate("performance.getEntriesByType('resource').filter(e=>e.name.includes('/expedition-25e/')).map(e=>e.name.split('/').pop())")
            assert sorted(files)==['dawn-gate.webp','stone.webp','sun-pillar.webp'],files
        capture(ids[i])
        assert page.evaluate("""()=>{
          const sample=()=>trail.getContext('2d').getImageData(trail.width*.48,trail.height*.94,24,12).data.join();
          const before=sample();
          for(let j=0;j<12;j++)advanceField();
          return before!==sample();
        }""")
        assert page.evaluate('battle',i)=='battle'
        if i in (0,9): capture(ids[i]+'-battle')
    assert not errors,errors
    page.evaluate('end()')
    page.close()
    print('PASS',w,h,dpr,'ten painted environments, marches and encounters')

if __name__=='__main__':
    if OUT: Path(OUT).mkdir(parents=True,exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Files,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw,pw.chromium.launch(executable_path=which('chromium')) as browser:
            check(browser,390,430,2,missing=True)
            for size in [(390,430,2),(320,316,1),(460,500,1)]:
                check(browser,*size)
        server.shutdown()
