// 特效配方播放器：工作台與遊戲共用這一支，預覽與實機才會一致。
// 配方是純資料；畫面由遊戲自己的引擎畫（勇氣超人 GlowFx、無盡之戰 InkFx，兩者介面相同）。
//   playRecipe(glow, recipe, { x, z, dir: { x, z }, onEvent })
export const FORMAT = 'game-vfx/1', STEP = 1 / 60, TAU = Math.PI * 2;
// 與兩套引擎的造型編號相同，測試會核對。
export const LOOK = Object.freeze({ FLAME: 0, SMOKE: 1, STAR: 2, SHARD: 3, FEATHER: 4, BOLT: 5, RING: 6, CRACK: 7, SLASH: 8, LANCE: 9, SPLASH: 10, SIGIL: 12, CREST: 13, BEAM: 14, POOL: 15, HIT: 16 });

// 數值欄位：[名稱, 最小, 最大, 間距, 預設]；選項欄位：[名稱, { 值: 名稱 }, 預設]。長度單位為公尺，時間為秒。
const size = (d, max = 12) => ['大小', .1, max, .1, d], life = (d, max = 3) => ['持續', .05, max, .05, d], amount = (d) => ['數量', 1, 40, 1, d];
export const SHARED = Object.freeze({
  at: ['開始時間', 0, 6, .01, 0], n: ['重複次數', 1, 24, 1, 1], every: ['每次間隔', 0, 1, .01, 0],
  place: ['排列', { point: '同一點', ring: '圍成一圈', line: '往前排開', rain: '隨機散布', fan: '扇形散開' }, 'point'], spread: ['間距／角度', 0, 60, .1, 2],
  fwd: ['前後位置', -12, 24, .1, 0], side: ['左右位置', -12, 12, .1, 0], up: ['高度', 0, 12, .05, 1],
});
export const KINDS = Object.freeze({
  star: { zh: '爆芒', f: { size: size(1.8), spikes: ['尖刺', 4, 24, 1, 11], life: life(.24) },
    go: (c, L, p) => c.fx.star(c.pal, p.x, p.y, p.z, L.size, { life: L.life, n: L.spikes }) },
  sparks: { zh: '火花', f: { amount: amount(12), speed: ['速度', 1, 30, .5, 9], cone: ['散開角度', .1, 3.2, .1, 3.2], lift: ['往上', 0, 3, .1, .8], thick: ['粗細', .3, 3, .1, 1], time: ['時間倍率', .3, 4, .1, 1] },
    go: (c, L, p) => c.fx.sparks(c.pal, p.x, p.y, p.z, L.amount, L.speed, { ...(L.cone < 3.15 ? { dir: p.d, cone: L.cone } : {}), up: L.lift, scale: L.thick, time: L.time }) },
  flames: { zh: '火團', f: { amount: amount(8), radius: ['散開半徑', .1, 8, .1, 1.4], size: size(1, 4), rise: ['上升', 0, 5, .1, 1], time: ['時間倍率', .3, 4, .1, 1] },
    go: (c, L, p) => c.fx.flames(c.pal, p.x, p.y, p.z, L.amount, L.radius, { size: L.size, rise: L.rise, time: L.time }) },
  haze: { zh: '煙霧', f: { amount: amount(6), radius: ['散開半徑', .1, 8, .1, 1.6], size: size(1, 4) },
    go: (c, L, p) => c.fx.haze(c.pal, p.x, p.y, p.z, L.amount, L.radius, { size: L.size, at: 0 }) },
  ring: { zh: '地面衝擊環', f: { size: size(4, 30), thick: ['粗細', .03, .6, .01, .16], life: life(.45) }, ground: true,
    go: (c, L, p) => c.fx.ring(c.pal, p.x, p.z, L.size, { life: L.life, thick: L.thick }) },
  shock: { zh: '直立衝擊環', only: 'brave', f: { size: size(2.6), thick: ['粗細', .03, .6, .01, .12], speed: ['前進速度', 0, 30, .5, 7], life: life(.34) },
    go: (c, L, p) => c.fx.add(LOOK.RING, c.pal, { wall: true, x: p.x, y: p.y, z: p.z, dir: p.d, size: L.size, grow: [.35, 1], vx: p.d.x * L.speed, vz: p.d.z * L.speed, life: L.life, misc: [L.thick, 0, 0, 0], bias: 3.4 }) },
  crack: { zh: '地面裂痕', f: { size: size(3, 16), lines: ['裂縫數', 4, 18, 1, 9], life: life(1.2) }, ground: true,
    go: (c, L, p) => c.fx.crack(c.pal, p.x, p.z, L.size, { life: L.life, n: L.lines }) },
  slash: { zh: '刀光', f: { size: size(3.4), arc: ['弧度', .5, 6.2, .1, 3], thick: ['厚度', .1, 1, .05, .7], turn: ['方向', { 1: '順時針', '-1': '逆時針' }, '1'], pose: ['角度', { flat: '平斬', stand: '直斬' }, 'flat'], tilt: ['傾斜', -1.5, 1.5, .05, .1], life: life(.34) },
    go: (c, L, p) => c.fx.add(LOOK.SLASH, c.pal, { ...(L.pose === 'stand' ? { face: true, rot: L.tilt } : { floor: true, dir: p.d, tilt: L.tilt }), x: p.x, y: p.y, z: p.z, size: L.size, misc: [L.arc, Number(L.turn), L.thick, 0], life: L.life, bias: .9 }) },
  lance: { zh: '突刺', f: { reach: ['長度', .5, 24, .1, 5], width: ['寬度', .05, 4, .05, .8], pitch: ['仰角', -1.5, 1.5, .05, 0], life: life(.32) },
    go: (c, L, p) => { const h = Math.cos(L.pitch) * L.reach; c.fx.add(LOOK.LANCE, c.pal, { x: p.x, y: p.y, z: p.z, axis: [p.d.x * h, Math.sin(L.pitch) * L.reach, p.d.z * h], w: L.width, life: L.life, bias: .6 }); } },
  bolt: { zh: '電弧', f: { reach: ['水平長度', 0, 24, .1, 0], drop: ['落差', -12, 14, .1, 9], width: ['擺動寬度', .1, 3, .05, .9], thick: ['粗細', .03, .5, .01, .16], bends: ['折數', 3, 16, 1, 8], life: life(.28) },
    go: (c, L, p) => c.fx.bolt(c.pal, [p.x - p.d.x * L.reach, p.y + L.drop, p.z - p.d.z * L.reach], [p.x, p.y, p.z], { w: L.width, thick: L.thick, n: L.bends, life: L.life }) },
  beam: { zh: '光柱', f: { height: ['高度', .5, 34, .5, 7], width: ['寬度', .1, 6, .05, .9], life: life(.55) }, ground: true,
    go: (c, L, p) => c.fx.add(LOOK.BEAM, c.pal, { x: p.x, y: 0, z: p.z, axis: [0, L.height * 1.25, 0], w: L.width, misc: [.62, 0, 0, 0], life: L.life, bias: .6 }) },
  sigil: { zh: '法陣', f: { size: size(3.4, 14), motif: ['圖案', { 0: '玫瑰窗', 1: '狐火', 2: '夜月', 3: '火羽', 4: '雷鼓', 5: '浪環', 6: '龜甲' }, '0'], life: life(1.4, 6) }, ground: true,
    go: (c, L, p) => c.fx.add(LOOK.SIGIL, c.pal, { x: p.x, y: .08, z: p.z, size: L.size, dir: p.d, life: L.life, misc: [Math.max(1, L.life), Number(L.motif), 0, 0] }) },
  pool: { zh: '毒池', f: { size: size(3, 14), life: life(2, 6) }, ground: true,
    go: (c, L, p) => c.fx.add(LOOK.POOL, c.pal, { x: p.x, y: .06, z: p.z, size: L.size, life: L.life }) },
  splash: { zh: '水花', f: { size: size(1.1, 5), life: life(.6) },
    go: (c, L, p) => c.fx.add(LOOK.SPLASH, c.pal, { x: p.x, y: L.size * .75, z: p.z, w: L.size * .85, h: L.size, life: L.life, misc: [5, 0, 0, 0] }) },
  feather: { zh: '羽狀火舌', f: { amount: amount(8), radius: ['外張', .1, 8, .1, 1.6], height: ['高度', .2, 10, .1, 2.2], width: ['寬度', .1, 2, .05, .5], life: life(.5) },
    go: (c, L, p) => { for (let i = 0; i < L.amount; i++) { const a = i / L.amount * TAU, x = Math.sin(a), z = Math.cos(a); c.fx.add(LOOK.FEATHER, c.pal, { x: p.x + x * L.radius * .4, y: p.y, z: p.z + z * L.radius * .4, axis: [x * L.radius, L.height, z * L.radius], w: L.width, life: L.life, at: i * .012, misc: [.35, 6, 0, 0], step: 18 }); } } },
  wave: { zh: '大浪', f: { width: ['寬度', 1, 16, .2, 6], height: ['高度', .5, 8, .1, 3.4], speed: ['前進速度', 0, 30, .5, 12], crests: ['浪頭數', 2, 7, 1, 5], life: life(.95) },
    go: (c, L, p) => c.fx.add(LOOK.CREST, c.pal, { x: p.x, y: L.height / 2 - .1, z: p.z, vx: p.d.x * L.speed, vz: p.d.z * L.speed, drag: 1.5, w: L.width / 2, h: L.height / 2, life: L.life, misc: [L.crests, L.width / L.height / 2, 0, 0], bias: 1.2 }) },
  hit: { zh: '爆擊貼圖', only: 'brave', f: { size: size(3), row: ['樣式', { 0: '重爆一', 1: '重爆二', 2: '重爆三', 3: '碎光圈', 4: '十字環' }, '0'], gain: ['亮度', .1, 1.5, .05, .8], tint: ['換成本色', { 0: '原本橘紅', 1: '跟著顏色' }, '1'], life: life(.36) },
    go: (c, L, p) => c.fx.add(LOOK.HIT, c.pal, { x: p.x, y: p.y, z: p.z, size: L.size, grow: [.75, 1.12], life: L.life, rot: c.fx.rnd() * TAU, misc: [Number(L.row), L.gain, Number(L.tint), 0], bias: .9 }) },
  // 位置是落點；由後方 reach、上方 drop 處飛來。
  shot: { zh: '飛行彈', f: { reach: ['飛行距離', 0, 24, .1, 7], drop: ['起點加高', -4, 16, .1, 0], look: ['彈頭', { flame: '火球', star: '星芒', lance: '光矛' }, 'flame'], size: size(1, 4), trail: ['拖尾', 0, 24, 1, 12], life: ['飛行時間', .1, 2, .05, .45] },
    go: (c, L, p) => {
      const t = L.life, v = { x: p.d.x * L.reach / t, y: -L.drop / t, z: p.d.z * L.reach / t }, s = { x: p.x - v.x * t, y: p.y - v.y * t, z: p.z - v.z * t }, len = Math.hypot(v.x, v.y, v.z) || 1;
      const fly = { x: s.x, y: s.y, z: s.z, vx: v.x, vy: v.y, vz: v.z, life: t, bias: 1 };
      if (L.look === 'lance') c.fx.add(LOOK.LANCE, c.pal, { ...fly, axis: [v.x / len * L.size * 3, v.y / len * L.size * 3, v.z / len * L.size * 3], w: L.size * .5, hold: .26 });
      else for (const [look, k, hold] of L.look === 'star' ? [[LOOK.STAR, 1.2, .2], [LOOK.STAR, .7, .3]] : [[LOOK.FLAME, 1, .2], [LOOK.FLAME, .7, .1], [LOOK.STAR, .9, .2]]) c.fx.add(look, c.pal, { ...fly, size: L.size * k, hold, misc: [9, 0, 0, 0], rot: c.fx.rnd() * TAU, spin: 3 });
      for (let i = 0; i < L.trail; i++) {
        const k = (i + .5) / L.trail * t, w = L.size * .22, at = { x: s.x + v.x * k + c.fx.span(-w, w), y: s.y + v.y * k + c.fx.span(-w, w), z: s.z + v.z * k + c.fx.span(-w, w), at: k };
        if (L.look === 'flame') c.fx.add(LOOK.FLAME, c.pal, { ...at, vy: .8, size: L.size * c.fx.span(.5, .8), grow: [1, .5], life: .34, rot: c.fx.span(-.6, .6) });
        else c.fx.add(LOOK.SHARD, c.pal, { ...at, vx: v.x * .3, vy: v.y * .3, vz: v.z * .3, along: true, drag: 2, w: .06 * L.size, h: L.size * c.fx.span(.7, 1.3), life: .3 });
      }
    } },
  dim: { zh: '場景壓暗', f: { level: ['深度', .05, .85, .01, .45], hold: ['停留', 0, 3, .05, .3], fade: ['淡回', .05, 2, .05, .35] }, screen: true, go: (c, L) => c.fx.dim(L.level, L.hold, L.fade) },
  speed: { zh: '速度線', only: 'brave', f: { level: ['亮度', .1, 1.4, .02, .6], hold: ['停留', 0, 3, .05, .25], fade: ['淡出', .05, 2, .05, .25], inner: ['中央留白', .1, .9, .02, .5] }, screen: true,
    go: (c, L, p) => c.fx.speed({ x: p.x, z: p.z }, L.level, L.hold, { fade: L.fade, inner: L.inner, y: p.y, tint: c.hot }) },
  shake: { zh: '鏡頭震動', f: { level: ['強度', .05, 1, .05, .35], life: life(.3, 1) }, screen: true, go: (c, L) => c.event?.({ type: 'shake', level: L.level, life: L.life }) },
});
export const PALETTES = Object.freeze({
  brave: { courage: '勇氣橘', ki: '氣功綠', fire: '烈火', volt: '雷電', water: '水', jade: '翠玉', light: '聖光', earth: '大地', rose: '玫瑰', night: '暗夜', snow: '雪', frost: '冰霜', venom: '毒', foe: '敵方紅' },
  endless: { fire: '烈火', volt: '雷電', water: '水', jade: '翠玉', light: '聖光', earth: '大地', rose: '玫瑰', night: '暗夜', venom: '毒', foe: '敵方紅' },
});
const TINT = { courage: '#ff9a1c', ki: '#d8ff70', fire: '#ff6a1c', volt: '#8ccaff', water: '#8fe6ff', jade: '#8ff0cc', light: '#ffe08a', earth: '#ffc46a', rose: '#ff9ac8', night: '#c89cff', snow: '#cfe8ff', frost: '#9ce0ff', venom: '#d8f070', foe: '#ff7a8c' };

export const fieldsOf = (kind) => { const K = KINDS[kind], { up, ...flat } = SHARED; return K.screen ? { at: SHARED.at, ...(kind === 'speed' ? { fwd: SHARED.fwd } : {}), ...K.f } : { ...(K.ground ? flat : SHARED), ...K.f }; };
export const colourOf = (recipe, layer) => recipe.pal[layer.pal] ?? layer.pal;
/** 約略的結束時間，供時間軸與總長使用。 */
export const endOf = (L) => L.at + ((L.n ?? 1) - 1) * (L.every ?? 0) + (L.life ?? (L.hold !== undefined ? L.hold + L.fade + .05 : .5 * (L.time ?? 1)));

/** 整理外來配方：補預設、夾住範圍；不合格就列出原因。 */
export function normalise(raw) {
  const bad = [], text = (v, d, n = 40) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d;
  if (!raw || typeof raw !== 'object' || raw.format !== FORMAT) return { problems: [`格式要是 ${FORMAT}`] };
  const pals = PALETTES[raw.game]; if (!pals) return { problems: ['game 要填 brave 或 endless'] };
  const num = (v, [, lo, hi, , d]) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  const list = Object.keys(pals), pal = { main: raw.pal?.main, sub: raw.pal?.sub };
  for (const k of ['main', 'sub']) if (!list.includes(pal[k])) { bad.push(`pal.${k} 沒有這個顏色：${pal[k]}`); pal[k] = list[0]; }
  if (!Array.isArray(raw.layers) || !raw.layers.length || raw.layers.length > 40) return { problems: [...bad, '圖層要有 1～40 個'] };
  const layers = raw.layers.map((l, i) => {
    const K = Object.hasOwn(KINDS, l?.kind) && KINDS[l.kind];
    if (!K) { bad.push(`第 ${i + 1} 層沒有這種造型：${l?.kind}`); return null; }
    if (K.only && K.only !== raw.game) { bad.push(`第 ${i + 1} 層「${K.zh}」只有勇氣超人有`); return null; }
    if (!K.screen && !['main', 'sub', ...list].includes(l.pal ?? 'main')) bad.push(`第 ${i + 1} 層沒有這個顏色：${l.pal}`);
    const out = { kind: l.kind, name: text(l.name, K.zh, 20), on: l.on !== false, pal: l.pal ?? 'main' };
    for (const [k, f] of Object.entries(fieldsOf(l.kind))) out[k] = typeof f[1] === 'object' ? (Object.hasOwn(f[1], String(l[k])) ? String(l[k]) : f[2]) : num(l[k], f);
    return out;
  });
  if (bad.length) return { problems: bad };
  const duration = num(raw.duration, ['', .3, 8, 0, 2]);
  return { problems: [], recipe: { format: FORMAT, game: raw.game, id: text(raw.id, 'my-effect').replace(/[^\w-]/g, '-'), name: text(raw.name, '未命名特效'), cast: text(raw.cast, ''), seed: Math.round(num(raw.seed, ['', 1, 999999, 1, 7])), duration, hit: Math.min(duration, num(raw.hit, ['', 0, 8, 0, .5])), pal, layers } };
}

/** 在引擎上播放。傳回 false 表示持續特效已滿、這次沒播。配方要先經過 normalise。 */
export function playRecipe(fx, recipe, { x = 0, z = 0, dir = { x: 0, z: 1 }, onEvent = null } = {}) {
  const calm = !!fx.reduce?.(), base = Math.atan2(dir.x, dir.z), queue = [];
  for (const L of recipe.layers) {
    // 減少動態時只留看得懂範圍的地面標記。
    if (!L.on || calm && !['ring', 'sigil', 'pool'].includes(L.kind)) continue;
    for (let i = 0; i < (L.n ?? 1); i++) queue.push({ at: L.at + i * (L.every ?? 0), i, L });
  }
  queue.sort((a, b) => a.at - b.at);
  if (!queue.length) return true;
  let t = 0, next = 0;
  const emit = () => {
    for (; next < queue.length && queue[next].at <= t + 1e-6; next++) {
      const { i, L } = queue[next], n = L.n ?? 1, s = L.spread ?? 0;
      let f = L.fwd ?? 0, r = L.side ?? 0, yaw = base;
      if (L.place === 'ring') { const a = i / n * TAU; f += Math.cos(a) * s; r += Math.sin(a) * s; yaw += a; }
      else if (L.place === 'line') f += i * s;
      else if (L.place === 'rain') { const a = fx.rnd() * TAU, d = Math.sqrt(fx.rnd()) * s; f += Math.cos(a) * d; r += Math.sin(a) * d; }
      else if (L.place === 'fan') { const a = (i - (n - 1) / 2) * s * Math.PI / 180, f0 = f; f = f0 * Math.cos(a) - r * Math.sin(a); r = f0 * Math.sin(a) + r * Math.cos(a); yaw += a; }
      const S = Math.sin(base), C = Math.cos(base), pal = colourOf(recipe, L);
      KINDS[L.kind].go({ fx, pal, hot: TINT[recipe.pal.main], event: onEvent }, L, { x: x + S * f + C * r, y: L.up ?? .1, z: z + C * f - S * r, d: { x: Math.sin(yaw), z: Math.cos(yaw) } });
    }
    t += STEP;
  };
  const before = fx.fields.length;
  fx.field({ every: STEP, life: queue.at(-1).at + STEP * 3, emit });
  return fx.fields.length > before;
}
