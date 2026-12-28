import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../vendor/three/three.module.min.js';
import { BeastForm, MODELS, PREVIEW, guardianModel } from '../../js/combat/beast-form.js';

const data = { resonance: JSON.parse(readFileSync(new URL('../../data/combat/resonance.json', import.meta.url))) };
function world(id = 'weiyan') {
  const hero = { id, x: 0, z: 0, face: { x: 0, z: 1 }, alive: true, hp: 10, maxHp: 100, dot: { t: 1 }, cds: {}, color: 0xff0000, mesh: { visible: true }, def: { skills: [{ slot: 'tap', id: 'tap' }] } };
  const hits = [], foe = (x, z) => ({ x, z, radius: .4, dead: false });
  const g = { data, meter: 0, time: 0, reduceMotion: true, foes: [foe(0, 9), foe(6, 0), foe(0, -12), foe(0, 40)], scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), shake() {}, hud: { toast() {} }, fx: { disc() {}, ring() {} } };
  g.overdrive = { purify(n) { g.purified = n; } };
  g.party = { active: hero, heroes: [hero], heal(o, n) { o.hp += n; }, pool: new Map([[id, hero]]), atkLock: 0, iframe: 0, nearest: () => g.foes[0], dealDamage(f, dmg, o) { hits.push([f, dmg, o]); return dmg; } };
  return { g, hero, hits, form: new BeastForm(g) };
}
const run = (form, sec) => { for (let t = 0; t < sec; t += .02) form.update(.02); };

test('光波貫穿同一線上的敵人，第三下加粗加重', () => {
  const { g, form, hero, hits } = world(), w = data.resonance.beastForm.kits.weiyan.attack;
  form.start(hero); g.foes.push({ x: .2, z: 4, radius: .4, dead: false });
  form.attack(); assert.deepEqual(hits.map((h) => h[1]), [w.dmg, w.dmg]);
  form.attack(); hits.length = 0; form.attack(); assert.equal(hits[0][1], w.heavyDmg);
});
test('掃射一圈：範圍內每個敵人剛好中一次，範圍外不中，冷卻中不能再放', () => {
  const { g, form, hero, hits } = world(), s = data.resonance.beastForm.kits.weiyan.skill;
  form.start(hero); assert.equal(form.skill(), true); assert.equal(form.skill(), false);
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

test('六位角色都有自己的打法，技能沒有兩個相同', () => {
  const kits = data.resonance.beastForm.kits, form = world().form;
  assert.deepEqual(Object.keys(kits), ['weiyan', 'shenting', 'baizhi', 'yueli', 'hailan', 'shipo']);
  for (const k of Object.values(kits)) { assert.equal(typeof form[k.attack.kind], 'function'); assert.equal(typeof form[k.skill.kind], 'function'); }
  assert.equal(new Set(Object.values(kits).map((k) => k.skill.kind)).size, 6);
});
const cast = (id) => { const w = world(id); w.form.start(w.hero); w.hero.hp = 10; assert.equal(w.form.skill(), true); run(w.form, 1); return w; };
test('控場：夔的落雷打遍範圍並暈眩', () => { const { g, hits } = cast('shenting'), s = data.resonance.beastForm.kits.shenting.skill; assert.equal(hits.length, 3 * s.rounds); assert.ok(hits.every((h) => h[2].stun === s.stun && h[0] !== g.foes[3])); });
test('治療：九尾補血並解除負面狀態', () => { const { g, hero } = cast('baizhi'); assert.equal(hero.hp, 10 + 100 * data.resonance.beastForm.kits.baizhi.skill.healPct); assert.equal(hero.dot, null); assert.equal(g.purified, 20); });
test('支援：燭龍讓敵人變慢並張開護盾', () => { const { g } = cast('yueli'); assert.ok(g.foes[0].wet > 0 && g.party.barrier.hp === 30); assert.equal(g.foes[3].wet, undefined); });
test('遠攻：文鰩只推開前方；坦克：旋龜張盾', () => { const w = cast('hailan'); assert.deepEqual(w.hits.map((h) => h[0]), [w.g.foes[0]]); assert.equal(w.hits[0][2].knock, 14); assert.equal(cast('shipo').g.party.barrier.hp, 50); });
test('普攻：連鎖雷依序跳躍、狐火命中補血', () => {
  let w = world('shenting'); w.g.foes = [0, 4, 8].map((x) => ({ x, z: 5, radius: .4, dead: false })); w.form.start(w.hero); w.form.attack(); assert.equal(w.hits.length, 3); assert.ok(w.hits[2][1] < w.hits[0][1]);
  w = world('baizhi'); w.form.start(w.hero); w.form.attack(); run(w.form, .5); assert.equal(w.hits.length, 3); assert.ok(w.hero.hp > 10);
});

test('強度依定位：爆發傷害最高、坦克不超過爆發、只有治療會補血', async () => {
  const { simulate } = await import('../balance/beast-form-sim.mjs');
  const ids = Object.keys(data.resonance.beastForm.kits), one = [[0, 3]], ring = Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4) * 4, Math.cos(i * Math.PI / 4) * 4]);
  const solo = Object.fromEntries(ids.map((id) => [id, simulate(id, one)])), crowd = Object.fromEntries(ids.map((id) => [id, simulate(id, ring)]));
  for (const id of ids.filter((x) => x !== 'weiyan')) { assert.ok(solo[id].dmg < solo.weiyan.dmg, id + ' 單體'); assert.ok(solo[id].dmg > solo.weiyan.dmg * .4, id + ' 不能太弱'); }
  assert.ok(crowd.shipo.dmg < crowd.weiyan.dmg); assert.ok(crowd.shenting.control > crowd.shipo.control);
  for (const id of ids) assert.equal(crowd[id].heal > 0, id === 'baizhi', id);
  assert.ok(crowd.baizhi.heal < .85);
});

test('夔與燭龍預設用模型換身，動作片段都存在，guardian=old 退回原畫', () => {
  for (const id of ['shenting', 'yueli']) {
    const m = guardianModel(id); assert.equal(m, MODELS[id]);
    const b = readFileSync(new URL('../../assets/runtime/models/' + m.file, import.meta.url)), doc = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
    for (const clip of Object.values(m.clips)) assert.ok(doc.animations.some(a => a.name === clip), id + clip);
    assert.ok(b.length < 2.2e6);
  }
  assert.equal(guardianModel('baizhi'), undefined);
  globalThis.location = { search: '?guardian=old' };
  assert.equal(guardianModel('shenting'), undefined); assert.equal(guardianModel('yueli'), undefined); assert.equal(guardianModel('weiyan'), MODELS.weiyan);
  delete globalThis.location;
});

test('AR-114 三隻只在 guardian=ar114 換身，尺寸原點照模型、五段動作齊全', () => {
  for (const id of ['baizhi', 'hailan', 'shipo']) {
    assert.equal(guardianModel(id), undefined);
    globalThis.location = { search: '?guardian=ar114' }; const m = guardianModel(id); assert.equal(m, PREVIEW[id]); assert.equal(guardianModel('shenting'), MODELS.shenting); delete globalThis.location;
    const b = readFileSync(new URL('../../assets/runtime/models/' + m.file, import.meta.url)), doc = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
    assert.deepEqual(doc.animations.map((a) => a.name).sort(), ['heavy', 'idle', 'run', 'sweep', 'wave']);
    const p = doc.accessors[doc.meshes[0].primitives[0].attributes.POSITION];
    assert.ok(m.asIs && Math.abs(p.max[1] - m.height) < .02, id + ' 高度'); assert.ok(p.max[0] - p.min[0] < 6.1 && p.max[2] - p.min[2] < 7.1, id + ' 體型');
    assert.ok(id === 'hailan' ? p.min[1] > .5 : Math.abs(p.min[1]) < .02, id + ' 原點'); assert.ok(b.length < 2e6);
  }
});

test('跑步動作跟著移動速度加快，但不超過上限', () => {
  const act = (name) => ({ name, timeScale: 1, reset() { return this; }, setEffectiveWeight() { return this; }, fadeIn() { return this; }, fadeOut() {}, play() { return this; }, getClip: () => ({ duration: .7 }) });
  const body = { actions: { idle: act('idle'), run: act('run') }, mixer: { update() {} }, pace: { speed: 5, max: 1.6 } }, f = Object.create(BeastForm.prototype);
  for (const [v, want] of [[6, 1.2], [20, 1.6], [1, .8]]) { f.hero = { vx: v, vz: 0 }; f.animate(body, .016); assert.ok(Math.abs(body.actions.run.timeScale - want) < 1e-9); }
});

test('試玩連結可指定角色入隊；沒指定時隊伍不變', async () => {
  const { seatGuest, teamFor, defaultTeam } = await import('../../js/core/team.js');
  const heroes = JSON.parse(readFileSync(new URL('../../data/combat/heroes.json', import.meta.url))).heroes, save = { data: { cleared: [], team: [] }, canEnter: () => true }, usual = [...defaultTeam({}, '1-1')];
  assert.deepEqual(teamFor(save, heroes, {}, '1-1'), usual);
  seatGuest('shipo'); assert.deepEqual(teamFor(save, heroes, {}, '1-1'), [usual[0], usual[1], 'shipo']);
  seatGuest('nobody'); assert.deepEqual(teamFor(save, heroes, {}, '1-1'), usual); seatGuest(null);
});
