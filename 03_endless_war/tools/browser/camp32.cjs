// EW=url node camp32.cjs [avoid] [seed] [down]  — the bot walks every room of 3-2, then enters the duel.
// down: shenting starts downed, so the drums have to be struck by hand.
const fs=require('fs');const {L,open,enter,go}=require('./g.cjs');const [avoid='0.6',seed='7',down='']=process.argv.slice(2);
const ROUTE=['drumhall','barracks','drumhall','balcony','secret','balcony','archive','armory','vault','armory','lookout','summit'];
(async()=>{const b=await L.launch();const s=L.SAVE(5);const p=await open(b,{w:390,h:844,save:s});const F=p.F;await enter(p,3,'3-2');await go(p);await p.waitForTimeout(600);
await F.evaluate(()=>{window.__R=__G.renderer.render.bind(__G.renderer)});
await F.evaluate(fs.readFileSync(__dirname+'/bot31.js','utf8'));
await F.evaluate(([a,s,down])=>{__bot.avoid=+a;__bot.seed(+s);__bot.install();__G.flags.quickPass=true;const T=__G.stage.tides;T.data.controls={};__G.paused=false;
 if(down){const h=__G.party.heroes.find(h=>h.id==='shenting');h.alive=false;h.hp=0;if(__G.party.active===h)__G.party.idx=0}},[avoid,seed,down]);
const skip=async()=>{for(let i=0;i<60;i++){const r=await F.evaluate(()=>{const g=__G;if(document.querySelector('.kj-skip,#kj'))return 'duel';const bl=document.querySelector('#overlay[data-kind=bless]:not([hidden]) #ov-extra button');if(bl){(document.querySelector('[data-confirm=yes]')??bl).click();return 'x'}const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip,[class*=skip]')].find(x=>x.offsetHeight&&x.className!=='kj-skip'&&!x.closest('#cutin'));if(k)k.click();return g.storyOn?'story':g.paused?'paused':'ok'});if(r==='ok'||r==='duel')return r;await p.waitForTimeout(250)}return 'stuck'};
let peak={calls:0,tris:0,room:''};
const sample=async()=>{await F.evaluate(()=>{__G.renderer.render=__R});await p.waitForTimeout(150);const i=await F.evaluate(()=>{const i=__G.renderer.info.render,o={calls:i.calls,tris:i.triangles,room:__G.stage?.current?.id};__G.renderer.render=()=>{};return o});if(i.calls>peak.calls)peak={...peak,calls:i.calls,room:i.room};peak.tris=Math.max(peak.tris,i.tris)};
// one chunk of play toward `goal`, steering round walls through the link's own doors
const step=goal=>F.evaluate(goal=>{const g=__G,s=g.stage,T=s.tides,h=g.party.active,M=s.map,b=__bot;
 const inside=(r,m=0)=>h.x>r.x0+m&&h.x<r.x1-m&&h.z>r.z0+m&&h.z<r.z1-m;const at=()=>M.rooms.find(r=>inside(r))?.id;
 const walk=pts=>{b.nav=pts};
 const room=M.byId[goal],cur=at();
 if(!s.sealed&&!T.ride&&!inside(room,1.2)&&!b.nav?.length){
  if(cur===goal)walk([{x:room.cx,z:room.cz}]);
  else{const from=cur??b.from,l=M.links.find(l=>(l.a===from&&l.b===goal)||(l.a===goal&&l.b===from));
   if(!l)walk([{x:M.byId[from].cx,z:M.byId[from].cz}]);else{const fwd=l.a===from,o={N:[0,1],S:[0,-1],E:[-1,0],W:[1,0]},pa=fwd?l.pa:l.pb,sa=fwd?l.sideA:l.sideB,pb=fwd?l.pb:l.pa,sb=fwd?l.sideB:l.sideA;
    const inA={x:pa.x+o[sa][0]*1.7,z:pa.z+o[sa][1]*1.7},inB={x:pb.x+o[sb][0]*2.6,z:pb.z+o[sb][1]*2.6};
    const lift=T.lifts.find(x=>x.link===l);
    if(lift){const e=lift.ends[fwd?0:1];walk([inA,{x:e.x,z:e.z}])}else{const path=fwd?l.path:[...l.path].reverse();walk([inA,...path.map(q=>({x:q.x,z:q.z})),inB])}}}}
 if(cur)b.from=cur;
 // room jobs: drums, the shard, the altar
 const foes=g.foes.filter(f=>!f.dead);
 if(!b.nav?.length&&!T.ride&&inside(room)){
  const drum=T.roomDrums(goal).find(d=>!d.lit&&!T.done[goal]);
  const busy=foes.some(f=>Math.hypot(f.x-h.x,f.z-h.z)<7);
  if(drum&&!busy){b.job=drum}else b.job=null;
  if(goal==='secret'&&T.shard&&!T.shard.got&&!T.shard.locked)walk([{x:T.shard.x,z:T.shard.z}]);
  if(goal==='summit')walk([{x:48,z:17}]);
 }
 let hold=false;
 if(b.job){if(b.job.lit||T.done[goal])b.job=null;else{const d=Math.hypot(b.job.x-h.x,b.job.z+1.4-h.z);if(d>.6)b.nav=[{x:b.job.x,z:b.job.z+1.4}];else{b.nav=null;hold=true}}}
 b.holding=hold;
 if(hold)__run(1.2,()=>!!b.job?.lit||T.done[goal]);
 else __run(b.job?1:4,g=>g.stage.done||(!!g.stage.sealed&&!b.job&&!!b.nav?.length)||(g.stage.tides&&!!g.stage.tides.ride!==!!T.__r));
 b.holding=false;
 if(g.stage.tides&&!!g.stage.tides.ride)b.nav=null;
 if(s.sealed&&!b.job)b.nav=null;
 const st=s.rooms[goal];
 const ok=inside(room)&&!s.sealed&&!T.ride&&(goal==='secret'?!!T.shard?.got:goal==='summit'?false:room.fight?st.cleared:true);
 return {ok,done:s.done,res:g.result,at:at(),x:+h.x.toFixed(1),z:+h.z.toFixed(1),sealed:s.sealed,arrived:T.arrived,floor:T.floor,drums:Object.keys(T.done)}},goal);
let wipes=0,log=[],end='';
for(let k=0;k<ROUTE.length&&!end;k++){const goal=ROUTE[k];const t0=await F.evaluate(()=>__bot.vt()),d0=await F.evaluate(()=>__bot.dmgTaken);let last,ok=false;
 await F.evaluate(()=>{__bot.nav=null;__bot.job=null});
 for(let i=0;i<150;i++){const sk=await skip();if(sk==='duel'){end='DUEL';break}
  last=await step(goal);if(i%3===1)await sample();
  if(last.done&&last.res==='lose'){wipes++;if(wipes>3){end='LOSE';break}await p.waitForTimeout(600);
   const at=await F.evaluate(()=>{const c=document.querySelector('#ov-body').textContent;document.querySelector('#overlay .ov-actions button').click();return c});await p.waitForTimeout(800);
   const now=await F.evaluate(()=>({cp:__G.stage.checkpoint,x:__G.party.active.x,z:__G.party.active.z,sealed:__G.stage.sealed,cleared:Object.entries(__G.stage.rooms).filter(([,r])=>r.cleared).map(([k])=>k)}));
   log.push(`  WIPE in ${goal}: "${at}" -> ${JSON.stringify(now)}`);
   if(down)await F.evaluate(()=>{const h=__G.party.heroes.find(h=>h.id==='shenting');h.alive=false;h.hp=0;if(__G.party.active===h)__G.party.idx=0});
   k=ROUTE.indexOf(now.cp==='start'?'drumhall':now.cp)-1;break}
  if(last.ok&&!(await F.evaluate(()=>__G.storyOn||__G.paused))){ok=true;break}}
 const x=await F.evaluate(()=>[__bot.vt(),__bot.dmgTaken,__G.party.heroes.map(h=>Math.round(h.hp)).join('/'),__G.stage?.kills]);
 log.push(`${goal}: ${(x[0]-t0).toFixed(0)}s dmg${Math.round(x[1]-d0)} hp${x[2]} k${x[3]} floor${last?.floor} ${ok?'ok':end||'?'}`);
 if(!ok&&!end&&!(last?.done&&last.res==='lose')){log.push('  STUCK '+JSON.stringify(last)+' nav '+await F.evaluate(()=>JSON.stringify([__bot.nav,__G.foes.filter(f=>!f.dead).map(f=>[f.id,f.x|0,f.z|0])])));break}}
console.log(`== 3-2 avoid=${avoid} seed=${seed} ${down?'shenting-down':''} wipes=${wipes} peak calls=${peak.calls}@${peak.room} tris=${peak.tris}\n  `+log.join('\n  '));
if(end==='DUEL'){await p.waitForTimeout(3000);console.log('duel',await F.evaluate(()=>JSON.stringify({kj:!!document.querySelector('#kj'),skip:!!document.querySelector('.kj-skip'),duel:JSON.parse(localStorage['endless_war.save.v1']).duels})));
 await F.evaluate(()=>document.querySelector('.kj-skip')?.click());
 for(let i=0;i<60;i++){await p.waitForTimeout(400);await skip().catch(()=>{});await F.evaluate(()=>{const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip,[class*=skip]')].find(x=>x.offsetHeight&&!x.closest('#cutin'));k?.click()});if(await F.evaluate(()=>__G.phase==='result'&&!document.querySelector('#overlay').hidden))break}
 await p.waitForTimeout(800);console.log('result',await F.evaluate(()=>{const d=JSON.parse(localStorage['endless_war.save.v1']);return JSON.stringify({phase:__G.phase,cleared:d.cleared,shards:d.shards,buttons:[...document.querySelectorAll('#overlay .ov-actions button')].map(b=>b.textContent),tower:!!__G.scene.getObjectByName('ThunderTower')})}));
 if(process.env.OUT)await p.screenshot({path:process.env.OUT+'/win.png'})}
console.log('err',p.er.filter(e=>!/fullscreen\.js/.test(e)).join(' | ').slice(0,500));await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,800));process.exit(1)})
