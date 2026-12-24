// AR-051 D 審稿。血條固定 64×8 CSS px，狀態 24 px；中心點跟著 Three.js 的頭頂血條。
import { Vector3 } from 'three';
import { t } from '../core/i18n.js';
import { FOE_STATUS_SECONDS } from '../combat/bless-fx.js';

const FILES = {
  frame: 'foe_hpbar_frame_v2', normal: 'foe_hpbar_fill_v2', elite: 'foe_hpbar_fill_elite_v2',
  wet: 'status_wet_v3', poison: 'status_poison_v3', mark: 'status_mark_v3',
};
const STATES = [
  { key: 'wet', remaining: foe => foe.wet },
  { key: 'poison', remaining: foe => foe.poison?.t ?? 0 },
  { key: 'mark', remaining: foe => foe.marked },
];

export class FoeOverlays {
  constructor(hud) {
    this.layer = document.createElement('div');
    this.layer.className = 'foe-overlays';
    hud.prepend(this.layer);
    this.images = new Map();
    this.views = new Map();
    this.point = new Vector3();
  }

  warm() {
    if (!this.loading) {
      const missing = Object.entries(FILES).filter(([key]) => !this.images.has(key));
      this.loading = Promise.allSettled(missing.map(async ([key, name]) => {
        const image = new Image();
        image.src = `assets/runtime/pic/ui/foe/${name}.png?v=${globalThis.EW.VERSION}`;
        await image.decode();
        this.images.set(key, image);
      })).finally(() => { this.loading = null; });
    }
    return this.loading;
  }

  makeView(foe) {
    const root = document.createElement('div');
    root.className = 'foe-marker';
    const row = document.createElement('div');
    row.className = 'foe-states';
    const fill = this.images.get(foe.def.tier === 'elite' || foe.def.isBoss ? 'elite' : 'normal');
    const frame = this.images.get('frame');
    let gauge = null;
    if (fill && frame) {
      gauge = fill.cloneNode();
      const rim = frame.cloneNode();
      gauge.alt = rim.alt = '';
      root.classList.add('foe-painted-bar');
      root.append(gauge, rim);
      foe.bar.visible = false;
    }
    const chips = {};
    for (const { key } of STATES) {
      const chip = document.createElement('span');
      chip.className = 'foe-state';
      chip.dataset.state = key;
      const icon = this.images.get(key)?.cloneNode();
      if (icon) {
        icon.alt = t('combat.status.' + key);
        chip.append(icon);
      } else {
        const text = document.createElement('b');
        text.textContent = t('combat.status.' + key);
        chip.append(text);
      }
      const timer = document.createElement('i');
      chip.append(timer);
      row.append(chip);
      chips[key] = { chip, timer };
    }
    root.append(row);
    this.layer.append(root);
    const view = { root, gauge, chips };
    this.views.set(foe, view);
    return view;
  }

  draw(foes, camera, locked, hero) {
    if (this.loading) return;
    for (const [foe, view] of this.views) {
      if (foe.dead || !foe.mesh.parent) {
        view.root.remove();
        this.views.delete(foe);
      }
    }
    camera.updateMatrixWorld();
    const width = this.layer.clientWidth, height = this.layer.clientHeight;
    // Project the active character instead of assuming the camera is centred
    // (it moves in boss rooms). Keep nearby health bars above their head.
    let px, top, bottom;
    if(hero) {
      this.point.set(hero.x,0,hero.z).project(camera);
      px=(this.point.x+1)*width/2;
      bottom=(1-this.point.y)*height/2+4;
      this.point.set(hero.x,2.95,hero.z).project(camera);
      top=(1-this.point.y)*height/2-10;
    }
    let stacked=0;
    for (const foe of foes) {
      if (foe.dead || foe.def.isProp) continue;
      foe.bar.getWorldPosition(this.point).project(camera);
      const x = (this.point.x + 1) * width / 2, y = (1 - this.point.y) * height / 2;
      let view = this.views.get(foe);
      if (foe.down || !foe.mesh.visible || this.point.z < -1 || this.point.z > 1 ||
          x < -40 || x > width + 40 || y < -4 || y > height + 34) {
        if (view) view.root.hidden = true;
        continue;
      }
      view ??= this.makeView(foe);
      view.root.hidden = false;
      view.root.classList.toggle('is-locked', foe === locked);
      const avoid=hero && Math.abs(x-px)<55 && y>=top && y<=bottom;
      const barY=avoid ? Math.max(8,top-10*stacked++) : y;
      view.root.style.transform = `translate(${Math.round(x)-32}px,${Math.round(barY)-4}px)`;
      if (view.gauge) {
        // 128px 原稿中可消耗區介於 x=17 與 120.5；左側端飾恆定。
        const cutoff = 17 + Math.min(1, foe.hpFrac) * 103.5;
        view.gauge.style.clipPath = `inset(0 ${100-cutoff/128*100}% 0 0)`;
      }
      for (const { key, remaining } of STATES) {
        const time = remaining(foe);
        const { chip, timer } = view.chips[key];
        if (chip.hidden !== (time <= 0)) chip.hidden = time <= 0;
        if (time > 0) timer.style.transform = `scaleX(${Math.min(1, time/FOE_STATUS_SECONDS[key])})`;
      }
    }
  }

  clear() {
    for (const foe of this.views.keys()) foe.bar.visible = true;
    this.views.clear();
    this.layer.replaceChildren();
  }
}
