// Exercise the shipped HUD, chart dispatcher and map tiles without a second WebGL scene.
const {launch,newPage,origin,out,root}=require('./browser.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const eventRun=process.env.SR_EVENT_UI==='1';
const devices=[ // width, height, top inset, side insets, bottom inset
  [390,844,0,0,0],[703,1520,0,0,0],[320,568,0,0,0],[360,640,24,0,0],[390,844,47,0,34],[430,932,59,0,34],
  [568,320,0,0,21],[740,360,0,32,21],[667,375,0,0,0],[844,390,0,47,21],[932,430,0,59,21],
  [560,1000,46,0,20],[768,1024,24,0,20],[1024,1376,28,0,20],[1024,768,24,0,20]
];
(async()=>{
  const browser=await launch(),report=[],failures=[];
  try{
    const {page:p,errors,snap}=await newPage(browser,390,844,true);
    p.setDefaultTimeout(90000);
    // Substitute controlled safe-area measurements only inside this test.
    await p.route('**/05_skybound_riders/css/*.css*',route=>{
      const file=path.join(root,new URL(route.request().url()).pathname);
      const body=fs.readFileSync(file,'utf8').replace(/env\(safe-area-inset-(\w+)\)/g,'var(--test-$1,0px)');
      return route.fulfill({body,contentType:'text/css'});
    });
    await p.goto(origin+'05_skybound_riders/?dev=all&map=streets');
    await p.waitForSelector('.title-stack');
    await p.evaluate(async eventRun=>{
      const {Hud}=await import('./js/hud.js');
      const {discovery}=await import('./js/atlas/catalog.js');
      const app=document.getElementById('game'),ui=document.getElementById('flight');
      srReview.freeze();srReview.state.settings.audio=false;
      app.classList.add('flying');app.dataset.page='flight';
      document.querySelector('#menu').replaceChildren();ui.hidden=false;
      window.sample=(view,lang,live=false)=>{
        document.documentElement.lang=lang;
        const credit=document.getElementById('map-credit');
        credit.hidden=false;
        credit.querySelector('#map-data').textContent=lang==='ja'?'地図データ':lang==='en'?'Map data':'圖資下載';
        const hud=new Hud(ui,{lang,reduced:true,view},'free');
        const target=live?discovery.taipei.find(p=>p.key==='101'):
          {key:lang==='ja'?'walk':lang==='en'?'shinjuku':'shibuya',x:2361,z:10723,y:365};
        const f={id:'blade',x:3942,y:408,z:1726,yaw:0,pitch:0,alt:392,speed:142,
          stats:{max:386,color:0x7bdfff},altTime:0,altCooldown:eventRun?12:0,skillTime:0,skillCooldown:0,time:12,takeoff:1,
          boost:0,burn:false,energy:84,hit:0,boom:0,distance:live?625:1234567,
          effects:live?{}:{turbo:5,shield:11,magnet:8,energy:4}};
        const session={f,goals:{mode:'free',target,waypoint:target,queue:[],index:0,visited:new Set(),
          feat:{time:1,duration:2,key:'xinyi'}},encounters:{warning:live?null:{kind:'flock',direction:'behind',distance:1220}},
          chase:{view},options:live?{...srReview.state.pick,mapped:true,view}:{}};
        if(eventRun){
          session.encounters.warning=null;
          session.events={active:{label:view==='first'?'skyBoost':view==='third'?'skyLeft':'skySkim',
            reward:view==='first'?'skyMagnet':'skyChoice',left:5.4,duration:7,targets:[],progress:.46}};
          hud.cue('alt','blade',f);
        }else if(!live){hud.setView(view,true);hud.cue('edge',null,f);}
        hud.render(session);
        return session;
      };
      const almost=sample('first','zh-Hant');
      const gate=new Hud(ui,{lang:'zh-Hant',reduced:true,view:'first'},'free');
      Object.assign(almost.goals.feat,{time:3.994444444,duration:4,key:'grove'});
      gate.render(almost);
      if(!ui.querySelector('[data-ref=timer]').textContent.includes('3.9 / 4s'))throw Error('Premature seal');
      sample('first','zh-Hant');
      await document.fonts.ready;
    },eventRun);
    for(const [width,height,top,side,bottom] of devices){
      await p.setViewportSize({width,height});
      const row=await p.evaluate(async({top,side,bottom})=>{
        const html=document.documentElement;
        for(const [key,v] of Object.entries({top,left:side,right:side,bottom}))html.style.setProperty('--test-'+key,v+'px');
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const root=document.querySelector('#flight'),issues=[];
        const rect=selector=>root.querySelector(selector).getBoundingClientRect();
        const describe=e=>e.className||e.getAttribute('aria-label')||e.tagName;
        let radar,minGap=null;
        const screenshotProportion=!top&&innerWidth/innerHeight<.48;
        for(const lang of ['zh-Hant','en','ja'])for(const view of ['first','third','head']){
          sample(view,lang);
          const bad=(...args)=>issues.push([lang,view,...args]);
          const a=rect('.radar'),b=rect('.hold'),c=rect('.camera-key');
          const center=r=>r.top+r.height/2;
          const disc=rect('.radar canvas');
          if(Math.abs(a.width-a.height)>.5||Math.abs(disc.width-disc.height)>.5)bad('compass ratio',a.width,a.height);
          if(innerHeight>innerWidth){
            const gap=rect('.vector').top-Math.max(a.bottom,rect('.radar i').bottom);
            minGap=minGap==null?gap:Math.min(minGap,gap);
            if(gap<3)bad('navigation gap',gap);
          }
          if(a.width<55||a.left<innerWidth*.65||a.top>b.bottom+49)bad('corner');
          if(screenshotProportion&&Math.abs((a.left+a.width/2)/innerWidth-.825)>.055)bad('red box x');
          if(screenshotProportion&&Math.abs(center(a)/innerHeight-.166)>.046)bad('red box y');
          if(rect('.radar i').right>innerWidth-side+.5||rect('.radar span').top<top-.5)bad('safe area');
          if(c.right>b.left-4||Math.abs(center(b)-center(c))>.5||rect('.radar span').top<b.bottom+2||
              Math.abs(a.left+a.width/2-(c.left+b.right)/2)>Math.max(6,(a.width-b.right+c.left)/2+6))bad('alignment');
          radar=[a.left,a.top,a.width].map(Math.round);
          const items=[document.getElementById('map-credit'),...root.querySelectorAll('.trip,.goal,.sky-mission,.power-ups>div,.signals>*,.vector,.aim,.fuel,.dial,[data-stick],button')]
            .map(e=>[e,e.getBoundingClientRect()]).filter(([,r])=>r.width&&r.height);
          for(const [i,[el,r]] of items.entries()){
            if(el.matches('.skill-key')&&(r.width<43.99||r.height<43.99))bad('size',describe(el),r.width,r.height);
            if(el.matches('button')&&!el.contains(document.elementFromPoint(r.x+r.width/2,center(r))))bad('tap',describe(el));
            if(el.matches('.touch-key,[data-stick]')&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.bottom-7)))bad('tap-bottom',describe(el));
            if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)bad('viewport',describe(el));
            for(const [other,s] of items.slice(i+1)){
              const dx=Math.min(r.right,s.right)-Math.max(r.left,s.left);
              const dy=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);
              if(dx>1&&dy>1)bad('overlap',describe(el),describe(other),Math.round(dx),Math.round(dy));
            }
          }
        }
        return {radar,minGap,issues};
      },{top,side,bottom});
      const result={width,height,top,side,bottom,...row};
      report.push(result);
      if(row.issues.length)failures.push(result);
      console.log(width,height,row.radar,row.issues.length,JSON.stringify(row.issues.slice(0,2)));
      if([320,390,568,703,844].includes(width)){
        const view=width===390?'first':width===844?'head':'third';
        await p.evaluate(view=>{sample(view,'zh-Hant',true)},view);
        await p.waitForSelector('.radar canvas[data-relief=ready]');
        await snap('hud-'+width+'-'+view+'-inset'+top);
      }
    }
    // Give the real app one paused pose so its normal map and back listeners can run.
    await p.evaluate(()=>{
      const state=srReview.state;
      state.page='flight';state.session=sample('third',state.settings.lang,true);
    });
    await p.locator('button.radar').tap();
    await p.waitForSelector('.survey[data-ready=yes]');
    await p.locator('.chart [data-do=back]').tap();
    await p.waitForSelector('#game[data-page=flight] .radar');
    assert.deepEqual(await p.evaluate(()=>[srReview.state.page,srReview.session.f.time]),['flight',12]);
    assert.deepEqual(errors,[]);assert.equal(failures.length,0);
    console.log(devices.length*9,'camera / language / safe-area cases and chart return passed');
  }finally{
    fs.writeFileSync(path.join(out,'radar-layout.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e.stack);process.exitCode=1});
