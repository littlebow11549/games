// 音訊：Web Audio。ID 與同播／優先級來自 data/audio-catalog.json。
// 缺檔策略 silent-no-error：catalog 狀態不是已交付的檔案「不請求」（不產生 404、不進載入預算）；
// 已交付但讀取或解碼失敗也只記一次缺檔、保持靜音。自動播放解鎖：第一次使用者手勢才建立 AudioContext。
// 切到背景分頁一律靜音並暫停；靜音開關存在 settings.muted。
// 與 data/audio-catalog.json 的 status 字串一致（測試會比對）；以 Unicode 跳脫寫出，避免程式碼出現中文字面字串。
export const PENDING = '\u7b49\u5f85\u5916\u90e8\u4ea4\u4ed8';
// catalog 的 hook 欄用「前搖」標記預警階段的音效。
const WINDUP = /\u524d\u6416/;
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

/** 依關卡與狀態決定 BGM ID（純函式）。 */
export function musicFor({ phase = 'menu', stageId = '1-1', roomType = null, fighting = false, bossId = null, briefing = false, result = null, awakening = false } = {}) {
  if (phase !== 'combat') return 'bgm_base';
  if (result) return result === 'win' ? 'bgm_win' : 'bgm_lose';
  if (briefing) return 'bgm_briefing';
  if (awakening) return 'bgm_s-humanity';
  const z = String(stageId)[0];
  if (roomType === 'boss' && fighting) {
    const n = /^beast0(\d)$/.exec(bossId ?? '');
    return n ? `bgm_b${n[1]}-${BOSS_TRACK[n[1]]}` : 'bgm_b0-miniboss';
  }
  if (roomType === 'rest') return 'bgm_rest';
  return fighting ? `bgm_z${z}-combat` : `bgm_z${z}-explore`;
}

const defaultCtx = () => { const C = globalThis.AudioContext ?? globalThis.webkitAudioContext; return C ? new C() : null; };
const defaultLoad = async (url) => { const r = await fetch(url); return r.ok ? r.arrayBuffer() : null; };

export class GameAudio {
  /** deps：catalog、settings（存檔的 settings 物件）、makeCtx、loadBuffer(url)、now()、base（檔案根路徑）。 */
  constructor({ catalog, settings, makeCtx = defaultCtx, loadBuffer = defaultLoad, now = () => performance.now() / 1000, base = '' } = {}) {
    this.catalog = catalog ?? { sfx: [], music: [] }; this.settings = settings ?? {};
    this.makeCtx = makeCtx; this.loadBuffer = loadBuffer; this.now = now; this.base = base;
    this.sfx = new Map(this.catalog.sfx.map((s) => [s.id, s]));
    this.musicDefs = new Map(this.catalog.music.map((m) => [m.id, m]));
    this.refs = new Map();
    for (const s of this.catalog.sfx) for (const r of s.refs ?? []) { if (!this.refs.has(r)) this.refs.set(r, []); this.refs.get(r).push({ id: s.id, windup: WINDUP.test(`${s.hook} ${s.event}`) }); }
    this.limiter = new VoiceLimiter(16);
    this.ctx = null; this.unlocked = false; this.hidden = false;
    this.buffers = new Map(); this.missing = new Set(); this.loading = new Map();
    this.wantMusic = null; this.curMusic = null; this.wantAmbient = []; this.amb = new Map();
    this.stats = { requested: 0, played: 0, dropped: 0, silent: 0, unknown: 0, missingFiles: 0, fetches: 0 };
  }

  get muted() { return !!this.settings.muted; }
  get canSound() { return !!(this.unlocked && this.ctx && !this.hidden && !this.muted); }
  deliverable(e) { return !!e && !!e.runtime && e.status !== PENDING; }

  // ---------- 解鎖、靜音、背景分頁 ----------
  unlock() {
    if (this.unlocked) return;
    this.ctx = this.makeCtx();
    if (!this.ctx) return;
    this.unlocked = true;
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.connect(this.master);
    this.bgmBus = this.ctx.createGain(); this.bgmBus.connect(this.master);
    this.applyMaster();
    this.ctx.resume?.();
    this.applyMusic(); this.applyAmbient();
  }
  bindUnlock(target = globalThis) {
    const go = () => { this.unlock(); for (const e of ['pointerdown', 'keydown', 'touchend']) target.removeEventListener(e, go, true); };
    for (const e of ['pointerdown', 'keydown', 'touchend']) target.addEventListener(e, go, true);
  }
  bindVisibility(doc = globalThis.document) { doc?.addEventListener('visibilitychange', () => this.setHidden(!!doc.hidden)); }
  setHidden(h) { this.hidden = h; this.applyMaster(); }
  setMuted(m) { this.settings.muted = !!m; this.applyMaster(); }
  applyMaster() {
    if (!this.ctx) return;
    const off = this.muted || this.hidden;
    this.master.gain.value = off ? 0 : 1;
    this.sfxBus.gain.value = this.settings.sfxVolume ?? 0.9; this.bgmBus.gain.value = this.settings.bgmVolume ?? 0.8;
    if (off) this.ctx.suspend?.(); else this.ctx.resume?.();
  }

  // ---------- 載入（缺檔靜音） ----------
  async ensure(e) {
    if (!this.deliverable(e) || this.missing.has(e.id)) return null;
    if (this.buffers.has(e.id)) return this.buffers.get(e.id);
    if (!this.loading.has(e.id)) {
      this.loading.set(e.id, (async () => {
        try {
          this.stats.fetches++;
          const raw = await this.loadBuffer(`${this.base}${e.runtime}`);
          if (!raw) throw new Error('missing');
          const buf = await this.ctx.decodeAudioData(raw);
          this.buffers.set(e.id, buf); return buf;
        } catch { this.missing.add(e.id); this.stats.missingFiles++; return null; }
      })());
    }
    return this.loading.get(e.id);
  }
  /** 解鎖後預先載入已交付的音效（缺檔不處理）。 */
  preload(ids) { for (const id of ids) { const e = this.sfx.get(id); if (this.ctx && e) this.ensure(e); } }

  // ---------- 音效 ----------
  play(id, { pitch = 0, vol = 1 } = {}) {
    this.stats.requested++;
    const e = this.sfx.get(id);
    if (!e) { this.stats.unknown++; return false; }
    if (!this.canSound) { this.stats.silent++; return false; }
    const buf = this.buffers.get(id);
    if (!buf) { this.ensure(e); this.stats.silent++; return false; }
    const rate = 2 ** (pitch / 12);
    const r = this.limiter.request({ id, priority: e.priority, maxVoices: e.maxVoices, dur: buf.duration / rate }, this.now());
    for (const s of r.stolen) s.stop?.();
    if (!r.ok) { this.stats.dropped++; return false; }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = vol * 10 ** ((e.lufs + 16) / 20);
    src.connect(g); g.connect(this.sfxBus); src.start();
    r.voice.stop = () => { try { src.stop(); } catch { /* 已結束 */ } };
    this.stats.played++;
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
    return this.play(a.sfx ?? 'sfx_pres_ono_accent', { pitch: a.pitchSemitones?.[onoId] ?? 0 });
  }

  // ---------- 音樂與環境循環 ----------
  music(id) { if (id === this.wantMusic) return; this.wantMusic = id; this.applyMusic(); }
  async applyMusic() {
    if (!this.ctx || !this.unlocked) return;
    const id = this.wantMusic;
    if (this.curMusic?.id === id) return;
    this.curMusic?.fade?.(); this.curMusic = null;
    const e = this.musicDefs.get(id);
    const buf = e && await this.ensure(e);
    if (!buf || this.wantMusic !== id || !this.ctx) return;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = e.loop ?? {}; if (Number.isFinite(lp.startSec) && Number.isFinite(lp.endSec)) { src.loopStart = lp.startSec; src.loopEnd = lp.endSec; }
    const g = this.ctx.createGain(); g.gain.value = 1; src.connect(g); g.connect(this.bgmBus); src.start();
    this.curMusic = { id, fade: () => { try { g.gain.value = 0; src.stop(this.ctx.currentTime + 0.6); } catch { /* 已停 */ } } };
  }
  ambient(ids) { this.wantAmbient = ids ?? []; this.applyAmbient(); }
  async applyAmbient() {
    if (!this.ctx || !this.unlocked) return;
    for (const [id, a] of this.amb) if (!this.wantAmbient.includes(id)) { a.stop(); this.amb.delete(id); }
    for (const id of this.wantAmbient) {
      if (this.amb.has(id)) continue;
      const e = this.sfx.get(id), buf = e && await this.ensure(e);
      if (!buf || !this.wantAmbient.includes(id) || this.amb.has(id)) continue;
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 10 ** ((e.lufs + 16) / 20); src.connect(g); g.connect(this.sfxBus); src.start();
      this.amb.set(id, { stop: () => { try { src.stop(); } catch { /* 已停 */ } } });
    }
  }
}
