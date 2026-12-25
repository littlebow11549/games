const {L,open,enter,go}=require('./g.cjs');
(async()=>{const b=await L.launch();
for(const st of ['2-1','2-2']){const p=await open(b,{w:390,h:844,save:L.SAVE(4)});const F=p.F;await enter(p,2,st);await go(p);await p.waitForTimeout(1000);
const rooms=await F.evaluate(()=>{const g=__G;g.dev.god=true;g.stage.beat=(t,a)=>a?.();return g.stage.map.rooms.filter(r=>JSON.stringify(r).includes('enemy08')).map(r=>r.id)});
if(rooms.length){await F.evaluate(r=>__G.stage.teleport(r),rooms[0]);await p.waitForTimeout(2500)}
await p.screenshot({path:__dirname+`/../shots/m8_${st}.png`});
console.log(st,rooms,await F.evaluate(()=>JSON.stringify(__G.foes.map(f=>f.id??f.def?.id??f.data?.id))),'err',p.er.join('|').slice(0,300));await p.context().close()}
const c=await L.open(b,{w:844,h:390,q:{handheld:'1'},save:L.SAVE(4)}).catch(e=>null);if(c){await c.waitForTimeout(800);await c.screenshot({path:__dirname+'/../shots/m8_land.png'});console.log('land err',c.er.join('|'))}
await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,500));process.exit(1)})
