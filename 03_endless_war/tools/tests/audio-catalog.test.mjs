// 音訊對應表結構測試：ID 唯一、欄位齊全、響度分層、與 AR-048 需求單一致、引用的資料 ID 存在。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson } from './helpers.mjs';

const cat = readJson('data/audio-catalog.json');
const arPath = path.resolve(ROOT, '..', 'docs/art-requests/2026-12-11_endless-war_sfx-slice.md');
const ar = fs.readFileSync(arPath, 'utf8');
const dataText = fs.readdirSync(path.join(ROOT, 'data/combat')).filter((f) => f.endsWith('.json'))
  .map((f) => fs.readFileSync(path.join(ROOT, 'data/combat', f), 'utf8')).join('\n')
  + fs.readFileSync(path.join(ROOT, 'levels/1-1.dungeon.json'), 'utf8');
const SFX_FIELDS = ['id', 'ar', 'category', 'event', 'hook', 'refs', 'priority', 'maxVoices', 'tier', 'lufs', 'truePeakMaxDb', 'durSec', 'loop', 'variants', 'batch', 'prompt', 'negativeExtra', 'source', 'runtime', 'status'];

test('音效與音樂 ID 全部唯一', () => {
  const ids = [...cat.sfx.map((s) => s.id), ...cat.music.map((m) => m.id)];
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(cat.sfx.length >= 30 && cat.sfx.length <= 60);
});

test('音效欄位齊全且數值合理', () => {
  for (const s of cat.sfx) {
    for (const f of SFX_FIELDS) assert.ok(f in s, `${s.id} 缺 ${f}`);
    assert.match(s.id, /^sfx_[a-z0-9_]+$/);
    assert.ok(s.priority >= 1 && s.priority <= 4, s.id);
    assert.ok(Number.isInteger(s.maxVoices) && s.maxVoices >= 1, s.id);
    assert.ok(s.durSec > 0 && s.durSec <= 47, s.id);
    assert.ok(s.variants >= 1 && ['A', 'B'].includes(s.batch), s.id);
    assert.ok(s.truePeakMaxDb <= -1, s.id);
    assert.ok(s.prompt.length > 20 && s.event && s.hook, s.id);
    assert.equal(s.lufs, cat.tiers[s.tier].lufs, `${s.id} 響度與分層不符`);
    assert.equal(s.loop, s.id.startsWith('sfx_amb_'), `${s.id} 只有環境音循環`);
    assert.ok(s.source.startsWith('assets/source/sfx/') && s.runtime.startsWith('assets/runtime/audio/sfx/'), s.id);
  }
});

test('響度分層由大到小：關鍵 > 獎勵 > 技能 > 一般 > 介面 > 環境', () => {
  const t = cat.tiers; const order = ['critical', 'reward', 'skill', 'normal', 'ui', 'ambient'];
  for (let i = 1; i < order.length; i++) assert.ok(t[order[i - 1]].lufs > t[order[i]].lufs, order[i]);
  assert.ok(t.ambient.lufs <= t.ui.lufs - 8, '環境音要明顯低於事件音');
  const hurt = cat.sfx.find((s) => s.id === 'sfx_hero_hurt'); const atk = cat.sfx.find((s) => s.id === 'sfx_wy_atk');
  assert.ok(hurt.lufs > atk.lufs, '受傷音要比一般攻擊大聲');
});

test('音樂：37 首已交付，loop 資訊完整，檔案存在且為 mp3', () => {
  assert.equal(cat.music.length, 37);
  const ONCE = new Set(['bgm_op', 'bgm_ed', 'bgm_boss-intro', 'bgm_win', 'bgm_lose']);
  for (const m of cat.music) {
    assert.equal(m.ar, 'AR-045'); assert.match(m.id, /^bgm_/);
    assert.equal(m.status, '已交付', m.id);
    assert.match(m.runtime, /^assets\/runtime\/audio\/music\/bgm_.+\.mp3$/);
    assert.ok(fs.existsSync(path.join(ROOT, m.runtime)) && fs.existsSync(path.join(ROOT, m.source)), m.id);
    assert.ok(Math.abs(m.lufs - -16) <= 0.6 && m.truePeakDb <= -1, `${m.id} 響度/峰值`);
    assert.equal(m.loop.mode, ONCE.has(m.id) ? 'none' : 'xfade', m.id);
    if (m.loop.mode === 'xfade') { assert.ok(m.loop.xfadeSec >= 1 && m.loop.xfadeSec * 4 < m.durSec, m.id); assert.equal(m.loop.startSec, 0); }
    if (m.intro) assert.ok(cat.music.some((x) => x.id === m.intro), m.id);
    if (m.next) assert.ok(cat.music.some((x) => x.id === m.next), m.id);
  }
  for (const id of ['bgm_z1-explore', 'bgm_z1-combat', 'bgm_b0-miniboss', 'bgm_b1-zhuyan']) assert.ok(cat.music.some((m) => m.id === id), id);
});

test('音效：已交付者檔案存在、變體齊全、量測合格；其餘維持等待外部交付', () => {
  let n = 0;
  for (const s of cat.sfx) {
    if (s.status === '已交付') {
      n++; assert.ok(s.runtimeVariants.length >= 1 && s.runtimeVariants[0] === s.runtime, s.id);
      for (const v of s.runtimeVariants) assert.ok(fs.existsSync(path.join(ROOT, v)), v);
      assert.ok(s.measured.truePeakDb <= -1, `${s.id} 峰值`); assert.ok(Math.abs(s.measured.lufs - s.lufs) <= 1.5, `${s.id} 響度`);
      assert.ok(s.measured.onsetMs <= 30, `${s.id} 起音`);
    } else { assert.equal(s.status, '等待外部交付', s.id); assert.ok(!fs.existsSync(path.join(ROOT, s.runtime)), s.id); }
  }
  assert.equal(n, 38);
});

test('與 AR-048 需求單一致：每個 ID、LUFS、變體數都對得上', () => {
  assert.match(ar, /AR-048/); assert.match(ar, /需求對象：\*\*GPT\*\*/);
  const rows = new Map();
  for (const ln of ar.split('\n')) { const m = ln.match(/^\| `(sfx_[a-z0-9_]+)` \|(.*)\|$/); if (m) rows.set(m[1], m[2].split('|').map((x) => x.trim())); }
  assert.equal(rows.size, cat.sfx.length, '需求單列數與對應表不同');
  for (const s of cat.sfx) {
    const c = rows.get(s.id); assert.ok(c, `需求單缺 ${s.id}`);
    // 欄位：事件、優先級、同播、LUFS、長度、循環、變體、批次、prompt、負向
    assert.equal(Number(c[1]), s.priority, s.id); assert.equal(Number(c[2]), s.maxVoices, s.id);
    assert.equal(Number(c[3]), s.lufs, s.id); assert.equal(Number(c[4]), s.durSec, s.id);
    assert.equal(c[5] === '是', s.loop, s.id); assert.equal(Number(c[6]), s.variants, s.id);
    assert.equal(c[7], s.batch, s.id); assert.equal(c[8], s.prompt, s.id);
  }
});

test('擬聲字強調音：每個 ID 都有音高偏移，且擬聲字存在於演出資料', () => {
  const pres = readJson('data/combat/presentation.json');
  const set = pres.onomatopoeiaSet.map((o) => o.id);
  assert.deepEqual(Object.keys(cat.onomatopoeiaAccent.pitchSemitones).sort(), [...set].sort());
  assert.ok(cat.sfx.some((s) => s.id === cat.onomatopoeiaAccent.sfx));
  assert.equal(cat.onomatopoeiaAccent.voice, false);
});

test('refs 引用的資料 ID 在戰鬥資料或關卡檔裡存在', () => {
  const generic = new Set(['cutIn', 'impactFrame', 'telegraph', 'crit', 'guardBreak', 'bossPhase', 'onomatopoeiaSet', 'blessings', 'shard', 'key_item', '1-2', 'weiyan', 'shenting', 'baizhi']);
  for (const s of cat.sfx) for (const r of s.refs) {
    if (generic.has(r)) continue;
    assert.ok(dataText.includes(`"${r}"`), `${s.id} 引用不存在的 ${r}`);
  }
});

test('缺檔策略：靜音不報錯', () => assert.equal(cat.missingFilePolicy, 'silent-no-error'));

test('迷宮受擊只載入六段無台詞呼吸，不依語系載入人聲', () => {
  const hurt = cat.sfx.find(s=>s.id==='sfx_hero_hurt');
  assert.equal(hurt.runtime, hurt.runtimeVariants[0]);
  assert.equal(new Set(hurt.runtimeVariants).size, 6);
  for (const file of hurt.runtimeVariants) assert.match(file,/\/hero_breath_v0[1-6]\.mp3$/);
  assert.deepEqual(Object.values(hurt.voiceSets).flat().sort(),[0,1,2,3,4,5]);
});
