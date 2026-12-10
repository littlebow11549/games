// DOM HUD：只在數值改變時寫入，避免每幀重排。
import { HEROES, METER } from './config.js';

const $ = (s) => document.querySelector(s);

export class HUD {
  constructor() {
    this.el = {
      party: [...document.querySelectorAll('.pm')],
      obj: $('#objective'), objText: $('#obj-text'),
      bossbar: $('#bossbar'), bossFill: $('#bossbar .bb-bar i'), bossName: $('#bossbar .bb-name'),
      banner: $('#banner'), toast: $('#toast'), dmgLayer: $('#dmg-layer'), flash: $('#flash'),
      joyZone: $('#joy-zone'), joyBase: $('#joy-base'), joyKnob: $('#joy-knob'), joyHint: $('#joy-hint'),
      actionButtons: [...document.querySelectorAll('[data-act]')],
      atk: $('.btn.atk'), atkName: $('#atk-name'), skill: $('.btn.skill'), skillName: $('#skill-name'),
      ult: $('.btn.ult'), summon: $('.btn.summon'), awaken: $('#btn-awaken'),
      overlay: $('#overlay'), ovTitle: $('#ov-title'), ovBody: $('#ov-body'), help: $('#help'),
    };
    this.el.party.forEach((p, i) => p.style.setProperty('--c', HEROES[i].css));
    this.skillIcon = this.el.skill.querySelector("use");
    this.cache = {};
    this.toastT = 0; this.bannerT = 0;
    this.onCommand = null;
    document.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => this.onCommand && this.onCommand(b.dataset.cmd)));
  }

  _set(key, value, fn) { if (this.cache[key] !== value) { this.cache[key] = value; fn(value); } }

  showJoy(ox, oy, dx, dy) {
    const b = this.el.joyBase;
    const r = this.el.joyZone.getBoundingClientRect();   // 搖桿底座定位在搖桿區內，需扣掉區域偏移
    b.classList.add('on');
    b.style.left = (ox - r.left) + 'px'; b.style.top = (oy - r.top) + 'px';
    this.el.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    this.el.joyHint.style.display = 'none';
  }

  hideJoy() { this.el.joyBase.classList.remove('on'); this.el.joyKnob.style.transform = ''; }

  toast(text, dur = 1, cls = '') {
    const t = this.el.toast;
    t.textContent = text;
    t.className = 'show ' + cls;
    this.toastT = dur;
  }

  banner(title, sub = '', dur = 1.6) {
    this.el.banner.querySelector('b').textContent = title;
    this.el.banner.querySelector('span').textContent = sub;
    this.el.banner.querySelector('span').style.display = sub ? '' : 'none';
    this.el.banner.classList.add('show');
    this.bannerT = dur;
  }

  objective(text) {
    if (this.cache.obj === text) return;
    this.cache.obj = text;
    this.el.objText.textContent = text;
    this.el.obj.classList.remove('flash');
    void this.el.obj.offsetWidth;
    this.el.obj.classList.add('flash');
  }

  overlay(title, body) {
    this.el.ovTitle.textContent = title;
    this.el.ovBody.innerHTML = body;
    this.el.overlay.hidden = false;
  }

  hideOverlay() { this.el.overlay.hidden = true; }

  toggleHelp(force) { this.el.help.hidden = force !== undefined ? !force : !this.el.help.hidden; return !this.el.help.hidden; }

  update(game, dt) {
    const e = this.el, party = game.party;
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) e.toast.className = ''; }
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) e.banner.classList.remove('show'); }

    party.members.forEach((m, i) => {
      const p = e.party[i];
      this._set('hp' + i, Math.ceil((m.hp / m.max) * 100), (v) => { p.querySelector('.pm-hp i').style.width = Math.max(0, v) + '%'; });
      this._set('pa' + i, party.index === i, (v) => p.classList.toggle('active', v));
      this._set('pd' + i, !m.alive, (v) => p.classList.toggle('down', v));
      this._set('pp' + i, m.dotT > 0, (v) => p.classList.toggle('poison', v));
    });
    const a = party.active;
    this._set('heroColor', a.def.css, (v) => { e.atk.style.setProperty('--c', v); e.skill.style.setProperty('--c', v); });
    this._set('atkName', a.def.attack.name, (v) => { e.atkName.textContent = v; });
    if (this.skillIcon) this._set('skillIcon', party.index, i => {
      this.skillIcon.setAttribute('href', 'assets/field/actions.svg#' + ['fire', 'thunder', 'heal'][i]);
    });
    this._set('skillName', a.def.skill.label || a.def.skill.name, (v) => { e.skillName.textContent = v; });
    this._set('skillCd', Math.ceil((a.skillCd / a.def.skill.cd) * 40) / 40, (v) => e.skill.style.setProperty('--cd', v));
    this._set('meter', Math.floor(game.meter), (v) => e.ult.style.setProperty('--m', v / METER.max));
    this._set('ultReady', game.meter >= METER.max, (v) => e.ult.classList.toggle('ready', v));
    this._set('summonShown', game.flags.awakened, (v) => { e.summon.hidden = !v; });
    this._set('summonUsed', game.flags.summonUsed, (v) => e.summon.classList.toggle('used', v));
    this._set('awakenShown', game.phase === 'awaken' && game.canAwaken(), (v) => { e.awaken.hidden = !v; });
    const b = game.boss;
    const showBoss = game.phase === 'boss';
    this._set('bossShown', showBoss, (v) => { e.bossbar.hidden = !v; });
    if (showBoss) this._set('bossHp', Math.ceil((b.hp / b.max) * 200) / 2, (v) => { e.bossFill.style.width = Math.max(0, v) + '%'; });
  }
}
