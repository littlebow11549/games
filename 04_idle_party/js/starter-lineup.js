// The public UID is assigned by the server. Use its digits to shuffle the eligible
// roster identically even if a registration is retried before its first cloud save.
const starterRanks = new Set(['N', 'R', 'SR']);
const legacyDuties = {pot:'guard', runner:'attack', 'runner-sr':'attack', medic:'heal', flag:'control', nilo:'control'};
const duty = hero => hero.duty || legacyDuties[hero.id];

export function drawStarterLineup(roster, uid) {
  if (typeof uid !== 'string' || !/^SJ-[0-9A-F]{16}$/i.test(uid))
    throw Error('需要有效的遊玩編號才能建立起始隊伍。');
  const deck = roster.filter(hero => starterRanks.has(hero.rarity) && !hero.limitedOnly && !hero.upcoming);
  // Fisher–Yates with a per-account repeatable sequence; this is separate from the recruitment pools.
  let seed = 2166136261;
  for (const digit of uid.slice(3).toUpperCase()) seed = Math.imul(seed ^ digit.charCodeAt(0), 16777619);
  for (let i = deck.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const rows = ['front', 'front', 'back', 'back'];
  function find(party, minDuties, balanced) {
    const slot = party.length;
    if (slot === 4 && new Set(party.map(duty).filter(Boolean)).size < minDuties) return null;
    if (slot === 5) return party.map(hero => hero.id);
    for (const hero of deck) {
      if (rows[slot] && hero.row !== rows[slot]) continue;
      if (party.some(other => other.name === hero.name || other.id === hero.id)) continue;
      if (balanced && ((slot === 0 && duty(hero) !== 'guard') || (slot === 2 && duty(hero) !== 'heal'))) continue;
      const result = find([...party, hero], minDuties, balanced);
      if (result) return result;
    }
    return null;
  }
  const balanced = find([], 4, true);
  if (balanced) return balanced;
  // Older or smaller rosters can lack one of the four tactical roles.
  for (let minDuties = 4; minDuties >= 0; minDuties--) {
    const available = find([], minDuties, false);
    if (available) return available;
  }
  throw Error('可用名冊無法配齊兩名前衛、兩名後衛與一名替補。');
}
