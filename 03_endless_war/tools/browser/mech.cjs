const {L,open,enter,go}=require('./g.cjs');
(async()=>{const b=await L.launch();
for(const [stage,team,n] of [['1-1','baizhi,shenting,hailan',7],['2-2','weiyan,shenting,baizhi',7]]){
const s=L.SAVE(n);s.team=team.split(',');const p=await open(b,{w:390,h:844,save:s});const F=p.F;await enter(p,+stage[0],stage);await go(p);await p.waitForTimeout(1500);
const r=await F.evaluate(async()=>{const g=__G,P=g.party,o={};const sl=ms=>new Promise(r=>setTimeout(r,ms));
 o.unlocked=JSON.parse(localStorage['endless_war.save.v1']).bonds;
 // bond pairs
 const ids=P.heroes.map(h=>h.id);o.pairs={};for(let a=0;a<3;a++)for(let c=0;c<3;c++)if(a!==c){P.lastSwitch={from:ids[a],at:g.time};const old=P.idx;P.idx=c;o.pairs[ids[a]+'>'+ids[c]]=P.bondFor()?.id??null;P.idx=old}
 const hi=ids.indexOf('hailan');if(hi>=0){P.idx=hi;const sp=g.projectiles.spawn.bind(g.projectiles);let c=[];g.projectiles.spawn=q=>{c.push([P.active.combo,q.dmg]);return sp(q)};for(let i=0;i<3;i++){P.active.combo=i;P.attack();}g.projectiles.spawn=sp;o.hailanShots=c}
 return o});
console.log(stage,team,JSON.stringify(r));
if(stage==='2-2'){const q=await F.evaluate(async()=>{const g=__G;const s=g.stage;s.teleport('rest');s.teleport('boss');await new Promise(r=>setTimeout(r,3500));const o={};o.story=g.storyOn;for(let i=0;i<30&&g.storyOn;i++){const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip,[class*=skip]')].find(x=>x.offsetHeight&&!x.closest('#cutin'));k?.click();await new Promise(r=>setTimeout(r,300))}
 const w=s.tides.data.water;const h=g.party.active;return {o,obj:s.tides.objective(),active:s.activeRoom?.id,water:w}});console.log(JSON.stringify(q));await p.waitForTimeout(800);await p.screenshot({path:__dirname+'/noyueli22.png'})}
await p.context().close()}
await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)})
