// Exercise the actual HUD and pressed controls at maximum text width, with four simultaneous effects.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors}=await newPage(b,390,844,true);
  await p.goto(origin+'05_skybound_riders/?dev=all');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(async()=>{
    window.Hud=(await import('./js/hud.js')).Hud;
    document.querySelector('#game').classList.add('flying');
    document.querySelector('#menu').replaceChildren();
    document.querySelector('#flight').hidden=false;
    await document.fonts.ready;
  });
  const sizes=[[320,568],[360,640],[390,844],[414,896],[432,960],[600,960],[768,1024],[844,844],[375,667],[428,926],[540,720],[810,1080],[980,1024],
    [568,320],[667,375],[740,360],[844,390],[915,412],[1024,768],[1280,720],[1180,820],[1366,1024],[800,600]];
  let total=0,failed=0;
  for(const [w,h] of sizes){
    await p.setViewportSize({width:w,height:h});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    for(const lang of ['zh-Hant','en','ja']){
      const issues=await p.evaluate(lang=>{
        const root=document.getElementById('flight');
        document.documentElement.lang=lang;
        const issues=[];
        const rect=e=>e.getBoundingClientRect();
        for(const mode of ['free','race','mission','survive']){
          const hud=new Hud(root,{lang,reduced:true},mode);
          const f={x:0,y:10,z:0,yaw:-.4,pitch:0,alt:5724,speed:512,distance:1234567,time:15,
            id:'angel',takeoff:1,skillTime:1,skillCooldown:16,stats:{max:462,color:0xffde81},energy:96,boost:1,burn:true,collected:5,hits:1,effects:{turbo:4,shield:11,magnet:9,energy:2}};
          hud.setView('head',true);
          hud.cue('sonic',null,f);
          hud.render({f,chase:{wind:0},goals:{mode,index:2,sonic:true,time:185,target:['free','race'].includes(mode)?
            {key:mode==='race'?'gate':'shinjuku',x:32640,y:120,z:-1210}:null},
            encounters:{warning:{kind:'flock',direction:'behind',distance:1220}}});
          const names=['.radar','.trip','.goal','.hold','.skill-key','.camera-key','.view-toast','.warning','.event','.vector','.dial','.fuel','[data-stick]',
            '.boost','.up','.down','.accelerate','.brake',...Array.from({length:4},(_,i)=>'.power-ups>div:nth-child('+(i+1)+')')];
          const visible=names.map(name=>[name,rect(root.querySelector(name))]).filter(([,r])=>r.width>0&&r.height>0);
          for(const [i,[k,a]] of visible.entries()){
            if(a.top<-.51||a.left<-.51||a.right>innerWidth+.51||a.bottom>innerHeight+.51)
              issues.push([mode,k,'out of bounds']);
            for(const [l,c] of visible.slice(i+1)){
              const width=Math.min(a.right,c.right)-Math.max(a.left,c.left);
              const height=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);
              if(width>1&&height>1)issues.push([mode,k,l,Math.round(width),Math.round(height)]);
            }
          }
          for(const el of root.querySelectorAll('.touch-key,.stat b,.stat span,.goal,.goal span,.vector,.vector span,.blocks,.hold,.skill-key,.camera-key,.radar')){
            if(!el.clientWidth)continue;
            if(el.scrollWidth>el.clientWidth+3)issues.push([mode,el.className||el.innerText,'overflow',el.scrollWidth-el.clientWidth]);
            if(el.matches('button')){
              const r=rect(el);
              if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push([mode,el.className,'not clickable']);
            }
          }
        }
        return issues;
      },lang);
      if(issues.length){console.log(w,h,lang,JSON.stringify(issues));failed++;}
      total++;
    }
  }
  console.log({total:total*4,failed,errors});assert.deepEqual(errors,[]);assert.equal(failed,0);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
