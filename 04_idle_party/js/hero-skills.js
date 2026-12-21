import {expansionKit} from './roster-expansion.js?v=20261221-17b';

// Stable slot identifiers also identify each hero's saved cooldowns.
const secondary = (name, cooldown, effect, description) => ({id:'secondary', name, cooldown, effect, description});
const ultimate = (name, cooldown, effect, description) => ({id:'ultimate', name, cooldown, effect, description});
const passive = (name, description) => ({id:'passive', name, cooldown:0, description});
const hit = '對當前敵人造成相當於 2 次普攻的技能傷害。';
const burst = '對當前敵人造成相當於 4 次普攻的技能傷害。';
const mark = '標示破綻 5 秒，期間全隊普攻增傷 25%。';
const patch = '使生命比例最低的存活隊友回復 15% 最大生命。';
const interrupt = '打斷敵方蓄力，並造成相當於 1 次普攻的技能傷害。';

const kits = {
  pot: ['替前排撐盾 3 秒，降低 35% 所受傷害。',
    secondary('鉚釘敲擊', 7, 'hit', hit),
    ultimate('鍋沿之下', 24, 'ward', '保護生命比例最低的存活隊友 4 秒，使下次受擊減傷 50%。與前排盾取較強效果。'),
    passive('百鍊鍋底', '自身每次受擊少受 2 點傷害。')],
  bear: ['以重錘攻擊，傷害隨攻擊與等級成長。',
    secondary('爐錘震地', 11, 'interrupt', interrupt),
    ultimate('熔爐之怒', 25, 'burst', burst),
    passive('餘火不熄', '自身生命低於一半時，普攻傷害增加 3 點。')],
  flag: ['標記敵人 4 秒，期間全隊普攻增傷 25%。',
    secondary('探路短矢', 8, 'hit', hit),
    ultimate('全隊看旗', 22, 'rally', '立即令每名存活隊員準備好下一次普攻，沿用目標上的集火標記。'),
    passive('認路', '自身普攻命中已標記的敵人時增加 2 點傷害。')],
  medic: ['使生命比例最低的存活隊友回復 20% 最大生命。',
    secondary('快手包紮', 7, 'patch', patch),
    ultimate('最後一包', 24, 'rescue', '替生命比例最低的存活隊友備藥 5 秒。受擊後生命低於 40% 且存活時，回復 25% 最大生命，觸發一次。'),
    passive('分裝熟手', '每次施放治療都為目標額外回復 2 點生命。')],
  runner: ['向敵人衝刺，傷害隨攻擊與等級成長。',
    secondary('急件快遞', 8, 'hit', hit),
    ultimate('末班衝線', 22, 'burst', burst),
    passive('輕裝跑鞋', '自身普攻間隔由 0.85 秒縮短至 0.78 秒。')],
  nilo: ['中斷敵方蓄力並造成技能傷害。',
    secondary('記號鏢', 10, 'mark', mark),
    ultimate('逆流截擊', 22, 'break', '中斷敵方蓄力，造成相當於 3 次普攻的技能傷害。'),
    passive('伺隙', '對蓄力中的敵人普攻增加 3 點傷害。')],
  'runner-sr': ['利用滑行突擊，傷害隨攻擊與等級成長。',
    secondary('滑軌迴身', 8, 'mark', mark),
    ultimate('極光越線', 23, 'burst', burst),
    passive('順風滑行', '自身普攻間隔由 0.85 秒縮短至 0.72 秒。')],
  neon: ['以霓光連擊，傷害隨攻擊與等級成長。',
    secondary('霓環折射', 9, 'hit', hit),
    ultimate('極譜迴旋', 26, 'burst', burst),
    passive('殘光追擊', '對生命不足一半的敵人普攻增加 4 點傷害。')],
  yaocen: ['突刺對裝甲敵人額外造成 50% 技能傷害。',
    secondary('裂隙測距', 11, 'mark', mark),
    ultimate('貫甲航線', 25, 'pierce', '造成相當於 3 次普攻的技能傷害，對裝甲敵人提高至 5 次。'),
    passive('識甲', '自身普攻打中裝甲敵人時，穿透其普攻減傷。')],
  kuroha: ['治療生命比例最低的隊友 35% 最大生命；目標生命不高於 35% 時改補 45%。',
    secondary('櫻羽結', 9, 'ward', '保護生命比例最低的存活隊友 4 秒，使下次受擊減傷 50%。'),
    ultimate('滿庭櫻雨', 27, 'partyHeal', '使全體存活隊員各回復 22% 最大生命。'),
    passive('心音相和', '對生命低於一半的隊友，治療量增加 15%。')],
  queen: ['射出創星之矢，造成三倍基礎攻擊加四倍等級的傷害。',
    secondary('虹冕星環', 9, 'mark', mark),
    ultimate('創星王冠', 25, 'starfall', '對當前敵人造成相當於 6 次普攻的技能傷害。'),
    passive('群星拱冕', '普攻命中已標記的敵人時額外造成 6 點傷害。')],
  frostbear: ['舉起星形冰盾，打斷敵人當下的蓄力，並使全隊 4 秒內所受傷害降低 40%。與其他護盾取較強效果。',
    secondary('冰稜盾擊', 8, 'hit', hit),
    ultimate('北辰護送', 26, 'rearWard', '為每名存活後排各掛一枚守星，5 秒內下一次受擊減傷 50%。與極光壁壘取較強效果。'),
    passive('霜地紮根', '極光壁壘生效時，奧洛每次受擊再少受 3 點傷害。')],
  selevna: ['為生命比例最低的存活隊友回復 40% 最大生命。',
    secondary('流星庇護', 10, 'ward', '守護生命比例最低的存活隊友 4 秒，下次受擊減傷 50%。'),
    ultimate('銀河回春', 24, 'partyHeal', '使全體存活隊員各回復 22% 最大生命。'),
    passive('星脈共鳴', '每次治療都為每名獲得治療的隊友額外回復 4 點生命。')]
};

export function getHeroSkills(hero) {
  const extra = expansionKit(hero?.id);
  if (extra) return [extra.primary,extra.secondary,extra.ultimate,extra.passive];
  const kit = kits[hero?.id];
  if (!kit) return [];
  const [description, second, finisher, innate] = kit;
  return [{id:'primary', name:hero.skill, cooldown:hero.cdMax ?? hero.cd, description}, second, finisher, innate];
}

export function getExtraSkill(hero, id) {
  if (id !== 'secondary' && id !== 'ultimate') return;
  const extra = expansionKit(hero.id);
  if (extra) return extra[id];
  if (id === 'secondary') return kits[hero.id]?.[1];
  if (id === 'ultimate') return kits[hero.id]?.[2];
}

export function skillCooldown(hero, id) {
  return id === 'primary' ? hero.cd : (hero.skillTimers?.[id] || 0);
}

export function isSkillAutoUnlocked(state) {
  return state.bestDistance >= 200;
}

export const SKILL_MODES = Object.freeze({auto:'自動',hold:'留招',manual:'手動'});
export function skillModeFor(hero,state) {
  if (hero?.skillMode === 'hold') return 'hold';
  if (hero?.skillMode === 'manual' || (!hero?.skillMode && hero?.hold)) return 'manual';
  return isSkillAutoUnlocked(state) ? 'auto' : 'manual';
}
