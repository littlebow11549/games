const {L,open,enter,go}=require('./g.cjs');
(async()=>{const b=await L.launch();const s=L.SAVE(6);s.shards=['shard05'];s.settings.reduceMotion=true;const p=await open(b,{w:390,h:844,save:s});const F=p.F;await enter(p,3,'3-1');await go(p);await p.waitForTimeout(800);
for(const r of ['weather','platform']){await F.evaluate(r=>{const g=__G,s=g.stage;s.beat=(t,a)=>a?.();s.keys.add('switch');if(r==='platform')s.tides.frontZ=90;if(r==='platform'){s.rooms.weather.cleared=true}s.teleport(r)},r);await p.waitForTimeout(1500);if(r==='platform')await p.screenshot({path:__dirname+'/../shots/reduce.png'});
await F.evaluate(()=>{const P=__G.party;for(let i=0;i<6&&P.heroes.some(h=>h.alive);i++)P.applyHurt(9999,{name:'x'})});await p.waitForTimeout(1200);
console.log(r,await F.evaluate(()=>JSON.stringify([...document.querySelectorAll('#overlay .ov-actions button')].map(b=>b.textContent))));if(r==='weather')await p.screenshot({path:__dirname+'/../shots/wipe.png'});
await F.evaluate(()=>document.querySelector('#overlay .ov-actions button').click());await p.waitForTimeout(1500);
console.log(await F.evaluate(()=>{const g=__G,s=g.stage,h=g.party.active;return JSON.stringify({at:s.current?.id,x:h.x,z:h.z,hp:h.hp,front:s.tides.frontZ,sealed:s.sealed,guard:s.tides.guard,steps:s.tides.steps})}));
await F.evaluate(()=>{const g=__G,s=g.stage;for(const f of g.foes)f.dead||(f.dead=true,g.scene.remove(f.mesh));if(s.sealed)s.rooms[s.sealed].active=false;s.sealed=null;s.pending=[]})}
// leave to menu then into 2-1: scene lights restored
const lights=()=>F.evaluate(()=>JSON.stringify([__G.sun.color.getHex(),__G.sun.intensity,__G.scene.fog?.color.getHex()]));const l3=await lights();await F.evaluate(()=>__G.toMenu());await p.waitForTimeout(800);console.log('lights',l3,await lights(),'left',await F.evaluate(()=>[!!document.querySelector('#storm-front'),__G.scene.children.filter(o=>/Storm/.test(o.name)).length,__G.renderer.info.memory.geometries].join()));
console.log('err',p.er.join('|').slice(0,500));await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,600));process.exit(1)})
