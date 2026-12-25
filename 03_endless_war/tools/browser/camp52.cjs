// EW=url node camp52.cjs [order=east|west] [avoid] [seed] [wipe] — the bot walks every room of 5-2, turns the winch,
// guards the singers, fights the torch dragon, holds the awakening and goes on into the duel and the result screen.
// wipe: the party is knocked out once at the resonator and once in the boss fight, to check the retries.
const fs=require('fs');const {L,open,enter,go}=require('./g.cjs');const [order='east',avoid='0.6',seed='7',wipe='']=process.argv.slice(2);
const ROUTE=order==='east'?['outerE','vault','outerE','outerN','outerE','midE','midS','rest','boss']:['outerW','secret','outerW','outerN','outerW','midW','midS','midE','midS','rest','boss'];
(async()=>{const b=await L.launch();const s=L.SAVE(9);s.shards=['shard01'];const p=await open(b,{w:390,h:844,save:s});const F=p.F;await enter(p,5,'5-2');await go(p);await p.waitForTimeout(600);
await F.evaluate(()=>{window.__R=__G.renderer.render.bind(__G.renderer)});
await F.evaluate(fs.readFileSync(__dirname+'/bot31.js','utf8'));
await F.evaluate(([a,s])=>{__bot.avoid=+a;__bot.seed(+s);__bot.install();__G.stage.tides.data.controls={};__G.paused=false;
 // Grid route over whatever is walkable right now: lava halves, cover and locked gates included.
 window.__path=(to)=>{const g=__G,st=g.stage,h=g.party.active,C=.75,key=(i,j)=>i*1000+j,at=v=>Math.round(v/C);
  const ok=(i,j)=>st.canWalk(i*C,j*C,.45,h),start=[at(h.x),at(h.z)],goal=[at(to.x),at(to.z)];
  const open=[[0,...start]],cost=new Map([[key(...start),0]]),from=new Map();let best=null,bd=1e9,n=0;
  while(open.length&&n++<30000){let m=0;for(let k=1;k<open.length;k++)if(open[k][0]<open[m][0])m=k;const [,i,j]=open.splice(m,1)[0],d=Math.hypot(i-goal[0],j-goal[1]);
   if(d<bd){bd=d;best=[i,j]}if(d<.8)break;
   for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=i+a,z=j+b,k=key(x,z),c=cost.get(key(i,j))+Math.hypot(a,b);
    if(cost.has(k)&&cost.get(k)<=c)continue;if(!ok(x,z)||(a&&b&&(!ok(i+a,j)||!ok(i,j+b))))continue;cost.set(k,c);from.set(k,key(i,j));open.push([c+Math.hypot(x-goal[0],z-goal[1]),x,z])}}
  const out=[];for(let k=best&&key(...best);k!=null&&from.has(k);k=from.get(k))out.unshift({x:Math.floor((k+500)/1000)*C,z:(k-Math.floor((k+500)/1000)*1000)*C});
  const route=out.filter((_,i)=>i%3===2||i===out.length-1);if(bd<1.5&&st.canWalk(to.x,to.z,.45,h))route.push({x:to.x,z:to.z});return route};
},[avoid,seed]);
const skip=async()=>{for(let i=0;i<60;i++){const r=await F.evaluate(()=>{const g=__G;if(document.querySelector('#kj'))return 'duel';const bl=document.querySelector('#overlay[data-kind=bless]:not([hidden]) #ov-extra button');if(bl){(document.querySelector('[data-confirm=yes]')??bl).click();return 'x'}const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip,[class*=skip]')].find(x=>x.offsetHeight&&x.className!=='kj-skip'&&!x.closest('#cutin'));if(k)k.click();return g.storyOn?'story':g.paused&&!g.stage?.done?'paused':'ok'});if(r==='ok'||r==='duel')return r;await p.waitForTimeout(250)}return 'stuck'};
const peak={calls:0,tris:0,room:''},rooms={},seen=[];
const sample=async()=>{await F.evaluate(()=>{__G.renderer.render=__R});await p.waitForTimeout(150);const i=await F.evaluate(()=>{const i=__G.renderer.info.render,o={calls:i.calls,tris:i.triangles,room:__G.stage?.current?.id,foes:__G.foes.filter(f=>!f.dead).length};__G.renderer.render=()=>{};return o});if(i.calls>peak.calls){peak.calls=i.calls;peak.room=i.room}peak.tris=Math.max(peak.tris,i.tris);if(i.room){const r=rooms[i.room]??={calls:0,tris:0,foes:0};r.calls=Math.max(r.calls,i.calls);r.tris=Math.max(r.tris,i.tris);r.foes=Math.max(r.foes,i.foes)}};
const step=goal=>F.evaluate(goal=>{const g=__G,s=g.stage,T=s.tides,h=g.party.active,M=s.map,b=__bot,room=M.byId[goal];
 const inside=(r,m=0)=>h.x>r.x0+m&&h.x<r.x1-m&&h.z>r.z0+m&&h.z<r.z1-m;
 const dist=q=>Math.hypot(q.x-h.x,q.z-h.z),P=([x,z])=>({x,z});
 b.job=false;b.holding=false;let hold=false;
 const foes=g.foes.filter(f=>!f.dead&&!f.invuln);
 const chore=()=>{const id=s.sealed;
  if(id==='outerN'&&T.winch<T.data.winch.sec)return {x:104,z:13.2,stay:true};
  if(id==='midE'){const m=T.singers.find(q=>!q.alive);if(m)return {x:m.x,z:m.z+1,stay:true};if(!foes.length)return {x:154,z:80,stay:true}}
  if(id==='outerE'&&T.car.state==='ready'&&foes.filter(f=>Math.abs(f.z-79)<2&&f.x<189).length>1)return {x:189.4,z:80.4};return null};
 if(s.sealed){const c=chore(),busy=foes.some(f=>Math.hypot(f.x-h.x,f.z-h.z)<2.2+f.radius);
  // Work the valves whenever nothing is in arm's reach, or every few seconds regardless.
  if(c&&(!busy||b.t%6<2.5||!foes.length)){if(dist(c)<1.3){if(!c.stay)hold=true;else if(!foes.length)b.nav=null;else{b.job=false;b.nav=null}}else{b.job=true;b.nav=__path(c)}}
  else{const near=[...foes].sort((a,c)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(c.x-h.x,c.z-h.z))[0];
   let blocked=false;if(near)for(let k=1;k<10;k++)if(!s.canWalk(h.x+(near.x-h.x)*k/10,h.z+(near.z-h.z)*k/10,.3,h)){blocked=true;break}
   if(blocked){b.job=true;b.nav=__path(near)}else b.nav=null}}
 else{const pick=s.pickups.find(k=>!k.got&&!k.locked&&k.kind!=='supply'&&k.x>room.x0&&k.x<room.x1&&k.z>room.z0&&k.z<room.z1);
  const to=pick?{x:pick.x,z:pick.z}:{x:room.cx,z:room.cz+1};
  if(!(inside(room,1.5)&&!pick))b.nav=__path(to);else b.nav=null}
 b.holding=hold;__run(hold?1.4:1.2,g=>g.stage.done);b.holding=false;
 const st=s.rooms[goal];const pick=s.pickups.some(k=>!k.got&&!k.locked&&k.kind!=='supply'&&k.x>room.x0&&k.x<room.x1&&k.z>room.z0&&k.z<room.z1);
 const ok=inside(room)&&!s.sealed&&!pick&&(room.fight&&goal!=='boss'?st.cleared:goal!=='boss');
 return {ok,done:s.done,res:g.result,x:+h.x.toFixed(1),z:+h.z.toFixed(1),sealed:s.sealed,keys:[...s.keys],boss:s.boss?Math.round(s.boss.hpFrac*100):null}},goal);
const knock=()=>F.evaluate(()=>{const g=__G;for(const h of g.party.heroes)if(h!==g.party.active){h.alive=false;h.hp=0}g.party.active.hp=1;g.party.iframe=0;g.party.barrier=null;g.party.applyHurt(9999,null);__run(2)});
let wipes=0,log=[],forced={},end='';
for(let k=0;k<ROUTE.length;k++){const goal=ROUTE[k];const t0=await F.evaluate(()=>__bot.vt()),d0=await F.evaluate(()=>__bot.dmgTaken);let last,ok=false;
 await F.evaluate(()=>{__bot.nav=null});
 for(let i=0;i<260;i++){if(await skip()==='duel'){end='DUEL';ok=true;break}last=await step(goal);if(i%3===1)await sample();
  if(wipe&&((goal==='midE'&&last.sealed==='midE'&&i>10&&!forced.midE)||(goal==='boss'&&last.sealed==='boss'&&last.boss<70&&!forced.boss))){forced[goal]=true;
   log.push('  before wipe '+await F.evaluate(()=>JSON.stringify({heart:__G.stage.tides.heart|0,boss:__G.stage.boss?.hpFrac,phase:__G.stage.boss?.phase})));await knock()}
  last=await F.evaluate(l=>({...l,done:__G.stage?.done??true,res:__G.result}),last);
  if(last.done&&last.res==='lose'){wipes++;if(wipes>5)break;await p.waitForTimeout(600);
   const at=await F.evaluate(()=>{const c=document.querySelector('#ov-body').textContent+' / '+(document.querySelector('.end-ex .rule')?.textContent??'');document.querySelector('#overlay .ov-actions button').click();return c});await p.waitForTimeout(800);
   const now=await F.evaluate(()=>({cp:__G.stage.checkpoint,x:+__G.party.active.x.toFixed(1),z:+__G.party.active.z.toFixed(1),sealed:__G.stage.sealed,keys:[...__G.stage.keys],heart:__G.stage.tides.heart|0,winch:__G.stage.tides.winch,day:__G.stage.tides.day,team:__G.party.heroes.map(h=>h.id).join(),foes:__G.foes.filter(f=>!f.dead).length}));
   log.push(`  WIPE in ${goal}: "${at}" -> ${JSON.stringify(now)}`);
   k=(now.cp==='rest'?ROUTE.indexOf('rest'):0)-1;ok=true;break}
  if(last.done&&last.res==='win'){ok=true;break}
  if(last.ok&&!(await F.evaluate(()=>__G.storyOn||__G.paused))){ok=true;break}}
 const x=await F.evaluate(()=>[__bot.vt(),__bot.dmgTaken,__G.party.heroes.map(h=>Math.round(h.hp)).join('/'),__G.stage?.kills,__G.stage?.tides?.turns]);
 log.push(`${goal}: ${(x[0]-t0).toFixed(0)}s dmg${Math.round(x[1]-d0)} hp${x[2]} k${x[3]} turns${x[4]} ${last?.boss!=null&&goal==='boss'?'boss'+last.boss+'% ':''}${ok?'ok':'?'}`);
 if(!ok){log.push('  STUCK '+JSON.stringify(last)+' '+await F.evaluate(()=>JSON.stringify([__bot.nav?.slice(0,3),__G.foes.filter(f=>!f.dead).map(f=>[f.id,f.x|0,f.z|0,Math.round(f.hp)])])));break}
 if(end||(last.done&&last.res==='win'))break}
console.log(`== 5-2 order=${order} avoid=${avoid} seed=${seed} wipes=${wipes} peak calls=${peak.calls}@${peak.room} tris=${peak.tris}\n  `+log.join('\n  '));
console.log('rooms',JSON.stringify(rooms));
if(end==='DUEL'){await p.waitForTimeout(3000);console.log('duel',await F.evaluate(()=>JSON.stringify({kj:!!document.querySelector('#kj'),name:document.querySelector('#kj')?.innerText.replace(/\s+/g,' ').slice(0,60),skip:!!document.querySelector('.kj-skip'),duel:JSON.parse(localStorage['endless_war.save.v1']).duels})));
 if(process.env.OUT)await p.screenshot({path:process.env.OUT+'/duel-'+order+'.png'});
 // The duel itself is its own game; finish it the way a win does.
 await F.evaluate(()=>{const s=__G.stage;document.querySelector('#kj')&&(window.__film=0,new MutationObserver(()=>{if(document.querySelector('.lantern-ending'))window.__film++}).observe(document.body,{childList:true,subtree:true}),0)||__G.finishDuel(s,()=>{__G.save.markClear(s.id);__G.result='win';__G.hud.showEnd(true,s.endStats())});document.querySelectorAll('#kj').forEach(e=>e.remove());__G.kaijuOn=false});
 for(let i=0;i<120;i++){await p.waitForTimeout(400);await F.evaluate(()=>{const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip,[class*=skip]')].find(x=>x.offsetHeight&&!x.closest('#cutin'));k?.click()});if(await F.evaluate(()=>__G.phase==='result'&&!document.querySelector('#overlay').hidden))break}}
await F.evaluate(()=>{__G.renderer.render=__R});await p.waitForTimeout(800);
console.log('result',await F.evaluate(()=>{const d=JSON.parse(localStorage['endless_war.save.v1']);return JSON.stringify({film:window.__film>0,result:__G.result,phase:__G.phase,cleared:d.cleared,shards:d.shards,buttons:[...document.querySelectorAll('#overlay .ov-actions button')].map(b=>b.textContent),rings:!!__G.scene.getObjectByName('TurningRings')})}));
if(process.env.OUT)await p.screenshot({path:process.env.OUT+'/win-'+order+'.png'});
console.log('err',p.er.filter(e=>!/fullscreen\.js/.test(e)).join(' | ').slice(0,800));await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,800));process.exit(1)})
