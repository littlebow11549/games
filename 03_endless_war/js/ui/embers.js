// 標題畫面氣氛火星：三層遠近（遠小慢、近大快且帶光暈），由下往上飄、左右擺動、閃爍熄滅。
// 選單隱藏、分頁在背景或減少動態時停止繪製。
export function startEmbers(host, { reduce = () => false, count = 90 } = {}) {
  const cv = document.createElement('canvas'); cv.className = 'embers'; cv.setAttribute('aria-hidden', 'true');
  host.appendChild(cv);
  const ctx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, raf = 0, last = 0;
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  const spawn = (p, fresh) => {
    const z = Math.random(); // 0 遠 → 1 近
    p.z = z; p.x = Math.random() * W; p.y = fresh ? H * (0.25 + Math.random() * 0.75) : H * (0.55 + Math.random() * 0.5);
    p.r = 0.6 + z * z * 2.2; p.vy = 30 + z * 110 + Math.random() * 30; p.sw = 10 + Math.random() * 26; p.ph = Math.random() * 6.28;
    p.life = 0; p.max = 1.8 + Math.random() * 2.8; p.hue = 18 + Math.random() * 26; return p;
  };
  const ps = [];
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    host.classList.toggle('still', !!reduce());
    if (host.hidden || document.hidden || reduce()) { if (last) { ctx.clearRect(0, 0, cv.width, cv.height); last = 0; } return; }
    if (cv.clientWidth !== W || cv.clientHeight !== H) resize();
    if (!ps.length) for (let i = 0; i < count; i++) ps.push(spawn({}, true));
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
    for (const p of ps) {
      p.life += dt; p.y -= p.vy * dt; p.ph += dt * (1.2 + p.z);
      const x = p.x + Math.sin(p.ph) * p.sw, k = p.life / p.max;
      if (k >= 1 || p.y < -20) { spawn(p, false); continue; }
      const a = Math.min(1, k * 5) * (1 - k) * (0.35 + 0.65 * p.z) * (0.75 + 0.25 * Math.sin(p.ph * 3));
      const dx = Math.cos(p.ph) * p.sw * (1.2 + p.z) * 0.06, len = 0.07 + p.z * 0.05; // 拖尾沿速度反方向
      ctx.lineCap = 'round';
      ctx.strokeStyle = `hsla(${p.hue},100%,55%,${a * 0.55})`; ctx.lineWidth = p.r * 2.6;
      ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x - dx * 10, p.y + p.vy * len); ctx.stroke();
      ctx.strokeStyle = `hsla(${p.hue + 22},100%,85%,${a})`; ctx.lineWidth = p.r;
      ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x - dx * 5, p.y + p.vy * len * 0.5); ctx.stroke();
      if (p.z > 0.6) { const g = ctx.createRadialGradient(x, p.y, 0, x, p.y, p.r * 6); g.addColorStop(0, `hsla(${p.hue},100%,60%,${a * 0.5})`); g.addColorStop(1, `hsla(${p.hue},100%,50%,0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, p.y, p.r * 6, 0, 6.283); ctx.fill(); }
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); cv.remove(); };
}
