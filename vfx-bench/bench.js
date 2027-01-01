import { createStage, createEngine, DIR } from './stage.js';
import { loadMoves } from './moves.js';
import { FORMAT, KINDS, PALETTES, STEP, normalise, playRecipe, fieldsOf, colourOf, endOf } from './recipe.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), GAME = q.get('game') === 'endless' ? 'endless' : 'brave', NAMES = PALETTES[GAME], KEY = 'vfx-bench:' + GAME;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const press = (box, v) => { for (const b of $(box).children) b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); };
let noteTimer; const note = (t) => { $('note').textContent = t; clearTimeout(noteTimer); noteTimer = setTimeout(() => { $('note').textContent = ''; }, 3200); };
document.querySelector(`[data-game=${GAME}]`).setAttribute('aria-current', 'page');

const stage = await createStage($('c'), GAME), { fx, guest, cap } = await createEngine(stage, GAME);
const swatch = (() => { const pal = fx.mesh.material.uniforms.pal.value, css = (v) => `rgb(${v.toArray().map((n) => Math.round(n * 255)).join()})`; return Object.fromEntries(Object.keys(NAMES).map((k) => { const i = fx.add(0, k, { x: 0, z: 0 }).pal; return [k, [css(pal[i * 4 + 1]), css(pal[i * 4 + 3]), css(pal[i * 4 + 2])]]; })); })(); fx.clear();

// ---------- 播放：固定每秒 60 步，同一份配方每次都一樣 ----------
let recipe = null, move = null, sel = 0, time = 0, playing = true, rate = 1, debt = 0, peak = 0, cue = 0, box = {};
const length = () => (move ?? recipe).duration;
const kit = { fx, guest, hero: stage.hero, foes: stage.foes, scene: stage.scene, THREE: stage.THREE, shake: stage.shake, get box() { return box; }, drop() { if (box.beam) { stage.scene.remove(box.beam); box.beam.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); box.beam = null; } } };
if (GAME === 'brave') kit.place = (await import('../02_brave_guy/js/glow/courage-beam.js')).placeCourageBeam;
function rewind() {
  kit.drop(); guest?.clear(); fx.clear(); fx.clock = 0; fx.seed = recipe?.seed ?? 7; fx.lastCharge = fx.beamAt = undefined; fx.turnHit = fx.beats = undefined; box = {}; time = 0; cue = 0; peak = 0;
  stage.reset((move ?? recipe).cast, move?.castSec); if (!move) playRecipe(fx, recipe, { dir: DIR, onEvent: (e) => stage.shake(e.level, e.life) });
}
function step() {
  if (move) { while (cue < move.cues.length && move.cues[cue][0] <= time + 1e-6) move.cues[cue++][1](kit); move.tick?.(kit, time, STEP); }
  stage.step(STEP); fx.update(STEP); time += STEP; peak = Math.max(peak, fx.items.length);
}
function seek(t) { t = Math.max(0, Math.min(length(), t)); if (t < time - 1e-6) rewind(); while (time < t - STEP / 2) step(); show(); }
function show() {
  const n = length(); $('clock').textContent = `${time.toFixed(2)} ／ ${n.toFixed(2)} 秒`; $('head').style.left = time / n * 100 + '%'; $('line').setAttribute('aria-valuenow', time.toFixed(2)); $('line').setAttribute('aria-valuemax', n.toFixed(2));
  $('load').textContent = `光點 ${fx.items.length}，最多 ${peak}／上限 ${cap}`; $('load').className = peak > cap * .85 ? 'over' : '';
}
function setPlaying(on) { playing = on; $('play').textContent = on ? '暫停' : '播放'; if (on && time >= length() - STEP) rewind(); }
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const r = $('view').getBoundingClientRect(); if (r.width && r.height) stage.size(Math.round(r.width), Math.round(r.height));
  debt += playing ? Math.min(.1, (now - last) / 1000) * rate : 0; last = now;
  for (let k = 0; debt >= STEP && k < 8; k++) { debt -= STEP; if (time >= length()) rewind(); else step(); } if (debt > STEP) debt = 0;
  show(); stage.draw(time);
}

// ---------- 編輯 ----------
const past = []; let before = '';
const snap = () => JSON.stringify(recipe);
function commit() { const now = snap(); if (now === before) return; past.push(before); if (past.length > 60) past.shift(); before = now; $('json').value = pretty(); drawLine(); }
function refresh() { const t = time; rewind(); seek(t); }
const pretty = () => recipe ? JSON.stringify(recipe, null, 1) : '';
function use(r, tab) { recipe = r; move = null; sel = Math.min(sel, r.layers.length - 1); before = snap(); rewind(); drawAll(); if (tab) setTab(tab); }
function load(raw, tab) { const { problems, recipe: r } = normalise(raw); if (problems.length) { note(problems[0]); return false; } if (r.game !== GAME) { note('這份配方是另一款遊戲的，請先切換遊戲'); return false; } past.length = 0; sel = 0; use(r, tab); return true; }
function watch(m) { move = m; recipe = null; rewind(); setPlaying(true); drawAll(); }
const mine = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { return []; } };
const keep = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { note('瀏覽器不允許儲存'); return false; } };
const uid = () => 'my-' + Date.now().toString(36);

function control(label, f, value, set) {
  const [name, a, b, c, d] = f;
  if (typeof a === 'object') { const s = el('select', { onchange: () => { set(s.value); refresh(); commit(); drawEdit(); } }, ...Object.entries(a).map(([v, t]) => el('option', { value: v, textContent: t, selected: v === String(value) }))); return el('label', { className: 'f' }, name, s); }
  const r = el('input', { type: 'range', min: a, max: b, step: c, value }), n = el('input', { type: 'number', min: a, max: b, step: c, value: +(+value).toFixed(2), ariaLabel: name + '數值' });
  const put = (v, done) => { v = Math.min(b, Math.max(a, Number.isFinite(v) ? v : d)); set(+v.toFixed(3)); r.value = v; if (done || document.activeElement !== n) n.value = +v.toFixed(2); refresh(); if (done) commit(); };
  r.oninput = () => put(r.valueAsNumber); r.onchange = () => put(r.valueAsNumber, true); n.onchange = () => put(n.valueAsNumber, true);
  return el('label', { className: 'f' }, name, r, n);
}
function dots(value, set, extra = []) {
  return el('div', { className: 'dots' }, ...[...extra, ...Object.keys(NAMES)].map((k) => {
    const c = swatch[recipe.pal[k] ?? k], b = el('button', { type: 'button', title: NAMES[k] ?? { main: '主色', sub: '副色' }[k], onclick: () => { set(k); refresh(); commit(); drawEdit(); } });
    if (k === 'main' || k === 'sub') { b.textContent = k === 'main' ? '主' : '副'; } b.ariaLabel = b.title; b.style.setProperty('--a', c[0]); b.style.setProperty('--b', c[1]); b.setAttribute('aria-pressed', String(value === k)); return b;
  }));
}
function drawEdit() {
  const E = $('edit'); E.replaceChildren();
  if (!recipe) { E.append(el('h2', { textContent: move.name }), el('p', { className: 'hint', textContent: '這是遊戲現有的招式，只能檢視。想調整的話，到特效庫選一個範例配方，或開一個新的。' })); return; }
  const L = recipe.layers[sel], top = el('div', { className: 'row' }, el('button', { textContent: '存成我的特效', className: 'main', onclick: save }), el('button', { textContent: '復原', disabled: !past.length, onclick: undo }));
  const name = el('input', { type: 'text', value: recipe.name, maxLength: 40, onchange: () => { recipe.name = name.value.trim() || '未命名特效'; commit(); } });
  E.append(top, el('h2', { textContent: '整體' }), el('label', { className: 'f' }, '名稱', name));
  if (stage.clips.length) E.append(control('cast', ['主角動作', { '': '站著不動', ...Object.fromEntries(stage.clips.map((c) => [c, CAST[c] ?? c])) }, ''], recipe.cast, (v) => { recipe.cast = v; }));
  E.append(control('duration', ['總長', .3, 8, .05, 2], recipe.duration, (v) => { recipe.duration = v; recipe.hit = Math.min(recipe.hit, v); }), control('hit', ['命中時間', 0, 8, .01, .5], recipe.hit, (v) => { recipe.hit = Math.min(v, recipe.duration); }));
  E.append(el('h2', { textContent: '主色' }), dots(recipe.pal.main, (k) => { recipe.pal.main = k; }), el('h2', { textContent: '副色' }), dots(recipe.pal.sub, (k) => { recipe.pal.sub = k; }), el('h2', { textContent: `圖層（${recipe.layers.length}）` }));
  recipe.layers.forEach((l, i) => {
    const on = el('input', { type: 'checkbox', checked: l.on, ariaLabel: '顯示' + l.name, onchange: () => { l.on = on.checked; refresh(); commit(); } });
    const row = el('div', { className: 'layer' }, on, el('button', { onclick: () => { sel = i; drawEdit(); drawLine(); } }, l.name, el('small', { textContent: KINDS[l.kind].zh }))); if (i === sel) row.setAttribute('aria-current', 'true'); E.append(row);
  });
  const pick = el('select', { ariaLabel: '新增圖層的造型' }, ...Object.entries(KINDS).filter(([, k]) => !k.only || k.only === GAME).map(([v, k]) => el('option', { value: v, textContent: k.zh })));
  E.append(el('label', { className: 'f' }, '加一層', pick), el('div', { className: 'row' },
    el('button', { textContent: '加入', disabled: recipe.layers.length >= 40, onclick: () => { add({ kind: pick.value, at: recipe.hit, fwd: GAME === 'brave' ? 7 : 4 }); } }), el('button', { textContent: '複製這層', disabled: recipe.layers.length >= 40, onclick: () => add({ ...L }) }),
    el('button', { textContent: '刪掉這層', disabled: recipe.layers.length < 2, onclick: () => { recipe.layers.splice(sel, 1); sel = Math.max(0, sel - 1); refresh(); commit(); drawEdit(); } })));
  E.append(el('h2', { textContent: `這一層：${L.name}` })); const ln = el('input', { type: 'text', value: L.name, maxLength: 20, onchange: () => { L.name = ln.value.trim() || KINDS[L.kind].zh; commit(); drawEdit(); } }); E.append(el('label', { className: 'f' }, '名稱', ln));
  if (!KINDS[L.kind].screen) E.append(dots(L.pal, (k) => { L.pal = k; }, ['main', 'sub']));
  for (const [k, f] of Object.entries(fieldsOf(L.kind))) { if (['every', 'place'].includes(k) && L.n < 2 || k === 'spread' && (L.n < 2 || L.place === 'point')) continue; E.append(control(k, f, L[k], (v) => { const many = L.n > 1; L[k] = v; if (k === 'n' && many !== v > 1) queueMicrotask(drawEdit); })); }
}
const CAST = { Idle: '站立', Punch_L: '左拳', Punch_R: '右拳', Run: '跑步', Spin_Kick: '迴旋踢', Evade_Slip: '閃避', Courage_Dash_Punch: '勇氣衝拳', Ki_Ball: '氣功彈', Ki_Ground_Quake: '氣功震地', Super_Courage_Beam: '超勇氣波', Hit_Recoil: '受擊', Stun_Guard: '防禦', Transform_Arrive: '變身登場', Guilt_Burst: '爆氣' };
function add(l) { const r = normalise({ ...recipe, layers: [l] }).recipe; recipe.layers.splice(sel + 1, 0, r.layers[0]); sel++; refresh(); commit(); drawEdit(); }
function undo() { const p = past.pop(); if (!p) return; const t = time; use(JSON.parse(p)); seek(t); }
function save() { const list = mine(), at = list.findIndex((r) => r.id === recipe.id); if (at < 0) { recipe.id = uid(); list.unshift(recipe); } else list[at] = recipe; if (keep(list)) { note('已存在這台裝置'); before = snap(); $('json').value = pretty(); drawLib(); } }

function drawLine() {
  const T = $('tracks'), n = length(); T.replaceChildren(); $('hit').style.left = (move ?? recipe).hit / n * 100 + '%'; if (!recipe) return;
  recipe.layers.forEach((l, i) => {
    const b = el('b', { textContent: l.name }); b.style.left = l.at / n * 100 + '%'; b.style.width = Math.max(0, Math.min(n, endOf(l)) - l.at) / n * 100 + '%'; b.style.setProperty('--c', KINDS[l.kind].screen ? '#8993a8' : swatch[colourOf(recipe, l)][2]); if (i === sel) b.setAttribute('aria-current', 'true');
    b.onpointerdown = (e) => { e.stopPropagation(); const x0 = e.clientX, a0 = l.at, w = $('line').clientWidth; sel = i; b.setPointerCapture(e.pointerId); let moved = false;
      b.onpointermove = (m) => { if (!moved && Math.abs(m.clientX - x0) < 4) return; moved = true; l.at = +Math.min(n, 6, Math.max(0, a0 + (m.clientX - x0) / w * n)).toFixed(2); b.style.left = l.at / n * 100 + '%'; };
      b.onpointerup = b.onpointercancel = () => { b.onpointermove = b.onpointerup = b.onpointercancel = null; if (moved) { refresh(); commit(); } drawLine(); drawEdit(); }; };
    T.append(el('div', { className: 'bar' + (l.on ? '' : ' off') }, b));
  });
}
const samples = (await (await fetch('recipes.json')).json()).filter((r) => r.game === GAME), moves = await loadMoves(GAME);
function drawLib() {
  const item = (name, side, on, go) => { const b = el('button', { className: 'item', onclick: go }, name, el('small', { textContent: side })); if (on) b.setAttribute('aria-current', 'true'); return b; }, saved = mine();
  $('mine').replaceChildren(el('button', { textContent: '＋ 開一個新的', className: 'item', onclick: () => load({ format: FORMAT, game: GAME, id: uid(), name: '新特效', cast: '', pal: { main: GAME === 'brave' ? 'courage' : 'fire', sub: 'light' }, layers: [{ kind: 'star', at: .5, fwd: GAME === 'brave' ? 7 : 4 }, { kind: 'ring', at: .5, fwd: GAME === 'brave' ? 7 : 4 }] }, 'edit') }),
    ...saved.map((r) => { const row = el('div', { className: 'row' }, item(r.name, '', recipe?.id === r.id, () => load(r, 'edit')), el('button', { textContent: '刪除', onclick: () => { if (confirm(`刪除「${r.name}」？`)) { keep(mine().filter((x) => x.id !== r.id)); drawLib(); } } })); row.firstChild.style.width = 'auto'; row.firstChild.style.flex = '1'; return row; }));
  $('samples').replaceChildren(...samples.map((r) => item(r.name, NAMES[r.pal.main], recipe?.id === r.id, () => { load(r); setPlaying(true); drawLib(); })));
  $('moves').replaceChildren(...moves.map((m) => item(m.name, m.who, move?.id === m.id, () => { watch(m); drawLib(); })));
}
function drawAll() { drawLib(); drawEdit(); drawLine(); $('json').value = pretty(); for (const id of ['ai', 'link', 'sheet', 'file', 'apply', 'json']) $(id).disabled = !recipe && !['sheet', 'apply', 'json'].includes(id); show(); }
function setTab(t) { document.body.dataset.tab = t; for (const b of $('tabs').children) b.setAttribute('aria-selected', String(b.dataset.tab === t)); }

// ---------- 帶走 ----------
const copy = async (text, ok) => { try { await navigator.clipboard.writeText(text); note(ok); } catch { $('json').value = text; $('json').select(); setTab('out'); note('無法自動複製，內容已放在下方'); } };
const pack = (r) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(r)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
const save2 = (href, name) => { const a = el('a', { href, download: name }); a.click(); };
function sheet(times, { w = 480, h = 360, cols = 4, bare = false } = {}) {
  const was = [time, playing], out = el('canvas', { width: w * cols, height: h * Math.ceil(times.length / cols) }), g = out.getContext('2d'); playing = false; rewind(); stage.size(w, h, 1); stage.bare(bare);
  times.forEach((t, i) => { seek(t); stage.draw(time); g.drawImage($('c'), i % cols * w, Math.floor(i / cols) * h, w, h); }); const top = peak; stage.bare(false); rewind(); seek(was[0]); setPlaying(was[1]); return { canvas: out, peak: top };
}
const evenly = (n) => Array.from({ length: n }, (_, i) => (i + .5) / n * length());
$('ai').onclick = () => copy(`請把這個特效接進《${GAME === 'brave' ? '勇氣超人' : '無盡之戰'}》。\n用 vfx-bench/recipe.js 的 normalise 檢查配方，再用 playRecipe(引擎, 配方, { x, z, dir, onEvent }) 播放。${GAME === 'brave' ? '引擎是 js/main.js 的 glow' : '引擎是戰鬥特效的 InkFx'}。\nhit 是命中時間，傷害判定要對到這一刻；onEvent 的 shake 接遊戲的鏡頭震動。\n不要改判定範圍、傷害與冷卻。接好後用遊戲鏡頭截圖，和工作台同一秒比對，確認再上線。\n\n${pretty()}`, '指令已複製');
$('link').onclick = () => copy(`${location.origin}${location.pathname}?game=${GAME}#r=${pack(recipe)}`, '連結已複製');
$('file').onclick = () => { const u = URL.createObjectURL(new Blob([pretty()], { type: 'application/json' })); save2(u, recipe.id + '.json'); setTimeout(() => URL.revokeObjectURL(u), 9000); };
$('sheet').onclick = () => { save2(sheet(evenly(16), { w: 512, h: 512, bare: true }).canvas.toDataURL('image/png'), (move ?? recipe).id + '-4x4.png'); note('黑底影格圖已下載，疊回遊戲請用加色'); };
$('apply').onclick = () => { let raw; try { raw = JSON.parse($('json').value); } catch { $('bad').textContent = '內容不是正確的 JSON'; return; } const { problems } = normalise(raw); $('bad').textContent = problems.join('\n'); if (!problems.length && load(raw)) note('已套用'); };

// ---------- 操作 ----------
$('play').onclick = () => setPlaying(!playing); $('back').onclick = () => { setPlaying(false); seek(time - STEP); }; $('next').onclick = () => { setPlaying(false); seek(time + STEP); };
$('rates').onclick = (e) => { if (e.target.dataset.v) { rate = Number(e.target.dataset.v); press('rates', e.target.dataset.v); } };
const setView = (v) => { stage.view(v); press('views', v); $('c').classList.toggle('grab', v !== 'game'); };
$('views').onclick = (e) => { if (e.target.dataset.v) setView(e.target.dataset.v); }; $('grounds').onclick = (e) => { if (e.target.dataset.v) { stage.ground(e.target.dataset.v); press('grounds', e.target.dataset.v); } };
$('tabs').onclick = (e) => { if (e.target.dataset.tab) setTab(e.target.dataset.tab); };
$('line').onpointerdown = (e) => { const r = $('line').getBoundingClientRect(), to = (m) => { setPlaying(false); seek((m.clientX - r.left) / r.width * length()); }; $('line').setPointerCapture(e.pointerId); to(e); $('line').onpointermove = to; $('line').onpointerup = $('line').onpointercancel = () => { $('line').onpointermove = null; }; };
$('c').onpointerdown = (e) => { if (stage.viewing === 'game') return; let x = e.clientX, y = e.clientY; $('c').setPointerCapture(e.pointerId); if (stage.viewing === 'side') { stage.view('free'); press('views', 'free'); } $('c').onpointermove = (m) => { stage.turn(m.clientX - x, m.clientY - y); x = m.clientX; y = m.clientY; }; $('c').onpointerup = $('c').onpointercancel = () => { $('c').onpointermove = null; }; };
$('c').addEventListener('wheel', (e) => { if (stage.viewing !== 'game') { e.preventDefault(); stage.zoom(e.deltaY > 0 ? 1.1 : .9); } }, { passive: false });
addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if ((e.ctrlKey || e.metaKey) && e.key === 'z' && recipe) { e.preventDefault(); undo(); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPlaying(!playing); } else if (e.key === 'ArrowLeft') $('back').click(); else if (e.key === 'ArrowRight') $('next').click(); });

stage.view('game'); press('views', 'game'); press('grounds', 'dark'); press('rates', 1); setTab('lib');
let shared = null; try { const s = location.hash.match(/^#r=(.+)$/); if (s) shared = unpack(s[1]); } catch { note('分享連結的內容壞了'); }
if (!shared || !load(shared)) load(samples[0]);
const ready = stage.loadHero().catch((e) => { console.warn(e); note('主角模型載入失敗，先用替身'); }).then(() => { rewind(); drawEdit(); $('wait').hidden = true; });
requestAnimationFrame(frame);
// 給自動截圖與測試用。
globalThis.bench = { ready, fx, cap, samples, moves, load, watch, seek, step, rewind, sheet, evenly, pause: () => setPlaying(false), setView, ground: stage.ground, get recipe() { return recipe; }, get peak() { return peak; }, get time() { return time; } };
