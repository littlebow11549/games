import os,sys,json,base64,threading,http.server,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
D=Path(__file__).parent;root=D.parent;far=len(sys.argv)>1 and sys.argv[1]=='far'
port=8791 if not far else 8792
server=http.server.ThreadingHTTPServer(("127.0.0.1",port),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':780,'height':844},device_scale_factor=1);page.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
 page.goto(f'http://127.0.0.1:{port}/review/mouth-v2.html?face=1'+('&far=1' if far else ''));page.wait_for_function('window.ready===true',timeout=120000)
 print(page.evaluate('window.meta'))
 def grab(name):
  data=page.evaluate('document.querySelector("canvas").toDataURL("image/png").split(",")[1]');(D/('far_' if far else 'near_')/name).parent.mkdir(exist_ok=True);(D/('far_' if far else 'near_')/name).write_bytes(base64.b64decode(data))
 page.evaluate('window.setEquipment(false)')
 for v in [0,.25,.5,.75,1]:
  page.evaluate('(v)=>window.setExpression("mouthOpen",v)',v);grab(f'mouth_{v}.png')
 page.evaluate('window.draw("idle",0)')
 for clip,t in [('idle',0),('idle',1),('joy_big',1),('sad',1),('panic',.65)]:
  page.evaluate('([c,t])=>window.draw(c,t)',[clip,t]);grab(f'{clip}_{t}.png')
 b.close()
