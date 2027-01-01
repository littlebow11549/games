// 遊戲裡現有的招式：直接呼叫遊戲的特效方法，範圍與時間照遊戲設定。只供檢視，不能在這裡改。
import { DIR } from './stage.js';
const ahead = (d) => ({ x: DIR.x * d, z: DIR.z * d });

/** run(c) 在時間到時被呼叫；tick(c, t, dt) 每一步呼叫。c = { fx, guest, hero, scene, THREE, box } */
const BRAVE = [
  { id: 'punch', name: '勇氣衝拳', who: '勇氣超人', cast: 'Courage_Dash_Punch', castSec: .5, duration: 1.8, hit: .34, cues: [[0, (c) => c.fx.punchStart(c.hero, DIR, .34)], [.34, (c) => { c.fx.punchEnd({ x: 0, z: 0 }, c.hero.pos, DIR, 6.5, 5.5); c.shake(.5, .35); }]],
    tick(c, t) { const d = 15 * Math.min(t, .34); c.hero.pos.set(DIR.x * d, 0, DIR.z * d); } },
  { id: 'ki', name: '氣功彈', who: '勇氣超人', cast: 'Ki_Ball', castSec: .5, duration: 2, hit: .42, cues: [[.1, (c) => { const s = c.box.shot = { parent: true, position: new c.THREE.Vector3(DIR.x, 1.2, DIR.z) }; c.fx.kiShot({ x: 0, z: 0 }, DIR, s, 1.25); }], [.42, (c) => { c.box.shot.parent = null; c.fx.kiBlast(ahead(8), 9); c.shake(.5, .35); }]],
    tick(c, t, dt) { const s = c.box.shot; if (s?.parent) { s.position.x += DIR.x * 24 * dt; s.position.z += DIR.z * 24 * dt; } } },
  { id: 'quake', name: '氣功震地', who: '勇氣超人', cast: 'Ki_Ground_Quake', castSec: .8, duration: 2.4, hit: .4, cues: [[.4, (c) => { c.fx.quake({ x: 0, z: 0 }, 11); c.shake(.8, .45); }], [.72, (c) => c.fx.quakeEcho({ x: 0, z: 0 }, 17)]] },
  { id: 'beam', name: '超勇氣波', who: '勇氣超人', cast: 'Super_Courage_Beam', castSec: 2.3, duration: 4, hit: 2.3,
    cues: [[0, (c) => { const b = c.box.beam = c.fx.beam(10, 40); c.scene.add(b); c.place(b, c.hero, 40); c.fx.beamStart(c.hero.pos, DIR, 2.3, b.position); }], [2.3, (c) => { const at = c.box.beam.position.clone(); c.drop(); c.fx.beamEnd(c.hero.pos, ahead(22), 11, at); c.shake(1, .6); }]],
    tick(c, t) { const b = c.box.beam; if (b) { c.place(b, c.hero, 40); b.update(t, 2.3); c.fx.beamHold(c.hero.pos, DIR, t, 2.3, b.position); } } },
  { id: 'scream', name: '變態！不要過來', who: '小天使', duration: 1.8, hit: .3, cues: [[.05, (c) => c.guest.scream({ x: 0, z: 0 }, DIR, 6, 28)]] },
  { id: 'freeze', name: '救命啊～色狼！', who: '小天使', duration: 3, hit: .1, cues: [[.1, (c) => c.guest.freeze({ x: 0, z: 0 }, 9)]] },
  { id: 'storm', name: '全都給我過來！', who: '小天使', duration: 6, hit: 4, cues: [[0, (c) => c.guest.storm({ x: 0, z: 0 }, 4)], [4, (c) => c.guest.stormEnd({ x: 0, z: 0 })]] },
  { id: 'enough', name: '夠了！', who: '惡夢超人', duration: 2.2, hit: .1, cues: [[.1, (c) => c.guest.enough({ x: 0, z: 0 }, 13)]] },
  { id: 'verdict', name: '王之嘴炮・收尾', who: '惡夢超人', duration: 3.6, hit: 1.2, cues: [[.1, (c) => c.guest.court({ x: 0, z: 0 }, DIR)], ...[.4, .6, .8, 1].map((t, i) => [t, (c) => c.guest.verdict({ x: [-2.4, 2.4, -1, 1][i], z: DIR.z * (6 + i) }, 3.6)]), [1.2, (c) => c.guest.courtEnd({ x: 0, z: 0 })]] },
];
const WHO = { weiyan: '炎', shenting: '雷', hailan: '水', baizhi: '木', yueli: '光', shipo: '土' };
async function endless() {
  const data = await (await fetch('../03_endless_war/data/combat/heroes.json')).json(), list = Object.values(data.heroes ?? data).filter((h) => h?.id in WHO), out = [];
  for (const h of list) {
    for (const s of h.skills ?? []) {
      const p = s.params ?? {};
      if (s.kind === 'spin_aoe') out.push({ id: h.id + '-' + s.kind, name: s.nameZh, who: h.nameZh ?? WHO[h.id], duration: 1.5, hit: .15, cues: [[.1, (c) => c.fx.spin(h.id, 0, 0, p.r, DIR)]] });
      else if (['push_wave', 'landing_aoe', 'stomp'].includes(s.kind) && p.r) out.push({ id: h.id + '-' + s.kind, name: s.nameZh, who: h.nameZh ?? WHO[h.id], duration: 1.8, hit: .15, cues: [[.1, (c) => c.fx.blast(h.id, 0, 0, p.r)]] });
    }
    const u = h.ultimate ?? h.ult, p = u?.params;
    if (p && ['weiyan', 'shenting', 'hailan'].includes(h.id)) out.push({ id: h.id + '-ult', name: u.nameZh, who: h.nameZh ?? WHO[h.id], duration: 2.8, hit: .2, cues: [[.1, (c) => { c.fx.ultimate({ ids: [h.id], x: 0, z: 0, fx: DIR.x, fz: DIR.z, params: p }, c.foes.map((f) => ({ x: f.position.x, z: f.position.z }))); c.shake(.7, .5); }]] });
  }
  return out;
}
export const loadMoves = async (game) => game === 'brave' ? BRAVE : endless();
