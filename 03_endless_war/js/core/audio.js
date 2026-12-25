// 音訊：音效用 Web Audio buffer；音樂用 HTMLAudioElement 串流（經 MediaElementSource 接 bgmBus）。ID 與同播／優先級來自 data/audio-catalog.json。
// 缺檔策略 silent-no-error：catalog 狀態不是已交付的檔案「不請求」（不產生 404、不進載入預算）；
// 已交付但讀取或解碼失敗也只記一次缺檔、保持靜音。嘗試自動播放，瀏覽器阻擋時保留手勢重試。
// 切到背景分頁一律靜音並暫停；靜音開關存在 settings.muted。
// 與 data/audio-catalog.json 的 status 字串一致（測試會比對）；以 Unicode 跳脫寫出，避免程式碼出現中文字面字串。
export const PENDING = '\u7b49\u5f85\u5916\u90e8\u4ea4\u4ed8';
// catalog 的 hook 欄用「前搖」標記預警階段的音效。
const WINDUP = /\u524d\u6416/;
// #31 accompanies the bell and story. Only #33 owns the maze playback cursor.
export const MIRROR_TRACKS = Object.freeze({
  bell: 'bgm_z6-explore', maze: 'bgm_z6-combat', first: 'bgm_s-reveal', inverse: 'bgm_b6-dijiang',
  rescue: 'bgm_sky', transformed: 'bgm_bifang_dawn', finale: 'bgm_bifang_hymn',
});
const isMazeMusic = id => id === MIRROR_TRACKS.maze || (id !== MIRROR_TRACKS.bell && /^bgm_z[0-9]+-explore$/.test(id));
// Approved 2026-12-26: region/elite combat scoring is now standard; old remains an explicit fallback.
export const previewMusicEnabled = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).get('music') !== 'old';
const previewBattle = id => /^bgm_z[1-5]-combat$/.test(id ?? '') || id === 'bgm_elite';
const previewExplore = id => /^bgm_z[1-5]-explore$/.test(id ?? '');
const BOSS_TRACK = { 1: 'zhuyan', 2: 'xiangliu', 3: 'kui', 4: 'paoxiao', 5: 'zhulong', 6: 'dijiang' };

/** 同時播放數限制：同 ID 最多 maxVoices；總數最多 maxTotal。優先度數字越小越重要。 */
export class VoiceLimiter {
  constructor(maxTotal = 16) { this.max = maxTotal; this.voices = []; }
  prune(now) { this.voices = this.voices.filter((v) => v.until > now); }
  /** 回傳 { ok, voice, stolen[] }。滿了就搶走較不重要且最舊的聲音；全部都更重要就放棄新的。 */
  request({ id, priority, maxVoices, dur }, now) {
    this.prune(now);
    const stolen = [];
    const same = this.voices.filter((v) => v.id === id);
    if (same.length >= maxVoices) stolen.push(same.reduce((a, b) => (a.start <= b.start ? a : b)));
    const rest = this.voices.filter((v) => !stolen.includes(v));
    if (rest.length >= this.max) {
      const victim = rest.reduce((a, b) => (b.priority > a.priority || (b.priority === a.priority && b.start < a.start) ? b : a));
      if (victim.priority < priority) return { ok: false, voice: null, stolen: [] };
      stolen.push(victim);
    }
    this.voices = this.voices.filter((v) => !stolen.includes(v));
    const voice = { id, priority, start: now, until: now + dur, stop: null };
    this.voices.push(voice);
    return { ok: true, voice, stolen };
  }
}

// Only the visible stage picker previews these themes. Story and maze music have their own cues.
export function stageSelectMusic(stageId) {
  if (stageId === '1-1') return 'bgm_title';
  if (stageId === '6-1') return MIRROR_TRACKS.bell;
  const [zone, stage] = stageId.split('-');
  return stage === '1' ? `bgm_z${zone}-explore` : `bgm_b${zone}-${BOSS_TRACK[zone]}`;
}

/** 依關卡與狀態決定 BGM ID（純函式）。 */
export function musicFor({ phase = 'menu', menuTrack = null, returned = false, stageId = '1-1', bellPuzzle = false, roomType = null, fighting = false, bossId = null, result = null, awakening = false, preview = previewMusicEnabled() } = {}) {
  if (phase !== 'combat') return menuTrack ?? (returned ? 'bgm_base' : 'bgm_title');
  if (result) return result === 'win' ? 'bgm_win' : 'bgm_lose';
  if (stageId === '6-1') return bellPuzzle ? MIRROR_TRACKS.bell : MIRROR_TRACKS.maze;
  if (awakening) return 'bgm_s-humanity';
  const z = String(stageId)[0];
  if (roomType === 'boss' && fighting) {
    const n = /^beast0(\d)$/.exec(bossId ?? '');
    return n ? `bgm_b${n[1]}-${BOSS_TRACK[n[1]]}` : 'bgm_b0-miniboss';
  }
  if (roomType === 'rest') return 'bgm_rest';
  if (preview && fighting && /^[1-5]$/.test(z)) {
    if (roomType === 'elite') return 'bgm_elite';
    if (roomType) return 'bgm_z' + z + '-combat';
  }
  return `bgm_z${z}-explore`;
}

const defaultCtx = () => { const C = globalThis.AudioContext ?? globalThis.webkitAudioContext; return C ? new C() : null; };
const defaultEl = () => { const a = new Audio(); a.preload = 'none'; a.playsInline = true; a.setAttribute?.('playsinline', ''); return a; };
// 1 個樣本的空白 WAV：解鎖當下用它「祝福」每個 audio 元素，之後 iOS 才允許在非手勢中換曲播放。
const SILENT = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAA';
const defaultLoad = async (url) => { const r = await fetch(url); return r.ok ? r.arrayBuffer() : null; };

export class GameAudio {
  /** deps：catalog、settings（存檔的 settings 物件）、makeCtx、loadBuffer(url)、now()、base（檔案根路徑）。 */
  constructor({ catalog, settings, makeCtx = defaultCtx, makeEl = defaultEl, loadBuffer = defaultLoad, now = () => performance.now() / 1000, base = '', preview = previewMusicEnabled() } = {}) {
    this.previewMusic = preview; this.previewPending = null; this.previewLastSwitch = -Infinity;
    this.catalog = catalog ?? { sfx: [], music: [] }; this.settings = settings ?? {};
    this.makeCtx = makeCtx; this.makeEl = makeEl; this.rng = Math.random; this.decks = null; this.timer = null; this.loadBuffer = loadBuffer; this.now = now; this.base = base;
    this.sfx = new Map([...this.catalog.sfx, ...(this.catalog.cinematicSfx ?? []), ...(this.catalog.duelSfx ?? []), ...(this.catalog.mazeSfx ?? []), ...(this.catalog.movement ?? []), ...(this.catalog.storySfx ?? [])].filter(s => !s.archived).map((s) => [s.id, s]));
    // Decode each speaker independently so a missing take cannot shift the next voice into its place.
    for (const s of this.catalog.sfx) {
      for (const [voice, indices] of Object.entries(s.voiceSets ?? {})) {
        const id = s.id + ':' + voice;
        const runtimeVariants = indices.map(i => s.runtimeVariants[i]);
        this.sfx.set(id, { ...s, id, runtime:runtimeVariants[0], runtimeVariants });
      }
    }
    this.musicDefs = new Map(this.catalog.music.map((m) => [m.id, m]));
    this.refs = new Map();
    for (const s of this.catalog.sfx) for (const r of s.refs ?? []) { if (!this.refs.has(r)) this.refs.set(r, []); this.refs.get(r).push({ id: s.id, windup: WINDUP.test(`${s.hook} ${s.event}`) }); }
    this.limiter = new VoiceLimiter(16);
    this.lastCue = new Map();
    this.ctx = null; this.unlocked = false; this.hidden = false;
    this.buffers = new Map(); this.missing = new Set(); this.loading = new Map();
    this.wantMusic = null; this.curMusic = null; this.stageMusicSession = null; this.explorePosition = null; this.resumeExplore = false; this.wantAmbient = []; this.amb = new Map();
    this.stats = { requested: 0, played: 0, dropped: 0, silent: 0, unknown: 0, missingFiles: 0, fetches: 0 };
  }

  get muted() { return !!this.settings.muted; }
  get musicEnabled() { return this.settings.bgmVolume !== 0; }
  get canSound() { return !!(this.unlocked && this.ctx && !this.hidden && !this.muted && !this.scenePaused); }
  deliverable(e) { return !!e && !!e.runtime && e.status !== PENDING; }

  // ---------- 解鎖、靜音、背景分頁 ----------
  unlock() {
    if (this.unlocked) return;
    try { this.ctx = this.makeCtx(); } catch { return; }
    if (!this.ctx) return;
    this.unlocked = true;
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.connect(this.master);
    this.bgmBus = this.ctx.createGain(); this.bgmBus.connect(this.master);
    this.applyMaster();
    this.ctx.addEventListener?.('statechange', () => this.notifyPlayback());
    this.initDecks();
    this.preloadBoot();
    if (this.stageRequested) this.preloadStage();
    this.applyMusic(); this.applyAmbient();
  }
  bindUnlock(target = globalThis, ignore = () => false) {
    // A pointerdown can precede user activation on touchscreens. Retry on touchend
    // and on subsequent gestures if the OS interrupted the audio session.
    const go = (event) => { if (!ignore(event)) this.resumeFromInput(); };
    for (const e of ['pointerdown', 'touchend', 'keydown', 'click']) target.addEventListener(e, go, true);
  }
  tryAutoplay() {
    if (!this.hidden && !this.muted && this.musicEnabled) this.unlock();
    this.notifyPlayback();
  }
  resumeFromInput() {
    if (this.hidden || this.scenePaused) return;
    if (!this.unlocked) return this.unlock();
    if (this.muted) return;
    if (this.ctx.state !== 'running') this.ctx.resume?.()?.catch?.(() => {});
    for (const d of this.decks ?? []) {
      if (d.busy && d === this.curMusic?.deck && d.el.paused && !d.el.ended) this.playDeck(d);
      else if (!d.busy && d.el.src === SILENT && d.el.paused && !d.el.ended) d.el.play?.()?.catch?.(() => {});
    }
  }
  notifyPlayback() {
    const buttonNeeded = !this.hidden && !this.muted && !this.scenePaused && this.musicEnabled &&
      !!this.wantMusic && (!this.unlocked || this.ctx.state !== 'running' || this.curMusic?.deck.blocked);
    this.onBlocked?.(!!buttonNeeded);
  }
  playDeck(d) {
    if (this.scenePaused || this.hidden || this.muted || !this.musicEnabled) return;
    const id = d.id;
    const update = blocked => {
      if (!d.busy || d.id !== id) return;
      // A browser may fulfill a play request after the user paused.
      if (this.scenePaused || this.hidden || this.muted || !this.musicEnabled) {
        d.el.pause?.();
        return;
      }
      d.blocked = blocked;
      this.notifyPlayback();
    };
    d.el.play?.()?.then?.(() => update(false), err => {
      if (err?.name === 'NotAllowedError') update(true);
    });
  }
  bindVisibility(doc = globalThis.document) { this.hidden = !!doc?.hidden; doc?.addEventListener('visibilitychange', () => this.setHidden(!!doc.hidden)); }
  setHidden(h) { if (this.previewMusic) this.previewPending = null; this.hidden = h; this.applyMaster(); if (!h && !this.unlocked) this.tryAutoplay(); if (!h && this.canSound) this.applyMusic(); this.notifyPlayback(); }
  setMuted(m) { if (this.previewMusic) this.previewPending = null; this.settings.muted = !!m; this.applyMaster(); if (this.canSound) { this.preloadBoot(); if (this.stageRequested) this.preloadStage(); this.applyMusic(); } this.notifyPlayback(); }
  /** 音樂／音效音量（0～1）：寫入設定並立即套到對應 bus；存檔由呼叫端 flush。 */
  setMusicEnabled(enabled) {
    if (enabled === this.musicEnabled) return;
    const last = Number(this.settings.bgmLastVolume);
    this.setMusicVolume(enabled ? (last > 0 && last <= 1 ? last : 0.8) : 0);
    if (enabled) this.resumeFromInput(); // synchronous in the title button's trusted gesture
  }
  setMusicVolume(v) {
    if (this.previewMusic) this.previewPending = null;
    const was = this.settings.bgmVolume ?? 0.8;
    const next = Math.min(1, Math.max(0, +v || 0));
    if (next > 0 || was > 0) this.settings.bgmLastVolume = next > 0 ? next : was;
    this.settings.bgmVolume = next;
    this.syncMusicGain();
    if (next === 0) {
      this.rememberExplorePosition();
      this.clearMusicDecks(); // keep wantMusic so re-enabling knows which scene to play
    }
    else if (was === 0) this.applyMusic();
    this.onMusicVolume?.(next);
    this.notifyPlayback();
  }
  syncMusicGain() {
    if (this.bgmBus) this.bgmBus.gain.value = (this.settings.bgmVolume ?? 0.8) * Math.min(1, ...(this.musicDucks?.values() ?? []));
  }
  duckMusic(level) {
    const key = Symbol('scene duck'), ducks = this.musicDucks ??= new Map();
    ducks.set(key, Math.max(0, Math.min(1, level)));
    this.syncMusicGain();
    return () => { if (ducks.delete(key)) this.syncMusicGain(); };
  }
  async prepareFilmSound(id) {
    if (!this.canSound || !this.sfxBus) return false;
    return Boolean((await this.ensure(this.sfx.get(id)))?.[0]);
  }
  setSfxVolume(v) { this.settings.sfxVolume = Math.min(1, Math.max(0, +v || 0)); if (this.sfxBus) this.sfxBus.gain.value = this.settings.sfxVolume; }
  /** Freeze the current duel soundtrack without writing mute preferences or resetting the deck. */
  setScenePaused(paused) {
    if (paused === !!this.scenePaused) return;
    const now = this.now();
    if (this.previewMusic) this.previewPending = null;
    this.scenePaused = paused;
    if (paused) this.scenePausedAt = now;
    else {
      const delta = Math.max(0, now - this.scenePausedAt);
      for (const d of this.decks ?? []) if (d.fade) d.fade.t0 += delta;
    }
    this.applyMaster();
    if (!paused) { this.resumeFromInput(); this.applyMusic(); }
    this.notifyPlayback();
  }
  applyMaster() {
    if (!this.ctx) return;
    const off = this.muted || this.hidden || this.scenePaused;
    this.master.gain.value = off ? 0 : 1;
    this.sfxBus.gain.value = this.settings.sfxVolume ?? 0.9; this.syncMusicGain();
    if (off) this.ctx.suspend?.()?.catch?.(() => {}); else this.ctx.resume?.()?.catch?.(() => {});
    for (const d of this.decks ?? []) if (d.busy) { if (off) d.el.pause?.(); else this.playDeck(d); }
  }

  // ---------- 載入（缺檔靜音） ----------
  async ensure(e) {
    if (!this.deliverable(e) || this.missing.has(e.id) || !this.ctx) return null;
    if (this.buffers.has(e.id)) return this.buffers.get(e.id);
    if (!this.loading.has(e.id)) {
      this.loading.set(e.id, (async () => {
        try {
          this.stats.fetches++;
          const list = [];
          for (const u of e.runtimeVariants ?? [e.runtime]) {
            try { const raw = await this.loadBuffer(`${this.base}${u}`); if (raw) list.push(await this.ctx.decodeAudioData(raw)); } catch { /* 該變體缺檔，用其他變體 */ }
          }
          if (!list.length) throw new Error('missing');
          this.buffers.set(e.id, list); return list;
        } catch { this.missing.add(e.id); this.stats.missingFiles++; return null; }
      })());
    }
    return this.loading.get(e.id);
  }
  /** 解鎖後預先載入已交付的音效（缺檔不處理）。 */
  preload(ids) { for (const id of ids) { const e = this.sfx.get(id); if (this.ctx && e && this.canSound) this.ensure(e); } }
  /** 首屏（第一次觸控解鎖後）只載入介面音效；戰鬥音效由 preloadStage 在進關時載入。 */
  preloadBoot() { this.preload(this.catalog.sfx.filter((s) => !s.archived && s.category === '\u4ecb\u9762').map((s) => s.id)); }
  preloadStage() {
    this.stageRequested = true;
    const effects = this.catalog.sfx.filter(s => s.category !== '\u4ecb\u9762' && !s.loop);
    this.preload(effects.flatMap(s => s.voiceSets ? Object.keys(s.voiceSets).map(v => s.id + ':' + v) : [s.id]));
  }

  /** A silent video shares the same Web Audio session as the battle score. */
  bindFilmSound(video, id) {
    const e = this.sfx.get(id);
    let voice = null, epoch = 0, closed = false;
    const stop = () => {
      epoch++;
      if (voice) { try { voice.stop(); } catch {} voice.disconnect?.(); voice = null; }
    };
    const start = async () => {
      stop();
      const serial = epoch;
      if (closed || !this.canSound || !this.sfxBus || video.paused || video.ended) return;
      const buffer = (await this.ensure(e))?.[0];
      if (!buffer || closed || serial !== epoch || !this.canSound || video.paused || video.ended) return;
      const offset = video.currentTime;
      if (offset >= buffer.duration) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = video.playbackRate;
      src.connect(this.sfxBus);
      src.onended = () => { if (voice === src) { voice = null; src.disconnect?.(); } };
      voice = src;
      src.start(0, offset);
    };
    const on = [['playing', start], ['seeked', start], ['ratechange', start],
      ['pause', stop], ['waiting', stop], ['seeking', stop], ['ended', stop]];
    for (const [name, action] of on) video.addEventListener(name, action);
    return () => {
      closed = true; stop();
      for (const [name, action] of on) video.removeEventListener(name, action);
    };
  }

  // ---------- 音效 ----------
  // The first touch may be what unlocks Web Audio. Keep video.play() inside
  // that gesture and only defer the cue if the title sample is still decoding.
  async playStart() {
    const id = 'sfx_ui_start';
    if (!this.canSound) return false;
    if (!this.buffers.has(id)) {
      const at = this.now();
      if (!await this.ensure(this.sfx.get(id)) || this.now() - at > .65) return false;
    }
    return this.play(id);
  }
  stopEffect(id) {
    this.limiter.voices = this.limiter.voices.filter(v => {
      if (v.id !== id) return true;
      v.stop?.();
      return false;
    });
  }
  play(id, { pitch = 0, vol = 1, voice, offset = 0 } = {}) {
    if (voice) id += ':' + voice;
    this.stats.requested++;
    const e = this.sfx.get(id);
    if (!e) { this.stats.unknown++; return false; }
    if (!this.canSound) { this.stats.silent++; return false; }
    const list = this.buffers.get(id);
    if (!list) { this.ensure(e); this.stats.silent++; return false; }
    const now = this.now();
    if (e.minGapSec && now - (this.lastCue.get(id) ?? -Infinity) < e.minGapSec) {
      this.stats.dropped++;
      return false;
    }
    const buf = list[list.length > 1 ? Math.floor(this.rng() * list.length) : 0];
    const rate = 2 ** (pitch / 12);
    const r = this.limiter.request({ id, priority: e.priority, maxVoices: e.maxVoices, dur: (buf.duration - offset) / rate }, now);
    for (const s of r.stolen) s.stop?.();
    if (!r.ok) { this.stats.dropped++; return false; }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = vol; // 母檔已依分層響度製作，不再二次增益
    src.connect(g); g.connect(this.sfxBus); src.start(0, offset);
    if (e.minGapSec) this.lastCue.set(id, now);
    r.voice.stop = () => {
      try {
        if (id.startsWith('story_')) {
          const t = this.ctx.currentTime;
          g.gain.setTargetAtTime(0, t, .008);
          src.stop(t + .04);
        } else src.stop();
      } catch { /* already stopped */ }
    };
    this.stats.played++; (this.sfxLog ??= []).push(id); if (this.sfxLog.length > 200) this.sfxLog.shift();
    return true;
  }
  /** 依資料 ID（招式、敵人技）播放；stage 'windup'＝前搖，其餘＝施放／命中。 */
  playRef(ref, stage = 'strike') {
    const list = this.refs.get(ref); if (!list) return false;
    let any = false;
    for (const x of list) if ((stage === 'windup') === x.windup) any = this.play(x.id) || any;
    return any;
  }
  playOno(onoId) {
    const a = this.catalog.onomatopoeiaAccent ?? {};
    return this.play(a.sfx ?? 'sfx_pres_ono_accent', { pitch: a.pitchSemitones?.[onoId] ?? 0, vol: .45 });
  }

  // ---------- 音樂與環境循環 ----------
  music(id, { resumeExplore = false, introId } = {}) {
    this.resumeExplore = resumeExplore;
    if (id === this.wantMusic && !introId) return;
    this.wantMusic = id; this.applyMusic(introId);
  }
  /** A live stage owns one cursor; retries with a new Stage, menu and results discard it. */
  stageMusic(id, session) {
    if (this.previewMusic) {
      const sameStage = !!session && session === this.stageMusicSession;
      // The existing stage exposes the authored elite flag, not an elite room type.
      if (previewBattle(id) && session?.activeRoom?.elite) id = 'bgm_elite';
      if (previewBattle(id) && (!sameStage || !(previewBattle(this.wantMusic) || previewExplore(this.wantMusic))) && /^[1-5]-/.test(session?.id ?? ''))
        id = 'bgm_z' + session.id[0] + '-explore';
      const current = this.wantMusic;
      const candidate = (previewBattle(id) && (previewExplore(current) || previewBattle(current))) ||
        (previewExplore(id) && previewBattle(current));
      if (sameStage && candidate && id !== current) {
        if (!this.previewPending || this.previewPending.id !== id)
          this.previewPending = { id, since: this.now() };
        if (this.hidden || this.muted || this.scenePaused || !this.musicEnabled) {
          this.previewPending.since = this.now();
          return;
        }
        const t = this.now();
        const delay = previewBattle(id) ? 1 : 4;
        if (t - this.previewPending.since < delay || t - this.previewLastSwitch < 8) return;
        this.previewPending = null;
        this.previewLastSwitch = t;
        if (previewExplore(current)) this.rememberExplorePosition();
        this.music(id, { resumeExplore: previewExplore(id) });
        return;
      }
      this.previewPending = null;
      if (!sameStage) this.previewLastSwitch = -Infinity;
    }
    if (session !== this.stageMusicSession) {
      // A prestarted mirror maze can hand its live track to the first stage.
      const keepIntro = !this.stageMusicSession && id === MIRROR_TRACKS.maze;
      this.stageMusicSession = session;
      this.explorePosition = null;
      if (session && !keepIntro && this.curMusic?.want === id && isMazeMusic(id)) {
        // A different stage may use the same region track; its cursor starts fresh.
        for (const d of this.decks ?? []) if (d.busy && d.id === id) this.releaseDeck(d);
        this.curMusic = null;
        this.wantMusic = null;
      }
    } else if (session && id !== this.wantMusic && this.rememberExplorePosition()) {
      // Stop the exploration clock when entering a boss or rest room, not at the end of a fade.
      const previous = this.curMusic?.id;
      for (const d of this.decks ?? []) if (d.busy && d.id === previous) this.releaseDeck(d);
      this.curMusic = null;
    }
    this.music(id, { resumeExplore: !!session && isMazeMusic(id) });
  }
  rememberExplorePosition() {
    const cur = this.curMusic;
    if (!this.stageMusicSession || !this.resumeExplore || !cur?.deck.busy || !isMazeMusic(cur.id)) return false;
    const seconds = cur.deck.seek?.position ?? cur.deck.el.currentTime;
    if (!Number.isFinite(seconds) || seconds < 0) return false;
    this.explorePosition = { id: cur.want, seconds };
    return true;
  }
  releaseDeck(d) {
    d.seek?.dispose();
    d.fade = null; d.level = 0; d.busy = false; d.id = null;
    if (d.gain) d.gain.gain.value = 0;
    d.el.pause?.();
  }
  /** 影片自帶配樂：同一次點擊先清除所有串流牌組，不把標題曲淡出疊在片頭。 */
  stopMusicForVideo() {
    this.wantMusic = null;
    this.clearMusicDecks();
  }
  clearMusicDecks() {
    this.curMusic = null;
    for (const d of this.decks ?? []) this.releaseDeck(d);
  }
  /** 串流：3 個 HTMLAudioElement「牌組」輪流使用，經 MediaElementSource 接到 bgmBus；不解成整段 buffer。 */
  initDecks() {
    if (this.decks || !this.ctx) return;
    this.decks = [0, 1, 2].map(() => {
      const el = this.makeEl(), d = { el, gain: null, busy: false, id: null, fade: null };
      try { const src = this.ctx.createMediaElementSource(el); d.gain = this.ctx.createGain(); src.connect(d.gain); d.gain.connect(this.bgmBus); } catch { d.gain = null; }
      el.addEventListener?.('error', () => { if (d.busy && d.id) { this.missing.add(d.id); this.stats.missingFiles++; this.releaseDeck(d); if (this.curMusic?.deck === d) this.curMusic = null; } });
      try { el.src = SILENT; el.play?.()?.catch?.(() => {}); } catch { /* 無法祝福也不影響 */ }
      return d;
    });
  }
  async applyMusic(introId) {
    if (!this.ctx || !this.unlocked || !this.decks || !this.canSound || !this.musicEnabled) return;
    const id = this.wantMusic, cur = this.curMusic;
    if (cur && cur.want === id && !introId) return;
    const e = this.musicDefs.get(id);
    if (!this.deliverable(e) || this.missing.has(id)) { this.fadeOut(cur, 0.8); this.curMusic = null; return; }
    const intro = this.musicDefs.get(introId);
    const first = this.deliverable(intro) && !this.missing.has(intro.id) ? intro : e;
    const startAt = this.resumeExplore && this.explorePosition?.id === id ? this.explorePosition.seconds : 0;
    this.startTrack(first, id, { fade: first === e && !(e.hard) ? 1.0 : 0.4, startAt });
  }
  fadeOut(t, sec) { if (t?.deck) t.deck.fade = { from: t.deck.level ?? 1, to: 0, t0: this.now(), dur: sec }; }
  startTrack(def, want, { fade = 1.0, from = this.curMusic, startAt = 0 } = {}) {
    if (this.previewMusic) {
      // Retain only outgoing and incoming decks during rapid transitions.
      for (const old of this.decks) if (old.busy && old !== from?.deck) this.releaseDeck(old);
    }
    // 快速跳過簡報時地圖曲可能還未淡完。只保留本次交叉淡化的兩首。
    if (want === 'bgm_briefing' || from?.want === 'bgm_briefing') {
      for (const old of this.decks) {
        if (old.busy && old !== from?.deck && old.fade?.to === 0) this.releaseDeck(old);
      }
    }
    const d = this.decks.find((x) => !x.busy) ?? this.decks.reduce((a, b) => ((a.fade && !b.fade) || (a.fade && b.fade && a.fade.t0 < b.fade.t0) ? a : b));
    this.fadeOut(from, fade);
    d.busy = true; d.id = def.id; d.level = 0; d.fade = { from: 0, to: 1, t0: this.now(), dur: fade };
    if (d.gain) d.gain.gain.value = 0;
    const el = d.el;
    d.seek?.dispose();
    el.src = `${this.base}${def.runtime}`; el.loop = false;
    if (startAt > 0 && el.readyState === 0) {
      // Some mobile engines reject pre-metadata seeks. Retry on this load only.
      const seek = { position: startAt, dispose: () => {
        el.removeEventListener?.('loadedmetadata', restore);
        if (d.seek === seek) d.seek = null;
      } };
      const restore = () => {
        if (d.seek !== seek) return;
        seek.dispose();
        try { el.currentTime = startAt; } catch { /* unseekable stream */ }
      };
      d.seek = seek;
      el.addEventListener?.('loadedmetadata', restore, { once: true });
    }
    try { el.currentTime = startAt; } catch { /* 恢復點將在 metadata 載入後再設定 */ }
    d.blocked = false;
    this.playDeck(d);
    this.curMusic = { id: def.id, want, deck: d, def };
    this.startTicker();
  }
  startTicker() { if (!this.timer && typeof setInterval === 'function') { this.timer = setInterval(() => this.tick(), 100); this.timer.unref?.(); } }
  /** 淡入淡出、尾段交叉淡化重播、一次性曲目接下一首。 */
  tick() {
    if (this.scenePaused) return;
    const t = this.now();
    for (const d of this.decks ?? []) {
      if (!d.busy || !d.fade) continue;
      const k = Math.min(1, (t - d.fade.t0) / Math.max(d.fade.dur, 0.01));
      // 等功率曲線：交叉淡化時兩首能量和不掉。
      d.level = d.fade.to >= d.fade.from ? Math.sin(k * Math.PI / 2) * (d.fade.to - d.fade.from) + d.fade.from : Math.cos(k * Math.PI / 2) * d.fade.from;
      if (d.gain) d.gain.gain.value = d.level;
      if (k >= 1) { if (d.fade.to === 0) this.releaseDeck(d); d.fade = null; }
    }
    const c = this.curMusic; if (!c || c.done || !c.deck.busy || this.hidden || this.muted) return;
    const el = c.deck.el, dur = el.duration, pos = el.currentTime, lp = c.def.loop ?? {};
    if (!Number.isFinite(dur) || dur <= 0) return;
    if (c.id !== c.want || c.def.next) {
      if (el.ended || pos >= dur - 0.05) {
        const nx = this.musicDefs.get(c.def.next ?? c.want);
        if (this.wantMusic === c.want && this.deliverable(nx) && !this.missing.has(nx.id)) this.startTrack(nx, c.want, { fade: 0.2 }); else c.deck.fade = { from: c.deck.level ?? 1, to: 0, t0: t, dur: 0.05 };
        if (this.wantMusic !== c.want || !this.deliverable(nx)) this.curMusic = null;
      }
    } else if (lp.mode === 'xfade' && dur - pos <= (lp.xfadeSec ?? 2.5) + 0.05) {
      this.startTrack(c.def, c.want, { fade: lp.xfadeSec ?? 2.5 });
    } else if (lp.mode !== 'xfade' && (el.ended || pos >= dur - 0.05)) { c.deck.fade = { from: c.deck.level ?? 1, to: 0, t0: t, dur: 0.05 }; this.curMusic = { ...c, done: true }; }
  }
  ambient(ids) { this.wantAmbient = ids ?? []; this.applyAmbient(); }
  async applyAmbient() {
    if (!this.ctx || !this.unlocked) return;
    for (const [id, a] of this.amb) if (!this.wantAmbient.includes(id)) { a.stop(); this.amb.delete(id); }
    for (const id of this.wantAmbient) {
      if (this.amb.has(id)) continue;
      const e = this.sfx.get(id), list = e && await this.ensure(e), buf = list?.[0];
      if (!buf || !this.wantAmbient.includes(id) || this.amb.has(id)) continue;
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 1; src.connect(g); g.connect(this.sfxBus); src.start();
      this.amb.set(id, { stop: () => { try { src.stop(); } catch { /* 已停 */ } } });
    }
  }
}
