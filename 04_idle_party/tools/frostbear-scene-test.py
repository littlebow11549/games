"""Exercise the real Canvas renderer and the missing-art fallback at a mobile viewport."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from os import getenv
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


game = Path(__file__).resolve().parents[1]
with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietFiles, directory=str(game))) as server:
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=getenv('CHROMIUM_PATH') or which('chromium'), args=['--no-sandbox'])
            for available in (False, True):
                page = browser.new_page(viewport={'width':390,'height':700}, reduced_motion='reduce')
                urls = []
                page.on('request', lambda req: urls.append(req.url))
                page.route('**/probe',lambda route: route.fulfill(content_type='text/html',body='<canvas width="380" height="360"></canvas>'))
                if not available:
                    page.route('**/combat-r3/frostbear.webp', lambda route: route.abort())
                page.goto(f'http://127.0.0.1:{server.server_port}/probe')
                page.evaluate("""async () => {
                  const {createScene}=await import('/js/scene.js');
                  const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
                  window.log={poses:[],fills:[],strokes:[]};
                  const draw=c.drawImage.bind(c),fill=c.fill.bind(c),stroke=c.stroke.bind(c);
                  c.drawImage=(image,...args)=>{
                    if(image.src?.includes('/combat-r3/frostbear.webp'))log.poses.push(args[0]);
                    return draw(image,...args);
                  };
                  c.fill=(...args)=>{log.fills.push(c.fillStyle); return fill(...args);};
                  c.stroke=(...args)=>{log.strokes.push(c.strokeStyle); return stroke(...args);};
                  window.scene=createScene(canvas);
                  const member=(id,slot,hp=70)=>({id,slot,hp,maxHp:70,row:slot<2?'front':'back'});
                  window.state={stage:1,phase:'battle',distance:100,bestDistance:0,
                    enemy:{hp:250,maxHp:250},party:[member('frostbear',0),member('guard',1),member('guide',2),member('guide',3,0)],
                    events:[{seq:1,type:'encounter'}]};
                  window.clock=1;
                  window.frame=(event)=>{
                    if(event){event.seq=state.events.at(-1).seq+1;state.events.push(event);state.lastEvent=event;}
                    log.poses.length=log.fills.length=log.strokes.length=0;
                    scene.render(state,clock+=.1);return log;
                  };
                  frame();
                }""")
                if available:
                    page.wait_for_function("() => frame().poses.includes(0)")
                else:
                    page.wait_for_function("() => frame().fills.includes('#ef853b')")
                for skill, affected, interrupt in [('primary',3,False),('primary',3,True),('secondary',1,False),('ultimate',1,False)]:
                    page.evaluate('clock+=1')
                    log = page.evaluate("e=>frame(e)", {'type':'cast','slot':0,'skillId':skill,'interrupted':interrupt})
                    assert log['strokes'].count('#e0fff8') == int(interrupt)
                    assert log['strokes'].count('#d7fff7') == affected + int(not available)
                    if available:
                        assert 256 in log['poses']
                assert not any('/combat-art09/frostbear.' in url or '/bear.webp' in url for url in urls)
                page.close()
            browser.close()
    finally:
        server.shutdown()
        thread.join()
print('Frostbear canvas — both poses, missing-art fallback and all skill targets verified.')
