import { inkOn } from '../combat/ink-fx.js';
import { InkArts } from '../combat/ink-arts.js';
import { lightHero } from '../combat/spirit-effects.js';
// 遊戲主體：渲染器、主迴圈、時間縮放（命中停頓、字卡暫停、極限閃避慢動作）與各系統的串接。
import * as THREE from 'three';
import { levelArt, heroArt, enableHero } from '../world/stage11-art.js';
import { seatFor } from './team.js';
import { CameraRig } from './camera.js';
import { COLORS } from './config.js';
import { FoeOverlays } from '../ui/foe-overlays.js';
import { NumberArt } from '../combat/number-art.js';
import { Fx } from '../combat/fx.js';
import { Projectiles } from '../combat/proj.js';
import { Party } from '../combat/party.js';
import { Stage } from '../combat/stage.js';
import { Presentation } from '../ui/presentation.js';
import { Hud } from '../ui/hud.js';
import { STAGES } from './data.js';
import { Footfalls } from './footfalls.js';
import { musicFor } from './audio.js';
import { t } from './i18n.js';
import { BlessingState } from '../combat/blessings.js';
import { Overdrive } from '../combat/overdrive.js';
import { TeamMotion } from '../combat/team-motion.js';
import { getDifficulty, wipeAction } from '../combat/difficulty.js';

export class Game {
  constructor({ data, levels, canvas, root, flags, input, save, audio = null, allow2d = false }) {
    this.data = data.combat; this.levels = levels; this.root = root; this.flags = flags; this.input = input; this.save = save; this.audio = audio;
    this.bless = new BlessingState(this.data.blessings); this.awakening = false; this.briefingOn = false; this.blessingOpen = false; this.result = null;
    this.stageIds = STAGES;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: (globalThis.devicePixelRatio || 1) < 1.5, powerPreference: 'high-performance' });
    } catch (error) {
      if (!allow2d) throw error;
      this.previewOnly2d = true;
      this.renderer = { setPixelRatio(){}, setSize(){}, render(){}, shadowMap:{}, info:{render:{calls:0}} };
    }
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COLORS.bg);
    this.scene.fog = new THREE.Fog(COLORS.bg, 30, 70);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 150);
    this.camRig = new CameraRig(this.camera);
    this.scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x3a3a44, 1.0));
    this.sun = new THREE.DirectionalLight(0xfff0dd, 1.6);
    this.sun.position.set(-8, 16, 6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 50;
    this.scene.add(this.sun, this.sun.target);
    this.fx = new Fx(this.scene, root.querySelector('#dmg-layer'), this.camera, flags.enemyArt, true); this.fx.reduce = () => this.reduceMotion;
    if (inkOn()) { this.fx.ink = new InkArts(this.scene, () => this.reduceMotion); this.fx.ink.threat = () => this.fx.tels.some((t) => !t.dead); this.fx.ink.open = (x, z) => this.canWalk(x, z, .2); }
    if (flags.numberArt) this.fx.numberArt = new NumberArt();
    this.projectiles = new Projectiles(this);
    this.pres = new Presentation(this.data.presentation, root, () => this.reduceMotion, audio);
    this.dev = { god: false };
    this.party = new Party(this);
    this.overdrive = new Overdrive(this);
    this.hud = new Hud(root, this);
    if (flags.foeOverlays) this.foeOverlays = new FoeOverlays(root.querySelector('#hud'));
    this.foes = []; this.stage = null; this.meter = 0; this.time = 0; this.trauma = 0; this.paused = false; this.phase = 'menu';
    this.slow = { t: 0, scale: 1 }; this.mods = { dmgMul: 1, dodgeMul: 1, speedMul: 1 }; this.dev = { god: false }; this.lastHit = null;
    this.stats = { frames: 0, drawCalls: 0, maxDrawCalls: 0 };
    this.resize(); addEventListener('resize', () => this.resize());
    this.last = 0; this.running = false;
    document.addEventListener('visibilitychange', () => { this.last = 0; });
  }

  get cityReview() { return this.flags.cityReview === '1' || (this.evaluating && this.flags.cityReview !== '0'); }
  get evaluating() { return !!(this.flags.dev || this.flags.quickPass); }
  get diff() { return getDifficulty(this.data.difficulty, this.save.data.settings.difficulty); }
  get reduceMotion() { return this.flags.reduce || this.save.data.settings.reduceMotion || matchMedia?.('(prefers-reduced-motion: reduce)').matches; }

  resize() {
    // Keep the portrait drawing buffer when a phone rotates mid-maze.
    if (this.phase === 'combat' && !this.kaijuOn && innerWidth > innerHeight && this.portraitMaze?.()) return;
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camRig.configure(w / h);
  }

  // ---------- 流程 ----------
  // Quick Pass can be entered in-place after the title screen has loaded.
  prepareTeamMotion() {
    if (!this.cityReview || this.footfalls) return;
    this.fx.team = this.fx.ultimates ??= new TeamMotion(this);
    this.pres.pairMotion = true;
    this.footfalls = new Footfalls(this.audio);
    this.root?.querySelector('#pad')?.classList.add('combat-arc');
  }

  warmParty() {
    const members = this.party.heroes.map(h => h.id);
    this.pres.warm(members); this.fx.ink?.warmCircles(members);
    this.pres.warmSpirits(members, this.data.resonance.bonds.list);
  }
  async dressHero(hero, stage) {
    const model = await heroArt(hero.def.model, stage.id);
    if (this.stage !== stage) return;
    enableHero(hero, model, this.cityReview || this.flags.artReview, this.flags.artReview);
    const art = hero.mesh.userData.artHero;
    if (!art || !model) return;
    lightHero(art, this.fx.ultimates.palette[hero.id]);
    if (art.mazeStyle) return;
    art.nativeScale ??= art.model.scale.clone();
    art.model.scale.copy(art.nativeScale).multiplyScalar(stage.tides || stage.id.startsWith('1-') ? (this.flags.artReview ? 1.48 : 1.32) : 1.16);
  }
  /** A story ally joins the fight mid-stage. Returns the hero who stepped back, or null. */
  recruit(id) {
    const team = this.party.heroes.map(h => h.id);
    const seat = seatFor(this.save, this.data.heroes.heroes, team, id, this.stage.id);
    const out = seat && this.party.heroes[team.indexOf(seat)], hero = seat && this.party.join(id, seat);
    if (!hero) return null;
    this.hud.refreshParty(); this.warmParty();
    void this.dressHero(hero, this.stage);
    return out;
  }

  startStage(id, { briefing = true } = {}) {
    if (this.previewOnly2d) {
      this.hud.overlay(t('quick.mode'), t('quick.mazeGPU'), [[t('map.title'), () => {
        this.hud.closeOverlay();
        this.review?.toMap();
      }]]);
      return false;
    }
    delete this.root.dataset.clearedDuel;
    this.prepareTeamMotion();
    this.fx.ultimates ??= new TeamMotion(this);
    this.fx.team = this.fx.ultimates;
    if (briefing) this.storySeen = null; // 從選單重新進關才重播關卡中的劇情卡；全滅重來不重播
    this.cleanup();
    this.footfalls?.preload();
    if (this.party.selectTeam(id)) this.hud.refreshParty();
    this.foeOverlays?.warm(); this.fx.warm();
    this.warmParty();
    this.stage = new Stage(this, id);
    // QA starts ready to preview real ultimates; never grant resonance in the campaign.
    this.meter = this.evaluating ? this.data.resonance.meter.max : 0;
    this.mods = { dmgMul: 1, dodgeMul: 1, speedMul: 1 }; this.lastHit = null;
    this.bless.clear(); this.overdrive.reset(); this.awakening = false; this.result = null;
    const s = this.stage.startPos;
    this.party.reset(s.x, s.z); this.camRig.setBoss(false); this.camRig.snap(s.x, s.z);
    const liveStage = this.stage;
    for (const hero of this.party.heroes) enableHero(hero, null);
    if (liveStage.tides || id === '1-1' || id === '1-2' || id === '6-1') {
      for (const hero of this.party.heroes) this.dressHero(hero, liveStage);
      if (!liveStage.tides && id !== '6-1') levelArt(id).then(bundle => { if (this.stage === liveStage) liveStage.installArt(bundle); });
    }
    this.closeOpening?.();
    this.root.querySelector('#title').hidden = true;
    this.root.querySelector('#worldmap').hidden = true;
    this.root.querySelector('#menu').hidden = true;
    this.input.reset(); this.phase = 'combat';
    this.hud.bossBar(null);
    this.hud.closeOverlay();
    this.audio?.play('sfx_ui_confirm'); this.audio?.preloadStage();
    if (this.cityReview) this.audio?.preload(this.audio.catalog.mazeSfx.map(s => s.id));
    this.hasPlayed = true;
    this.updateMusic();
    if (briefing) this.briefing(true);
    this.start();
  }

  /** 上次停在決戰的關卡：架好場地並還原統計，跳過迷宮。resumeDuel() 在載入畫面關閉後才開打。 */
  prepareDuel(id) {
    this.startStage(id, { briefing: false });
    const st = this.stage, saved = this.save.duel(id).stats ?? {};
    Object.assign(st, { resumed: true, bossDead: true, time: saved.time ?? 0, kills: saved.kills ?? 0,
      shards: Array(saved.shards ?? 0).fill('saved'), blessings: Array(saved.bless ?? 0).fill('saved'),
      awakenedBossId: st.map.byId[st.map.goal].boss.id });
    this.storySeen = null; this.paused = true;
    this.root.dataset.clearedDuel = id;
  }
  resumeDuel() { this.stage?.complete(); }

  // 1-2 的喚醒劇情直接進決戰。失敗可在決戰內再戰，離開不當作獲勝。
  async cityShowdown(stage, result) {
    this.pres?.resetCutIns?.();
    const current = () => this.stage === stage;
    this.save.reachDuel(stage.id, stage.endStats());
    const skippable = this.flags.dev || this.flags.quickPass;
    this.paused = true;
    this.storyOn = true;
    this.input.reset();
    const exit = outcome => {
      if (!current()) return;
      this.storyOn = false;
      this.input.reset();
      if (outcome === 'win' || (outcome === 'skip' && skippable)) {
        this.finishDuel(stage, result);
      } else this.toMenu();
    };
    try {
      const { startKaiju } = await import('../kaiju/index.js');
      const duel = { '2-2': 2, '3-2': 3, '4-2': 4, '5-2': 5 }[stage.id] ?? 1;
      if (current()) await startKaiju(this, duel, {
        intro: duel === 1 && !stage.resumed, kept: !!this.save.duel(stage.id).ready, skippable, difficulty: this.save.settings.difficulty,
        canStart: current, onExit: exit,
      });
    } catch (error) {
      if (!current()) return;
      console.error(error);
      this.storyOn = false;
      this.hud.overlay(t('err.kaijuLoad'), '', [
        [t('btn.retry'), () => this.cityShowdown(stage, result)],
        [t('btn.menu'), () => this.toMenu()],
      ]);
    }
  }

  finishDuel(stage, result) {
    // Cover the retired arena before the first post-battle shot decodes.
    this.root.dataset.clearedDuel = stage.id;
    const finish = () => {
      if (this.stage !== stage) return;
      result(); // Snapshot stats and the next destination before releasing the maze.
      this.cleanup();
      this.phase = 'result';
    };
    // The lanterns are the last thing the main story shows, after supper and before the result.
    const last = stage.id !== '5-2' ? finish : () => void import('../ui/ending.js').then(({ showLanternEnding }) => this.stage === stage && showLanternEnding(this))
      .catch(err => console.warn('Ending playback failed', err)).finally(finish);
    if (this.flags.director || stage.id === '2-2' || stage.id === '4-2' || stage.id === '5-2') stage.beat('after_duel', last);
    else if (stage.id === '3-2') stage.beat(['boss_fight', 'boss_end', 'after_boss'], finish);
    else finish();
  }

  briefing(on) {
    if (!on) return;
    this.briefingOn = true;
    this.hud.showBrief(this.stage);
  }

  cleanup() {
    this.pres?.resetCutIns?.();
    this.footfalls?.reset();
    this.foeOverlays?.clear();
    if (this.flags.bossBanner) this.hud.bossBar(null);
    for (const f of this.foes) { if (!f.dead) { f.dead = true; this.scene.remove(f.mesh); } }
    this.foes.length = 0; this.projectiles.clear(); this.fx.clear();
    this.stage?.dispose(); this.stage = null; this.audio?.ambient([]);
  }

  toMenu() { delete this.root.dataset.clearedDuel; this.cleanup(); this.phase = 'menu'; this.hud.closeOverlay(); this.root.querySelector('#menu').hidden = false; this.root.dispatchEvent(new Event('menu')); }
  nextStageId() { return this.stageIds[this.stageIds.indexOf(this.stage.id) + 1] ?? null; }

  // ---------- 服務 ----------
  /** 全滅後依難度的 wipeRule 重來。 */
  retryAfterWipe() {
    const st = this.stage, a = wipeAction(this.diff, st);
    if (a === 'stage') { this.startStage(st.id, { briefing: false }); return; }
    this.hud.closeOverlay();
    st.respawnAt(a === 'room' && st.lastFight ? st.lastFight : st.checkpoint);
    this.input.reset(); this.phase = 'combat'; this.result = null;
  }

  canWalk(x, z, r, who) { return this.stage ? this.stage.canWalk(x, z, r, who) : true; }
  nearestFoe(x, z, range) {
    let best = null, bd = range;
    for (const f of this.foes) { if (f.dead || f.down || f.def.isProp) continue; const d = Math.hypot(f.x - x, f.z - z) - f.radius; if (d < bd) { bd = d; best = f; } }
    return best ?? (this.foes.find((f) => !f.dead && f.def.isProp && Math.hypot(f.x - x, f.z - z) - f.radius < range) ?? null);
  }
  damageHero(dmg, o) { return this.party.hurt(dmg, o); }
  /** 共鳴值增加（吃難度倍率；raw＝固定量）。滿值後多出的部分換成失控度。 */
  addMeter(n, raw = false) {
    if (this.party.form?.on) { if (raw) this.party.form.bank += n; return; } // 變身中共鳴值條用來倒數
    if (this.evaluating) { this.meter = this.data.resonance.meter.max; return; }
    const max = this.data.resonance.meter.max, v = this.meter + n * (raw ? 1 : this.diff.resonanceGainMul);
    this.meter = Math.min(max, v);
    if (v > max) this.overdrive.overflow(v - max);
  }
  addHitstop(s) { this.pres.hitstop = Math.max(this.pres.hitstop, Math.min(s, 0.2)); }
  slowmo(sec, scale) { this.slow = { t: sec, scale }; }
  shake(a) { this.trauma = Math.min(1, this.trauma + a * (this.reduceMotion ? 0.3 : 1)); }
  onFoeDead(f) { this.stage?.onFoeDead(f); }
  applyBlessing(c) { this.bless.pick(c); this.party.bf.refresh(); this.audio?.play('sfx_pickup_blessing'); }
  toScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.camera); return { sx: v.x * 0.5 + 0.5, sy: -v.y * 0.5 + 0.5 }; }
  /** 命中火花（貼圖 fx_manga_hit_spark）：受 presentation.json global.hitSpark 的上限約束。 */
  spark(target, priority = 'normal', hero = null) { if (!target) return; const p = this.toScreen(target.x, (target.def?.height ?? target.height ?? 1.5) * 0.6, target.z); this.pres.hitSpark(p.sx, p.sy, priority, hero); }
  ono(id, target, priority, source) {
    if (!id || !target) return;
    const p = this.toScreen(target.x, (target.def?.height ?? target.height ?? 1.5) + 0.5, target.z);
    let art;
    if (this.cityReview || ['en','ja'].includes(globalThis.document?.documentElement?.lang)) {
      const avoid = [];
      for (const actor of [this.party.active, this.stage?.boss]) {
        if (!actor || actor.dead) continue;
        const {sx,sy} = this.toScreen(actor.x,1,actor.z);
        const r = actor === this.party.active ? 32 : 54;
        avoid.push({left:sx*innerWidth-r,right:sx*innerWidth+r,top:sy*innerHeight-r,bottom:sy*innerHeight+r});
      }
      for (const tel of this.fx.tels) {
        if (tel.dead) continue;
        const bounds = new THREE.Box3().setFromObject(tel.base);
        const lo = this.toScreen(bounds.min.x,0,bounds.min.z), hi = this.toScreen(bounds.max.x,0,bounds.max.z);
        avoid.push({left:lo.sx*innerWidth,right:hi.sx*innerWidth,top:lo.sy*innerHeight,bottom:hi.sy*innerHeight});
      }
      art = { hero:source?.id ?? (target === this.party.active ? target.id : undefined), avoid };
    }
    this.pres.onomatopoeia(id, p.sx, p.sy, priority, art);
  }

  // ---------- 主迴圈 ----------
  start() { if (this.running) return; this.running = true; requestAnimationFrame((t) => this.frame(t)); }

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const real = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0; this.last = now;
    if (this.footfalls && (this.orientationBlocked || this.paused || this.phase !== 'combat' || this.kaijuOn || this.storyOn ||
        this.pres.cutActive || this.stage?.done || !this.audio?.canSound)) this.footfalls.interrupt();
    // Advance only the wall clock while rotated. Leave manual pause, cut-ins,
    // cooldowns, and the two-second combo window exactly where they were.
    if (this.kaijuOn || (this.orientationBlocked && this.phase === 'combat')) {
      this.input.endFrame(true);
      return;
    }
    this.pres.update(real);
    if (!this.openingActive && !this.encounterOn) this.updateMusic();
    // 大招定格期間保留最後一幀，避免重畫靜止的 3D 場景擠掉動畫影格。
    if (this.pres.cutActive && this.pres.cutEl?.dataset.ult) {
      this.input.endFrame(false);
      return;
    }
    let stepped = false;
    if (this.phase === 'combat' && this.stage) {
      let dt = real;
      if (this.paused || this.pres.cutActive) dt = 0;
      else if (this.pres.hitstop > 0) { this.pres.hitstop -= real; dt = 0; if (this.cityReview) this.fx.advanceTrails(real * .48, true); this.fx.ink?.update(real * .4); }
      else if (this.slow.t > 0) { this.slow.t -= real; dt = real * this.slow.scale; }
      if (dt > 0) { this.step(dt); stepped = true; }
      const h = this.party.active;
      this.camRig.update(real, h, { x: h.vx, z: h.vz }, this.trauma, this.time, this.fx.ultimates?.pushIn);
      if(this.sun.userData.court)this.sun.position.set(h.x-10,16,h.z-11);
      else this.sun.position.set(h.x - 8, 16, h.z + 6);
      this.sun.target.position.set(h.x, 0, h.z);
      this.hud.update(real);
      this.foeOverlays?.draw(this.foes, this.camera, this.party.targetLock.target, h);
      this.stage?.scenery?.updateView?.(this.camera);
      this.stage?.battleView?.(this.camera);
      this.renderer.render(this.scene, this.camera);
      this.stats.frames++; this.stats.drawCalls = this.renderer.info.render.calls; this.stats.maxDrawCalls = Math.max(this.stats.maxDrawCalls, this.stats.drawCalls);
    }
    this.input.endFrame(stepped || this.phase !== 'combat');
  }

  updateMusic() {
    const a = this.audio, s = this.stage; if (!a || this.kaijuOn) return;
    if (this.phase === 'result') return a.stageMusic('bgm_win', null);
    const r = s?.activeRoom;
    a.stageMusic(musicFor({ phase: this.phase, menuTrack: this.menuTrack ?? null, returned: !!this.hasPlayed, stageId: s?.id, bellPuzzle: s?.bellPuzzle, roomType: r?.type, fighting: !!s?.sealed, bossId: s?.boss?.def.id, awakening: this.awakening, result: s?.done ? this.result : null }), this.phase === 'combat' && !s?.done ? s ?? null : null);
  }

  step(dt) {
    this.time += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    this.party.update(dt, this.input);
    this.overdrive.update(dt);
    for (const f of this.foes) f.update(dt);
    this.separate();
    this.projectiles.update(dt);
    if (this.cityReview) this.party.contact.flush(this);
    this.fx.ultimates?.update(this.party.active,dt);
    this.fx.update(dt, this.party.active);
    this.stage.update(dt);
    this.foes = this.foes.filter((f) => !f.dead);
  }

  separate() {
    const L = this.foes;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.dead || b.dead || a.def.isProp || b.def.isProp) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = (a.radius + b.radius) * 0.9;
      if (d < min && d > 0.001) { const p = (min - d) / 2 / d; a.moveBy(-dx * p * 0.5, -dz * p * 0.5); b.moveBy(dx * p * 0.5, dz * p * 0.5); }
    }
  }
}
