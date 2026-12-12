// 少年漫畫演出：喊招字卡、衝擊格、擬聲字。上限來自 data/combat/presentation.json。
// 已接美術：命中火花（fx_manga_hit_spark）、衝擊格遮罩（fx_manga_impact_mask）、漫畫衝擊格（manga_speed／manga_focus）、喊招字卡的角色立繪（portrait_*）；評測擬聲字依屬性與語系呈現。減少動態：不反轉、不畫速度線、擬聲字靜態。
import { t, hasKey } from '../core/i18n.js';
import { mountUltimate, presentUltimate, warmTitle } from './ultimate.js';
import { letterArt, placeLetter } from './impact-letter.js';
import { createStrike } from './strike.js';
import { FlashLimiter, OnoQueue, CutInQueue } from './limiter.js';

const approvedCutIn = () => `assets/runtime/ui/ult-gallery/weiyan-bifang-fentian.png?v=${globalThis.EW?.VERSION ?? '0'}`;
const HERO_ART = new Set(["shenting","baizhi","yueli","hailan","shipo","divine"]);
export const heroUltArtKey = id => id === 'weiyan' ? 'weiyan-bifang' : HERO_ART.has(id) ? id : null;
const PORTRAITS = new Set(['weiyan', 'shenting', 'baizhi', 'hailan', 'yueli']); // 沒有立繪的角色（石魄等）只顯示字卡
// The authored 朱厭 beast CG is already shipped; do not fetch a nonexistent cutin_beast01 portrait.
const EXTRA_COMPOSITIONS = { summon_zhuyan: 'assets/runtime/cg/cg03.webp' };
export const portraitUrl = (hero, emo = 'neutral') => (PORTRAITS.has(hero) ? `assets/runtime/portraits/portrait_${hero}_${emo}.webp?v=${globalThis.EW?.VERSION ?? '0'}` : null);

export class Presentation {
  constructor(cfg, root, getReduce, audio = null) {
    this.audio = audio;
    const g = cfg.global;
    this.cfg = cfg; this.root = root; this.reduce = getReduce;
    this.flash = new FlashLimiter(g.flash);
    this.ono = new OnoQueue(g.onomatopoeia);
    this.cut = new CutInQueue(g.cutIn);
    const hs = g.hitSpark ?? { maxPerSecond: 3, minIntervalSec: 0.2, maxOnScreen: 3, lifetimeSec: 0.34 };
    this.sparkLimit = new FlashLimiter(hs); this.sparkQ = new OnoQueue(hs);
    this.onoSet = Object.fromEntries(cfg.onomatopoeiaSet.map((o) => [o.id, o]));
    this.clock = 0;
    this.stats = { flashes: 0, flashSkipped: 0, onoShown: 0, cutIns: 0, sparks: 0, sparkSkipped: 0 };
    this.hitstop = 0;
    this.cutEl = root.querySelector('#cutin');
    this.approvedArt = null;
    this.compositionArt = new Map();
    this.spiritArt = new Map();
    this.titleArt = new Map();
    this.impactEl = root.querySelector('#impact');
    this.onoLayer = root.querySelector('#ono-layer');
    this.strikes = new Set();
    this.sparkLayer = root.querySelector('#spark-layer');
    this.ports = [...(this.cutEl?.querySelectorAll('.cut-ports img') ?? [])];
    this.seen = new Set();
    this.invertTimer = 0;
    // 漫畫衝擊格（manga_{speed,focus}_{portrait,landscape}_{ink,light}）：世界之上、HUD 之下，0.1～0.3 秒，同一秒內只播一次。
    this.panelLimit = new FlashLimiter({ maxPerSecond: 1, minIntervalSec: 1 });
    this.panelTone = 'light'; // 暗底用 light（白線）、亮底用 ink（黑線）；場景改亮時由關卡設定成 'ink'
    this.panelTimer = 0;
    this.panelEl = this._mountPanel();
  }

  _mountPanel() {
    if (typeof document === 'undefined' || !this.root?.querySelector) return null;
    const hud = this.root.querySelector('#hud');
    if (!hud?.parentNode) return null;
    const el = document.createElement('div');
    el.id = 'manga-panel'; el.setAttribute('aria-hidden', 'true');
    hud.parentNode.insertBefore(el, hud);
    return el;
  }

  /** 衝擊格：kind 'speed'（重擊）或 'focus'（暴擊、破防、喊招後中景）；sec 夾在 0.1～0.3。被略過時回傳 false。 */
  mangaPanel(kind = 'speed', sec = 0.18) {
    if (!this.panelEl || this.reduce() || this.cutActive || this.cut.queue.length) return false;
    if (!this.panelLimit.tryFlash(this.clock)) { this.stats.panelSkipped = (this.stats.panelSkipped ?? 0) + 1; return false; }
    const orient = innerWidth > innerHeight ? 'landscape' : 'portrait';
    const id = `manga_${kind === 'focus' ? 'focus' : 'speed'}_${orient}_${this.panelTone === 'ink' ? 'ink' : 'light'}`;
    const el = this.panelEl;
    if (el.dataset.assetId !== id) { el.dataset.assetId = id; el.style.backgroundImage = `url("assets/runtime/fx/${id}.webp?v=${globalThis.EW?.VERSION ?? '0'}")`; }
    el.dataset.kind = kind;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    this.panelTimer = Math.min(0.3, Math.max(0.1, sec));
    el.style.setProperty('--mp-sec', `${this.panelTimer}s`);
    this.stats.panels = (this.stats.panels ?? 0) + 1;
    return true;
  }

  get cutActive() { return !!this.cut.current; }

  /** 衝擊格：intensity 0～1（速度線）、invert（黑白反轉一幀）、hitstop（秒，上限 maxHitstopSec）。 */
  impact({ intensity = 0.5, invert = false, hitstop = 0.05, silent = false, local = false } = {}) {
    const max = this.cfg.global.impactFrame.maxHitstopSec;
    this.hitstop = Math.max(this.hitstop, Math.min(max, hitstop));
    if (!silent) this.audio?.play(invert ? 'sfx_pres_impact_invert' : 'sfx_pres_impact_heavy');
    if (this.reduce()) return;
    if (invert || intensity >= 0.7) this.mangaPanel('focus', 0.24); // 暴擊 0.7、破防／首領階段 invert
    else if (intensity >= 0.45) this.mangaPanel('speed', 0.16); // 重擊
    if (this.impactEl && !local) {
      this.impactEl.style.setProperty('--ii', String(intensity));
      this.impactEl.classList.add('on');
      this.impactTimer = 0.12;
    }
    if (invert) {
      if (this.flash.tryFlash(this.clock)) { this.stats.flashes++; this.invertTimer = 0.06; this.root.classList.add('invert'); }
      else this.stats.flashSkipped++;
    }
  }

  /** 命中火花：超過同屏數量或每秒次數上限就略過（不排隊補放）；減少動態不顯示。DOM 精靈圖逐格播放一次。 */
  hitSpark(sx, sy, priority = 'normal', hero = null) {
    if (this.reduce() || !this.sparkLayer) return false;
    if (!this.sparkLimit.tryFlash(this.clock)) { this.stats.sparkSkipped++; return false; }
    const r = this.sparkQ.push(this.clock, { priority });
    if (!r.accepted) { this.stats.sparkSkipped++; return false; }
    const el = document.createElement(hero ? 'canvas' : 'i');
    el.className = `spark ${priority}`;
    el.style.left = `${Math.min(0.95, Math.max(0.05, sx)) * 100}%`;
    el.style.top = `${Math.min(0.9, Math.max(0.1, sy)) * 100}%`;
    this.sparkLayer.appendChild(el); this.stats.sparks++;
    if (hero) {
      el.classList.add('contact');
      const draw = createStrike(el, hero, priority !== 'normal');
      draw(0);
      this.strikes.add({ el, draw, birth:this.clock });
    } else {
      el.dataset.assetId = 'fx_manga_hit_spark';
      setTimeout(() => el.remove(), this.sparkQ.life * 1000);
    }
    return true;
  }

  /** 戰鬥開始時預載隊員立繪（喊招用），首屏不載。 */
  warm(heroIds) { if (typeof Image === 'undefined') return; if (heroIds.includes('weiyan')) this.warmApprovedArt(); this.warmComposition('summon_zhuyan'); for (const h of heroIds) { this.warmComposition(h); const u = portraitUrl(h, 'angry'); if (u && !this.seen.has(u)) { this.seen.add(u); new Image().src = u; } } }

  /** 擬聲字：sx、sy 是 0～1 的螢幕座標；放不下（太靠近 HUD）就不顯示。 */
  onomatopoeia(id, sx, sy, priority = 'normal', art = null) {
    const def = this.onoSet[id]; if (!def) return false;
    const label = this.root.classList?.contains('ew-polish') && hasKey(def.key) ? t(def.key) : def.zh;
    const vector = art && label === def.zh ? letterArt(id,art.hero) : null;
    const spot = vector && placeLetter(this.root,sx,sy,art.avoid);
    if (vector && !spot) { this.audio?.playOno(id); return false; }
    const r = this.ono.push(this.clock, { id, priority });
    if (!r.accepted) return false;
    const y = Math.min(0.72, Math.max(0.18, sy - 0.08));
    if (r.replaced) this.onoLayer.querySelector(`[data-ono-t="${r.replaced.t}"]`)?.remove();
    const el = document.createElement('span');
    el.className = 'ono'; el.dataset.assetId = id; el.dataset.onoT = String(this.clock);
    if (vector) {
      el.classList.add('impact-letter');
      el.setAttribute('role','img'); el.setAttribute('aria-label',label);
      el.innerHTML = vector; // Fixed path data only, never localized text.
      el.style.width = `${spot.size}px`;
      el.style.left = `${spot.x}px`; el.style.top = `${spot.y}px`;
      if (this.reduce()) el.style.animation = 'none';
    } else {
      el.textContent = label;
      el.style.left = `${Math.min(0.9, Math.max(0.1, sx)) * 100}%`; el.style.top = `${y * 100}%`;
    }
    this.onoLayer.appendChild(el);
    this.stats.onoShown++; this.audio?.playOno(id);
    setTimeout(() => el.remove(), this.ono.life * 1000);
    return true;
  }

  warmApprovedArt() {
    if (this.approvedArt || !this.cutEl || typeof Image === 'undefined') return;
    const frame = document.createElement('div'); frame.className = 'cut-approved';
    const img = new Image(); img.alt = ''; img.decoding = 'async'; img.draggable = false;
    frame.append(img); this.cutEl.append(frame);
    this.approvedArt = img; img.src = approvedCutIn();
    // Original phone reference remains the fallback while the native layers decode.
    this.ultWindow ??= mountUltimate(this.cutEl);
    const key = 'weiyan-bifang', title = warmTitle(this.cutEl,key);
    if (title) this.titleArt.set(key,title);
    else this.ultFont ??= document.fonts?.load('900 80px EWUltimate').catch(() => {});
    const layers = ['_bg','','_fx'].map(suffix => {
      const layer = new Image();
      layer.className = 'cut-composition wy-layer';
      layer.alt = ''; layer.draggable = false;
      layer.src = 'assets/runtime/ui/ult-gallery/weiyan'+suffix+(suffix === '_bg' ? '.webp' : '.png')+'?v='+globalThis.EW.VERSION;
      this.ultWindow.append(layer);
      return layer;
    });
    this.wyReady = Promise.all(layers.map(layer=>layer.decode())).then(() => {
      this.compositionArt.set(key,layers[1]);
    }).catch(() => {});
  }

  warmComposition(id) {
    if (!(HERO_ART.has(id) || Object.hasOwn(EXTRA_COMPOSITIONS, id)) || !this.cutEl || typeof Image === 'undefined') return;
    this.ultWindow ??= mountUltimate(this.cutEl);
    const title = warmTitle(this.cutEl, id);
    if (title) this.titleArt.set(id, title);
    else this.ultFont ??= document.fonts?.load('900 80px EWUltimate').catch(() => {});
    if (this.compositionArt.has(id)) return;
    const img = new Image(); img.alt = ''; img.decoding = 'async'; img.draggable = false;
    img.className = 'cut-composition'; (this.ultWindow ?? this.cutEl).append(img);
    this.compositionArt.set(id, img);
    img.src = `${EXTRA_COMPOSITIONS[id] ?? 'assets/runtime/ui/ult-gallery/cutin_' + id + '_composition.webp'}?v=${globalThis.EW?.VERSION ?? '0'}`;
  }

  async prepareUltArt(key) {
    if (key === 'weiyan-bifang') this.warmApprovedArt();
    else this.warmComposition(key);
    const img = key === 'weiyan-bifang' ? this.approvedArt : this.compositionArt.get(key);
    await Promise.allSettled([key === 'weiyan-bifang' && this.wyReady, img?.decode(), this.titleArt.get(key)?.decode(), this.ultFont]);
  }
  warmSpirits(ids, bonds = []) {
    if (!this.cutEl || typeof Image === 'undefined') return;
    this.ultWindow ??= mountUltimate(this.cutEl);
    const pending = [];
    for (const id of ids) {
      let img = this.spiritArt.get(id);
      if (!img) {
        img = new Image(); img.className = 'spirit-art'; img.alt = ''; img.draggable = false;
        img.dataset.spirit = id;
        img.src = 'assets/runtime/ui/ult-gallery/spirit_' + id + '.webp?v=' + (globalThis.EW?.VERSION ?? '0');
        this.spiritArt.set(id, img);
        this.ultWindow.append(img);
      }
      pending.push(img.decode());
    }
    for (const key of [...ids, ...bonds.filter(b => b.heroes.every(id => ids.includes(id))).map(b => b.id)]) {
      pending.push(warmTitle(this.cutEl, key)?.decode());
    }
    return Promise.allSettled(pending);
  }

  // Use the game clock so skipping, pausing and the next queued cut-in have no stale timers.
  revealSpirits(c) {
    const root = this.cutEl;
    const { heroes, key } = c.resonance;
    const art = heroes.map(id => this.spiritArt.get(id));
    if (!art.every(img => img?.complete && img.naturalWidth)) return;
    const pair = art.length === 2;
    // 雷火同心 reads thunder then fire, other titles follow the order in the bond data.
    if (key === 'bond_weiyan_shenting') art.reverse();
    art.forEach((img, i) => img.dataset.slot = pair ? ['left','right'][i] : 'solo');
    root.dataset.spirits = key;
    root.classList.toggle('support-cut', !!c.resonance.support);
    root.dataset.art = 'composition';
    presentUltimate(root, heroUltArtKey(heroes[0]), c.name, this.reduce(), c.left, key);
    root.classList.toggle('spirit-pair', pair);
    if (pair && this.pairMotion && !this.reduce()) {
      root.classList.add('pair-motion');
      root.style.setProperty('--partner',({weiyan:'#ff920e',shenting:'#ba81ff',baizhi:'#45ffe2',yueli:'#ffd77f',shipo:'#ffaa4d',hailan:'#59ddff'})[heroes[1]]);
    }
  }

  cutIn({ heroId, name, color, sec = 1, portrait, artKey, impactSound = false, resonance = null }) {
    if (resonance) {
      this.warmSpirits(resonance.heroes, [ { id: resonance.key, heroes: resonance.heroes } ]);
      sec = 1.6;
    }
    this.stats.cutIns++; this.audio?.play('sfx_pres_cutin_in');
    if (artKey === 'weiyan-bifang') this.warmApprovedArt();
    else this.warmComposition(artKey);
    this.cut.push({ heroId, name, color, impactSound, resonance, sec: this.reduce() ? sec / 2 : sec, portrait, artKey });
  }
  skipCutIn() { this.cut.skip(); this.cutEl?.classList.remove('on'); }

  // The stage normally preloads this art. Recheck during the same cut-in if
  // decoding is slower on first use; never restart the cut-in or replay its audio.
  revealUltimate(c) {
    if (!c.artKey) return false;
    const root = this.cutEl;
    const art = this.compositionArt.get(c.artKey);
    const composition = art?.complete && art.naturalWidth > 0;
    const fallback = c.artKey === 'weiyan-bifang' && this.approvedArt?.complete && this.approvedArt.naturalWidth > 0;
    if (!composition && !fallback) return false;
    root.dataset.art = composition ? 'composition' : c.artKey;
    for (const [id, img] of this.compositionArt) img.classList.toggle('selected', composition && id === c.artKey);
    presentUltimate(root, c.artKey, c.name, this.reduce(), c.sec);
    return true;
  }

  /** 以真實時間推進（不受 timeScale 影響）。回傳 hitstop 剩餘秒數供主迴圈扣除。 */
  update(dtReal) {
    this.clock += dtReal;
    for (const item of this.strikes) {
      const p = (this.clock - item.birth) / this.sparkQ.life;
      if (p >= 1 || this.reduce() || !item.el.isConnected) {
        item.el.remove();
        this.strikes.delete(item);
      } else item.draw(p);
    }
    if (this.invertTimer > 0 && (this.invertTimer -= dtReal) <= 0) this.root.classList.remove('invert');
    if (this.impactTimer > 0 && (this.impactTimer -= dtReal) <= 0) this.impactEl?.classList.remove('on');
    if (this.panelTimer > 0 && (this.panelTimer -= dtReal) <= 0) this.panelEl?.classList.remove('on');
    const cur = this.cut.tick(dtReal, (c) => {
      if (!this.cutEl) return;
      delete this.cutEl.dataset.spirits;
      this.cutEl.classList.remove('spirit-pair', 'support-cut', 'pair-motion');
      for (const img of this.spiritArt.values()) delete img.dataset.slot;
      this.cutEl.dataset.art = '';
      for (const img of this.compositionArt.values()) img.classList.remove('selected');
      this.cutEl.style.setProperty('--hero', c.color);
      if (this.revealUltimate(c)) {
        this.strikeAt = this.clock + 0.13;
      } else {
        delete this.cutEl.dataset.ult;
        this.strikeAt = null;
      }
      this.cutEl.querySelector('.cut-name').textContent = c.name;
      this.cutEl.querySelector('.cut-art').dataset.assetId = [].concat(c.portrait ?? '').join(' ');
      const ids = [].concat(c.portrait ?? []).map((p) => p.replace(/^cutin_/, '')).filter((h) => PORTRAITS.has(h)).slice(0, 2);
      this.ports.forEach((img, i) => { const u = ids[i] ? portraitUrl(ids[i], c.heroId === 'awaken' || c.heroId === 'summon' ? 'neutral' : 'angry') : null; img.hidden = !u; if (u) { img.src = u; img.dataset.assetId = `portrait_${ids[i]}`; } });
      this.cutEl.dataset.ports = String(ids.length);
      if (this.cutEl.classList.contains('on')) {
        this.cutEl.classList.remove('on');
        void this.cutEl.offsetWidth;
      }
      this.cutEl.classList.add('on');
    });
    if (cur?.artKey && this.cutEl && !this.cutEl.dataset.art) this.revealUltimate(cur);
    if (cur?.resonance && this.cutEl && !this.cutEl.dataset.spirits &&
        (cur.resonance.support || cur.resonance.heroes.length === 2 || this.reduce() || cur.left <= cur.sec * .56)) {
      this.revealSpirits(cur);
    }
    if (cur && this.strikeAt && this.clock >= this.strikeAt) {
      if (!cur.impactSound) this.audio?.play('sfx_pres_impact_heavy');
      this.strikeAt = null;
    }
    if (!cur && this.cutEl?.classList.contains('on')) { this.cutEl.classList.remove('on'); this.mangaPanel('focus', 0.3); } // 喊招字卡收起 → 回到中景接一格集中線
  }
}

export async function playHighlight(game, id, canStart, spirits = false) {
  const support = spirits === 'support';
  if (!support && spirits && game.evaluating) {
    const bond = game.data.resonance.bonds.list.find(b => b.id === id);
    const heroes = bond?.heroes ?? [id];
    await game.pres.warmSpirits(heroes, bond ? [bond] : []);
    if (bond) {
      if (!canStart()) return;
      game.start?.();
      game.pres.cutIn({ heroId: heroes[0], name: t(bond.nameKey), color: '#ffb23b',
        portrait: bond.cutIn.portrait, resonance: { heroes, key: id } });
      return;
    }
  }
  const hero = game.data.heroes.heroes.find(h => h.id === id);
  const ult = hero?.ult, artKey = heroUltArtKey(id);
  if (!artKey || (!ult && id !== 'divine')) return;
  if (support) await Promise.all([game.pres.prepareUltArt(artKey), game.pres.warmSpirits([id])]);
  else await game.pres.prepareUltArt(artKey);
  if (!canStart()) return;
  game.start?.();
  const name = ult ? (ult.nameKey && hasKey(ult.nameKey) ? t(ult.nameKey) : ult.nameZh) : t('quick.divineName');
  game.pres.cutIn({ heroId: id, name, color: hero?.idColor ?? '#ef7d2c',
    resonance: support || (spirits && game.evaluating) ? { heroes: [id], key: id, support } : null,
    sec: ult?.cutIn.sec ?? 1.5, portrait: ult?.cutIn.portrait, artKey });
}

export async function highlight(game, id, canStart = () => true, spirits = false) {
  await playHighlight(game, id, canStart, spirits);
  while (canStart() && (game.pres.cutActive || game.pres.cut.queue.length)) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
}
