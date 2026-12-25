// 變身強度模擬：node --import ./tools/tests/register.mjs tools/balance/beast-form-sim.mjs
// 以正式的 BeastForm 跑完整段變身：能出手就出手、技能好了就放。不含爆擊、祝福、敵人移動與減傷。
import { readFileSync } from 'node:fs';
import * as THREE from '../../vendor/three/three.module.min.js';
import { BeastForm } from '../../js/combat/beast-form.js';

const json = (p) => JSON.parse(readFileSync(new URL('../../data/combat/' + p, import.meta.url)));
const resonance = json('resonance.json'), HEROES = json('heroes.json').heroes;
const SCENES = { boss: [[0, 3]], front5: [[0, 3], [-1.6, 4], [1.6, 4], [-.8, 5.5], [.8, 5.5]], around8: Array.from({ length: 8 }, (_, i) => [Math.sin(i / 8 * Math.PI * 2) * 4, Math.cos(i / 8 * Math.PI * 2) * 4]) };

export function simulate(id, spots) {
  const def = HEROES.find((h) => h.id === id), hero = { id, x: 0, z: 0, face: { x: 0, z: 1 }, alive: true, hp: 0, maxHp: def.stats.hp, cds: {}, color: 0, mesh: { visible: true }, def };
  const foes = spots.map(([x, z]) => ({ x, z, radius: .45, dead: false })), out = { dmg: 0, heal: 0, shield: 0, control: 0 };
  const g = { data: { resonance }, meter: 0, time: 0, reduceMotion: true, foes, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), shake() {}, hud: { toast() {} }, fx: { disc() {}, ring() {} }, overdrive: { purify() {} } };
  for (const f of foes) f.bindLight = (s) => { if ((f.free ?? 0) <= g.time) { out.control += s; f.free = g.time + 1.2; } };
  const p = g.party = { active: hero, heroes: [hero], pool: new Map([[id, hero]]), atkLock: 0, iframe: 0, heal(o, n) { out.heal += n / o.maxHp; }, nearest: () => foes[0], dealDamage(f, d, o) { out.dmg += d; out.control += o.stun ?? 0; return d; } };
  let guard = null; const form = new BeastForm(g); form.start(hero);
  for (let t = 0; form.on && t < 20; t += 1 / 60) {
    g.time += 1 / 60; p.atkLock -= 1 / 60; for (const k in hero.cds) hero.cds[k] -= 1 / 60;
    if (p.atkLock <= 0 && !form.skill()) form.attack();
    form.update(1 / 60);
    if (p.barrier && p.barrier !== guard) { guard = p.barrier; out.shield += guard.hp / hero.maxHp; }
  }
  return out;
}
if (process.argv[1]?.endsWith('beast-form-sim.mjs')) for (const h of Object.keys(resonance.beastForm.kits)) {
  const r = Object.values(SCENES).map((s) => simulate(h, s));
  console.log(h.padEnd(9), Object.keys(SCENES).map((k, i) => `${k} ${Math.round(r[i].dmg)}`).join('  '), ` 補血 ${r.map((x) => Math.round(x.heal * 100) + '%').join('/')}  護盾 ${Math.round(r[0].shield * 100)}%  控場秒 ${r.map((x) => x.control.toFixed(1)).join('/')}`);
}
