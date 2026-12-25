const fs=require('fs');const {L,open,enter,go}=require('./g.cjs');const O=__dirname+'/../shots/';const [lang='zh-Hant',w='390',h='844']=process.argv.slice(2);
(async()=>{const b=await L.launch();const s=L.SAVE(4);s.team=['hailan','baizhi','shenting'];const p=await open(b,{lang,save:s,w:+w,h:+h});const F=p.F;await enter(p,2,'2-2');await go(p);await p.waitForTimeout(500);
await F.evaluate(()=>{__G.paused=true});
console.log(await F.evaluate(()=>{const g=__G,P=g.party,out=[];const sp=g.projectiles.spawn.bind(g.projectiles);g.projectiles.spawn=o=>{if(o.team==='hero')out.push(g.time.toFixed(2)+'@'+Math.round(Math.atan2(o.dir.x,o.dir.z)*180/Math.PI));return sp(o)};
 for(let i=0;i<6;i++){P.attack(P.active);g.step(1/60)}g.projectiles.spawn=sp;return out.join(' ')}));
// 鍵說明 / 碎片橫幅 / 淨化
console.log('purify by baizhi',await F.evaluate(()=>{const g=__G,st=g.stage,T=st.tides;const log=[];const o=T.purify.bind(T);T.purify=(c,r)=>{log.push([Math.round(r),T.purified]);const x=o(c,r);log.push(T.purified);return x};st.teleport('boss');for(let i=0;i<120;i++)g.step(1/60);
 const boss=g.foes.find(f=>f.def.isBoss);const P=g.party;P.switchTo?.(1);for(let i=0;i<60;i++)g.step(1/60);P.active.x=boss.x+2;P.active.z=boss.z+2;const sk=P.active.def.skills.find(s=>s.kind==='heal_zone');P.runSkill(sk,P.active,{});return [P.active.id,JSON.stringify(log),T.purified,T.objective?T.objective('boss'):document.querySelector('#objective,.objective')?.textContent]}));
await F.evaluate(()=>{const st=__G.stage;__G.paused=false;});await F.evaluate(()=>{const g=__G;const st=g.stage;const k=[...st.pickups].find(x=>x.kind==='shard');st.collect(k)});await p.waitForTimeout(500);await p.screenshot({path:O+`sh_${lang}_banner.png`});
console.log('banner',await F.evaluate(()=>document.querySelector('#banner')?.innerText??''));
console.log('err',p.er.join('|'));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)})
