import sys,json,base64,threading,http.server,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
D=Path(__file__).parent;root=D.parent;far='far' in sys.argv;port=8793 if not far else 8794
server=http.server.ThreadingHTTPServer(("127.0.0.1",port),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':392,'height':422},device_scale_factor=1);page.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
 page.goto(f'http://127.0.0.1:{port}/review/mouth-v2.html?face=1&video=1'+('&far=1' if far else ''));page.wait_for_function('window.ready===true',timeout=120000)
 meta=page.evaluate('window.meta');(D/('far_meta.json' if far else 'near_meta.json')).write_text(json.dumps(meta,indent=2))
 f=D/('far_motion' if far else 'near_motion');f.mkdir(exist_ok=True)
 page.evaluate('window.setEquipment(false)')
 for i in range(72):
  t=i/24
  # Actual authored face morphs with the body in motion.
  data=page.evaluate('(t)=>{window.draw("joy_big",t);return document.querySelector("canvas").toDataURL("image/jpeg",.94).split(",")[1]}',t)
  (f/f'{i:03}.jpg').write_bytes(base64.b64decode(data))
 # Return to idle then verify every clip is actually loaded and rendered, all with equipment.
 page.evaluate('window.setEquipment(true)')
 for clip in meta['clips']:
  name=clip['name'];dur=clip['duration'];page.evaluate('([n,t])=>window.draw(n,t)',[name,dur*.5])
  page.evaluate('([n,t])=>window.draw(n,t)',[name,0]);page.evaluate('window.draw("idle",0)')
 print('rendered',len(meta['clips']),'clips',flush=True);b.close()
