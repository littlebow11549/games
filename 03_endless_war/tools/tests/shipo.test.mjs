import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
globalThis.location = { search: '' };
const THREE = await import('three');
const { RockGuard } = await import('../../js/combat/rock-guard.js');
const { rockCue, guardRun } = await import('../../js/world/rock-rig.js');
const { seatFor, pickable } = await import('../../js/core/team.js');
const { ASSETS } = await import('../../js/core/assets.js');
const { Save } = await import('../../js/core/save.js');
const heroes = readJson('data/combat/heroes.json').heroes, def = heroes.find(h => h.id === 'shipo');
const skill = kind => def.skills.find(s => s.kind === kind);

function fight(foes = [], bless = {}) {
  const h = { id: 'shipo', def, x: 0, z: 0, face: { x: 0, z: 1 }, alive: true, maxHp: 170, hp: 170, color: 1 }, hits = [];
  const g = { foes: foes.map(([x, z, o]) => ({ x, z, radius: .4, def: {}, ...o })), reduceMotion: true, shake() {}, fx: { ring() {}, disc() {} },
    bless: { has: id => !!bless[id], healMul: () => bless.heal ?? 1 } };
  const p = { g, active: h, heroes: [h], barrier: null, nearest: (_, r) => g.foes.find(f => Math.hypot(f.x, f.z) < r), dealDamage: (f, dmg, o) => hits.push({ f, dmg, o }) };
  return { g, h, p, hits, rock: new RockGuard(p) };
}

test('玄甲盾：正面 120 度擋投射物、近戰減七成，三秒後震擊', () => {
  const { rock, h, hits } = fight([[0, 2], [0, -2], [0, 5]]), P = skill('guard').params;
  assert.equal(rock.takes({ shot: true, dir: { x: 0, z: -1 } }), 1, '沒舉盾不減傷');
  rock.cast(skill('guard'), h);
  assert.ok(rock.holds(h));
  assert.equal(rock.takes({ shot: true, dir: { x: 0, z: -9 } }), 0);
  assert.ok(Math.abs(rock.takes({ from: { x: .5, z: 2 } }) - (1 - P.meleeReduce)) < 1e-9);
  const at = deg => ({ from: { x: Math.sin(deg * Math.PI / 180), z: Math.cos(deg * Math.PI / 180) } });
  assert.ok(rock.takes(at(59)) < 1 && rock.takes(at(-59)) < 1);
  assert.equal(rock.takes(at(61)), 1); assert.equal(rock.takes(at(180)), 1);
  assert.equal(rock.takes({ name: '落石' }), 1, '沒有來向的傷害擋不住');
  rock.update(P.sec - .01); assert.equal(hits.length, 0);
  rock.update(.02);
  assert.deepEqual(hits.map(x => x.dmg), [P.endSlamDmg, P.endSlamDmg]);
  assert.ok(!rock.holds(h));
  const wide = fight([[0, 3.8]], { bless06_d: 1 }); wide.rock.cast(skill('guard'), wide.h); wide.rock.update(4);
  assert.equal(wide.hits.length, 1, '囤糧讓震擊範圍多一公尺');
});

test('換人或倒下就收盾，不會補打震擊', () => {
  const a = fight([[0, 1]]); a.rock.cast(skill('guard'), a.h); a.p.active = { id: 'weiyan' }; a.rock.update(4);
  assert.equal(a.hits.length, 0); assert.ok(!a.rock.on);
});

test('旋龜震地：長 6 寬 2，傷害與暈眩照表', () => {
  const { rock, h, hits } = fight([[0, 5.5], [2, 3], [0, -1]]), P = skill('ground_line').params;
  rock.cast(skill('ground_line'), h);
  assert.equal(hits.length, 1); assert.equal(hits[0].dmg, P.dmg); assert.equal(hits[0].o.stun, P.stun);
});

test('龜甲落地與旋龜鎮岳：嘲諷、護盾、震擊', () => {
  const f = fight([[0, 4, { target: {} }], [0, 7], [0, 20, { target: {} }]]), T = skill('taunt').params, U = def.ult.params;
  f.rock.cast(skill('taunt'), f.h);
  assert.equal(f.g.foes[0].taunted, T.tauntSec); assert.equal(f.g.foes[0].target, null);
  assert.ok(!f.g.foes[1].taunted && f.g.foes[2].target);
  assert.ok(Math.abs(f.p.barrier.hp - 170 * T.absorbPctMaxHp) < 1e-9);
  f.rock.fortress(f.h, U);
  assert.equal(f.p.barrier.sec, U.sec); assert.ok(Math.abs(f.p.barrier.hp - 170 * U.absorbPctMaxHpParty) < 1e-9);
  assert.deepEqual(f.hits.map(x => x.dmg), [U.quakeDmg]);
  const strong = f.p.barrier; f.rock.cast(skill('taunt'), f.h);
  assert.equal(f.p.barrier, strong, '小護盾不蓋掉大護盾');
});

test('4-1 途中加入：預設接替月璃，不換走唯一的治療；重玩自選隊伍不動', () => {
  const save = new Save(false, null), team = ['weiyan', 'baizhi', 'yueli'];
  assert.equal(ASSETS.model06.status, 'ready');
  assert.equal(seatFor(save, heroes, team, 'shipo', '4-1'), 'yueli');
  assert.equal(seatFor(save, heroes, ['weiyan', 'hailan', 'baizhi'], 'shipo', '4-1'), 'hailan');
  assert.equal(seatFor(save, heroes, ['weiyan', 'shipo', 'baizhi'], 'shipo', '4-1'), null);
  for (const id of ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2', '4-1']) save.markClear(id);
  assert.ok(pickable(save, heroes).includes('shipo'));
  save.data.team = ['weiyan', 'hailan', 'baizhi'];
  assert.equal(seatFor(save, heroes, save.data.team, 'shipo', '4-1'), null);
  ASSETS.model06.status = 'placeholder';
  assert.equal(seatFor(save, heroes, team, 'shipo', '4-1'), null, '模型不可用就不換人');
  ASSETS.model06.status = 'ready';
});

test('每個動作提示都有對應片段，舉盾走路上半身維持架盾', () => {
  const cues = [{ name: 'attack', step: 0 }, { name: 'attack', step: 1 }, { name: 'attack', heavy: true, step: 2 }, { name: 'skill', skill: 'guard' }, { name: 'skill', skill: 'guard_end' },
    { name: 'skill', skill: 'ground_line' }, { name: 'tag' }, { name: 'dodge' }, { name: 'hurt' }, { name: 'ult' }];
  assert.deepEqual(cues.map(c => rockCue(c)[0]), ['punch_right', 'punch_left', 'punch_finish', 'guard_up', 'guard_bash', 'quake', 'arrival', 'roll', 'hurt', 'invoke']);
  const q = (n, v) => new THREE.QuaternionKeyframeTrack(n + '.quaternion', [0, 1], [...v, ...v]);
  const clips = new Map([['run', new THREE.AnimationClip('run', .68, [q('mixamorigLeftUpLeg', [0, 0, 0, 1]), q('mixamorigLeftArm', [0, 0, 0, 1])])],
    ['guard_hold', new THREE.AnimationClip('guard_hold', 1.6, [q('mixamorigLeftUpLeg', [1, 0, 0, 0]), q('mixamorigLeftArm', [1, 0, 0, 0])])]]);
  guardRun(clips);
  const tracks = clips.get('guard_run').tracks;
  assert.equal(tracks.length, 2); assert.equal(tracks[0].values[3], 1); assert.equal(tracks[1].values[0], 1);
});

test('上線模型帶齊動作片段、兩個掛盾點，面數與骨架在上限內', async () => {
  const fs = await import('node:fs');
  const glb = f => { const b = fs.readFileSync(new URL('../../assets/runtime/models/' + f, import.meta.url)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
  const tris = d => d.meshes.flatMap(m => m.primitives).reduce((n, p) => n + d.accessors[p.indices].count / 3, 0);
  const body = glb('model06.glb'), names = new Set(body.animations.map(a => a.name));
  for (const id of ['idle', 'run', 'punch_right', 'punch_left', 'punch_finish', 'guard_up', 'guard_hold', 'guard_bash', 'quake', 'arrival', 'roll', 'invoke', 'hurt']) assert.ok(names.has(id), id);
  for (const id of ['Shield_Back', 'Shield_Arm']) assert.ok(body.nodes.some(n => n.name === id), id);
  assert.equal(body.skins[0].joints.length, 65);
  assert.ok(tris(body) <= 12000 && tris(glb('model06-shield.glb')) <= 2500);
});
test('石破預設啟用，保留舊版回退，4-1 優先預載角色與背盾', async () => {
  const {shipoOn} = await import('../../js/core/config.js');
  const {stagePriority} = await import('../../js/core/preload.js');
  const prev=globalThis.location.search;
  try {
    for (const query of ['', '?lang=zh-Hant', '?shipo=new', '?quickpass=1']) {
      globalThis.location.search=query;
      assert.equal(shipoOn(),true);
    }
    globalThis.location.search='?shipo=old';
    assert.equal(shipoOn(),false);
  } finally { globalThis.location.search=prev; }
  for(const name of ['model06','model06-shield'])
    assert.equal(stagePriority('4-1','assets/runtime/models/'+name+'.glb'),1);
});
