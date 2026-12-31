import {bagCapacity, BAG_COST, BAG_STEP, BAG_LIMIT} from './bag.js?v=20261231-R6.8-monsters1';
import {planTraining} from './training-plan-ui.js?v=20261231-R6.8-monsters1';
import {recruitWeek, urShare} from './recruit-week.js?v=weekly1';
import {confirmSpend} from './transaction-confirm.js?v=20261231-R6.8-monsters1';
import {renderFieldEnemyPower} from './field-power.js?v=20261231-R6.8-monsters1';
import {DUNGEON_RESET_PRICE} from './dungeon-daily.js?v=20261216-dungeon-reset10';
import {difficultyFor} from './combat-difficulty.js?v=20261231-R6.8-monsters1';
import {currentMainNode, mainNodeStart, mainStoryDistance} from './main-route.js?v=20261231-R6.8-monsters1';
import {mountMemoryReset} from './memory-reset-ui.js?v=20261231-R6.8-monsters1';
import {ACCOUNT_SEASON,seasonKeys} from './season.js?v=20261221-R6';
import {requireDevice,syncPublicRegistry,logPlayArrival} from './device-registration.js?v=20261231-R6.8-monsters1';
import {renderDailyRewards,dailyRewardDay} from './daily-rewards.js?v=20261221-19e4';
import {showExpeditions,showSideOutcome} from './side-expedition-ui.js?v=20261231-R6.8-monsters1';
import {mountBattleSkills} from './battle-skills-ui.js?v=20261221-R5.1';
import {mountMusic, expeditionTrack} from './music.js?v=20261231-R6.8-monsters1';
import {mountTraining, renderRoster, renderHeroOverlay} from './party-ui.js?v=20261231-R6.8-monsters1';
import {mountPartyDrag} from './party-drag.js?v=20261231-R6.8-monsters1';
import {getBannerInfo} from './arsenal.js?v=20261231-R6.8-monsters1';
import {renderBannerPanel, renderPermanentOverview, renderArmory, openBagSale, renderBannerHistory} from './arsenal-ui.js?v=20261231-R6.8-monsters1';
import {mountPioneerHold} from './pioneer-hold.js?v=20261231-R6.8-monsters1';
import {openSession} from './session.js?v=20261231-R6.8-monsters1';
import {showMaterialExpeditions} from './material-expedition-ui.js?v=20261231-R6.8-monsters1';
import {createEntry, timeAway} from './entry.js?v=20261231-R6.8-monsters1';
import {recommendFormation} from './formation.js?v=20261221-17b';
import {duplicateGoldLabel,MAX_DUPLICATE_GOLD} from './recruit-capacity.js?v=20261221-17b';
import {ROSTER, DRAW_RATES, getMaxTrainingQuote} from './model.js?v=20261231-R6.8-monsters1';
import {showWorldRoute} from './world-route-ui.js?v=20261231-R6.8-monsters1';
import {DUNGEONS, getWorldDungeon} from './dungeons.js?v=20261215-R3.3';
import {getStoryProgress} from './story.js?v=20261215-R3.3';
import {STONES_PER_DRAW} from './shop.js?v=20261231-R6.8-monsters1';
import {renderShop, renderStoneDraw, mountCoinExchange} from './shop-ui.js?v=20261231-R6.8-monsters1';
import {showSummonReveal, mountSummonResults} from './summon-reveal.js?v=20261231-R6.8-monsters1';
import {mountHeroGuide} from './archive-ui.js?v=20261231-R6.8-monsters1';
import {createScene} from './scene.js?v=20261231-R6.8-monsters1';

const el = id => document.getElementById(id);
const money = n => Math.floor(n).toLocaleString('zh-TW');
import {openCardViewer} from './card-viewer.js?v=20261221-17d2';
import {cardPortrait as art, showCardPortrait} from './card-art.js?v=20261221-R5.1';
const search = new URLSearchParams(location.search);
const dev = search.get('dev') === 'all';
const preview=search.get('preview')==='1';
const partyV2=!(preview||dev) || search.get('partyV2')!=='0';
const role07=partyV2 && (!(preview||dev) || search.get('heroLayout')!=='legacy');
document.documentElement.toggleAttribute('data-commerce-unified',!(preview || dev) || search.get('commerce') !== 'legacy');
document.documentElement.toggleAttribute('data-party-v2',partyV2);
if(partyV2) el('party-control-states').media='all';
let rosterScroll=0;
let rosterFilterKey=seasonKeys({dev,preview}).roster;
let showUnowned=false;
try { showUnowned=localStorage.getItem(rosterFilterKey)==='yes'; } catch {}
let battleSkills,armoryHero='';
const music = mountMusic();
let pendingPlayArrival=null;
const entry = createEntry({dev, preview, music, start: (switchDevice) => {
  if(!dev&&!preview&&!pendingPlayArrival){
    pendingPlayArrival=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    void syncDevice();
  }
  if (switchDevice) void continueHere();
  else el('start').click();
}});
const labels = {march:'自動行軍',battle:'遭遇戰',defeat:'敗退整備'};
let bagFullNoticed = false;
// First thing after admission: report items auto-sold since the player last looked.
function maybeShowSellReport(view) {
  const dialog = el('sell-report');
  const report = view.sellReport;
  if (!report || view.readOnly || dialog.open || entry.open || document.querySelector('dialog[open]')) return;
  const lines = Object.values(report.items || {}).sort((a,b) => b.coins - a.coins);
  el('sell-report-summary').textContent = '背包已自動販賣 ' + money(report.count) + ' 件裝備，共獲得 ' + money(report.coins) + ' 金幣。';
  el('sell-report-list').innerHTML = lines.map(line => '<li><b>' + line.rarity + '</b> ' + line.name + ' ×' + money(line.count) + '<span>+' + money(line.coins) + '</span></li>').join('');
  dialog.showModal();
}
let session, scene, playing = false, started = false, result = null, dialogMode = '', slot = 0;
let rosterQuickReceipt=null;
let trainer, trainee, inspectId, detailOpen=false, sort='rarity', chosenPool='draw', lastEventSeq=null, rewardTimer;
let targetKey=seasonKeys({dev,preview}).target;
let activeWeek=recruitWeek();
let permanentShowcase=activeWeek.permanent[0];
let featuredTarget=getBannerInfo('featured').featured.id;
try {
  const savedTarget=localStorage.getItem(targetKey);
  if (savedTarget && getBannerInfo('featured',Date.now(),savedTarget)) featuredTarget=savedTarget;
} catch {}
const pools={draw:'常駐角色',featured:'限定角色',weapon:'武器池'};
function poolTabs(active){
  return '<nav class="atlas-tabs" aria-label="選擇招募池">'+Object.entries(pools).map(([k,label])=>'<button data-open="'+k+'" aria-pressed="'+(active===k)+'">'+label+'</button>').join('')+'</nav>';
}
let formationPreview = null;
let deviceIdentity, syncingDevice=false;
let drawCurrency = 'ticket';
let refreshExchange = null, shopCoins;
let guideHeroId = null, selectedPack = null, receipt = '', lastChapter = '', lastDistance = -1;
const storyVolumes = {'part-1':'第一部', 'part-2':'第二部', 'part-3':'第三部'};
let storyProgress, readingPart = '', readingChapter = '';
let hintKey = seasonKeys({dev,preview}).hint;
let eliteTipSeen = false;
try { eliteTipSeen = localStorage.getItem(hintKey) === 'yes'; } catch {}
let noticeTimer, lastFrame = 0, lastHud = 0, dialogSignature = '';

function notice(text, scope = document.body) {
  clearTimeout(noticeTimer);
  const toast=el('toast');
  if (toast.parentNode!==scope) scope.append(toast);
  toast.textContent=text;
  noticeTimer=setTimeout(() => {
    toast.textContent='';
    if (toast.parentNode!==document.body) document.body.append(toast);
  },2500);
}

function squadHtml(index) {
  return '<article class="unit"><img class="face" alt=""><div><small class="position"><span class="unit-row"></span><span class="unit-rarity"></span></small><small class="unit-level"></small><h3></h3><progress aria-label="生命"></progress><small class="vital"></small></div><div class="actions"><button class="hold" data-action="hold" data-slot="'+index+'"></button><button class="skill" data-action="cast" data-slot="'+index+'"></button></div></article>';
}

function setCover(title, text, action, paused) {
  el('cover').hidden = false;
  el('cover').classList.toggle('paused', paused);
  el('cover-title').textContent = title;
  el('cover-text').textContent = text;
  el('start').textContent = action;
}

// Only the player's explicit Continue action may transfer the cloud save.
async function continueHere() {
  const acquired = await session.takeover();
  if (acquired && !document.hidden && !entry.open && !document.querySelector('dialog[open]')) resumeMarch();
  else paint(session.snapshot());
}
el('field-takeover').addEventListener('click', continueHere);

function paintControlBlock(view) {
  const mode = view.controlBlock;
  const prompt = el('writer-prompt'), button = el('field-takeover');
  prompt.hidden = !mode;
  el('account-takeover').disabled = mode !== 'device' || view.takingOver;
  if (!mode) return;
  const remote = mode === 'device';
  const title = remote ? '在這台裝置繼續玩嗎？' : mode === 'tab' ? '另一個分頁正在遠征' : '正在確認存檔';
  let detail = remote ? '從最新雲端進度繼續。\n另一台會暫停，保留登入。'
    : mode === 'tab' ? '請回到原分頁繼續，或關閉原分頁，這裡會自動恢復操作。' : '請稍候，正在同步雲端進度。';
  if (remote && view.takingOver) detail = '正在核對最新進度，請稍候。';
  else if (remote && view.takeoverFailed) detail = '同步未完成，請確認網路後重試。';
  el('phase').textContent = remote ? '已暫停' : title;
  if (el('writer-title').textContent !== title) el('writer-title').textContent = title;
  if (el('writer-detail').textContent !== detail) el('writer-detail').textContent = detail;
  button.hidden = !remote;
  button.disabled = !remote || view.takingOver;
}

let petWarning = false;
function paint(view) {
  music.field(expeditionTrack(view, playing));
  const dungeon = getWorldDungeon(view);
  el('trail-title').textContent = dungeon.name;
  el('map-count').textContent = '第' + dungeon.cycle + '輪・野外 ' + (dungeon.index + 1) + '/' + DUNGEONS.length;
  const storyDistance=mainStoryDistance(view);
  if (lastDistance !== storyDistance) {
    storyProgress = getStoryProgress(storyDistance);
    const part = storyProgress.parts.find(item => item.id === storyProgress.currentPartId);
    const chapter = part.chapters.at(-1);
    el('story-current').previousElementSibling.textContent = '主線手記 · ' + storyVolumes[part.id];
    el('story-current').textContent = chapter.title;
    el('story-excerpt').textContent = chapter.body;
    if (lastChapter && lastChapter !== chapter.id) notice('主線手記已更新 · ' + chapter.title);
    lastChapter = chapter.id;
    lastDistance = storyDistance;
  }
  if (!started && view.bestDistance > 0) setCover(dungeon.name, '上次已通過 ' + money(view.bestDistance) + ' m。小隊正等你繼續行軍。', '繼續遠征　→', false);
  el('stones').textContent = money(view.stones);
  el('coins').textContent = money(view.coins);
  el('tickets').textContent = view.tickets;
  el('phase').title = view.cloudMessage || '';
  el('phase').textContent = view.cloudMessage && view.cloudWriter ? '本機暫存・待同步' : view.readOnly ? '另一分頁行軍中' : view.bagFull ? '背包已滿・暫停' : playing ? labels[view.phase] : started ? '已暫停' : '驛站整備';
  if (view.bagFull && !bagFullNoticed) notice('背包已滿（上限 ' + money(bagCapacity(view)) + ' 件），行軍暫停。到「隊員裝備」整理或擴充背包。');
  bagFullNoticed = Boolean(view.bagFull);
  maybeShowSellReport(view);
  if (!battleSkills) {
  if (!eliteTipSeen && dungeon.index === 0 && playing && view.enemy?.elite && view.enemy.windup > 0) {
    const tip = '精英正在蓄力。點隊員的「招式」，可施放已就緒的技能。';
    el('party-hint').textContent = tip;
    eliteTipSeen = true;
    try { localStorage.setItem(hintKey, 'yes'); } catch {}
  } else if (view.enemy?.elite && dungeon.index > 0) {
    el('party-hint').textContent = view.enemy.mechanic==='patrolCharge' ? '精英突襲前排，可在蓄力時打斷。' : dungeon.hint;
  } else if (!view.enemy?.elite) {
    const hint = view.stage === 2 && !eliteTipSeen
      ? '下一座精英路碑前，可保留一名隊員的招式，等敵人蓄力時施放。'
      : '「留招」先鎖住技能；切到「手動」後再點招式施放。';
    if (el('party-hint').textContent !== hint) el('party-hint').textContent = hint;
  }
  }
  const routeNode = currentMainNode(view);
  const goal = routeNode?.distance ?? view.nextMilestone;
  const start = routeNode ? mainNodeStart(view,routeNode) : goal - 100;
  const pack = view.enemy?.pack;
  if (pack && view.phase==='battle' && playing && !view.readOnly && !view.bagFull && !view.cloudMessage)
    el('phase').textContent = '剩餘 ' + (pack.others.length + 1) + '/' + pack.size + ' 隻';
  el('range').textContent = routeNode ? (routeNode.elitePatrol ? '精英 ' : '小關 ') + routeNode.code + ' · ' + difficultyFor(view.enemy?.difficulty || (view.enemy ? 'normal' : view.mainDifficulty)).label : '第 ' + view.stage + ' 路段';
  el('distance').textContent = money(view.distance);
  el('next').textContent = money(goal) + ' m';
  el('milestone-reward').textContent = routeNode && !routeNode.legacyCheckpoint ? '里程碑才給里程券' : '里程券 ×1';
  el('path-progress').value = Math.max(0,Math.min(100,100*(view.distance-start)/Math.max(1,goal-start)));
  el('enemy').hidden = !view.enemy || !started;
  if(partyV2) renderFieldEnemyPower(el('enemy-power'),started ? view.enemy : null,view.stage);
  const warning = Boolean(started && playing && !view.stationShelter && !view.sideRun &&
    view.phase === 'battle' && view.enemy?.windup > 0);
  if (warning !== petWarning) {
    petWarning = warning;
    document.dispatchEvent(new CustomEvent('sj:pet-windup',{detail:warning}));
  }
  if (view.enemy) {
    el('enemy').dataset.kind = view.enemy.elite ? 'elite' : 'patrol';
    el('enemy').classList.toggle('is-charging', view.enemy.windup > 0);
    el('enemy-name').textContent = view.enemy.name;
    el('enemy-tell').textContent = view.enemy.windup > 0 ? (view.enemy.tell || '重擊蓄力') + ' ' + view.enemy.windup.toFixed(1) + ' 秒' : view.enemy.elite ? '精英' : '巡獸';
    el('enemy-hp').max = view.enemy.maxHp;
    el('enemy-hp').value = view.enemy.hp;
    el('enemy-health-percent').textContent = Math.ceil(100 * Math.max(0,view.enemy.hp) / view.enemy.maxHp) + '%';
  }
  view.party.forEach((h,i) => {
    const row = el('squad').children[i];
    if (row.dataset.hero !== h.id) {
      row.dataset.hero = h.id;
      showCardPortrait(row.querySelector('img'), h.id);
      row.querySelector('h3').textContent = h.name;
    }
    row.querySelector('.unit-row').textContent = i<2 ? '前排' : '後排';
    row.querySelector('.unit-rarity').textContent = h.rarity;
    row.querySelector('.unit-level').textContent = 'Lv.' + h.level;
    const hp = row.querySelector('progress'); hp.max=h.maxHp; hp.value=h.hp;
    row.querySelector('.vital').textContent = Math.ceil(h.hp) + ' / ' + h.maxHp + ' HP';
    if(battleSkills)return;
    const hold = row.querySelector('.hold'), skill = row.querySelector('.skill');
    hold.textContent = h.hold ? '已留招' : '自動';
    hold.setAttribute('aria-pressed',String(h.hold));
    hold.setAttribute('aria-label',h.name + (h.hold ? '，恢復自動' : '，切換留招'));
    hold.disabled = view.readOnly;
    skill.textContent = h.cd > 0 ? h.skill + ' ' + Math.ceil(h.cd) + 's' : h.skill;
    skill.disabled = view.readOnly || !playing || view.phase!=='battle' || h.hp<=0 || h.cd>0;
  });
  battleSkills?.update(view,playing && !view.sideRun);
  if(lastEventSeq!==null && started && !view.readOnly){
    for (const e of view.events || []) {
      if(e.seq<=lastEventSeq)continue;
      if(e.type==='worldComplete') notice(e.text,el('panel').open ? el('panel') : document.body);
      if(e.type!=='victory')continue;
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
  el('pause').disabled = !started || !playing || view.readOnly || Boolean(view.sideRun) || view.phase==='defeat';
  el('pause').setAttribute('aria-pressed',String(started&&!playing));
  const inDungeon=Boolean(view.sideRun) || ['battle','turn'].includes(view.materialRun?.status);
  el('retreat-station').disabled=view.readOnly || inDungeon || view.storageFailure;
  el('station-prep').hidden=!view.stationShelter;
  el('station-resume').disabled=view.readOnly || inDungeon;
  el('station-prep-copy').textContent=view.stationShelter==='battle'
    ? '本小關暫停，里程和敵我血量保留。可以養成、換裝和調整隊伍。'
    : view.stationShelter==='defeat' ? '先整備，準備好了再重挑目前小關。' : '遠征暫停，里程與小隊狀態保留。';
  if (view.stationShelter) {
    el('phase').textContent='驛站整備';
    setCover('驛站整備',el('station-prep-copy').textContent,'繼續遠征　→',true);
  }
  else if (view.phase==='defeat') setCover('小隊退回路碑','已通過 '+money(view.bestDistance)+' m。可以調整編隊，再挑戰這段山路。','重整出發　→',true);
  else if (started&&!playing) setCover('遠征暫停','小隊在目前位置待命。','繼續行軍　→',true);
  else if (started) el('cover').hidden = true;
  if (view.sideRun) setCover('副本進行中','野外小隊在這裡等候。可回到副本，或在副本內選擇撤離。','回到副本　→',true);
  if (view.storageFailure) setCover('儲存空間暫時無法使用','請確認瀏覽器可儲存資料，再重新整理。','重新整理',true);
  el('start').disabled = view.readOnly;
  paintControlBlock(view);
  if (dialogMode && el('panel').open && !el('card-viewer')?.open) {
    if(dialogMode==='expeditions'){showExpeditions(el('panel-body'),view);return;}
    if(dialogMode==='material'){showMaterialExpeditions(el('panel-body'),view,act);return;}
    if(dialogMode==='training'){
      if(!trainer)trainer=mountTraining(el('panel-body'),view,trainee,session);
      else trainer.update(view);
      return;
    }
    if (dialogMode==='shop') {
      const signature=JSON.stringify([dialogMode,view.readOnly,view.stones,selectedPack,receipt]);
      if (signature!==dialogSignature) {
        drawDialog(view);
        dialogSignature=signature;
      } else if (view.coins !== shopCoins) {
        refreshExchange?.(view);
      }
      shopCoins=view.coins;
      return;
    }
    if (Object.hasOwn(pools,dialogMode)) {
      const now=Date.now();
      if (now<activeWeek.start || now>=activeWeek.end) {
        activeWeek=recruitWeek(now);
        permanentShowcase=activeWeek.permanent[0];
        if (!activeWeek.targets.some(h=>h.id===featuredTarget)) featuredTarget=activeWeek.targets[0].id;
      }
      const signature=JSON.stringify([dialogMode,dialogMode==='weapon' ? null : activeWeek.id,featuredTarget,permanentShowcase,view.readOnly,view.stones,view.tickets,drawCurrency,
        view.featuredGuaranteed,view.recruitMileage,view.bannerHistory?.[dialogMode]]);
      if (signature!==dialogSignature) {
        drawDialog(view);
        dialogSignature=signature;
        document.dispatchEvent(new Event('recruit-wallet-change'));
      }
      return;
    }
    const inventory = dialogMode==='armory'?JSON.stringify([view.weaponCounts,view.equippedWeapons,view.gearCounts,view.equippedGear,view.gearKitClaimed,armoryHero,view.bagSettings,bagCapacity(view),view.bagFull,view.phase]):'';
    const detailState=dialogMode==='roster'&&detailOpen?JSON.stringify([view.recruitCopies?.[inspectId],view.equippedWeapons,view.equippedGear,view.weaponCounts,view.gearCounts,view.training?.[inspectId],view.coins,view.sideRun?.status,view.materialRun?.status,rosterQuickReceipt]):'';
    const powerState=partyV2&&dialogMode==='roster'?JSON.stringify([view.recruitCopies,view.equippedWeapons,view.equippedGear,view.weaponCounts,view.gearCounts]):'';
    const signature = dialogMode === 'story'
      ? [dialogMode, lastChapter, readingPart, readingChapter].join('|')
      : [dialogMode,slot,inspectId,detailOpen,detailState,powerState,rosterQuickReceipt?.teamMessage,sort,showUnowned,inventory,dialogMode==='daily'?[dailyRewardDay(),view.dailyRewards?.count,view.coins]:'',dialogMode==='roster'?view.party.map(h=>h.level):'',view.party.map(h=>h.id),view.owned,view.phase,view.tickets,view.readOnly,view.rates.xpPerHour,view.offline?.seconds,view.stones,selectedPack,receipt,view.stage,view.mainNodeIndex,view.mainDifficulty,view.pendingMainDifficulty,view.bestDistance].join('|');
    if (signature !== dialogSignature) {
      drawDialog(view);
      dialogSignature = dialogMode === 'story' ? [dialogMode, lastChapter, readingPart, readingChapter].join('|') : signature;
    }
  }
}

const help = '<div class="copy"><p>按「開始遠征」後，小隊會自動走向路碑並與巡獸交戰。首次清除每 100 m 里程碑，可得 1 張里程券；主線共十部，每部有 50 個戰鬥關卡。主線手記按里程解鎖，節數另計。</p><p>四人會自動普攻。點「招式」可施放兩個小招與大招，首次通過 200 m 解鎖自動施放，也能在各隊員的招式頁切換自動、留招、手動。銅角遺衛蓄力時，可從隊員的「招式」選擇已就緒的技能。</p><p>行軍中或敗退時可換入同排隊員。擊敗敵人自動升級，離開後的收益依最後通過的路段計算。</p></div>';
function drawStory(container) {
  const progress = storyProgress;
  const part = progress.parts.find(item => item.id === (readingPart || progress.currentPartId));
  const chapter = part.chapters.find(entry => entry.id === readingChapter) || part.chapters.at(-1);
  readingPart = part.id;
  readingChapter = chapter.id;
  const node = (tag, content, className) => {
    const element = document.createElement(tag);
    if (content) element.textContent = content;
    if (className) element.className = className;
    return element;
  };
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
  header.append(node('small', storyVolumes[part.id]), node('h3', part.title));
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
  const picture = chapter.art || (part.id === 'part-2'
    ? {src:'assets/runtime/pic/story/part-2.webp', alt:'夜裡的空渡口，對岸還亮著微光。'}
    : part.id === 'part-3' && chapter.at === 4500
      ? {src:'assets/runtime/pic/story/part-3.webp', alt:'拂曉時藥船留在碼頭，兩岸以星鏡互相傳訊。'}
      : null);
  if (picture) {
    const image = node('img', '', 'story-art');
    image.loading = 'lazy';
    image.alt = picture.alt;
    image.addEventListener('error', () => image.remove(), {once:true});
    image.src = picture.src;
    article.append(image);
  }
  const quote = node('blockquote', '「' + chapter.line + '」');
  quote.append(node('cite', chapter.speaker));
  article.append(node('small', money(chapter.at) + ' m'), node('h3', chapter.title), node('p', chapter.body), quote);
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
      ? '擊敗' + getWorldDungeon({...session.snapshot(), stage:next.at / 100}).bossName
      : '通過路碑';
    goal = (next.partId === progress.currentPartId ? '下一節' : storyVolumes[next.partId] + '開篇') +
      ' · ' + money(next.at) + ' m　' + destination + '後解鎖。';
  }
  container.replaceChildren(volumes, header, switcher, article, pagination, node('p', goal, 'story-goal'));
}

function dockPoolControls(body,view) {
  const order=el('pool-order');
  const pool=dialogMode;
  const info=getBannerInfo(pool,activeWeek.start,featuredTarget);
  const controls=body.querySelector(pool==='draw'?'.drawer-controls':'.ars-actions');
  const context=document.createElement('p');
  context.className='pool-order-context';
  context.textContent=pools[pool]+(info?' · '+info.featured.name:'')+'　持有 '+money(view.stones??0)+' 星石';
  const actions=document.createElement('div');
  actions.className='pool-order-buttons';
  const starButtons=[...controls.querySelectorAll('[data-stone-draw],[data-banner-kind]')];
  if (pool==='draw') {
    const tabs=document.createElement('div');
    tabs.className='pool-currency';
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','選擇常駐招募資源');
    for (const [id,label,amount] of [['ticket','里程券',view.tickets??0],['stone','星石',view.stones??0]]) {
      const tab=document.createElement('button');
      tab.type='button';
      tab.dataset.poolCurrency=id;
      tab.setAttribute('aria-pressed',String(drawCurrency===id));
      tab.textContent=label+' · '+money(amount);
      tabs.append(tab);
    }
    context.textContent='常駐招募 · 不會自動改扣其他資源';
    if (drawCurrency==='ticket') {
      for (const count of [1,10]) {
        const button=document.createElement('button');
        button.type='button';
        button.dataset.ticketDraw=String(count);
        button.dataset.weekId=activeWeek.id;
        button.disabled=view.readOnly || (view.tickets??0)<count;
        button.innerHTML='<strong>'+(count===1?'單抽':'十連')+'</strong><small>'+count+' 張里程券</small>';
        actions.append(button);
      }
      controls.remove();
      order.replaceChildren(context,tabs,actions);
      order.hidden=false;
      return;
    }
    for (const button of starButtons) button.dataset.weekId=activeWeek.id;
    order.replaceChildren(context,tabs,actions);
  }
  for (const [index,button] of starButtons.entries()) {
    const count=index===0?1:10;
    const label=document.createElement('strong');
    label.textContent=count===1?'單抽':'十連';
    const cost=document.createElement('small');
    cost.textContent=money(count*(info?.price??STONES_PER_DRAW))+' 星石';
    button.replaceChildren(label,cost);
    actions.append(button);
  }
  if (!controls.childElementCount) controls.remove();
  if (pool!=='draw') order.replaceChildren(context,actions);
  order.hidden=false;
}

function drawDialog(v) {
  const b = el('panel-body');
  el('pool-order').hidden=true;
  el('pool-order').replaceChildren();
  if(dialogMode==='daily'){b.innerHTML=renderDailyRewards(v);return;}
  if (dialogMode === 'station') return;
  if (dialogMode === 'archive') { if (!b.firstElementChild || b.dataset.content !== 'archive') { b.replaceChildren(); mountHeroGuide(b,guideHeroId); b.dataset.content='archive'; } return; }
  delete b.dataset.content;
  if (dialogMode === 'armory') { b.innerHTML = renderArmory(v,armoryHero); return; }
  if (['weapon','featured'].includes(dialogMode)) {
    b.innerHTML=poolTabs(dialogMode)+renderBannerPanel(v,dialogMode,activeWeek.start,featuredTarget,result?.context.pool!==dialogMode);
    if (result?.context.pool===dialogMode) {
      b.querySelector('.ars-history')?.remove();
      mountSummonResults(b,result.cards,result.context);
    } else dockPoolControls(b,v);
    return;
  }
  if (dialogMode === 'shop') {
    b.innerHTML = renderShop(v, selectedPack, receipt);
    refreshExchange = mountCoinExchange(b,session,quote => {
      act('exchangeCoins',quote);
      b.scrollTop=0;
      b.querySelector('.shop-receipt')?.focus({preventScroll:true});
    });
    return;
  }
  if (dialogMode === 'history') {
    const history = v.drawHistory || [];
    b.innerHTML = '<p class="copy">最近 50 次角色招募，由新到舊排列。</p>' +
      (history.length ? '<ol class="wish-history">' + history.map(entry => {
        const hero = ROSTER.find(h=>h.id===entry.id);
        if (!hero) return '';
        return '<li><b>' + hero.rarity + '　' + hero.name + '</b><small>' + (entry.currency==='ticket'?'里程券':entry.currency==='featured'?'限定角色 · 星石':'星石') +
          ' · ' + (entry.duplicate?duplicateGoldLabel(entry):'首次招募') + '</small><button type="button" aria-haspopup="dialog" data-view-art="'+hero.id+'" aria-label="看'+hero.name+'大圖">看大圖</button></li>';
      }).join('') + '</ol>' : '<p class="copy">尚無角色招募紀錄。</p>') +
      renderBannerHistory(v,'weapon') + '<button class="quiet" data-open="return-pool">返回卡池</button>'; return;
  }
  if (dialogMode === 'story') { drawStory(b); return; }
  if (dialogMode === 'maps') { showWorldRoute(b,v,dev); return; }
  if(dialogMode==='help'){b.innerHTML=help;return;}
  if(dialogMode==='camp'){
    const o=v.offline ?? v.lastOffline;
    b.innerHTML='<div class="copy"><p>已通過 <strong>'+money(v.bestDistance)+' m</strong>。每人每小時基礎 <strong>'+v.rates.xpPerHour+' 經驗</strong>，隊伍累積 <strong>'+v.rates.coinsPerHour+' 金幣</strong>。最多存滿 12 小時。</p>'+
    (o?'<p>上次離線 '+timeAway(o.awaySeconds ?? o.seconds)+'，計入 '+timeAway(o.seconds)+(o.capped ? '（已達 12 小時上限）' : '')+'。全隊 +'+money(o.coins)+' 金幣，已入帳。</p>'+o.heroes.map(h=>'<p>'+h.name+'　Lv.'+h.from+' → '+h.to+'　經驗 +'+(h.xpGained??o.xpPerHero)+(h.xpNext===0?'（滿級）':'（'+h.xp+'/'+h.xpNext+'）')+'</p>').join(''):'<p>'+(v.bestDistance?'下次回到遊戲時，會在這裡列出離隊期間的成長。':'通過第一座路碑後解鎖離線養成。')+'</p>')+'</div>';return;
  }
  if(dialogMode==='roster'){

    const locked = v.readOnly || v.phase === 'battle';
    let recommendation = '<button class="quiet" data-auto-preview '+(locked?'disabled':'')+'><span class="roster-auto-label">自動編隊</span></button>';
    if (formationPreview?.ok) {
      const plan = formationPreview;
      const obsolete = locked || plan.stage !== v.stage || plan.phase !== v.phase;
      recommendation = '<section class="formation-preview"><h3 tabindex="-1">迎戰'+plan.dungeon.bossName+'</h3><p>預覽期間小隊暫停行軍。</p><p>'+plan.dungeon.hint+'</p><ol>'+
        plan.slots.map((h,i)=>'<li><img src="'+art(h.id)+'" alt=""><small>'+(i<2?'前排':'後排')+(i%2+1)+' · '+h.rarity+' · Lv.'+h.level+'</small><strong>'+h.name+'</strong><span>'+h.reason+'</span></li>').join('')+
        '</ol><p>'+(obsolete?'戰況已變，請重新檢視推薦。':plan.same?'目前已是推薦陣容。':'確認後會換入推薦隊員。')+'</p>'+
        '<button data-auto-apply '+(obsolete||plan.same?'disabled':'')+'>確認套用</button> <button class="quiet" data-auto-cancel>取消預覽</button></section>';
    }
    if(partyV2 && !formationPreview?.ok){
      const markup=renderRoster(v,slot,recommendation,sort,inspectId,showUnowned,false,[],true);
      const roster=b.querySelector(':scope>.sj-roster');
      const scroll=b.scrollTop;
      if(!roster) b.innerHTML=markup;
      else if(lastRosterMarkup!==markup) roster.outerHTML=markup;
      lastRosterMarkup=markup;
      b.scrollTop=scroll;
      if(rosterQuickReceipt?.teamMessage && b.querySelector('[data-team-receipt]')) b.querySelector('[data-team-receipt]').textContent=rosterQuickReceipt.teamMessage;
      renderPartyOverlay(b,v);
      return;
    }
    const expanded=b.querySelector('.hero-detail')?.dataset.inspected===inspectId?
      [...b.querySelectorAll('[data-detail-fold][open]')].map(d=>d.dataset.detailFold):[];
    b.innerHTML=formationPreview?.ok?recommendation:renderRoster(v,slot,recommendation,sort,inspectId,showUnowned,detailOpen,expanded);
    if(rosterQuickReceipt?.teamMessage && b.querySelector('[data-team-receipt]')) b.querySelector('[data-team-receipt]').textContent=rosterQuickReceipt.teamMessage;
    const quickNote=b.querySelector('[data-quick-receipt]');
    if(quickNote && rosterQuickReceipt?.id===inspectId) quickNote.textContent=rosterQuickReceipt.message;
    return;
  }
  const regular = ROSTER.filter(h=>!h.limitedOnly && Object.hasOwn(DRAW_RATES,h.rarity));
  const top = regular.filter(h=>h.rarity==='UR');
  const odds = Object.entries(DRAW_RATES).map(([rarity, rate]) => {
    const candidates = regular.filter(h=>h.rarity===rarity);
    const split=rarity==='UR' ? '本週雙主打機率提升' : '每位 '+(rate/candidates.length).toLocaleString('zh-TW',{maximumFractionDigits:3})+'%';
    return '<li><b>' + rarity + '　' + rate + '%</b><small>'+split+'</small><div>' +
      candidates.map(h => '<button class="source-link" data-hero-guide="'+h.id+'">'+h.name+(rarity==='UR'?' '+rate*urShare(activeWeek,h.id)/100+'%':'')+' ↗</button>').join('、') + '</div></li>';
  }).join('');
  b.innerHTML = poolTabs('draw')+renderPermanentOverview(v,permanentShowcase,!result,top,activeWeek) +
    '<details class="pool-odds"><summary>全部角色、機率與保底規則</summary><ul>'+odds+'</ul><p>單抽與十連每抽都依上列機率，沒有 10 抽保底。第 100 抽必得上述常駐 UR 之一。未滿突的重複角色累計突破並另得 20 金幣；已滿突只折算金幣：'+Object.entries(MAX_DUPLICATE_GOLD).map(([rank,gold])=>rank+' '+gold).join('、')+'。</p></details>' +
    renderStoneDraw(v) +
    '<button class="source-link" data-open="history">招募紀錄 ↗</button>';
  if (result?.context.pool==='draw') mountSummonResults(b,result.cards,result.context);
  else dockPoolControls(b,v);
}

function resumeMarch() {
  const view=session.snapshot();
  if(view.storageFailure){location.reload();return;}
  if(view.readOnly)return;
  if(view.sideRun){openPanel('expeditions');return;}
  if(view.stationShelter && !act('resumeStation')?.ok)return;
  if(session.snapshot().phase==='defeat' && !act('retry')?.ok)return;
  if(dialogMode==='station')el('panel').close();
  started=true;playing=true;lastFrame=performance.now();paint(session.snapshot());
}
let lastRosterMarkup='';
function closePartyOverlay(restore=false){
  const modal=el('hero-detail-modal');
  if(modal?.open)modal.close();
  detailOpen=false;
  if(restore && dialogMode==='roster'){
    const body=el('panel-body');
    body.scrollTop=rosterScroll;
    const card=body.querySelector('[data-inspect="'+inspectId+'"]');
    card?.focus({preventScroll:true});
    card?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
}
function renderRole07State(modal,state={},restoreScroll=false){
  const page=modal.querySelector('.role07');
  if(!page)return;
  const tabs=[...page.querySelectorAll('[data-role-tab]')];
  const tab=tabs.find(b=>b.dataset.roleTab===state.tab)?.dataset.roleTab ?? 'info';
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.roleTab===tab));
  for(const p of page.querySelectorAll('[data-role-tab-panel]'))p.hidden=p.dataset.roleTabPanel!==tab;
  const skills=[...page.querySelectorAll('[data-role-skill]')];
  const chosen=skills.find(b=>b.dataset.roleSkill===state.skill);
  for(const b of skills)b.setAttribute('aria-pressed',String(b===chosen));
  page.querySelector('[data-role-skill-name-readout]').textContent=chosen?.dataset.roleSkillName ?? '';
  const slotControls=[...page.querySelectorAll('[data-role-gear-pick]')];
  const selected=slotControls.find(b=>b.dataset.roleGearPick===state.slot)||slotControls.find(b=>b.getAttribute('aria-pressed')==='true');
  for(const b of slotControls){
    b.setAttribute('aria-pressed',String(b===selected));
    b.closest('li').classList.toggle('is-selected',b===selected);
  }
  const rail=page.querySelector('[data-role-gear-row]');
  if(rail&&restoreScroll&&Number.isFinite(state.scroll))rail.scrollLeft=state.scroll;
}
function captureRole07(modal) {
  return {
    tab:modal.querySelector('[data-role-tab][aria-pressed="true"]')?.dataset.roleTab,
    skill:modal.querySelector('[data-role-skill][aria-pressed="true"]')?.dataset.roleSkill,
    slot:modal.querySelector('[data-role-gear-pick][aria-pressed="true"]')?.dataset.roleGearPick,
    scroll:modal.querySelector('[data-role-gear-row]')?.scrollLeft
  };
}
function bindHeroSwipe(modal,body){
  let start;
  modal.addEventListener('touchstart',event=>{
    const target=event.target;
    start=null;
    if (event.touches.length!==1 || !target.closest('.role07-stage') ||
        target.closest('button:not(.role07-art),a,input,select,textarea,summary')) return;
    const touch=event.touches[0];
    start={id:touch.identifier,x:touch.clientX,y:touch.clientY,hero:inspectId};
  },{passive:true});
  modal.addEventListener('touchmove',event=>{
    if (!start) return;
    const touch=event.touches[0];
    const dx=Math.abs(touch.clientX-start.x),dy=Math.abs(touch.clientY-start.y);
    if (event.touches.length!==1 || touch.identifier!==start.id || dy>Math.max(12,dx)) {
      start=null;
    } else if (dx>12 && dx>1.5*dy && event.cancelable) {
      event.preventDefault();
    }
  },{passive:false});
  modal.addEventListener('touchcancel',()=>{start=null;},{passive:true});
  modal.addEventListener('touchend',event=>{
    const origin=start;
    start=null;
    if (!origin || event.touches.length || !modal.open || origin.hero!==inspectId) return;
    const touch=event.changedTouches[0];
    if (touch.identifier!==origin.id) return;
    const dx=touch.clientX-origin.x,dy=touch.clientY-origin.y;
    if (Math.abs(dx)<12 || Math.abs(dx)<Math.abs(dy)*1.5) return;
    // Suppress the picture button's compatibility click even on the first or last card.
    if (event.cancelable) event.preventDefault();
    if (Math.abs(dx)<48) return;
    const cards=[...body.querySelectorAll('.sj-roster .atlas-grid [data-inspect]')];
    const index=cards.findIndex(card=>card.dataset.inspect===origin.hero);
    const next=cards[index+(dx<0?1:-1)];
    if (index<0 || !next) return;
    inspectId=next.dataset.inspect;
    rosterQuickReceipt=null;
    paint(session.snapshot());
    modal.scrollTop=0;
    modal.querySelector('#hero-detail-title')?.focus({preventScroll:true});
  },{passive:false});
}
function renderPartyOverlay(body,v){
  let modal=el('hero-detail-modal');
  if(!modal){
    modal=document.createElement('dialog');
    modal.id='hero-detail-modal';
    modal.setAttribute('aria-labelledby','hero-detail-title');
    if(role07)bindHeroSwipe(modal,body);
    modal.addEventListener('cancel',event=>{
      event.preventDefault();
      closePartyOverlay(true);
    });
    modal.addEventListener('click',event=>{
      const b=event.target.closest('[data-role-tab],[data-role-skill],[data-role-gear-pick]');
      if(!b)return;
      const state=captureRole07(modal);
      renderRole07State(modal,{...state,tab:b.dataset.roleTab??state.tab,skill:b.dataset.roleSkill??state.skill,slot:b.dataset.roleGearPick??state.slot});
    });
    modal.addEventListener('scroll',event=>{
      const rail=event.target;
      if(!rail.hasAttribute?.('data-role-gear-row'))return;
      const hint=modal.querySelector('[data-role-gear-hint]');
      if(hint)hint.textContent=rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-2?'‹　右滑返回':'左滑看更多　›';
    },true);
    body.append(modal);
  }
  if(!detailOpen){if(modal.open)modal.close();return;}
  const expanded=modal.querySelector('.hero-detail')?.dataset.inspected===inspectId?
    [...modal.querySelectorAll('[data-detail-fold][open]')].map(d=>d.dataset.detailFold):[];
  const next=renderHeroOverlay(v,inspectId,expanded,role07,slot);
  const dirty=modal._rendered!==next || modal._receipt!==rosterQuickReceipt;
  if(dirty){
    const focused=modal.contains(document.activeElement)?document.activeElement:null;
    const focusKey=focused?.closest('[data-detail-fold]')?.dataset.detailFold;
    const action=['data-close-hero-detail','data-quick-train','data-quick-single','data-quick-gear'].find(key=>focused?.hasAttribute(key));
    const scroll=modal.scrollTop;
    const r07State=modal.open&&modal.querySelector('.role07')?.dataset.inspected===inspectId?captureRole07(modal):{};
    modal.innerHTML=next;
    if(role07)renderRole07State(modal,r07State,true);
    modal._rendered=next;
    modal._receipt=rosterQuickReceipt;
    if(rosterQuickReceipt?.id===inspectId)modal.querySelector('[data-quick-receipt]').textContent=rosterQuickReceipt.message;
    if(modal.open){
      modal.scrollTop=scroll;
      const control=action?modal.querySelector('['+action+']'):focusKey?modal.querySelector('[data-detail-fold="'+focusKey+'"] > summary'):null;
      if(focused)(control&&!control.disabled?control:el('hero-detail-title'))?.focus({preventScroll:true});
    }
  }
  if(!modal.open){
    modal.showModal();
    modal.scrollTop=0;
    el('hero-detail-title')?.focus({preventScroll:true});
  }
}
function openPanel(type,heroId=null){
  result=null;
  rosterQuickReceipt=null;
  closePartyOverlay();
  el('pool-order').hidden=true;
  el('pool-order').replaceChildren();
  if(type==='station')void syncDevice();
  if(type==='return-pool')type=chosenPool;
  if(type==='limited')type='weapon';
  if(Object.hasOwn(pools,type))chosenPool=type;
  trainer=null;
  const titles={daily:'每日補給',expeditions:'獨立副本',material:'素材副本',training:'隊員養成',armory:'隊員裝備',weapon:'武器池',featured:'限定角色',station:'驛站',roster:'調整編隊',draw:'星圖招募',camp:'離線養成',help:'操作說明', story:'主線手記', maps:'遠征地圖', shop:'星石商城', history:'招募紀錄', archive:'角色圖鑑'};
  if(!session)return;
  if (type === 'draw') drawCurrency = (session.snapshot().tickets ?? 0) > 0 ? 'ticket' : 'stone';
  if (type === 'story') { readingPart = ''; readingChapter = ''; }
  formationPreview=null;
  guideHeroId=heroId;
  delete el('panel-body').dataset.content;
  refreshExchange=null;
  dialogMode=type; dialogSignature=''; selectedPack=null; receipt='';
  el('panel-body').scrollTop=0;
  el('panel-body').hidden = type === 'station';
  el('station-menu').hidden = type !== 'station';
  el('panel').dataset.screen = type;
  el('panel-title').textContent=titles[type];
  if(!el('panel').open)el('panel').showModal();
  paint(session.snapshot());
}
let nextRepeatAt=0;
function recruitContext(type,payload,now) {
  const pool=type==='bannerDraw'?payload.kind:'draw';
  const info=getBannerInfo(pool,now,payload.targetId);
  const ticketDraw=type==='draw';
  const context={
    pool, cues:music.cues,
    title:pools[pool]+(info?' · '+info.featured.name:''),
    quote(){
      const view=session.snapshot();
      return {balance:view.stones??0,tickets:view.tickets??0,ticketDraw,price:info?.price??STONES_PER_DRAW,
        readOnly:view.readOnly,expired:pool==='draw' ? recruitWeek().id!==payload.weekId : getBannerInfo(pool,Date.now(),payload.targetId)?.id!==info?.id};
    },
    repeat(count){
      if ((count!==1 && count!==10) || result?.context!==context || dialogMode!==pool || !el('panel').open) return;
      if (performance.now()<nextRepeatAt) return;
      nextRepeatAt=performance.now()+500;
      if (pool==='draw') return act(type,{...payload,count});
      return act('bannerDraw',{...payload,count});
    }
  };
  return context;
}
function act(type,payload={}){
  if(!session)return;
  if(session.snapshot().sideRun && ['hold','skillMode','cast','skipElite','visitDungeon','retry'].includes(type)) {notice('請先返回副本或撤離');return;}
  const now=Date.now();
  const r=session.command(type,payload);
  const drawn=r.ok && ['draw','stoneDraw','bannerDraw'].includes(type);
  if (drawn) {
    result={cards:r.results??[r],context:recruitContext(type,payload,now)};
    dialogSignature='';
  }
  const shopAction=type==='topUp' || type==='exchangeCoins';
  if (shopAction) { selectedPack=null; receipt={type,ok:r.ok,message:r.message}; dialogSignature=''; }
  if(type==='bannerDraw'||type==='equipWeapon')dialogSignature='';
  if (type==='visitDungeon' && r.ok) { started=true; playing=true; el('panel').close(); }
  if(type==='skipElite'&&r.ok){started=true;playing=true;el('panel').close();}
  paint(session.snapshot());
  const panelOpen=el('panel').open;
  const localSide=panelOpen && dialogMode==='expeditions' && type.startsWith('side') && (!r.ok || type==='sideReset')
    && showSideOutcome(el('panel-body'),r,type==='sideReset'&&r.ok?'副本次數已重置':undefined);
  const localMaterial=panelOpen && dialogMode==='material' && type.startsWith('material')
    && !!el('panel-body').querySelector('.mat-feedback[role="status"]')
    && (!r.ok || ['materialSweep','materialSweepAll','materialReset','materialExchange'].includes(type));
  const localShop=panelOpen && dialogMode==='shop' && shopAction
    && !!el('panel-body').querySelector('.shop-receipt[role="status"]');
  if (!localSide && !localMaterial && !localShop) {
    const scope=panelOpen && (dialogMode==='armory' || (type==='sideSweep' && r.ok && dialogMode==='expeditions')) ? el('panel') : document.body;
    notice(r.message,scope);
  }
  if (drawn) {
    el('panel-body').scrollTop=0;
    showSummonReveal(r,el('panel'),result.context);
  }
  return r;
}
document.addEventListener('click',async event=>{
  const btn=event.target.closest('button');if(!btn||btn.disabled||!session)return;
  if(btn.hasAttribute('data-sell-report-ok')||btn.hasAttribute('data-sell-report-armory')){
    el('sell-report').close();
    act('dismissSellReport');
    if(btn.hasAttribute('data-sell-report-armory'))openPanel('armory');
    return;
  }
  if(btn.dataset.viewArt) {
    openCardViewer(ROSTER.find(hero => hero.id === btn.dataset.viewArt), btn);
    if(btn.classList.contains('role07-art')){
      const x=el('card-viewer')?.querySelector('[data-art-close]');
      if(x){x.textContent='×';x.setAttribute('aria-label','關閉大圖');x.classList.add('role07-viewer-x');}
    }
  }
  else if(btn.dataset.sideReset) {
    const quote={type:btn.dataset.sideReset,resets:Number(btn.dataset.resets),day:Number(el('panel-body').dataset.sideDay)};
    if (event.detail>1) return;
    const subject=btn.closest('#side-region-detail')?.querySelector('.side-region-title')?.textContent || '目前副本';
    const balance=session.snapshot().stones;
    const accepted=await confirmSpend({title:'重置副本次數？',subject,outcome:'補回本關 5 次挑戰。',
      cost:DUNGEON_RESET_PRICE,balance,currency:'星石',action:'確認重置',trigger:btn});
    if(accepted && dialogMode==='expeditions' && el('panel').open) {
      if(session.snapshot().stones!==balance){
        if(!showSideOutcome(el('panel-body'),{tone:'warning',message:'星石餘額已變動，請重新確認。'},'請重新確認重置'))
          notice('星石餘額已變動，請重新確認。');
        return;
      }
      act('sideReset',quote);
    }
  }
  else if(btn.dataset.sideSweep) act('sideSweep',{type:btn.dataset.sideSweep,count:Number(btn.dataset.count),difficulty:el('panel-body').dataset.sideDifficulty,day:Number(el('panel-body').dataset.sideDay)});
  else if(btn.dataset.sideStart) act('sideStart',{type:btn.dataset.sideStart,difficulty:el('panel-body').dataset.sideDifficulty,day:Number(el('panel-body').dataset.sideDay)});
  else if(btn.dataset.sideCast) act('sideCast',{slot:Number(btn.dataset.sideSlot),skillId:btn.dataset.sideCast});
  else if(btn.dataset.sideRoute) act('sideRoute',{route:btn.dataset.sideRoute});
  else if(btn.hasAttribute('data-side-leave')) {act('sideLeave');if(!session.snapshot().sideRun)el('panel').close();}
  else if(btn.hasAttribute('data-claim-daily')) act('claimDaily');
  else if(btn.hasAttribute('data-gear-kit')) act('claimGearKit');
  else if(btn.dataset.equipGear) act('equipGear',{gearId:btn.dataset.equipGear,heroId:btn.closest('[data-armory-row]').querySelector('[data-equip-hero]').value});
  else if (btn.dataset.storyPart || btn.dataset.storyChapter) {
    if (btn.dataset.storyPart) { readingPart = btn.dataset.storyPart; readingChapter = ''; }
    else readingChapter = btn.dataset.storyChapter;
    paint(session.snapshot());
    el('panel-body').querySelector(btn.dataset.storyPart ? '[aria-pressed="true"]' : '[data-story-select]').focus({preventScroll:true});
  } else if(btn.dataset.open){if(btn.dataset.trainee)trainee=btn.dataset.trainee;openPanel(btn.dataset.open);}
  else if(btn.dataset.inspect){
    rosterQuickReceipt=null;
    if (partyV2) rosterScroll=el('panel-body').scrollTop;
    inspectId=btn.dataset.inspect;detailOpen=true;
    paint(session.snapshot());
    if (partyV2) return;
    const detail=el('panel-body').querySelector('#hero-detail-title');
    detail?.focus({preventScroll:true});
    detail?.closest('.hero-detail')?.scrollIntoView({block:'start'});
  }
  else if (btn.hasAttribute('data-train-team') && dialogMode==='roster') {
    const quote=await planTraining(session.snapshot(),null,btn);
    if(!quote || dialogMode!=='roster' || !el('panel').open)return;
    const outcome=session.command('trainTeam',quote);
    rosterQuickReceipt={teamMessage:outcome.message};
    paint(session.snapshot());
    el('panel-body').querySelector('[data-train-team]')?.focus({preventScroll:true});
  }
  else if (btn.dataset.quickTrain || btn.dataset.quickSingle || btn.dataset.quickGear) {
    const single=Boolean(btn.dataset.quickSingle);
    const id=btn.dataset.quickSingle || btn.dataset.quickTrain || btn.dataset.quickGear;
    const view=session.snapshot();
    if (dialogMode!=='roster' || !detailOpen || id!==inspectId || !view.owned.includes(id) ||
        view.readOnly || view.phase==='battle' || view.sideRun?.status==='battle' || view.materialRun?.status==='battle') return;
    let result;
    if (single || btn.dataset.quickTrain) {
      const quote=single ? await planTraining(view,id,btn) : getMaxTrainingQuote(view,id);
      if (!quote?.ok || !(quote.canTrain || quote.exchangeStones)) return;
      const accepted=single || await confirmSpend({title:'確認一鍵升級？',subject:quote.name,
        outcome:'升至 Lv. '+money(quote.targetLevel),cost:quote.cost,balance:view.coins,
        currency:'金幣',action:'確認養成',trigger:btn});
      if(!accepted || dialogMode!=='roster' || !el('panel').open || !detailOpen || inspectId!==id)return;
      const updated=session.snapshot();
      if(updated.sideRun?.status==='battle' || updated.materialRun?.status==='battle')return;
      result=session.command(single?'trainTarget':'trainMax',quote);
    } else {
      result=session.command('autoEquip',{heroIds:[id]});
    }
    rosterQuickReceipt={id,message:result.message};
    paint(session.snapshot());
    const selector=single?'[data-quick-single]':btn.dataset.quickTrain?'[data-quick-train]':'[data-quick-gear]';
    const fresh=el('panel-body').querySelector(selector);
    (fresh&&!fresh.disabled?fresh:el('hero-detail-title'))?.focus({preventScroll:true});
  }
  else if(btn.hasAttribute('data-close-hero-detail')){
    if(partyV2){closePartyOverlay(true);return;}
    detailOpen=false;
    paint(session.snapshot());
    const card=el('panel-body').querySelector('[data-inspect="'+inspectId+'"]');
    card?.focus({preventScroll:true});
    card?.scrollIntoView({block:'nearest'});
  }
  else if(dialogMode==='draw' && btn.dataset.permanentShowcase){
    result=null;
    permanentShowcase=btn.dataset.permanentShowcase;
    paint(session.snapshot());
    el('panel-body').querySelector('[data-permanent-showcase="'+permanentShowcase+'"]')?.focus({preventScroll:true});
  }
  else if(btn.dataset.featuredTarget){
    if (!getBannerInfo('featured',Date.now(),btn.dataset.featuredTarget)) return;
    result=null;
    featuredTarget=btn.dataset.featuredTarget;
    try { localStorage.setItem(targetKey,featuredTarget); } catch {}
    paint(session.snapshot());
    el('panel-body').querySelector('[data-featured-target="'+featuredTarget+'"]')?.focus({preventScroll:true});
  }
  else if(btn.dataset.bannerKind)act('bannerDraw',{kind:btn.dataset.bannerKind,count:Number(btn.dataset.bannerCount),bannerId:btn.dataset.bannerId,
    ...(btn.dataset.bannerKind==='featured' ? {targetId:btn.dataset.targetId} : {})});
  else if(btn.dataset.autoEquip){
    const ids = btn.dataset.autoEquip === 'party' ? session.snapshot().party.map(h => h.id) : [btn.dataset.autoEquip];
    act('autoEquip',{heroIds:ids});
  }
  else if (btn.hasAttribute('data-sell-select')) {
    openBagSale(session.snapshot(), order => {
      if (dialogMode==='armory' && el('panel').open) act('sellSelected',order);
    });
  }
  else if (btn.hasAttribute('data-expand-bag')) {
    const view=session.snapshot(), capacity=bagCapacity(view), balance=view.stones ?? 0;
    if (view.readOnly || capacity >= BAG_LIMIT || balance < BAG_COST || event.detail > 1) return;
    const accepted=await confirmSpend({title:'確認擴充背包？',subject:'背包容量 '+money(capacity)+' → '+money(capacity+BAG_STEP)+' 格',
      outcome:'目前持有 '+money(balance)+' 星石。擴充後無法退還。',cost:BAG_COST,balance,currency:'星石',action:'確認擴充',trigger:btn});
    if (!accepted || dialogMode!=='armory' || !el('panel').open) return;
    if (session.snapshot().stones!==balance) return notice('星石餘額已變動，請重新確認。',el('panel'));
    act('expandBag',{capacity});
  }
  else if(btn.hasAttribute('data-sell-now')) act('sellSurplus',{maxTier:el('panel-body').querySelector('[data-sell-tier]')?.value});
  else if(btn.dataset.equipWeapon)act('equipWeapon',{weaponId:btn.dataset.equipWeapon,heroId:btn.closest('[data-armory-row]').querySelector('[data-equip-hero]').value});
  else if(btn.dataset.heroGuide)openPanel('archive',btn.dataset.heroGuide);
  else if (btn.dataset.visit !== undefined) act('visitDungeon', {index:Number(btn.dataset.visit)});
  else if (btn.dataset.pack) {
    selectedPack=btn.dataset.pack; receipt=''; paint(session.snapshot());
    el('panel-body').scrollTop=0;
    el('panel-body').querySelector('.pack-confirm h3').focus({preventScroll:true});
  } else if (btn.hasAttribute('data-cancel-pack')) {
    const previous=selectedPack;
    selectedPack=null; paint(session.snapshot());
    el('panel-body').querySelector('[data-pack="'+previous+'"]')?.focus();
  } else if (btn.dataset.confirmPack && selectedPack===btn.dataset.confirmPack) {
    act('topUp',{id:selectedPack});
    el('panel-body').scrollTop=0;
    el('panel-body').querySelector('.shop-receipt')?.focus({preventScroll:true});
  }
  else if (btn.dataset.poolCurrency && dialogMode==='draw') {
    const currency=btn.dataset.poolCurrency;
    if (currency!=='ticket' && currency!=='stone') return;
    drawCurrency=currency;
    paint(session.snapshot());
    el('pool-order').querySelector('[data-pool-currency="'+currency+'"]')?.focus({preventScroll:true});
  }
  else if (btn.dataset.ticketDraw && dialogMode==='draw' && drawCurrency==='ticket') act('draw',{count:Number(btn.dataset.ticketDraw),weekId:btn.dataset.weekId});
  else if (btn.dataset.stoneDraw && (dialogMode!=='draw' || drawCurrency==='stone')) act('stoneDraw',{count:Number(btn.dataset.stoneDraw),weekId:btn.dataset.weekId});
  else if(btn.id==='dismiss')el('panel').close();
  else if(btn.dataset.swap && dialogMode==='roster' && detailOpen && inspectId===btn.dataset.swap){
    const partyIds=session.snapshot().party.map(h=>h.id);
    closePartyOverlay();
    act('swap',{slot,id:inspectId,partyIds});
    el('panel-body').querySelector('[data-slot-select="'+slot+'"]')?.focus();
  }
  else if(btn.dataset.slotSelect!==undefined){slot=Number(btn.dataset.slotSelect);detailOpen=false;inspectId=session.snapshot().party[slot].id;paint(session.snapshot());}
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
  else if(btn.id==='retreat-station'){
    if(!act('retreatStation')?.ok)return;
    playing=false;
    openPanel('station');
  }
  else if(btn.dataset.action)act(btn.dataset.action,{slot:Number(btn.dataset.slot)});
  else if(btn.id==='start'||btn.id==='station-resume')resumeMarch();
  else if(btn.id==='pause'){playing=false;paint(session.snapshot());}
});
el('panel-body').addEventListener('change', event => {
  if(event.target.matches('[data-main-difficulty]')){act('mainDifficulty',{difficulty:event.target.value});return;}
  if(event.target.matches('[data-auto-sell]')){act('bagSettings',{autoSell:event.target.checked});return;}
  if(event.target.matches('[data-sell-tier]')){act('bagSettings',{maxTier:event.target.value});return;}
  if(event.target.matches('[data-armory-hero]')){armoryHero=event.target.value;drawDialog(session.snapshot());return;}
  if(event.target.matches('[data-party-unowned]')) {
    setRosterFilter(event.target.checked);
    try {localStorage.setItem(rosterFilterKey,showUnowned?'yes':'no');} catch {}
    el('panel-body').querySelector('[data-party-unowned]')?.focus({preventScroll:true});
    return;
  }
  if(event.target.matches('[data-party-sort]')){sort=event.target.value;paint(session.snapshot());return;}
  if (!event.target.matches('[data-story-select]')) return;
  readingChapter = event.target.value;
  paint(session.snapshot());
  el('panel-body').querySelector('[data-story-select]').focus({preventScroll:true});
});
function setRosterFilter(show) {
  showUnowned=show;
  if(!session)return;
  const v=session.snapshot();
  if(!show && !v.owned.includes(inspectId)) {inspectId=v.party[slot].id;detailOpen=false;}
  if(dialogMode==='roster') paint(v);
}
window.addEventListener('storage', event=>{
  if(event.key===rosterFilterKey || event.key===null) setRosterFilter(event.newValue==='yes');
});
el('panel').addEventListener('close',()=>{dialogMode='';trainer=null;formationPreview=null;closePartyOverlay();});
el('panel').addEventListener('click',event=>{if(event.target===el('panel'))el('panel').close();});

async function syncDevice() {
  if (!session || !deviceIdentity || dev || preview || syncingDevice || document.hidden) return;
  syncingDevice = true;
  el('refresh-device-credits').disabled=true;
  const line = el('device-sync-status');
  try {
    const result = await Promise.allSettled([
      syncPublicRegistry(deviceIdentity),
      import('./device-service.js?v=20261231-R6.8-monsters1').then(module => module.syncDeviceCredits(session,deviceIdentity))
    ]);
    const registry = result[0].status === 'fulfilled' ? result[0].value : null;
    if(registry?.synced && pendingPlayArrival && !session.snapshot().readOnly){
      const event=pendingPlayArrival;
      void logPlayArrival(deviceIdentity,event)
        .then(ok=>{if(ok&&event===pendingPlayArrival)pendingPlayArrival=null;}).catch(()=>{});
    }
    line.textContent = registry?.synced ? '遊玩編號已同步至登記冊。' : '遊玩編號已存於本機，登記冊等待同步。';
    const wallet = result[1];
    const credits=session.snapshot().deviceCredits;
    const count=(credits?.serviceCount||0)+(credits?.githubIds?.length||0);
    const stones=(credits?.serviceStones||0)+(credits?.githubStones||0);
    el('device-credit-total').textContent='GM 入帳 '+count+' 筆 · '+money(stones)+' 星石'+
      (wallet.status==='rejected' || wallet.value.errors?.length ? '（待連線更新）' : '');
    if (wallet.status === 'fulfilled' && wallet.value?.appliedStones > 0) {
      notice('GM 派發入帳　+'+wallet.value.appliedStones+' 星石');
    }
  } finally { syncingDevice = false; el('refresh-device-credits').disabled=false; }
}
el('refresh-device-credits').addEventListener('click',syncDevice);
el('sell-report').addEventListener('cancel',()=>{ if(session?.snapshot().sellReport) act('dismissSellReport'); });
el('copy-public-uid').addEventListener('click', async () => {
  const field=el('station-public-uid');
  try {
    await navigator.clipboard.writeText(field.value);
    notice('已複製遊玩編號');
  } catch {
    field.focus(); field.select();
    notice('已選取遊玩編號，可使用複製指令');
  }
});
async function boot(){
  el('squad').innerHTML=[0,1,2,3].map(squadHtml).join('');
  el('dev-tray').hidden=!dev;
  deviceIdentity=await requireDevice({dev,preview});
  if (deviceIdentity.season===ACCOUNT_SEASON && !dev && !preview) {
    const userKeys=seasonKeys({accountUid:deviceIdentity.publicUid});
    rosterFilterKey=userKeys.roster;targetKey=userKeys.target;hintKey=userKeys.hint;
    showUnowned=localStorage.getItem(rosterFilterKey)==='yes';eliteTipSeen=localStorage.getItem(hintKey)==='yes';
    const target=localStorage.getItem(targetKey);
    featuredTarget=getBannerInfo('featured',Date.now(),target || undefined)?.featured.id || getBannerInfo('featured').featured.id;
    entry.bindAccount(userKeys);
  }
  el('station-public-uid').value=deviceIdentity.publicUid;
  el('entry-public-uid').textContent='遊玩編號　'+deviceIdentity.publicUid;
  el('device-sync-status').textContent=dev || preview ? '評測專用編號。' : '遊玩編號已存於本機，登記冊等待同步。';
  session=await openSession({dev,preview,deviceUid:deviceIdentity.publicUid,account:deviceIdentity});
  el('device-receipts').hidden=dev || preview;
  el('device-credit-total').textContent='正在核對 GM 入帳…';
  if (!dev && !preview) {
    mountMemoryReset(session,deviceIdentity);
    mountPioneerHold(session,()=>started && !entry.open,notice);
    void syncDevice();
    window.addEventListener('online',syncDevice);
    document.addEventListener('visibilitychange',syncDevice);
    window.setInterval(syncDevice,60000);
  }
  mountPartyDrag(el('panel'),()=>session.snapshot(),payload=>{
    slot=payload.slot;
    detailOpen=false;
    inspectId=payload.id;
    formationPreview=null;
    act('swap',payload);
    el('panel-body').querySelector('[data-slot-select="'+slot+'"]')?.focus({preventScroll:true});
  });
  battleSkills=mountBattleSkills(el('squad'),act);
  scene=createScene(el('trail'),{party:session.snapshot().party});
  const field=document.querySelector('.battlefield'),header=document.querySelector('.trail-header'),statusRow=field.querySelector('.map-top');
  const placeFieldHud=()=>{
    const {top:fieldTop,height}=field.getBoundingClientRect();
    field.dataset.fieldSize=height>=450?'tall':height>=235?'compact':'short';
    const statusTop=Math.max(7,Math.ceil(header.getBoundingClientRect().bottom-fieldTop)+7);
    const enemyTop=statusTop+Math.ceil(statusRow.getBoundingClientRect().height)+11;
    field.style.setProperty('--sj-status-row-top',statusTop+'px');
    field.style.setProperty('--sj-target-row-top',enemyTop+'px');
  };
  const hudSize=new ResizeObserver(placeFieldHud);
  for(const item of [header,statusRow,field])hudSize.observe(item);
  placeFieldHud();
  if(dev)window.__dev={snapshot:()=>session.snapshot(),skipElite:()=>act('skipElite'),visitDungeon:index=>act('visitDungeon',{index})};
  function frame(now){
    const dt=lastFrame?Math.min(.2,(now-lastFrame)/1000):0;lastFrame=now;
    const reviewingFormation = formationPreview?.ok && dialogMode === 'roster' && el('panel').open;
    const current=session.snapshot();
    const field=!el('memory-reset-dialog').open && (current.sideRun ? dialogMode==='expeditions' && el('panel').open : playing && !current.stationShelter && !reviewingFormation && !trainer?.confirming && dialogMode!=='expeditions');
    if (!document.documentElement.hasAttribute('data-portrait-locked') &&
        (field || current.materialRun?.status === 'battle') &&
        !el('memory-reset-dialog').open && !el('transaction-confirm').open && !entry.open && !document.hidden) session.tick(dt,{field});
    const v=session.snapshot();
    if (!document.hidden && !entry.open && !v.stationShelter) scene.render(v,now/1000);
    if(now-lastHud>90){paint(v);lastHud=now;}
    if (!document.hidden) entry.update(v);
    requestAnimationFrame(frame);
  }
  paint(session.snapshot());
  entry.update(session.snapshot());
  const firstScreen=search.get('screen');
  if (!el('memory-reset-dialog').open && ['roster','shop','draw','featured','weapon','limited','daily','expeditions','material','armory','training','archive','camp'].includes(firstScreen) && entry.previewPanel()) openPanel(firstScreen);
  requestAnimationFrame(frame);
}
boot().catch(error=>{
  entry.fail(error.message);
  setCover('遠征暫時無法啟動',error.message+'。請允許網站儲存資料後重新整理。','無法出發',true);
  el('start').disabled=true;console.error(error);
});
