// OUT=dir [W=390 H=844] [LANG2=zh-Hant] node shot41.cjs — stills of every 4-1 room and set piece.
const fs=require('fs');const {L,open,enter,go}=require('./g.cjs');
const OUT=process.env.OUT||'.',W=+(process.env.W||390),H=+(process.env.H||844),tag=W===390?'':'-'+W+'x'+H;
(async()=>{const b=await L.launch();const p=await open(b,{w:W,h:H,save:L.SAVE(6),lang:process.env.LANG2||'zh-Hant'});const F=p.F;await enter(p,4,'4-1');await go(p);await p.waitForTimeout(900);
await F.evaluate(()=>{window.__R=__G.renderer.render.bind(__G.renderer)});
await F.evaluate(fs.readFileSync(__dirname+'/bot31.js','utf8'));
await F.evaluate(()=>{__bot.install();__bot.idle=true;__G.stage.tides.data.controls={};__G.paused=false});
const skip=async()=>{for(let i=0;i<60;i++){const r=await F.evaluate(()=>{const g=__G;const bl=document.querySelector('#overlay[data-kind=bless]:not([hidden]) #ov-extra button');if(bl){(document.querySelector('[data-confirm=yes]')??bl).click();return 'x'}const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip,[class*=skip]')].find(x=>x.offsetHeight&&!x.closest('#cutin'));if(k)k.click();return g.storyOn?'story':g.paused?'paused':'ok'});if(r==='ok')return;await p.waitForTimeout(250)}};
const run=async sec=>{for(let left=sec;left>0;left-=1){await skip();await F.evaluate(s=>{__G.party.iframe=99;__run(s)},Math.min(1,left))}await skip()};
const at=(x,z)=>F.evaluate(([x,z])=>{const s=__G.stage;__G.party.place(x,z);__G.camRig.snap(x,z);s.current=null},[x,z]);
const shot=async name=>{await F.evaluate(()=>{__G.renderer.render=__R});await p.waitForTimeout(700);await p.screenshot({path:OUT+'/'+name+tag+'.png'});const i=await F.evaluate(()=>{const i=__G.renderer.info.render;__G.renderer.render=()=>{};return [i.calls,i.triangles]});console.log(name,i.join(' '))};
const clear=async()=>{for(let i=0;i<40&&await F.evaluate(()=>!!__G.stage.sealed);i++){await F.evaluate(()=>{for(const f of __G.foes)if(!f.dead){f.invuln=false;f.die()}});await run(1)}};
const open_=id=>F.evaluate(id=>{const T=__G.stage.tides;T.breakWall(T.cracks.find(c=>c.id===id))},id);
const park=ids=>F.evaluate(()=>{for(const f of __G.foes){f.stun=99}});
await run(1);await at(54,94);await run(2.2);await shot('01-start-ripples');await run(3);await shot('02-start-sandstorm');
await at(56,73);await run(3);await shot('03-camp-fight');await clear();
await at(26,47);await run(2);await shot('04-pit-fight');await clear();await at(26,33);await run(1);await shot('05-pit-cracked-wall');
await at(54,20);await run(3);await shot('06-prison-restraints');await clear();await run(1);await shot('07-prison-shipo-quake');
await at(26,31);await run(1);await shot('08-pit-crack-prompt');await open_('shaft');await run(.45);await shot('09-shaft-breaking');await run(1.3);await shot('10-shaft-headlamps');
await at(24,16);await run(1);await clear();await run(.5);await F.evaluate(()=>{const s=__G.stage;s.tides.ambush='done'});
/* re-enter the shaft fight for the listening hunter */
await F.evaluate(()=>{const s=__G.stage;s.rooms.shaft.cleared=false;s.rooms.shaft.active=false;s.tides.following=false});await at(24,15);await run(8);await park();await shot('11-shaft-marked');await clear();
await at(24,14);await run(2.5);await shot('12-shaft-miners-follow');
await at(56,70);await run(2);await at(56,66);await run(1.2);await shot('13-camp-escort');await F.evaluate(()=>{const T=__G.stage.tides;T.miners[0].hurt(999);T.miners[1].hurt(999)});await run(.3);await shot('14-camp-miner-down');await clear();
await at(14,39);await open_('secret');await run(3);await at(5,39.5);await run(4);await shot('15-secret');
await at(90,45);await run(2);await shot('16-conveyor-belt');await clear();await at(95,40);await run(.5);await shot('17-conveyor-crack');await open_('vault');await run(3);await at(108,42);await run(.5);await shot('18-vault');
await at(91,74);await run(3);await at(91,72);await run(1);await shot('19-plant');await clear();
await at(32,71);await run(1);await shot('20-rest');
await at(19,69);await run(4);await at(12,69);await run(1);await park();await shot('21-lift-defence');
await run(19);await at(12,69);await run(1);await shot('22-lift-sandstorm');
await run(40);await at(9,70);await run(.5);await shot('23-lift-arrived');
for(let i=0;i<60&&!await F.evaluate(()=>{const T=__G.stage.tides;return T.storm.blow>.95&&__G.foes.some(f=>!f.dead&&f.state==='windup'&&f.t>.35&&Math.hypot(f.x-__G.party.active.x,f.z-__G.party.active.z)<9)});i++)await F.evaluate(()=>{__G.party.iframe=99;__run(.25)});
await shot('24-lift-storm-warning');
console.log('err',p.er.filter(e=>!/fullscreen\.js/.test(e)).join(' | ').slice(0,800));await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,800));process.exit(1)})
