import sys,json,base64,threading,http.server,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
D=Path(__file__).parent;root=D.parent.parent;port=8799
server=http.server.ThreadingHTTPServer(("127.0.0.1",port),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':392,'height':422},device_scale_factor=1);page.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
 mode=sys.argv[-1]
 page.goto(f'http://127.0.0.1:{port}/motion-v2/pug/game-size.html?video=1&wide=1&game=1'+('&game=1' if mode=='game' else ''));page.wait_for_function('window.ready===true',timeout=120000)
 meta=page.evaluate('window.meta');print(meta,flush=True);(D/'meta.json').write_text(json.dumps(meta,indent=2))
 def cap(n,t,path):
  data=page.evaluate('([n,t])=>{window.draw(n,t);return document.querySelector("canvas").toDataURL("image/jpeg",.94).split(",")[1]}',[n,t]);path.write_bytes(base64.b64decode(data))
 if mode=='quick':
  for n,t in [('idle',0),('idle',1.35),('joy_big',.5),('joy_big',.96),('joy_big',1.47),('slash',2/24),('slash',5/24),('slash',8/24),('slash',.6)]:
   cap(n,t,D/f'quick_{n}_{t:.3f}.jpg')
 else:
  for n,d in [('idle',4),('joy_big',3),('slash',1)]:
   f=D/(mode+'_'+n);f.mkdir(exist_ok=True)
   for i in range(round(d*30)):cap(n,i/30,f/f'{i:03}.jpg')
   print(n,round(d*30),flush=True)
 b.close()
