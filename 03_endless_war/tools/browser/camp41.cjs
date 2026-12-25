// EW=url node camp41.cjs [avoid] [seed] [wipe] — the bot walks every room of 4-1 to the result screen.
// Q='shipo=new' adds preview parameters to the address.
// wipe: the party is knocked out once during the lift defence, to check the retry from the rest shelter.
const fs=require('fs');const {L,open,enter,go}=require('./g.cjs');const [avoid='0.6',seed='7',wipe='']=process.argv.slice(2);
const ROUTE=['camp','pit','prison','conveyor','vault','plant','pit','secret','shaft','camp','rest','lift'];
(async()=>{const b=await L.launch();const s=L.SAVE(6);s.shards=['shard01'];const p=await open(b,{w:390,h:844,save:s,q:Object.fromEntries(new URLSearchParams(process.env.Q||''))});const F=p.F;await enter(p,4,'4-1');await go(p);await p.waitForTimeout(600);
await F.evaluate(()=>{window.__R=__G.renderer.render.bind(__G.renderer)});
await F.evaluate(fs.readFileSync(__dirname+'/bot31.js','utf8'));
await F.evaluate(([a,s])=>{__bot.avoid=+a;__bot.seed(+s);__bot.install();__G.stage.tides.data.controls={};__G.paused=false},[avoid,seed]);
const skip=async()=>{for(let i=0;i<60;i++){const r=await F.evaluate(()=>{const g=__G;const bl=document.querySelector('#overlay[data-kind=bless]:not([hidden]) #ov-extra button');if(bl){(document.querySelector('[data-confirm=yes]')??bl).click();return 'x'}const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip,[class*=skip]')].find(x=>x.offsetHeight&&!x.closest('#cutin'));if(k)k.click();return g.storyOn?'story':g.paused&&!g.stage?.done?'paused':'ok'});if(r==='ok')return r;await p.waitForTimeout(250)}return 'stuck'};
let peak={calls:0,tris:0,room:''};const rooms={};
const sample=async()=>{await F.evaluate(()=>{__G.renderer.render=__R});await p.waitForTimeout(150);const i=await F.evaluate(()=>{const i=__G.renderer.info.render,o={calls:i.calls,tris:i.triangles,room:__G.stage?.current?.id};__G.renderer.render=()=>{};return o});if(i.calls>peak.calls)peak={...peak,calls:i.calls,room:i.room};peak.tris=Math.max(peak.tris,i.tris);if(i.room){const r=rooms[i.room]??={calls:0,tris:0};r.calls=Math.max(r.calls,i.calls);r.tris=Math.max(r.tris,i.tris)}};
const step=goal=>F.evaluate(goal=>{const g=__G,s=g.stage,T=s.tides,h=g.party.active,M=s.map,b=__bot;
 const inside=(r,m=0)=>h.x>r.x0+m&&h.x<r.x1-m&&h.z>r.z0+m&&h.z<r.z1-m;const cur=M.rooms.find(r=>inside(r))?.id;if(cur)b.from=cur;
 const room=M.byId[goal],o={N:[0,1],S:[0,-1],E:[-1,0],W:[1,0]};
 // next hop on the route: open doors, plus cracked walls once the quake is learned
 const hop=(from)=>{const seen=new Set([from]),q=[[from,null]];while(q.length){const[id,first]=q.shift();for(const l of M.links){const n=l.a===id?l.b:l.b===id?l.a:null;if(!n||seen.has(n)||(l.lock&&!s.openLocks.has(l.i)&&!(l.lock.key==='quake'&&s.keys.has('quake'))))continue;seen.add(n);const f=first??{l,to:n};if(n===goal)return f;q.push([n,f])}}return null};
 let hold=false;const from=cur??b.from;
 if(!s.sealed&&from&&from!==goal){const n=hop(from),c=n&&T.cracks.find(k=>k.l===n.l&&!k.open);if(c&&Math.hypot(c.x-h.x,c.z-h.z)<2.8){b.nav=null;hold=true}}
 if(!hold&&!s.sealed&&!inside(room,1.2)&&!b.nav?.length){
  if(from===goal)b.nav=[{x:room.cx,z:room.cz+1}];
  else{const n=hop(from);if(n){const l=n.l,fwd=l.a===from,pa=fwd?l.pa:l.pb,sa=fwd?l.sideA:l.sideB,pb=fwd?l.pb:l.pa,sb=fwd?l.sideB:l.sideA;
    const crack=T.cracks.find(c=>c.l===l&&!c.open);
    const inA={x:pa.x+o[sa][0]*1.7,z:pa.z+o[sa][1]*1.7},inB={x:pb.x+o[sb][0]*2.6,z:pb.z+o[sb][1]*2.6};
    if(crack){const at={x:crack.x+o[crack.side][0]*1.2,z:crack.z+o[crack.side][1]*1.2};b.nav=[at]}
    else b.nav=[inA,...(fwd?l.path:[...l.path].reverse()).map(q=>({x:q.x,z:q.z})),inB]}}}
 if(!hold&&!s.sealed&&inside(room)&&!b.nav?.length){
  const pick=s.pickups.find(k=>!k.got&&!k.locked&&k.x>room.x0&&k.x<room.x1&&k.z>room.z0&&k.z<room.z1);
  if(pick)b.nav=[{x:pick.x,z:pick.z}];
  if(goal==='pit'&&T.ambush==='pending')b.nav=[{x:room.cx,z:room.cz}];}
 b.holding=hold;
 if(hold)__run(1.3);else __run(3,g=>g.stage.done||(!!g.stage.sealed&&!!b.nav?.length));
 b.holding=false;if(s.sealed)b.nav=null;
 const st=s.rooms[goal];
 const pick=s.pickups.some(k=>!k.got&&!k.locked&&k.x>room.x0&&k.x<room.x1&&k.z>room.z0&&k.z<room.z1);
 const ok=inside(room)&&!s.sealed&&!pick&&(room.fight?st.cleared:true)&&!(goal==='pit'&&T.ambush==='pending')&&!(goal==='camp'&&T.following&&!T.done.escort);
 return {ok,done:s.done,res:g.result,at:cur,x:+h.x.toFixed(1),z:+h.z.toFixed(1),sealed:s.sealed,keys:[...s.keys],miners:T.standing(),following:T.following}},goal);
let wipes=0,log=[],forced=false,minMiners=12;
for(let k=0;k<ROUTE.length;k++){const goal=ROUTE[k];const t0=await F.evaluate(()=>__bot.vt()),d0=await F.evaluate(()=>__bot.dmgTaken);let last,ok=false;
 await F.evaluate(()=>{__bot.nav=null});
 for(let i=0;i<200;i++){await skip();last=await step(goal);if(i%3===1)await sample();if(last.following)minMiners=Math.min(minMiners,last.miners);
  if(wipe&&!forced&&goal==='lift'&&last.sealed==='lift'&&i>4){forced=true;await F.evaluate(()=>{const g=__G;for(const h of g.party.heroes)if(h!==g.party.active){h.alive=false;h.hp=0}g.party.active.hp=1;g.party.iframe=0;g.party.barrier=null;g.party.applyHurt(9999,null);__run(2)})}
  last=await F.evaluate(l=>({...l,done:__G.stage.done,res:__G.result}),last);
  if(last.done&&last.res==='lose'){wipes++;if(wipes>3)break;await p.waitForTimeout(600);
   const at=await F.evaluate(()=>{const c=document.querySelector('#ov-body').textContent;document.querySelector('#overlay .ov-actions button').click();return c});await p.waitForTimeout(800);
   const now=await F.evaluate(()=>({cp:__G.stage.checkpoint,x:__G.party.active.x,z:__G.party.active.z,sealed:__G.stage.sealed,keys:[...__G.stage.keys],miners:__G.stage.tides.standing(),following:__G.stage.tides.following,liftT:__G.stage.tides.liftT}));
   log.push(`  WIPE in ${goal}: "${at}" -> ${JSON.stringify(now)}`);
   k=(now.cp==='start'?0:ROUTE.indexOf(now.cp))-1;ok=true;break}
  if(last.done&&last.res==='win'){ok=true;break}
  if(last.ok&&!(await F.evaluate(()=>__G.storyOn||__G.paused))){ok=true;break}}
 const x=await F.evaluate(()=>[__bot.vt(),__bot.dmgTaken,__G.party.heroes.map(h=>Math.round(h.hp)).join('/'),__G.stage?.kills]);
 log.push(`${goal}: ${(x[0]-t0).toFixed(0)}s dmg${Math.round(x[1]-d0)} hp${x[2]} k${x[3]} miners${last?.miners} ${ok?'ok':'?'}`);
 if(!ok){log.push('  STUCK '+JSON.stringify(last)+' nav '+await F.evaluate(()=>JSON.stringify([__bot.nav,__G.foes.filter(f=>!f.dead).map(f=>[f.id,f.x|0,f.z|0])])));break}
 if(last.done&&last.res==='win')break}
for(let i=0;i<40;i++){await skip();if(await F.evaluate(()=>__G.phase==='result'&&!document.querySelector('#overlay').hidden))break;await F.evaluate(()=>__run(1));await p.waitForTimeout(300)}
console.log(`== 4-1 avoid=${avoid} seed=${seed} wipes=${wipes} minMiners=${minMiners} peak calls=${peak.calls}@${peak.room} tris=${peak.tris}\n  `+log.join('\n  '));
console.log('rooms',JSON.stringify(rooms));
await F.evaluate(()=>{__G.renderer.render=__R});await p.waitForTimeout(600);
console.log('result',await F.evaluate(()=>{const d=JSON.parse(localStorage['endless_war.save.v1']);return JSON.stringify({result:__G.result,cleared:d.cleared,shards:d.shards,buttons:[...document.querySelectorAll('#overlay .ov-actions button')].map(b=>b.textContent),mine:!!__G.scene.getObjectByName('WastelandMine')})}));
if(process.env.OUT)await p.screenshot({path:process.env.OUT+'/win.png'});
console.log('err',p.er.filter(e=>!/fullscreen\.js/.test(e)).join(' | ').slice(0,800));await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,800));process.exit(1)})
