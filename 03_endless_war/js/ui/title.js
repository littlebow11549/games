// 主選單（開機第一個畫面）的 OP 背景。
// OP 影片交付後把 OP_VIDEO 填成 runtime 相對路徑（例如 'video/op.mp4'）並改 version.js 的 VERSION：
// 靜音循環播放（muted playsinline autoplay），poster 用標題主視覺。不在執行時探測檔案是否存在，避免每次開機多一個 404。
// 影片交付前：主視覺與 CG 緩慢推鏡＋交叉淡入輪播。減少動態時只放靜態標題主視覺；畫面隱藏、分頁在背景時停止。
export const OP_VIDEO = '';
export const OP_POSTER = 'bg/bg_title.webp';
export const OP_STILLS = ['bg/bg_title.webp', 'cg/cg01.webp', 'bg/keyart_1-2.webp', 'cg/cg02.webp', 'bg/keyart_2-1.webp', 'bg/keyart_2-2.webp',
  'bg/keyart_3-1.webp', 'bg/keyart_3-2.webp', 'bg/keyart_4-1.webp', 'bg/keyart_4-2.webp', 'bg/keyart_5-1.webp', 'bg/keyart_5-2.webp'];
export const OP_HOLD_MS = 4000;
const FADE_MS = 1200;

export function mountOp(host, { version, reduce = () => false, video = OP_VIDEO }) {
  const wrap = document.createElement('div'); wrap.className = 'op'; wrap.setAttribute('aria-hidden', 'true');
  host.insertBefore(wrap, host.firstChild);
  const url = (p) => `assets/runtime/${p}?v=${version}`;
  let running = false, timer = 0, idx = 0, seq = 0, vid = null, flip = false, useVideo = !!video;

  const still = () => {
    if (wrap.querySelector('img.op-still')) return;
    const img = document.createElement('img'); img.className = 'op-img op-still'; img.alt = ''; img.draggable = false; img.src = url(OP_POSTER);
    wrap.replaceChildren(img);
  };
  // 一張一張載入：下一張解碼完成才淡入，舊圖淡出後移除；同時只保留兩張，避免首屏一次抓 12 張大圖。
  const slide = () => {
    const my = ++seq, src = url(OP_STILLS[idx % OP_STILLS.length]);
    const img = document.createElement('img'); img.className = 'op-img'; img.alt = ''; img.draggable = false; img.src = src;
    if ((flip = !flip)) img.classList.add('alt');
    const ready = img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; });
    const next = () => { if (running && my === seq) timer = setTimeout(() => { idx++; slide(); }, OP_HOLD_MS); };
    ready.then(() => {
      if (!running || my !== seq) return;
      const olds = [...wrap.querySelectorAll('img')];
      wrap.appendChild(img);
      const a = img.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: wrap.childElementCount > 1 ? FADE_MS : 400, easing: 'ease-in-out', fill: 'both' });
      (a ? a.finished : Promise.resolve()).then(() => olds.forEach((o) => o.remove()), () => olds.forEach((o) => o.remove()));
      next();
    }, () => { if (my === seq) next(); });
  };
  const playVideo = () => {
    if (!vid) {
      vid = document.createElement('video'); vid.className = 'op-img op-video';
      vid.muted = true; vid.defaultMuted = true; vid.loop = true; vid.autoplay = true; vid.playsInline = true; vid.preload = 'auto';
      for (const a of ['muted', 'playsinline', 'autoplay', 'loop']) vid.setAttribute(a, '');
      vid.poster = url(OP_POSTER); vid.src = url(video);
      vid.addEventListener('error', () => { vid?.remove(); vid = null; useVideo = false; if (running) { running = false; start(); } }, { once: true });
    }
    if (vid.parentNode !== wrap) wrap.replaceChildren(vid);
    vid.play?.().catch(() => { /* 自動播放被擋：停在 poster */ });
  };
  const start = () => {
    if (running) return; running = true;
    if (reduce()) { wrap.classList.add('still'); if (useVideo) { if (vid) vid.pause(); wrap.replaceChildren(); } still(); return; }
    wrap.classList.remove('still');
    if (useVideo) { playVideo(); return; }
    wrap.querySelector('img.op-still')?.remove();
    wrap.classList.remove('paused'); slide();
  };
  const stop = () => {
    if (!running) return; running = false; clearTimeout(timer); seq++;
    vid?.pause(); wrap.classList.add('paused');
  };
  // 分頁切到背景時暫停，回來時若主選單仍顯示就續播
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (!host.hidden) start(); });
  return { start, stop, get running() { return running; }, get mode() { return reduce() ? 'still' : useVideo ? 'video' : 'slides'; } };
}
