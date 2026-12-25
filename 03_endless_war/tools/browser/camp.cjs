// node camp.cjs stage team avoid seed difficulty
const fs=require('fs');const {L,open,enter,go}=require('./g.cjs');const [stage,team,avoid='0.6',seed='7',diff='normal']=process.argv.slice(2);
const ORDER={'1-1':['plaza','shop','underpass','canal','tower','nest'],'1-2':['street','market','westplant','pipes','valve2','cooling','rest','boss'],'2-1':['harbor','canal','sluice','market','boathouse','lighthouse'],'2-2':['atrium','tidehall','village','drain','rest','boss']}[stage];
(async()=>{const b=await L.launch();const s=L.SAVE(4);if(team!=='-')s.team=team.split(',');s.settings.difficulty=diff;
const p=await open(b,{w:300,h:540,save:s});const F=p.F;await enter(p,+stage[0],stage);await go(p);await p.waitForTimeout(300);
await F.evaluate(fs.readFileSync(__dirname+'/bot.js','utf8'));await F.evaluate(([a,s,sc])=>{__bot.avoid=+a;__bot.seed(+s);if(sc)__G.data.encounters.roomScale={[__G.stage.id]:{hp:sc[0],dmg:sc[1]}};__G.paused=false},[avoid,seed,process.env.SCALE?process.env.SCALE.split(',').map(Number):null]);
const skip=async()=>{for(let i=0;i<40;i++){const r=await F.evaluate(()=>{const g=__G;if(document.querySelector('#kj'))return 'duel';const bl=document.querySelector('#overlay[data-kind=bless]:not([hidden]) #ov-extra button');if(bl){(document.querySelector('[data-confirm=yes]')??bl).click();return 'x'}const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip,[class*=skip]')].find(x=>x.offsetHeight&&x.className!=='kj-skip'&&!x.closest('#cutin'));if(k)k.click();return g.storyOn?'story':g.paused?'paused':'ok'});if(r==='ok'||r==='duel')return r;await p.waitForTimeout(250)}return 'stuck'};
let out=[],wipes=0,walk=0,prev=null;
for(let k=0;k<ORDER.length;k++){const room=ORDER[k];
 const t=await F.evaluate(([r,pr])=>{const m=__G.stage.map;const d=Math.hypot(m.byId[r].cx-(m.byId[pr]?.cx??__G.stage.startPos.x),m.byId[r].cz-(m.byId[pr]?.cz??__G.stage.startPos.z));return [__G.stage.teleport(r),d*1.3/6.2,__bot.vt()]},[room,prev]);prev=room;walk+=t[1];
 const d0=await F.evaluate(()=>__bot.dmgTaken);let end='';
 for(let i=0;i<60;i++){const r=await F.evaluate(room=>{__run(25,g=>g.stage.done||(!g.stage.sealed&&g.stage.rooms[room].cleared));const s=__G.stage;return {done:s?.done,res:__G.result,cl:s?.rooms[room]?.cleared||s?.map.byId[room].type==='rest',story:__G.storyOn,paused:__G.paused,phase:__G.phase,aw:!!s?.awakenFoe,wait:s?.map.byId[room].fight==null}},room);
  const sk=await skip();if(sk==='duel'){end='DUEL';break}if(r.done&&r.res==='lose'){end='LOSE';break}if(r.done&&r.res==='win'){end='WIN';break}if(r.cl&&!r.story)break;}
 const x=await F.evaluate(()=>[+__bot.vt().toFixed(0),Math.round(__bot.dmgTaken),__G.party.heroes.map(h=>Math.round(h.hp)).join('/'),Math.round(__G.meter),__G.party.active.id,__G.stage?.kills]);
 out.push(`${room}:${(x[0]-t[2]).toFixed(0)}s dmg${Math.round(x[1]-d0)} hp${x[2]} m${x[3]} k${x[5]} ${end}`);
 if(end==='LOSE'){wipes++;if(wipes>2)break;const at=await F.evaluate(()=>{const c=document.querySelector('#ov-body').textContent;[...document.querySelectorAll('#overlay .ov-actions button')][0].click();return c+' -> '+__G.stage.checkpoint+' '+__G.phase});out.push('  WIPE '+at);k=ORDER.indexOf(room)-1}
 if(end==='DUEL'||end==='WIN')break}
console.log(`== ${stage} team=${team} avoid=${avoid} seed=${seed} ${diff} walk~${walk.toFixed(0)}s wipes=${wipes}\n  `+out.join('\n  '));
console.log('  used',JSON.stringify(await F.evaluate(()=>__bot.used)),'od',await F.evaluate(()=>JSON.stringify(__G.overdrive.v)),'cleared',await F.evaluate(()=>JSON.parse(localStorage['endless_war.save.v1']).cleared.join()),'err',p.er.join(' | ').slice(0,300));
if(process.env.SHOT)await p.screenshot({path:`${__dirname}/camp_${stage}.png`});
await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)})
