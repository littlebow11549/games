// 標題畫面氣氛火星。三層：遠處細點（慢、暗、閃爍）、中景火星（亮芯＋漸細軌跡）、近景失焦光斑（大、極淡）。
// 由下半部升起，受氣流擺動並略向右飄；選單隱藏、分頁在背景或減少動態時停止繪製。
export const EMBERS_ON = false;
export function startEmbers(host, { reduce = () => false } = {}) {
  if (!EMBERS_ON) return () => {}; // 使用者 2026-12-11 要求先移除火光；保留程式以便日後換成美術版
  const cv = document.createElement('canvas'); cv.className = 'embers'; cv.setAttribute('aria-hidden', 'true');
  host.insertBefore(cv, host.firstChild);
  // 圖層順序：背景圖 → 暗部漸層（::before）→ 火星 → 選單內容。簡報面板本身不再自帶底色，暗部改由 ::before 提供。
  if (!document.getElementById('embers-css')) {
    const st = document.createElement('style'); st.id = 'embers-css';
    st.textContent = '#menu::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(#0d141c00 38%,#0d141ccc 56%,#0d141cf5 74%)}'
      + '#menu .embers{z-index:1!important}#menu>:not(.embers){position:relative;z-index:2}#menu>.logo,#menu>#menu-gear{position:absolute}#menu .brief{background:none!important}';
    document.head.appendChild(st);
  }
  const ctx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, raf = 0, last = 0, T = 0;
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  const LAYERS = [
    { n: 46, r: [0.9, 1.6], v: [14, 30], a: 0.95, trail: 0, blur: 0 },
    { n: 44, r: [1.8, 3.2], v: [40, 90], a: 1, trail: 10, blur: 0 },
    { n: 8, r: [10, 20], v: [10, 22], a: 0.3, trail: 0, blur: 1 },
  ];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const spawn = (p, L, fresh) => {
    p.L = L; p.x = Math.random() * W; p.y = fresh ? rnd(H * 0.15, H) : rnd(H * 0.7, H * 1.05);
    p.r = rnd(...L.r); p.v = rnd(...L.v); p.ph = Math.random() * 6.28; p.f = rnd(0.6, 1.6);
    p.life = fresh ? Math.random() * 3 : 0; p.max = rnd(2.6, 5.5); p.hue = rnd(16, 40); p.h = []; return p;
  };
  const ps = [];
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    host.classList.toggle('still', !!reduce());
    if (host.hidden || document.hidden || reduce()) { if (last) { ctx.clearRect(0, 0, cv.width, cv.height); last = 0; } return; }
    if (cv.clientWidth !== W || cv.clientHeight !== H) resize();
    if (!ps.length) for (const L of LAYERS) for (let i = 0; i < L.n; i++) ps.push(spawn({}, L, true));
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; T += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
    for (const p of ps) {
      p.life += dt;
      const k = p.life / p.max;
      if (k >= 1 || p.y < -30) { spawn(p, p.L, false); continue; }
      // 氣流：兩個頻率的正弦疊加，越往上擺幅越大，整體略向右飄
      const sway = Math.sin(p.y * 0.012 + T * 0.9 + p.ph) * 18 + Math.sin(T * 2.3 + p.ph * 2) * 5;
      p.y -= p.v * dt; p.x += (8 + sway * 1.4) * dt * (0.4 + p.L.v[0] / 40);
      const fade = Math.min(1, k * 6) * Math.pow(1 - k, 1.4);
      const flick = 0.78 + 0.22 * Math.sin(T * 11 * p.f + p.ph) * Math.sin(T * 7.3 + p.ph * 3);
      const a = p.L.a * fade * flick;
      if (p.L.trail) {
        p.h.unshift(p.x, p.y); if (p.h.length > p.L.trail * 2) p.h.length = p.L.trail * 2;
        for (let i = 2; i < p.h.length; i += 2) {
          const t = i / p.h.length;
          ctx.strokeStyle = `hsla(${p.hue},100%,${62 - t * 20}%,${a * (1 - t) * 0.85})`; ctx.lineWidth = p.r * 1.3 * (1 - t) + 0.3;
          ctx.beginPath(); ctx.moveTo(p.h[i - 2], p.h[i - 1]); ctx.lineTo(p.h[i], p.h[i + 1]); ctx.stroke();
        }
      }
      const R = p.L.blur ? p.r : p.r * 7;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
      if (p.L.blur) { g.addColorStop(0, `hsla(${p.hue},100%,60%,${a})`); g.addColorStop(0.6, `hsla(${p.hue},100%,50%,${a * 0.6})`); g.addColorStop(1, `hsla(${p.hue},100%,45%,0)`); }
      else { g.addColorStop(0, `hsla(${p.hue + 25},100%,92%,${a})`); g.addColorStop(0.18, `hsla(${p.hue + 10},100%,66%,${a * 0.85})`); g.addColorStop(0.5, `hsla(${p.hue},100%,50%,${a * 0.22})`); g.addColorStop(1, `hsla(${p.hue},100%,45%,0)`); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); cv.remove(); };
}
