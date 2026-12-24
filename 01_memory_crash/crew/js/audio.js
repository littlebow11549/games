const A = '../assets/runtime/audio/';
const SCALE = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
const MUSIC = { map: 'memory_crash_bgm02_主選單', play: 'memory_crash_bgm01_一般關卡', hot: 'memory_crash_bgm03_高階關卡' };
let ctx, sfxOn = true, musicOn = true, track = null, want = null;
const songs = {};
export function configure(s) { sfxOn = s.sound; musicOn = s.music; if (!musicOn) track?.pause(); else if (want) music(want); }
export function unlock() { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); if (want && musicOn && (!track || track.paused)) music(want); }
function tone(freq, at = 0, len = .22, vol = .12, type = 'sine', to) {
  if (!sfxOn || !ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02);
}
const bell = (f, at, v = .1) => { tone(f, at, .32, v); tone(f * 2.76, at, .12, v * .35); };
export const sfx = {
  tap: () => tone(900, 0, .05, .05, 'triangle'),
  note: n => bell(SCALE[n % SCALE.length], 0, .14),
  pop: (n, step) => { for (let k = 0; k < Math.min(5, n); k++) bell(SCALE[Math.min(SCALE.length - 1, step + k)], k * .03, .08); },
  power: () => { tone(180, 0, .35, .16, 'sawtooth', 900); bell(1568, .1, .08); },
  boom: () => { tone(140, 0, .4, .28, 'square', 40); tone(70, 0, .5, .25, 'sine', 30); },
  chest: () => [784, 1046.5, 1318.5, 1568].forEach((f, k) => bell(f, k * .06, .11)),
  wrong: () => { tone(220, 0, .18, .14, 'square', 150); tone(160, .12, .22, .12, 'square', 100); },
  tick: () => tone(1200, 0, .04, .05, 'square'),
  frenzy: () => SCALE.forEach((f, k) => bell(f, k * .045, .09)),
  win: () => file('memory_crash_sfx04_過關'), lose: () => file('memory_crash_sfx01_失敗'),
};
const files = {};
function file(n) { if (!sfxOn) return; const a = files[n] ||= new Audio(`${A}sfx/${n}.mp3`); a.volume = .5; a.currentTime = 0; a.play().catch(() => {}); }
export function music(k) {
  want = k; if (!musicOn || document.hidden) return; const n = MUSIC[k];
  const a = songs[n] ||= Object.assign(new Audio(`${A}music/${n}.${new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'mp3'}`), { loop: true, volume: .28 });
  if (track && track !== a) track.pause(); track = a; a.play().catch(() => {});
}
export const hush = on => { if (on) track?.pause(); else if (want) music(want); };
