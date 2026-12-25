// Optional explicit aim for ARPG combat. This never changes hitboxes or damage.
import { t } from '../core/i18n.js';

const PICK_RANGE = 15;
const RETAIN_RANGE = 20;
const distance = (a, f) => Math.hypot(f.x - a.x, f.z - a.z) - (f.radius ?? 0);
const eligible = (f) => f && !f.dead && !f.down && !f.invuln && !f.def?.untargetable;

export function targetCandidates(foes, hero, visible = () => true, range = PICK_RANGE) {
  if (!hero?.alive) return [];
  return foes.filter(f => eligible(f) && distance(hero, f) < range && visible(f)).sort((a, b) =>
    Number(!!a.def?.isProp) - Number(!!b.def?.isProp) || distance(hero, a) - distance(hero, b));
}

export function chooseTarget(candidates, current) {
  if (!candidates.length) return null;
  if (candidates.length === 1 && candidates[0] === current) return null;
  return candidates[(candidates.indexOf(current) + 1) % candidates.length];
}

export function preferredTarget(foe, hero, range) {
  return eligible(foe) && distance(hero, foe) < range ? foe : null;
}

export class TargetLock {
  constructor(game) {
    this.game = game;
    this.button = game.root?.querySelector?.('#ew-target-toggle');
    this.tag = game.root?.querySelector?.('#ew-target-name');
    this.reticle = game.root?.querySelector?.('#ew-target-mark');
    this.target = null;
    this.refreshIn = 0;
    this.syncButton(false);
  }
  reset() {
    this.game.reviewFx?.cancel('target_lock');
    this.target = null;
    this.refreshIn = 0;
    this.syncButton(false);
    if (this.reticle) this.reticle.hidden = true;
  }
  project(foe) {
    return this.game.toScreen(foe.x, (foe.def?.height ?? 1.4) * .59, foe.z);
  }
  syncButton(on) {
    if (!this.button) return;
    const f = this.target;
    const pressed = String(!!f);
    if (this.button.getAttribute('aria-pressed') !== pressed) this.button.setAttribute('aria-pressed', pressed);
    const has = on ? 'yes' : 'no';
    if (this.button.dataset.hasTargets !== has) this.button.dataset.hasTargets = has;
    const label = f ? t('target.locked', {name: f.def?.nameZh ?? f.id ?? ''}) : t(on ? 'target.switch' : 'target.empty');
    if (this.button.getAttribute('aria-label') !== label) this.button.setAttribute('aria-label', label);
    if (this.tag) {
      const name = f ? f.def?.nameZh ?? f.id ?? '' : '';
      if (this.tag.textContent !== name) this.tag.textContent = name;
      this.tag.hidden = !f;
    }
  }
  update(hero, cycle, dt = 0) {
    const g = this.game;
    if (!hero?.alive || !g.stage) { if (this.target) this.reset(); return; }
    const lost = !!this.target && (!g.foes.includes(this.target) || !preferredTarget(this.target, hero, RETAIN_RANGE));
    if (lost) { this.target = null; g.reviewFx?.cancel('target_lock'); }
    // The targeting list is small. Exclude offscreen foes; healthy existing aims can
    // remain selected until they leave combat range, even when the camera pans.
    const onScreen = (f) => {
      const { sx, sy } = this.project(f);
      return sx >= .035 && sx <= .965 && sy >= .06 && sy <= .97;
    };
    this.refreshIn -= dt;
    if (cycle || lost || this.refreshIn <= 0) {
      const candidates = targetCandidates(g.foes, hero, onScreen);
      if (cycle) {
        const previous = this.target;
        this.target = chooseTarget(candidates, previous);
        if (this.target && this.target !== previous && g.fx?.ink) g.fx.ink.aim?.(this.target);
        else if (this.target && this.target !== previous) g.reviewFx?.play('target_lock', this.target, {target:this.target});
        else if (!this.target) g.reviewFx?.cancel('target_lock');
      }
      this.syncButton(!!candidates.length);
      this.refreshIn = .12;
    }
    if (this.reticle) {
      const show = !!this.target && onScreen(this.target);
      this.reticle.hidden = !show;
      if (show) {
        const { sx, sy } = this.project(this.target);
        this.reticle.style.left = (sx * 100).toFixed(3) + '%';
        this.reticle.style.top = (sy * 100).toFixed(3) + '%';
      }
    }
  }
  nearest(hero, range) { return preferredTarget(this.target, hero, range); }
}
