"""Observe which pixels the production renderer selects before/after actual model casts."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit
import json
from PIL import Image
from playwright.sync_api import sync_playwright

GAME=Path(__file__).resolve().parents[1]
class Files(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

SETUP=r"""async () => {
  const {createScene}=await import('/js/scene.js');
  const {ROSTER,createState,act,encounter}=await import('/js/model.js');
  const {art09Ability}=await import('/js/combat-art09.js');
  const {expansionProfiles}=await import('/js/roster-expansion.js');
  const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
  const nativeDraw=c.drawImage.bind(c),fill=c.fill.bind(c),ellipse=c.ellipse.bind(c);
  let marks;
  const blank=()=>({frames:{},portraits:[],classicFills:0,portraitRims:0,footShadows:0});
  c.drawImage=(image,...args)=>{
    const src=image.currentSrc||image.src;
    if(src) {
      const path=new URL(src).pathname;
      if(path.includes('/combat-r3/')){
        const id=path.split('/').at(-1).replace('.webp','');
        (marks.frames[id]??=[]).push([args[0],args[1],args[2],args[3],image.naturalWidth,image.naturalHeight]);
      }
      if(/-face\.(webp|png)$/.test(path)) marks.portraits.push(path);
    }
    return nativeDraw(image,...args);
  };
  c.fill=(...args)=>{
    if(c.fillStyle==='#3d423d') marks.classicFills++;
    return fill(...args);
  };
  c.ellipse=(...args)=>{
    if(args[0]===0 && args[1]===.4 && args[2]===9 && args[3]===2.7) marks.footShadows++;
    if(args[0]===0 && args[2]===17 && args[3]===17) marks.portraitRims++;
    return ellipse(...args);
  };
  let scene,state,clock=0;
  window.keyset=ids=>{
    if(scene)scene.destroy();
    scene=createScene(canvas);
    state=createState(true);
    for(const [slot,id] of ids.entries()){
      if(state.party[slot].id===id)continue;
      const action=act(state,'swap',{slot,id});
      if(!action.ok)throw Error(id+': '+action.message);
    }
  };
  window.frame=()=>{
    marks=blank();
    scene.render(state,clock+=0.11);
    return marks;
  };
  window.startBattle=()=>{encounter(state,true);return frame();};
  window.castSlot=slot=>{
    const hero=state.party[slot];
    // Original heroes may also have an eight-direction special move. Choose
    // any real non-bespoke move to verify the shared 2-frame fallback first.
    const skillId=art09Ability(hero.id,{type:'cast',skillId:'primary'})?'secondary':'primary';
    const result=act(state,'cast',{slot,skillId});
    if(!result.ok || state.lastEvent.type!=='cast')throw Error(hero.id+' '+result.message);
    return {marks:frame(),skill:state.lastEvent.text};
  };
  window.settle=()=>{clock+=1;return frame();};
  return {front:ROSTER.filter(h=>h.row==='front').map(h=>h.id),
    back:ROSTER.filter(h=>h.row==='back').map(h=>h.id),new:expansionProfiles.map(h=>h.id)};
}"""

def check_marks(marks):
    assert not marks['portraits'] and not marks['portraitRims'], marks

def image_check(key):
    with Image.open(GAME/'assets/runtime/pic/combat-r3'/f'{key}.webp') as src:
        assert src.size==(512,256)
        sprite=src.convert('RGBA')
        left=sprite.crop((0,0,256,256))
        right=sprite.crop((256,0,512,256))
        assert left.tobytes()!=right.tobytes(),key
        boxes=[im.getchannel('A').getbbox() for im in (left,right)]
        assert all(box and box[2]-box[0]>30 and box[3]-box[1]>90 for box in boxes),(key,boxes)
        return boxes

def run(browser,base,mode):
    page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=2,reduced_motion=mode)
    page.route('**/probe',lambda r:r.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width"><canvas style="width:390px;height:430px"></canvas>'))
    held=[]; requests=[]; errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('request',lambda req:requests.append(urlsplit(req.url).path))
    page.route('**/combat-r3/*.webp',lambda r:held.append(r))
    page.goto(base+'/probe')
    roster=page.evaluate(SETUP)
    assert len(roster['new'])==23
    records={}
    cold_classic=0
    for i in range(0,len(roster['front']),2):
        ids=roster['front'][i:i+2]+roster['back'][i:i+2]
        page.evaluate('ids=>keyset(ids)',ids)
        cold=page.evaluate('frame()')
        check_marks(cold)
        assert not cold['frames'] and cold['classicFills']==0 and cold['footShadows']==4, (ids,cold)
        cold_classic+=cold['classicFills']
        for _ in range(100):
            if len(held)==4: break
            page.wait_for_timeout(15)
        assert len(held)==4,ids
        for req in held: req.continue_()
        held.clear()
        page.wait_for_function('()=>Object.keys(frame().frames).length===4',timeout=5000)
        march=page.evaluate('frame()')
        check_marks(march)
        assert set(march['frames'])==set(ids)
        page.evaluate('startBattle()')
        for slot,key in enumerate(ids):
            page.evaluate('settle()')
            cast=page.evaluate('slot=>castSlot(slot)',slot)
            marks=cast['marks']
            check_marks(marks)
            assert not marks['classicFills'],(key,marks)
            assert march['frames'][key]==[[0,0,256,256,512,256]],(key,march)
            assert marks['frames'][key]==[[256,0,256,256,512,256]],(key,marks)
            for ally in ids:
                if ally!=key: assert marks['frames'][ally]==[[0,0,256,256,512,256]],(key,ally,marks)
            records[key]={'new':key in roster['new'],'march':march['frames'][key][0],
              'cast':marks['frames'][key][0],'actualSkill':cast['skill'],'paintedBounds':image_check(key)}
    assert len(records)==36
    portrait_requests=[url for url in requests if '-face.' in url]
    assert not portrait_requests and not errors,(portrait_requests,errors)
    page.close()
    return {'viewport':[390,844],'dpr':2,'motion':mode,'rosterCount':len(records),'expansionCount':len(roster['new']),
        'circularPortraitRequests':len(portrait_requests),'classicFigureFillsWhileSheetsHeld':cold_classic,'sheetsDelayedAcrossWholeParty':True,'verifiedFootShadowsBeforeReady':len(records),'heroes':records}

with ThreadingHTTPServer(('127.0.0.1',0),partial(Files,directory=str(GAME))) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
            runs=[run(browser,'http://127.0.0.1:'+str(server.server_port),mode) for mode in ('no-preference','reduce')]
            browser.close()
        for r in runs: print(r['motion'],r['rosterCount'],r['expansionCount'],r['circularPortraitRequests'],r['classicFigureFillsWhileSheetsHeld'])
    finally: server.shutdown()
