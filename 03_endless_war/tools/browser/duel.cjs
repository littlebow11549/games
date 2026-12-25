// real duel via cityShowdown; mode menu|afk ; w h lang
const {L,open,enter,go}=require('./g.cjs');const [mode,w,h,lang]=process.argv.slice(2);
(async()=>{const b=await L.launch();const s=L.SAVE(1);const p=await open(b,{w:+w,h:+h,lang,save:s,q:{handheld:'1'}});const F=p.F;await enter(p,1,'1-2');await go(p);await p.waitForTimeout(800);
const tag=`${__dirname}/duel_${mode}_${w}_${lang}`;
await F.evaluate(()=>{const g=__G,s=g.stage;g.cityShowdown(s,()=>{s.done=true;g.save.markClear(s.id);g.result='win';g.hud.showEnd(true,s.endStats())})});
const st=()=>F.evaluate(()=>{const k=document.querySelector('#kj');return {kj:!!k,cls:k?.className,phase:__G.phase,menu:!document.querySelector('#menu').hidden,ov:document.querySelector('#overlay').hidden?null:document.querySelector('#overlay').innerText.slice(0,160),end:k?.querySelector('.end')?.innerText?.slice(0,200),txt:k?.innerText?.replace(/\s+/g,' ').slice(0,160),cleared:JSON.parse(localStorage['endless_war.save.v1']).cleared.join()}});
const t0=Date.now();let shot=0,last='';
for(let i=0;i<(mode==='menu'?45:85);i++){await p.waitForTimeout(1000);
 const sk=await F.evaluate(()=>{const k=document.querySelector('#story .st-skip');if(k){k.click();return 1}});const x=await st();const j=JSON.stringify([x.cls,x.end,x.txt?.slice(0,60)]);
 if(j!==last){last=j;console.log(((Date.now()-t0)/1000).toFixed(0),j)}
 if(mode==='menu'&&/round-opening|clashing/.test(x.cls||''))break;
 if(i%6===5&&shot<6)await p.screenshot({path:`${tag}_${shot++}.png`});
 if(x.end&&x.end.trim()){await p.waitForTimeout(800);await p.screenshot({path:tag+'_end.png'});console.log('END',JSON.stringify(await st()));break}}
if(mode==='menu'){const pb=await F.evaluate(()=>{const k=document.querySelector('#kj');const c=[...k.querySelectorAll('button')].map(b=>b.className+':'+(b.getAttribute('aria-label')||b.innerText));const pb=document.querySelector('.kj-pause-button,.kj-pause')||[...document.querySelectorAll('button')].find(b=>/kj.*pause|pause.*kj/.test(b.className));c.push('PB:'+pb?.className);pb?.click();return c});console.log(pb.join(' | '));await p.waitForTimeout(700);await p.screenshot({path:tag+'_pause.png'});
 await F.evaluate(()=>document.querySelector('.kj-return').click());await p.waitForTimeout(1200);console.log('after return',JSON.stringify(await st()));await p.screenshot({path:tag+'_after.png'});}
else{await F.evaluate(()=>{});const bs=await F.evaluate(()=>[...document.querySelectorAll('#kj .end button')].map(b=>b.innerText));console.log('btns',bs)}
console.log('err',p.er.join('|'));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)})
