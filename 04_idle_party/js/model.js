import {recruitWeek, urShare, pickByShare} from './recruit-week.js?v=weekly1';
/* The model owns progression and combat. Rendering reads this state without mutating it. */
import {drawStarterLineup} from './starter-lineup.js?v=20261221-R5-review';
import {expansionProfiles, expansionKit, heroDuty} from './roster-expansion.js?v=20261221-weekly1';
import {applyDeviceCredits} from './device-credits.js?v=20261215-R3.4';
import {recommendFormation} from './formation.js?v=20261221-17b';
import {roadEscortName} from './road-monsters.js?v=20261231-monsters1';
import {getExtraSkill, getHeroSkills, isSkillAutoUnlocked, SKILL_MODES, skillModeFor, skillCooldown} from './hero-skills.js?v=20261221-17b';
import {migrateRecruitCopies, recordRecruit, getBreakthrough, starPassives, drawStarLabel} from './breakthrough.js?v=20261215-R3.3';
import {capacityBlock, MAX_DUPLICATE_GOLD} from './recruit-capacity.js?v=20261221-17b';
import {countRecruitRoll, ensureRecruitMileage} from './recruit-mileage.js?v=20261221-13b3';
import {difficultyFor, enemyHitPower, heavyAttackBase} from './combat-difficulty.js?v=20261231-R6.8-monsters1';
import {currentMainNode, mainNodeStart, legacyCheckpointIndex, newMainCampaign, restoreMainCampaign, mainActiveDifficulty, recordMainClear, requestMainDifficulty, applyPendingMainDifficulty} from './main-route.js?v=20261231-R6.8-monsters1';
import {DUNGEONS, STAGES_PER_CIRCUIT, restoreWorldRoute, getWorldDungeon} from './dungeons.js?v=20261215-R3.3';
import {STONES_PER_DRAW, COINS_PER_STONE, coinExchangeQuote, topUp} from './shop.js?v=20261231-R6.8-monsters1';
import {gearBonus, claimGearKit, equipGear, grantDungeonGear} from './equipment.js?v=20261231-R6.8-monsters1';
import {weaponBonus, grantWeaponDrop, drawBanner, equipWeapon} from './arsenal.js?v=20261231-R6.8-monsters1';
import {autoEquip, expandBag, sellSelected, sellSurplus, setBagSettings, dismissSellReport, getBagSettings} from './bag.js?v=20261231-R6.8-monsters1';

const profiles = [
  ['pot', '陶阿圓', 'N', 'front', '補鍋匠', '撐住', 12, 112, 5, null],
  ['bear', '鋼爐・貝恩霍夫', 'SSR', 'front', '重錘前衛', '重錘猛擊', 8, 126, 8, 13],
  ['flag', '岑向野', 'N', 'back', '報路手', '指路旗', 9, 72, 5, null],
  ['medic', '溫小扣', 'N', 'back', '跑腿藥工', '急件', 10, 76, 4, null],
  ['runner', '林澈', 'N', 'front', '學園跑腿學生', '疾行撞擊', 7, 85, 7, 10],
  ['nilo', '妮洛・賽恩', 'R', 'back', '游擊手', '斷流', 10, 84, 7, 53],
  ['runner-sr', '林澈', 'SR', 'front', '疾走先鋒', '追風突擊', 7, 102, 9, 188],
  ['neon', '霓嵐・赫絲', 'UR', 'back', '霓光突襲', '霓光連擊', 8, 92, 12, 1],
  ['yaocen', '曜岑・裂航', 'SSR', 'front', '破甲突擊', '裂道衝刺', 8, 106, 10, 9],
  ['kuroha', '梨栖・玄羽', 'UR', 'back', '心靈療癒師', '心櫻療癒', 13, 90, 5, 18],
  ['queen', '瑟菲菈・創星女王', 'RAINBOW', 'back', '創星攻擊手', '創星之矢', 8, 99, 18, 5, true],
  ['frostbear', '霜垣・奧洛', 'RAINBOW', 'front', '極光守護者', '極光壁壘', 16, 152, 7, null, true],
  ['selevna', '星宮・賽蕾芙娜', 'UR', 'back', '星術治療師', '星泉祝禱', 9, 112, 6, 2]
];
export const ROSTER = profiles.map(([id,name,rarity,row,role,skill,cd,baseHp,attack,sourceId,limitedOnly = false]) =>
  ({id,name,rarity,row,duty:heroDuty(id),role,skill,cd,baseHp,attack,sourceId,limitedOnly})).concat(expansionProfiles);
const byId = Object.fromEntries(ROSTER.map(hero => [hero.id, hero]));
const legacyStarters = ['pot', 'bear', 'flag', 'medic', 'runner'];
export const DRAW_RATES = {N: 60, R: 25, SR: 10, SSR: 4, UR: 1};
const SEGMENT = 100;
const MAIN_SKIRMISH_APPROACH_SECONDS = 1.6;
export const MAX_HERO_LEVEL = 300;
const xpNeeded = level => level >= MAX_HERO_LEVEL ? 0 : 10 + level * 5 + 8 * Math.max(0, level - 60) ** 2;

function normalizeMemberLevel(hero) {
  if (hero.level > MAX_HERO_LEVEL) {
    const maxHp = byId[hero.id].baseHp + (MAX_HERO_LEVEL - 1) * 7;
    hero.hp = hero.hp > 0 ? Math.max(1, Math.round(maxHp * Math.min(1, hero.hp / hero.maxHp))) : 0;
    hero.maxHp = maxHp;
    hero.level = MAX_HERO_LEVEL;
  }
  if (hero.level === MAX_HERO_LEVEL) hero.xp = 0;
  hero.xpNext = xpNeeded(hero.level);
}

// Existing v1 saves store the old linear threshold inside active party members.
export function normalizeTraining(state) {
  restoreMainCampaign(state);
  migrateRecruitCopies(state, ROSTER);
  ensureRecruitMileage(state);
  for (const hero of state.party) {
    normalizeMemberLevel(hero);
    if (byId[hero.id]) hero.duty = byId[hero.id].duty;
    if (hero.level === MAX_HERO_LEVEL) {
      state.training ??= {};
      state.training[hero.id] = {level:MAX_HERO_LEVEL, xp:0};
    }
  }
  for (const [id, record] of Object.entries(state.training || {})) {
    if (record.level < MAX_HERO_LEVEL) continue;
    record.level = MAX_HERO_LEVEL;
    record.xp = 0;
    if (state.trailXpRemainders) delete state.trailXpRemainders[id];
  }
  for (const run of [state.sideRun, state.materialRun]) {
    for (const hero of run?.fight?.party || []) normalizeMemberLevel(hero);
  }
  if (state.xpRemainder > 0) {
    for (const hero of state.party) creditTrailExperience(state, hero, state.xpRemainder);
    state.xpRemainder = 0;
  }
  return state;
}

function makeMember(state, id, slot) {
  const hero = byId[id];
  const record = state.training?.[id] || {level: 1, xp: 0};
  const level = Math.min(record.level, MAX_HERO_LEVEL);
  const maxHp = hero.baseHp + (level - 1) * 7;
  return {...hero, level, xp: level === MAX_HERO_LEVEL ? 0 : record.xp, slot, maxHp, hp: maxHp, xpNext: xpNeeded(level),
    cd: 0, cdMax: hero.cd, hold: false, attackTimer: 0.4 + slot * 0.2};
}

export function reviewOwned(existing = []) {
  const recruitable = ROSTER.map(hero => hero.id);
  return [...new Set([...existing, ...recruitable])];
}

// Fixed opening retained for development previews and historical memory resets.
export function createState(dev = false) {
  return initialState(dev, legacyStarters);
}

function accountState(ids) {
  const state = initialState(false, ids);
  state.starterIds = [...ids];
  return state;
}

export function createAccountStart(uid) {
  return accountState(drawStarterLineup(ROSTER, uid));
}

export function resetAccountStart(snapshot) {
  if (!Object.hasOwn(snapshot, 'starterIds')) return createState(false);
  const ids = snapshot.starterIds;
  if (!Array.isArray(ids) || ids.length !== 5 || new Set(ids).size !== 5 ||
      ids.some(id => !Object.hasOwn(byId, id) || !['N', 'R', 'SR'].includes(byId[id].rarity)) ||
      new Set(ids.map(id => byId[id].name)).size !== 5 ||
      ids.slice(0, 4).some((id, i) => byId[id].row !== (i < 2 ? 'front' : 'back')))
    return createAccountStart(snapshot.deviceUid);
  return accountState(ids);
}

function initialState(dev, initialIds) {
  const state = {version: 1, dev, phase:'march', distance:0, bestDistance:0, party:[],
    training:{}, enemy:null, coins:0, stones:0, drawHistory:[], tickets:dev ? 10 : 0,
    owned:dev ? reviewOwned() : [...initialIds],
    worldRoute:{stageOffset:0, cleared:[]}, mainCampaign:newMainCampaign(), stage:1, victories:0, shield:0, mark:0, events:[], seq:0, lastEvent:null, offline:null,
    savedAt:0, xpRemainder:0, coinRemainder:0};
  state.party = initialIds.slice(0, 4).map((id, slot) => makeMember(state, id, slot));
  emit(state, 'march', '遠征小隊出發');
  return state;
}

function emit(state, type, text, slot, targetSlot) {
  state.lastEvent = {seq: ++state.seq, type, text, slot};
  if (targetSlot !== undefined) state.lastEvent.targetSlot = targetSlot;
  state.events.push(state.lastEvent);
  if (state.events.length > 24) state.events.shift();
}

function giveExperience(state, hero, amount) {
  if (hero.level >= MAX_HERO_LEVEL) return 0;
  hero.xp += amount;
  while (hero.level < MAX_HERO_LEVEL && hero.xp >= hero.xpNext) {
    hero.xp -= hero.xpNext;
    hero.level++;
    hero.xpNext = xpNeeded(hero.level);
    hero.maxHp += 7;
    if (hero.hp > 0) hero.hp += 7;
  }
  if (hero.level === MAX_HERO_LEVEL) {
    amount -= hero.xp;
    hero.xp = 0;
    if (state.trailXpRemainders) delete state.trailXpRemainders[hero.id];
  }
  state.training ??= {};
  state.training[hero.id] = {level:hero.level, xp:hero.xp};
  return amount;
}

function normalAttack(state, hero) {
  return hero.attack + hero.level + weaponBonus(state, hero.id) + starPassives(state, hero.id).attack + gearBonus(state, hero.id, 'attack');
}

export function trainingBlocked(state) {
  if (state.readOnly) return '另一個分頁正在遠征';
  if (state.phase === 'battle') return '交戰中，請於整備時訓練';
  if (state.sideBattle || ['battle','choice'].includes(state.sideRun?.status) ||
      ['battle','turn'].includes(state.materialRun?.status)) return '副本進行中，請先完成或撤退。';
  return '';
}

export function getTrainingQuote(state, id) {
  const profile = byId[id];
  if (!profile || !state.owned.includes(id))
    return {ok:false, message:'請選擇已招募的隊員'};
  const member = state.party.find(h => h.id === id);
  const hero = member || makeMember(state, id, -1);
  const atCap = hero.level >= MAX_HERO_LEVEL;
  const cost = atCap ? 0 : hero.xpNext - hero.xp;
  let message = '';
  if (atCap) message = '已達等級上限 Lv.' + MAX_HERO_LEVEL;
  else message = trainingBlocked(state) || (state.coins < cost ? '金幣不足，還差 ' + (cost - state.coins) + ' 枚' : '');
  const attack = normalAttack(state, hero);
  return {ok:true, id, name:hero.name, active:Boolean(member), level:hero.level, xp:hero.xp,
    xpNext:hero.xpNext, cost, attack, maxHp:hero.maxHp, nextAttack:atCap ? attack : attack+1,
    nextMaxHp:atCap ? hero.maxHp : hero.maxHp+7, atCap, canTrain:!message, message};
}

function trainingRow({id,name,level,xp}) {
  return {id,name,level,xp,targetLevel:level,cost:0};
}

const validTrainingTarget = level => Number.isSafeInteger(level) && level >= 1 && level <= MAX_HERO_LEVEL;
const nextTrainingCost = row => xpNeeded(row.targetLevel) - (row.targetLevel === row.level ? row.xp : 0);
const validTrainingRow = row => validTrainingTarget(row.level) && Number.isSafeInteger(row.xp) &&
  row.xp >= 0 && (row.level === MAX_HERO_LEVEL ? row.xp === 0 : row.xp < xpNeeded(row.level));

function trainingPlan(state, targetLevel, rows, error = '') {
  if (!Number.isSafeInteger(state.coins) || state.coins < 0) error = '無法讀取金幣餘額。';
  const cost = rows.reduce((total,row) => total + row.cost, 0);
  const levels = rows.reduce((total,row) => total + row.targetLevel - row.level, 0);
  const remainingLevels = validTrainingTarget(targetLevel)
    ? rows.reduce((total,row) => total + Math.max(0,targetLevel-row.targetLevel), 0) : 0;
  let message = error || trainingBlocked(state);
  if (!message && cost > state.coins) message = '金幣不足，還差 ' + (cost-state.coins) + ' 枚';
  if (!message && !levels) message = remainingLevels ? '金幣不足以替最低等的隊員升級。' : '已達指定等級。';
  return {ok:!error,canTrain:!message,message,targetLevel,balance:state.coins,cost,levels,remainingLevels,
    partyIds:state.party.map(hero => hero.id),rows};
}

export function getTargetTrainingQuote(state, id, targetLevel) {
  const member = state.party.find(hero => hero.id === id);
  const hero = Object.hasOwn(byId,id) && state.owned.includes(id) && (member || makeMember(state,id,-1));
  const row = hero && trainingRow(hero);
  let error = '';
  if (!row) error = '請選擇已招募的隊員';
  else if (!validTrainingRow(row)) error = '無法讀取隊員目前的等級與經驗。';
  else if (!validTrainingTarget(targetLevel)) error = '請輸入 1 至 ' + MAX_HERO_LEVEL + ' 的整數等級。';
  else if (targetLevel < row.level) error = '目標等級不能低於目前等級。';
  if (!error) {
    while (row.targetLevel < targetLevel) {
      row.cost += nextTrainingCost(row);
      row.targetLevel++;
    }
  }
  const plan = trainingPlan(state,targetLevel,row ? [row] : [],error);
  const shortfall = plan.ok ? Math.max(0,plan.cost-plan.balance) : 0;
  const requiredStones = Math.ceil(shortfall/COINS_PER_STONE);
  const exchange = requiredStones ? coinExchangeQuote(state,requiredStones) : null;
  return {...plan,id,stoneBalance:state.stones ?? 0,coinsPerStone:COINS_PER_STONE,shortfall,requiredStones,
    exchangeGain:requiredStones*COINS_PER_STONE,canExchange:Boolean(exchange?.ok && !trainingBlocked(state))};
}

export function getTeamTrainingQuote(state, targetLevel = MAX_HERO_LEVEL) {
  const rows = state.party.map(trainingRow);
  if (!rows.every(validTrainingRow)) return trainingPlan(state,targetLevel,rows,'無法讀取隊員目前的等級與經驗。');
  if (!validTrainingTarget(targetLevel))
    return trainingPlan(state,targetLevel,rows,'請輸入 1 至 ' + MAX_HERO_LEVEL + ' 的整數等級。');
  let budget = state.coins;
  for (let level=Math.min(...rows.map(row => row.level)); level<targetLevel; level++) {
    // Stable sort retains the original party slot when equally advanced members cost the same.
    const lowest = rows.filter(row => row.targetLevel === level).sort((a,b) => nextTrainingCost(a)-nextTrainingCost(b));
    for (const row of lowest) {
      const cost = nextTrainingCost(row);
      if (cost > budget) return trainingPlan(state,targetLevel,rows);
      budget -= cost;
      row.cost += cost;
      row.targetLevel++;
    }
  }
  return trainingPlan(state,targetLevel,rows);
}

function applyTrainingPlan(state, type, payload) {
  const quote = type === 'trainTarget'
    ? getTargetTrainingQuote(state,payload?.id,payload?.targetLevel) : getTeamTrainingQuote(state,payload?.targetLevel);
  const useStones = payload != null && Object.hasOwn(payload,'exchangeStones');
  if (useStones && (!quote.canExchange || payload.exchangeStones !== quote.requiredStones))
    return {...quote,ok:false,canTrain:false,message:'星石補差數量或餘額已變動，請重新確認。'};
  if (!quote.canTrain && !useStones) return {...quote,ok:false};
  const changed = !payload || Object.keys(quote).filter(key => key !== 'rows' && key !== 'partyIds')
    .some(key => quote[key] !== payload[key]) ||
    !Array.isArray(payload.partyIds) || payload.partyIds.length !== quote.partyIds.length ||
    quote.partyIds.some((id,i) => id !== payload.partyIds[i]) ||
    !Array.isArray(payload.rows) || payload.rows.length !== quote.rows.length ||
    quote.rows.some((row,i) => Object.keys(row).some(key => row[key] !== payload.rows[i]?.[key]));
  if (changed) return {...quote,ok:false,canTrain:false,message:'隊伍、經驗或金幣已變動，請重新確認養成計畫。'};
  for (const row of quote.rows) {
    if (!row.cost) continue;
    const trainee = state.party.find(hero => hero.id === row.id) || makeMember(state,row.id,-1);
    giveExperience(state,trainee,row.cost);
  }
  if (useStones) state.stones -= quote.requiredStones;
  state.coins = quote.balance + (useStones ? quote.exchangeGain : 0) - quote.cost;
  const result = type === 'trainTarget' ? quote.rows[0].name + ' 已升至 Lv.' + quote.targetLevel
    : '上陣隊伍共提升 ' + quote.levels + ' 級';
  const exchangeText = useStones ? '已用 ' + quote.requiredStones + ' 星石兌換 ' + quote.exchangeGain + ' 金幣。' : '';
  return {...quote,ok:true,message:exchangeText + result + '，花費 ' + quote.cost + ' 金幣。'};
}

export function getMaxTrainingQuote(state, id) {
  const quote = getTrainingQuote(state, id);
  if (!quote.ok) return quote;
  let targetLevel = quote.level;
  let cost = 0;
  let nextCost = quote.cost;
  while (quote.canTrain && Number.isSafeInteger(state.coins) && nextCost > 0 && nextCost <= state.coins - cost) {
    cost += nextCost;
    targetLevel++;
    nextCost = xpNeeded(targetLevel);
  }
  const levels = targetLevel - quote.level;
  return {...quote, cost, levels, targetLevel, balance:state.coins,
    targetAttack:quote.attack + levels, targetMaxHp:quote.maxHp + levels * 7};
}

// The session persists this candidate before exposing any level or balance changes.
export function prepareMaxTraining(state, payload) {
  const quote = getMaxTrainingQuote(state, payload.id);
  if (!quote.ok || !quote.canTrain || !quote.levels) return fail(quote.message || '沒有足夠的訓練金幣');
  if (payload.level !== quote.level || payload.xp !== quote.xp || payload.balance !== quote.balance ||
      payload.targetLevel !== quote.targetLevel || payload.cost !== quote.cost) {
    return fail('角色或金幣已變動，請重新預覽升級。');
  }
  const next = {...state, party:state.party.map(h => h.id === quote.id ? {...h} : h),
    training:{...state.training}, coins:state.coins - quote.cost};
  if (state.trailXpRemainders) next.trailXpRemainders = {...state.trailXpRemainders};
  const trainee = next.party.find(h => h.id === quote.id) || makeMember(next, quote.id, -1);
  giveExperience(next, trainee, quote.cost);
  return {ok:true, next, message:trainee.name + ' 升至 Lv.' + trainee.level + '，花費 ' + quote.cost + ' 金幣。'};
}

export function offlineRates(state) {
  const cleared = Math.floor(state.bestDistance / SEGMENT);
  const xpPerHour = cleared <= 45 ? 20 * cleared : 900 + Math.floor(900 * (cleared - 45) / cleared);
  const goldBonus = state.party.reduce((sum, hero) => sum + starPassives(state, hero.id).idleGold, 0);
  return {xpPerHour, coinsPerHour:cleared ? (40 + xpPerHour) * (1 + goldBonus) : 0};
}

export const OFFLINE_CAP_SECONDS = 12 * 60 * 60;

export function settleOffline(state, now) {
  normalizeTraining(state);
  const from = state.savedAt || 0;
  const awaySeconds = from ? Math.max(0, (now - from) / 1000) : 0;
  const seconds = Math.min(OFFLINE_CAP_SECONDS, awaySeconds);
  state.savedAt = Math.max(from, now);
  if (state.offline && !state.lastOffline) state.lastOffline = state.offline;
  state.offline = null;
  if (!seconds || !state.bestDistance) return;
  const rates = offlineRates(state);
  const exp = rates.xpPerHour * seconds / 3600;
  const gold = rates.coinsPerHour * seconds / 3600 + state.coinRemainder;
  const coins = Math.floor(gold);
  state.coinRemainder = gold - coins;
  state.coins += coins;
  const heroes = state.party.map(h => {
    const from = h.level;
    const xpGained = creditTrailExperience(state, h, exp * (1 + starPassives(state, h.id).idleXp));
    return {id:h.id, name:h.name, from, to:h.level, xp:h.xp, xpNext:h.xpNext, xpGained};
  });
  const xpPerHero = Math.min(...heroes.map(h => h.xpGained));
  if (coins || heroes.some(h => h.xpGained)) {
    state.offline = {from, settledAt:now, awaySeconds, seconds, capped:awaySeconds >= OFFLINE_CAP_SECONDS,
      xpPerHero, coins, heroes, uniformXp:heroes.every(h => h.xpGained === xpPerHero)};
    state.lastOffline = state.offline;
  }
}

export function encounter(state, forceElite = false, random = Math.random) {
  const dungeon = getWorldDungeon(state);
  const node = currentMainNode(state);
  if (node) state.mainNodeIndex = node.index;
  const boss = forceElite || (node ? node.boss : state.stage % 3 === 0);
  const difficulty = difficultyFor(node ? mainActiveDifficulty(state) : state.difficulty);
  const road = node && !boss;
  const patrol = road && (node.elitePatrol || difficulty.id === 'nightmare');
  const size = !road || difficulty.id === 'normal' ? 1
    : difficulty.id === 'hard' ? 1 + Math.floor(random() * 3) : 4;
  // Later laps are optional farming. Keep opponents within the final authored division's ceiling.
  const combatStage = node ? Math.min(STAGES_PER_CIRCUIT, state.stage) : state.stage;
  const leaderName = boss ? dungeon.bossName : node?.name ?? dungeon.mobs[dungeon.stageInDungeon - 1];
  const escortName = patrol ? roadEscortName(dungeon,leaderName) : leaderName;
  function spawn(index) {
    const elite = boss || Boolean(patrol && !index);
    const skirmish = road && !elite;
    const baseHp = Math.round((boss ? 210 : skirmish ? 10 : 95) * (1 + (combatStage - 1) * 0.38));
    const maxHp = Math.max(6,Math.round(baseHp * difficulty.hp));
    const enemy = {name:index ? escortName : leaderName, ...(size>1 ? {lane:index} : {}),
      ...(skirmish ? {skirmish:true} : {}), difficulty:difficulty.id, damageMultiplier:difficulty.damage, combatStage,
      mechanic:boss ? dungeon.mechanic : elite ? 'patrolCharge' : 'basic', elite, maxHp, hp:maxHp, windup:0,
      heavyTimer:boss ? 2.8 : elite ? 0.6 : 0, attackTimer:skirmish ? 2.2 - index * .38 : 1.4, completedCasts:0};
    telegraph(enemy);
    return enemy;
  }
  state.phase = 'battle';
  state.auroraBarrier = 0;
  state.enemy = spawn(0);
  // Store the roll and each living attacker's clock on the save's existing battle object.
  if (size > 1) state.enemy.pack = {size, others:Array.from({length:size-1},(_,i)=>spawn(i+1))};
  emit(state, 'encounter', '遭遇' + state.enemy.name + (size > 1 ? '帶隊，共 ' + size + ' 隻' : ''));
}

function win(state) {
  const pack = state.enemy.pack;
  if (pack?.others.length) {
    const [next,...others] = pack.others;
    state.enemy = {...next,pack:{size:pack.size,others}};
    state.mark = 0;
    emit(state,'retarget','轉攻' + next.name + '，剩餘 ' + (others.length+1) + ' 隻');
    return;
  }
  state.auroraBarrier = 0;
  if (state.sideBattle) {
    state.phase='sideWon';
    emit(state,'sideVictory','守衛已倒下');
    return;
  }
  const route = restoreWorldRoute(state).worldRoute;
  const node = currentMainNode(state);
  const worldCompleted=recordMainClear(state,node,state.enemy.difficulty);
  // New light encounters advance only the main map. Legacy checkpoints still own all rewards.
  if (state.enemy.skirmish && node && !node.legacyCheckpoint) {
    state.distance = node.distance;
    state.mainNodeIndex = node.index + 1;
    state.enemy = null;
    state.shield = 0;
    state.mark = 0;
    state.phase = 'march';
    applyPendingMainDifficulty(state);
    emit(state,'sublevelClear','小關 ' + node.code + ' 已通過');
    if (worldCompleted) emit(state,'worldComplete','已經環繞世界一週');
    return;
  }
  const distance = state.stage * SEGMENT;
  if (distance > state.bestDistance) {
    state.bestDistance = distance;
    state.tickets++;
  }
  const xp = 14 + state.stage * 2;
  state.coins += 7 + state.stage;
  const levelUps = [];
  let allReceived = true;
  for (const hero of state.party) {
    const from = hero.level;
    if (giveExperience(state, hero, xp) !== xp) allReceived = false;
    if (hero.level > from) levelUps.push({id:hero.id, name:hero.name, from, to:hero.level});
    hero.hp = Math.min(hero.maxHp, Math.max(1, hero.hp) + Math.ceil(hero.maxHp * 0.28));
  }
  // Only a district boss gets guaranteed weapon and armor drops.
  const bossLoot = state.enemy.elite && state.enemy.mechanic !== 'patrolCharge';
  // The final target can be an escort. Use the checkpoint's original loot table.
  const drop = grantWeaponDrop(state, bossLoot, Math.random, node?.elitePatrol && !bossLoot);
  const dungeon = getWorldDungeon(state);
  const gear = dungeon.stageInDungeon === 3 && bossLoot && grantDungeonGear(state, dungeon.index, dungeon.cycle);
  const firstRegionClear = gear && !route.cleared.includes(dungeon.id);
  if (firstRegionClear) route.cleared.push(dungeon.id);
  state.enemy = null;
  state.shield = 0;
  state.mark = 0;
  state.phase = 'march';
  state.stage++;
  if (node) state.mainNodeIndex = node.index + 1;
  state.victories++;
  delete state.practiceStage;
  applyPendingMainDifficulty(state);
  const promoted = levelUps.map(hero => hero.name + ' Lv.' + hero.to).join('、');
  emit(state, 'victory', '路段肅清，' + (allReceived ? '每位隊員獲得 ' + xp + ' 經驗' : '經驗結算至等級上限 Lv.' + MAX_HERO_LEVEL) + (promoted ? '。升級：' + promoted : ''));
  state.lastEvent.levelUps = levelUps;
  if (firstRegionClear) {
    state.lastEvent.regionClear = dungeon.id;
    state.lastEvent.text += '。地區首通：' + dungeon.name;
  }
  if (gear) {
    state.lastEvent.gearDrop = {id:gear.id,name:gear.name};
    state.lastEvent.text += '。取得行裝：' + gear.name;
  }
  if (drop) {
    state.lastEvent.weaponDrop = {id:drop.id, name:drop.name, rarity:drop.rarity};
    state.lastEvent.text += '。取得武器：' + drop.name;
  }
  if (worldCompleted) emit(state,'worldComplete','已經環繞世界一週');
}

function heal(ally, fraction, casterId) {
  let amount = Math.round(ally.maxHp * fraction);
  const trait = expansionKit(casterId)?.passive;
  if (trait?.effect === 'heal') amount += trait.value;
  if (trait?.effect === 'criticalHeal' && ally.hp < ally.maxHp * 0.5)
    amount = Math.round(amount * (1 + trait.value / 100));
  if (casterId === 'medic') amount += 2;
  if (casterId === 'selevna') amount += 4;
  if (casterId === 'kuroha' && ally.hp < ally.maxHp * 0.5) amount = Math.round(amount * 1.15);
  ally.hp = Math.min(ally.maxHp, ally.hp + amount);
}

function weakestAlly(state) {
  return state.party.filter(h => h.hp > 0).reduce((weakest, h) =>
    !weakest || h.hp / h.maxHp < weakest.hp / weakest.maxHp ? h : weakest, null);
}

export function refreshCombatMember(hero) {
  hero.hp = hero.maxHp;
  hero.cd = 0;
  delete hero.skillTimers;
  delete hero.ward;
  delete hero.rescue;
  delete hero.rescueCaster;
}

function applyMove(state, hero, skill) {
  const enemy = state.enemy;
  const power = normalAttack(state, hero);
  let ally;
  switch (skill.effect) {
    case 'brace': state.shield = Math.max(state.shield || 0,3); break;
    case 'hit': enemy.hp -= power * 2; break;
    case 'burst': enemy.hp -= power * 4; break;
    case 'starfall': enemy.hp -= power * 6; break;
    case 'pierce': enemy.hp -= power * (enemy.mechanic === 'armor' ? 5 : 3); break;
    case 'interrupt':
    case 'break':
      if (enemy.windup > 0) { enemy.windup = 0; enemy.heavyTimer = 8; }
      enemy.hp -= power * (skill.effect === 'break' ? 3 : 1);
      break;
    case 'mark': state.mark = Math.max(state.mark, 5); break;
    case 'patch':
    case 'mend': ally = weakestAlly(state); heal(ally, skill.effect === 'mend' ? 0.25 : 0.15, hero.id); break;
    case 'ward': ally = weakestAlly(state); ally.ward = Math.max(ally.ward || 0, 4); break;
    case 'rearWard': {
      const targets = state.party.filter(h => h.hp > 0 && h.row === 'back');
      if (!targets.length) return false;
      for (const target of targets) target.ward = Math.max(target.ward || 0, 5);
      break;
    }
    case 'rescue': ally = weakestAlly(state); ally.rescue = 5; ally.rescueCaster = hero.id; break;
    case 'rally':
      for (const h of state.party) if (h.hp > 0) h.attackTimer = 0;
      break;
    case 'partyHeal':
      for (const h of state.party) if (h.hp > 0) heal(h, 0.22, hero.id);
      break;
    default: return false;
  }
  const cooldown = Math.max(1, skill.cooldown + starPassives(state, hero.id).cooldown);
  if (skill.id === 'primary') hero.cd = cooldown;
  else {
    hero.skillTimers ??= {};
    hero.skillTimers[skill.id] = cooldown;
  }
  emit(state, 'cast', hero.name + '・' + skill.name, hero.slot, ally?.slot);
  state.lastEvent.skillId = skill.id;
  return true;
}

function cast(state, hero, id = 'primary') {
  if (!state.enemy || hero.hp <= 0 || skillCooldown(hero,id) > 0) return false;
  if (id !== 'primary') {
    const skill = getExtraSkill(hero,id);
    return Boolean(skill && applyMove(state,hero,skill));
  }
  const extra = expansionKit(hero.id);
  if (extra) return applyMove(state,hero,extra.primary);
  const enemy = state.enemy;
  let targetSlot, interrupted;
  switch (hero.id) {
    case 'pot': state.shield = 3; break;
    case 'frostbear':
      state.auroraBarrier = 4;
      interrupted = enemy.windup > 0;
      if (interrupted) { enemy.windup = 0; enemy.heavyTimer = 8; }
      break;
    case 'flag': state.mark = 4; break;
    case 'yaocen': {
      const power = hero.attack * 2 + hero.level * 3;
      enemy.hp -= Math.round(power * (enemy.mechanic === 'armor' ? 1.5 : 1));
      break;
    }
    case 'queen': enemy.hp -= hero.attack * 3 + hero.level * 4; break;
    case 'medic':
    case 'selevna':
    case 'kuroha': {
      const ally = weakestAlly(state);
      let fraction = 0.2;
      if (hero.id === 'selevna') fraction = 0.4;
      if (hero.id === 'kuroha') fraction = ally.hp / ally.maxHp <= 0.35 ? 0.45 : 0.35;
      heal(ally, fraction, hero.id);
      targetSlot = ally.slot;
      break;
    }
    case 'nilo':
      interrupted = enemy.windup > 0;
      if (interrupted) { enemy.windup = 0; enemy.heavyTimer = 8; }
      enemy.hp -= 10 + hero.level * 2;
      break;
    default: enemy.hp -= hero.attack * 2 + hero.level * 3;
  }
  hero.cd = Math.max(1, hero.cdMax + starPassives(state, hero.id).cooldown);
  emit(state, 'cast', hero.name + '・' + hero.skill, hero.slot, targetSlot);
  state.lastEvent.skillId = 'primary';
  if (hero.id === 'nilo') state.lastEvent.niloInterrupted = interrupted;
  if (hero.id === 'frostbear') state.lastEvent.interrupted = interrupted;
  return true;
}

function hit(state, hero, amount, attacker = state.enemy) {
  const shield = hero.row === 'front' && state.shield > 0;
  const ward = hero.ward > 0;
  const aurora = state.auroraBarrier > 0;
  const incoming = Math.min(ward ? 0.5 : 1, aurora ? 0.6 : 1, shield ? 0.65 : 1);
  const trait = expansionKit(hero.id)?.passive;
  const active = trait?.effect === 'guard' ||
    (trait?.effect === 'wardGuard' && (shield || ward || aurora)) ||
    (trait?.effect === 'tenacity' && hero.hp < hero.maxHp / 2);
  const innateGuard = active ? trait.value : hero.id === 'pot' ? 2 : hero.id === 'frostbear' && aurora ? 3 : 0;
  const guard = gearBonus(state, hero.id, 'guard') + innateGuard;
  const damage = Math.max(1, Math.round(enemyHitPower(amount,attacker) * incoming * starPassives(state, hero.id).incoming) - guard);
  hero.hp = Math.max(0, hero.hp - damage);
  if (ward) hero.ward = 0;
  if (hero.rescue > 0 && hero.hp > 0 && hero.hp < hero.maxHp * 0.4) {
    heal(hero, 0.25, hero.rescueCaster || 'medic');
    delete hero.rescueCaster;
    hero.rescue = 0;
  }
}

function telegraph(enemy) {
  const back = enemy.mechanic === 'tide' || (enemy.mechanic === 'alternate' && enemy.completedCasts % 2 === 1);
  const count = enemy.completedCasts || 0;
  enemy.targetRow = enemy.mechanic === 'mend' ? 'self' : back ? 'back' : 'front';
  switch (enemy.mechanic) {
    case 'patrolCharge': enemy.tell = '精英突襲前排'; break;
    case 'charge': enemy.tell = '前排撞擊'; break;
    case 'tide': enemy.tell = '後排潮擊'; break;
    case 'armor': enemy.tell = '甲螯砸向前排'; break;
    case 'mend': enemy.tell = '繭母共鳴回血'; break;
    case 'alternate': enemy.tell = back ? '星軌掃向後排' : '星軌掃向前排'; break;
    case 'undertow': enemy.targetRow='back'; enemy.tell='低掠拖向後排'; break;
    case 'kiln': enemy.tell='窯心散熱・前排重砸'; break;
    case 'gust':
      enemy.targetRow = count % 2 ? 'front' : 'back';
      enemy.tell = count % 2 ? '折返撲向前排' : '順風掠過後排'; break;
    case 'chime':
      enemy.targetRow = count % 2 ? 'back' : 'self';
      enemy.tell = count % 2 ? '暮鐘震向後排' : '月鐘迴響回血'; break;
    case 'dawn':
      enemy.targetRow = ['front','back','self'][count % 3];
      enemy.tell = ['長戟突刺前排','曙光橫掃後排','舉戟迎曦回血'][count % 3]; break;
    default: enemy.tell = '普攻';
  }
}

function releaseBossSkill(state, living) {
  const enemy = state.enemy;
  if (enemy.targetRow === 'self') {
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + Math.ceil(enemy.maxHp * 0.14));
    emit(state, 'heavy', enemy.name + ' 回響治癒');
  } else {
    const row = living.filter(hero => hero.row === enemy.targetRow);
    const targets = row.length ? row : living;
    for (const hero of targets) {
      hit(state, hero, heavyAttackBase(enemy,state.stage));
      if (enemy.mechanic === 'undertow') hero.attackTimer += 1.2;
    }
    emit(state, 'heavy', enemy.name + '・' + enemy.tell, targets[0].slot);
  }
  enemy.completedCasts++;
  enemy.heavyTimer = enemy.mechanic === 'gust' && enemy.completedCasts % 2 ? 3 : 7;
  telegraph(enemy);
}

function autoCast(state, hero) {
  if (skillModeFor(hero,state)!=='auto') return;
  const primary = expansionKit(hero.id)?.primary;
  const primaryHeals = primary && ['patch','mend'].includes(primary.effect);
  const threshold = primaryHeals ? 0.88 : hero.id === 'medic' ? 0.9 : hero.id === 'kuroha' ? 0.65 : hero.id === 'selevna' ? 0.8 : 0;
  const waitingForTell = (hero.id === 'frostbear' || primary?.effect === 'interrupt') && state.enemy.elite && !state.enemy.windup;
  const ongoing = (primary?.effect === 'brace' && state.shield > 0) || (primary?.effect === 'mark' && state.mark > 0);
  if (hero.cd <= 0 && !ongoing && !waitingForTell && (!threshold || state.party.some(h => h.hp > 0 && h.hp < h.maxHp * threshold))) {
    if (cast(state, hero)) return;
  }
  const wounded = state.party.some(h => h.hp > 0 && h.hp < h.maxHp * 0.85);
  for (const id of ['secondary', 'ultimate']) {
    const skill = getExtraSkill(hero, id);
    if (!skill || skillCooldown(hero, id) > 0) continue;
    if (['patch', 'rescue', 'partyHeal'].includes(skill.effect) && !wounded) continue;
    if (['interrupt', 'break'].includes(skill.effect) && state.enemy.elite && !state.enemy.windup) continue;
    if (skill.effect === 'ward' && state.enemy.elite && !state.enemy.windup) continue;
    if (skill.effect === 'rearWard' && (!state.enemy.windup || state.enemy.targetRow !== 'back')) continue;
    if (skill.effect === 'mark' && state.mark > 0) continue;
    if (skill.effect === 'brace' && state.shield > 0) continue;
    if (applyMove(state, hero, skill)) return;
  }
}

function innateAttackBonus(state, hero) {
  const enemy = state.enemy;
  const trait = expansionKit(hero.id)?.passive;
  if (trait?.effect === 'marked' && state.mark > 0) return trait.value;
  if (trait?.effect === 'charging' && enemy.windup > 0) return trait.value;
  if (trait?.effect === 'execute' && enemy.hp < enemy.maxHp / 2) return trait.value;
  if (hero.id === 'bear' && hero.hp < hero.maxHp / 2) return 3;
  if (hero.id === 'queen' && state.mark > 0) return 6;
  if (hero.id === 'flag' && state.mark > 0) return 2;
  if (hero.id === 'nilo' && enemy.windup > 0) return 3;
  if (hero.id === 'neon' && enemy.hp < enemy.maxHp / 2) return 4;
  return 0;
}

function tickStrike(state, enemy, dt) {
  enemy.attackTimer -= dt;
  if (enemy.attackTimer > 0) return;
  const living = state.party.filter(h => h.hp > 0);
  if (!living.length) return;
  const frontline = living.filter(h => h.row === 'front');
  const targets = frontline.length ? frontline : living;
  const target = targets[(state.seq + state.stage) % targets.length];
  const power = 6 + (enemy.combatStage ?? state.stage) * 3;
  hit(state, target, enemy.skirmish ? Math.max(1,Math.floor(power * 0.12)) : power, enemy);
  enemy.attackTimer = 1.65;
  emit(state, 'enemyAttack', enemy.name + ' 擊中' + target.name, target.slot);
  if (state.enemy.pack) state.lastEvent.foeIndex = enemy.lane;
}

export function simulate(state, dt) {
  if (state.phase === 'defeat') return;
  for (const hero of state.party) {
    hero.cd = Math.max(0, hero.cd - dt);
    if (hero.ward > 0) hero.ward = Math.max(0, hero.ward - dt);
    if (hero.rescue > 0) hero.rescue = Math.max(0, hero.rescue - dt);
    if (hero.skillTimers) {
      for (const id of Object.keys(hero.skillTimers)) hero.skillTimers[id] = Math.max(0, hero.skillTimers[id] - dt);
    }
  }
  if (state.phase === 'march') {
    const node = currentMainNode(state);
    if (node) state.mainNodeIndex = node.index;
    const goal = node?.distance ?? state.stage * SEGMENT;
    // Short route nodes still represent the same distance and rewards. Give the
    // team a readable stretch of walking between consecutive ordinary fights.
    const normalLeg = node && !node.legacyCheckpoint && !node.boss;
    const stride = normalLeg ? Math.min(20,Math.max(1,node.distance-mainNodeStart(state,node))/MAIN_SKIRMISH_APPROACH_SECONDS) : 20;
    state.distance = Math.min(goal, state.distance + dt * stride);
    if (state.distance >= goal) encounter(state);
    return;
  }
  state.shield = Math.max(0, state.shield - dt);
  if (state.auroraBarrier > 0) state.auroraBarrier = Math.max(0, state.auroraBarrier - dt);
  state.mark = Math.max(0, state.mark - dt);
  const enemy = state.enemy;
  // Saved battles from the first prototype acquire their stage's current identity.
  if (!enemy.mechanic) {
    const dungeon = getWorldDungeon(state);
    enemy.mechanic = enemy.elite ? dungeon.mechanic : 'basic';
    enemy.name = enemy.elite ? dungeon.bossName : dungeon.mobs[dungeon.stageInDungeon - 1];
    enemy.completedCasts = 0;
    telegraph(enemy);
  }
  for (const hero of state.party.filter(h => h.hp > 0)) {
    autoCast(state, hero);
    hero.attackTimer -= dt;
    if (hero.attackTimer <= 0 && enemy.hp > 0) {
      const pierces = hero.id === 'yaocen';
      const armored = enemy.mechanic === 'armor' || (enemy.mechanic === 'kiln' && !enemy.windup);
      const armor = armored && !pierces ? 0.5 : 1;
      const attack = normalAttack(state, hero) + innateAttackBonus(state, hero);
      enemy.hp -= Math.round(attack * (state.mark > 0 ? 1.25 : 1) * armor);
      const trait = expansionKit(hero.id)?.passive;
      let interval = trait?.effect === 'interval' ? trait.value : 1.55;
      if (hero.id === 'runner') interval = 0.78;
      if (hero.id === 'runner-sr') interval = 0.72;
      hero.attackTimer = interval * starPassives(state, hero.id).attackInterval;
      emit(state, 'attack', hero.name + ' 普攻', hero.slot);
    }
    if (enemy.hp <= 0) { win(state); return; }
  }
  if (enemy.windup > 0) {
    enemy.windup = Math.max(0, enemy.windup - dt);
    if (enemy.windup === 0) releaseBossSkill(state, state.party.filter(h => h.hp > 0));
  } else {
    if (enemy.elite) {
      enemy.heavyTimer -= dt;
      if (enemy.heavyTimer <= 0) {
        enemy.windup = 2.4;
        emit(state, 'warning', enemy.name + ' 準備' + enemy.tell);
      }
    }
    tickStrike(state, enemy, dt);
  }
  // Escorts keep fighting while the leader charges or is interrupted.
  if (enemy.pack) for (const other of enemy.pack.others) tickStrike(state, other, dt);
  if (state.party.every(h => h.hp <= 0)) {
    state.phase = 'defeat';
    emit(state, 'defeat', '小隊敗退，可以重整編隊');
  }
}

// Preserve fractional time separately for each hero when a bench member swaps in.
function trainOnTrail(state, seconds) {
  if (state.bestDistance < SEGMENT) return;
  const gain = offlineRates(state).xpPerHour * seconds / 3600;
  for (const hero of state.party) creditTrailExperience(state,hero,gain * (1 + starPassives(state, hero.id).idleXp));
}

function creditTrailExperience(state,hero,gain) {
  if (hero.level >= MAX_HERO_LEVEL) return 0;
  state.trailXpRemainders ??= {};
  const accumulated = (state.trailXpRemainders[hero.id] || 0) + gain;
  const whole = Math.floor(accumulated + 1e-10);
  state.trailXpRemainders[hero.id] = Math.max(0, accumulated - whole);
  return whole ? giveExperience(state, hero, whole) : 0;
}

export function advance(state, seconds) {
  if (state.readOnly || state.stationShelter || !Number.isFinite(seconds) || seconds <= 0) return;
  let remaining = Math.min(2, seconds);
  while (remaining > 0.000001) {
    const step = Math.min(remaining, 0.05);
    trainOnTrail(state, step);
    simulate(state, step);
    remaining -= step;
  }
}

const fail = message => ({ok:false,message});
const success = message => ({ok:true,message});

function recruitOnce(state, random, currency, week) {
  const guaranteed = countRecruitRoll(state, 'permanent');
  const roll = random() * 100;
  // No short pity: every roll uses the published rates; only the 100th roll is fixed.
  let rarity = 'UR';
  if (guaranteed) rarity = 'UR';
  else {
    let boundary = 0;
    for (const [tier, rate] of Object.entries(DRAW_RATES)) {
      boundary += rate;
      if (roll < boundary) { rarity = tier; break; }
    }
  }
  const pool = ROSTER.filter(h => h.rarity === rarity && !h.limitedOnly);
  const recruit = rarity==='UR' ? pickByShare(pool,random(),id=>urShare(week,id,guaranteed))
    : pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  const result = grantRecruit(state, recruit, currency);
  if (guaranteed) result.milestone = 100;
  return result;
}

function grantRecruit(state, recruit, currency) {
  const duplicate = state.owned.includes(recruit.id);
  migrateRecruitCopies(state, ROSTER);
  const converted = duplicate && !getBreakthrough(state,recruit).nextCopies;
  const gold = duplicate ? (converted ? MAX_DUPLICATE_GOLD[recruit.rarity] : 20) : 0;
  if (duplicate) state.coins += gold;
  else state.owned.push(recruit.id);
  const breakthrough = converted ? null : recordRecruit(state, recruit, ROSTER);
  state.drawHistory ??= [];
  state.drawHistory.unshift({id:recruit.id, duplicate, currency, ...(duplicate ? {gold,converted} : {})});
  if (state.drawHistory.length > 50) state.drawHistory.length = 50;
  const message = recruit.name + (duplicate ? '・'+(converted?'已滿突，直接折算':'重複招募，另得')+' '+gold+' 金幣' : ' 已加入名冊') +
    (breakthrough ? ' · ' + drawStarLabel(breakthrough) : '');
  emit(state, 'draw', message);
  return {hero:recruit, duplicate, message, ...(duplicate ? {gold,converted} : {}), ...(breakthrough ? {breakthrough} : {})};
}

// Why a member cannot take a seat, or '' when the move is allowed.
// Main-trail battles allow substitutions: the newcomer inherits the seat's
// health ratio and starts with skills on cooldown, so swapping never heals.
const holdsCombat = state => state.phase === 'battle' || state.stationShelter === 'battle';
export function placeMemberBlock(state, id, slot) {
  const dest = Number.isInteger(slot) && state.party[slot];
  const candidate = byId[id];
  if (state.readOnly) return '唯讀分頁無法換人';
  if (state.sideRun?.status === 'battle') return '獨立副本交戰中，結束後再換人';
  if (!dest || !candidate) return '請選擇有效的席位與隊員';
  if (dest.id === id) return candidate.name + ' 已在此席位';
  if (!state.owned.includes(id)) return candidate.name + ' 尚未招募';
  if (candidate.row !== dest.row) return candidate.name + (candidate.row === 'front' ? ' 是前排，只能放在前1或前2' : ' 是後排，只能放在後1或後2');
  if (holdsCombat(state)) {
    const origin = state.party.findIndex(member => member.id === id);
    if (origin < 0 && dest.hp <= 0) return dest.name + ' 已倒下，戰鬥結束後才能換下';
  }
  return '';
}

export function canPlaceMember(state, id, slot) {
  return !placeMemberBlock(state, id, slot);
}

function substitute(state, outgoing, id, slot) {
  const member = makeMember(state, id, slot);
  if (!holdsCombat(state)) return member;
  const ratio = outgoing.maxHp > 0 ? Math.max(0, outgoing.hp) / outgoing.maxHp : 1;
  member.hp = Math.max(1, Math.round(member.maxHp * ratio));
  member.cd = member.cdMax;
  member.skillTimers = Object.fromEntries(getHeroSkills(member).filter(skill => skill && skill.id !== 'primary' && skill.cooldown > 0)
    .map(skill => [skill.id, Math.max(1, skill.cooldown + starPassives(state, id).cooldown)]));
  return member;
}

export function act(state, type, payload = {}, random = Math.random, now = Date.now()) {
  const hero = state.party[payload?.slot];
  switch (type) {
    case 'retreatStation': {
      if (state.readOnly || state.sideBattle || state.sideRun || ['battle','turn'].includes(state.materialRun?.status))
        return fail('請先完成或退出目前副本。');
      if (state.stationShelter) return success('小隊已在驛站整備。');
      if (!['march','battle','defeat'].includes(state.phase)) return fail('目前無法返回驛站。');
      state.stationShelter = state.phase;
      // Preserve the encounter itself, but open the established out-of-combat preparation tools.
      if (state.phase === 'battle') state.phase = 'march';
      return success('已退回驛站，遠征暫停。');
    }
    case 'resumeStation': {
      if (state.readOnly || state.sideBattle || state.sideRun || ['battle','turn'].includes(state.materialRun?.status))
        return fail('請先完成或退出目前副本。');
      if (state.stationShelter === 'battle' && state.enemy) state.phase = 'battle';
      delete state.stationShelter;
      return success('繼續原本的遠征。');
    }
    case 'mainDifficulty': return requestMainDifficulty(state,payload.difficulty);
    case 'applyDeviceCredits': return applyDeviceCredits(state,payload);
    case 'hold':
    case 'skillMode': {
      if (!hero || state.readOnly) return fail('目前無法調整隊員招式');
      const mode = type==='hold' ? (skillModeFor(hero,state)==='auto' ? 'manual' : 'auto') : payload.mode;
      if (!Object.hasOwn(SKILL_MODES,mode)) return fail('請選擇有效的施放模式');
      if (mode==='auto' && !isSkillAutoUnlocked(state)) return fail('首通 200 m 後解鎖自動施放');
      hero.skillMode = mode;
      hero.hold = mode!=='auto';
      return success(hero.name+'：'+SKILL_MODES[mode]);
    }
    case 'cast': {
      const id = payload.skillId ?? 'primary';
      if (hero && !state.sideBattle && skillModeFor(hero,state)==='hold') return fail('留招中，請切換手動後施放');
      if (state.readOnly || !hero || state.phase !== 'battle' || !cast(state, hero, id)) return fail('目前無法施放');
      const name = id === 'primary' ? hero.skill : getExtraSkill(hero, id).name;
      if (state.enemy.hp <= 0) win(state);
      return success('已施放' + name);
    }
    case 'trainTarget':
    case 'trainTeam': return applyTrainingPlan(state,type,payload);
    case 'train': {
      const quote = getTrainingQuote(state, payload.id);
      if (!quote.ok || !quote.canTrain) return fail(quote.message);
      if (payload.level !== quote.level || payload.xp !== quote.xp)
        return fail('角色經驗已改變，請重新確認訓練');
      const trainee = state.party.find(h => h.id === quote.id) || makeMember(state, quote.id, -1);
      giveExperience(state, trainee, quote.cost);
      state.coins -= quote.cost;
      return success(trainee.name + ' 已升至 Lv.' + trainee.level);
    }
    case 'autoFormation': {
      if (state.readOnly || state.phase === 'battle') return fail('目前不能變更編隊');
      const plan = recommendFormation(state, ROSTER);
      if (!plan.ok) return fail(plan.message);
      if (payload.stage !== state.stage || payload.phase !== state.phase || !Array.isArray(payload.ids)
          || payload.ids.length !== 4 || plan.ids.some((id,i) => payload.ids[i] !== id))
        return fail('戰況或推薦已改變，請重新預覽。');
      if (plan.same) return fail('目前已是推薦陣容。');
      if (holdsCombat(state) && plan.ids.some((id,slot)=>placeMemberBlock(state,id,slot) && state.party[slot].id!==id))
        return fail('目前編隊會換下已倒下的隊員，請改用手動調整。');
      state.party = plan.ids.map((id, slot) => {
        const member = state.party.find(h => h.id === id);
        return member ? {...member, slot} : substitute(state,state.party[slot],id,slot);
      });
      return success('已套用推薦陣容');
    }
    case 'swap': {
      const candidate = byId[payload.id];
      const blocked = placeMemberBlock(state, payload.id, payload.slot);
      if (blocked) return fail(blocked);
      if (payload.partyIds && !state.party.every((member,i)=>member.id === payload.partyIds[i]))
        return fail('隊伍已變更，請重新選擇席位');
      const origin = state.party.findIndex(member => member.id === candidate.id);
      if (origin >= 0) {
        const moving = state.party[origin];
        state.party[origin] = {...hero, slot:origin};
        state.party[payload.slot] = {...moving, slot:payload.slot};
        return success(candidate.name + ' 與' + hero.name + ' 對調席位');
      }
      state.party[payload.slot] = substitute(state, hero, candidate.id, payload.slot);
      return success(candidate.name + ' 換下' + hero.name + (holdsCombat(state) ? '・承接目前血量' : ''));
    }
    case 'retry':
      if (state.phase !== 'defeat') return fail('隊伍仍在遠征');
      const node = currentMainNode(state);
      state.distance = node ? mainNodeStart(state,node) : (state.stage - 1) * SEGMENT;
      if (node) state.mainNodeIndex = node.index;
      state.phase = 'march';
      state.enemy = null;
      state.shield = state.mark = 0;
      state.party.forEach(refreshCombatMember);
      applyPendingMainDifficulty(state);
      emit(state, 'march', '重整後再度出發');
      return success('重新出發');
    case 'bannerDraw':
      return drawBanner(state, payload, random, ROSTER, grantRecruit, now);
    case 'equipGear':
      return equipGear(state, payload.gearId, payload.heroId);
    case 'claimGearKit':
      return claimGearKit(state);
    case 'autoEquip':
      return autoEquip(state, Array.isArray(payload.heroIds) ? payload.heroIds : []);
    case 'sellSelected':
      return sellSelected(state, payload);
    case 'expandBag':
      return expandBag(state, payload);
    case 'sellSurplus':
      return sellSurplus(state, payload.maxTier || getBagSettings(state).maxTier);
    case 'bagSettings':
      return setBagSettings(state, payload);
    case 'dismissSellReport':
      return dismissSellReport(state);
    case 'equipWeapon':
      return equipWeapon(state, payload.weaponId, payload.heroId);
    case 'topUp':
      return topUp(state, payload.id);
    case 'draw':
    case 'stoneDraw': {
      const week=recruitWeek(now);
      if (payload.weekId !== undefined && payload.weekId!==week.id) return fail('本週主打已更新，請確認新機率後再抽。');
      const ticket=type==='draw';
      const count=ticket && payload.count===undefined ? 1 : payload.count;
      if (count!==1 && count!==10) return fail('請選擇單抽或十連招募。');
      const key=ticket?'tickets':'stones';
      const cost=ticket?count:count*STONES_PER_DRAW;
      if (state.readOnly || (state[key]??0)<cost) return fail(ticket?(count===1?'需要一張里程券':'里程券不足。'):'星石不足。');
      const blocked=capacityBlock(state.owned,ROSTER.filter(h=>!h.limitedOnly && Object.hasOwn(DRAW_RATES,h.rarity)),count);
      if (blocked) return fail(blocked);
      state[key]-=cost;
      const results=Array.from({length:count},()=>recruitOnce(state,random,ticket?'ticket':'stone',week));
      if (count===1) return {ok:true,...results[0],results,weekId:week.id};
      return {ok:true,results,weekId:week.id,message:(ticket?'里程券':'')+'十連招募完成，結果已記入名冊。'};
    }
    case 'visitDungeon': {
      if (!state.dev) return fail('評測模式專用');
      if (!Number.isInteger(payload.index) || !DUNGEONS[payload.index]) return fail('副本不存在');
      const cycle = getWorldDungeon(state).cycle;
      state.stage = (cycle - 1) * STAGES_PER_CIRCUIT + (payload.index + 1) * 3 - state.worldRoute.stageOffset;
      state.practiceStage = state.stage;
      state.distance = SEGMENT * state.stage;
      state.mainNodeIndex = legacyCheckpointIndex(state.stage + (state.worldRoute?.stageOffset || 0));
      // Scale a review party to the chosen boss in the isolated review save.
      const reviewLevel = [1, 8, 17, 18, 21, 29, 48, 44, 46, 53][payload.index] + (cycle - 1) * 45;
      for (const h of state.party) {
        while (h.level < Math.min(reviewLevel, MAX_HERO_LEVEL)) giveExperience(state, h, h.xpNext - h.xp);
        refreshCombatMember(h);
        h.attackTimer = 0.4 + h.slot * 0.2;
      }
      state.shield = state.mark = 0;
      encounter(state, true);
      return success('演練：' + state.enemy.name);
    }
    case 'skipElite':
      if (!state.dev) return fail('評測模式專用');
      state.party.forEach(refreshCombatMember);
      state.stage = Math.max(3, Math.ceil(state.stage / 3) * 3);
      state.practiceStage = state.stage;
      state.distance = SEGMENT * state.stage;
      state.mainNodeIndex = legacyCheckpointIndex(state.stage + (state.worldRoute?.stageOffset || 0));
      encounter(state, true);
      return success('精英演練');
    default: return fail('未知操作');
  }
}
