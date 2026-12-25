const {L,open,enter,go}=require('./g.cjs');
(async()=>{const b=await L.launch();
// A: old save that already cleared 3-1/3-2 with the shard, reads fine and can enter the maze with stories on
const s=L.SAVE(4);s.shards=['shard05'];const p=await open(b,{w:390,h:844,save:s});const F=p.F;
await enter(p,3,'3-1');await p.waitForTimeout(500);await p.screenshot({path:__dirname+'/../shots/fl_menu.png'});await go(p,false);await p.waitForTimeout(400);await p.screenshot({path:__dirname+'/../shots/fl_brief.png'});
await F.evaluate(()=>document.querySelector('[data-brief-action=sortie]').click());await p.waitForTimeout(1200);
console.log('hud',await F.evaluate(()=>{const r=q=>{const e=document.querySelector(q);if(!e)return null;const b=e.getBoundingClientRect();return [b.left|0,b.top|0,b.right|0,b.bottom|0,getComputedStyle(e).pointerEvents]};return JSON.stringify({front:r('#storm-front'),room:r('#room-name'),obj:r('#objective'),map:r('.ew-minimap'),hitAtLeft:[[60,300],[60,500],[70,720],[150,600]].map(([x,y])=>document.elementFromPoint(x,y)?.id||document.elementFromPoint(x,y)?.className)})}));
// real touch drag moves the hero
const box=await (await p.$('#ew-h5')).boundingBox();const cdp=await p.context().newCDPSession(p);const at=()=>F.evaluate(()=>[__G.party.active.x,__G.party.active.z].map(v=>+v.toFixed(2)));const a=await at();
const T=(t,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x:box.x+x,y:box.y+y}]});await T('touchStart',70,724);await T('touchMove',110,700);await p.waitForTimeout(1500);const c=await at();await T('touchEnd');console.log('drag',a,c);
// story beats play for real
const skip=async()=>{for(let i=0;i<60;i++){const r=await F.evaluate(()=>{const k=[...document.querySelectorAll('.st-skip')].find(x=>x.offsetHeight);if(k)k.click();return __G.storyOn});if(!r)return i;await p.waitForTimeout(200)}return 'stuck'};
await F.evaluate(()=>{__G.dev.god=true;__G.stage.keys.add('switch');__G.stage.teleport('train')});await p.waitForTimeout(1500);await p.screenshot({path:__dirname+'/../shots/fl_story.png'});console.log('story',await F.evaluate(()=>__G.storyOn),'skip',await skip());await p.waitForTimeout(1000);console.log('ride',await F.evaluate(()=>__G.stage.tides.ride));
await F.evaluate(()=>{const s=__G.stage;s.tides.ride=0;s.teleport('platform');});await p.waitForTimeout(1500);
await F.evaluate(()=>{const g=__G,s=g.stage;s.tides.guard=.1;setInterval(()=>{if(!s.sealed)return;s.queues.platform=[];s.pending=[];s.rooms.platform.wave=2;for(const f of g.foes)f.dead||(f.dead=true,g.scene.remove(f.mesh))},100)});
let i=0;for(;i<60;i++){await p.waitForTimeout(400);await skip();if(await F.evaluate(()=>__G.result==='win'&&!document.querySelector('#overlay').hidden))break}await p.waitForTimeout(1200);await p.screenshot({path:__dirname+'/../shots/fl_win.png'});
console.log('win',i,await F.evaluate(()=>JSON.stringify({c:JSON.parse(localStorage['endless_war.save.v1']).cleared,s:JSON.parse(localStorage['endless_war.save.v1']).shards,b:[...document.querySelectorAll('#overlay .ov-actions button')].map(b=>b.textContent),bonds:JSON.parse(localStorage['endless_war.save.v1']).bonds.unlocked})));
await F.evaluate(()=>document.querySelector('#overlay .ov-actions button').click());await p.waitForTimeout(3500);await p.screenshot({path:__dirname+'/../shots/fl_next.png'});console.log('next',await F.evaluate(()=>JSON.stringify({phase:__G.phase,stage:__G.stage?.id,story:!!document.querySelector('#story .st-skip'),txt:document.querySelector('#story')?.textContent.slice(0,80)})));
console.log('err',p.er.join('|').slice(0,500));await b.close()})().catch(e=>{console.log('FAIL',e.stack.slice(0,700));process.exit(1)})
