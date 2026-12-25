// node shot31.cjs stage w h lang out room[@x,z] ... [reduce]
const {L,open,enter,go}=require('./g.cjs');const [stage,w,h,lang,out,...spots]=process.argv.slice(2);
(async()=>{const b=await L.launch();const s=L.SAVE(+(process.env.CLR||4));s.settings.lang=lang;if(process.env.TEAM)s.team=process.env.TEAM.split(',');const q=process.env.HH==='0'?{handheld:'0'}:{};const p=await open(b,{w:+w,h:+h,lang,save:s,q,dpr:+(process.env.DPR||1)});const F=p.F;await enter(p,+stage[0],stage);await go(p);await p.waitForTimeout(1200);
await F.evaluate(()=>{__G.dev.god=true;__G.stage.beat=(t,a)=>a?.()});
for(const sp of spots){const [r,at]=sp.split('@');await F.evaluate(([r,at,pre])=>{const g=__G,st=g.stage;if(st.sealed){for(const f of g.foes)f.dead||(f.dead=true,g.scene.remove(f.mesh));g.foes.length=0;st.rooms[st.sealed].active=false;st.rooms[st.sealed].cleared=true;st.sealed=null;st.pending=[]}g.paused=false;if(st.map.byId[r])st.teleport(r);if(at){const [x,z]=at.split(',').map(Number);g.party.place(x,z);g.camRig.snap(x,z)}if(pre)eval(pre)},[r,at,process.env.PRE||'']);
await p.waitForTimeout(+(process.env.WAIT||2500));await p.screenshot({path:`${__dirname}/../shots/${out}_${sp.replace(/[^\w-]/g,'_')}.png`})}
console.log('ok',p.er.join('|').slice(0,600));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,700));process.exit(1)})
