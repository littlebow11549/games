// EW=http://127.0.0.1:PORT/03_endless_war/ OUT=dir node shot32.cjs room[@x,z][:wait] ...
const {L,open,enter,go}=require('./g.cjs');const spots=process.argv.slice(2),out=process.env.OUT||'.';
(async()=>{const b=await L.launch();const s=L.SAVE(5);s.settings.lang=process.env.LANG2||'zh-Hant';if(process.env.TEAM)s.team=process.env.TEAM.split(',');
const p=await open(b,{w:+(process.env.W||390),h:+(process.env.H||844),lang:s.settings.lang,save:s});const F=p.F;await enter(p,3,'3-2');await go(p);await p.waitForTimeout(1500);
await F.evaluate(()=>{__G.dev.god=true;__G.stage.beat=(t,a)=>a?.();__G.stage.keys.add('lift1');__G.stage.grant('lift1');__G.stage.grant('lift2')});
for(const sp of spots){const [spot,wait]=sp.split(':'),[r,at]=spot.split('@');
 await F.evaluate(([r,at,pre])=>{const g=__G,st=g.stage;for(const f of g.foes)f.dead||(f.dead=true,g.scene.remove(f.mesh));g.foes.length=0;if(st.sealed){st.rooms[st.sealed].active=false;st.sealed=null}st.pending=[];st.queues={};g.paused=false;st.tides.ride=null;st.tides.arrived=false;
  st.teleport(r);if(at){const [x,z]=at.split(',').map(Number);g.party.place(x,z);g.camRig.snap(x,z)}if(pre)eval(pre)},[r,at,process.env.PRE||'']);
 await p.waitForTimeout(+(wait||3200));await p.screenshot({path:`${out}/${spot.replace(/[^\w-]/g,'_')}.png`});
 console.log(sp,await F.evaluate(()=>{const g=__G,i=g.renderer.info;return JSON.stringify({floor:g.stage.tides?.floor,calls:i.render.calls,tris:i.render.triangles,tex:i.memory.textures,foes:g.foes.filter(f=>!f.dead).length,done:g.stage.done})}))}
console.log('err',p.er.join('|').slice(0,600));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,700));process.exit(1)})
