import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../vendor/three/three.module.min.js';
import { BeastForm } from '../../js/combat/beast-form.js';

const data = { resonance: JSON.parse(readFileSync(new URL('../../data/combat/resonance.json', import.meta.url))) };
function world(id = 'weiyan') {
  const hero = { id, x: 0, z: 0, face: { x: 0, z: 1 }, alive: true, cds: {}, color: 0xff0000, mesh: { visible: true }, def: { skills: [{ slot: 'tap', id: 'tap' }] } };
  const hits = [], foe = (x, z) => ({ x, z, radius: .4, dead: false });
  const g = { data, meter: 0, time: 0, reduceMotion: true, foes: [foe(0, 9), foe(6, 0), foe(0, -12), foe(0, 40)], scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), shake() {}, hud: { toast() {} }, fx: { disc() {}, ring() {} } };
  g.party = { active: hero, pool: new Map([[id, hero]]), atkLock: 0, iframe: 0, nearest: () => g.foes[0], dealDamage(f, dmg) { hits.push([f, dmg]); return dmg; } };
  return { g, hero, hits, form: new BeastForm(g) };
}
const run = (form, sec) => { for (let t = 0; t < sec; t += .02) form.update(.02); };

test('光波貫穿同一線上的敵人，第三下加粗加重', () => {
  const { g, form, hero, hits } = world(), w = data.resonance.beastForm.wave;
  form.start(hero); g.foes.push({ x: .2, z: 4, radius: .4, dead: false });
  form.attack(); assert.deepEqual(hits.map((h) => h[1]), [w.dmg, w.dmg]);
  form.attack(); hits.length = 0; form.attack(); assert.equal(hits[0][1], w.heavyDmg);
});
test('掃射一圈：範圍內每個敵人剛好中一次，範圍外不中，冷卻中不能再放', () => {
  const { g, form, hero, hits } = world(), s = data.resonance.beastForm.sweep;
  form.start(hero); assert.equal(form.sweep(), true); assert.equal(form.sweep(), false);
  run(form, s.sec + .1);
  assert.deepEqual(new Set(hits.map((h) => h[0])), new Set(g.foes.slice(0, 3))); assert.equal(hits.length, 3);
});
test('時間到會變回原樣，並補回變身期間存下的共鳴值', () => {
  const { g, form, hero } = world(); form.start(hero); form.bank += 15;
  run(form, 4); assert.ok(g.meter > 45 && g.meter < 55);
  run(form, 4.2); assert.equal(form.on, false); assert.equal(g.meter, 15); assert.equal(hero.mesh.visible, true);
});
test('倒下或換人會立刻解除', () => {
  const { g, form, hero } = world(); form.start(hero); hero.alive = false; form.update(.02); assert.equal(form.on, false);
  hero.alive = true; form.start(hero); g.party.active = { mesh: {} }; form.update(.02); assert.equal(form.on, false);
});
