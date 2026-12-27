// OUT=dir [OFF=1] [W=390 H=844] node shipo.cjs — Shi Po joins in the 4-1 holding cell, then every move once.
// OFF=1 checks the legacy route. The release test uses the normal URL.
const fs=require('fs');const {L,open,enter,go}=require('./g.cjs');
const OUT=process.env.OUT||'.',W=+(process.env.W||390),H=+(process.env.H||844),OFF=!!process.env.OFF,tag=(OFF?'-off':'')+(W===390?'':'-'+W);
(async()=>{const b=await L.launch();const p=await open(b,{w:W,h:H,save:L.SAVE(6),q:OFF?{shipo:'old'}:{}});const F=p.F;const got=[];p.on('request',r=>/model06/.test(r.url())&&got.push(r.url().split('/').pop()));
await enter(p,4,'4-1');await go(p);await p.waitForTimeout(700);
await F.evaluate(()=>{window.__R=__G.renderer.render.bind(__G.renderer)});
await F.evaluate(fs.readFileSync(__dirname+'/bot31.js','utf8'));
await F.evaluate(()=>{__bot.install();__bot.idle=true;__G.stage.tides.data.controls={};__G.paused=false});
const skip=async()=>{for(let i=0;i<50;i++){const r=await F.evaluate(()=>{const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip')].find(x=>x.offsetHeight&&!x.closest('#cutin'));if(k){k.click();return 1}return __G.storyOn||__G.paused?1:0});if(!r)return;await p.waitForTimeout(250)}};
const run=async sec=>{for(let left=sec;left>0;left-=1){if(!await F.evaluate(()=>window.__hold))await skip();await F.evaluate(s=>{__G.paused=false;__run(s); if(window.__hold)__G.paused=true},Math.min(1,left))}if(!await F.evaluate(()=>window.__hold))await skip()};
const shot=async name=>{await F.evaluate(()=>{__G.paused=true;__G.renderer.render=__R});await p.waitForTimeout(500);await p.screenshot({path:OUT+'/'+name+tag+'.png'});await F.evaluate(()=>{__G.paused=!!window.__hold;__G.renderer.render=()=>{}})};
const team=()=>F.evaluate(()=>[__G.party.heroes.map(h=>h.id+':'+Math.round(h.hp)).join(' '),'active '+__G.party.active.id,__G.party.active.mesh.userData.artMotion,!!__G.party.active.mesh.userData.artHero?.shell].join(' | '));
console.log('start',await team());
await F.evaluate(()=>{const g=__G;g.party.place(54,20);g.camRig.snap(54,20);g.stage.current=null;g.party.iframe=99});await run(2);
for(let i=0;i<40&&await F.evaluate(()=>!!__G.stage.sealed);i++){await F.evaluate(()=>{__G.party.iframe=99;for(const f of __G.foes)if(!f.dead){f.invuln=false;f.die()}});await run(.5)}
console.log('joined',await team());
await F.evaluate(off=>{
  const h=__G.party.active, m=h.mesh;
  if(off ? h.id==='shipo' : h.id!=='shipo'||!m.visible||!m.userData.artHero?.shell||
    Math.hypot(m.position.x-h.x,m.position.z-h.z)>.01) throw Error('Unexpected rescue state');
}, OFF);
await shot('01-join');
if(!OFF){await F.evaluate(()=>{const g=__G;window.__hold=true;const up=g.party.update.bind(g.party);g.party.update=(dt,i)=>up(dt,window.__mv?Object.create(i,{move:{get:()=>window.__mv},pressed:{value:()=>false},held:{value:()=>false}}):i);g.party.iframe=0;g.party.place(54,19);g.camRig.snap(54,19);window.__foe=(id,x,z)=>{const f=g.stage.spawnNow(id,x,z);f.room='prison';f.stun=99;return f}});
 const act=async(name,fn,sec)=>{await F.evaluate(()=>{const g=__G,P=g.party;for(const f of g.foes)if(!f.dead)f.die();P.active.cds={};P.dodgeWin=0;P.dodge=null;P.atkLock=0;P.active.combo=0;P.castLock=0;P.place(54,19);P.active.face={x:.7,z:.7};__foe('enemy07',55.4,20.6);__foe('enemy07',56.8,21.8)});await run(.05);await F.evaluate(fn);await run(sec);
  const r=await F.evaluate(()=>{const a=__G.party.active.mesh.userData.artHero;return [a?.current?.getClip().name,a?.current?.time.toFixed(2),a?.shell?.blend,JSON.stringify(__G.party.barrier),__G.foes.filter(f=>!f.dead).map(f=>Math.round(f.hp)+'/'+Math.round(f.maxHp)+' st'+(f.stun>0?1:0)+' ta'+(f.taunted??0).toFixed(1)).join(' ')].join(' | ')});console.log(name,r);await shot(name)};
 await run(1);await shot('02-idle');
 await act('03-punch',()=>__G.party.attack(),.09);
 await act('04-heavy',()=>{__G.party.active.combo=2;__G.party.active.comboT=9;__G.party.attack()},.13);
 await act('05-guard',()=>__G.party.trySkill(),.8);
 await act('06-guard-run',()=>{__G.party.trySkill();window.__mv={x:.7,y:-.7}},.7);
 await run(3);await F.evaluate(()=>{window.__mv=null;__G.party.rock.stop()});
 await act('07-guard-slam',()=>{__G.party.trySkill();__G.party.rock.on.t=.02},.16);
 await act('08-quake',()=>{__G.party.dodgeWin=.2;__G.party.trySkill()},.2);
 await act('09-landing',()=>{const P=__G.party;P.barrier=null;P.runSkill(P.skillOf('tagIn'),P.active,{tagIn:true})},.18);
 await act('10-roll',()=>__G.party.tryDodge({x:1,z:0},1),.12);
 const hit=await F.evaluate(()=>{const P=__G.party,h=P.active,out={};const go=(n,o)=>{P.iframe=P.tagT=0;P.barrier=null;h.hp=170;P.hurt(20,o);out[n]=+(170-h.hp).toFixed(1)};h.cds={};P.dodgeWin=0;P.dodge=null;h.face={x:0,z:1};const f={x:h.x,z:h.z+2,name:'x'},k={x:h.x,z:h.z-2,name:'x'};go('open',{from:f});P.rock.on=null;for(const e of __G.foes)if(!e.dead)e.die();P.trySkill();h.face={x:0,z:1};go('front',{from:f});go('back',{from:k});go('shotFront',{shot:true,dir:{x:0,z:-1},from:f});go('shotBack',{shot:true,dir:{x:0,z:1},from:k});P.rock.stop();h.hp=170;return out});console.log('damage from 20',JSON.stringify(hit));
 await act('11-ult',()=>{const P=__G.party;P.barrier=null;P.iframe=0;__G.meter=100;P.tryUlt()},.72);
 for(let i=0;i<14&&await F.evaluate(()=>!!__G.party.cast);i++)await run(.1);console.log('ult done',await F.evaluate(()=>JSON.stringify([__G.party.barrier,__G.party.form?.on,__G.meter,__G.foes.filter(f=>!f.dead).map(f=>[Math.round(f.hp),f.taunted])])));await shot('12-ult-release');
 await F.evaluate(()=>__G.party.form?.stop());await run(1);
 await F.evaluate(()=>{const P=__G.party;P.switchCd=0;P.switchTo(0)});await run(1);console.log('switched',await team());
 await F.evaluate(()=>{const P=__G.party;P.switchCd=0;P.switchTo(P.heroes.findIndex(h=>h.id==='shipo'))});await run(1);console.log('back',await team());
 await F.evaluate(()=>{__G.startStage('4-1',{briefing:false})});await p.waitForTimeout(300);console.log('restart',await team());}
console.log('model06 requests',[...new Set(got)].join(' ')||'none');
console.log('err',p.er.filter(e=>!/fullscreen\.js/.test(e)).join(' | ').slice(0,800)||'none');await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,800));process.exit(1)})
