// 五章、每章十二關，三種玩法輪流。每章多一種花樣：炸彈、冰封、上鎖的寶物、盤面旋轉、全部混合。
// 步數與星等分數由 tests/tune.mjs 依模擬結果寫進 tuning.js。
import { TUNING } from './tuning.js?v=s22';
export const CHAPTER = 12;
const F = [
  [{}, { bomb: 1 }, { bomb: 1 }, { bomb: 2 }],
  [{ ice: 5 }, { ice: 7 }, { ice: 6, bomb: 1 }, { ice: 9, bomb: 1 }],
  [{ lock: 1 }, { lock: 2, bomb: 1 }, { lock: 2, ice: 6 }, { lock: 3, bomb: 2 }],
  [{ turn: 6 }, { turn: 6, ice: 7 }, { turn: 5, bomb: 1 }, { turn: 5, lock: 2 }],
  [{ turn: 6, ice: 8 }, { lock: 2, ice: 7, bomb: 2 }, { turn: 5, lock: 2, ice: 7 }, { turn: 5, lock: 3, ice: 6, bomb: 2 }],
];
const o = (len, m = '') => ({ len, ...(m.includes('r') && { reverse: true }), ...(m.includes('t') && { two: true }), ...(m.includes('s') && { rotate: true }) });
// r 倒著點、t 只點金框、s 盤面旋轉
const ROUNDS = [
  [[o(3), o(4), o(4)], [o(3), o(3, 'r'), o(4, 'r')], [o(5, 't'), o(4, 's'), o(6, 'ts')], [o(4), o(4, 'r'), o(5, 's')]],
  [[o(4), o(5), o(5)], [o(4, 'r'), o(5, 'r'), o(5, 'r')], [o(6, 't'), o(6, 't'), o(7, 't')], [o(5), o(5, 's'), o(5, 'r')]],
  [[o(5), o(5, 's'), o(6)], [o(5, 'r'), o(5, 's'), o(6, 'r')], [o(7, 't'), o(7, 'ts'), o(8, 't')], [o(5, 's'), o(5, 'r'), o(5, 'rs')]],
  [[o(5), o(6), o(6), o(6)], [o(5, 's'), o(5, 'rs'), o(6, 's')], [o(8, 't'), o(6, 'r'), o(8, 'ts')], [o(6), o(6, 's'), o(6, 'r'), o(6, 'rs')]],
  [[o(6), o(6, 'r'), o(7)], [o(8, 't'), o(8, 'ts'), o(9, 'ts')], [o(6, 's'), o(6, 'rs'), o(7, 'r')], [o(7), o(7, 'r'), o(9, 'ts'), o(7, 's')]],
];
// 全對時的分數，用來訂記憶關的星等
export const recallMax = L => 300 + L.treasure * 200 + L.rounds.reduce((a, r) => { const n = r.two ? Math.ceil(r.len / 2) : r.len; return a + n * 50 + n * (n - 1) / 2 * 15 + r.len * 60; }, 0);
export const LEVELS = Array.from({ length: 60 }, (_, i) => {
  const c = Math.floor(i / CHAPTER), k = Math.floor(i % CHAPTER / 3), mode = ['recall', 'tap', 'swap'][i % 3], step = c * 4 + k;
  if (mode === 'recall') {
    const L = { mode, side: 6, colors: 5, treasure: Math.min(4, 2 + Math.floor(step / 6)), mine: step ? Math.min(3, 1 + Math.floor(step / 7)) : 0, rounds: ROUNDS[c][k] }, max = recallMax(L);
    return { ...L, marks: [max - 500, max - 200] };
  }
  const f = F[c][k], L = { mode, side: step < 2 ? 6 : c > 2 && k > 1 ? 8 : 7, colors: mode === 'tap' ? 4 : 5, treasure: 3 + Math.floor(step / 6), mine: 1 + Math.floor(step / 6) };
  if (f.bomb) { L.bombs = { every: f.bomb > 1 ? 4 : 5, seconds: mode === 'tap' ? 20 : 22 - c, max: f.bomb }; L.defuse = f.bomb + 1; }
  if (f.ice) L.ice = f.ice; if (f.lock) L.locked = f.lock; if (f.turn) L.turn = f.turn;
  const [moves, two, three] = TUNING[i] || [99, 0, 0];
  return { ...L, moves, marks: [two, three] };
});
export const CHALLENGES = {
  recall: { mode: 'recall', side: 6, colors: 5, treasure: 0, mine: 0, endless: true },
  tap: { mode: 'tap', side: 7, colors: 4, treasure: 4, mine: 2, seconds: 90, bombs: { every: 6, seconds: 14, max: 2 } },
  swap: { mode: 'swap', side: 7, colors: 5, treasure: 4, mine: 2, seconds: 90, bombs: { every: 6, seconds: 18, max: 2 } },
};
// 單獨挑戰的記憶關：每過兩輪加長一顆，四輪後依序混入反向、兩色、旋轉
export function endlessRound(n) {
  const len = Math.min(10, 3 + Math.floor(n / 2)), r = { len };
  if (n >= 4) { const t = n % 4; if (t === 1) r.reverse = true; if (t === 2) { r.two = true; r.len = Math.max(5, len); } if (t === 3) r.rotate = true; }
  return r;
}
