// node perf.cjs stage w h : draw calls / triangles per room, standing still and with first wave
const {L,open,enter,go}=require('./g.cjs');const [stage,w='390',h='844']=process.argv.slice(2);
(async()=>{const b=await L.launch();const s=L.SAVE(4);const p=await open(b,{w:+w,h:+h,save:s});const F=p.F;await enter(p,+stage[0],stage);await go(p);await p.waitForTimeout(1500);
const rooms=await F.evaluate(()=>__G.stage.map.rooms.map(r=>r.id));const out=[];
await F.evaluate(()=>{__G.dev.god=true;__G.beat0=__G.stage.beat;__G.stage.beat=(t,a)=>a?.()});
for(const r of rooms){const x=await F.evaluate(async r=>{const g=__G,st=g.stage;if(st.sealed){for(const f of g.foes)f.dead||(f.dead=true,g.scene.remove(f.mesh));g.foes.length=0;st.rooms[st.sealed].active=false;st.rooms[st.sealed].cleared=true;st.sealed=null}g.paused=false;st.teleport(r);
 const max={c:0,t:0};const t0=performance.now();while(performance.now()-t0<2500){await new Promise(q=>requestAnimationFrame(q));max.c=Math.max(max.c,g.renderer.info.render.calls);max.t=Math.max(max.t,g.renderer.info.render.triangles)}
 return [r,max.c,max.t,g.foes.length]},r);out.push(x)}
const mem=await F.evaluate(()=>{const g=__G,seen=new Set();let px=0,l=[];g.scene.traverse(o=>{for(const m of [].concat(o.material??[])){for(const k in m){const t=m[k];if(t?.isTexture)seen.add(t)}for(const u of Object.values(m.uniforms??{}))if(u?.value?.isTexture)seen.add(u.value)}});for(const t of seen){const i=t.image;if(i?.width){px+=i.width*i.height;l.push(i.width+'x'+i.height)}}return {tex:g.renderer.info.memory,px:(px/1e6).toFixed(1)+'M',n:l.length,big:l.sort((a,b)=>b.split('x').reduce((x,y)=>x*y)-a.split('x').reduce((x,y)=>x*y)).slice(0,12)}});
console.log(stage,w+'x'+h);for(const o of out)console.log(' ',o.join(' '));console.log(' max',Math.max(...out.map(o=>o[1])),Math.max(...out.map(o=>o[2])),JSON.stringify(mem),p.er.join('|').slice(0,300));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)})
