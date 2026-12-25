// 音訊模組：缺檔靜音不報錯、不請求未交付的檔案、自動播放解鎖、靜音、背景分頁、同播與優先級、BGM 對照。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { readJson, ROOT, jsFiles } from './helpers.mjs';

const { GameAudio, VoiceLimiter, musicFor: runtimeMusicFor, previewMusicEnabled, stageSelectMusic, PENDING } = await import('../../js/core/audio.js');
// Existing regression suite deliberately checks the explicit old-mode fallback.
const musicFor = state => runtimeMusicFor({ preview: false, ...state });
const catalog = readJson('data/audio-catalog.json');
const { prepareMoveFilm } = await import('../../js/kaiju/move-film.js');

const fakeCtx = () => {
  const log = { sources: 0, started: 0, stopped: 0, suspend: 0, resume: 0 };
  const node = () => ({ gain: { value: 1, setTargetAtTime(v) { this.value = v; } }, connect() {}, playbackRate: { value: 1 } });
  const ctx = { log, currentTime: 0, destination: {}, createGain: node, createMediaElementSource() { return node(); }, resume() { log.resume++; }, suspend() { log.suspend++; },
    createBufferSource() { log.sources++; const n = node(); n.start = () => log.started++; n.stop = () => log.stopped++; return n; },
    decodeAudioData: async () => ({ duration: 1 }) };
  return ctx;
};
const fakeEl = () => { const el = { src: '', loop: false, currentTime: 0, duration: NaN, ended: false, plays: 0, pauses: 0, play() { el.plays++; return Promise.resolve(); }, pause() { el.pauses++; }, addEventListener() {} }; return el; };
const ready = (n = 3) => ({ ...catalog, sfx: catalog.sfx.map((s) => ({ ...s, status: '已交付' })), music: catalog.music.map((m) => ({ ...m, status: '已交付' })) });
const mk = (cat, extra = {}) => {
  const ctx = fakeCtx(); let t = 0; const fetched = [];
  const els = []; const a = new GameAudio({ catalog: cat, settings: {}, makeCtx: () => ctx, makeEl: () => { const e = fakeEl(); els.push(e); return e; }, loadBuffer: async (u) => { fetched.push(u); return extra.missing ? null : new ArrayBuffer(8); }, now: () => t, preview: !!extra.preview });
  return { a, ctx, fetched, els, tick: (x) => { t += x; } };
};
const settle = () => new Promise((r) => setTimeout(r, 5));

test('未交付的音效（等待外部交付）：靜音、不請求檔案、不報錯', async () => {
  const pend = catalog.sfx.filter((s) => s.status === PENDING);
  assert.equal(pend.length, 17);
  const { a, ctx, fetched } = mk({ ...catalog, sfx: pend, music: [] });
  a.unlock();
  for (const s of pend) assert.equal(a.play(s.id), false);
  a.ambient(['sfx_amb_rain']); await settle();
  assert.equal(fetched.length, 0, '不得請求未交付的檔案（否則產生 404）');
  assert.equal(ctx.log.started, 0); assert.equal(a.stats.missingFiles, 0);
});

test('首屏只載入介面音效；戰鬥音效等 preloadStage；音樂不預載', async () => {
  const { a, fetched, els } = mk(catalog); a.unlock(); await settle();
  assert.ok(fetched.length > 0 && fetched.every((u) => /sfx_ui_/.test(u)), fetched.join());
  assert.ok(els.every((e) => !/bgm_/.test(e.src)));
  const n = fetched.length; a.preloadStage(); await settle(); assert.ok(fetched.length > n + 10);
});

test('音樂串流：解鎖前不動、解鎖後播 audio 元素；切曲淡入淡出；背景分頁暫停', async () => {
  let t = 0; const { a, els } = mk(catalog, { now: () => t }); a.now = () => t;
  a.music('bgm_title'); await settle(); assert.ok(els.length === 0);
  a.unlock(); await settle();
  const cur = () => a.curMusic?.id; assert.equal(cur(), 'bgm_title');
  const el = els.find((e) => /bgm_title/.test(e.src)); assert.ok(el && el.plays >= 1);
  a.music('bgm_z1-explore'); await settle(); assert.equal(cur(), 'bgm_z1-explore');
  t += 5; a.tick(); assert.equal(a.decks.filter((d) => d.busy).length, 1, '舊曲淡出後釋放');
  a.setHidden(true); assert.ok(a.decks.every((d) => !d.busy || d.el.pauses > 0));
});

test('進入自帶音軌的片頭時，立即清空所有 BGM 牌組，跳過後能正常復播', () => {
  const { a, tick } = mk(catalog);
  a.unlock();
  a.music('bgm_title'); tick(2); a.tick();
  a.music('bgm_z1-explore'); tick(0.2); a.tick();
  const active = a.decks.filter((d) => d.busy);
  assert.equal(active.length, 2);
  a.stopMusicForVideo();
  assert.equal(a.wantMusic, null);
  assert.equal(a.curMusic, null);
  assert.ok(a.decks.every((d) => !d.busy && !d.fade && d.gain.gain.value === 0));
  assert.ok(active.every((d) => d.el.pauses > 0));
  tick(2); a.tick();
  assert.ok(a.decks.every((d) => !d.busy));
  a.music('bgm_title');
  assert.equal(a.curMusic.id, 'bgm_title');
});

test('尾段交叉淡化重播；一次性曲目不循環；勝利接結算', async () => {
  let t = 0; const { a, els } = mk(catalog); a.now = () => t; a.unlock();
  a.music('bgm_z1-explore'); const el = els.find((e) => /bgm_z1-explore/.test(e.src));
  el.duration = 100; el.currentTime = 50; t += 2; a.tick(); assert.equal(els.filter((e) => /z1-explore/.test(e.src)).length, 1);
  el.currentTime = 99; t += 1; a.tick(); assert.equal(els.filter((e) => /z1-explore/.test(e.src)).length, 2, '尾段開第二個牌組重播');
  a.music('bgm_b0-miniboss');
  assert.equal(a.curMusic.id, 'bgm_b0-miniboss');
  a.music('bgm_win');
  const win = a.curMusic.deck.el; win.duration = 3.2; win.currentTime = 3.2; win.ended = true; t += 1; a.tick();
  assert.equal(a.curMusic.id, 'bgm_result'); assert.equal(a.curMusic.want, 'bgm_win');
  a.music('bgm_lose'); const lose = a.curMusic.deck.el; lose.duration = 8; lose.currentTime = 8; lose.ended = true; t += 1; a.tick(); t += 1; a.tick();
  assert.ok(a.curMusic.done, '失敗曲播完不重播');
});

test('已交付但檔案不存在：不丟錯、記一次缺檔、之後不再重試', async () => {
  const { a, fetched } = mk(ready(), { missing: true });
  a.unlock(); await settle();
  assert.equal(a.play('sfx_ui_tap'), false);
  assert.ok(a.missing.has('sfx_ui_tap')); const n = a.stats.missingFiles, f = fetched.length;
  assert.equal(a.play('sfx_ui_tap'), false); await settle();
  assert.equal(a.stats.missingFiles, n); assert.equal(fetched.length, f);
  a.music('bgm_title'); await settle(); assert.ok(a.curMusic?.id === 'bgm_title' || a.curMusic === null);
});

test('已交付且存在：載入後可播放；未知 ID 回傳 false 不丟錯', async () => {
  const { a, ctx } = mk(ready());
  a.unlock(); assert.equal(a.play('sfx_ui_tap'), false); await settle();
  assert.equal(a.play('sfx_ui_tap'), true); assert.equal(ctx.log.started, 1);
  assert.equal(a.play('sfx_nope'), false); assert.equal(a.stats.unknown, 1);
});

test('自動播放解鎖：手勢前不建立 AudioContext，之後才有聲音', async () => {
  let made = 0; const ctx = fakeCtx();
  const a = new GameAudio({ catalog: ready(), settings: {}, makeCtx: () => { made++; return ctx; }, makeEl: fakeEl, loadBuffer: async () => new ArrayBuffer(1) });
  const handlers = {}; const target = { addEventListener: (e, f) => { handlers[e] = f; }, removeEventListener() {} };
  a.bindUnlock(target); a.preload(['sfx_ui_tap']);
  assert.equal(made, 0); assert.equal(a.play('sfx_ui_tap'), false);
  handlers.pointerdown(); assert.equal(made, 1); assert.ok(a.unlocked); assert.ok(ctx.log.resume >= 1);
});

test('靜音開關：寫進 settings，靜音時不發聲，取消後恢復', async () => {
  const { a } = mk(ready()); a.unlock(); a.preload(['sfx_ui_tap']); await settle();
  assert.ok(a.play('sfx_ui_tap'));
  a.setMuted(true); assert.equal(a.settings.muted, true); assert.equal(a.master.gain.value, 0); assert.equal(a.play('sfx_ui_tap'), false);
  a.setMuted(false); assert.equal(a.master.gain.value, 1); assert.ok(a.play('sfx_ui_tap'));
});

test('切到背景分頁：靜音並暫停，回來後恢復（使用者靜音時不恢復）', async () => {
  const { a, ctx } = mk(ready()); a.unlock(); a.preload(['sfx_ui_tap']); await settle();
  a.setHidden(true); assert.equal(a.master.gain.value, 0); assert.equal(a.play('sfx_ui_tap'), false); assert.ok(ctx.log.suspend >= 1);
  const before = ctx.log.resume; a.setHidden(false); assert.ok(ctx.log.resume > before); assert.ok(a.play('sfx_ui_tap'));
  a.setMuted(true); a.setHidden(true); a.setHidden(false); assert.equal(a.master.gain.value, 0);
});

test('同播數：同 ID 超過 maxVoices 時搶走最舊的', () => {
  const L = new VoiceLimiter(16);
  const req = (t) => L.request({ id: 'x', priority: 3, maxVoices: 2, dur: 10 }, t);
  const a = req(0), b = req(1), c = req(2);
  assert.ok(a.ok && b.ok && c.ok); assert.equal(c.stolen.length, 1); assert.equal(c.stolen[0], a.voice);
  assert.equal(L.voices.filter((v) => v.id === 'x').length, 2);
});

test('總數上限與優先級：滿了以後重要的搶走不重要的，不重要的被放棄', () => {
  const L = new VoiceLimiter(3);
  L.request({ id: 'a', priority: 4, maxVoices: 3, dur: 9 }, 0); L.request({ id: 'b', priority: 3, maxVoices: 3, dur: 9 }, 1); L.request({ id: 'c', priority: 2, maxVoices: 3, dur: 9 }, 2);
  const low = L.request({ id: 'd', priority: 4, maxVoices: 3, dur: 9 }, 3);
  assert.equal(low.ok, true, '同為最低優先度：搶最舊的最低優先度');
  assert.equal(low.stolen[0].id, 'a');
  const L2 = new VoiceLimiter(2);
  L2.request({ id: 'a', priority: 1, maxVoices: 1, dur: 9 }, 0); L2.request({ id: 'b', priority: 1, maxVoices: 1, dur: 9 }, 1);
  assert.equal(L2.request({ id: 'c', priority: 4, maxVoices: 1, dur: 9 }, 2).ok, false);
  assert.equal(L2.request({ id: 'd', priority: 1, maxVoices: 1, dur: 9 }, 2).ok, true);
  const L3 = new VoiceLimiter(2); L3.request({ id: 'a', priority: 2, maxVoices: 1, dur: 1 }, 0);
  assert.equal(L3.request({ id: 'a2', priority: 2, maxVoices: 1, dur: 1 }, 5).ok, true, '已播完的聲音不佔名額');
});

test('實際播放時 maxVoices 被遵守', async () => {
  const cat = ready(); const { a, ctx, tick } = mk(cat);
  a.unlock(); a.preload(['sfx_ui_confirm']); await settle(); // maxVoices 1
  assert.ok(a.play('sfx_ui_confirm')); assert.ok(a.play('sfx_ui_confirm'));
  assert.equal(ctx.log.stopped, 1, '第二次搶走第一個'); tick(0);
});

test('BGM 對照：選單、探索、戰鬥、首領、休息、勝敗', () => {
  assert.equal(musicFor({ phase: 'menu' }), 'bgm_title'); assert.equal(musicFor({ phase: 'menu', returned: true }), 'bgm_base');
  assert.equal(musicFor({ phase: 'combat', stageId: '1-2' }), 'bgm_z1-explore');
  assert.equal(musicFor({ phase: 'combat', stageId: '1-2', fighting: true, roomType: 'combat' }), 'bgm_z1-explore');
  assert.equal(musicFor({ phase: 'combat', stageId: '1-1', fighting: true, roomType: 'boss', bossId: 'miniboss01' }), 'bgm_b0-miniboss');
  assert.equal(musicFor({ phase: 'combat', stageId: '1-2', fighting: true, roomType: 'boss', bossId: 'beast01' }), 'bgm_b1-zhuyan');
  assert.equal(musicFor({ phase: 'combat', roomType: 'rest' }), 'bgm_rest');
  assert.equal(musicFor({ phase: 'combat', briefing: true }), 'bgm_z1-explore');
  assert.equal(musicFor({ phase: 'combat', result: 'win' }), 'bgm_win'); assert.equal(musicFor({ phase: 'combat', result: 'lose' }), 'bgm_lose');
  assert.equal(musicFor({ phase: 'combat', awakening: true }), 'bgm_s-humanity');
  const ids = new Set(catalog.music.map((m) => m.id));
  for (const s of [{ phase: 'menu' }, { phase: 'combat', stageId: '1-1' }, { phase: 'combat', stageId: '1-2', fighting: true, roomType: 'boss', bossId: 'beast01' }]) assert.ok(ids.has(musicFor(s)));
});

test('playRef：依 catalog refs 找音效；前搖與施放分開', async () => {
  const { a } = mk(ready()); a.unlock(); a.preload(catalog.sfx.map((s) => s.id)); await settle();
  assert.equal(a.playRef('weiyan_flamedash'), true);
  assert.equal(a.playRef('zhuyan_charge', 'windup'), true, 'sfx_boss_zy_roar 是前搖');
  assert.equal(a.playRef('no_such_ref'), false);
  assert.deepEqual(a.refs.get('mini_slam').map((x) => [x.id, x.windup]).sort(), [['sfx_boss_roar_low', true], ['sfx_boss_slam_hit', false]]);
});

test('原始碼裡 play(...) 用到的音效 ID 都在 catalog；catalog 的 refs 有被至少一個呼叫點對應', () => {
  const sounds = [...catalog.sfx, ...catalog.cinematicSfx, ...catalog.duelSfx, ...catalog.mazeSfx].filter(s => !s.archived);
  const ids = new Set(sounds.map(s => s.id));
  const used = new Set();
  // Resolve the movie cues through the runtime builder instead of testing its prefix as a file.
  const { document, EW } = globalThis;
  try {
    globalThis.document = { createElement: () => ({ dataset: {}, style: {} }) };
    globalThis.EW = { VERSION: 'test' };
    for (const actor of ['bifang', 'zhuyan', 'xiangliu']) for (const kind of actor === 'bifang' ? ['small','big','wait'] : ['small','big']) {
      const id = prepareMoveFilm(kind, actor).dataset.sound;
      assert.ok(ids.has(id), id);
      used.add(id);
    }
  } finally {
    if (document === undefined) delete globalThis.document; else globalThis.document = document;
    if (EW === undefined) delete globalThis.EW; else globalThis.EW = EW;
  }
  const src = jsFiles().map((f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
  for (const m of src.matchAll(/'(sfx_[a-z0-9_]+)'(?!\s*\+)/g)) { assert.ok(ids.has(m[1]), `${m[1]} 不在 audio-catalog`); used.add(m[1]); }
  const dynamic = ['sfx_wy_', 'sfx_st_', 'sfx_bz_', 'sfx_foe_e', 'sfx_boss_zy', 'sfx_boss_grunt', 'sfx_boss_slam_hit', 'sfx_boss_charge', 'sfx_boss_sweep', 'sfx_boss_brood', 'sfx_hero_atk_heavy', 'sfx_env_vent_burst'];
  const never = sounds.filter((s) => !used.has(s.id) && !dynamic.some((d) => s.id.startsWith(d)));
  assert.deepEqual(never.map((s) => s.id), [], '這些音效沒有任何呼叫點');
  assert.ok(src.includes('playRef(a.id'), '敵人技用 refs 播放');
  assert.ok(src.includes('playRef(s.id)') && src.includes('playRef(A.id)'), '英雄技能與普攻用 refs 播放');
});

test('auto start respects mute and visibility, user activation retries a blocked track on the same deck', async () => {
  const { a, ctx, els } = mk(catalog);
  a.music('bgm_title');
  a.settings.muted = true;
  a.tryAutoplay();
  assert.equal(els.length, 0);
  a.settings.muted = false;
  a.setHidden(true);
  a.tryAutoplay();
  assert.equal(els.length, 0);
  ctx.state = 'running';
  let blocked;
  a.onBlocked = value => { blocked = value; };
  a.makeEl = () => {
    const e = fakeEl();
    els.push(e);
    e.paused = true;
    e.play = async () => {
      if (e.src.includes('bgm_title') && !e.plays++) { e.paused = true; throw new DOMException('blocked', 'NotAllowedError'); }
      e.paused = false;
    };
    return e;
  };
  a.setHidden(false);
  await settle();
  assert.equal(blocked, true);
  const deck = a.curMusic.deck;
  a.resumeFromInput();
  await settle();
  assert.equal(deck.el.paused, false);
  assert.equal(blocked, false);
  assert.equal(a.curMusic.deck, deck);
  a.resumeFromInput();
  assert.equal(deck.el.plays, 2);
  a.music('bgm_map');
  assert.equal(a.curMusic.id, 'bgm_map');
  assert.equal(els.length, 3);
  a.stopMusicForVideo();
  a.resumeFromInput();
  assert.equal(a.curMusic, null);
});

test('title BGM toggle skips opt-out unlock, keeps SFX, remembers volume, and starts after user consent', async () => {
  const { a, ctx } = mk(catalog);
  ctx.state = 'running';
  const registered = {};
  a.bindUnlock({ addEventListener: (event, listener) => { registered[event] = listener; } }, event => event.toggle);
  const states = [];
  a.onMusicVolume = () => states.push(a.musicEnabled);
  let musicAttempts = 0, activated = false;
  a.makeEl = () => {
    const e = fakeEl();
    e.paused = true;
    e.play = async () => {
      if (e.src.includes('bgm_title')) {
        musicAttempts++;
        if (!activated) throw new DOMException('blocked', 'NotAllowedError');
      }
      e.paused = false;
    };
    return e;
  };
  a.setMusicVolume(0.45);
  a.music('bgm_title');
  a.tryAutoplay();
  await settle();
  assert.equal(a.musicEnabled, true);
  assert.equal(a.curMusic.deck.blocked, true);
  assert.equal(musicAttempts, 1);

  activated = true;
  registered.pointerdown({ toggle: true });
  assert.equal(musicAttempts, 1);
  a.setMusicEnabled(false);
  assert.equal(a.curMusic, null);
  assert.equal(a.wantMusic, 'bgm_title');
  assert.equal(a.settings.bgmLastVolume, 0.45);
  assert.equal(a.settings.bgmVolume, 0);
  assert.ok(a.play('sfx_ui_tap'));
  registered.click({ toggle: false });
  assert.equal(musicAttempts, 1, 'turning off before unlock suppresses any later retry');

  a.setMusicEnabled(true);
  await settle();
  assert.equal(a.settings.bgmVolume, 0.45);
  assert.equal(a.curMusic.deck.el.paused, false);
  assert.deepEqual(states, [true, false, true]);
});

test('saved title music off remains silent on autoplay and ordinary interaction', () => {
  const { a, els } = mk(catalog);
  a.settings.bgmVolume = 0;
  a.music('bgm_title');
  a.tryAutoplay();
  assert.equal(els.length, 0);
  a.resumeFromInput();
  assert.equal(a.curMusic, null);
  a.setMusicEnabled(true);
  assert.equal(a.settings.bgmVolume, 0.8);
  assert.equal(a.curMusic.id, 'bgm_title');
});

test('cinematic duck preserves the user setting and restores latest music level on exit',async()=>{
 const { a } = mk(catalog); a.unlock();
 a.setMusicVolume(0.45);
 const release = a.duckMusic(0.28);
 assert.equal(a.bgmBus.gain.value, 0.45 * 0.28);
 assert.equal(a.settings.bgmVolume, 0.45);
 a.setMusicVolume(0.6);
 assert.equal(a.bgmBus.gain.value, 0.6 * 0.28);
 assert.equal(await a.prepareFilmSound('sfx_duel_bifang_big'),true);
 release(); release();
 assert.equal(a.bgmBus.gain.value,0.6);
 clearInterval(a.timer);
});

test('探索移動只有腳步與無字喘息，六位角色不載入走路台詞，戰鬥與暫停讓聲',async()=>{
  const {Footfalls}=await import('../../js/core/footfalls.js');
  assert.deepEqual(catalog.movement.map(s=>s.id),['step_1','step_2','step_3']);
  for(const id of ['weiyan','shenting','baizhi','hailan','yueli','shipo']){
    const breath=['weiyan','shenting','shipo'].includes(id)?'story_breath_m':'story_breath_f';
    const {a,tick,ctx}=mk(catalog);
    const walk=new Footfalls(a);
    const run=(n,distance=.2,explore=true)=>{
      for(let i=0;i<n;i++){tick(1/30);walk.update(1/30,id,distance,explore);}
    };
    run(40);
    a.unlock();walk.preload();await settle();
    assert(![...a.sfx.keys()].some(s=>s.startsWith('walk_')));
    assert(a.buffers.has(breath));
    run(50,0);run(50,1);
    assert.equal(ctx.log.started,0);
    run(40,.2,false);
    assert(a.sfxLog.every(s=>s.startsWith('step_')));
    run(32);
    assert(!a.sfxLog.includes(breath));
    run(46);
    assert(a.sfxLog.includes(breath));
    const before=ctx.log.stopped;
    run(1,.2,false);
    assert(ctx.log.stopped>before);
    run(450);
    assert.equal(a.sfxLog.filter(s=>s===breath).length,1);
    run(180);
    assert.equal(a.sfxLog.filter(s=>s===breath).length,2);
    assert(a.sfxLog.every(s=>s===breath||s.startsWith('step_')));
    walk.interrupt();
    const n=ctx.log.started;
    a.setSfxVolume(0);run(50);
    assert.equal(ctx.log.started,n);
    for(const item of catalog.movement)assert(fs.existsSync(path.join(ROOT,item.runtime)));
  }
});

test('開戰後解除靜音也載入分角色短聲，失敗的檔案不會串到其他角色', async () => {
  const { a, tick } = mk(catalog);
  a.loadBuffer = async name => name.endsWith('hero_breath_v01.mp3') ? null : name;
  a.makeCtx = () => ({ ...fakeCtx(), decodeAudioData: async file => ({ file, duration: .4 }) });
  a.settings.muted = true;
  a.preloadStage(); a.unlock(); a.setMuted(false);
  await Promise.all(a.loading.values());
  for (const [voice, ids] of Object.entries({ weiyan:['02'], shenting:['03','04'], baizhi:['05','06'] })) {
    assert.deepEqual(a.buffers.get('sfx_hero_hurt:' + voice).map(b => b.file.match(/hero_breath_v(\d+)\.mp3/)[1]), ids);
    assert.ok(a.play('sfx_hero_hurt', { voice }));
  }
  assert.ok(a.play('sfx_foe_die'));
  tick(.06); assert.equal(a.play('sfx_foe_die'), false);
  tick(.09); assert.ok(a.play('sfx_foe_die'));
  assert.ok(a.play('sfx_boss_die'));
  a.setMuted(true);
  assert.equal(a.play('sfx_hero_hurt', {voice:'weiyan'}), false);
});

test('開始遊戲首觸等待預載，僅播放一次，靜音與過遲的解碼都不補播', async () => {
  for (const mode of ['cold','late','mute']) {
    const { a, tick } = mk(catalog);
    a.unlock();
    const pending = a.playStart();
    if (mode === 'late') tick(.8);
    if (mode === 'mute') a.setMuted(true);
    assert.equal(await pending, mode === 'cold');
    assert.deepEqual(a.sfxLog ?? [],mode === 'cold' ? ['sfx_ui_start'] : []);
  }
});

test('一鍵過關和正式過關只留勝利配樂，無額外鼓聲', async () => {
  const { Stage } = await import('../../js/combat/stage.js');
  const { a, ctx, tick } = mk(catalog);
  a.unlock(); await settle();
  const starts = [];
  const source = ctx.createBufferSource;
  ctx.createBufferSource = () => ({ ...source(), start: (when, offset) => starts.push(offset) });
  const stage = Object.assign(Object.create(Stage.prototype), {
    id:'1-1', shards:[], blessings:[], g:{ flags:{quickPass:true}, audio:a, hud:{bossBar(){},showEnd(){}}, save:{markClear(){}} }
  });
  stage.clearForQuickPass();
  stage.clearForQuickPass();
  assert.deepEqual(starts, []);
  assert.equal(stage.g.result,'win');
  tick(4);
  stage.done = false;
  stage.complete();
  assert.deepEqual(starts, []);
  assert.equal(stage.g.result,'win');
});

test('巨獸初現只跟首次變身，接朱厭戰曲，重播與後續首領直接入戰曲', async () => {
  const { encounterMusic } = await import('../../js/kaiju/intro.js');
  const { a } = mk(catalog); a.unlock();
  const tracks = readJson('data/combat/kaiju.json').kaiju.map(k => k.bgm);
  encounterMusic(a, tracks[0]);
  assert.equal(a.curMusic.id, 'bgm_boss-intro');
  a.music(tracks[0]); // 播放中交棒給戰鬥
  assert.equal(a.curMusic.id, 'bgm_boss-intro');
  Object.assign(a.curMusic.deck.el, { duration:5.46, currentTime:5.46, ended:true });
  a.tick();
  assert.equal(a.curMusic.id, tracks[0]);
  for (const id of ['bgm_b0-miniboss', ...tracks]) {
    a.music('bgm_map');
    a.music(id);
    assert.equal(a.curMusic.id, id);
  }
  encounterMusic(a, tracks[0]);
  assert.equal(a.curMusic.id, tracks[0]);
});

test('各區進房、遇敵、增援與清場保持同一串流且不中斷', () => {
  for (const z of [1, 2, 3, 4, 5, 6]) {
    const { a } = mk(catalog); a.unlock();
    const stage = { phase: 'combat', stageId: z + '-1' };
    const track = z === 6 ? 'bgm_z6-combat' : `bgm_z${z}-explore`;
    a.stageMusic(musicFor(stage), stage);
    assert.equal(a.curMusic.id, track);
    const { deck } = a.curMusic, pauses = deck.el.pauses;
    deck.el.currentTime = 26.375;
    for (const fighting of [true, true, false, true, false]) {
      a.stageMusic(musicFor({ ...stage, roomType: 'combat', fighting }), stage);
      assert.equal(a.curMusic.deck, deck);
      assert.equal(deck.el.currentTime, 26.375);
      assert.equal(deck.el.pauses, pauses);
    }
  }
});

test('鏡淵進場、休息、守門與覺醒都不提前播放帝江戰曲', () => {
  const stage = { phase: 'combat', stageId: '6-1' };
  const { a } = mk(catalog); a.unlock();
  a.music('bgm_z6-combat');
  const { deck } = a.curMusic;
  deck.el.currentTime = 19.5;
  for (const state of [{ briefing: true }, { roomType: 'rest' }, { roomType: 'boss', fighting: true, bossId: 'beast06' }, { awakening: true }]) {
    a.stageMusic(musicFor({ ...stage, ...state }), stage);
    assert.equal(a.curMusic.id, 'bgm_z6-combat');
    assert.equal(a.curMusic.deck, deck);
    assert.equal(deck.el.currentTime, 19.5);
  }
  assert.equal(musicFor({ ...stage, result: 'lose' }), 'bgm_lose');
});

test('關音樂、暫停後的首領戰切換會延後復播；重開關卡不沿用舊秒數', () => {
  const { a } = mk(catalog); a.unlock();
  const stage = {}, explore = 'bgm_z1-explore', combat = 'bgm_b1-zhuyan';
  a.stageMusic(explore, stage);
  a.curMusic.deck.el.currentTime = 46.25;
  a.setMusicVolume(0);
  a.stageMusic(combat, stage);
  a.stageMusic(explore, stage);
  assert.equal(a.curMusic, null);
  a.setMusicVolume(.8);
  assert.equal(a.curMusic.deck.el.currentTime, 46.25);
  a.stageMusic(combat, stage);
  a.setScenePaused(true);
  a.stageMusic(explore, stage);
  assert.equal(a.curMusic.want, combat);
  a.setScenePaused(false);
  assert.equal(a.curMusic.deck.el.currentTime, 46.25);
  a.stageMusic(explore, {});
  assert.equal(a.curMusic.deck.el.currentTime, 0);
});

test('需要讀取 metadata 的串流也復播到正確位置，結算後不沿用書籤', () => {
  const ctx = fakeCtx();
  const makeEl = () => {
    const callbacks = new Map(); let ready = 0, time = 0, source = '';
    return {
      get src() { return source; }, set src(v) { source = v; ready = 0; time = 0; },
      get readyState() { return ready; },
      get currentTime() { return time; }, set currentTime(v) { if (!ready && v > 0) throw new Error('metadata required'); time = v; },
      play() { return Promise.resolve(); }, pause() {},
      addEventListener(n, cb) { callbacks.set(n, cb); },
      removeEventListener(n, cb) { if (callbacks.get(n) === cb) callbacks.delete(n); },
      loadMeta() { ready = 1; callbacks.get('loadedmetadata')?.(); }
    };
  };
  const a = new GameAudio({ catalog, makeCtx: () => ctx, makeEl, loadBuffer: async () => new ArrayBuffer(1) }); a.unlock();
  const stage = {}, explore = 'bgm_z1-explore', combat = 'bgm_b1-zhuyan';
  a.stageMusic(explore, stage);
  a.curMusic.deck.el.loadMeta();
  a.curMusic.deck.el.currentTime = 20.125;
  a.stageMusic(combat, stage);
  a.stageMusic(explore, stage);
  const restore = a.curMusic.deck.el;
  assert.equal(restore.currentTime, 0);
  restore.loadMeta();
  assert.equal(restore.currentTime, 20.125);
  a.stageMusic(combat, stage);
  a.stageMusic('bgm_lose', null);
  a.stageMusic(explore, stage);
  a.curMusic.deck.el.loadMeta();
  assert.equal(a.curMusic.deck.el.currentTime, 0);
});

test('鏡淵敲鐘回到青銅之鐘，解謎後鏡淵裂戰從原秒數續播', () => {
  const { a } = mk(catalog); a.unlock();
  const stage = { phase: 'combat', stageId: '6-1' };
  a.stageMusic(musicFor(stage), stage);
  a.curMusic.deck.el.currentTime = 21.5;
  a.stageMusic(musicFor({ ...stage, bellPuzzle: true }), stage);
  assert.equal(a.curMusic.id, 'bgm_z6-explore');
  a.curMusic.deck.el.currentTime = 3.25;
  a.stageMusic(musicFor(stage), stage);
  assert.equal(a.curMusic.id, 'bgm_z6-combat');
  assert.equal(a.curMusic.deck.el.currentTime, 21.5);
});

test('快速略過作戰前夜只交叉淡化簡報與迷宮曲，回收尚在淡出的選單曲', () => {
  const {a,tick} = mk(catalog);
  a.unlock();
  const busy = () => a.decks.filter(d=>d.busy).map(d=>d.id).sort();
  for (const id of ['bgm_title','bgm_map','bgm_briefing']) {
    a.music(id); tick(.12); a.tick();
  }
  assert.deepEqual(busy(),['bgm_briefing','bgm_map']);
  a.stageMusic('bgm_z2-explore',{});
  assert.deepEqual(busy(),['bgm_briefing','bgm_z2-explore']);
  tick(1.2); a.tick();
  assert.deepEqual(busy(),['bgm_z2-explore']);
});

test('作戰區域依選關預聽各關原曲，世界地圖及實際迷宮各自選曲', () => {
  const expected = {
    '1-1': 'bgm_title',      '1-2': 'bgm_b1-zhuyan',
    '2-1': 'bgm_z2-explore', '2-2': 'bgm_b2-xiangliu',
    '3-1': 'bgm_z3-explore', '3-2': 'bgm_b3-kui',
    '4-1': 'bgm_z4-explore', '4-2': 'bgm_b4-paoxiao',
    '5-1': 'bgm_z5-explore', '5-2': 'bgm_b5-zhulong',
    '6-1': 'bgm_z6-explore',
  };
  for (const [stageId, track] of Object.entries(expected)) {
    assert.equal(stageSelectMusic(stageId), track, stageId);
    assert.ok(catalog.music.some(e => e.id === track && e.runtime), track);
  }
  assert.equal(musicFor({ menuTrack:'bgm_map' }), 'bgm_map');
  assert.equal(musicFor({ phase:'combat', stageId:'1-2' }), 'bgm_z1-explore');
  assert.equal(musicFor({ phase:'combat', stageId:'6-1' }), 'bgm_z6-combat');
});

test('巨靈戰暫停保留播放秒數，過期的 play Promise 不會在暫停時偷播', async () => {
  const { a } = mk(catalog);
  a.unlock(); a.music('bgm_b1-zhuyan');
  await settle();
  const d = a.curMusic.deck;
  d.el.currentTime = 16.25;
  let complete;
  d.el.play = () => new Promise(resolve=>{complete=resolve;});
  const oldPauseCalls = d.el.pauses;
  a.playDeck(d); a.setScenePaused(true);
  assert.equal(d.el.pauses,oldPauseCalls+1);
  complete(); await Promise.resolve();
  assert.equal(d.el.pauses,oldPauseCalls+2);
  assert.equal(d.el.currentTime,16.25);
  assert.equal(a.curMusic.deck,d);
  a.setScenePaused(false);
  assert.equal(a.curMusic.deck,d);
  assert.equal(d.el.currentTime,16.25);
  assert.equal(a.musicEnabled,true);
});

test('preview routes every sealed region room, elite metadata, and preserves special cues', () => {
  for (let z = 1; z <= 5; z++) {
    const state = {phase:'combat',stageId:z+'-1',roomType:'combat',fighting:true};
    assert.equal(musicFor(state), 'bgm_z'+z+'-explore');
    for (const roomType of ['combat','hub','objective','gauntlet'])
      assert.equal(musicFor({...state,preview:true,roomType}), 'bgm_z'+z+'-combat');
    assert.equal(musicFor({...state,preview:true,roomType:'rest'}),'bgm_rest');
    assert.equal(musicFor({...state,preview:true,awakening:true}),'bgm_s-humanity');
    assert.equal(musicFor({...state,preview:true,result:'lose'}),'bgm_lose');
  }
  assert.equal(musicFor({phase:'combat',stageId:'6-1',preview:true,roomType:'combat',fighting:true}),'bgm_z6-combat');
  const {a,tick} = mk(catalog,{preview:true}); a.unlock();
  const stage={id:'2-2',activeRoom:{type:'combat',elite:{id:'elite05'}}};
  a.stageMusic('bgm_z2-explore',stage);
  a.stageMusic('bgm_z2-combat',stage); tick(1.1);
  a.stageMusic('bgm_z2-combat',stage);
  assert.equal(a.curMusic.id,'bgm_elite');
});

test('preview delays combat and clear, enforces 8 seconds, restores exact cursor, and cancels short encounters', () => {
  const {a,tick}=mk(catalog,{preview:true}); a.unlock();
  const stage={id:'1-1'}, walk='bgm_z1-explore', battle='bgm_z1-combat';
  a.stageMusic(walk,stage); a.curMusic.deck.el.currentTime=23.75;
  a.stageMusic(battle,stage); tick(.9); a.stageMusic(battle,stage); assert.equal(a.curMusic.id,walk);
  a.stageMusic(walk,stage); tick(1.1); a.stageMusic(walk,stage); assert.equal(a.curMusic.id,walk);
  a.stageMusic(battle,stage); tick(1.1); a.stageMusic(battle,stage); assert.equal(a.curMusic.id,battle);
  assert.equal(a.decks.filter(d=>d.busy).length,2); tick(1.1); a.tick();
  a.stageMusic(walk,stage); tick(4.1); a.stageMusic(walk,stage); assert.equal(a.curMusic.id,battle);
  a.stageMusic(battle,stage); tick(3); a.stageMusic(battle,stage);
  a.stageMusic(walk,stage); tick(4.1); a.stageMusic(walk,stage);
  assert.equal(a.curMusic.id,walk); assert.equal(a.curMusic.deck.el.currentTime,23.75);
  assert.ok(a.decks.filter(d=>d.busy).length<=2);
  a.stageMusic(battle,stage); tick(1); a.stageMusic(battle,stage); assert.equal(a.curMusic.id,walk);
  a.stageMusic('bgm_rest',stage); assert.equal(a.curMusic.id,'bgm_rest');
  a.stageMusic('bgm_lose',null); assert.equal(a.curMusic.id,'bgm_lose');
  a.stageMusic(walk,{id:'1-1'}); assert.equal(a.curMusic.deck.el.currentTime,0);
});

test('preview pending transitions cancel through hidden, pause, mute and zero music volume', () => {
  const {a,tick}=mk(catalog,{preview:true}); a.unlock();
  const stage={id:'5-2'}, walk='bgm_z5-explore', battle='bgm_z5-combat';
  a.stageMusic(walk,stage);
  for(const [off,on] of [[()=>a.setHidden(true),()=>a.setHidden(false)], [()=>a.setMuted(true),()=>a.setMuted(false)], [()=>a.setScenePaused(true),()=>a.setScenePaused(false)], [()=>a.setMusicVolume(0),()=>a.setMusicVolume(.8)]]) {
    a.stageMusic(battle,stage); tick(.7); off(); tick(20); on();
    a.stageMusic(battle,stage); assert.equal(a.wantMusic,walk);
    a.stageMusic(walk,stage);
  }
  a.stageMusic(battle,stage); tick(1.1); a.stageMusic(battle,stage); assert.equal(a.curMusic.id,battle);
});

test('approved production default uses new music and explicit old mode remains available', () => {
  assert.equal(previewMusicEnabled(''),true);
  assert.equal(previewMusicEnabled('?lang=zh-Hant'),true);
  assert.equal(previewMusicEnabled('?music=new'),true);
  assert.equal(previewMusicEnabled('?music=old'),false);
  const state={phase:'combat',stageId:'2-2',roomType:'combat',fighting:true};
  assert.equal(runtimeMusicFor(state),'bgm_z2-combat');
  assert.equal(runtimeMusicFor({...state,preview:previewMusicEnabled('?music=old')}),'bgm_z2-explore');
  assert.equal(new GameAudio({catalog}).previewMusic,true);
});
