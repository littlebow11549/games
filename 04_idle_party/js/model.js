/* The model owns progression and combat. Rendering reads this state without mutating it. */
const profiles = [
  ['pot', '陶阿圓', 'N', 'front', '補鍋匠', '撐住', 12, 112, 5, null],
  ['bear', '鋼爐・貝恩霍夫', 'SSR', 'front', '重錘前衛', '重錘猛擊', 8, 126, 8, 13],
  ['flag', '岑向野', 'N', 'back', '報路手', '指路旗', 9, 72, 5, null],
  ['medic', '溫小扣', 'N', 'back', '跑腿藥工', '急件', 10, 76, 4, null],
  ['runner', '林澈', 'N', 'front', '學園跑腿學生', '疾行撞擊', 7, 85, 7, 10],
  ['nilo', '妮洛・賽恩', 'R', 'back', '游擊手', '斷流', 10, 84, 7, 53],
  ['runner-sr', '林澈', 'SR', 'front', '疾走先鋒', '追風突擊', 7, 102, 9, 188],
  ['neon', '霓嵐・赫絲', 'UR', 'back', '霓光突襲', '霓光連擊', 8, 92, 12, 1],
  ['queen', '瑟菲菈・創星女王', 'RAINBOW', 'back', '星圖典藏', '創星', 0, 0, 0, 5]
];
export const ROSTER = profiles.map(([id,name,rarity,row,role,skill,cd,baseHp,attack,sourceId]) =>
  ({id,name,rarity,row,role,skill,cd,baseHp,attack,sourceId}));
const byId = Object.fromEntries(ROSTER.map(hero => [hero.id, hero]));
const starters = ['pot', 'bear', 'flag', 'medic'];
export const PITY_MAX = 10;
export const DRAW_RATES = {N: 60, R: 25, SR: 10, SSR: 4, UR: 1};
const SEGMENT = 100;
const xpNeeded = level => 10 + level * 5;

function makeMember(state, id, slot) {
  const hero = byId[id];
  const record = state.training[id] || {level: 1, xp: 0};
  const maxHp = hero.baseHp + (record.level - 1) * 7;
  return {...hero, ...record, slot, maxHp, hp: maxHp, xpNext: xpNeeded(record.level),
    cd: 0, cdMax: hero.cd, hold: false, attackTimer: 0.4 + slot * 0.2};
}

export function createState(dev = false) {
  const state = {version: 1, dev, phase:'march', distance:0, bestDistance:0, party:[],
    training:{}, enemy:null, coins:0, tickets:dev ? 10 : 0, pity:0, pityMax:PITY_MAX,
    owned:dev ? ROSTER.filter(h => h.rarity !== 'RAINBOW').map(h => h.id) : [...starters, 'runner'],
    stage:1, victories:0, shield:0, mark:0, events:[], seq:0, lastEvent:null, offline:null,
    savedAt:0, xpRemainder:0, coinRemainder:0};
  state.party = starters.map((id, slot) => makeMember(state, id, slot));
  emit(state, 'march', '遠征小隊出發');
  return state;
}

function emit(state, type, text, slot) {
  state.lastEvent = {seq: ++state.seq, type, text, slot};
  state.events.push(state.lastEvent);
  if (state.events.length > 24) state.events.shift();
}

function giveExperience(state, hero, amount) {
  hero.xp += amount;
  while (hero.xp >= hero.xpNext) {
    hero.xp -= hero.xpNext;
    hero.level++;
    hero.xpNext = xpNeeded(hero.level);
    hero.maxHp += 7;
    if (hero.hp > 0) hero.hp += 7;
  }
  state.training[hero.id] = {level:hero.level, xp:hero.xp};
}

export function offlineRates(state) {
  const cleared = Math.floor(state.bestDistance / SEGMENT);
  return {xpPerHour:20 * cleared, coinsPerHour:cleared ? 40 + 20 * cleared : 0};
}

export function settleOffline(state, now) {
  const seconds = state.savedAt ? Math.max(0, Math.min(43200, (now - state.savedAt) / 1000)) : 0;
  state.savedAt = Math.max(state.savedAt, now);
  state.offline = null;
  if (!seconds || !state.bestDistance) return;
  const rates = offlineRates(state);
  const exp = rates.xpPerHour * seconds / 3600 + state.xpRemainder;
  const gold = rates.coinsPerHour * seconds / 3600 + state.coinRemainder;
  const xpPerHero = Math.floor(exp);
  const coins = Math.floor(gold);
  state.xpRemainder = exp - xpPerHero;
  state.coinRemainder = gold - coins;
  if (!xpPerHero && !coins) return;
  state.coins += coins;
  const heroes = state.party.map(h => {
    const from = h.level;
    giveExperience(state, h, xpPerHero);
    return {id:h.id, name:h.name, from, to:h.level, xp:h.xp, xpNext:h.xpNext};
  });
  state.offline = {seconds, xpPerHero, coins, heroes};
}

function encounter(state, forceElite = false) {
  const elite = forceElite || state.stage % 3 === 0;
  const maxHp = Math.round((elite ? 210 : 95) * (1 + (state.stage - 1) * 0.38));
  state.phase = 'battle';
  state.enemy = {name:elite ? '銅角遺衛' : ['苔牙獾', '霧林巡獸'][state.stage % 2],
    elite, maxHp, hp:maxHp, windup:0, heavyTimer:elite ? 2.8 : 0, attackTimer:1.4};
  emit(state, 'encounter', '遭遇' + state.enemy.name);
}

function win(state) {
  const distance = state.stage * SEGMENT;
  if (distance > state.bestDistance) {
    state.bestDistance = distance;
    state.tickets++;
  }
  const xp = 14 + state.stage * 2;
  state.coins += 7 + state.stage;
  for (const hero of state.party) {
    giveExperience(state, hero, xp);
    hero.hp = Math.min(hero.maxHp, Math.max(1, hero.hp) + Math.ceil(hero.maxHp * 0.28));
  }
  state.enemy = null;
  state.shield = 0;
  state.mark = 0;
  state.phase = 'march';
  state.stage++;
  state.victories++;
  emit(state, 'victory', '路段肅清，每位隊員獲得 ' + xp + ' 經驗');
}

function cast(state, hero) {
  if (!state.enemy || hero.hp <= 0 || hero.cd > 0) return false;
  const enemy = state.enemy;
  switch (hero.id) {
    case 'pot': state.shield = 3; break;
    case 'flag': state.mark = 4; break;
    case 'medic': {
      const ally = state.party.filter(h => h.hp > 0).sort((a,b) => a.hp/a.maxHp - b.hp/b.maxHp)[0];
      ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.2));
      break;
    }
    case 'nilo':
      if (enemy.windup > 0) { enemy.windup = 0; enemy.heavyTimer = 8; }
      enemy.hp -= 10 + hero.level * 2;
      break;
    default: enemy.hp -= hero.attack * 2 + hero.level * 3;
  }
  hero.cd = hero.cdMax;
  emit(state, 'cast', hero.name + '・' + hero.skill, hero.slot);
  return true;
}

function hit(state, hero, amount) {
  const shield = hero.row === 'front' && state.shield > 0;
  hero.hp = Math.max(0, hero.hp - Math.round(amount * (shield ? 0.65 : 1)));
}

function simulate(state, dt) {
  if (state.phase === 'defeat') return;
  for (const hero of state.party) hero.cd = Math.max(0, hero.cd - dt);
  if (state.phase === 'march') {
    state.distance = Math.min(state.stage * SEGMENT, state.distance + dt * 20);
    if (state.distance >= state.stage * SEGMENT) encounter(state);
    return;
  }
  state.shield = Math.max(0, state.shield - dt);
  state.mark = Math.max(0, state.mark - dt);
  const enemy = state.enemy;
  for (const hero of state.party.filter(h => h.hp > 0)) {
    const canHeal = hero.id !== 'medic' || state.party.some(h => h.hp > 0 && h.hp < h.maxHp * 0.9);
    if (!hero.hold && canHeal && hero.cd <= 0) cast(state, hero);
    hero.attackTimer -= dt;
    if (hero.attackTimer <= 0 && enemy.hp > 0) {
      enemy.hp -= Math.round((hero.attack + hero.level) * (state.mark > 0 ? 1.25 : 1));
      hero.attackTimer = hero.id.startsWith('runner') ? 0.85 : 1.55;
      emit(state, 'attack', hero.name + ' 普攻', hero.slot);
    }
    if (enemy.hp <= 0) { win(state); return; }
  }
  const living = state.party.filter(h => h.hp > 0);
  const frontline = living.filter(h => h.row === 'front');
  const targets = frontline.length ? frontline : living;
  if (enemy.windup > 0) {
    enemy.windup = Math.max(0, enemy.windup - dt);
    if (enemy.windup === 0) {
      for (const hero of targets) hit(state, hero, 30 + 8 * state.stage);
      emit(state, 'heavy', '銅角遺衛撞擊隊列', targets[0].slot);
      enemy.heavyTimer = 7;
    }
  } else {
    if (enemy.elite) {
      enemy.heavyTimer -= dt;
      if (enemy.heavyTimer <= 0) {
        enemy.windup = 2.4;
        emit(state, 'warning', '銅角遺衛準備重擊');
      }
    }
    enemy.attackTimer -= dt;
    if (enemy.attackTimer <= 0) {
      const target = targets[(state.seq + state.stage) % targets.length];
      hit(state, target, 6 + state.stage * 3);
      enemy.attackTimer = 1.65;
      emit(state, 'enemyAttack', enemy.name + ' 擊中' + target.name, target.slot);
    }
  }
  if (state.party.every(h => h.hp <= 0)) {
    state.phase = 'defeat';
    emit(state, 'defeat', '小隊敗退，可以重整編隊');
  }
}

export function advance(state, seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  let remaining = Math.min(2, seconds);
  while (remaining > 0.000001) {
    const step = Math.min(remaining, 0.05);
    simulate(state, step);
    remaining -= step;
  }
}

const fail = message => ({ok:false,message});
const success = message => ({ok:true,message});

export function act(state, type, payload = {}, random = Math.random) {
  const hero = state.party[payload.slot];
  switch (type) {
    case 'hold':
      if (!hero) return fail('未選擇隊員');
      hero.hold = !hero.hold;
      return success(hero.hold ? '關鍵招式已預留' : '恢復自動施放');
    case 'cast':
      if (!hero || state.phase !== 'battle' || !cast(state, hero)) return fail('目前無法施放');
      if (state.enemy.hp <= 0) win(state);
      return success('已施放' + hero.skill);
    case 'swap': {
      const candidate = byId[payload.id];
      if (state.phase === 'battle') return fail('交戰中，請在行軍或敗退時換人');
      if (!hero || !candidate || !state.owned.includes(candidate.id) || candidate.row !== hero.row)
        return fail('請選擇已持有且同排的隊員');
      if (state.party.some(h => h.id === candidate.id)) return fail('這名隊員已上陣');
      state.party[hero.slot] = makeMember(state, candidate.id, hero.slot);
      return success(candidate.name + ' 加入隊伍');
    }
    case 'retry':
      if (state.phase !== 'defeat') return fail('隊伍仍在遠征');
      state.distance = state.bestDistance;
      state.stage = state.bestDistance / SEGMENT + 1;
      state.phase = 'march';
      state.enemy = null;
      state.shield = state.mark = 0;
      for (const h of state.party) { h.hp = h.maxHp; h.cd = 0; }
      emit(state, 'march', '重整後再度出發');
      return success('重新出發');
    case 'draw': {
      if (!state.tickets) return fail('需要一張里程券');
      const roll = random() * 100;
      let rarity = 'UR';
      if (state.pity === PITY_MAX - 1) rarity = roll < 80 ? 'SSR' : 'UR';
      else {
        let boundary = 0;
        for (const [tier, rate] of Object.entries(DRAW_RATES)) {
          boundary += rate;
          if (roll < boundary) { rarity = tier; break; }
        }
      }
      const pool = ROSTER.filter(h => h.rarity === rarity);
      const recruit = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
      state.tickets--;
      state.pity = ['UR','SSR'].includes(rarity) ? 0 : state.pity + 1;
      const duplicate = state.owned.includes(recruit.id);
      if (duplicate) state.coins += 20;
      else state.owned.push(recruit.id);
      const message = recruit.name + (duplicate ? '・重複轉為 20 金幣' : ' 已加入名冊');
      emit(state, 'draw', message);
      return {...success(message), hero:recruit, duplicate};
    }
    case 'skipElite':
      if (!state.dev) return fail('評測模式專用');
      state.party.forEach(h => { h.hp = h.maxHp; h.cd = 0; });
      state.stage = Math.max(3, Math.ceil(state.stage / 3) * 3);
      state.distance = SEGMENT * state.stage;
      encounter(state, true);
      return success('精英演練');
    default: return fail('未知操作');
  }
}
