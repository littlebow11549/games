import { Board, Combo, POWER, TAP_MIN, TAP_CHAIN_LIMIT, clearScore, stars } from './rules.js?v=tapchain1';
import { LEVELS, CHALLENGES, CHAPTER, endlessRound } from './levels.js?v=s23';
import { View } from './view.js';
import { GlowView } from './glow-view.js';
import { sfx, music, configure, unlock, hush } from './audio.js';
import { pug } from './pug.js?v=s23';
import * as look from './look.js?v=s23';
import { t, lang, LANGS, setLang } from './i18n.js?v=lang1';
import { install, num } from './board-art.js?v=s23';

const $ = s => document.querySelector(s), app = $('#app'), card = $('#card'), canvas = $('#board');
const icon = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const q = new URLSearchParams(location.search);
// 獨立 GUI 元件（正式版）：先載好會臨時換上的狀態圖，免得第一次按下時閃一下；有圖載不到就整組退回程式畫的外觀，按鈕不會消失
for (const n of ['button_primary_normal', 'button_secondary_normal', 'button_primary_pressed', 'button_primary_disabled', 'button_secondary_pressed', 'goal_done', 'goal_low', 'board_frame_frenzy', 'combo_fill_frenzy', 'station_ring_pressed', 'toggle_on', 'toggle_off', ...['close', 'settings', 'pause', 'previous', 'next'].map(i => `icon_${i}_pressed`)]) Object.assign(new Image(), { onerror() { delete document.documentElement.dataset.ui; }, src: `../assets/runtime/pic/pug-captain/ui/${n}.webp` });
const KEY = 'pug_crew_sample_v1';
const save = Object.assign({ stars: {}, best: {}, sound: true, music: true, vibrate: true, flash: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 私密模式照玩，只是不留紀錄 */ } };
// 發光特效為預設；?fx=old 可開回舊特效比對
const view = q.get('fx') === 'old' ? new View(canvas) : new GlowView(canvas, $('#game')); view.flash = save.flash; configure(save);
const STOP = Symbol('stop');
let G = null, chapter = -1;
const CHAPTERS = LEVELS.length / CHAPTER;

document.documentElement.lang = lang; document.title = t('title');
look.dress();
$('#soloT').textContent = t('solo'); $('#peek span').textContent = t('peek');
$('#exit').ariaLabel = t('close'); $('#gear').ariaLabel = t('sound'); $('#pause').ariaLabel = t('pause'); canvas.ariaLabel = t('title');
const buzz = p => { if (save.vibrate) navigator.vibrate?.(p); }; view.buzz = buzz;

/* ---------- 地圖 ---------- */
function showMap() {
  G = null; view.paused = false; app.classList.remove('frenzy'); $('#game').hidden = true; $('#map').hidden = false; music('map'); pug('idle');
  const now = LEVELS.findIndex((_, i) => !save.stars[i]);
  if (chapter < 0) chapter = Math.floor((now < 0 ? 0 : now) / CHAPTER);
  const first = chapter * CHAPTER, got = LEVELS.reduce((a, _, i) => a + (i >= first && i < first + CHAPTER ? save.stars[i] || 0 : 0), 0);
  app.dataset.chapter = chapter; app.toggleAttribute('data-sites', !!look.station(chapter, 0)); $('#chName').textContent = t('ch' + chapter); $('#chStars').innerHTML = `<svg><use href="#i-star"/></svg>${num(`${got}/${CHAPTER * 3}`)}`;
  $('#chPrev').disabled = !chapter; $('#chNext').disabled = chapter === CHAPTERS - 1; $('#chPrev').ariaLabel = t('prev'); $('#chNext').ariaLabel = t('nextCh');
  $('#nodes').innerHTML = LEVELS.slice(first, first + CHAPTER).map((L, j) => [L, j + first, j % 3, Math.floor(j / 3)]).map(([L, i, x, y]) => `<li class="${x < 2 ? (y % 2 ? 'left' : 'right') : y < 3 ? `down${y % 2 ? ' west' : ''}` : ''}" style="grid-area:${y + 1}/${y % 2 ? 3 - x : x + 1}"><button class="node${look.station(chapter, i - first) && ' site'}${i === now ? ' now' : ''}" data-i="${i}" data-mode="${L.mode}" aria-label="${t('level', { n: i + 1 })} ${t(L.mode)}"><span>${look.station(chapter, i - first) || icon(L.mode)}<em>${num(i + 1)}</em></span><small>${[1, 2, 3].map(s => `<svg class="${(save.stars[i] || 0) >= s ? 'on' : ''}"><use href="#i-star"/></svg>`).join('')}</small></button></li>`).join('');
  $('#solo').innerHTML = Object.keys(CHALLENGES).map(m => `<button data-solo="${m}" data-mode="${m}">${icon(m)}<span>${t(m)}</span><small>${save.best[m] ? t('best', { n: num(save.best[m]) }) : t('none')}</small></button>`).join('');
}
$('#map').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; unlock(); sfx.tap(); if (b.dataset.i) intro(+b.dataset.i); else if (b.dataset.solo) intro(b.dataset.solo); else if (b.id === 'chPrev' || b.id === 'chNext') { chapter = Math.max(0, Math.min(CHAPTERS - 1, chapter + (b.id === 'chNext' ? 1 : -1))); showMap(); } else if (b.id === 'gear') settings(false); else if (b.id === 'exit') leave(); });
function leave() { window.close(); setTimeout(() => { location.href = '../../'; }, 120); }

/* ---------- 卡片 ---------- */
function open(html, acts, onEsc) { card.innerHTML = html; card.onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return; unlock(); sfx.tap(); acts[b.dataset.act]?.(b); }; card.oncancel = e => { e.preventDefault(); onEsc?.(); }; if (!card.open) card.showModal(); card.scrollTop = 0; }
const shut = () => { if (card.open) card.close(); };
const btn = (act, label, alt) => `<button class="go${alt ? ' alt' : ''}" data-act="${act}">${label}</button>`;
function intro(id) {
  const solo = typeof id === 'string', L = solo ? CHALLENGES[id] : LEVELS[id], early = solo || id < 9, has = k => L.rounds?.some(r => r[k]), tips = [];
  if (!solo) chapter = Math.floor(id / CHAPTER);
  if (early) tips.push(t(L.mode === 'tap' ? 'how_tap_chain' : 'how_' + L.mode));
  for (const [on, k] of [[has('reverse'), 'how_reverse'], [has('two'), 'how_two'], [has('rotate'), 'how_rotate'], [L.ice, 'how_ice'], [L.locked, 'how_lock'], [L.turn, 'how_turn'], [early && L.bombs, 'how_bomb'], [early && L.treasure, 'how_layer']]) if (on) tips.push(t(k));
  if (!tips.length) tips.push(t(L.mode === 'tap' ? 'how_tap_chain' : 'how_' + L.mode));
  const need = [L.treasure && !solo && `${icon('chest')}${t('treasure')} ${num(L.treasure)}`, L.defuse && `${icon('bomb')}${t('bombs')} ${num(L.defuse)}`, L.moves && `${t('moves')} ${num(L.moves)}`, L.rounds && `${t('round')} ${num(L.rounds.length)}`, L.seconds && `${t('seconds')} ${num(L.seconds)}`].filter(Boolean);
  const back = () => { shut(); if (!G) return; showMap(); };
  open(`<div class="top" data-mode="${L.mode}"><i>${icon(L.mode)}</i><b>${solo ? t(L.mode) : t('level', { n: num(id + 1) })}</b></div>${tips.map(x => `<p>${x}</p>`).join('')}<div class="need">${need.map(x => `<span>${x}</span>`).join('')}</div>${btn('go', t('start'))}${btn('back', t('map'), 1)}`, { go: () => { shut(); start(id); }, back }, back);
}
function settings(inGame) {
  const row = k => `<button class="set" role="switch" aria-checked="${save[k]}" data-act="${k}">${t(k)}<i></i></button>`;
  const flip = k => b => { save[k] = !save[k]; b.setAttribute('aria-checked', save[k]); view.flash = save.flash; configure(save); store(); };
  const close = () => { shut(); if (inGame) { view.paused = false; hush(false); } };
  let sure = false;
  open(`<div class="top"><b>${inGame ? t('pause') : t('title')}</b></div>${['sound', 'music', 'vibrate', 'flash'].map(row).join('')}${inGame ? '' : `<div class="langs" role="group" aria-label="${t('language')}">${LANGS.map(([c, n]) => `<button lang="${c}" data-act="lang" data-lang="${c}" aria-pressed="${c === lang}">${n}</button>`).join('')}</div>`}${btn('close', inGame ? t('resume') : t('close'))}${inGame ? btn('again', t('restart'), 1) + btn('map', t('map'), 1) : ''}`,
    { lang: b => setLang(b.dataset.lang), sound: flip('sound'), music: flip('music'), vibrate: flip('vibrate'), flash: flip('flash'), close, again: () => { view.paused = false; shut(); start(G.id); }, map: b => { if (!sure) { sure = true; b.textContent = t('leave'); return; } shut(); showMap(); } }, close);
}
function pause() { if (!G || G.over || card.open) return; view.paused = true; hush(true); settings(true); }
$('#pause').onclick = () => { sfx.tap(); pause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(true); pause(); } else if (!view.paused) hush(false); });

/* ---------- 一局 ---------- */
function say(text, mood, ms = 1400) { const s = $('#say'); s.textContent = text; s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); if (mood) pug(mood, ms); }
function hud(up) {
  const L = G.L, chips = [];
  if (L.moves) chips.push(['moves', `<b>${num(G.moves)}</b><small>${t('moves')}</small>`, G.moves <= 3 ? 'low' : '']);
  if (L.seconds) chips.push(['sec', `<b>${num(Math.ceil(G.left))}</b><small>${t('seconds')}</small>`, G.left <= 10 ? 'low' : '']);
  if (L.mode === 'recall') chips.push(['round', `<b>${num(L.endless ? G.round + 1 : `${Math.min(G.round + 1, L.rounds.length)}/${L.rounds.length}`)}</b><small>${t('round')}</small>`]);
  if (L.treasure && !G.solo) chips.push(['got', `${icon('chest')}<b>${num(`${G.got}/${L.treasure}`)}</b>`, G.got >= L.treasure ? 'done' : '']);
  if (L.defuse) chips.push(['def', `${icon('bomb')}<b>${num(`${Math.min(G.def, L.defuse)}/${L.defuse}`)}</b>`, G.def >= L.defuse ? 'done' : '']);
  if (L.turn) chips.push(['turn', `<b>${num(L.turn - G.turn % L.turn)}</b><small>${t('turnIn')}</small>`, L.turn - G.turn % L.turn === 1 ? 'low' : '']);
  chips.push(['score', `<b>${num(G.score)}</b><small>${t('score')}</small>`]);
  $('#goals').innerHTML = chips.map(([k, h, c]) => `<span class="goal ${c || ''}${k === up ? ' up' : ''}">${h}</span>`).join('');
  $('#hearts').innerHTML = [1, 2, 3].map(n => `<svg class="${G.hearts >= n ? '' : 'off'}${up === 'heart' && n === G.hearts + 1 ? ' hit' : ''}"><use href="#i-heart"/></svg>`).join(''); $('#hearts').ariaLabel = t('hearts', { n: G.hearts });
  $('#peek').disabled = !G.peeks || G.phase !== 'idle'; $('#peek').hidden = !L.treasure;
}
function comboBar() {
  const c = G.combo, hot = c.frenzy > 0; app.classList.toggle('frenzy', hot); view.frenzy = hot;
  { const p = hot ? c.frenzy / Combo.FRENZY : c.n / Combo.FULL, bar = $('#combo i').style; bar.transform = `scaleX(${p})`; bar.setProperty('--p', p); } $('#combo span').innerHTML = hot ? `${t('frenzy')} ${num('×2')}` : c.n ? `${t('combo')} ${num(`${c.n}/${Combo.FULL}`)}` : t('combo');
  $('#combo').style.visibility = G.L.mode === 'recall' ? 'hidden' : '';
}
async function start(id) {
  const solo = typeof id === 'string', L = solo ? CHALLENGES[id] : LEVELS[id];
  const me = G = { id, solo, L, hearts: 3, moves: L.moves, left: L.seconds, score: 0, got: 0, def: 0, turn: 0, round: 0, peeks: 1, phase: 'busy', combo: new Combo(), idle: 0 };
  if (!solo) app.dataset.chapter = Math.floor(id / CHAPTER); $('#map').hidden = true; $('#game').hidden = false; $('#game').dataset.mode = L.mode; $('#where').innerHTML = solo ? t(L.mode) : t('level', { n: num(id + 1) });
  G.b = new Board({ ...L, seed: +q.get('seed') || Math.floor(Math.random() * 1e9) }); G.b.hide('mine', L.mine); G.b.hide('treasure', L.treasure); G.b.lock(L.locked || 0); G.b.freeze(L.ice || 0);
  view.tweens = []; view.cover = 1; view.dim = 0; view.bind(G.b); hud(); comboBar(); pug('idle'); music('play'); say(t(L.treasure ? 'look' : 'watch'));
  const ok = async p => { const r = await p; if (G !== me) throw STOP; return r; };
  me.ok = ok;
  try {
    await ok(view.deal());
    if (L.treasure) await preview(3, true);
    look.word('start', t('start'), 750); if (L.mode === 'recall') await ok(view.wait(750));
    if (L.mode === 'recall') await recall(); else idle();
  } catch (e) { if (e !== STOP) throw e; }
}
async function preview(sec, first) {
  const { ok } = G; await ok(view.coverTo(0)); const c = $('#count'); c.hidden = false;
  try { for (let n = sec; n > 0; n--) { c.innerHTML = num(n); sfx.tick(); await ok(view.wait(first ? 1000 : 800)); } } finally { c.hidden = true; }
  await ok(view.coverTo(1)); if (first && G.L.mode !== 'recall') say(t('dark'), 'happy');
}
function idle() { if (G.over) return; G.phase = 'idle'; G.idle = 0; hud(); }
$('#peek').onclick = async () => { if (!G || G.phase !== 'idle' || !G.peeks) return; G.peeks--; G.phase = 'busy'; hud(); say(t('look')); try { await preview(2); idle(); } catch (e) { if (e !== STOP) throw e; } };

/* 記憶 */
async function recall() {
  const { ok, L, b } = G;
  for (;; G.round++) {
    const r = L.endless ? endlessRound(G.round) : L.rounds[G.round]; if (!r) break;
    let seq = b.sequence(r.len, r.two), good = false; hud('round');
    while (!good) {
      say(t('watch'), 'idle'); await ok(view.dimTo(1)); await ok(view.wait(350));
      const beat = Math.max(330, 620 - G.round * 25);
      for (const [k, s] of seq.entries()) { view.light(s.i, s.tone, true); view.ring(s.i, s.tone ? '#5fe3ff' : '#ffd24a', .9); sfx.note(k); await ok(view.wait(beat)); view.light(s.i, s.tone, false); await ok(view.wait(130)); }
      let want = seq.filter(s => !s.tone).map(s => s.i); if (r.reverse) want.reverse();
      if (r.rotate) { say(t('turned')); await ok(view.wait(250)); await ok(view.rotate(() => b.rotate())); want = want.map(i => b.rotateIndex(i)); seq = seq.map(s => ({ ...s, i: b.rotateIndex(s.i) })); }
      say(t(r.reverse ? 'yoursR' : r.two ? 'yoursT' : 'yours')); view.dimTo(.45);
      good = true; const before = G.score;
      for (const [k, i] of want.entries()) {
        const got = await ok(choose()); view.press(got);
        if (got !== i) { sfx.wrong(); buzz(80); view.nope([got]); view.kick(.4); view.light(i, 0, true); G.hearts--; G.score = before; hud('heart'); say(t('wrong'), 'sad', 1300); await ok(view.wait(850)); view.light(i, 0, false); if (G.hearts <= 0) return end(false, 'lose_hearts'); good = false; break; }
        sfx.note(k); buzz(12); const p = 50 + k * 15; G.score += p; view.light(i, 0, true); view.burst(i, '#ffd24a', 6); view.say(i, `+${p}`, '#ffe07a', .8); setTimeout(() => view.lit.delete(i), 240); hud('score');
      }
    }
    sfx.chest(); say(t('right'), 'happy', 1200); look.word('right', t('right'), 700); G.score += 60 * r.len; hud('score'); await ok(view.wait(750));
  }
  if (L.treasure) await dig();
  if (!L.endless) G.score += G.hearts * 100;
  end(true);
}
async function dig() {
  const { ok, L, b } = G; await ok(view.dimTo(0)); const used = new Set();
  for (let left = L.treasure; left > 0; left--) {
    say(t('dig', { n: left }), 'idle'); let i; do i = await ok(choose()); while (used.has(i)); used.add(i); const u = b.under[i];
    b.under[i] = null; await ok(view.pop([{ i, g: b.cells[i] }])); b.cells[i] = null; 
    if (u === 'treasure') { view.mark(i, u); G.got++; G.score += 200; sfx.chest(); buzz(20); view.art2(i, 0, 2); view.say(i, '+200', '#ffe07a'); pug('celebrate', 900); hud('got'); }
    else if (u === 'mine') { view.mark(i, u); boom(i); G.score = Math.max(0, G.score - 100); view.say(i, '-100', '#ff8ba0'); pug('sad', 900); hud('score'); }
    else { sfx.wrong(); view.say(i, t('empty'), '#cfe0ff', .8); pug('sad', 700); }
    await ok(view.wait(420));
  }
  if (b.under.includes('treasure')) { await ok(view.coverTo(0)); await ok(view.wait(900)); await ok(view.coverTo(1)); }
}
const choose = () => new Promise(r => { G.phase = 'choose'; G.pick = i => { G.phase = 'busy'; G.pick = null; r(i); }; });
function boom(i) { sfx.boom(); buzz([60, 40, 90]); view.art2(i, 1, 2.6, 420); view.ring(i, '#ff5d78', 2); view.kick(.8); view.burst(i, '#ff5d78', 14); }

/* 抵銷 */
function resolve(cells, how, make, chain = 1) {
  const { b } = G, hot = G.combo.frenzy > 0, r = b.clear(cells, how, make), at = make?.i ?? cells[0], pts = clearScore(r.gone.length, chain, hot);
  G.score += pts + r.treasures.length * 200 + r.defused.length * 150;
  view.say(at, G.L.mode === 'tap' && chain > 1 ? `×${chain}  +${pts}` : `+${pts}`, hot ? '#ffd24a' : '#fff', Math.min(1.5, .75 + r.gone.length * .05)); sfx.pop(r.gone.length, chain + G.combo.n); buzz(r.gone.length > 6 ? 30 : 12);
  if (r.gone.length >= 7) view.kick(.35);
  for (const i of r.treasures) { G.got++; view.at(i, () => { view.art2(i, 0, 2.2); view.say(i, t('found'), '#ffe07a', .9); sfx.chest(); }); }
  for (const i of r.disarmed) view.at(i, () => view.say(i, t('disarm'), '#8ff0c4', .8));
  for (const i of r.unlocked) view.at(i, () => { view.say(i, t('unlocked'), '#8fe3ff', .8); view.ring(i, '#8fe3ff'); sfx.power(); });
  for (const i of r.thawed) { view.burst(i, '#dff6ff', 6); view.ring(i, '#dff6ff', .9); }
  for (const i of r.defused) { G.def++; view.say(i, t('defuse'), '#8ff0c4', .9); view.ring(i, '#8ff0c4'); sfx.power(); }
  for (const i of r.mines) { if (hot) { view.say(i, t('disarm'), '#8ff0c4', .8); continue; } boom(i); view.say(i, t('mine'), '#ff8ba0'); G.hearts--; hud('heart'); }
  if (r.mines.length && !hot) say(t('mine'), 'sad', 1500); else if (r.treasures.length) say(t('found'), 'celebrate', 1500); else if (r.unlocked.length) say(t('unlock'), 'happy'); else if (r.defused.length) say(t('defuse'), 'happy');
  hud(r.treasures.length ? 'got' : r.defused.length ? 'def' : r.mines.length ? 'heart' : 'score');
  return { r, anim: view.pop(r.gone, how === 'power' ? cells.from ?? at : null).then(() => make && view.born(make.i)) };
}
async function settle(tapBefore = null) {
  const { b, ok } = G;
  let drops = b.fall();
  await ok(view.fall(drops));
  if (G.L.mode === 'swap') for (let chain = 2; chain < 14; chain++) { const ms = b.matches(); if (!ms.length) break; await ok(Promise.all(ms.map(m => resolve(m.cells, 'chain', m.make, chain).anim))); if (chain === 4) { say(`${t('combo')} ×${chain}`, 'celebrate'); } await ok(view.fall(b.fall())); }
  // Only player tap/power actions pass the snapshot. Timer expiry keeps old behavior.
  if (G.L.mode === 'tap' && tapBefore) for (let chain = 2; chain <= TAP_CHAIN_LIMIT; chain++) {
    const ms = b.tapMatches(tapBefore, drops); if (!ms.length) break;
    tapBefore = b.tapSnapshot();
    const animations = ms.map(m => resolve(m.cells, 'chain', null, chain).anim);
    say(`${t('chain')} ×${chain}`, chain >= 3 ? 'celebrate' : 'happy', 1000);
    await ok(Promise.all(animations));
    drops = b.fall(); await ok(view.fall(drops));
  }
}
async function fire(starts, color) { const { b, ok } = G, f = b.fire(starts, color); pug('happy', 900); await ok(view.cast(starts[0], b.cells[starts[0]]?.k)); sfx.power(); f.beams.forEach(x => view.beam(x)); view.kick(Math.min(1, .3 + f.beams.length * .15)); f.cells.from = starts[0]; await ok(resolve(f.cells, 'power').anim); }
async function act(kind, a, z) {
  const { b, ok, L } = G; G.phase = 'busy'; view.hintCells = null; view.sel = -1; hud();
  const spend = () => { if (L.moves && !(G.combo.frenzy > 0)) { G.moves--; hud('moves'); } };
  try {
    let color = null; const tapBefore = L.mode === 'tap' ? b.tapSnapshot() : null;
    if (kind === 'swap') {
      if (!b.canSwap(a, z)) { sfx.wrong(); if (![a, z].some(i => b.cells[i]?.k === 'bomb' || b.cells[i]?.ice)) await ok(view.swap(a, z, true)); else view.nope([a]); return idle(); }
      sfx.tap(); spend(); await ok(view.swap(a, z)); b.swap(a, z); const P = [z, a].filter(i => POWER[b.cells[i]?.k]);
      if (P.length) { color = P.map(i => b.cells[i === a ? z : a].c).find(c => c >= 0) ?? null; await fire(P, color); }
      else await ok(Promise.all(b.matches([z, a]).map(m => { color = m.c; return resolve(m.cells, 'own', m.make).anim; })));
    } else if (kind === 'power') { spend(); await fire([a]); }
    else { const cells = b.group(a); if (cells.length < TAP_MIN) { view.nope(cells.length ? cells : [a]); say(t(b.cells[a].ice ? 'how_ice' : 'few')); sfx.wrong(); return idle(); } color = b.cells[a].c; const k = Board.tapPower(cells.length, b.rand); view.press(a); spend(); await ok(resolve([a, ...cells.filter(i => i !== a)], 'own', k && { k, i: a }).anim); }
    if (G.combo.hit(color)) { sfx.frenzy(); view.ignite(); music('hot'); say(t('frenzy'), 'celebrate', 2500); buzz([30, 30, 30, 30, 60]); view.kick(.6); { const me = G; setTimeout(() => G === me && !me.over && look.word('frenzy', t('frenzy'), 1000), 620); } }
    comboBar(); G.turn++; await settle(tapBefore);
    if (L.turn && G.turn % L.turn === 0 && !cleared()) { say(t('turned')); await ok(view.wait(200)); await ok(view.rotate(() => b.rotate())); hud('turn'); }
    if (L.bombs && G.turn % L.bombs.every === 0 && b.cells.filter(c => c.k === 'bomb').length < L.bombs.max) { const old = view.board.cells.map(c => c.id), i = b.addBomb(L.bombs.seconds); if (i >= 0) { view.sprites.delete(old[i]); view.born(i); say(t('how_bomb')); sfx.tick(); } }
    await check();
  } catch (e) { if (e !== STOP) throw e; }
}
const cleared = () => !G.solo && G.got >= G.L.treasure && G.def >= (G.L.defuse || 0);
async function check() {
  const { b, L, ok } = G;
  if (G.hearts <= 0) return end(false, 'lose_hearts');
  if (cleared()) { G.score += G.moves * 150 + G.hearts * 100; return end(true); }
  if (L.moves != null && G.moves <= 0) return end(false, 'lose_moves');
  if (L.seconds && G.left <= 0) return end(true);
  if (G.solo && !b.under.includes('treasure')) { b.under.fill(null); b.hide('mine', L.mine); b.hide('treasure', L.treasure); say(t('look')); await preview(3, true); }
  if (!b.hint()) { say(t('shuffle')); b.shuffle(); await ok(view.reshuffle()); }
  idle();
}
/* 只在輪到玩家時計時，動畫與亮燈期間不扣 */
let last = performance.now(), shownSec = 0;
setInterval(async () => {
  const now = performance.now(), dt = Math.min(.25, (now - last) / 1000); last = now;
  if (!G || G.phase !== 'idle' || view.paused || card.open || G.L.mode === 'recall') return;
  const was = G.combo.tick(dt); if (was === 'end') music('play'); if (was || G.combo.frenzy || G.combo.n) comboBar();
  if ((G.idle += dt) > 7 && !view.hintCells && !G.combo.frenzy) { const m = G.b.hint(); view.hintCells = m?.cells; }
  if (G.L.seconds) { G.left -= dt; const s = Math.ceil(G.left); if (s !== shownSec) { shownSec = s; if (s <= 10) sfx.tick(); hud(); } if (G.left <= 0) return end(true); }
  if (G.combo.frenzy) return;
  const dead = []; G.b.cells.forEach((c, i) => { if (c.k === 'bomb') { const w = Math.ceil(c.t); c.t -= dt; if (Math.ceil(c.t) !== w && c.t < 5) sfx.tick(); if (c.t <= 0) dead.push(i); } });
  if (!dead.length) return;
  G.phase = 'busy'; view.sel = -1; try { for (const i of dead) { boom(i); view.say(i, t('boom'), '#ff8ba0'); view.sprites.delete(G.b.cells[i].id); G.b.cells[i] = null; G.hearts--; } hud('heart'); say(t('boom'), 'sad', 1500); await G.ok(view.wait(320)); await settle(); await check(); } catch (e) { if (e !== STOP) throw e; }
}, 100);

function end(win, why) {
  if (G.over) return; G.over = true; G.phase = 'over'; const { solo, id, L, score } = G; G.combo = new Combo(); comboBar(); hud();
  const n = win && !solo ? stars(score, L.marks) : 0; let record = false;
  if (solo) { record = score > (save.best[id] || 0); if (record) save.best[id] = score; } else if (n > (save.stars[id] || 0)) save.stars[id] = n; store();
  const me = G, good = win && !solo || record; pug(good ? 'celebrate' : 'sad'); good ? sfx.win() : sfx.lose(); if (win && !solo) { say(t('win')); for (let i = 0; i < G.b.n; i += 5) setTimeout(() => G === me && view.burst(i, '#ffd24a', 8), i * 18); }
  setTimeout(() => { if (G !== me) return; const next = !solo && win && LEVELS[id + 1], home = () => { shut(); showMap(); };
    const head = !solo ? look.art(win ? 'clear' : 'close', t(win ? 'win' : 'lose')) : record ? t('record') : L.seconds ? t('time') : t('lose');
    open(`<canvas data-pug width="308" height="440"></canvas><div class="top" style="justify-content:center;margin:0 0 6px"><b>${head}</b></div>${n ? `<div class="stars">${[1, 2, 3].map(s => `<svg class="${n >= s ? 'on' : ''}" style="--i:${s}"><use href="#i-star"/></svg>`).join('')}</div>` : ''}<div class="big">${num(score)}</div><p class="mid">${why && !solo ? t(why) : solo && L.endless ? t('reach', { n: num(G.round) }) : solo ? t('best', { n: num(save.best[id]) }) : t('score')}</p>${next ? btn('next', t('next')) : ''}${btn('again', t('again'), next ? 1 : 0)}${btn('map', t('map'), 1)}`,
      { next: () => { shut(); intro(id + 1); }, again: () => { shut(); start(id); }, map: home }, home); if (!good) pug('sad'); }, 1100);
}

/* ---------- 操作 ---------- */
let down = null;
function choosePoint(i) {
  if (!G || i < 0) return; G.idle = 0;
  if (G.phase === 'choose') return G.pick(i);
  if (G.phase !== 'idle') return;
  const c = G.b.cells[i]; view.hintCells = null; view.dirty = true;
  if (c.k === 'bomb') return view.nope([i]);
  if (c.ice) { view.nope([i]); sfx.wrong(); say(t('how_ice')); return; }
  if (G.L.mode === 'tap') return act(POWER[c.k] ? 'power' : 'group', i);
  if (view.sel >= 0 && view.sel !== i && G.b.near(i).includes(view.sel)) return act('swap', view.sel, i);
  if (view.sel === i) { view.sel = -1; return POWER[c.k] ? act('power', i) : undefined; }
  view.sel = i; sfx.tap(); view.press(i); return 'picked';
}
canvas.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); view.cursor = -1; const i = view.hit(e); if (choosePoint(i) === 'picked') { down = { i, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', e => { if (!down || !G || G.phase !== 'idle') return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < view.cell * .36) return; const b = G.b, x = b.x(down.i), y = b.y(down.i), j = Math.abs(dx) > Math.abs(dy) ? b.at(x + Math.sign(dx), y) : b.at(x, y + Math.sign(dy)), i = down.i; down = null; if (j >= 0) act('swap', i, j); });
canvas.addEventListener('pointerup', () => { if (down && G?.phase === 'idle' && POWER[G.b.cells[down.i]?.k]) { const i = down.i; act('power', i); } down = null; }); canvas.addEventListener('pointercancel', () => { down = null; });
canvas.addEventListener('keydown', e => { if (!G) return; const b = G.b, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const c = Math.max(0, view.cursor), j = b.at(b.x(c) + d[0], b.y(c) + d[1]); view.cursor = view.cursor < 0 ? 0 : j < 0 ? c : j; view.dirty = true; } else if ((e.key === 'Enter' || e.key === ' ') && view.cursor >= 0) { e.preventDefault(); unlock(); choosePoint(view.cursor); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && G && !card.open) pause(); });
new ResizeObserver(() => { view.resize(); }).observe(canvas);

if (q.has('dev')) window.__crew = { get G() { return G; }, view, start, save, act };
// 道具圖載不到時沿用程式畫的簡圖，不擋遊戲
await Promise.all([view.load(), install(view).catch(e => console.warn('board art unavailable, using the drawn props', e))]); showMap(); document.documentElement.dataset.ready = '1';
