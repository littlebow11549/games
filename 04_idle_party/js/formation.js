import {expansionKit, heroDuty} from './roster-expansion.js?v=20261221-17b';
import {getWorldDungeon} from './dungeons.js?v=20261215-R3.3';

// Bonuses express what each skill actually does against the upcoming boss.
// Levels can outweigh a matchup bonus for a substantially better-trained hero.
const counters = {
  pot: {charge:28, alternate:20, armor:10},
  yaocen: {armor:38},
  nilo: {mend:44, tide:17, alternate:16},
  kuroha: {tide:26, alternate:23},
  selevna: {tide:31, alternate:24},
  queen: {armor:19, mend:13},
  frostbear: {charge:22, tide:31, mend:24, alternate:25},
  medic: {tide:20, alternate:16},
  neon: {armor:18},
  bear: {armor:10}
};
const tactics = {
  pot:'撐住保護兩名前排', bear:'重錘猛擊造成直接傷害',
  runner:'快速普攻持續輸出', 'runner-sr':'快速普攻配合突擊',
  yaocen:'裂道衝刺補足前排爆發', nilo:'斷流可中斷首領蓄力',
  flag:'指路旗標記目標，強化全隊普攻', medic:'急件每 10 秒可救援一名隊員',
  queen:'創星王冠能造成六倍普攻技能傷害', selevna:'星泉祝禱可快速治療重傷隊員',
  frostbear:'極光壁壘可中斷蓄力，北辰護送保護兩名後排',
  kuroha:'心櫻療癒能救援瀕危隊員', neon:'霓光連擊補足後排傷害'
};
const matchupFit = {
  charge:{brace:26,interrupt:21,ward:16}, armor:{pierce:34,brace:15},
  tide:{rearWard:32,partyHeal:25,mend:19}, mend:{interrupt:36,break:32},
  alternate:{partyHeal:23,ward:19,brace:16}
};
function expansionFit(hero,matchup) {
  const kit = expansionKit(hero.id);
  if (!kit) return {fit:0,reason:hero.skill};
  const weights = matchupFit[matchup] || {};
  const moves = [kit.primary,kit.secondary,kit.ultimate];
  const best = moves.reduce((a,b) => (weights[b.effect] || 0) > (weights[a.effect] || 0) ? b : a);
  return {fit:weights[best.effect] || 0,reason:best.name+'：'+best.description};
}

function bestPair(candidates, scorePair) {
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < candidates.length; i++) {
    for (let j = i + 1; j < candidates.length; j++) {
      const a = candidates[i], b = candidates[j];
      const score = a.score + b.score + scorePair(a, b);
      if (score > bestScore) { bestScore = score; best = [a,b]; }
    }
  }
  return best;
}

export function recommendFormation(state, roster) {
  const dungeon = getWorldDungeon(state);
  const owned = new Set(state.owned);
  const candidates = roster.filter(h => owned.has(h.id)).map(h => {
    const current = state.party.find(member => member.id === h.id);
    const level = current?.level || state.training?.[h.id]?.level || 1;
    const matchup = {undertow:'tide', kiln:'armor', gust:'alternate', chime:'mend', dawn:'alternate'}[dungeon.mechanic] || dungeon.mechanic;
    const added = expansionFit(h,matchup);
    const fit = counters[h.id]?.[matchup] || added.fit;
    const score = level * 2 + h.attack + h.baseHp / 30 + fit + (current ? 0.1 : 0);
    let reason = tactics[h.id] || added.reason;
    if (dungeon.mechanic === 'armor' && h.id === 'yaocen') reason = '裂道衝刺對鉚甲額外增傷';
    if (dungeon.mechanic === 'armor' && h.id === 'neon') reason = '霓光連擊穿過普攻減傷';
    if (dungeon.mechanic === 'mend' && h.id === 'nilo') reason = '斷流可打斷繭母回血';
    return {id:h.id, row:h.row, name:h.name, rarity:h.rarity, level, score, reason};
  });
  const fronts = bestPair(candidates.filter(h => h.row === 'front'), () => 0);
  const fastAttacks = fronts?.some(h => h.id.startsWith('runner'));
  const backs = bestPair(candidates.filter(h => h.row === 'back'), (a,b) => {
    const heals = [...(fronts || []),a,b].filter(hero => heroDuty(hero.id) === 'heal').length;
    const support = heals === 1 ? 22 : 0;
    return support + (fastAttacks && (a.id === 'flag' || b.id === 'flag') ? 12 : 0);
  });
  if (!fronts || !backs) return {ok:false, message:'持有隊員不足，需有兩名前排及兩名後排。'};

  // Keep returning heroes in their former seats, including ties in combat value.
  const selected = [...fronts,...backs];
  const slots = [0,1,2,3].map(i => selected.find(h => h.id === state.party[i]?.id && h.row === (i < 2 ? 'front' : 'back')));
  const remaining = selected.filter(h => !slots.includes(h));
  for (let i = 0; i < slots.length; i++) {
    if (!slots[i]) slots[i] = remaining.splice(remaining.findIndex(h => h.row === (i < 2 ? 'front' : 'back')),1)[0];
  }
  return {ok:true, stage:state.stage, phase:state.phase, dungeon, slots, ids:slots.map(h=>h.id),
    same:slots.every((h,i)=>state.party[i]?.id === h.id)};
}
