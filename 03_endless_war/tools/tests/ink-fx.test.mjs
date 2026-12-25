import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../vendor/three/three.module.min.js';
import { InkArts } from '../../js/combat/ink-arts.js';
import { InkFx, ADD, INK, inkOn, inkOfColor, heroInk } from '../../js/combat/ink-fx.js';

const run = (fx, sec) => { let peak = 0; for (let t = 0; t < sec; t += 1 / 60) { fx.update(1 / 60); peak = Math.max(peak, fx.mesh.geometry.instanceCount); } return peak; };
const foes = [[0, -3], [2, -4], [-2, -4]].map(([x, z]) => ({ x, z, dead: false, def: { height: 1.6 } }));
const burst = (id, params) => ({ ids: [id], x: 0, z: 0, fx: 0, fz: -1, params });

test('發光特效一律加色混合', () => {
  const m = new InkFx(new THREE.Scene()).mesh.material;
  assert.equal(m.blending, THREE.CustomBlending);
  assert.equal(m.blendSrc, THREE.OneFactor); assert.equal(m.blendDst, THREE.OneFactor);
  assert.equal(ADD.blendDst, THREE.OneFactor);
});
test('大招結束後元件與壓暗都歸零，且不超過容量', () => {
  const fx = new InkFx(new THREE.Scene());
  for (const b of [burst('weiyan', { r: 5 }), burst('shenting', { range: 9, bolts: 8 }), burst('hailan', { len: 9, w: 6 })]) {
    assert.equal(fx.ultimate(b, foes), true);
    const peak = run(fx, 3);
    assert.ok(peak > 10 && peak < 220, String(peak));
    assert.equal(fx.items.length, 0); assert.equal(fx.shade.visible, false); assert.equal(fx.mesh.visible, false);
  }
});
test('減少動態時不產生特效', () => {
  const fx = new InkFx(new THREE.Scene(), () => true);
  assert.equal(fx.ultimate(burst('weiyan', { r: 5 }), foes), false);
  fx.hit('weiyan', foes[0], { x: 0, z: 1 }, true); fx.dim(.6);
  assert.equal(fx.items.length, 0); assert.equal(fx.dims.length, 0);
});
test('各角色普攻與命中都有對應色盤；正式版預設啟用', () => {
  const fx = new InkFx(new THREE.Scene());
  for (const id of Object.keys(heroInk)) for (const shape of ['cone', 'rect']) {
    fx.sweep({ id, x: 0, z: 0, face: { x: 0, z: 1 }, combo: 1 }, { heavy: true, hitbox: { shape, r: 2, len: 3, arc: 120, w: 1 } });
    fx.hit(id, foes[0], { x: 0, z: 1 }, true); assert.ok(run(fx, 2) > 0); assert.equal(fx.items.length, 0);
  }
  assert.equal(inkOn(), true); assert.equal(inkOfColor(0xffe6a0), 'light'); assert.equal(INK.CREST, 13);
});
test('招式、合力技、投射物與敵人特效都會結束且不超量', () => {
  const fx = new InkArts(new THREE.Scene()), hero = (id) => ({ id, x: 0, z: 0, face: { x: 0, z: 1 } });
  const pairs = [['weiyan', 'shenting', { r: 8 }], ['shenting', 'baizhi', { r: 9 }], ['weiyan', 'baizhi', { len: 14, w: 5 }], ['yueli', 'weiyan', { r: 7 }], ['hailan', 'shipo', { len: 16, w: 7 }]];
  const cases = [
    ...pairs.map(([a, b, params]) => () => fx.ultimate({ ids: [a, b], x: 0, z: 0, fx: 0, fz: 1, params }, foes)),
    ...['baizhi', 'yueli'].map((id) => () => fx.ultimate({ ids: [id], x: 0, z: 0, fx: 0, fz: 1, params: {} }, foes)),
    () => { fx.prayer(0, 0, 1.2); return true; }, () => fx.daylight(hero('yueli'), { heavy: true }, 5),
    () => !!fx.heal({ x: 0, z: 0 }, 3.4, 5, 'zone'), () => fx.perish('weiyan', 0, 0, .5),
    ...[{ shape: 'rect', len: 4, w: 1 }, { shape: 'cone', r: 3, arc: 90 }, { shape: 'ring', rIn: 2, rOut: 4 }, { shape: 'circle', r: 3 }].map((q) => () => fx.strike({ x: 0, z: 0 }, { x: 0, z: 1 }, q, true)),
  ];
  for (const play of cases) { assert.equal(play(), true); assert.ok(run(fx, 7) > 0); assert.equal(fx.items.length + fx.fields.length, 0); }
});
test('跟隨型特效在本體消失後立即移除', () => {
  const fx = new InkArts(new THREE.Scene());
  for (const start of [(p) => fx.shot(p), (p) => fx.shield(p), (p) => fx.veil(p, 4)]) {
    const p = { team: 'foe', x: 0, z: 0, vx: 0, vz: 5, r: .3, gone: false };
    start(p); run(fx, 1.5); assert.ok(fx.items.length > 0 && fx.fields.length === 1);
    p.gone = true; run(fx, 1.5); assert.equal(fx.items.length + fx.fields.length, 0);
  }
});
test('巨獸戰每一招都有疊加編排，會結束且不超量', async () => {
  const { KaijuInk, MOVES } = await import('../../js/kaiju/ink-stage.js'), { ATTACK_LAYOUT } = await import('../../js/kaiju/attack-fx.js');
  for (const key of Object.keys(ATTACK_LAYOUT)) assert.ok(MOVES[key], key);
  for (const key of Object.keys(MOVES)) for (const side of [1, -1]) {
    const fx = new KaijuInk(new THREE.Scene());
    assert.equal(fx.strikeMove(key, { x: -4 * side, y: 3 }, { x: 4 * side, y: 2.6 }, side), true);
    const peak = run(fx, 4); assert.ok(peak > 5 && peak <= 360, key + peak); assert.equal(fx.items.length + fx.fields.length, 0, key);
  }
});

test('毒池、自爆蓄力與祝福特效：會自行結束，減少動態時不產生', async () => {
  const THREE = await import('three'), { InkArts } = await import('../../js/combat/ink-arts.js');
  const h = { x: 0, z: 0, vx: 0, vz: 0, radius: .5 }, a = { x: -3, z: 0 }, b = { x: 3, z: 0 };
  const cases = { pool: (I) => I.pool(0, 0, 1, 1), fuse: (I) => I.fuse(h, 1), hoof: (I) => I.hoof('weiyan', 0, 0, 2), meteor: (I) => I.meteor(0, 0, 1.5, .6), stones: (I) => I.stones(a, b), ridge: (I) => I.ridge(a, b, 4), plumes: (I) => I.plumes(h), rebirth: (I) => I.rebirth('jade', h), aim: (I) => I.aim(h) };
  for (const [name, run] of Object.entries(cases)) {
    const I = new InkArts(new THREE.Scene()); run(I);
    for (let i = 0; i < 6; i++) I.update(1 / 30);
    assert.ok(I.items.length || I.fields.length, name + ' 有畫面');
    for (let i = 0; i < 180; i++) I.update(1 / 30);
    assert.equal(I.items.length + I.fields.length, 0, name + ' 結束後清空');
    const still = new InkArts(new THREE.Scene(), () => true); run(still);
    assert.equal(still.items.length + still.fields.length, 0, name + ' 減少動態');
  }
  const I = new InkArts(new THREE.Scene()), handle = I.ridge(a, b, 4); I.update(.1); handle.remove(); I.update(.7); I.update(.1);
  assert.equal(I.items.length + I.fields.length, 0, '水脊可提前收掉');
});
