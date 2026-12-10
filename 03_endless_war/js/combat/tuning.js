// 佔位數值表（批次 1）：直接沿用灰模 proto/js/config.js 的數值，只用來驗證手感與核心迴圈，不是正式數值。
// 批次 2 由 ⑦ 的 data/combat/*.json 取代。預期介面（鍵名與下方常數相同，單位：公尺、秒、每秒）：
//   data/combat/common.json  → { common: COMMON, ult: ULT, meter: METER, summon: SUMMON, difficulty: DIFFICULTY }
//   data/combat/heroes.json  → { heroes: [HEROES[i] 同欄位：id,name,short,role,color,css,hp,radius,height,attack{...},skill{...}] }
//   data/combat/enemies.json → { enemies: { grunt, shooter, core, dummy } }（欄位同 ENEMIES）
//   data/combat/bosses.json  → { bosses: { zhuyan: BOSS 同欄位 } }，關卡以 levels.js 的 boss 鍵選用
//   鏡頭 CAM 屬於骨架（直式／橫式兩組，與灰模一致），不放進 data/combat。
// 載入方式：core/loader.js fetchJSON() → applyTuning(json)，再建立戰鬥。applyTuning 只覆寫已存在的鍵。
export const CAM = {
  yaw: 0,             // 0 = 畫面上方是北；?cam=iso 改成 45 度斜角
  follow: 9,          // 跟隨平滑率（1 - exp(-rate*dt)）
  lookAhead: 1.3,
  // 橫式：固定距離
  landscape: { fov: 40, pitch: 52, dist: 14.5, distBoss: 17.5, focusZ: -1.0, shadow: 20, bossBias: { x: 0.3, z: 0.3, max: 4 } },
  // 直式：依畫面寬度換算距離，保證橫向至少看到 width 公尺；角色放在畫面中上方，避開下方拇指操作區
  portrait: { fov: 55, pitch: 56, width: 11.5, widthBoss: 15.5, focusZ: 2.2, shadow: 28, bossBias: { x: 0.4, z: 0.25, max: 5 } },
};

export const COMMON = {
  speed: 6.2,
  attackMoveScale: 0.35,
  dodgeDist: 4.2,
  dodgeTime: 0.18,
  dodgeIframe: 0.28,
  dodgeCd: 0.45,
  hurtIframe: 0.6,
  switchCd: 0.8,
  tagInRadius: 2.4,
  tagInDmg: 8,
  bufferWindow: 0.18,
};

export const HEROES = [
  {
    id: 'weiyan', name: '衛焰', short: '焰', role: '火焰近戰', color: 0xe8552c, css: '#e8552c',
    hp: 130, radius: 0.42, height: 1.7,
    attack: {
      name: '火拳連擊', kind: 'combo', interval: 0.24, comboReset: 0.6,
      hits: [
        { dmg: 13, arc: 110, range: 2.0, knock: 4, stop: 0.05, shake: 0.12 },
        { dmg: 13, arc: 110, range: 2.0, knock: 4, stop: 0.05, shake: 0.12 },
        { dmg: 26, arc: 150, range: 2.5, knock: 10, stop: 0.09, shake: 0.28 },
      ],
    },
    skill: { name: '爆炎衝刺', kind: 'flameDash', cd: 4.5, dist: 6.5, time: 0.22, dmg: 20, width: 1.6, knock: 6, burstDmg: 30, burstRadius: 2.8 },
  },
  {
    id: 'shenting', name: '沈霆', short: '霆', role: '雷電中距離', color: 0x6f6cff, css: '#6f6cff',
    hp: 110, radius: 0.4, height: 1.8,
    attack: {
      name: '雷槍突刺', kind: 'thrust', interval: 0.36, comboReset: 0.7,
      hits: [
        { dmg: 12, length: 4.0, width: 1.1, knock: 5, stop: 0.05, shake: 0.12 },
        { dmg: 12, length: 4.0, width: 1.1, knock: 5, stop: 0.05, shake: 0.12 },
        { dmg: 22, length: 5.2, width: 1.4, knock: 9, stop: 0.08, shake: 0.24 },
      ],
    },
    skill: { name: '連鎖閃電', kind: 'chain', cd: 6, range: 9, hop: 4.8, jumps: 5, dmg: 26, decay: 0.85, stun: 0.6 },
  },
  {
    id: 'baizhi', name: '白芷', short: '芷', role: '九尾狐火', color: 0x3fd0a8, css: '#3fd0a8',
    hp: 95, radius: 0.38, height: 1.55,
    attack: { name: '遠程狐火', kind: 'foxfire', interval: 0.3, dmg: 10, speed: 15, range: 13, knock: 2.5 },
    skill: { name: '治療區・淨化', label: '治療淨化', kind: 'healZone', cd: 9, radius: 3.4, time: 5, hps: 14, offFieldRatio: 0.5 },
  },
];

export const ULT = {
  name: '合力技', castTime: 0.9, radius: 9.5, dmg: 120, stun: 2.0, bossStun: 1.0, healRatio: 0.5, revive: 0.3,
};

export const METER = { perDamage: 0.12, perHurt: 3, max: 100 };

export const ENEMIES = {
  grunt: { name: '異化兵', hp: 40, speed: 3.4, radius: 0.45, dmg: 9, range: 1.6, windup: 0.5, lunge: 6, recover: 0.6 },
  shooter: { name: '腐蝕射手', hp: 30, speed: 2.8, radius: 0.4, dmg: 6, keep: 7, aim: 0.55, cd: 1.9, shotSpeed: 9, dot: 3, dotTime: 3 },
  core: { name: '異化核心', hp: 140, radius: 0.9, spawnEvery: 5, cap: 7 },
  dummy: { name: '訓練假人', hp: 9999, radius: 0.45 },
};

export const BOSS = {
  name: '朱厭', title: '巨獸・朱厭', hp: 1100, radius: 1.8, speed: 2.4, knockScale: 0.05, staggerMult: 1.5,
  attackGap: [0.6, 1.0],
  slam: { radius: 3.2, windup: 1.0, dmg: 22, knock: 7 },
  sweep: { radius: 6.5, arc: 110, windup: 0.85, dmg: 18, knock: 10 },
  charge: { width: 2.6, length: 15, windup: 1.1, speed: 16, dmg: 25, knock: 12, stagger: 1.8 },
  triple: { radius: 2.8, windup: 0.8, gap: 0.35, dmg: 20, knock: 6 },
  summonAt: [0.66, 0.33],
  phase2: 0.5,
};

export const SUMMON = { name: '召喚：朱厭', time: 7, slams: 3, dmg: 90, radius: 3.6, windup: 0.55 };

// 難度倍率（提案佔位，⑦ 交付後以 data/combat/common.json 的 difficulty 取代）
export const DIFFICULTY = {
  easy: { enemyDmg: 0.7, enemyHp: 0.8 },
  normal: { enemyDmg: 1, enemyHp: 1 },
  hard: { enemyDmg: 1.3, enemyHp: 1.25 },
};

const TABLES = { COMMON, ULT, METER, SUMMON, ENEMIES, BOSS, DIFFICULTY };

/** 以 JSON 覆寫佔位數值（就地修改，模組間共用同一份物件）。只接受已存在的鍵，回傳被忽略的鍵。 */
export function applyTuning(json = {}) {
  const ignored = [];
  const merge = (dst, src, path) => {
    for (const [k, v] of Object.entries(src)) {
      if (!(k in dst)) { ignored.push(path + k); continue; }
      if (v && typeof v === 'object' && !Array.isArray(v) && typeof dst[k] === 'object') merge(dst[k], v, `${path}${k}.`);
      else dst[k] = v;
    }
  };
  for (const [name, table] of Object.entries(TABLES)) if (json[name]) merge(table, json[name], `${name}.`);
  if (Array.isArray(json.HEROES)) json.HEROES.forEach((h, i) => { if (HEROES[i]) merge(HEROES[i], h, `HEROES.${i}.`); });
  return ignored;
}
