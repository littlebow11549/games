import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../vendor/three/three.module.min.js';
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
test('各角色普攻與命中都有對應色盤；正式版預設不啟用', () => {
  const fx = new InkFx(new THREE.Scene());
  for (const id of Object.keys(heroInk)) for (const shape of ['cone', 'rect']) {
    fx.sweep({ id, x: 0, z: 0, face: { x: 0, z: 1 }, combo: 1 }, { heavy: true, hitbox: { shape, r: 2, len: 3, arc: 120, w: 1 } });
    fx.hit(id, foes[0], { x: 0, z: 1 }, true); assert.ok(run(fx, 2) > 0); assert.equal(fx.items.length, 0);
  }
  assert.equal(inkOn(), false); assert.equal(inkOfColor(0xffe6a0), 'light'); assert.equal(INK.CREST, 13);
});
