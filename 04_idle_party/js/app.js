import {renderRouteAtlas} from './travel-atlas.js?v=route-folio-1';
import {paintRosterMarch} from './roster-march.js?v=preview-c25';
import {mountMusic} from './music.js?v=review-c31-piano-a';
import {mountTraining, renderRoster} from './party-ui.js?v=preview-c25';
import {getBannerInfo} from './arsenal.js';
import {renderBannerPanel, renderArmory} from './arsenal-ui.js?v=review-c31';
import {openSession} from './session.js?v=review-c31';
import {createEntry} from './entry.js?v=review-c31';
import {recommendFormation} from './formation.js?v=atlas-1';
import {ROSTER, DRAW_RATES} from './model.js?v=review-c31';
import {DUNGEONS, getDungeon} from './dungeons.js';
import {getStoryProgress} from './story.js?v=star-mobile-1';
import {renderShop, renderStoneDraw, renderDrawResults} from './shop-ui.js?v=review-c31';
import {showSummonReveal} from './summon-reveal.js?v=review-c31';
import {mountArchive} from './archive-ui.js';
import {createScene} from './scene.js?v=preview-c25';

const el = id => document.getElementById(id);
const money = n => Math.floor(n).toLocaleString('zh-TW');
import {cardPortrait as art} from './card-art.js';
const search = new URLSearchParams(location.search);
const integrated=search.get('preview')==='1'&&search.get('integration')==='1';
const rosterMarch=integrated||search.get('party')==='march';
const randomEncounters=integrated||(search.get('preview')==='1'&&search.get('encounters')==='1');
const castEncore=integrated||search.get('fx')==='cast';
const lessMotion=matchMedia('(prefers-reduced-motion: reduce)');
let marchFrame=-Infinity;
const dev = integrated || search.get('dev') === 'all';
const recruitPreview = integrated || (search.get('preview') === '1' && search.get('recruit') === '2');
if (recruitPreview) document.body.classList.add('recruit-frontstage');
const atlasPreview = integrated || (search.get('preview') === '1' && search.get('atlas') === '1');
if (atlasPreview) document.body.classList.add('atlas-folio-preview');
const music = mountMusic();
const entry = createEntry({dev:dev||randomEncounters, music, compact: integrated || search.get('entry') === 'compact', start: () => el('start').click()});
const labels = {march:'自動行軍',battle:'遭遇戰',defeat:'敗退整備'};
let session, scene, playing = false, started = false, result = null, dialogMode = '', slot = 0;
let trainer, trainee, inspectId, sort='rarity', chosenPool='draw', lastEventSeq=null, rewardTimer;
const pools={draw:'常駐角色',featured:'精選角色',weapon:'常駐武器',limited:'限定武器'};
const poolArt = {draw:'kuroha', featured:'yaocen', weapon:'astral-bow', limited:'tide-glaive'};
function poolTabs(active, view){
  const rotation = getBannerInfo('featured');
  const art = {...poolArt, featured:rotation?.featured.id ?? poolArt.featured,
    limited:getBannerInfo('limited')?.featured.id ?? poolArt.limited};
  return '<nav class="atlas-tabs pool-rail" aria-label="選擇招募池">'+Object.entries(pools).map(([k,label])=>
    '<button type="button" data-open="'+k+'" aria-pressed="'+(active===k)+'"><img alt="" src="assets/runtime/pic/atlas/'+art[k]+'.webp"><span>'+label+'</span></button>').join('')+'</nav>';
}
const poolOrnament = `<svg class="pool-ornament" viewBox="0 0 360 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><pattern id="pool-dot-field" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.65" fill="currentColor"/></pattern></defs>
  <path d="M0 0h130L0 170ZM273 240h87v-87z" fill="url(#pool-dot-field)" opacity=".45"/>
  <g fill="none" stroke="currentColor"><path d="M18 13h322l13 13v189M7 30v182l15 15h292M0 194l142-150M0 207 152 45" opacity=".49"/>
  <circle cx="233" cy="112" r="83" opacity=".37"/><circle cx="233" cy="112" r="73" opacity=".35" stroke-dasharray="1 6"/>
  <ellipse cx="233" cy="112" rx="118" ry="37" transform="rotate(-24 233 112)" opacity=".58"/>
  <path d="m308 33 4 11 11 4-11 4-4 11-4-11-11-4 11-4ZM149 158l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="currentColor" stroke="none"/>
  </g></svg>`;
function poolStage(view, kind, poster) {
  el('pool-stones').textContent=money(view.stones || 0);
  if (recruitPreview) poster = poster.replace(/^(<[^>]+>)/, '$1'+poolOrnament);
  return '<section class="pool-stage" data-pool="'+kind+'">'+poster+poolTabs(kind,view)+'</section>';
}
let formationPreview = null;
let archiveSource = null, selectedPack = null, receipt = '', lastChapter = '', lastDistance = -1;
const storyVolumes = {'part-1':'第一部', 'part-2':'第二部', 'part-3':'第三部'};
let selectedMap = -1;
let storyProgress, readingPart = '', readingChapter = '';
const hintKey = dev ? 'idle_party.hint.dev.v1' : 'idle_party.hint.v1';
let eliteTipSeen = false;
try { eliteTipSeen = localStorage.getItem(hintKey) === 'yes'; } catch {}
let noticeTimer, lastFrame = 0, lastHud = 0, dialogSignature = '';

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
  music.field((Object.hasOwn(pools,dialogMode) || dialogMode === 'history') ? 'summon' : playing && !view.readOnly ? (view.phase === 'battle' ? ((view.stage % 3 === 0 && view.enemy?.elite || view.enemy?.ultimate) ? 'boss' : 'battle') : view.phase === 'march' ? 'march' : null) : null);
  const dungeon = getDungeon(view.stage);
  el('trail-title').textContent = dungeon.name;
  el('map-count').textContent = '第 ' + dungeon.cycle + ' 輪 ・ 副本 ' + (dungeon.index + 1) + ' / ' + DUNGEONS.length;
  if (document.title !== '星之旅途｜' + dungeon.name) document.title = '星之旅途｜' + dungeon.name;
  if (lastDistance !== view.bestDistance) {
    storyProgress = getStoryProgress(view.bestDistance);
    const part = storyProgress.parts.find(item => item.id === storyProgress.currentPartId);
    const chapter = part.chapters.at(-1);
    el('story-current').previousElementSibling.textContent = '主線手記 · ' + storyVolumes[part.id];
    el('story-current').textContent = chapter.title;
    el('story-excerpt').textContent = chapter.body;
    if (lastChapter && lastChapter !== chapter.id) notice('主線手記已更新 · ' + chapter.title);
    lastChapter = chapter.id;
    lastDistance = view.bestDistance;
  }
  if (!started && view.bestDistance > 0) setCover(dungeon.name, '上次已通過 ' + money(view.bestDistance) + ' m。小隊正等你繼續行軍。', '繼續遠征　→', false);
  el('stones').textContent = money(view.stones);
  el('coins').textContent = money(view.coins);
  el('tickets').textContent = view.tickets;
  el('phase').textContent = view.readOnly ? '另一分頁行軍中' : playing ? labels[view.phase] : started ? '已暫停' : '驛站整備';
  if (!eliteTipSeen && dungeon.index === 0 && playing && view.enemy?.elite && view.enemy.windup > 0) {
    const tip = '精英抬臂了。點放預留的「撐住」，可保護兩名前排。';
    el('party-hint').textContent = tip;
    eliteTipSeen = true;
    try { localStorage.setItem(hintKey, 'yes'); } catch {}
  } else if (view.enemy?.elite && dungeon.index > 0) {
    el('party-hint').textContent = dungeon.hint;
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
    el('enemy-tell').textContent = view.enemy.windup > 0 ? (view.enemy.tell || '重擊蓄力') + ' ' + view.enemy.windup.toFixed(1) + ' 秒' : view.enemy.rankLabel || (view.enemy.elite ? '精英' : '巡獸');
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
  if(lastEventSeq!==null && started && !view.readOnly){
    for (const e of view.events || []) {
      if(e.seq<=lastEventSeq || e.type!=='victory')continue;
      const ups=e.levelUps || [];
      const drop=e.weaponDrop;
      if(!ups.length&&!drop)continue;
      const levelText=ups.length===4 && ups.every(h=>h.to===ups[0].to) ? '全隊升至 Lv.'+ups[0].to :
        ups.length===1 ? ups[0].name+' 升至 Lv.'+ups[0].to : ups.length ? ups.length+' 位隊員升級' : '';
      el('level-up').textContent=[levelText,drop?'取得 '+drop.name:''].filter(Boolean).join('　·　');
      el('level-up').hidden=false;
      clearTimeout(rewardTimer);
      rewardTimer=setTimeout(()=>el('level-up').hidden=true,3000);
    }
  }
  lastEventSeq=view.seq;
  el('dispatch').textContent = view.lastEvent?.text || '驛站整備中。';
  el('pause').disabled = !started || !playing || view.readOnly || view.phase==='defeat';
  el('pause').setAttribute('aria-pressed',String(started&&!playing));
  if (view.phase==='defeat') setCover('小隊退回路碑','已通過 '+money(view.bestDistance)+' m。可以調整編隊，再挑戰這段山路。','重整出發　→',true);
  else if (started&&!playing) setCover('遠征暫停','小隊在目前位置待命。','繼續行軍　→',true);
  else if (started) el('cover').hidden = true;
  el('start').disabled = view.readOnly;
  if (dialogMode && el('panel').open) {
    if(dialogMode==='training'){
      if(!trainer)trainer=mountTraining(el('panel-body'),view,trainee,session);
      else trainer.update(view);
      return;
    }
    if (dialogMode==='roster' && drag?.ghost && !view.readOnly && view.phase !== 'battle') return;
    const inventory = ['armory','roster'].includes(dialogMode)?JSON.stringify([view.weaponCounts,view.equippedWeapons]):'';
    const pool = getBannerInfo(dialogMode);
    const signature = dialogMode === 'story'
      ? [dialogMode, lastChapter, readingPart, readingChapter].join('|')
      : [dialogMode,slot,inspectId,sort,inventory,pool?.id,dialogMode==='roster'?view.party.map(h=>h.level):'',view.party.map(h=>h.id),view.owned,view.phase,view.tickets,view.pity,view.bannerPity?.[dialogMode],view.featuredGuaranteed,view.readOnly,view.rates.xpPerHour,dialogMode==='camp'?(view.offline?.id ?? JSON.stringify(view.offline)):'',result?.message,view.stones,selectedPack,receipt,view.stage,view.bestDistance].join('|');
    if (signature !== dialogSignature) {
      drawDialog(view);
      dialogSignature = dialogMode === 'story' ? [dialogMode, lastChapter, readingPart, readingChapter].join('|') : signature;
    }
  }
}

const help = '<div class="copy"><p>按「開始遠征」後，小隊會自動走向路碑並與巡獸交戰。首次清除每 100 m 路段，可得 1 張里程券。</p><p>點隊員的「自動」切換為留招。技能亮起時，點招式名立即施放。銅角遺衛蓄力時，試著點陶阿圓的「撐住」。</p><p>行軍中或敗退時可換入同排隊員。擊敗敵人自動升級，離開後的收益依最後通過的路段計算。</p></div>';
const node = (tag, content, className) => {
    const element = document.createElement(tag);
    if (content) element.textContent = content;
    if (className) element.className = className;
    return element;
  };

function drawStory(container) {
  const progress = storyProgress;
  const part = progress.parts.find(item => item.id === (readingPart || progress.currentPartId));
  const chapter = part.chapters.find(entry => entry.id === readingChapter) || part.chapters.at(-1);
  readingPart = part.id;
  readingChapter = chapter.id;
  const volumes = node('nav', '', 'story-volumes');
  volumes.setAttribute('aria-label', '選擇部別');
  for (const volume of progress.parts) {
    const button = node('button', storyVolumes[volume.id]);
    button.type = 'button';
    button.dataset.storyPart = volume.id;
    button.disabled = !volume.unlocked;
    button.setAttribute('aria-pressed', String(volume.id === part.id));
    button.append(node('small', volume.unlocked ? volume.unlocked + '／' + volume.total + ' 節' : '未解鎖'));
    volumes.append(button);
  }
  const header = node('header', '', 'story-heading');
  header.append(node('small', atlasPreview ? '遠征手記 · '+storyVolumes[part.id] : storyVolumes[part.id]), node('h3', part.title));
  if (atlasPreview) header.append(node('span', '✦', 'folio-star'));
  const chapterNumber = part.chapters.indexOf(chapter) + 1;
  const switcher = node('div', '', 'story-switcher');
  const select = node('select');
  select.setAttribute('aria-label', '選擇已解鎖的章節');
  select.dataset.storySelect = '';
  part.chapters.forEach((entry, index) => {
    select.add(new Option('第 ' + (index + 1) + ' 節 · ' + entry.title, entry.id));
  });
  select.value = chapter.id;
  switcher.append(select);
  const article = node('article', '', 'journal story-entry');
  // The third illustration depicts the ending. Only its final entry may request it.
  const picture = part.id === 'part-2' || (part.id === 'part-3' && chapter.at === 4500);
  if (picture) {
    const image = node('img', '', 'story-art');
    image.loading = 'lazy';
    image.alt = part.id === 'part-2' ? '夜裡的空渡口，對岸還亮著微光。' : '拂曉時藥船留在碼頭，兩岸以星鏡互相傳訊。';
    image.addEventListener('error', () => image.remove(), {once:true});
    image.src = 'assets/runtime/pic/story/' + part.id + '.webp';
    article.append(image);
  }
  const quote = node('blockquote', '「' + chapter.line + '」');
  quote.append(node('cite', chapter.speaker));
  const chapterLabel = (atlasPreview ? '第 '+chapterNumber+' 節 · ' : '')+money(chapter.at)+' m';
  article.append(node('small', chapterLabel), node('h3', chapter.title), node('p', chapter.body), quote);
  const pagination = node('nav', '', 'story-pagination');
  pagination.setAttribute('aria-label', '翻閱已解鎖的章節');
  for (const [label, index] of [['上一節', chapterNumber - 2], ['下一節', chapterNumber]]) {
    const button = node('button', label);
    button.type = 'button';
    const adjacent = part.chapters[index];
    button.disabled = !adjacent;
    if (adjacent) button.dataset.storyChapter = adjacent.id;
    pagination.append(button);
  }
  let goal = '三部主線已全數收錄，可隨時回讀。';
  if (!progress.complete && progress.next) {
    const next = progress.next;
    const destination = next.at % 300 === 0
      ? '擊敗' + getDungeon(next.at / 100).bossName
      : '通過路碑';
    goal = (next.partId === progress.currentPartId ? '下一節' : storyVolumes[next.partId] + '開篇') +
      ' · ' + money(next.at) + ' m　' + destination + '後解鎖。';
  }
  if (atlasPreview) container.replaceChildren(header, volumes, switcher, article, pagination, node('p', goal, 'story-goal'));
  else container.replaceChildren(volumes, header, switcher, article, pagination, node('p', goal, 'story-goal'));
}

function drawDialog(v) {
  const b = el('panel-body');
  if (dialogMode === 'station') return;
  if (dialogMode === 'archive') { if (!b.firstElementChild || b.dataset.content !== 'archive') { b.replaceChildren(); mountArchive(b,archiveSource); b.dataset.content='archive'; } return; }
  delete b.dataset.content;
  if (dialogMode === 'armory') { b.innerHTML = renderArmory(v); return; }
  if (['weapon','limited','featured'].includes(dialogMode)) { const page=renderBannerPanel(v,dialogMode,undefined,true); if(page) b.innerHTML=poolStage(v,dialogMode,page.poster)+page.body; return; }
  if (dialogMode === 'shop') { b.innerHTML = renderShop(v, selectedPack, receipt); return; }
  if (dialogMode === 'history') {
    const history = v.drawHistory || [];
    b.innerHTML = '<p class="copy">保存在此裝置的最近 50 抽，由新到舊排列。</p>' +
      (history.length ? '<ol class="wish-history">' + history.map(entry => {
        const hero = ROSTER.find(h=>h.id===entry.id);
        return '<li><b>' + hero.rarity + '　' + hero.name + '</b><small>' + (entry.currency==='ticket'?'里程券':entry.currency==='featured'?'角色精選 · 星石':'星石') +
          ' · ' + (entry.duplicate?'重複，已換 20 金幣':'首次招募') + '</small></li>';
      }).join('') + '</ol>' : '<p class="copy">尚無已記錄的招募。</p>') +
      '<button class="quiet" data-open="draw">返回星圖招募</button>'; return;
  }
  if (dialogMode === 'story') { drawStory(b); return; }
  if (dialogMode === 'maps') {
    if (atlasPreview) { b.innerHTML = renderRouteAtlas(v, selectedMap, dev); return; }
    const current = getDungeon(v.stage);
    b.innerHTML = '<p class="copy">每張地圖有三座路碑。擊敗首領後，小隊會沿路進入下一張。</p>' + DUNGEONS.map((d,i) =>
      '<article class="journal"><small>副本 ' + (i+1) + '　·　首輪 ' + i*300 + '–' + (i+1)*300 + ' m</small><h3>' + d.name + '</h3><p><strong>' + d.bossName + '</strong>　' + d.hint + '</p><div class="map-state">' +
      (current.index === i ? '目前所在 · 第 ' + current.cycle + ' 輪' : v.bestDistance >= (i+1)*300 ? '已通過' : v.bestDistance >= i*300 ? '已開放' : '沿主線解鎖') +
      (dev ? '<button data-visit="'+i+'" '+(v.readOnly?'disabled':'')+'>試打首領</button>' : '') + '</div></article>').join(''); return;
  }
  if(dialogMode==='help'){b.innerHTML=help;return;}
  if(dialogMode==='camp'){
    const o = v.offline;
    const caps = node('p', '已通過 '+money(v.bestDistance)+' m。每小時每人累積 '+money(v.rates.xpPerHour)+' 經驗，隊伍累積 '+money(v.rates.coinsPerHour)+' 金幣。最多存滿 12 小時。', 'copy');
    if (!o) {
      b.replaceChildren(caps, node('p', v.bestDistance ? '離線收益入帳後，可在這裡查看戰報。' : '通過第一座路碑後解鎖離線養成。', 'copy'));
      return;
    }
    const receipt = node('article', null, 'journal');
    const minutes = Math.floor(o.seconds / 60);
    const duration = minutes < 1 ? '不到 1 分鐘' : minutes < 60 ? minutes+' 分鐘' : Math.floor(minutes / 60)+' 小時'+(minutes % 60 ? ' '+minutes % 60+' 分鐘' : '');
    const heroes = o.heroes ?? [];
    const xp = heroes.reduce((sum, h) => sum + (h.xpGained ?? o.xpPerHero ?? 0), 0);
    const detail = node('details');
    detail.append(node('summary', '隊員收益'));
    for (const h of heroes) {
      detail.append(node('p', h.name+' · Lv. '+h.from+(h.to !== h.from ? ' → '+h.to : '')+' · 經驗 +'+money(h.xpGained ?? o.xpPerHero ?? 0)));
    }
    receipt.append(node('small', '已入帳 · 離線 '+duration), node('h3', '上次歸隊'),
      node('p', '全隊金幣 +'+money(o.coins)+' · 合計經驗 +'+money(xp)));
    if (heroes.length) receipt.append(detail);
    b.replaceChildren(receipt, caps);
    return;
  }
  if(dialogMode==='roster'){

    const locked = v.readOnly || v.phase === 'battle';
    let recommendation = '<button class="quiet" data-auto-preview '+(locked?'disabled':'')+'>自動編隊</button>';
    if (formationPreview?.ok) {
      const plan = formationPreview;
      const obsolete = locked || plan.stage !== v.stage || plan.phase !== v.phase;
      recommendation = '<section class="formation-preview"><h3 tabindex="-1">迎戰'+plan.dungeon.bossName+'</h3><p>預覽期間小隊暫停行軍。</p><p>'+plan.dungeon.hint+'</p><ol>'+
        plan.slots.map((h,i)=>'<li><img src="'+art(h.id)+'" alt=""><small>'+(i<2?'前排':'後排')+(i%2+1)+' · '+h.rarity+' · Lv.'+h.level+'</small><strong>'+h.name+'</strong><span>'+h.reason+'</span></li>').join('')+
        '</ol><p>'+(obsolete?'戰況已變，請重新檢視推薦。':plan.same?'目前已是推薦陣容。':'確認後會換入推薦隊員。')+'</p>'+
        '<button data-auto-apply '+(obsolete||plan.same?'disabled':'')+'>確認套用</button> <button class="quiet" data-auto-cancel>取消預覽</button></section>';
    }
    b.innerHTML=formationPreview?.ok?recommendation:renderRoster(v,slot,recommendation,sort,inspectId,rosterMarch);return;
  }
  const queen = ROSTER.find(h=>h.rarity==='RAINBOW');
  const odds = Object.entries(DRAW_RATES).map(([rarity, rate]) => {
    const candidates = ROSTER.filter(h=>h.rarity===rarity);
    return '<li><b>' + rarity + '　' + rate + '%</b><small>每位 ' + (rate/candidates.length).toLocaleString('zh-TW',{maximumFractionDigits:3}) + '%</small><div>' +
      candidates.map(h => h.sourceId ? '<button class="source-link" data-source="'+h.sourceId+'">'+h.name+' ↗</button>' : h.name).join('、') + '</div></li>';
  }).join('');
  b.innerHTML = poolStage(v,'draw','<div class="summon-banner"><img src="assets/runtime/pic/atlas/kuroha-key.webp" alt="梨栖・玄羽"><div><small>常駐角色招募</small>'+(recruitPreview?'<h3>梨栖・玄羽</h3><p><b>UR</b> · 卡池代表</p>':'<h3>星圖相會</h3><p><b>UR</b>　梨栖・玄羽</p>')+'</div></div>') +
    '<div class="pool-sheet"><section class="pity"><div><b>常駐保底</b><span>再 '+(v.pityMax-v.pity)+' 抽必得 SSR 或 UR</span></div><progress aria-label="常駐保底累積抽數" max="'+v.pityMax+'" value="'+v.pity+'"></progress></section>' +
    renderStoneDraw(v) + '<button class="wide ticket-draw" data-action="draw" '+(!v.tickets||v.readOnly?'disabled':'')+'>里程券單抽 <span>持有 '+v.tickets+' 張</span></button>' +
    '<div class="pool-extra"><button class="source-link" data-open="history">招募紀錄 ↗</button><details class="pool-odds"><summary>機率與角色名單</summary><ul>'+odds+'</ul><p>保底抽為 SSR 80%、UR 20%。抽到 SSR 或 UR 時重新計數，重複角色換 20 金幣。</p></details></div>' +
    (result ? '<details class="pool-last"><summary>查看上次招募結果</summary>'+renderDrawResults(result)+'</details>' : '') +
    '<div class="choice"><img class="face" src="'+art(queen.id)+'" alt=""><div><strong>'+queen.name+'</strong><small>RAINBOW · 典藏限定，不進招募池</small></div><button class="quiet" data-source="'+queen.sourceId+'">看設定 ↗</button></div></div>';
}

function openPanel(type,source=null){
  cancelRosterDrag();
  if(type==='return-pool')type=chosenPool;
  if(Object.hasOwn(pools,type))chosenPool=type;
  trainer=null;
  const titles={training:'隊員養成',armory:'道具欄',weapon:'武器招募',limited:'限定武器',featured:'角色精選',station:'驛站',roster:'調整編隊',draw:'星圖招募',camp:'離線養成',help:'操作說明', story:'主線手記', maps:'遠征地圖', shop:'星石商城', history:'招募紀錄', archive:'設定集典藏'};
  if(!session)return;
  if (type === 'maps') selectedMap = -1;
  if (type === 'story') { readingPart = ''; readingChapter = ''; }
  formationPreview=null;
  archiveSource=source;
  delete el('panel-body').dataset.content;
  dialogMode=type; dialogSignature=''; selectedPack=null; receipt='';
  el('panel-body').hidden = type === 'station';
  el('station-menu').hidden = type !== 'station';
  el('panel').dataset.screen = type;
  el('pool-wallet').hidden = !Object.hasOwn(pools,type);
  el('panel-title').textContent=titles[type];
  if(!el('panel').open)el('panel').showModal();
  paint(session.snapshot());
}
function act(type,payload={}){
  if(!session)return;
  const r=session.command(type,payload);
  const drawn = (type === 'draw' || type === 'stoneDraw') && r.ok;
  if (drawn) result = r;
  if (type==='topUp') { selectedPack=null; receipt=r.message; }
  if(type==='bannerDraw'||type==='equipWeapon')dialogSignature='';
  if (type==='visitDungeon' && r.ok) { started=true; playing=true; el('panel').close(); }
  if(type==='skipElite'&&r.ok){started=true;playing=true;el('panel').close();}
  notice(r.message);paint(session.snapshot());
  if (drawn || (type==='bannerDraw' && r.ok && r.kind==='featured')) showSummonReveal(r, el('panel'));
}
document.addEventListener('click',event=>{
  const btn=event.target.closest('button');if(!btn||btn.disabled||!session)return;
  if (btn.dataset.atlasMap !== undefined) {
    selectedMap = Number(btn.dataset.atlasMap);
    drawDialog(session.snapshot());
    el('panel-body').querySelector('[data-atlas-map][aria-pressed=true]')?.focus({preventScroll:true});
  } else if (btn.dataset.storyPart || btn.dataset.storyChapter) {
    if (btn.dataset.storyPart) { readingPart = btn.dataset.storyPart; readingChapter = ''; }
    else readingChapter = btn.dataset.storyChapter;
    paint(session.snapshot());
    el('panel-body').querySelector(btn.dataset.storyPart ? '[aria-pressed="true"]' : '[data-story-select]').focus({preventScroll:true});
  } else if(btn.dataset.open){if(btn.dataset.trainee)trainee=btn.dataset.trainee;const wasPool=btn.closest('.pool-rail');openPanel(btn.dataset.open);if(wasPool)el('panel-body').querySelector('.pool-rail [aria-pressed=true]')?.focus({preventScroll:true});}
  else if(btn.dataset.inspect){
    inspectId=btn.dataset.inspect;
    paint(session.snapshot());
    el('panel-body').scrollTop=0;
    el('panel-body').querySelector('[data-inspect="'+inspectId+'"]')?.focus({preventScroll:true});
  }
  else if(btn.dataset.bannerKind)act('bannerDraw',{kind:btn.dataset.bannerKind,count:Number(btn.dataset.bannerCount),bannerId:btn.dataset.bannerId});
  else if(btn.hasAttribute('data-manual-formation')){
    const seat=el('panel-body').querySelector('.atlas-seats [aria-pressed="true"]');
    seat?.scrollIntoView({block:'nearest'});
    seat?.focus({preventScroll:true});
  }
  else if(btn.dataset.dragCandidate){
    if (btn === lastDraggedGrip) return;
    inspectId=btn.dataset.dragCandidate;
    paint(session.snapshot());
    const swap=el('panel-body').querySelector('[data-swap="'+inspectId+'"]');
    if(swap){swap.scrollIntoView({block:'nearest'});swap.focus({preventScroll:true});}
    else notice('先選上方同列的席位，再點換入。');
  }
  else if(btn.hasAttribute('data-member-equip') || btn.dataset.memberRemove){
    const kit=btn.closest('[data-member-kit]');
    act('equipWeapon',{weaponId:btn.dataset.memberRemove || kit.querySelector('select').value,heroId:btn.dataset.memberRemove?'':kit.dataset.memberKit});
  }
  else if(btn.dataset.equipWeapon)act('equipWeapon',{weaponId:btn.dataset.equipWeapon,heroId:btn.closest('[data-armory-row]').querySelector('[data-equip-hero]').value});
  else if(btn.dataset.source)openPanel('archive',Number(btn.dataset.source));
  else if (btn.dataset.visit !== undefined) act('visitDungeon', {index:Number(btn.dataset.visit)});
  else if (btn.dataset.pack) { selectedPack=btn.dataset.pack; receipt=''; paint(session.snapshot()); }
  else if (btn.hasAttribute('data-cancel-pack')) { selectedPack=null; paint(session.snapshot()); }
  else if (btn.dataset.confirmPack && selectedPack===btn.dataset.confirmPack) act('topUp',{id:selectedPack});
  else if (btn.dataset.stoneDraw) act('stoneDraw',{count:Number(btn.dataset.stoneDraw)});
  else if(btn.id==='dismiss')el('panel').close();
  else if(btn.dataset.slotSelect!==undefined){slot=Number(btn.dataset.slotSelect);inspectId=session.snapshot().party[slot].id;paint(session.snapshot());}
  else if(btn.hasAttribute('data-auto-preview')){
    const view=session.snapshot();
    if(view.readOnly || view.phase==='battle')return;
    formationPreview=recommendFormation(view,ROSTER);
    if(!formationPreview.ok)notice(formationPreview.message);
    drawDialog(session.snapshot());
    const previewHeading = el('panel-body').querySelector('.formation-preview h3');
    if (previewHeading) {
      el('panel-body').scrollTop = 0;
      previewHeading.focus({preventScroll:true});
    }
  }
  else if(btn.hasAttribute('data-auto-apply') && formationPreview){
    const {stage,phase,ids}=formationPreview;
    formationPreview=null;
    act('autoFormation',{stage,phase,ids});
    drawDialog(session.snapshot());
    el('panel-body').querySelector('[data-auto-preview]')?.focus();
  }
  else if(btn.hasAttribute('data-auto-cancel')){
    formationPreview=null;
    drawDialog(session.snapshot());
    el('panel-body').querySelector('[data-auto-preview]')?.focus();
  }
  else if(btn.dataset.swap){formationPreview=null;inspectId=btn.dataset.swap;act('swap',{slot,id:btn.dataset.swap});}
  else if(btn.dataset.action)act(btn.dataset.action,{slot:Number(btn.dataset.slot)});
  else if(btn.id==='start'){
    if(session.snapshot().phase==='defeat')act('retry');
    started=true;playing=true;lastFrame=performance.now();paint(session.snapshot());
  } else if(btn.id==='pause'){playing=false;paint(session.snapshot());}
});
// A dedicated grip keeps normal touch scrolling and card selection intact.
let drag=null, lastDraggedGrip=null;
const rosterBody=el('panel-body');
function cancelRosterDrag(){
  if(!drag)return;
  cancelAnimationFrame(drag.frame);
  drag.ghost?.remove();
  rosterBody.querySelector('.atlas-drop-hover')?.classList.remove('atlas-drop-hover');
  drag=null;
}
function dragTarget(x,y){return document.elementFromPoint(x,y)?.closest('[data-slot-select]');}
function drawRosterDrag(){
  if(!drag?.ghost)return;
  const {x,y,ghost}=drag;
  const bounds=rosterBody.getBoundingClientRect();
  if(y<bounds.top+52)rosterBody.scrollTop-=10;
  else if(y>bounds.bottom-52)rosterBody.scrollTop+=10;
  ghost.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-120%)';
  const to=dragTarget(x,y);
  rosterBody.querySelector('.atlas-drop-hover:not(:hover)')?.classList.remove('atlas-drop-hover');
  for(const seat of rosterBody.querySelectorAll('[data-slot-select]')){
    seat.classList.toggle('atlas-drop-hover',seat===to);
  }
  drag.frame=requestAnimationFrame(drawRosterDrag);
}
rosterBody.addEventListener('pointerdown', e=>{
  const grip=e.target.closest('[data-drag-candidate]');
  if(!grip||drag||e.button!==0)return;
  grip.setPointerCapture(e.pointerId);
  drag={grip, active:e.pointerId, id:grip.dataset.dragCandidate, startX:e.clientX, startY:e.clientY,x:e.clientX,y:e.clientY};
});
rosterBody.addEventListener('pointermove', e=>{
  if(drag?.active!==e.pointerId)return;
  drag.x=e.clientX; drag.y=e.clientY;
  if(!drag.ghost && Math.hypot(drag.x-drag.startX,drag.y-drag.startY)>7){
    drag.ghost=document.createElement('span');
    drag.ghost.className='atlas-drag-ghost';
    drag.ghost.textContent=ROSTER.find(h=>h.id===drag.id).name;
    el('panel').appendChild(drag.ghost);
    drawRosterDrag();
  }
});
rosterBody.addEventListener('pointerup', e=>{
  if(drag?.active!==e.pointerId)return;
  const {ghost,grip,id}=drag;
  const to=ghost&&dragTarget(e.clientX,e.clientY);
  cancelRosterDrag();
  if(!ghost)return;
  lastDraggedGrip=grip;
  setTimeout(()=>{if(lastDraggedGrip===grip)lastDraggedGrip=null;},250);
  if(!to)return;
  const dest=Number(to.dataset.slotSelect), view=session.snapshot();
  if(view.readOnly||view.phase==='battle'){notice('交戰或唯讀期間不能換人。');return;}
  if(view.party[dest]?.row!==ROSTER.find(h=>h.id===id)?.row){notice('只能換入相同前後排的席位。');return;}
  slot=dest; inspectId=id; act('swap',{slot,id});
  rosterBody.querySelector('[data-slot-select="'+dest+'"]')?.focus({preventScroll:true});
});
rosterBody.addEventListener('pointercancel', cancelRosterDrag);
rosterBody.addEventListener('lostpointercapture', cancelRosterDrag);
el('panel-body').addEventListener('change', event => {
  if(event.target.matches('[data-party-sort]')){sort=event.target.value;paint(session.snapshot());return;}
  if (!event.target.matches('[data-story-select]')) return;
  readingChapter = event.target.value;
  paint(session.snapshot());
  el('panel-body').querySelector('[data-story-select]').focus({preventScroll:true});
});
el('panel').addEventListener('close',()=>{cancelRosterDrag();dialogMode='';trainer=null;formationPreview=null;});
el('panel').addEventListener('click',event=>{if(event.target===el('panel'))el('panel').close();});

async function boot(){
  el('squad').innerHTML=[0,1,2,3].map(squadHtml).join('');
  el('dev-tray').hidden=!dev;
  session=await openSession({dev:dev||randomEncounters,randomEncounters});
  scene=createScene(el('trail'),{castEncore});
  if(dev)window.__dev={snapshot:()=>session.snapshot(),skipElite:()=>act('skipElite'),visitDungeon:index=>act('visitDungeon',{index})};
  function frame(now){
    const dt=lastFrame?Math.min(.2,(now-lastFrame)/1000):0;lastFrame=now;
    const reviewingFormation = formationPreview?.ok && dialogMode === 'roster' && el('panel').open;
    if(playing && !reviewingFormation && !drag?.ghost && !trainer?.confirming && !entry.open && !document.hidden)session.tick(dt);
    const v=session.snapshot();
    if (!document.hidden && !entry.open) scene.render(v,now/1000);
    if(now-lastHud>90){paint(v);lastHud=now;}
    if(rosterMarch && !document.hidden && dialogMode==='roster' && el('panel').open && now-marchFrame>41){
      marchFrame=now;paintRosterMarch(el('panel-body').querySelector('.march-preview canvas'),v.party,slot,now/1000,lessMotion.matches);
    }
    if (!document.hidden) entry.update(v);
    requestAnimationFrame(frame);
  }
  paint(session.snapshot());
  entry.update(session.snapshot());
  if(randomEncounters){el('entry-mode').hidden=false;el('entry-mode').textContent='隨機遭遇評測';}
  const firstScreen=search.get('screen');
  if (['roster','shop','draw'].includes(firstScreen) && entry.previewPanel()) openPanel(firstScreen);
  requestAnimationFrame(frame);
}
boot().catch(error=>{
  entry.fail(error.message);
  setCover('遠征暫時無法啟動',error.message+'。請允許網站儲存資料後重新整理。','無法出發',true);
  el('start').disabled=true;console.error(error);
});
