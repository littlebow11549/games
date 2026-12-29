// Scene check (?dev=all&check=1, or check.html): walk every stage in peace and tell exactly where you are.
// Loaded only on request; nothing here runs in the game itself.
const D=window.__dev,G=window.__game,DIRS=[['北',Math.PI],['東',Math.PI/2],['南',0],['西',-Math.PI/2]];
const q=new URLSearchParams(location.search),stages=G.STAGES.map(s=>[s.id,s.name]);
let id=null,peace=true,ready=false,busy=false,home=null,bare=true,turn=0;

const css=document.createElement('style');css.textContent=`
#sc{position:fixed;z-index:10000;left:0;right:0;top:0;padding:calc(6px + env(safe-area-inset-top)) 8px 6px;font:700 15px/1.2 system-ui,"PingFang TC","Noto Sans TC",sans-serif;color:#fff;background:rgba(18,12,34,.80);display:grid;gap:6px;touch-action:manipulation}
#sc div{display:flex;gap:6px;align-items:center}
#sc button,#sc select{min-height:40px;border:1px solid #ffffff44;border-radius:8px;background:#3b2c66;color:#fff;font:inherit;padding:0 10px}
#sc select{flex:1;min-width:0}#sc .f button{flex:1;padding:0 2px}#sc button.on{background:#ffd34d;color:#231500}
#sc[data-fold="1"] .f{display:none}
#sc-at{position:fixed;z-index:10000;left:50%;bottom:calc(8px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:6px 12px;border-radius:8px;background:rgba(18,12,34,.82);color:#ffe9a8;font:700 14px/1.3 system-ui,"PingFang TC","Noto Sans TC",sans-serif;white-space:nowrap;pointer-events:none}
body.sc-bare #hud>*:not(#stick-zone),body.sc-bare #combo,body.sc-bare #dev-badge{display:none!important}
body.sc-peace #dialog{display:none!important}`;document.head.append(css);

const bar=document.createElement('section');bar.id='sc';bar.dataset.fold='1';bar.setAttribute('aria-label','場景檢查');
bar.innerHTML=`<div><button data-go="-1" aria-label="上一關">◀</button><select aria-label="選關卡">${stages.map(([i,n])=>`<option value="${i}">${i}　${n}</option>`).join('')}</select><button data-go="1" aria-label="下一關">▶</button><button data-fold>更多</button></div>
<div class="f" data-spots></div>
<div class="f">${DIRS.map(([n],i)=>`<button data-face="${i}">看${n}</button>`).join('')}</div>
<div class="f"><button data-foes>開啟敵人</button><button data-hud>顯示介面</button><button data-counter hidden></button></div>`;
const label=document.createElement('p');label.id='sc-at';label.style.margin=0;
document.body.append(bar,label);document.body.classList.add('sc-bare','sc-peace');
const $=s=>bar.querySelector(s),pick=$('select');
// The bar must not steer the hero or the camera.
for(const e of['pointerdown','pointerup','touchstart','keydown'])bar.addEventListener(e,ev=>ev.stopPropagation());

const place=(x,z,yaw)=>{if(x!=null)D.warp(x,z);G.hero.yaw=yaw;if('facing' in G.hero)G.hero.facing=yaw;G.follow?.reset(G.hero.pos,yaw);};
const spots=()=>[['入口',home],...D.spots().map((p,i)=>[i===2?'魔王':'第 '+(i+1)+' 波',p])].filter(s=>s[1]);
function buttons(){$('[data-spots]').innerHTML=spots().map(([n],i)=>`<button data-spot="${i}">${n}</button>`).join('');}
async function open(next){
  if(busy)return;busy=true;ready=false;id=next;pick.value=id;location.replace('#'+id);label.textContent='載入 '+id+' …';
  const c=$('[data-counter]');c.hidden=id!=='3-1';c.textContent=q.get('counter')==='lift'?'換回金色櫃台':'看舊電梯';
  try{await D.start(id);}catch(e){label.textContent=id+' 載入失敗：'+e.message;}
  busy=false;
}
setInterval(()=>{
  if(!id||busy)return;const s=D.state();if(s.stage!==id)return;
  if(s.dialog&&(peace||!ready)){D.skipDialog();return;}
  if(!ready&&s.phase==='playing'){ready=true;if(peace)D.walkTest();home={x:G.hero.pos.x,z:G.hero.pos.z};buttons();}
  if(!ready)return;
  const a=G.follow?.heading??Math.PI;turn=a;
  const name=DIRS.map(([n,y])=>[n,Math.abs(Math.atan2(Math.sin(a-y),Math.cos(a-y)))]).sort((x,y)=>x[1]-y[1])[0][0];
  label.textContent=`${id} ${stages.find(t=>t[0]===id)[1]}｜位置 ${G.hero.pos.x.toFixed(1)}, ${G.hero.pos.z.toFixed(1)}｜面向${name}`;
},200);
pick.onchange=()=>open(pick.value);
bar.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;b.blur();
  if(d.go){const i=stages.findIndex(s=>s[0]===id);open(stages[(i+ +d.go+stages.length)%stages.length][0]);}
  else if('fold' in d){const f=bar.dataset.fold==='1';bar.dataset.fold=f?'':'1';b.textContent=f?'收起':'更多';}
  else if('hud' in d){bare=!bare;document.body.classList.toggle('sc-bare',bare);b.textContent=bare?'顯示介面':'隱藏介面';}
  else if('foes' in d){peace=!peace;bare=peace;document.body.classList.toggle('sc-peace',peace);document.body.classList.toggle('sc-bare',bare);b.textContent=peace?'開啟敵人':'關閉敵人';b.classList.toggle('on',!peace);$('[data-hud]').textContent=bare?'顯示介面':'隱藏介面';open(id);}
  else if('counter' in d){q.get('counter')==='lift'?q.delete('counter'):q.set('counter','lift');location.href=location.pathname+'?'+q+'#3-1';}
  else if(!ready)return;
  else if(d.face)place(null,null,DIRS[d.face][1]);
  else if(d.spot){const p=spots()[d.spot]?.[1];if(p)place(p.x,p.z,turn);}
};
const first=location.hash.slice(1);
const wait=setInterval(()=>{if(!window.__booted)return;clearInterval(wait);open(stages.some(s=>s[0]===first)?first:stages[0][0]);},150);
