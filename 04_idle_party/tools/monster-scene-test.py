"""Verify the actual image used in the field, from approach to the instant of combat."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from shutil import which
from os import getenv
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def run(browser,base,width,height,dpr,motion):
    out=getenv("MONSTER_EVIDENCE")
    if out: Path(out).mkdir(parents=True,exist_ok=True)
    p=browser.new_page(viewport=dict(width=width,height=height),device_scale_factor=dpr,reduced_motion=motion)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.route("**/probe",lambda r:r.fulfill(content_type="text/html",body='<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas id="trail"></canvas>'))
    p.goto(base+"probe")
    p.evaluate("""async()=>{
      const {createScene}=await import('./js/scene.js');
      const {createState,act,encounter}=await import('./js/model.js');
      const {mainNode}=await import('./js/main-route.js');
      const {monsterArt}=await import('./js/monster-art.js');
      const c=trail.getContext('2d'),draw=c.drawImage.bind(c);
      let target,frames,clock=0;
      const s=createState(true);
      for(const [slot,id] of ['frostbear','yaocen','queen','kuroha'].entries())act(s,'swap',{slot,id});
      const scene=createScene(trail,{party:s.party});
      c.drawImage=(img,...args)=>{
        if(img.src?.includes('/monsters-art10/'))frames.push(img.src);
        return draw(img,...args);
      };
      window.paint=()=>{
        frames=[];scene.render(s,clock+=.1);
        if(frames.some(x=>x!==target.url))throw Error('Wrong enemy '+frames+' expected '+target.name);
        return frames.length===1 && trail.hasAttribute('data-painted-field');
      };
      window.approach=i=>{
        const node=mainNode(i,'fixed-district');
        s.mainNodeIndex=i;s.stage=node.legacyWorldStage;s.phase='march';s.enemy=null;
        s.distance=node.distance-3;target=monsterArt(node.name);paint();return target.id
      };
      window.engage=()=>{s.distance+=3;encounter(s);s.enemy.windup=s.enemy.elite?1:0;return s.enemy.name===target.name && paint()};
      window.finish=()=>scene.destroy();
    }""")
    ids=set()
    for i in range(10):
        for offset in (1,36,50):
            key=p.evaluate('approach',i*50+offset)
            p.wait_for_function('paint()',timeout=5000)
            assert p.evaluate('engage()'),key
            ids.add(key)
            if out:p.screenshot(path=str(Path(out)/f"{width}-{key}.png"))
    assert len(ids)==30 and not errors,errors
    p.evaluate("finish()")
    p.close()
    print("PASS",width,height,motion,"all 30 previews and fights")

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw,pw.chromium.launch(executable_path=which('chromium')) as browser:
            for size in [(390,494,2,'no-preference'),(320,255,2,'reduce')]:
                run(browser,f'http://127.0.0.1:{server.server_port}/',*size)
        server.shutdown()
