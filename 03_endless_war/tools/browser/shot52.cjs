// OUT=dir [W=390 H=844] [LANG2=zh-Hant] [ONLY=regex] node shot52.cjs — stills of every 5-2 room by day and by night.
const fs=require('fs');const {L,open,enter,go}=require('./g.cjs');
const OUT=process.env.OUT||'.',W=+(process.env.W||390),H=+(process.env.H||844),tag=W===390?'':'-'+W+'x'+H,only=new RegExp(process.env.ONLY||'.');
(async()=>{const b=await L.launch();const p=await open(b,{w:W,h:H,save:L.SAVE(9),lang:process.env.LANG2||'zh-Hant'});const F=p.F;await enter(p,5,'5-2');await go(p);await p.waitForTimeout(900);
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
await sky(true);
await at(104,156);await run(.8);await shot('01-start');await at(105.8,147);await run(.4);await F.evaluate(()=>{__G.stage.tides.clock=7.2});await run(.2);await shot('02-swing-bridge');
await at(24,85);await run(2.6);await shot('03-outerW');await clear();
await at(186,79);await run(2.4);await shot('04-outerE');await F.evaluate(()=>{const c=__G.stage.tides.car;c.state='warn';c.t=.05});await run(.45);await shot('05-carriage');await clear();
await at(104,14);await run(2.6);await shot('06-winch');await F.evaluate(()=>{__G.stage.tides.winch=20});await clear();
await at(46,80);await run(.4);await shot('07-bridge-lamps');
await at(56,88);await run(2.5);await shot('08-gaze-warn');await run(3.4);await shot('09-gaze-sweep');await clear();
await at(154,82);await run(3);await shot('10-resonator');await F.evaluate(()=>{const T=__G.stage.tides;T.headT=.01;T.singers[1].hp=0});await run(1.3);await shot('11-shade');await F.evaluate(()=>{__G.stage.tides.heart=89.9});await clear();await run(1);await shot('12-shenting-back');
await at(104,130);await run(2.4);await shot('13-steles');await clear();await at(100,121.4);await run(.6);await shot('14-lightning-bridge');
await at(5,55);await run(3.1);await shot('15-gravity');await at(205,55);await run(.8);await shot('16-vault');
await at(104,108);await run(.8);await shot('17-rest');
await at(104,91);await run(2.6);await shot('18-boss-day');await F.evaluate(()=>{const b=__G.stage.boss;b.hp=b.maxHp*.6});await run(3.6);await shot('19-boss-night');
await F.evaluate(()=>{const b=__G.stage.boss;b.hp=b.maxHp*.3});await run(1.2);await shot('20-boss-fall');await at(104,91);await F.evaluate(()=>{__G.stage.current=__G.stage.map.byId.boss});await run(4);await shot('21-boss-cycle');
await F.evaluate(()=>{const b=__G.stage.boss;b.hurt(1e6,{ult:true})});await run(1);await shot('22-boss-down');
console.log('err',p.er.filter(e=>!/fullscreen\.js/.test(e)).join(' | ').slice(0,1500));await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,800));process.exit(1)})
