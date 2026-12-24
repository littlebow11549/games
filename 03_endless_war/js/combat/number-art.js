// AR-051 F. Each digit occupies a 64 × 80 cell; critical words occupy two cells.
import { t } from '../core/i18n.js';

const ROWS = { '':0, 'dmg-crit':1, 'dmg-heal':2, 'dmg-hurt':3 };
const WORD_COLS = { 'zh-Hant':0, en:2, ja:4 };
const CELL_W = 64, CELL_H = 80, ADVANCE = 51;

export class NumberArt {
  warm() {
    if (this.image) return Promise.resolve();
    if (!this.loading) {
      const image = new Image();
      image.src = `assets/runtime/pic/ui/combat_numbers.webp?v=${globalThis.EW?.VERSION ?? '0'}`;
      this.loading = image.decode().then(() => { this.image = image; })
        .catch(() => {}).finally(() => { this.loading = null; });
    }
    return this.loading;
  }

  paint(el, text, cls, lang) {
    if (!this.image || !Object.hasOwn(ROWS, cls) || !/^\d+$/.test(text)) return;
    const digits = [...text].map(Number);
    const sign = cls === 'dmg-heal' ? '+' : cls === 'dmg-hurt' ? '−' : '';
    if (sign) digits.unshift(10);
    const critical = cls === 'dmg-crit';
    const lead = critical ? 120 : 0;
    const canvas = document.createElement('canvas');
    canvas.width = lead + (digits.length-1)*ADVANCE + CELL_W;
    canvas.height = CELL_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (critical) ctx.drawImage(this.image, (WORD_COLS[lang] ?? 0)*CELL_W, 4*CELL_H, 2*CELL_W, CELL_H, 0, 0, 2*CELL_W, CELL_H);
    digits.forEach((digit, i) => ctx.drawImage(this.image, digit*CELL_W, ROWS[cls]*CELL_H, CELL_W, CELL_H,
      lead+i*ADVANCE, 0, CELL_W, CELL_H));
    canvas.setAttribute('aria-hidden','true');
    const label = document.createElement('span');
    label.className = 'dmg-transcript';
    label.textContent = (critical ? t('combat.float.critical')+' ' : '') + sign + text;
    el.replaceChildren(canvas,label);
    el.classList.add('dmg-painted');
  }

  recordHealing(hero, before, after) {
    const gained = Math.round(after)-Math.round(before);
    if (gained <= 0) return;
    if (this.healing?.hero !== hero) this.healing = {hero, amount:0, age:0};
    this.healing.amount += gained;
  }

  takeHealing(dt, hero) {
    if (!this.healing) return 0;
    if (this.healing.hero !== hero || !hero?.alive) { this.healing = null; return 0; }
    this.healing.age += dt;
    if (this.healing.age < 0.45) return 0;
    const amount = this.healing.amount;
    this.healing = null;
    return amount;
  }
}
