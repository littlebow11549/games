// OUT=dir [W=390 H=844] [LANG2=zh-Hant] [ONLY=regex] node shot51.cjs — stills of every 5-1 room by day and by night.
const fs=require('fs');const {L,open,enter,go}=require('./g.cjs');
const OUT=process.env.OUT||'.',W=+(process.env.W||390),H=+(process.env.H||844),tag=W===390?'':'-'+W+'x'+H,only=new RegExp(process.env.ONLY||'.');
(async()=>{const b=await L.launch();const p=await open(b,{w:W,h:H,save:L.SAVE(8),lang:process.env.LANG2||'zh-Hant'});const F=p.F;await enter(p,5,'5-1');await go(p);await p.waitForTimeout(900);
await F.evaluate(()=>{window.__R=__G.renderer.render.bind(__G.renderer)});
await F.evaluate(fs.readFileSync(__dirname+'/bot31.js','utf8'));
await F.evaluate(()=>{__bot.install();__bot.idle=true;__G.paused=false});
const skip=async()=>{for(let i=0;i<60;i++){const r=await F.evaluate(()=>{const g=__G;const bl=document.querySelector('#overlay[data-kind=bless]:not([hidden]) #ov-extra button');if(bl){(document.querySelector('[data-confirm=yes]')??bl).click();return 'x'}const k=[...document.querySelectorAll('.st-skip,.ew-film-skip,#hf-skip,[class*=skip]')].find(x=>x.offsetHeight&&!x.closest('#cutin'));if(k)k.click();return g.storyOn?'x':''});if(!r)return;await p.waitForTimeout(150)}};
const run=async sec=>{for(let left=sec;left>0;left-=.5){await skip();await F.evaluate(s=>{__G.party.iframe=99;__run(s)},Math.min(.5,left))}await skip()};
const at=(x,z)=>F.evaluate(([x,z])=>{const s=__G.stage;__G.party.place(x,z);__G.camRig.snap(x,z);s.current=null},[x,z]);
const sky=(day,left=20)=>F.evaluate(([day,left])=>{const T=__G.stage.tides;if(T.locked)T.locked=day?'day':'night';if(T.day!==day)T.turn();T.left=left;T.night=day?0:1},[day,left]);
const shot=async name=>{if(!only.test(name))return;await F.evaluate(()=>{__G.renderer.render=__R});await p.waitForTimeout(700);await p.screenshot({path:OUT+'/'+name+tag+'.png'});const i=await F.evaluate(()=>{const i=__G.renderer.info.render;__G.renderer.render=()=>{};return [i.calls,i.triangles]});console.log(name,i.join(' '))};
const clear=async()=>{for(let i=0;i<60&&await F.evaluate(()=>!!__G.stage.sealed);i++){await F.evaluate(()=>{const s=__G.stage,T=s.tides;if(s.sealed==='office')T.terminals.forEach(k=>k.read=true);for(const f of __G.foes)if(!f.dead){f.invuln=false;f.die()}});await run(1)}};
const park=()=>F.evaluate(()=>{for(const f of __G.foes){f.stun=0;f.gap=9}});
await at(60,165);await sky(true);await run(.6);await shot('01-start-day');await sky(true,4);await run(1);await shot('02-start-warning');await sky(false);await run(.8);await shot('03-start-night');
await sky(true);await at(59,148);await run(2.6);await shot('04-observatory-day');await park();await run(.6);await sky(false);await run(.6);await shot('05-observatory-night');await clear();
await sky(false);await at(73,140);await run(.2);await shot('06-bridge-gate-shut');
await sky(true);await at(84.5,112);await run(2.4);await shot('07-bridge-day');await sky(true,3);await run(.5);await shot('08-bridge-warning');await sky(false);await run(.8);await shot('09-bridge-night');await clear();
await sky(false);await at(31,111);await run(2.6);await shot('10-shadow-night');await sky(true);await run(1.2);await shot('11-shadow-day');await clear();
await sky(true);await at(10,142);await run(1.6);await shot('12-crystal-beams');await run(1.4);await shot('13-crystal-flash');await clear();
await at(61,91);await run(2.5);await shot('14-office');await at(54,83);await F.evaluate(()=>{__G.stage.current=null});await run(2.2);await shot('15-office-reading');await clear();
await at(61,70);await sky(true,7);await run(2.4);await shot('16-altar-day');await sky(false,7);await run(.9);await shot('17-altar-night');await clear();await at(61,62.6);await sky(true);await run(.5);await shot('18-altar-mirror');
await sky(false);await at(84,62);await run(1);await shot('19-reactor');
await sky(true);await at(31,67);await run(4);await shot('20-elite');await clear();
await at(30,36);await run(1);await shot('21-rest');
await at(28,20.8);await run(2.2);await sky(true,8);await run(.4);await shot('22-core-day');await sky(false,8);await run(.9);await shot('23-core-night');
await sky(true);await clear();await at(7,162);await run(.5);await shot('24-vault');
console.log('err',p.er.filter(e=>!/fullscreen\.js/.test(e)).join(' | ').slice(0,1500));await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,800));process.exit(1)})
