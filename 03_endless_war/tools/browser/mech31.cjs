// node mech31.cjs stage w h lang out case...
const {L,open,enter,go}=require('./g.cjs');const [stage,w,h,lang,out,...cases]=process.argv.slice(2);
const C={
 gustwarn:['bridge','const T=st.tides;T.gustT=3.5;',700], gust:['bridge','const T=st.tides;T.gustT=4.8;g.party.place(21,82)',300],
 train:['track','st.tides.train.t=17.4;g.party.place(101,113)',1300], trainpass:['track','st.tides.train.t=19.7;g.party.place(101.6,114)',2600],
 strike:['bridge','st.tides.nextStrike=.1',700], bolt:['weather','st.tides.nextStrike=.05;st.tides.steps.weather=2',1380],
 mill:['mill','st.tides.bladeT=8.4;g.party.place(20,115)',900], switch:['weather','g.party.place(101,73.6);st.tides.steps.weather=1;g.input.held=k=>k==="interact"',2200],
 echo:['echo','st.tides.nextEcho=.2;g.party.place(59,55)',1300], echo2:['echo','st.tides.nextEcho=1.4;g.party.place(60,63)',2100],
 cabin:['secret','st.tides.cabin=6;g.party.place(5,79.4);g.input.held=k=>k==="interact"',1500], case:['secret','st.tides.hold=2.4;g.party.place(5.4,79.9);g.input.held=k=>k==="interact"',500],
 fall:['bridge','g.party.place(24.6,87);st.tides.gustT=4.6;st.tides.flip=1',1500],
 caught:['market','st.tides.frontZ=93;g.party.place(56,100)',2600], front:['start','st.tides.frontZ=152',1500],
 ride:['train','st.grant("switch")',4200], arrive:['train','st.grant("switch");st.tides.rode=true;st.tides.boarding=false',1500],
 yard:['platform','st.grant("switch");st.tides.guard=18',2500], open:['platform','st.grant("switch");st.tides.guard=.1;const F=()=>{st.queues.platform=[];st.pending=[];st.rooms.platform.wave=2;for(const f of g.foes)f.dead||(f.dead=true,g.scene.remove(f.mesh))};F();setTimeout(F,200)',2100],
};
(async()=>{const b=await L.launch();const s=L.SAVE(+(process.env.CLR||4));s.settings.lang=lang;const q=process.env.HH==='0'?{handheld:'0'}:{};const p=await open(b,{w:+w,h:+h,lang,save:s,q,dpr:1});const F=p.F;await enter(p,+stage[0],stage);await go(p);await p.waitForTimeout(1200);
await F.evaluate(()=>{__G.dev.god=true;__G.stage.beat=(t,a)=>a?.();__G.__held=__G.input.held});
for(const c of cases){const [r,pre,wait]=C[c];await F.evaluate(([r,pre])=>{const g=__G,st=g.stage;g.input.held=g.__held;if(st.sealed){for(const f of g.foes)f.dead||(f.dead=true,g.scene.remove(f.mesh));g.foes.length=0;st.rooms[st.sealed].active=false;st.sealed=null;st.pending=[]}for(const k in st.rooms)st.rooms[k].cleared=false;st.done=false;g.paused=false;st.tides.retry();st.tides.steps={};st.tides.rode=false;st.teleport(r);},[r,pre]);
await p.waitForTimeout(+(process.env.SETTLE||1900));await F.evaluate(pre=>{const g=__G,st=g.stage;eval(pre);g.camRig.snap(g.party.active.x,g.party.active.z)},pre);
await p.waitForTimeout(wait);await p.screenshot({path:`${__dirname}/../shots/${out}_${c}.png`});console.log(c,await F.evaluate(()=>{const g=__G,T=g.stage.tides,h=g.party.active;return JSON.stringify({x:h.x.toFixed(1),z:h.z.toFixed(1),hp:h.hp|0,front:T.frontZ|0,ride:T.ride,foes:g.foes.filter(f=>!f.dead).length})}))}
console.log('ok',p.er.join('|').slice(0,900));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,700));process.exit(1)})
