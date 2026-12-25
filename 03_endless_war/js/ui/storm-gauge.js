import { t } from '../core/i18n.js';

// Distance to the storm front. Read-only, sits under the room name and never takes touches.
export class StormGauge {
  constructor(root) {
    const host = root?.querySelector('#hud');
    this.el = document.createElement('div');
    this.el.id = 'storm-front'; this.el.hidden = true;
    this.label = document.createElement('b'); this.bar = document.createElement('i');
    this.el.append(this.label, this.bar); host?.append(this.el);
  }
  show(metres, near) {
    const text = metres == null ? null : metres <= 0 ? t('storm.front.in') : t('storm.front', { n: Math.ceil(metres) });
    if (text === this.text) return;
    this.text = text; this.el.hidden = text == null;
    if (text == null) return;
    this.label.textContent = text;
    this.el.dataset.level = metres <= 0 ? 'in' : metres < near ? 'near' : 'far';
    this.bar.style.setProperty('--front', String(Math.max(0, Math.min(1, 1 - metres / 60))));
  }
  dispose() { this.el.remove(); }
}

// Same plate for the tower: which floor the party stands on.
export class FloorGauge extends StormGauge {
  floor(n, total) {
    this.el.dataset.kind = 'floor';
    if (n === this.text) return;
    this.text = n; this.el.hidden = false; this.el.dataset.level = 'far';
    this.label.textContent = t('tower.floor', { n, total }); this.bar.style.setProperty('--front', String(n / total));
  }
}

// Same plate for the mine escort: how many miners are still on their feet.
export class MinerGauge extends StormGauge {
  miners(up, total) {
    const key = up == null ? null : up + '/' + total;
    if (key === this.text) return;
    this.text = key; this.el.hidden = key == null;
    if (key == null) return;
    this.el.dataset.kind = 'floor'; this.el.dataset.level = up < total ? 'near' : 'far';
    this.label.textContent = t('mine.count', { n: up, total }); this.bar.style.setProperty('--front', String(up / total));
  }
}

// Same plate for the serpent chase: which lap it is on and how far round.
export class ChaseGauge extends StormGauge {
  // The plate kind also lets the stage's longer notices wrap, shown or not.
  constructor(root) { super(root); this.el.dataset.kind = 'floor'; }
  lap(n, total, done) {
    const key = n == null ? null : n + '/' + total;
    this.el.hidden = key == null;
    if (key == null) { this.text = null; return; }
    this.el.dataset.level = n >= total ? 'near' : 'far';
    this.bar.style.setProperty('--front', String(Math.max(0, Math.min(1, done))));
    if (key !== this.text) { this.text = key; this.label.textContent = t('forge.laps', { n: Math.min(n, total), total }); }
  }
}

// Same plate for Kunlun: which sky is up and how long it lasts. No number once the mirror holds it.
export class SkyGauge extends StormGauge {
  constructor(root) { super(root); this.el.dataset.kind = 'floor'; }
  note(text, frac, near) {
    this.el.hidden = text == null; this.bar.style.setProperty('--front', String(Math.max(0, Math.min(1, frac ?? 0)))); this.el.dataset.level = near ? 'near' : 'far';
    if (text !== this.text) { this.text = text; if (text != null) this.label.textContent = text; }
  }
  sky(day, left, period, soon) {
    const n = left == null ? null : Math.max(1, Math.ceil(left)), key = day + ':' + n;
    this.el.hidden = false; this.el.dataset.level = soon ? 'near' : 'far';
    this.bar.style.setProperty('--front', String(left == null ? 1 : Math.max(0, Math.min(1, left / period))));
    if (key === this.text) return;
    this.text = key;
    this.label.textContent = t(n == null ? (day ? 'eye.held.day' : 'eye.held.night') : day ? 'eye.day' : 'eye.night', { n });
  }
}
