// 音訊模組：缺檔靜音不報錯、不請求未交付的檔案、自動播放解鎖、靜音、背景分頁、同播與優先級、BGM 對照。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { readJson, ROOT, jsFiles } from './helpers.mjs';

const { GameAudio, VoiceLimiter, musicFor, PENDING } = await import('../../js/core/audio.js');
const catalog = readJson('data/audio-catalog.json');

const fakeCtx = () => {
  const log = { sources: 0, started: 0, stopped: 0, suspend: 0, resume: 0 };
  const node = () => ({ gain: { value: 1 }, connect() {}, playbackRate: { value: 1 } });
  const ctx = { log, currentTime: 0, destination: {}, createGain: node, resume() { log.resume++; }, suspend() { log.suspend++; },
    createBufferSource() { log.sources++; const n = node(); n.start = () => log.started++; n.stop = () => log.stopped++; return n; },
    decodeAudioData: async () => ({ duration: 1 }) };
  return ctx;
};
const ready = (n = 3) => ({ ...catalog, sfx: catalog.sfx.map((s) => ({ ...s, status: '已交付' })), music: catalog.music.map((m) => ({ ...m, status: '已交付' })) });
const mk = (cat, extra = {}) => {
  const ctx = fakeCtx(); let t = 0; const fetched = [];
  const a = new GameAudio({ catalog: cat, settings: {}, makeCtx: () => ctx, loadBuffer: async (u) => { fetched.push(u); return extra.missing ? null : new ArrayBuffer(8); }, now: () => t });
  return { a, ctx, fetched, tick: (x) => { t += x; } };
};
const settle = () => new Promise((r) => setTimeout(r, 5));

test('目前所有音檔都未交付：播放、音樂、環境循環全部靜音，沒有任何檔案請求', async () => {
  const { a, ctx, fetched } = mk(catalog);
  a.unlock();
  for (const s of catalog.sfx) assert.equal(a.play(s.id), false);
  a.music('bgm_z1-combat'); a.ambient(['sfx_amb_rain']); await settle();
  assert.equal(fetched.length, 0, '不得請求未交付的檔案（否則產生 404）');
  assert.equal(ctx.log.started, 0); assert.equal(a.stats.missingFiles, 0);
  assert.ok(catalog.sfx.every((s) => s.status === PENDING), '若這條失敗代表有檔案交付了，請更新本測試');
});

test('已交付但檔案不存在：不丟錯、記一次缺檔、之後不再重試', async () => {
  const { a, fetched } = mk(ready(), { missing: true });
  a.unlock();
  assert.equal(a.play('sfx_ui_tap'), false); await settle();
  assert.equal(a.stats.missingFiles, 1);
  assert.equal(a.play('sfx_ui_tap'), false); await settle();
  assert.equal(fetched.length, 1);
  a.music('bgm_base'); await settle(); assert.equal(a.curMusic, null);
});

test('已交付且存在：載入後可播放；未知 ID 回傳 false 不丟錯', async () => {
  const { a, ctx } = mk(ready());
  a.unlock(); assert.equal(a.play('sfx_ui_tap'), false); await settle();
  assert.equal(a.play('sfx_ui_tap'), true); assert.equal(ctx.log.started, 1);
  assert.equal(a.play('sfx_nope'), false); assert.equal(a.stats.unknown, 1);
});

test('自動播放解鎖：手勢前不建立 AudioContext，之後才有聲音', async () => {
  let made = 0; const ctx = fakeCtx();
  const a = new GameAudio({ catalog: ready(), settings: {}, makeCtx: () => { made++; return ctx; }, loadBuffer: async () => new ArrayBuffer(1) });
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
  assert.equal(musicFor({ phase: 'menu' }), 'bgm_base');
  assert.equal(musicFor({ phase: 'combat', stageId: '1-2' }), 'bgm_z1-explore');
  assert.equal(musicFor({ phase: 'combat', stageId: '1-2', fighting: true, roomType: 'combat' }), 'bgm_z1-combat');
  assert.equal(musicFor({ phase: 'combat', stageId: '1-1', fighting: true, roomType: 'boss', bossId: 'miniboss01' }), 'bgm_b0-miniboss');
  assert.equal(musicFor({ phase: 'combat', stageId: '1-2', fighting: true, roomType: 'boss', bossId: 'beast01' }), 'bgm_b1-zhuyan');
  assert.equal(musicFor({ phase: 'combat', roomType: 'rest' }), 'bgm_rest');
  assert.equal(musicFor({ phase: 'combat', briefing: true }), 'bgm_briefing');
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
  const ids = new Set(catalog.sfx.map((s) => s.id)); const used = new Set();
  const src = jsFiles().map((f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
  for (const m of src.matchAll(/'(sfx_[a-z0-9_]+)'/g)) { assert.ok(ids.has(m[1]), `${m[1]} 不在 audio-catalog`); used.add(m[1]); }
  const dynamic = ['sfx_wy_', 'sfx_st_', 'sfx_bz_', 'sfx_foe_e', 'sfx_boss_zy', 'sfx_boss_grunt', 'sfx_boss_slam_hit', 'sfx_boss_charge', 'sfx_boss_sweep', 'sfx_boss_brood', 'sfx_hero_atk_heavy', 'sfx_env_vent_burst'];
  const never = catalog.sfx.filter((s) => !used.has(s.id) && !dynamic.some((d) => s.id.startsWith(d)));
  assert.deepEqual(never.map((s) => s.id), [], '這些音效沒有任何呼叫點');
  assert.ok(src.includes('playRef(a.id'), '敵人技用 refs 播放');
  assert.ok(src.includes('playRef(s.id)') && src.includes('playRef(A.id)'), '英雄技能與普攻用 refs 播放');
});
