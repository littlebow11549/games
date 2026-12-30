// Flight and HUD with production terrain, item pools, traffic, camera, timers,
// input and awards. One natural Taipei draw. Isolate the next opportunities
// by asking the same live director to draw a given kind, never forcing wins.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {launch,newPage,origin,out}=require('./browser.cjs');
const captures=[],logs=[];
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors,snap}=await newPage(b,390,844,true);
  p.setDefaultTimeout(240000);
  p.on('pageerror',e=>console.error(e.stack));
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-700))});
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(async()=>{
    const a=srReview;
    a.freeze();a.state.settings.audio=false;
    const play=a.sound.play.bind(a.sound);
    window.calls=[];
    a.sound.play=(k,d,g)=>{calls.push([k,d]);return play(k,d,g);};
    const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram;
    window.compiled=0;
    gl.linkProgram=function(...args){compiled++;return link.apply(this,args);};
    window.fly=async(map,zone)=>{
      await a.fly({id:'blade',map,zone,mode:'free',departure:0,view:'third',quality:'low',reduced:false});
      if(!a.session)throw Error('No session '+map);
      a.step(6,{pitch:.7},false);
      if(map==='taipei')a.step(2.63,{});
      else a.step(1,{});
    };
    window.begin=(kind,i)=>{
      const {events,encounters,f}=a.session;
      calls.length=compiled=0;
      if(i){
        if(kind==='skim'){
          a.seek({x:-600,y:20,z:2830,yaw:0,pitch:0,speed:92,throttle:92});
        }else{
          a.seek({x:0,y:1190,z:4200,yaw:.04,pitch:0,speed:104,throttle:104});
        }
        Object.assign(f,{vertical:0,roll:0,turn:0});
        // Each isolated start gets a safe aim and a distinct reserve level.
        // A normal forward path must still be accepted by the director.
        f.energy=50;
        encounters.scan(f);
        events.pool=[kind];events.last='';events.next=f.time;
      }
      for(let j=0;j<160&&!events.active;j++)a.step(1/90,{},false);
      const e=events.active;
      if(!e||e.kind!==kind)throw Error('Expected '+kind+' saw '+e?.kind+' '+[f.x,f.y,f.z,f.time,f.invincible,a.session.encounters.warning?.kind]);
      const d={kind,spawn:f.time,origin:[f.x,f.y,f.z],label:e.label,prize:e.reward,gameplay:{energy:f.energy,items:f.collected,hits:f.hits}};
      a.step(.41,{});
      d.hud=document.querySelector('.sky-mission').innerText;
      if(!d.hud)throw Error('Missing challenge '+kind);
      d.gl=a.session.review.renderer.getContext().getError();
      return d;
    };
    window.flyFor=(frames,dir=false)=>{
      const {f,events}=a.session;
      const clamp=n=>Math.max(-1,Math.min(n,1));
      for(let i=0;i<frames&&events.active;i++){
        const e=events.active,k=e.kind,v={};
        if(e.targets.length){
          const p=e.targets[dir?1:0],x=p.x-f.x,z=p.z-f.z;
          let turn=Math.atan2(x,-z)-f.yaw;
          v.turn=clamp(Math.atan2(Math.sin(turn),Math.cos(turn))*2.12);
          v.pitch=clamp(Math.atan2(p.y-f.y,Math.hypot(x,z)));
        }else if(k==='kite')v.turn=e.sign*.7;
        else if(k==='lantern')v.pitch=e.sign*.8;
        else if(k==='boost')v.burst=true;
        else v.pitch=clamp((5.3-f.y)*.031);
        a.step(1/90,v,false);
      }
      a.draw();
      return {active:!!events.active,events:calls.slice(),message:document.querySelector('.event').innerText,
        at:f.time,location:[f.x,f.y,f.z],items:f.collected,hits:f.hits,compiled,gl:a.session.review.renderer.getContext().getError()};
    };
    await fly('taipei','dunes');
  });
  for(const [index,name] of ['fork','wind','comet','kite','lantern','boost','skim','fork-right'].entries()){
    const right=name==='fork-right',kind=right?'fork':name,i=right?0:index;
    if(right)await p.evaluate(()=>fly('taipei','dunes'));
    if(kind==='skim')await p.evaluate(()=>fly('wild','isles'));
    const start=await p.evaluate(([kind,i])=>begin(kind,i),[kind,i]);
    await snap('live-'+name);
    const mid=await p.evaluate(r=>flyFor(41,r),right);
    if(mid.active)await snap('doing-'+name);
    const end=await p.evaluate(r=>flyFor(730,r),right);
    await snap('result-'+name);
    captures.push({kind,name,conditions:i?'requested opportunity and pose':'natural seed 45291',start,mid,end});
    fs.writeFileSync(path.join(out,'flights.json'),JSON.stringify(captures,null,2));
    console.log(kind,start.hud.split('\n').join(' '),end.message,'links',end.compiled);
    assert(!end.active&&!start.gl&&!mid.gl&&!end.gl);
    assert(end.events.some(([e])=>e==='skyWin'),JSON.stringify(end));
    if(!i)assert(end.events.some(([e,d])=>e==='skyWin'&&d===(right?'skyMagnet':'skyShield')));
    assert(!errors.length,errors.join('\n'));
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
