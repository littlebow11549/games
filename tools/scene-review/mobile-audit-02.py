# Run from repository root with Python + Playwright (chromium and webkit installed).
# Screenshots and timing use host browsers; never label them as physical-phone results.
import json,time,traceback,sys,os
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path(os.environ.get('AUDIT_OUT','work/mobile-official-audit')).resolve();OUT.mkdir(exist_ok=True)
URL='https://littlebow11549.github.io/games/02_brave_guy/'
STATE='''async()=>{const g=__game,gl=g.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return {url:location.href,search:location.search,dev:!!window.__dev,devBadge:!!document.querySelector('#dev-badge'),material:(await import('./js/new-view/surface-detail.js?v=20261226mat4')).MATERIAL_DETAIL,engineRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],quality:g.quality,pixelRatio:g.renderer.getPixelRatio(),buffer:[g.renderer.domElement.width,g.renderer.domElement.height],antialias:gl.getContextAttributes().antialias,ua:navigator.userAgent}}'''
INFO='''async()=>{const g=__game,id=g.STAGES[g.game.stage].id,{MATERIAL_PROFILES}=await import('./js/new-view/material-profiles.js'),{MATERIAL_ASSET_FILES}=await import('./js/new-view/surface-detail.js?v=20261226mat4'),p=MATERIAL_PROFILES[id],floor=g.scene.getObjectByName(id==='1-1'?'Paving':'Navigable physical grade');const fm=floor?.material,tex=fm?.map||fm?.uniforms?.map?.value;let details=0,walls=0,water=0;const textures=new Set();g.scene.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material)){if(m.userData.surfaceDetail)details++;if(m.defines?.WALL_DETAIL!==undefined)walls++;if(m.name.includes('Detailed'))water++;for(const v of Object.values(m))if(v?.isTexture)textures.add(v);for(const v of Object.values(m.uniforms||{}))if(v.value?.isTexture)textures.add(v.value)}});let bytes=0;for(const t of textures){const im=t.image;if(im?.width&&im?.height)bytes+=im.width*im.height*4*(t.generateMipmaps?4/3:1)}const rect=s=>{const e=document.querySelector(s);if(!e||getComputedStyle(e).display==='none'||e.hidden)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,within:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}};return {stage:id,profile:p.name,expectedFloor:MATERIAL_ASSET_FILES[p.floor],actualFloor:tex?.image?.src?.split('/').pop(),floorNative:[tex?.image?.width,tex?.image?.height],surfaceMaterials:details,wallMaterials:walls,waterMaterials:water,expectedWater:!!p.water,quality:g.quality,pixelRatio:g.renderer.getPixelRatio(),buffer:[g.renderer.domElement.width,g.renderer.domElement.height],viewport:[innerWidth,innerHeight],calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,memory:{...g.renderer.info.memory},activeTextureBytesEstimate:Math.round(bytes),enemies:g.foes.length,phase:g.game.phase,ui:{attack:rect('[data-action="attack"]'),dodge:rect('[data-action="dodge"]'),stick:rect('#stick-base'),pause:rect('#btn-pause'),quest:rect('.quest'),minimap:rect('#minimap')}}}'''
SAMPLE='''()=>new Promise(resolve=>{const g=__game,t0=performance.now(),values=[],q0=g.quality,p0=g.renderer.getPixelRatio(),r0=g.renderer.info.render.frame;let prev=null,calls=0,triangles=0,enemies=0;function tick(t){if(prev!==null)values.push(t-prev);prev=t;calls=Math.max(calls,g.renderer.info.render.calls);triangles=Math.max(triangles,g.renderer.info.render.triangles);enemies=Math.max(enemies,g.foes.length);if(t-t0>=3500){const a=[...values].sort((a,b)=>a-b),sum=a.reduce((s,x)=>s+x,0),quant=k=>a[Math.min(a.length-1,Math.floor(a.length*k))]||null;resolve({elapsedMs:t-t0,samples:a.length,rafFps:sum?1000*a.length/sum:null,meanMs:a.length?sum/a.length:null,p50Ms:quant(.5),p95Ms:quant(.95),p99Ms:quant(.99),maxMs:a.at(-1),over33ms:a.filter(x=>x>33.34).length,drawnFrames:g.renderer.info.render.frame-r0,renderFps:(g.renderer.info.render.frame-r0)*1000/(t-t0),peakCalls:calls,peakTriangles:triangles,peakEnemies:enemies,qualityStart:q0,qualityEnd:g.quality,pixelRatioStart:p0,pixelRatioEnd:g.renderer.getPixelRatio(),phase:g.game.phase});}else requestAnimationFrame(tick)}requestAnimationFrame(tick)})'''
result={'startedUTC':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'officialURL':URL,'physicalPhoneTested':False,'timingMeaning':'Host browser baseline, never a phone FPS verdict. Chromium may use CPU SwiftShader; WebKit uses the host Apple GPU. Screenshot capture excluded from timing.','profiles':[]}
if os.environ.get('AUDIT_ENGINE') and (OUT/'report.json').exists():
 result=json.loads((OUT/'report.json').read_text());result['profiles']=[x for x in result['profiles'] if x['engine']!=os.environ['AUDIT_ENGINE']]
def save(): (OUT/'report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
with sync_playwright() as pw:
 for engine,preset,key in [('webkit','iPhone 13','ios-webkit'),('chromium','Pixel 5','android-chromium')]:
  if os.environ.get('AUDIT_ENGINE') and engine!=os.environ['AUDIT_ENGINE']:continue
  run={'key':key,'preset':preset,'engine':engine,'physicalDevice':False,'stages':[],'pageErrors':[],'shaderErrors':[],'failedRequests':[],'httpErrors':[],'surfaceResponses':{}}
  result['profiles'].append(run);save();browser=None;current='boot'
  try:
   args={'args':['--enable-unsafe-swiftshader']} if engine=='chromium' else {}
   browser=getattr(pw,engine).launch(**args);run['engineVersion']=browser.version
   conf=dict(pw.devices[preset]);conf.pop('default_browser_type',None);conf.update(locale='zh-TW',service_workers='block')
   context=browser.new_context(**conf)
   context.route('**/*',lambda r:r.fulfill(status=204,body='') if '/audio/' in r.request.url else r.continue_())
   page=context.new_page();page.set_default_timeout(25000)
   page.on('pageerror',lambda e:run['pageErrors'].append({'stage':current,'error':str(e)}))
   page.on('console',lambda m:run['shaderErrors'].append({'stage':current,'error':m.text}) if m.type=='error' and any(x in m.text for x in ['Shader','VALIDATE','GL_INVALID','shader']) else None)
   page.on('requestfailed',lambda r:run['failedRequests'].append({'stage':current,'url':r.url,'error':r.failure}) if '/audio/' not in r.url else None)
   def response(r):
    if r.status>=400:run['httpErrors'].append({'stage':current,'url':r.url,'status':r.status})
    if '/surface-v2/' in r.url:run['surfaceResponses'][r.url.split('/')[-1]]=r.status
   page.on('response',response)
   started=time.monotonic();page.goto(URL,wait_until='domcontentloaded',timeout=90000)
   page.wait_for_selector('#game-frame');frame=page.locator('#game-frame').element_handle().content_frame();frame.wait_for_function('()=>window.__booted&&window.__game',timeout=120000)
   run['coldBootSeconds']=time.monotonic()-started;run['initial']=frame.evaluate(STATE)
   assert run['initial']['dev'] is False and run['initial']['devBadge'] is False and run['initial']['material'] is True
   assert 'materials=' not in run['initial']['search'] and 'dev=' not in run['initial']['search']
   ids=frame.evaluate('()=>__game.STAGES.map(s=>s.id)');assert len(ids)==16
   print(key,'BOOT',json.dumps(run['initial'],ensure_ascii=False),flush=True);save()
   for stage in ids:
    current=stage;mark=time.monotonic();err0=len(run['pageErrors']);shader0=len(run['shaderErrors'])
    frame.evaluate('(id)=>__game.startStage(__game.STAGES.findIndex(s=>s.id===id),"brave")',stage)
    frame.wait_for_function("(id)=>{const g=__game;for(let i=0;g.dialog&&i<50;i++)g.advanceDialog(true);return g.STAGES[g.game.stage].id===id&&g.game.phase==='playing'&&!g.dialog&&g.game.time>1.8}",arg=stage,timeout=240000)
    row=frame.evaluate(INFO);row['loadSeconds']=time.monotonic()-mark;row['stage']=stage
    assert row['expectedFloor']==row['actualFloor'],stage+' wrong floor'
    if row['expectedWater']:assert row['waterMaterials']>0,stage+' missing water'
    before=frame.evaluate('()=>({x:__game.hero.pos.x,z:__game.hero.pos.z})')
    stick=frame.locator('#stick-base').bounding_box();x=stick['x']+stick['width']/2;y=stick['y']+stick['height']/2
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x,y-30,steps=3);page.wait_for_timeout(350);page.mouse.up()
    after=frame.evaluate('()=>({x:__game.hero.pos.x,z:__game.hero.pos.z})');row['joystickPointerMoved']=abs(before['x']-after['x'])+abs(before['z']-after['z'])>.05
    attack=frame.locator('[data-action="attack"]').bounding_box();page.touchscreen.tap(attack['x']+attack['width']/2,attack['y']+attack['height']/2);row['touchAttackTapped']=True
    row['timing']=frame.evaluate(SAMPLE);row['after']=frame.evaluate(INFO)
    row['newPageErrors']=run['pageErrors'][err0:];row['newShaderErrors']=run['shaderErrors'][shader0:]
    folder=OUT/key;folder.mkdir(exist_ok=True);page.screenshot(path=folder/(stage+'.png'));row['screenshot']=str(folder/(stage+'.png'))
    run['stages'].append(row);save();print(key,stage,'newfloor',row['actualFloor'],'ratio',row['after']['pixelRatio'],'p95',round(row['timing']['p95Ms'] or 0,1),'joystick',row['joystickPointerMoved'],'errors',len(row['newPageErrors']),len(row['newShaderErrors']),flush=True)
   # Quality controls on ordinary play, with no URL override.
   current='high-quality-check';frame.evaluate('()=>__game.startStage(__game.STAGES.findIndex(s=>s.id==="2-1"),"brave")')
   frame.wait_for_function("()=>{const g=__game;for(let i=0;g.dialog&&i<50;i++)g.advanceDialog(true);return g.game.phase==='playing'&&!g.dialog&&g.game.time>1.8}",timeout=240000)
   frame.locator('#btn-pause').click();frame.locator('#pm-quality button').nth(3).click();frame.locator('#pm-resume').click();page.wait_for_timeout(500)
   run['highQuality']=frame.evaluate(INFO);run['highQualityTiming']=frame.evaluate(SAMPLE);page.screenshot(path=OUT/key/'high-forest.png');save()
   # Narrow and landscape layout checks (not new devices).
   page.evaluate('async()=>{if(document.fullscreenElement)await document.exitFullscreen()}');page.wait_for_timeout(300)
   page.set_viewport_size({'width':320,'height':568});page.wait_for_timeout(700);run['narrow']=frame.evaluate(INFO);page.screenshot(path=OUT/key/'narrow.png')
   page.set_viewport_size({'width':740,'height':360});page.wait_for_timeout(700);run['landscape']=frame.evaluate('()=>({phase:__game.game.phase,gateOpen:document.querySelector("#portrait-gate").open,viewport:[innerWidth,innerHeight],buffer:[__game.renderer.domElement.width,__game.renderer.domElement.height]})');page.screenshot(path=OUT/key/'landscape.png')
   run['complete']=True;save()
  except Exception as e:
   run['fatal']={'stage':current,'error':str(e),'trace':traceback.format_exc()};save();print(key,'FAIL',current,str(e),flush=True)
  finally:
   if browser:browser.close()
print('DONE',flush=True)
