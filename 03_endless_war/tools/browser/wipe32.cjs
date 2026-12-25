// EW=url OUT=dir node wipe32.cjs — retry after a wipe, the lift ride, the lit drums, the lookout talk and leaving the tower.
const {L,open,enter,go}=require('./g.cjs');const out=process.env.OUT||'.';
(async()=>{const b=await L.launch();const s=L.SAVE(5);const p=await open(b,{w:390,h:844,save:s});const F=p.F;await enter(p,3,'3-2');await go(p);await p.waitForTimeout(1000);
const wipe=async label=>{await F.evaluate(()=>{const P=__G.party;for(let i=0;i<9&&P.heroes.some(h=>h.alive);i++)P.applyHurt(9999,{name:'x'})});await p.waitForTimeout(1500);
 const btn=await F.evaluate(()=>JSON.stringify([document.querySelector('#ov-body').textContent,...[...document.querySelectorAll('#overlay .ov-actions button')].map(b=>b.textContent)]));
 await F.evaluate(()=>document.querySelector('#overlay .ov-actions button').click());await p.waitForTimeout(1500);
 console.log(label,btn,await F.evaluate(()=>{const g=__G,s=g.stage,T=s.tides,h=g.party.active;return JSON.stringify({at:s.current?.id,x:+h.x.toFixed(1),z:+h.z.toFixed(1),hp:h.hp,floor:T.floor,sealed:s.sealed,cp:s.checkpoint,keys:[...s.keys],drums:T.drums.filter(d=>d.lit).length,guests:T.guests.length,phase:g.phase})}))};
const clearFoes=()=>F.evaluate(()=>{const g=__G,st=g.stage;for(const f of g.foes)f.dead||(f.dead=true,g.scene.remove(f.mesh));st.pending=[];st.queues={};if(st.sealed){st.rooms[st.sealed].active=false;st.sealed=null}});
await F.evaluate(()=>{__G.stage.beat=(t,a)=>a?.();__G.stage.teleport('drumhall')});await p.waitForTimeout(800);await wipe('drumhall-wipe');
await F.evaluate(()=>{const s=__G.stage;s.teleport('drumhall');s.tides.solve('drumhall')});await p.waitForTimeout(900);await F.evaluate(()=>{__G.dev.god=true;__G.party.place(42,131)});await p.waitForTimeout(900);await p.screenshot({path:out+'/drums_lit.png'});
await clearFoes();await F.evaluate(()=>{const s=__G.stage;s.rooms.drumhall.cleared=true;s.checkpoint='drumhall';s.grant('lift1');const lift=s.tides.lifts.find(l=>l.link.a==='drumhall'&&l.link.b==='archive');__G.party.place(lift.ends[0].x,lift.ends[0].z);__G.camRig.snap(lift.ends[0].x,lift.ends[0].z)});
await p.waitForTimeout(700);await p.screenshot({path:out+'/lift_ride.png'});console.log('ride',await F.evaluate(()=>JSON.stringify([!!__G.stage.tides.ride,__G.stage.tides.floor])));await p.waitForTimeout(3500);console.log('arrived',await F.evaluate(()=>JSON.stringify([__G.stage.tides.floor,__G.stage.current?.id,!!__G.stage.tides.ride])));
await clearFoes();await F.evaluate(()=>{__G.dev.god=false;__G.stage.teleport('armory')});await p.waitForTimeout(800);await wipe('armory-wipe');
await F.evaluate(()=>{const s=__G.stage;s.grant('lift2');s.teleport('lookout')});await p.waitForTimeout(1200);await F.evaluate(()=>{__G.stage.teleport('armory')});await p.waitForTimeout(800);await wipe('after-lookout-wipe');
await F.evaluate(()=>{delete __G.stage.beat;__G.stage.seen?.delete?.('lookout32');__G.stage.playedBeats?.delete?.('lookout')});
const lights=()=>F.evaluate(()=>JSON.stringify([__G.sun.color.getHex(),__G.sun.intensity,__G.scene.fog?.color.getHex()]));const mem=()=>F.evaluate(()=>JSON.stringify(__G.renderer.info.memory));
const l1=await lights(),m1=await mem();await F.evaluate(()=>__G.toMenu());await p.waitForTimeout(1200);console.log('lights in tower',l1,'menu',await lights(),'mem',m1,await mem(),'left',await F.evaluate(()=>JSON.stringify([!!document.querySelector('#storm-front'),!!__G.scene.getObjectByName('ThunderTower')])));
console.log('err',p.er.filter(e=>!/fullscreen\.js/.test(e)).join('|').slice(0,500));await p.close?.();
// the real lookout conversation and the opening, with story playing
const q=await open(b,{w:390,h:844,save:L.SAVE(5)});const G=q.F;await enter(q,3,'3-2');await G.evaluate(()=>document.querySelector('#menu-start').click());await q.waitForTimeout(3500);await q.screenshot({path:out+'/opening.png'});
for(let i=0;i<60;i++){await q.waitForTimeout(400);if(await G.evaluate(()=>{const k=document.querySelector('#story .st-skip');if(k){k.click();return false}return !!document.querySelector('[data-brief-action=sortie]')&&!document.querySelector('#overlay').hidden}))break}
await q.screenshot({path:out+'/brief.png'});await G.evaluate(()=>document.querySelector('[data-brief-action=sortie]').click());await q.waitForTimeout(1500);
await G.evaluate(()=>{__G.dev.god=true;__G.stage.keys.add('lift1');__G.stage.keys.add('lift2');__G.stage.teleport('lookout')});await q.waitForTimeout(2500);await q.screenshot({path:out+'/talk.png'});
console.log('talk',await G.evaluate(()=>JSON.stringify([__G.storyOn,document.querySelector('#story')?.textContent.slice(0,90)])));
console.log('err2',q.er.filter(e=>!/fullscreen\.js/.test(e)).join('|').slice(0,500));await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,700));process.exit(1)})
