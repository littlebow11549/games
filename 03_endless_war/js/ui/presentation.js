// 少年漫畫演出：喊招字卡、衝擊格、擬聲字。上限來自 data/combat/presentation.json。
// 美術用佔位（文字與色塊）；固定用途 ID：cutin_*、ono_*、fx_impact_lines。減少動態：不反轉、不畫速度線、擬聲字靜態。
import { FlashLimiter, OnoQueue, CutInQueue } from './limiter.js';

export class Presentation {
  constructor(cfg, root, getReduce, audio = null) {
    this.audio = audio;
    const g = cfg.global;
    this.cfg = cfg; this.root = root; this.reduce = getReduce;
    this.flash = new FlashLimiter(g.flash);
    this.ono = new OnoQueue(g.onomatopoeia);
    this.cut = new CutInQueue(g.cutIn);
    this.onoSet = Object.fromEntries(cfg.onomatopoeiaSet.map((o) => [o.id, o]));
    this.clock = 0;
    this.stats = { flashes: 0, flashSkipped: 0, onoShown: 0, cutIns: 0 };
    this.hitstop = 0;
    this.cutEl = root.querySelector('#cutin');
    this.impactEl = root.querySelector('#impact');
    this.onoLayer = root.querySelector('#ono-layer');
    this.invertTimer = 0;
  }

  get cutActive() { return !!this.cut.current; }

  /** 衝擊格：intensity 0～1（速度線）、invert（黑白反轉一幀）、hitstop（秒，上限 maxHitstopSec）。 */
  impact({ intensity = 0.5, invert = false, hitstop = 0.05 } = {}) {
    const max = this.cfg.global.impactFrame.maxHitstopSec;
    this.hitstop = Math.max(this.hitstop, Math.min(max, hitstop));
    this.audio?.play(invert ? 'sfx_pres_impact_invert' : 'sfx_pres_impact_heavy');
    if (this.reduce()) return;
    if (this.impactEl) {
      this.impactEl.style.setProperty('--ii', String(intensity));
      this.impactEl.classList.add('on');
      this.impactTimer = 0.12;
    }
    if (invert) {
      if (this.flash.tryFlash(this.clock)) { this.stats.flashes++; this.invertTimer = 0.06; this.root.classList.add('invert'); }
      else this.stats.flashSkipped++;
    }
  }

  /** 擬聲字：sx、sy 是 0～1 的螢幕座標；放不下（太靠近 HUD）就不顯示。 */
  onomatopoeia(id, sx, sy, priority = 'normal') {
    const def = this.onoSet[id]; if (!def) return false;
    const r = this.ono.push(this.clock, { id, priority });
    if (!r.accepted) return false;
    const y = Math.min(0.72, Math.max(0.18, sy - 0.08));
    if (r.replaced) this.onoLayer.querySelector(`[data-ono-t="${r.replaced.t}"]`)?.remove();
    const el = document.createElement('span');
    el.className = 'ono'; el.textContent = def.zh; el.dataset.assetId = id; el.dataset.onoT = String(this.clock);
    el.style.left = `${Math.min(0.9, Math.max(0.1, sx)) * 100}%`; el.style.top = `${y * 100}%`;
    this.onoLayer.appendChild(el);
    this.stats.onoShown++; this.audio?.playOno(id);
    setTimeout(() => el.remove(), this.ono.life * 1000);
    return true;
  }

  cutIn({ heroId, name, color, sec = 1, portrait }) {
    this.stats.cutIns++; this.audio?.play('sfx_pres_cutin_in');
    this.cut.push({ heroId, name, color, sec: this.reduce() ? sec / 2 : sec, portrait });
  }
  skipCutIn() { this.cut.skip(); this.cutEl?.classList.remove('on'); }

  /** 以真實時間推進（不受 timeScale 影響）。回傳 hitstop 剩餘秒數供主迴圈扣除。 */
  update(dtReal) {
    this.clock += dtReal;
    if (this.invertTimer > 0 && (this.invertTimer -= dtReal) <= 0) this.root.classList.remove('invert');
    if (this.impactTimer > 0 && (this.impactTimer -= dtReal) <= 0) this.impactEl?.classList.remove('on');
    const cur = this.cut.tick(dtReal, (c) => {
      if (!this.cutEl) return;
      this.cutEl.style.setProperty('--hero', c.color);
      this.cutEl.querySelector('.cut-name').textContent = c.name;
      this.cutEl.querySelector('.cut-art').dataset.assetId = [].concat(c.portrait ?? '').join(' ');
      this.cutEl.classList.add('on');
    });
    if (!cur && this.cutEl?.classList.contains('on')) this.cutEl.classList.remove('on');
  }
}
