// Plays the 5-2 kaiju duel from the saved checkpoint to its result with real inputs, then follows the exit back to the stage result.
// EW=http://host/03_endless_war/ node tools/browser/duel52.cjs [hit=.75] [block=.55] [lang=zh-Hant]
const {L,open,enter}=require('./g.cjs');const [hit='.75',block='.55',lang='zh-Hant']=process.argv.slice(2);const LIMIT=+process.env.LIMIT||420e3;
(async()=>{const b=await L.launch();try{const s=L.SAVE(9);s.settings.lang=lang;s.duels={'5-2':{ready:true,stats:{time:321,kills:44,shards:1,bless:3}}};
const p=await open(b,{w:844,h:390,lang,save:s}),F=p.F;
await F.evaluate(async()=>{const im=JSON.parse(document.querySelector('script[type=importmap]').textContent).imports;const base=document.baseURI.replace(/index\.html.*|\?.*/,'');const {KaijuBattle}=await import(im[base+'js/kaiju/stage.js']);const f=KaijuBattle.prototype.play;KaijuBattle.prototype.play=function(){window.__B=this;return f.call(this)}});
await enter(p,5,'5-2');await p.waitForTimeout(300);await F.evaluate(()=>document.querySelector('#menu-start').click());await p.waitForTimeout(600);await F.evaluate(()=>document.querySelector('#overlay .ov-actions button').click());
let ok=false;for(let i=0;i<80&&!ok;i++){await p.waitForTimeout(400);ok=await F.evaluate(()=>{const k=document.querySelector('.st-skip');if(k)k.click();return !!window.__B?.m})}
if(!ok)throw Error('duel never opened');
// A player of the given skill: decides once per orb, answers a guard cue after a human delay.
await F.evaluate(([hit,block])=>{const key=c=>{dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c,bubbles:true,cancelable:true}));dispatchEvent(new KeyboardEvent('keyup',{code:c,key:c,bubbles:true}))};
 const D={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD'},st=window.__S={hp:[],taps:0,moves:{},guards:0,blocked:0,minFps:999,frames:0};let guard=null,last='',acted=null;
 const W=()=>{const B=window.__B;if(!B?.alive){requestAnimationFrame(W);return}const m=B.m;st.frames++;
  if(m&&last!==B.ui){last=B.ui;st.ui=B.ui;const h=m.round+':'+m.p.hp+'/'+m.c.hp;if(st.hp[st.hp.length-1]!==h)st.hp.push(h);if(B.ui==='defend')guard=null;if(B.ui==='choose')acted=null}
  if(B.ui==='interlude'){const k=document.querySelector('#kj .st-skip,.st-skip');if(k&&st.frames%20===0)k.click()}
  if(B.ui==='move-film')key('Escape');if(B.dismissMove)key('Space');
  if(B.ui==='clash'&&B.cur){const e=B.clock-B.cur.start;for(const x of B.cur.ents){if(!x.shown||x.done||x.tg.fake)continue;if(x.plan===undefined)x.plan=Math.random()<hit?e+240+Math.random()*200:Infinity;if(e>=x.plan){const r=x.el.getBoundingClientRect();x.el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerType:'touch',pointerId:7,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));x.plan=Infinity;st.taps++}}}
  else if(B.ui==='choose'&&B.input?.pick&&!acted){acted=m.p.energy>=m.sh.big.cost?'Digit2':m.p.energy>=m.sh.small.cost?'Digit1':'Digit3';st.moves[acted]=(st.moves[acted]||0)+1;key(acted)}
  else if(B.ui==='defend'&&B.input?.dir){if(!guard){guard={at:B.clock+320+Math.random()*180,good:Math.random()<block};st.guards++}else if(!guard.done&&B.clock>=guard.at){guard.done=true;const said=B.v.tell.lastChild?.textContent||'';const T=window.__dir||{};const d=Object.keys(D).find(k=>T[k]&&said.includes(T[k]));if(guard.good&&d){st.blocked++;key(D[d])}}}
  if(m&&m.p.hp<=35&&!m.supportUsed&&B.ui==='ready'&&!B.v.sup.classList.contains('on'))key('Space');else if(B.ui==='ready'&&B.v.sup.classList.contains('on'))key('Digit1');
  requestAnimationFrame(W)};W()},[+hit,+block]);
await F.evaluate(async lang=>{const j=await(await fetch('i18n/'+lang+'.json')).json();window.__dir={};for(const d of ['up','down','left','right'])window.__dir[d]=j['duel.dir.'+d]},lang);
const t0=Date.now();let shot=0,r;while(Date.now()-t0<LIMIT){await p.waitForTimeout(700);r=await F.evaluate(()=>({ui:__B.ui,over:__B.m?.over,round:__B.m?.round}));if(process.env.OUT&&shot<3&&r.ui===['clash','defend','attack'][shot]){await p.screenshot({path:process.env.OUT+'/duel52-'+r.ui+'.png'});shot++}if(r.ui==='end')break}
const st=await F.evaluate(()=>({...__S,snap:__B.snapshot()}));console.log('duel',JSON.stringify({over:r.over,rounds:r.round,sec:Math.round((Date.now()-t0)/1e3),taps:st.taps,moves:st.moves,guards:st.guards,blocked:st.blocked,hp:st.hp.join(' '),snap:st.snap}));
if(process.env.OUT)await p.screenshot({path:process.env.OUT+'/duel52-end.png'});
if(r.over==='win'){await F.evaluate(()=>document.querySelector('#kj .end [data-a=exit]').click());let d=false;for(let i=0;i<140&&!d;i++){await p.waitForTimeout(500);d=await F.evaluate(()=>{const k=document.querySelector('.st-skip,.ew-film-skip');if(k)k.click();if(document.querySelector('.lantern-ending'))window.__film=1;return !document.querySelector('#kj')&&!document.querySelector('#overlay').hidden})}console.log('film',await F.evaluate(()=>!!window.__film),'result',d,await F.evaluate(()=>document.querySelector('#overlay').innerText.replace(/\s+/g,' ').slice(0,140)),'cleared',await F.evaluate(()=>JSON.parse(localStorage['endless_war.save.v1']).cleared.join()))}
else if(r.over==='lose'){await F.evaluate(()=>{__B0=__B;document.querySelector('#kj .end [data-a=retry]').click()});await p.waitForTimeout(5000);console.log('retry opened',await F.evaluate(()=>[__B!==__B0,__B.losses,__B.m?.ease]))}
console.log('errors',p.er.join('|')||'none');}finally{await b.close()}})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)});
