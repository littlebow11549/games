// 失控度（resonance.json overdrive）：每人一條。大招、共鳴值溢出、低血量增加；場下與閒置時下降。
// 區間改變傷害與受傷倍率；滿 100 進入「失控」：自動攻擊、移動減半、不能放技能、前 3 秒不能換人，結束回到 40。
import { t } from '../core/i18n.js';

export class Overdrive {
  constructor(g) { this.g = g; this.cfg = g.data.resonance.overdrive; this.reset(); }
  reset() { this.v = {}; for (const h of this.g.party.heroes) this.v[h.id] = 0; this.berserk = null; }

  tierOf(id) { const x = Math.floor(this.v[id] ?? 0); return this.cfg.tiers.find((r) => x >= r.from && x <= r.to) ?? this.cfg.tiers[0]; }
  /** 這位隊員目前的傷害與受傷倍率。 */
  mods(h) { const r = this.tierOf(h.id); return { dmgMul: r.dmgMul, takenMul: r.dmgTakenMul }; }
  /** 顯示用：沈霆的失控度到 3-1 之前顯示成問號。 */
  hidden(id, stageId) {
    const u = this.cfg.uiHidden?.[id]; if (!u) return false;
    const [a, b] = String(stageId ?? '1-1').split('-').map(Number), [c, d] = u.untilStage.split('-').map(Number);
    return a < c || (a === c && b < d);
  }

  gain(id, n) {
    if (this.g.dev.noOverdrive) return;
    const hero = this.g.party.heroes.find((h) => h.id === id);
    if (!hero || hero !== this.g.party.active || this.berserk) return;
    this.v[id] = Math.min(100, (this.v[id] ?? 0) + n * (this.cfg.heroGainMul?.[id] ?? 1));
    if (this.v[id] >= 100) this.startBerserk(hero);
  }
  /** 共鳴值溢出換成失控度。 */
  overflow(n) { this.gain(this.g.party.active.id, n * this.cfg.gain.meterOverflowRatio); }
  purify(n) { for (const k of Object.keys(this.v)) this.v[k] = Math.max(0, this.v[k] - n); }

  startBerserk(h) {
    const r = this.cfg.tiers.find((x) => x.id === 'berserk');
    this.berserk = { t: r.durationSec, cfg: r, hero: h };
    if (h.id === 'weiyan' && this.g.fx?.ink) this.g.fx.ink.wings(h);
    else if (h.id === 'weiyan') this.g.reviewFx?.play('weiyan_wings', h, {hero:h});
    this.g.hud.banner(t('od.berserk'), t('od.berserkSub'));
    this.g.audio?.play('sfx_pres_impact_invert');
  }
  get locked() { return !!this.berserk; }
  get switchLocked() { const b = this.berserk; return !!b && b.cfg.durationSec - b.t < b.cfg.switchLockedSec; }
  get moveMul() { return this.berserk ? this.berserk.cfg.moveControlMul : 1; }

  update(dt) {
    const P = this.g.party, a = P.active, c = this.cfg;
    if (this.berserk) { if ((this.berserk.t -= dt) <= 0) { this.v[this.berserk.hero.id] = this.berserk.cfg.resetTo; this.berserk = null; } return; }
    for (const h of P.heroes) {
      if (h !== a) this.v[h.id] = Math.max(0, this.v[h.id] - c.decay.benchPerSec * dt);
      else if (!this.g.stage?.sealed) this.v[h.id] = Math.max(0, this.v[h.id] - c.decay.activeIdlePerSec * dt);
    }
    if (a.alive && a.hp / a.maxHp < c.gain.lowHpThreshold) this.gain(a.id, c.gain.lowHpPerSec * dt);
  }
}
