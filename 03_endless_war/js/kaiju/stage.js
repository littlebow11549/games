// 巨獸決戰：用 rules.js 驅動回合，負責計時、輸入、畫面。時鐘只在橫式且分頁可見時前進（直式顯示「請轉橫式」並暫停）。
import { keyCodeOf, systemKey } from '../core/input.js';
import { t } from '../core/i18n.js';
import { armLeave, loseNotes } from './leave.js';
import { createMatch, easeStep, planClash, pickOrbAt, orbScore, cpuOrbScore, resolveClash, cpuClash, cpuChoose, chooseAction, cpuDefend, resolveAttack, endRound, useSupport } from './rules.js';
import { drawMove, renderScore } from './duel-art.js';
import { buildView, playOrbContact, JADE_GLINT_MS, CPU_TAP_MS } from './view.js';
import { SIGNATURE_MOVES } from './model.js';
import { createAttackFx } from './attack-fx.js';
import { createInkStage } from './ink-stage.js';
import { inkOn } from '../combat/ink-fx.js';
import { moveActor, prepareMoveArt, playMoveArt } from './move-art.js';
import { fourOn } from '../core/config.js';
import { paintArena } from './arena-art.js';
import { prepareBattleFilms, playMoveFilm, disposeMoveFilm } from './move-film.js';

const DIRS = { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

// Only the final battle may reference the late-story form.
export function cutHero(id, slug, support) {
  if (id === 'kcut_' + slug + '_bifang_big') return slug === 'dijiang' ? 'divine' : 'weiyan';
  return Object.values(support).find(s => id === 'kcut_support_' + s.id)?.id;
}

// Each row follows the order of the voices in the corresponding story exchange.
const FINAL_VOICES = {
  face: [['c', 'shenting', 'p'], ['c', 'p', 'baizhi']],
  loop: [['c', 'hailan', 'shipo'], ['shipo', 'hailan', 'p'], ['shenting', 'p', 'yueli'], ['c', 'shenting', 'baizhi'], ['baizhi', 'yueli', 'p']],
  banter: [['c', 'shenting', 'baizhi'], ['shenting', 'baizhi', 'p'], ['shipo', 'p', 'hailan'], ['hailan', 'shipo', 'yueli'], ['c', 'yueli', 'hailan'], ['yueli', 'p'], ['shenting', 'p', 'shenting'], ['c', 'p'], ['baizhi', 'p', 'baizhi'], ['shipo', 'p', 'hailan']],
  critical: [['c', 'yueli', 'p']],
  wounded: [['shenting', 'baizhi', 'p']],
  counter: [['shipo', 'hailan', 'yueli']],
  heal: [['baizhi', 'shenting', 'p']],
};

export function battleExchange(m, form, seen) {
  const i = m.round;
  if (!form) return i < 2 ? { key: 'duel.banter.' + m.k.slug + '.' + i, voices: ['c','p'] } : null;
  let scene = form === 'mirror' ? 'face' : form === 'inverse' ? 'loop' : 'banter';
  let index = i;
  if (form === 'true') {
    const healed = m.log.some(e => e.round === i && e.type === 'heal');
    const cue = [
      ['critical', m.c.hp <= m.c.maxHp * .3],
      ['wounded', m.p.hp <= m.p.maxHp * .3],
      ['heal', healed],
    ].find(([id, active]) => active && !seen.has(id));
    if (cue) {
      scene = cue[0];
      seen.add(scene);
      index = 0;
    } else index -= seen.size;
  }
  const voices = FINAL_VOICES[scene][index];
  return voices ? { key: 'mirror.' + scene + '.' + index, voices } : null;
}

export function exchangeLines({key, voices}) {
  return voices.map((id, i) => ({
    id, textKey: key + '.' + id + (voices.indexOf(id) < i ? '.reply' : ''),
  }));
}

export class KaijuBattle {
  constructor({ data, losses = 0, kept = false, kaijuIndex = 0, audio = null, rotateArt = false, reduce = false, seed = Date.now() & 0xffffff, difficulty = 'normal', onExit = () => {}, root = document.body } = {}) {
    this.supports = Object.keys(data.shared.support);
    this.data = data; this.rotateArt = rotateArt; this.audio = audio; this.reduce = reduce; this.onExit = onExit; this.root = root; this.kaijuIndex = kaijuIndex; this.seed = seed; this.difficulty = difficulty;
    this.losses = losses; this.kept = kept; this.clock = 0; this.timers = []; this.ui = 'idle'; this.tickers = new Set(); this.alive = false; this.log = [];
  }

  // ---------- 生命週期 ----------
  start() {
    this.alive = true; this.k = this.data.kaiju[this.kaijuIndex]; this.v = buildView(this.root, this.rotateArt, this.k.slug);
    for (const { id } of Object.values(this.data.shared.support)) this.v.prepareSupport(id);
    this.v.el.classList.toggle('kj-review', !!this.evaluating);
    this.foe = this.form ? this.k.nameZh : t('duel.' + this.k.slug);
    if (this.form || this.k.slug === 'dijiang') this.v.el.dataset.form = this.form || 'true';
    if (this.evaluating) {
      this.stats = { hits:0, total:0, first:0 };
    }
    this.v.el.classList.toggle('still', this.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches);
    const orb = new Image();
    orb.onload = () => this.v?.el.classList.add('orb-ready');
    orb.src = 'assets/runtime/pic/ui/kaiju_orb.webp?v=' + globalThis.EW.VERSION;
    if (this.k.fakeTargets || this.data.shared.clash.orbWaves.length) {
      const trap = new Image();
      trap.onload = () => {
        this.v.el.style.setProperty('--trap-image', 'url("' + trap.src + '")');
        this.v.el.classList.add('trap-ready');
      };
      trap.src = 'assets/runtime/pic/ui/kaiju_trap.webp?v=' + globalThis.EW.VERSION;
    }
    this.v.el.classList.add('painting');
    this.moveArt = {};
    for (const who of ['p','c']) {
      this.moveArt[who] = prepareMoveArt(moveActor(this.k.slug,this.form,who));
    }
    this.attackFx = inkOn() ? createInkStage(this) : createAttackFx(this, ['p','c'].map(who => moveActor(this.k.slug,this.form,who)));
    document.fonts?.load('900 76px EWUltimate').catch(() => {});
    this.artReady = paintArena(this.v,this.k.slug,this.form).then(async()=>{
      if(fourOn() && this.alive){
        const four=await import('../world/four.js');
        const chapter={kui:'3-2',paoxiao:'4-2',dijiang:'6-1'}[this.k.slug];
        if(chapter && this.form!=='mirror')await four.prepareStage(chapter);
        if(this.alive)this.model=four.arenaModel(this);
      }
    }).catch(e=>console.warn('EW-FOUR',e));
    if (!this.v.el.classList.contains('still')) this.moveFilms = prepareBattleFilms(this.k.slug, this.form);
    this.audio?.preload?.(['sfx_duel_green_orb', 'sfx_duel_red_orb', 'sfx_wing_pass', 'sfx_mirror_shards', ...(this.k.rewind ? ['sfx_clock_reverse'] : []), ...Object.values(this.moveFilms ?? {}).flatMap(side => Object.values(side).map(film => film.dataset.sound))]);
    this.bindInput(); this.audio?.music(this.k.bgm);
    this.last = performance.now(); this.raf = requestAnimationFrame((n) => this.loop(n));
    this.session = this.play();
    this.session.catch(e => this.battleError(e));
    return this;
  }
  teardown() {
    this.interludeAbort?.abort();
    if (this.userPaused) {
      const cutin = document.getElementById('cutin');
      if (cutin) cutin.inert = !!this.cutInWasInert;
    }
    this.userPaused = false;
    this.moveFilmAbort?.abort();
    this.dismissMove?.();
    for (const side of Object.values(this.moveFilms ?? {})) for (const film of Object.values(side)) disposeMoveFilm(film);
    if (this.playingHero) this.present.skipCutIn();
    this.alive = false; cancelAnimationFrame(this.raf); this.unbind?.();
    this.city?.dispose(); this.model?.dispose(); this.bifangModel?.dispose();
    this.city = this.model = this.bifangModel = null;
    this.attackFx?.close();
    this.v?.clashMedia?.close();
    this.v?.el.remove(); this.v?.pauseUI?.remove(); this.timers.length = 0; this.tickers.clear();
  }
  stop({ skipped = false, menu = false } = {}) {
    if (!this.alive) return;
    // Only the review button requests a skip. Never turn a teardown into a victory.
    const outcome = menu ? 'menu' : this.m?.over ?? (skipped && this.evaluating ? 'skip' : null);
    this.teardown();
    this.onExit(outcome);
  }
  loop(now) {
    if (!this.alive) return;
    // Keep scheduling even when cosmetic art fails. Rules/input errors show
    // an actionable retry rather than leaving an idle battlefield onscreen.
    this.raf = requestAnimationFrame(n => this.loop(n));
    const dt = Math.min(100, now - this.last); this.last = now;
    if (this.v.pauseUI) this.v.pauseUI.hidden = this.ui === 'interlude' || this.ui === 'end';
    const backgroundPause = this.userPaused || innerWidth < innerHeight || document.hidden;
    const suspended = backgroundPause || ['interlude','move-film','end'].includes(this.ui);
    const reduced = this.reduce || this.v.el.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Ambient floor follows the scene rather than the phase clock. Move films,
    // interludes and round results do not reset or interrupt it.
    this.v.clashMedia?.hold(suspended || reduced, backgroundPause || reduced);
    if (this.userPaused) this.v.el.inert = innerWidth >= innerHeight; // 直拿時要按得到轉向提示的按鈕
    if (suspended) return;
    if (!(this.ui === 'ready' && this.v.sup.classList.contains('on'))) this.clock += dt;
    for (const name of ['city','model','bifangModel']) {
      try { this[name]?.tick(dt); }
      catch (error) { console.warn(error); this[name]?.dispose(); this[name]=null; }
    }
    try {
      if (this.playingHero) this.present.update(Math.min(50, dt) / 1000);
      for (const tick of this.tickers) tick(this.clock);
      this.timers = this.timers.filter(x => x.at <= this.clock ? (x.res(), false) : true);
    } catch (error) { this.battleError(error); }
  }
  battleError(error) {
    if (!this.alive || this.ui === 'end') return;
    console.error(error);
    this.ui = 'end';
    this.attackFx?.clear();
    this.tickers.clear(); this.timers.length = 0;
    this.v.clashMedia?.end();
    this.v.clashMedia?.hold(true);
    this.v.el.classList.remove('clashing','painting');
    this.v.targets.replaceChildren();
    this.v.pauseUI.hidden = true;
    const end = this.v.end;
    end.classList.add('on');
    end.dataset.result = 'error';
    const card = document.createElement('section');
    card.className = 'kj-load-error ew-modal-card';
    card.setAttribute('role','alertdialog');
    card.setAttribute('aria-modal','true');
    card.setAttribute('aria-labelledby','kj-load-error-title');
    const label = document.createElement('h2'), body = document.createElement('p');
    label.className = 'ew-modal-head'; label.id = 'kj-load-error-title'; label.textContent = t('duel.loadTitle');
    body.className = 'ew-modal-copy'; body.textContent = t('duel.loadBody');
    const actions = document.createElement('div');
    actions.className = 'ew-modal-actions';
    for (const [key, action] of [['duel.loadRetry',() => { this.teardown(); this.onRetry?.(); }],['map.title',() => this.stop({menu:true})]]) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = t(key); btn.onclick = action; actions.append(btn);
    }
    card.append(label,body,actions); end.replaceChildren(card);
    actions.firstElementChild.focus({preventScroll:true});
  }
  wait(ms) { return new Promise((res) => this.timers.push({ at: this.clock + ms, res })); }
  /** 等到 fn 呼叫 done(value) 或逾時 */
  waitInput(ms, setup) {
    return new Promise((res) => {
      let fin = false; const finish = (val) => { if (fin) return; fin = true; this.input = null; res(val); };
      this.input = setup(finish); this.timers.push({ at: this.clock + ms, res: () => finish(this.input?.timeout ?? null) });
    });
  }

  setPaused(paused) {
    if (!this.alive || !!this.userPaused === paused || this.ui === 'end' ||
        this.ui === 'interlude' || innerWidth < innerHeight) return false;
    const { v } = this;
    this.userPaused = paused;
    v.el.classList.toggle('is-user-paused', paused);
    v.el.inert = paused;
    // The presentation layer is a sibling, not part of the battle view.
    const cutin = document.getElementById('cutin');
    if (cutin) {
      if (paused) this.cutInWasInert = cutin.inert;
      cutin.inert = paused || this.cutInWasInert;
    }
    if (paused && this.m) v.snapshot(this.m);
    this.resetLeave?.(); v.pauseBtn.hidden = paused;
    v.pausePanel.hidden = !paused;
    if (v.musicBtn) (paused ? v.pausePanel : v.pauseUI).prepend(v.musicBtn);
    this.last = performance.now();
    (paused ? v.resumeBtn : v.pauseBtn).focus({ preventScroll:true });
    return true;
  }

  // ---------- 輸入 ----------
  bindInput() {
    const v = this.v;
    const onKey = (e) => {
      if (!this.alive || systemKey(e) || this.ui === 'end' || this.ui === 'interlude') return;
      const k = keyCodeOf(e);
      const focusedPause = [v.pauseBtn,v.resumeBtn,v.menuBtn,v.musicBtn].includes(e.target);
      if (focusedPause && ['Space','Enter'].includes(k)) return; // preserve native button activation
      const pauseKey = k === 'KeyP' || (k === 'Escape' && this.userPaused);
      if (pauseKey || this.userPaused) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (pauseKey && !e.repeat) this.setPaused(!this.userPaused);
        else if (k === 'Tab') {
          const controls = [v.resumeBtn,v.menuBtn,v.musicBtn].filter(b=>b && !b.hidden);
          const index = controls.indexOf(e.target);
          controls[(index + (e.shiftKey ? controls.length-1 : 1)) % controls.length]?.focus({preventScroll:true});
        }
        return;
      }
      if (e.repeat) { if (k === 'Space' || DIRS[k]) e.preventDefault(); return; }
      const used = this.keyAction(k);
      if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    addEventListener('keydown', onKey, true);
    let sx = 0, sy = 0, sid = null;
    const down = (e) => { if (this.userPaused) return; sid = e.pointerId; sx = e.clientX; sy = e.clientY; };
    const up = (e) => {
      if (e.pointerId !== sid) return; sid = null; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.hypot(dx, dy) < 28) return;
      this.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    };
    v.el.addEventListener('pointerdown', down); v.el.addEventListener('pointerup', up);
    v.supBtn.addEventListener('click', () => this.toggleSupport());
    if (v.musicBtn) {
      v.musicBtn.hidden = !this.audio?.setMusicEnabled;
      const paintMusic = () => v.musicBtn.setAttribute('aria-pressed', String(this.audio?.musicEnabled !== false));
      paintMusic();
      v.musicBtn.addEventListener('click', () => {
        this.audio?.setMusicEnabled?.(!this.audio.musicEnabled);
        this.saveMusicPreference?.();
        paintMusic();
      });
    }
    v.pauseBtn.addEventListener('click', () => { sid = null; this.setPaused(true); });
    // 已分出勝負時照結果離開，贏了不能變成中途離開。
    const leave = () => this.stop({ menu: !this.m?.over });
    this.resetLeave = armLeave(v.menuBtn, v.pauseNote, { kept: this.kept, leave });
    const resetRot = armLeave(v.rotBtn, v.rotNote, { kept: this.kept, leave });
    const onHide = () => { if (document.hidden) this.setPaused(true); };
    document.addEventListener('visibilitychange', onHide);
    addEventListener('resize', resetRot);
    v.resumeBtn.addEventListener('click', () => this.setPaused(false));
    this.unbind = () => { removeEventListener('keydown', onKey, true); removeEventListener('resize', resetRot); document.removeEventListener('visibilitychange', onHide); };
  }
  keyAction(k) {
    if (this.userPaused) return true;
    if (this.dismissMove) {
      if (['Escape','Enter','Space','KeyJ'].includes(k)) this.dismissMove();
      return true;
    }
    if (this.ui === 'move-film') {
      if (['Escape', 'Enter', 'Space'].includes(k)) this.moveFilmAbort?.abort();
      return true;
    }
    if (this.playingHero) {
      if (['Escape', 'Enter', 'Space', 'KeyJ'].includes(k)) this.present.skipCutIn();
      return true;
    }
    if (this.ui === 'ready' && this.v.sup.classList.contains('on')) {
      if (k === 'Escape') { this.toggleSupport(); return true; }
      const kind = this.supports[Number(k.replace('Digit', '')) - 1];
      if (kind) { this.support(kind); return true; }
    }
    if (DIRS[k]) { this.swipe(DIRS[k]); return true; }
    const kk = k === 'Space' ? ' ' : k.replace(/^(Key|Digit)/, '').toLowerCase();
    if ((kk === 'f' || kk === 'j') && this.ui === 'clash') { this.tapSide(kk === 'f' ? 'l' : 'r'); return true; }
    if (this.ui === 'choose' && this.input?.pick) { const c = { 1: 'small', 2: 'big', 3: 'wait' }[kk]; if (c) { this.input.pick(c); return true; } }
    if (kk === ' ' && this.ui === 'ready') { this.toggleSupport(); return true; }
    return false;
  }
  swipe(dir) { if (!this.userPaused && this.ui === 'defend' && this.input?.dir) this.input.dir(dir); }
  toggleSupport() {
    if (this.userPaused || this.ui !== 'ready' || this.m.supportUsed || !this.supports.length) return;
    const open = this.v.sup.classList.toggle('on');
    this.v.supBtn.setAttribute('aria-expanded', String(open));
    this.v.supBtn.textContent = t(open ? 'btn.cancel' : 'dev.kaiju.support');
    this.cue(open ? 'assist' : this.evaluating ? 'ready' : 'readyOnce', open ? '1–' + this.supports.length : 'Space');
  }

  // ---------- 主流程 ----------
  async play() {
    const { v } = this; this.m = createMatch({ data: this.data, kaijuIndex: this.kaijuIndex, difficulty: this.difficulty, seed: this.seed, losses: this.losses });
    const m = this.m;
    m.divine = this.form === 'true';
    if (this.k.finale) m.finale = { ...this.k.finale, halfHeard: false };
    this.seenCues = new Set();
    this.refresh();
    v.supBtn.disabled = true;
    v.say(t('dev.kaiju.ready'));
    await Promise.race([this.artReady, this.wait(3500)]);
    if (!this.alive) return;
    // A missing image must never trap the player on the loading screen.
    if (v.el.classList.contains('painting')) {
      v.el.classList.remove('painting');
      // Use the fallback plate while a slow image can still replace it.
    }
    this.clock = 0;
    if (this.userPaused) v.snapshot(m);
    while (this.alive && m.phase !== 'over') await this.round();
    if (!this.alive) return;
    this.onOver?.(m.over);
    await this.endScreen();
  }
  refresh() { const name = this.form === 'mirror' ? t('combat.hero.weiyan.name') : this.form === 'true' ? t('quick.divineName') : t('dev.kaiju.me'); this.v.setSide(0, name, this.m.p); this.v.setSide(1, this.form ? this.k.nameZh : this.foe, this.m.c); }

  cue(kind, keys = '') {
    this.v.el.dataset.cue = kind;
    const hint = kind === 'clash' && this.m.clash?.traps ? 'trap' : kind;
    this.v.hint.textContent = kind ? (this.v.touch || !keys ? '' : keys + '  ') + t('duel.'+hint) : '';
  }

  showBattleTalk() {
    this.battleTalk?.remove();
    this.battleTalk = null;
    const exchange = battleExchange(this.m, this.form, this.seenCues);
    if (!exchange) return;
    const lines = exchangeLines(exchange), { slug, nameZh } = this.k;
    if (lines.some(({textKey}) => t(textKey) === textKey)) return;
    const box = document.createElement('div');
    box.className = 'kj-banter'; box.setAttribute('aria-live', 'polite');
    const localized = this.form ? nameZh : t('duel.' + slug);
    for (const {id, textKey} of lines) {
      const heroId = id === 'p' ? 'weiyan' : id;
      const speaker = id === 'c' ? (localized === 'duel.' + slug ? nameZh : localized) : t('combat.hero.' + heroId + '.name');
      const line = t(textKey);
      const p = document.createElement('p'), name = document.createElement('strong');
      if (id === 'c') {
        const icon = document.createElement('canvas');
        icon.width = icon.height = 96;
        icon.setAttribute('aria-hidden','true');
        p.append(icon);
        // Some opponents use a joined canvas. Crop once after both halves decode.
        this.artReady.then(() => {
          if (!icon.isConnected) return;
          const art = this.v.fc.querySelector('img,canvas');
          if (!art) { icon.remove(); return; }
          const w = art.naturalWidth || art.width, h = art.naturalHeight || art.height;
          const [x,y,scale] = this.form === 'mirror' ? [.465,.135,.24] : {
            zhuyan:[.27,.22,.39], kui:[.79,.155,.31], xiangliu:[.51,.115,.22],
            paoxiao:[.35,.195,.38], zhulong:[.37,.15,.30], dijiang:[.45,.41,.4],
          }[slug] ?? [.5,.36,.72];
          const size = Math.min(w,h) * scale;
          icon.getContext('2d').drawImage(art,w*x-size/2,h*y-size/2,size,size,0,0,96,96);
        });
      } else {
        const hero = new Image();
        hero.alt = ''; hero.draggable = false;
        hero.src = 'assets/runtime/pic/portraits/avatar_' + heroId + '.webp?v=' + globalThis.EW.VERSION;
        p.append(hero);
      }
      name.textContent = speaker; p.append(name, document.createTextNode(line)); box.append(p);
    }
    this.v.el.append(box); this.battleTalk = box;
  }
  syncFinaleMusic() {
    const f = this.m?.finale;
    if (!f || f.halfHeard) return;
    const track = this.audio?.curMusic, media = track?.deck?.el;
    if (track?.want === this.k.bgm && this.audio?.canSound && !this.audio.muted && this.audio.settings?.bgmVolume !== 0 && !track.deck.blocked) {
      if (track.id !== this.k.bgm) return; // Lead-in is not part of the song.
      if (media?.duration > 0 && Number.isFinite(media.duration)) {
        f.halfHeard = media.currentTime >= (f.buildUpSec ?? media.duration / 2);
        return;
      }
    }
    // Muted, unavailable or blocked music must not prolong battle indefinitely.
    f.halfHeard = this.clock >= ((f.buildUpSec ?? f.halfSec) + 5.5) * 1000;
  }

  async round() {
    const { v, m } = this; this.ui = 'ready';
    v.el.classList.remove('divine-on');
    v.pauseRound.textContent = t('dev.kaiju.round', { n: m.round + 1 });
    v.el.classList.add('round-opening');
    v.say(t('dev.kaiju.round', { n: m.round + 1 }), t('dev.kaiju.ready')); v.sup.innerHTML = '';
    v.rd.textContent = m.divine ? t('mirror.spark',{ n:0 }) : t('dev.kaiju.round', { n: m.round + 1 });
    if (this.evaluating) m.supportUsed = false;
    for (const [i, kind] of this.supports.entries()) {
      const b = document.createElement('button');
      {
        const icon = new Image(); icon.alt = '';
        icon.src = 'assets/runtime/pic/portraits/avatar_' + m.sh.support[kind].id + '.webp?v=' + globalThis.EW.VERSION;
        const key = document.createElement('kbd'); key.textContent = i + 1;
        b.append(icon, key);
      }
      const nameKey = `dev.kaiju.sup_${kind}`;
      b.disabled = kind === 'energy' && m.p.energy >= m.sh.energy.max;
      b.append(b.disabled ? t('dev.kaiju.sup_energy_full') : t(nameKey));
      b.addEventListener('click', () => this.support(kind)); v.sup.appendChild(b);
    }
    v.supBtn.disabled = m.supportUsed || !this.supports.length; v.sc.textContent = '';
    this.showBattleTalk();
    const readMs = this.form && this.battleTalk ? 1500 * this.battleTalk.childElementCount + 600 : 0;
    if (!v.supBtn.disabled) {
      v.supBtn.textContent = t('dev.kaiju.support');
      v.supBtn.setAttribute('aria-expanded', 'false');
      this.cue(this.evaluating ? 'ready' : 'readyOnce','Space');
      const start = this.clock, duration = Math.max(readMs, m.round === 0 ? 4000 : 2800);
      const progress = now => v.supBtn.style.setProperty('--remaining', Math.max(0, 1 - (now - start) / duration));
      progress(start);
      this.tickers.add(progress);
      await this.waitInput(duration, finish => ({ confirm:finish }));
      this.tickers.delete(progress);
    } else await this.wait(readMs || (this.battleTalk ? 2400 : 900));
    v.el.classList.remove('round-opening');
    this.battleTalk?.remove(); this.battleTalk = null;
    this.cue(''); v.sup.classList.remove('on'); v.say('');
    v.supBtn.disabled = true; this.ui = 'transition';
    if (this.pendingCut) { await this.cut(this.pendingCut); this.pendingCut = null; }
    if (!this.alive) return;
    const clash = planClash(m); const r = await this.clashPhase(clash);
    this.cue('');
    if (this.evaluating) {
      this.stats.hits += r.p.ok;
      this.stats.total += clash.n;
      if (r.winner === 'p') this.stats.first++;
    }
    v.el.classList.toggle('divine-on', !!m.awakened);
    v.banner.classList.toggle('perfect', r.p.full && !m.awakened);
    const chargeLabel = row => row.creditedCharge
      ? t(row.full ? 'dev.kaiju.charge_full' : 'dev.kaiju.charge_part', { n:row.creditedCharge }) : row.full ? t('duel.full') : '';
    const chargeNote = chargeLabel(r.p), foeCharge = chargeLabel(r.c);
    const enemyNote = foeCharge ? t('duel.enemyQi', { charge:foeCharge }) : '';
    this.refresh(); v.say(m.awakened ? t('mirror.burst') : r.winner === 'p' ? t('dev.kaiju.clash_win') : r.winner === 'c' ? t('dev.kaiju.clash_lose') : t('dev.kaiju.clash_tie'),
      [chargeNote, enemyNote, `${r.p.score} : ${r.c.score}`, m.awakened ? t('mirror.power') : ''].filter(Boolean).join('   '));
    if (this.evaluating && r.p.full && !m.awakened) {
      const charge = v.banner.querySelector('small'), score = document.createElement('i');
      score.textContent = r.p.score + ' : ' + r.c.score;
      charge.replaceChildren([chargeNote,enemyNote].filter(Boolean).join('　'), '　', score);
    }
    await this.wait(1100); v.say(''); v.banner.classList.remove('perfect');
    if (m.phase === 'choose') await this.attackPhase();
    if (!this.alive) return;
    if (this.interlude && m.round === 1 && m.p.hp > 0) {
      this.ui = 'interlude';
      this.interludeAbort ??= new AbortController();
      await this.interlude(this.interludeAbort.signal);
      if (!this.alive) return;
      this.ui = 'transition';
      this.last = performance.now();
    }
    const evs = endRound(m); this.refresh();
    const rewind = evs.find(e => e.type === 'rewindHeal');
    if (evs.some(e => e.type === 'berserk' && e.who === 'p')) v.clashMedia?.surge();
    if (rewind) {
      this.ui = 'rewind';
      v.el.classList.add('rewind');
      this.audio?.play('sfx_clock_reverse',{vol:.52});
      v.say(t('duel.rewindHeal'), '+' + rewind.amount);
      await this.wait(1100);
      if (!this.alive) return;
      v.el.classList.remove('rewind');
      v.say('');
    }
    for (const e of evs) if (e.cutscene && (e.type === 'berserk' || e.type === 'win' || e.type === 'lose')) { if (e.type === 'berserk') v.say(t('dev.kaiju.berserk')); await this.cut(e.cutscene); v.say(''); }
  }
  support(kind) {
    if (this.userPaused || this.ui !== 'ready' || !this.v.sup.classList.contains('on') || !useSupport(this.m, kind)) return;
    this.pendingCut = this.m.log.at(-1).cutscene;
    this.v.sup.classList.remove('on');
    this.v.supBtn.setAttribute('aria-expanded', 'false');
    this.v.supBtn.disabled = true;
    this.refresh();
    this.input?.confirm?.();
  }
  /** 過場佔位標題：不顯示原始 ID，改成「（過場佔位）名稱・招式」。 */
  cutLabel(id) {
    const T = (k, p) => t(`dev.kaiju.${k}`, p), sup = this.data.shared.support;
    const sk = id?.startsWith('kcut_support_') && Object.keys(sup).find((k) => sup[k].id === id.slice(13));
    if (sk) return T('cut_ph', { name: `${T(`sup_${sk}`)}・${T('act_support')}` });
    let rest = (id ?? '').replace(/^kcut_/, '').replace(`${this.k.slug}_`, ''); const mine = rest.startsWith('bifang_'); rest = rest.replace('bifang_', '');
    return T('cut_ph', { name: `${mine || !id ? T('me') : this.k.nameZh}・${T(`act_${rest || 'reflect'}`)}` });
  }
  async cut(id) {
    const hero = cutHero(id, this.form === 'mirror' || this.form === 'inverse' ? this.form : this.k.slug, this.data.shared.support);
    if (hero && id.startsWith('kcut_support_')) {
      const key = Object.keys(this.data.shared.support).find(k => this.data.shared.support[k].id === hero);
      const v = this.v;
      // Both the load deadline and the animation follow the battle clock. A
      // rotated phone, hidden tab or pause screen cannot consume the cut-in.
      let loading = true;
      this.wait(250).then(() => { if (loading && this.alive) v.say(t('boot.loading')); });
      await Promise.race([v.prepareSupport(hero), this.wait(6000)]);
      loading = false;
      if (!this.alive || v !== this.v) return;
      await this.wait(0); // first active landscape frame
      v.say('');
      const panel = v.supportBanner(hero, t(`dev.kaiju.sup_${key}`));
      const still = this.reduce || v.el.classList.contains('still');
      const duration = still ? 1200 : 1650;
      const start = this.clock;
      const animate = now => {
        const enter = Math.max(0, 1 - (now - start) / 185);
        const exit = Math.max(0, (now - start - duration + 185) / 185);
        panel.style.opacity = 1 - enter - exit;
        panel.style.transform = `translateX(${-14 * enter ** 3 + 5 * exit ** 2}%)`;
      };
      if (!still) { animate(start); this.tickers.add(animate); }
      this.audio?.play('sfx_wing_pass');
      try { await this.wait(duration); }
      finally { this.tickers.delete(animate); panel.remove(); }
      return;
    }
    if (hero && this.playHero) {
      this.playingHero = true;
      try { await this.playHero(hero, id.startsWith('kcut_support_')); }
      finally { this.playingHero = false; }
      return;
    }
    if (this.v.el.classList.contains('painted') || this.evaluating || this.k.slug === 'zhuyan' || this.form) {
      const supportId = Object.keys(this.data.shared.support).find(key => id === 'kcut_support_' + this.data.shared.support[key].id);
      const player = supportId || !id || id.includes('_bifang_');
      const kind = supportId === 'heal' ? 'heal' : supportId ? 'shield' : !id || id.includes('reflect') ? 'reflect' : id.endsWith('_big') ? 'big' : 'small';
      this.liveImpact(player ? 'p' : 'c', kind);
      await this.wait(420);
      return;
    }
    const v = this.v; v.showCard(this.cutLabel(id));
    await new Promise((res) => { let done = false; const fin = () => { if (done) return; done = true; res(); }; this.timers.push({ at: this.clock + 1000, res: fin }); v.skip.addEventListener('click', fin); });
    v.hideCard();
  }
  liveImpact(who, kind) {
    if (this.attackFx?.ink && (kind !== 'block' || this.attackFx.impact(who, kind))) return;
    const remove = this.v.impact(who, kind, this.reduce);
    this.timers.push({ at: this.clock + 700, res: remove });
  }
  fx(el, cls, ms = 220) { el.classList.add(cls); this.timers.push({ at: this.clock + ms, res: () => el.classList.remove(cls) }); }

  // ---------- 對拼 ----------
  async clashPhase(clash) {
    const { v, m } = this; this.ui = 'clash'; v.targets.innerHTML = ''; v.say('');
    const ents = [], fr = v.field.getBoundingClientRect(), k = innerWidth / this.data.shared.clash.basePxWidth;
    // 版面：同一時間重疊存活的點擊區用最遠候選點取樣（blue noise），平均鋪滿畫面；只改畫面位置，不動規則
    this.placedSep = 9; const placed = [], rsn = (Math.random() * 1e9) | 0; let seedN = rsn; const rnd = () => ((seedN = (seedN * 1664525 + 1013904223) >>> 0) / 4294967296);
    // 避開「支援」鈕（含邊距）；頂部 HUD 帶與底部提示列在 .field 之外，天然避開。重疊以圓心距／半徑和衡量，盡量 ≥ MIN_SEP
    const excluded = [v.supBtn, v.pauseBtn, v.musicBtn, v.el.querySelector('.kj-skip')].filter(Boolean).map(button => button.getBoundingClientRect())
      .filter(b => b.width && b.height).map(b => ({ x0:b.left - fr.left - 8, y0:b.top - fr.top - 8, x1:b.right - fr.left + 8, y1:b.bottom - fr.top + 8 }));
    const hitEx = (cx, cy, r) => excluded.some(ex =>
      Math.hypot(cx - Math.max(ex.x0, Math.min(cx, ex.x1)), cy - Math.max(ex.y0, Math.min(cy, ex.y1))) < r);
    const GAP = 6, dur = clash.durationMs;
    // Bold on a wide screen, bounded in a short landscape field. Green goes first.
    const sizeCap = count => Math.min(fr.height * .57, Math.sqrt(fr.width * fr.height / (count >= 8 ? 13.5 : 10)));
    clash.targets.map((x) => ({ ...x })).sort((x, y) => Number(x.fake) - Number(y.fake) || x.spawnMs - y.spawnMs).forEach((tg) => {
      const d = Math.min(tg.px * k * tg.scale, sizeCap(tg.fake ? clash.traps : clash.baseTraps)), r = d / 2, el = document.createElement('div'); el.className = `tg ${tg.size}${tg.fake ? ' fake' : ''}`;
      const W = Math.max(1, fr.width - d), H = Math.max(1, fr.height - d), life0 = tg.endMs - tg.spawnMs, s0 = tg.spawnMs; let best = null, bd = -1e9, ok = false;
      // Keep the entire real-orb window inside the round. Only decoys may be shortened.
      const scales = tg.fake && tg.endMs < dur ? [1, 0.8, 0.65] : [1];
      for (const lm of scales) for (let delay = 0; s0 + delay + life0 * lm <= dur && s0 + delay <= Math.max(s0, tg.latestSpawnMs ?? dur) && !ok; delay += 50) {
        const s1 = s0 + delay, e1 = s1 + Math.round(life0 * lm);
        for (let i = 0; i < 70; i++) {
          const c = { x: rnd() * W + r, y: rnd() * H + r }; if (hitEx(c.x, c.y, r)) continue; let md = 1e9;
          for (const o of placed) if (o.s < e1 && s1 < o.e) md = Math.min(md, Math.hypot(o.x - c.x, o.y - c.y) - (o.r + r));
          if (md > bd) { bd = md; best = { ...c, s1, e1 }; if (md >= GAP - r * 0.65) ok = true; } // Allow layering without stacking whole targets.
        }
      }
      best ??= { x: Math.max(r, fr.width - r), y: r, s1: s0, e1: s0 + life0 };
      tg.spawnMs = best.s1; tg.endMs = best.e1;
      placed.push({ x: best.x, y: best.y, r, s: tg.spawnMs, e: tg.endMs }); this.placedSep = Math.min(this.placedSep ?? 9999, bd);
      el.style.width = el.style.height = `${d}px`; el.style.left = `${best.x - r}px`; el.style.top = `${best.y - r}px`;
      if (!clash.wave && !tg.fake && tg.spawnMs < 500) { el.classList.add('out'); el.style.setProperty('--ox', `${fr.width / 2 - best.x}px`); el.style.setProperty('--oy', `${fr.height / 2 - best.y}px`); }
      v.targets.appendChild(el);
      const en = { tg, el, hit: false, cpu: false, cpuAt: Infinity, done: false, shown: false };
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.button === 0) this.tapOrbAt(e); });
      ents.push(en);
    });
    ents.sort((a,b) => a.tg.spawnMs - b.tg.spawnMs || a.tg.i - b.tg.i);
    const jobs = cpuClash(m, ents.map(en => en.tg));
    const byId = new Map(ents.map(en => [en.tg.i, en]));
    for (const job of jobs) if (job.judge === 'hit') byId.get(job.i).cpuAt = job.atMs;
    v.el.classList.toggle('rm', !!this.reduce); v.el.classList.remove('last'); v.rushTxt.textContent = t('duel.strike'); v.rushTxt.classList.add('rush-wordmark'); v.cd.textContent = t('dev.kaiju.lastsec');
    this.cue('clash','F / J');
    v.rush.classList.add('on'); await this.wait(this.reduce ? 400 : 600); v.rush.classList.remove('on'); v.el.classList.add('clashing'); v.clashMedia?.start();
    let lastOn = false; v.tugFill.style.width = '50%'; v.sc.textContent = t('dev.kaiju.score2', { p: 0, c: 0 });
    const start = this.clock; this.cur = { ents, start, fakeHits: 0 };
    let quakeIdx = 0, appearOrder = 0, shownPlayer = 0, shownCpu = 0;
    const tick = (c) => {
      const e = c - start;
      v.clashMedia?.lightning(e);
      for (const en of ents) {
        const { tg } = en; if (en.done) continue;
        if (!en.shown && e >= tg.spawnMs) {
          en.shown = true;
          en.order = ++appearOrder;
          en.el.style.zIndex = en.order;
          // Start the minimum reaction window on the frame that shows the orb.
          en.cpuAt = Math.max(en.cpuAt, e + m.sh.cpu.pressure.minReactionMs);
          en.el.classList.add('on');
        }
        if (en.shown && e >= en.cpuAt && e <= tg.endMs) { this.claimCpuOrb(en); continue; }
        if (e > tg.endMs) { en.done = true; en.el.classList.remove('on'); if (!tg.fake) en.el.classList.add('gone'); this.timers.push({ at: this.clock + 260, res: () => en.el.remove() }); }
      }
      let hits = 0, cpuHits = 0;
      for (const en of ents) { if (en.hit) hits++; if (en.cpu) cpuHits++; }
      const pS = orbScore(m, hits, this.cur.fakeHits), cS = cpuOrbScore(m, cpuHits);
      // Don't recreate the same text node or rewrite the same width on every frame.
      if (pS !== shownPlayer || cS !== shownCpu) {
        shownPlayer = pS; shownCpu = cS;
        v.sc.textContent = t('dev.kaiju.score2', { p: pS, c: cS });
        v.tugFill.style.width = `${pS + cS ? Math.min(94, Math.max(6, (pS / (pS + cS)) * 100)) : 50}%`;
      }
      if (!lastOn && e >= clash.durationMs - 1000) { lastOn = true; v.el.classList.add('last'); }
      while (quakeIdx < clash.quakes.length && e >= clash.quakes[quakeIdx]) { quakeIdx++; this.quake(ents); }
    };
    this.tickers.add(tick); await this.wait(clash.durationMs + 100); this.tickers.delete(tick);
    v.clashMedia?.end();
    v.el.classList.remove('clashing', 'last'); const fakeHits = this.cur.fakeHits; v.targets.innerHTML = ''; this.cur = null;
    const pHits = ents.filter((x) => !x.tg.fake).map((x) => ({ i: x.tg.i, atMs: x.tg.spawnMs, judge: x.hit ? 'hit' : 'miss' }));
    const claimed = ents.filter(x => !x.tg.fake).map(x => ({ i:x.tg.i, atMs:x.cpu ? Math.round(x.cpuAt) : x.tg.spawnMs, judge:x.cpu ? 'hit' : 'miss' }));
    return resolveClash(m, pHits, { cHits:claimed, fakeHits });
  }
  claimCpuOrb(en) {
    // Same orb, first claimant wins. No score or visual tick for claimed/expired orbs.
    if (!this.cur || en.done || !en.shown || en.tg.fake || !this.cur.ents.includes(en)) return;
    const elapsed = this.clock-this.cur.start;
    if (elapsed < en.cpuAt || elapsed > en.tg.endMs) return;
    en.done = true;
    en.cpu = true;
    const still = this.reduce || this.v.el.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const contact = playOrbContact(this.v, en.el, { still, cpuTap: true });
    en.el.remove();
    this.timers.push({ at:this.clock+(still?240:CPU_TAP_MS+20),res:() => contact.remove() });
  }
  quake(ents) {
    if (this.reduce) return;
    const px = this.data.interferenceParams.quake.shiftPx;
    this.v.world.style.transform = `translate(${(Math.random() * 2 - 1) * 8}px,${(Math.random() * 2 - 1) * 8}px)`;
    this.timers.push({ at: this.clock + 250, res: () => { this.v.world.style.transform = ''; } });
    for (const en of ents) if (en.shown && !en.done) { en.el.style.translate = `${(Math.random() * 2 - 1) * px}px ${(Math.random() * 2 - 1) * px}px`; this.timers.push({ at: this.clock + 400, res: () => { en.el.style.translate = ''; } }); }
  }
  tapOrbAt(event) {
    if (this.userPaused || !this.cur) return;
    const elapsed = this.clock - this.cur.start;
    const eligible = this.cur.ents.filter(en => en.shown && !en.done && elapsed <= en.tg.endMs && elapsed < en.cpuAt);
    const sampleRadius = event.pointerType === 'touch' ? 20 : 10;
    const target = pickOrbAt(eligible.map(en => ({rect:en.el.getBoundingClientRect(),target:en})),
      event.clientX, event.clientY, sampleRadius);
    if (target) this.hitTarget(target);
  }
  hitTarget(en) {
    if (this.userPaused || !this.cur || en.done || !en.shown || !this.cur.ents.includes(en)) return;
    if (this.clock - this.cur.start > en.tg.endMs) return;
    if (this.clock - this.cur.start >= en.cpuAt) { this.claimCpuOrb(en); return; }
    en.done = true;
    if (en.tg.fake) this.cur.fakeHits++;
    else en.hit = true;
    if (this.m.divine) {
      const count = orbScore(this.m, this.cur.ents.filter(x => x.hit).length, this.cur.fakeHits);
      this.v.rd.textContent = t('mirror.spark',{n:Math.min(3,count)});
    }
    if (en.tg.fake) {
      this.audio?.play('sfx_duel_red_orb', { vol: .55 });
      en.el.remove();
      return;
    }
    const still = this.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now = performance.now();
    const kick = !still && now >= (this.nextKick ?? 0);
    const buzz = !still && now >= (this.nextBuzz ?? 0);
    if (kick) this.nextKick = now + 150;
    if (buzz) this.nextBuzz = now + 250;
    const contact = playOrbContact(this.v, en.el, { still, kick, buzz });
    en.el.remove();
    if (contact) this.timers.push({ at: this.clock + JADE_GLINT_MS + 90, res: () => contact.remove() });
    if (now >= (this.nextTap ?? 0)) {
      this.nextTap = now + 80;
      this.audio?.play('sfx_duel_green_orb', { vol: .55 });
    }
  }
  /** F／J：點左／右半邊畫面裡最早出現、還沒點的點擊區 */
  tapSide(side) {
    if (this.userPaused || !this.cur) return; const half = this.v.field.getBoundingClientRect().width / 2;
    const en = this.cur.ents.filter((x) => x.shown && !x.done && !x.tg.fake && (x.el.offsetLeft + x.el.offsetWidth / 2 < half) === (side === 'l')).sort((a, b) => a.tg.spawnMs - b.tg.spawnMs)[0];
    if (en) this.hitTarget(en);
  }

  // ---------- 出招與防禦 ----------
  async presentMove(a, caster) {
    let played = false, opening;
    const film = this.moveFilms?.[a.who]?.[a.kind];
    if (film && !this.m.divine) {
      if (a.kind !== 'wait') {
        opening = await playMoveArt(this,a,caster,true);
        if (!this.alive || opening === 'skipped') return true;
      }
      this.ui = 'move-film';
      this.moveFilmAbort = new AbortController();
      try {
        played = await playMoveFilm(film, this.v.el, {
          actor: caster, kind: a.kind, guardFrames: a.kind === 'wait' || this.form === 'inverse', signal: this.moveFilmAbort.signal, label: t('story.skip'), pauseGate: this.v.el,
          muted: !!this.audio?.muted, volume: this.audio?.settings?.sfxVolume ?? 0.9,
          bindSound: this.audio?.bindFilmSound?.bind(this.audio),
        });
      } finally {
        this.moveFilmAbort = null;
        this.ui = 'attack';
        this.last = performance.now();
      }
    }
    if (!this.alive) return;
    if (!played && !opening) await playMoveArt(this,a,caster);
    return played;
  }

  async attackPhase() {
    const { v, m } = this; let kind;
    this.syncFinaleMusic();
    if (m.attacker === 'p') {
      this.cue('choose','1 / 2 / 3'); this.ui = 'choose'; v.acts.innerHTML = '';
      const defs = [['small', 'small', m.sh.small.cost], ['big', 'big', m.sh.big.cost], ['wait', 'wait', 0]];
      kind = await this.waitInput(m.sh.choiceTimeoutMs, (finish) => {
        for (const [id, cls, cost] of defs) {
          const b = document.createElement('button'); b.className = cls; b.innerHTML = `${m.awakened && id === 'big' ? t('mirror.burst') : t(`dev.kaiju.${id}`)}<kbd>${defs.findIndex((d) => d[0] === id) + 1}</kbd>`; b.disabled = m.p.energy < cost;
          if (this.evaluating) drawMove(b,m,cost);
          b.addEventListener('click', () => finish(id)); v.acts.appendChild(b);
        }
        return { pick: (c) => { const b = defs.find((d) => d[0] === c); if (m.p.energy >= b[2]) finish(c); }, timeout: 'small' };
      });
      v.acts.innerHTML = '';
    } else { kind = cpuChoose(m); }
    this.cue('');
    const a = chooseAction(m, kind);
    this.refresh(); this.ui = 'attack';
    const caster = moveActor(this.k.slug,this.form,a.who);
    if (a.kind === 'wait') {
      await this.presentMove(a, caster);
      if (!this.alive) return;
      const actor = a.who === 'p' ? v.fp : v.fc;
      actor.classList.add('charging');
      if (a.who === 'p') v.clashMedia?.charge(true);
      const { healed } = resolveAttack(m, 'none');
      if (healed) this.refresh();
      const charge = m[a.who].energy + ' / ' + m.sh.energy.max;
      v.say(t(a.who === 'p' ? 'dev.kaiju.wait' : this.form==='mirror' ? 'mirror.tell_wait' : 'dev.kaiju.tell_wait'),
        healed ? 'HP +' + healed + '  ·  ' + charge : charge);
      await this.wait(healed ? 1050 : 520);
      actor.classList.remove('charging');
      if (a.who === 'p') v.clashMedia?.charge(false);
      v.say('');
      return;
    }
    let outcome;
    if (a.who === 'c') {
      this.model?.wind?.(a.kind);
      v.tell.textContent = t('duel.move.' + caster + '.' + a.kind) + '・' + t(a.kind === 'big' ? 'dev.kaiju.big' : 'dev.kaiju.small');
      v.tell.className = `tell on ${a.kind}`;
      await this.wait(700);
      outcome = await this.defendPhase(a); v.tell.classList.remove('on');
    } else { outcome = cpuDefend(m); }
    this.syncFinaleMusic();
    const signature = this.k.slug === 'zhuyan' && SIGNATURE_MOVES[a.who]?.[a.kind];
    const [att, def] = a.who === 'p' ? [v.fp, v.fc] : [v.fc, v.fp];
    const played = await this.presentMove(a, caster);
    if (!this.alive) return;
    const actor = a.who === 'p' ? this.bifangModel : this.model;
    let attackAnchor;
    const isBifangBreath = caster === 'bifang' && a.who === 'p' && a.kind === 'big';
    // Usually decoded during the round; grant a brief grace period on a slow load instead of
    // falling back immediately to the legacy flame. Never delay other attacks or reduce motion.
    const pendingBreath = isBifangBreath && this.attackFx?.pendingBifangBreath();
    if (pendingBreath) {
      await Promise.race([pendingBreath,this.wait(220)]);
      if (!this.alive) return;
    }
    // The selected flame is the cast, not hit garnish. A shield, block or reflection
    // stops the attack result, not the flight from Bifang's beak. Retired fire
    // graphics never return on a failed load or when reduced motion disables this layer.
    const showBifangBreath = () => isBifangBreath && !!this.attackFx?.play(caster,a.kind,a.who,attackAnchor);
    let usedBifangBreath = false, usedDijiangChime = false, inkCast = false;
    if (signature) {
      const still = this.reduce || v.el.classList.contains('still');
      // Keep the real arena action visible after a film or a skipped film.
      if (!still) {
        if (actor) actor.playSignature?.(a.kind);
        else if (!isBifangBreath) this.fx(att, 'strike-'+a.who, signature.cue+160);
        await this.wait(signature.cue);
        if (!this.alive) return;
      }
      attackAnchor = actor?.screenAnchor?.(a.kind);
      usedBifangBreath = showBifangBreath();
      if (!isBifangBreath) {
        // 岩塊是實體，維持原畫；其餘招牌動作由疊加層在出手時演出。
        if (this.attackFx?.ink && !(caster === 'zhuyan' && a.kind === 'small')) inkCast = !!this.attackFx.play(caster,a.kind,a.who,attackAnchor);
        const remove = inkCast ? null : v.signatureFx?.(a.who, a.kind, attackAnchor, still);
        if (remove) this.timers.push({at:this.clock+1050,res:remove});
        else this.liveImpact(a.who,a.kind);
      }
    } else {
      if (!isBifangBreath) this.fx(att, `lunge-${a.who}`, 500);
      if (caster === 'sijing' && a.who === 'c' && a.kind === 'big' && !this.attackFx?.ink && !this.reduce && !v.el.classList.contains('still')) {
        const remove = v.sijingSlash?.();
        if (remove) this.timers.push({at:this.clock+440,res:remove});
      }
      usedBifangBreath = showBifangBreath();
      if (caster === 'dijiang' && a.kind === 'small') {
        attackAnchor = actor?.screenAnchor?.(a.kind);
        usedDijiangChime = !!this.attackFx?.play(caster,a.kind,a.who,attackAnchor);
      }
      // 出手就播，被擋下的攻擊才不會只剩護盾。
      if (!isBifangBreath && !usedDijiangChime && this.attackFx?.ink) inkCast = !!this.attackFx.play(caster,a.kind,a.who,attackAnchor);
      if (!isBifangBreath && !usedDijiangChime && !inkCast) this.liveImpact(a.who, a.kind);
    }
    if (!this.alive) return;
    if (!v.el.classList.contains('still')) this.fx(v.world,'duel-hit-'+a.kind,360);
    if (!played) this.audio?.play('sfx_mirror_shards',{ vol:a.kind==='big' ? .84 : .6 });
    const res = resolveAttack(m, outcome);
    if(a.who==='c')this.model?.strike?.(a.kind);
    if(res.reflected ? a.who==='c' : a.who==='p' && res.damage>0)this.model?.hurt?.();
    // Run the knockdown during the existing hit hold, before the results freeze the scene.
    if(m.c.hp<=0)this.model?.setDefeated?.();
    const impactStar = (target) => {
      if (this.reduce || v.el.classList.contains('still')) return;
      if (this.attackFx?.impact?.(target, a.kind, caster)) return;
      const remove = v.giantHitStar?.(target);
      if (remove) this.timers.push({ at:this.clock + 360, res:remove });
    };
    // The selected damage graphic replaces, rather than stacks with, the generic hit star.
    // Original gameplay, films and authored signature choreography are untouched.
    if (res.damage > 0 && outcome === 'none' && !res.reflected && !res.blockedByShield && !usedBifangBreath && !usedDijiangChime && !inkCast) {
      const playSupplement = () => {
        // The chime is a cast effect: do not replay it on hit, even if its atlas decoded late.
        if (isBifangBreath || (caster === 'dijiang' && a.kind === 'small') || !this.attackFx?.play(caster,a.kind,a.who,attackAnchor)) impactStar(a.target);
      };
      // The authored rock is launched at the signature cue; brighten its target only on arrival.
      if (signature && caster === 'zhuyan' && a.kind === 'small') this.timers.push({at:this.clock+340,res:playSupplement});
      else playSupplement();
    }
    this.refresh();
    if (res.reflected) {
      v.say(t('dev.kaiju.reflect'));
      await this.cut(m.log.find((e) => e.type === 'reflect')?.cutscene ?? '');
      if (this.alive) impactStar(a.who);
    }
    else if ((this.evaluating || this.k.slug === 'zhuyan' || this.form) && (res.blockedByShield || outcome === 'block')) {
      this.fx(def, 'guard', 360); this.liveImpact(a.who === 'p' ? 'c' : 'p', 'block');
    } else this.fx(def, 'hit', 300);
    const note = res.damageMultiplier > 1 ? t('duel.emptyQiHit', { n:res.damageMultiplier }) : res.energyLost ? t('duel.qiLost', { n:res.energyLost }) : '';
    v.say(res.blockedByShield ? '' : outcome === 'block' ? t('dev.kaiju.block') : a.combo ? t('dev.kaiju.combo') : '',
      [`-${res.reflected || res.damage}`, note].filter(Boolean).join(' · '));
    await this.wait(800); v.say('');
  }
  async defendPhase(a) {
    const { v } = this; this.ui = 'defend'; const dirs = Object.values(DIRS); const dir = dirs[Math.floor(this.m.rng() * 4)];
    const gold = a.reflectRound, ms = gold ? a.reflectMs : a.windowMs;
    this.cue(gold ? 'reflect' : 'defend', 'WASD');
    const direction = document.createElement('span');
    direction.style.color = gold ? '#ffdc78' : '#8ef5f2';
    direction.textContent = '・' + t('duel.dir.' + dir);
    v.tell.append(direction);
    const ok = await this.waitInput(ms, (finish) => ({ dir: (d) => finish(d === dir), timeout: false }));
    this.cue(''); direction.remove();
    return ok ? (gold ? 'reflect' : 'block') : 'none';
  }

  async endScreen() {
    const { v, m } = this; this.ui = 'end'; v.pauseUI.hidden = true; v.end.classList.add('on');
    v.end.dataset.result = m.over;
    if (m.over === 'win') this.model?.setDefeated();
    else this.bifangModel?.setDefeated();
    v.end.innerHTML = `<section class="ew-modal-card kj-result-card" role="dialog" aria-modal="true" aria-labelledby="kj-result-title"><h2 id="kj-result-title" class="ew-modal-head">${t(m.over === 'win' ? 'dev.kaiju.win' : 'dev.kaiju.lose')}</h2><div class="ew-modal-actions"><button data-a="retry">${t('dev.kaiju.retry')}</button><button data-a="exit">${t(!this.evaluating && m.over === 'win' && (this.form || this.interlude) ? 'story.continue' : 'dev.kaiju.exit')}</button></div></section>`;
    if (m.over === 'lose') for (const text of loseNotes({ eased: easeStep(m.sh, this.losses + 1) > 0, kept: this.kept })) {
      const p = document.createElement('p'); p.className = 'ew-modal-copy'; p.textContent = text;
      v.end.querySelector('.ew-modal-actions').before(p);
    }
    if (this.evaluating) renderScore(v.end.firstElementChild,this,this.foe);
    v.end.querySelector(m.over === 'lose' ? '[data-a=retry]' : '[data-a=exit]').focus({ preventScroll: true });
    v.end.querySelector('[data-a=retry]').addEventListener('click', () => { this.teardown(); this.onRetry?.(); });
    v.end.querySelector('[data-a=exit]').addEventListener('click', () => this.stop());
  }

  snapshot() {
    const m = this.m; return { ui: this.ui, round: m?.round, phase: m?.phase, p: m && { hp: m.p.hp, energy: m.p.energy, berserk: m.p.berserk }, c: m && { hp: m.c.hp, energy: m.c.energy, berserk: m.c.berserk }, clock: Math.round(this.clock), over: m?.over ?? null };
  }
}
