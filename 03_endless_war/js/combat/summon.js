// 召喚技（bosses.json summon）：首領被喚醒後成為獸魂召喚技，按召喚鍵（Q）發動。
// 目前只有朱厭（summon_zhuyan）有可用場景：獸魂跳向最近的敵人，連續重砸。其他首領的召喚技資料已有、關卡還沒開，這裡不實作。
import { modelRoot } from '../core/assets.js';
import { mountSummon } from '../world/stage11-art.js';
import { COLORS } from '../core/config.js';
import { hitShape } from './shapes.js';
import { t } from '../core/i18n.js';

export class Summons {
  constructor(g) {
    this.g = g; this.cd = 0; this.run = null;
    this.defs = Object.fromEntries(g.data.bosses.bosses.filter((b) => b.summon).map((b) => [b.summon.id, b.summon]));
  }
  /** 已解鎖（評測模式全開）。 */
  get unlocked() { const s = this.g.save; return s.dev ? Object.keys(this.defs).filter((id) => id === 'summon_zhuyan') : s.data.summons.unlocked.filter((id) => this.defs[id]); }
  get current() { return this.defs[this.unlocked[0]] ?? null; }
  get cdFrac() { const d = this.current; return d ? Math.max(0, this.cd / d.cd) : 0; }
  reset() { this.cancel(); this.cd = 0; }
  cancel() { if (this.run) { this.g.scene.remove(this.run.mesh); this.run.tel?.remove(); this.run = null; } }

  try() {
    const g = this.g, d = this.current, h = g.party.active;
    if (!d || this.cd > 0 || this.run || !h.alive || g.party.busy) return false;
    const foe = g.nearestFoe(h.x, h.z, 14);
    if (!foe) { g.hud.toast(t('summon.noTarget')); return false; }
    this.cd = g.evaluating ? 0 : d.cd;
    const mesh = modelRoot('beast01');
    mesh.position.set(h.x, 0, h.z); g.scene.add(mesh);
    mesh.rotation.y = Math.atan2(foe.x - h.x, foe.z - h.z);
    void mountSummon(mesh);
    this.run = { d, mesh, x: h.x, z: h.z, slams: d.params.slams, phase: 'jump', t: 0.4, from: { x: h.x, z: h.z }, to: { x: foe.x, z: foe.z }, tel: null };
    const label = t(d.nameKey);
    g.pres.cutIn({ heroId: 'summon', name: label === d.nameKey ? d.nameZh : label, color: '#b86a3e',
      sec: d.cutIn.sec, portrait: d.cutIn.portrait, artKey: d.id === 'summon_zhuyan' ? d.id : undefined });
    g.pres.impact(d.impactFrame); g.ono(d.onomatopoeia, h, 'summon');
    g.party.bf.feather('ult');
    return true;
  }

  update(dt) {
    this.cd = Math.max(0, this.cd - dt);
    const r = this.run; if (!r) return;
    r.mesh.userData.spirit?.mixer.update(dt);
    r.t -= dt;
    if (r.phase === 'jump') {
      const k = 1 - Math.max(0, r.t) / 0.4;
      r.x = r.from.x + (r.to.x - r.from.x) * k; r.z = r.from.z + (r.to.z - r.from.z) * k;
      r.mesh.position.set(r.x, Math.sin(k * Math.PI) * 2.5, r.z);
      if (r.t <= 0) this.aim(r);
    } else if (r.phase === 'wind') {
      if (r.t <= 0) this.slam(r);
    } else if (r.t <= 0) { if (r.slams > 0) this.aim(r); else this.cancel(); }
  }
  aim(r) {
    const g = this.g, p = r.d.params, f = g.nearestFoe(r.x, r.z, 16);
    if (!f) { this.cancel(); return; }
    r.mesh.rotation.y = Math.atan2(f.x - r.x, f.z - r.z);
    r.mesh.userData.spirit?.action?.reset().setDuration(p.windup + .35).play();
    r.to = { x: f.x, z: f.z }; r.phase = 'wind'; r.t = p.windup;
    r.mesh.position.set(r.x, 0, r.z);
    r.tel = g.fx.groundArt?.show('summon', r.to, p.r, p.windup) ?? g.fx.telegraph({ shape: 'circle', r: p.r }, () => r.to, () => ({ x: 0, z: 1 }), p.windup, COLORS.ally);
    g.audio?.play('sfx_tell_warn');
  }
  slam(r) {
    const g = this.g, p = r.d.params;
    r.tel?.remove(); r.tel = null; r.slams--; r.phase = 'rest'; r.t = 0.35;
    r.x = r.to.x; r.z = r.to.z; r.mesh.position.set(r.x, 0, r.z);
    for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r: p.r }, r.to, { x: 0, z: 1 }, f, f.radius)) f.hurt(p.dmg * g.mods.dmgMul * g.overdrive.mods(g.party.active).dmgMul, { knock: 4, dir: { x: f.x - r.x, z: f.z - r.z }, stun: 0.6 });
    g.fx.disc(r.x, r.z, p.r, COLORS.ally, 0.35); g.shake(0.35); g.addHitstop(0.06);
    g.audio?.playRef('zhuyan_slam');
  }
}
