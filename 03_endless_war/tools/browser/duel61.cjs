// Plays every 6-1 mirror duel from the saved checkpoint with real inputs and follows the story to the true ending.
// EW=http://host/03_endless_war/ node tools/browser/duel61.cjs [hit=.75] [block=.55] [lang=zh-Hant]
const {L,open,enter}=require('./g.cjs');const [hit='.75',block='.55',lang='zh-Hant']=process.argv.slice(2);const LIMIT=+process.env.LIMIT||420e3;
(async()=>{const b=await L.launch();try{const s=L.SAVE(9);s.cleared=['1-1','1-2','2-1','2-2','3-1','3-2','4-1','4-2','5-1','5-2'];s.shards=Array.from({length:10},(_,i)=>'shard'+String(i+1).padStart(2,'0'));s.settings.lang=lang;s.duels={'6-1':{ready:true,stats:{time:321,kills:44,shards:1,bless:3}}};
const p=await open(b,{w:844,h:390,lang,save:s}),F=p.F;
await F.evaluate(async()=>{const im=JSON.parse(document.querySelector('script[type=importmap]').textContent).imports;const base=document.baseURI.replace(/index\.html.*|\?.*/,'');const {KaijuBattle}=await import(im[base+'js/kaiju/stage.js']);const f=KaijuBattle.prototype.play;KaijuBattle.prototype.play=function(){window.__B=this;return f.call(this)}});
await enter(p,6,'6-1').catch(()=>{});await p.waitForTimeout(300);await F.evaluate(()=>document.querySelector('#menu-start').click());await p.waitForTimeout(600);await F.evaluate(()=>document.querySelector('#overlay .ov-actions button').click());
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
const t0=Date.now(),log=[];let cur='',n=0,done=false;while(Date.now()-t0<LIMIT){await p.waitForTimeout(500);
 const r=await F.evaluate(()=>{const B=window.__B,kj=document.querySelector('#kj'),k=[...document.querySelectorAll('.st-skip,.ew-film-skip,[class*=film] button,[class*=skip]')].find(x=>x.offsetHeight&&x.className!=='kj-skip');const cleared=JSON.parse(localStorage['endless_war.save.v1']).cleared.includes('6-1');
  if(k)k.click();let end='';if(kj&&B?.ui==='end'&&B!==window.__E){const q=document.querySelector('#kj .end [data-a='+(B.m?.over==='lose'?'retry':'exit')+']');if(q&&q.offsetHeight){window.__E=B;end=B.m?.over+' r'+B.m?.round+' '+B.m?.p.hp+'/'+B.m?.c.hp;q.click()}}
  return {cleared,end,ui:kj?B?.ui+' '+B?.m?.round+' '+B?.m?.p.hp+'/'+B?.m?.c.hp:'',ov:document.querySelector('#overlay').hidden?'':document.querySelector('#overlay').innerText.replace(/\s+/g,' ').slice(0,80)}});
 if(r.end)log.push(Math.round((Date.now()-t0)/1e3)+'s '+r.end);cur=JSON.stringify(r);if(r.cleared&&!r.ui){done=true;break}}
console.log('duels',log.join(' | '),'cleared',done,'last',cur);if(process.env.OUT)await p.screenshot({path:process.env.OUT+'/duel61-end.png'});
console.log('errors',p.er.join('|')||'none');}finally{await b.close()}})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)});
