// 少年漫畫演出上限與預警幾何，上限數值取自 data/combat/presentation.json。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';

const { FlashLimiter, OnoQueue, CutInQueue } = await import('../../js/ui/limiter.js');
const { hitShape } = await import('../../js/combat/shapes.js');
const G = readJson('data/combat/presentation.json').global;

test('黑白反轉每秒 ≤ 3 次，超過直接略過不補閃', () => {
  const f = new FlashLimiter(G.flash); let ok = 0;
  for (let t = 0; t < 3; t += 0.05) if (f.tryFlash(t)) ok++;
  assert.ok(ok <= 3 * 3 && ok > 0);
  const f2 = new FlashLimiter(G.flash); const stamps = [];
  for (let t = 0; t < 2; t += 0.01) if (f2.tryFlash(t)) stamps.push(t);
  for (let i = 0; i < stamps.length; i++) assert.ok(stamps.filter((s) => s >= stamps[i] && s < stamps[i] + 1).length <= G.flash.maxPerSecond);
  assert.ok(stamps.every((s, i) => i === 0 || s - stamps[i - 1] >= G.flash.minIntervalSec - 1e-9));
});
test('擬聲字同屏 ≤ 2，高優先度才能取代最舊的', () => {
  const q = new OnoQueue(G.onomatopoeia);
  assert.ok(q.push(0, { id: 'a', priority: 'heavy' }).accepted); assert.ok(q.push(0.1, { id: 'b', priority: 'heavy' }).accepted);
  assert.equal(q.push(0.2, { id: 'c', priority: 'normal' }).accepted, false);
  const r = q.push(0.3, { id: 'd', priority: 'bossUlt' }); assert.ok(r.accepted && r.replaced.id === 'a');
  assert.ok(q.items.length <= 2);
  q.prune(1.5); assert.equal(q.items.length, 0, '0.6 秒後消失');
});
test('喊招字卡長度夾在 0.6～1.6 秒，同時只有一張', () => {
  const c = new CutInQueue(G.cutIn); c.push({ sec: 5 }); c.push({ sec: 0.1 });
  assert.equal(c.queue[0].sec, 1.6); assert.equal(c.queue[1].sec, 0.6);
  assert.ok(c.tick(0)); const first = c.current; c.tick(0.5); assert.equal(c.current, first);
});
test('預警形狀：圓、扇形、長條、環', () => {
  const o = { x: 0, z: 0 }, d = { x: 0, z: 1 };
  assert.ok(hitShape({ shape: 'circle', r: 2 }, o, d, { x: 1, z: 1 }, 0.3));
  assert.ok(!hitShape({ shape: 'circle', r: 2 }, o, d, { x: 3, z: 0 }, 0.3));
  assert.ok(hitShape({ shape: 'cone', r: 3, arc: 90 }, o, d, { x: 0, z: 2 }, 0.3));
  assert.ok(!hitShape({ shape: 'cone', r: 3, arc: 90 }, o, d, { x: 0, z: -2 }, 0.3));
  assert.ok(hitShape({ shape: 'rect', len: 6, w: 1 }, o, d, { x: 0.2, z: 5 }, 0.3));
  assert.ok(!hitShape({ shape: 'rect', len: 6, w: 1 }, o, d, { x: 2, z: 3 }, 0.3));
  assert.ok(!hitShape({ shape: 'ring', rIn: 2.5, rOut: 7 }, o, d, { x: 1, z: 0 }, 0.3), '環內側安全');
  assert.ok(hitShape({ shape: 'ring', rIn: 2.5, rOut: 7 }, o, d, { x: 5, z: 0 }, 0.3));
});
