// 樣本九關：三種玩法輪流。marks 是兩顆、三顆星的分數。
export const LEVELS = [
  { mode: 'recall', side: 6, colors: 5, treasure: 2, mine: 0, rounds: [{ len: 3 }, { len: 4 }, { len: 4 }], marks: [1100, 1700] },
  { mode: 'tap', side: 6, colors: 4, treasure: 3, mine: 1, moves: 14, marks: [1700, 2900] },
  { mode: 'swap', side: 6, colors: 5, treasure: 3, mine: 1, moves: 16, marks: [2000, 3400] },
  { mode: 'recall', side: 6, colors: 5, treasure: 2, mine: 1, rounds: [{ len: 3 }, { len: 3, reverse: true }, { len: 4, reverse: true }], marks: [1000, 1550] },
  { mode: 'tap', side: 7, colors: 4, treasure: 4, mine: 2, moves: 16, bombs: { every: 5, seconds: 18, max: 1 }, defuse: 2, marks: [2500, 4100] },
  { mode: 'swap', side: 7, colors: 5, treasure: 4, mine: 2, moves: 20, bombs: { every: 5, seconds: 22, max: 1 }, defuse: 2, marks: [3400, 5700] },
  { mode: 'recall', side: 6, colors: 5, treasure: 3, mine: 1, rounds: [{ len: 5, two: true }, { len: 4, rotate: true }, { len: 6, two: true, rotate: true }], marks: [1300, 2000] },
  { mode: 'tap', side: 7, colors: 5, treasure: 5, mine: 3, moves: 24, bombs: { every: 5, seconds: 16, max: 2 }, defuse: 3, marks: [3000, 5000] },
  { mode: 'swap', side: 7, colors: 5, treasure: 5, mine: 3, moves: 22, bombs: { every: 4, seconds: 20, max: 2 }, defuse: 3, marks: [4000, 6600] },
];
export const CHALLENGES = {
  recall: { mode: 'recall', side: 6, colors: 5, treasure: 0, mine: 0, endless: true },
  tap: { mode: 'tap', side: 7, colors: 5, treasure: 4, mine: 2, seconds: 90, bombs: { every: 6, seconds: 14, max: 2 } },
  swap: { mode: 'swap', side: 7, colors: 5, treasure: 4, mine: 2, seconds: 90, bombs: { every: 6, seconds: 18, max: 2 } },
};
// 單獨挑戰的記憶關：每過兩輪加長一顆，四輪後依序混入反向、兩色、旋轉
export function endlessRound(n) {
  const len = Math.min(10, 3 + Math.floor(n / 2)), r = { len };
  if (n >= 4) { const t = n % 4; if (t === 1) r.reverse = true; if (t === 2) { r.two = true; r.len = Math.max(5, len); } if (t === 3) r.rotate = true; }
  return r;
}
