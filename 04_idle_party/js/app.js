import {openSession} from './session.js';
import {ROSTER, DRAW_RATES} from './model.js';
import {createScene} from './scene.js';

const el = id => document.getElementById(id);
const money = n => Math.floor(n).toLocaleString('zh-TW');
const art = id => 'assets/runtime/pic/' + id + '.webp';
const search = new URLSearchParams(location.search);
const dev = search.get('dev') === 'all';
const labels = {march:'自動行軍',battle:'遭遇戰',defeat:'敗退整備'};
let session, scene, playing = false, started = false, result = null, dialogMode = '', slot = 0;
const hintKey = dev ? 'idle_party.hint.dev.v1' : 'idle_party.hint.v1';
let eliteTipSeen = false;
try { eliteTipSeen = localStorage.getItem(hintKey) === 'yes'; } catch {}
let noticeTimer, lastFrame = 0, lastHud = 0, prevOffline = null, dialogSignature = '';

function notice(text) {
  clearTimeout(noticeTimer);
  el('toast').textContent = text;
  noticeTimer = setTimeout(() => { el('toast').textContent = ''; }, 2500);
}

function squadHtml(index) {
  return '<article class="unit"><img class="face" alt=""><div><small class="position"></small><h3></h3><progress aria-label="生命"></progress><small class="vital"></small></div><div class="actions"><button class="hold" data-action="hold" data-slot="'+index+'"></button><button class="skill" data-action="cast" data-slot="'+index+'"></button></div></article>';
}

function setCover(title, text, action, paused) {
  el('cover').hidden = false;
  el('cover').classList.toggle('paused', paused);
  el('cover-title').textContent = title;
  el('cover-text').textContent = text;
  el('start').textContent = action;
}

function paint(view) {
  el('coins').textContent = money(view.coins);
  el('tickets').textContent = view.tickets;
  el('phase').textContent = view.readOnly ? '另一分頁行軍中' : playing ? labels[view.phase] : started ? '已暫停' : '驛站整備';
  if (!eliteTipSeen && playing && view.enemy?.elite && view.enemy.windup > 0) {
    const tip = '精英抬臂了。點放預留的「撐住」，可保護兩名前排。';
    el('party-hint').textContent = tip;
    eliteTipSeen = true;
    try { localStorage.setItem(hintKey, 'yes'); } catch {}
  } else if (!view.enemy?.elite) {
    const hint = view.stage === 2 && !eliteTipSeen
      ? '下一座精英路碑前，先將陶阿圓切到「留招」。'
      : '切到「留招」可保留技能，遇敵時點招式施放。';
    if (el('party-hint').textContent !== hint) el('party-hint').textContent = hint;
  }
  el('range').textContent = '第 ' + view.stage + ' 路段';
  el('distance').textContent = money(view.distance);
  el('next').textContent = money(view.nextMilestone) + ' m';
  el('path-progress').value = Math.max(0, Math.min(100, 100 + view.distance - view.nextMilestone));
  el('enemy').hidden = !view.enemy || !started;
  if (view.enemy) {
    el('enemy-name').textContent = view.enemy.name;
    el('enemy-tell').textContent = view.enemy.windup > 0 ? '重擊蓄力 ' + view.enemy.windup.toFixed(1) + ' 秒' : view.enemy.elite ? '精英' : '巡獸';
    el('enemy-hp').max = view.enemy.maxHp;
    el('enemy-hp').value = view.enemy.hp;
  }
  view.party.forEach((h,i) => {
    const row = el('squad').children[i];
    if (row.dataset.hero !== h.id) {
      row.dataset.hero = h.id;
      row.querySelector('img').src = art(h.id);
      row.querySelector('h3').textContent = h.name;
    }
    row.querySelector('.position').textContent = (i<2 ? '前排' : '後排') + ' · ' + h.rarity + ' · Lv.' + h.level;
    const hp = row.querySelector('progress'); hp.max=h.maxHp; hp.value=h.hp;
    row.querySelector('.vital').textContent = Math.ceil(h.hp) + ' / ' + h.maxHp + ' HP';
    const hold = row.querySelector('.hold'), skill = row.querySelector('.skill');
    hold.textContent = h.hold ? '已留招' : '自動';
    hold.setAttribute('aria-pressed',String(h.hold));
    hold.setAttribute('aria-label',h.name + (h.hold ? '，恢復自動' : '，切換留招'));
    hold.disabled = view.readOnly;
    skill.textContent = h.cd > 0 ? h.skill + ' ' + Math.ceil(h.cd) + 's' : h.skill;
    skill.disabled = view.readOnly || !playing || view.phase!=='battle' || h.hp<=0 || h.cd>0;
  });
  el('dispatch').textContent = view.lastEvent?.text || '驛站整備中。';
  el('pause').disabled = !started || !playing || view.readOnly || view.phase==='defeat';
  el('pause').setAttribute('aria-pressed',String(started&&!playing));
  if (view.phase==='defeat') setCover('小隊退回路碑','已通過 '+money(view.bestDistance)+' m。可以調整編隊，再挑戰這段山路。','重整出發　→',true);
  else if (started&&!playing) setCover('遠征暫停','小隊在目前位置待命。','繼續行軍　→',true);
  else if (started) el('cover').hidden = true;
  el('start').disabled = view.readOnly;
  if (dialogMode && el('panel').open) {
    const signature=[dialogMode,slot,view.party.map(h=>h.id),view.owned,view.phase,view.tickets,view.pity,view.readOnly,view.rates.xpPerHour,view.offline?.seconds,result?.message].join('|');
    if(signature!==dialogSignature){dialogSignature=signature;drawDialog(view);}
  }
}

const help = '<div class="copy"><p>按「開始遠征」後，小隊會自動走向路碑並與巡獸交戰。首次清除每 100 m 路段，可得 1 張里程券。</p><p>點隊員的「自動」切換為留招。技能亮起時，點招式名立即施放。銅角遺衛蓄力時，試著點陶阿圓的「撐住」。</p><p>行軍中或敗退時可換入同排隊員。擊敗敵人自動升級，離開後的收益依最後通過的路段計算。</p></div>';
function drawDialog(v) {
  const b = el('panel-body');
  if(dialogMode==='help'){b.innerHTML=help;return;}
  if(dialogMode==='camp'){
    const o=v.offline;
    b.innerHTML='<div class="copy"><p>已通過 <strong>'+money(v.bestDistance)+' m</strong>。每小時每人累積 <strong>'+v.rates.xpPerHour+' 經驗</strong>，隊伍累積 <strong>'+v.rates.coinsPerHour+' 金幣</strong>。最多存滿 12 小時。</p>'+
    (o?'<p>本次離線 '+Math.floor(o.seconds/60)+' 分鐘。每人 +'+o.xpPerHero+' 經驗，全隊 +'+o.coins+' 金幣，已入帳。</p>'+o.heroes.map(h=>'<p>'+h.name+'　Lv.'+h.from+' → '+h.to+'　經驗 '+h.xp+'/'+h.xpNext+'</p>').join(''):'<p>'+(v.bestDistance?'下次回到遊戲時，會在這裡列出離隊期間的成長。':'通過第一座路碑後解鎖離線養成。')+'</p>')+'</div>';return;
  }
  if(dialogMode==='roster'){
    const active = v.party[slot];
    b.innerHTML='<p class="copy">選擇席位，再換入同排隊員。交戰時編隊鎖定。</p><div class="drawer-controls">'+v.party.map((h,i)=>'<button data-slot-select="'+i+'" class="'+(i===slot?'selected':'')+'">'+(i<2?'前':'後')+(i%2+1)+' '+h.name+'</button>').join('')+'</div>'+
    ROSTER.filter(h=>h.row===active.row && v.owned.includes(h.id)).map(h=>{const on=v.party.some(m=>m.id===h.id);
    return '<div class="choice"><img class="face" src="'+art(h.id)+'" alt=""><div><strong>'+h.name+'</strong><small>'+h.rarity+' · '+h.role+' · '+h.skill+'</small></div><button data-swap="'+h.id+'" '+(on||v.phase==='battle'||v.readOnly?'disabled':'')+'>'+(on?'上陣中':'換入')+'</button></div>';}).join('');return;
  }
  const queen=ROSTER.find(h=>h.rarity==='RAINBOW');
  b.innerHTML=(result?.hero?'<div class="draw-summary"><img src="'+art(result.hero.id)+'" alt="'+result.hero.name+'原畫節選"><div><small>'+result.hero.rarity+' · '+result.hero.role+'</small><h3>'+result.hero.name+'</h3><p>'+result.message+'</p></div></div>':'')+
  '<div class="copy"><p>里程券 <strong>'+v.tickets+'</strong> 張　·　再 <strong>'+(v.pityMax-v.pity)+'</strong> 抽必得 SSR 或 UR</p></div><p class="rates">'+Object.entries(DRAW_RATES).map(([k,n])=>k+' '+n+'%').join('　')+'<br>保底抽為 SSR 80%、UR 20%。抽到 SSR 或 UR 時重計，重複角色換 20 金幣。</p><button class="gold wide" data-action="draw" '+(!v.tickets||v.readOnly?'disabled':'')+'>招募一次 · 1 里程券</button><div class="choice"><img class="face" src="'+art(queen.id)+'" alt=""><div><strong>'+queen.name+'</strong><small>RAINBOW · 首版典藏展示</small></div></div>';
}

function openPanel(type){
  const titles={roster:'調整編隊',draw:'星圖招募',camp:'離線養成',help:'操作說明'};
  if(!session)return;
  dialogMode=type; dialogSignature='';
  el('panel-title').textContent=titles[type];
  if(!el('panel').open)el('panel').showModal();
  paint(session.snapshot());
}
function act(type,payload={}){
  if(!session)return;
  const r=session.command(type,payload);
  if(type==='draw'&&r.ok) result=r;
  if(type==='skipElite'&&r.ok){started=true;playing=true;}
  notice(r.message);paint(session.snapshot());
}
document.addEventListener('click',event=>{
  const btn=event.target.closest('button');if(!btn||btn.disabled||!session)return;
  if(btn.dataset.open)openPanel(btn.dataset.open);
  else if(btn.id==='dismiss')el('panel').close();
  else if(btn.dataset.slotSelect!==undefined){slot=Number(btn.dataset.slotSelect);paint(session.snapshot());}
  else if(btn.dataset.swap)act('swap',{slot,id:btn.dataset.swap});
  else if(btn.dataset.action)act(btn.dataset.action,{slot:Number(btn.dataset.slot)});
  else if(btn.id==='start'){
    if(!dev && !search.has('preview')){
      const url = new URL(location.href);
      url.searchParams.set('preview', '1');
      history.replaceState(null, '', url);
      search.set('preview','1');
    }
    if(session.snapshot().phase==='defeat')act('retry');
    started=true;playing=true;lastFrame=performance.now();paint(session.snapshot());
  } else if(btn.id==='pause'){playing=false;paint(session.snapshot());}
});
el('panel').addEventListener('close',()=>{dialogMode='';});
el('panel').addEventListener('click',event=>{if(event.target===el('panel'))el('panel').close();});

async function boot(){
  el('squad').innerHTML=[0,1,2,3].map(squadHtml).join('');
  el('dev-tray').hidden=!dev;
  session=await openSession({dev});
  scene=createScene(el('trail'));
  if(dev)window.__dev={snapshot:()=>session.snapshot(),skipElite:()=>act('skipElite')};
  function frame(now){
    const dt=lastFrame?Math.min(.2,(now-lastFrame)/1000):0;lastFrame=now;
    if(playing&&!document.hidden)session.tick(dt);
    const v=session.snapshot();
    if(!document.hidden)scene.render(v,now/1000);
    if(now-lastHud>90){paint(v);lastHud=now;}
    if(v.offline&&v.offline!==prevOffline&&!document.hidden){
      prevOffline=v.offline;openPanel('camp');
    }
    requestAnimationFrame(frame);
  }
  paint(session.snapshot());requestAnimationFrame(frame);
}
boot().catch(error=>{
  setCover('遠征暫時無法啟動',error.message+'。請允許網站儲存資料後重新整理。','無法出發',true);
  el('start').disabled=true;console.error(error);
});
