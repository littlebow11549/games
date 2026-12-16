// Coordinates follow the 320 × 243.5 title artwork. Overscan keeps the light trails intact.
const margin = 60;
const cycle = 4000;
const tau = 2 * Math.PI;
const feathers = [
  // root x/y, outward sweep, upward reach, thickness and phase
  [56, 99, -27, 73, 6.5, .04], [65, 76, -15, 82, 5.8, .32],
  [81, 56, 4, 68, 6.6, .62], [97, 36, 22, 56, 4.4, .17],
  [259, 89, 26, 80, 6, .55], [246, 65, 13, 78, 6.8, .24],
  [230, 46, -3, 60, 5.8, .72], [209, 29, -17, 48, 4.1, .40],
  [102, 184, -28, 30, 4, .68], [215, 185, 31, 31, 4, .10],
  [151, 219, -13, -44, 4, .20], [164, 220, 11, -34, 3.5, .78]
];

function ribbon(ctx, x, y, dx, reach, base, phase) {
  const steps = 20, left = [], right = [], center = [];
  const stretch = .97 + .09 * Math.sin(phase);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, taper = 1 - t;
    const bend = Math.sin(t * 6 - phase) * (4 + 7*t) * t;
    const px = x + dx * t + bend, py = y - reach * t * stretch;
    const w = base * taper * (1 + .38 * Math.sin(t*9 - phase));
    center.push([px, py]); left.push([px-w, py]); right.push([px+w, py]);
  }
  const color = ctx.createLinearGradient(x, y, x+dx, center[steps][1]);
  color.addColorStop(0, '#ff541568'); color.addColorStop(.35, '#ff961de0');
  color.addColorStop(.70, '#ffc367ba'); color.addColorStop(1, '#ffac4920');
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(...left[0]);
  for (const point of left.slice(1)) ctx.lineTo(...point);
  for (let i = steps; i >= 0; i--) ctx.lineTo(...right[i]);
  ctx.closePath(); ctx.fill();

  // A narrow travelling highlight makes each feather read as a moving filament.
  const peak = (phase / tau % 1 + 1) % 1;
  for (let i = 1; i < steps; i++) {
    const t = i / steps, distance = Math.abs(t - peak);
    const glow = Math.exp(-70 * distance * distance);
    ctx.strokeStyle = `rgba(255,226,151,${(.16 + .80 * glow) * Math.sin(Math.PI*t)})`;
    ctx.lineWidth = .75 + 1.5 * glow;
    ctx.beginPath(); ctx.moveTo(...center[i-1]); ctx.lineTo(...center[i]); ctx.stroke();
  }
}

export function paintFire(canvas, elapsed) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const phase = elapsed / cycle, bounds = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(bounds.width*dpr), height = Math.round(bounds.height*dpr);
  if (!width || !height) return;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width; canvas.height = height;
  }
  ctx.setTransform(width / 440, 0, 0, height / 363.5, 0, 0);
  ctx.clearRect(0, 0, 440, 363.5);
  ctx.save(); ctx.translate(margin, margin);
  ctx.globalCompositeOperation = 'screen';
  for (const [x,y,dx,rise,w,offset] of feathers) {
    const a = tau * (phase+offset);
    const gx = x + dx*.5, gy = y - rise*.5;
    const halo = ctx.createRadialGradient(gx,gy,1,gx,gy,27);
    halo.addColorStop(0,'#ff9b4545'); halo.addColorStop(.4,'#ff761c2f'); halo.addColorStop(1,'#ff411000');
    ctx.fillStyle=halo; ctx.fillRect(gx-27,gy-27,54,54);
    ribbon(ctx,x,y,dx,rise,w,a);
  }
  for (let i=0;i<18;i++) {
    const age=(phase+i*.381966)%1, side=i%2 ? 1 : -1;
    const x=160+side*(60+(i*17)%50+age*21)+4*Math.sin(tau*(age+i*.21));
    const y=16+(i*19)%77-age*(39+(i*11)%30);
    ctx.save(); ctx.translate(x,y); ctx.rotate(side*.45); ctx.globalAlpha=Math.sin(Math.PI*age)*.85;
    ctx.fillStyle=i%3 ? '#ffc468' : '#ff752d';
    ctx.beginPath(); ctx.ellipse(0,0,.7+(i%2)*.25,1.6+(i%3)*.55,0,0,tau); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

// Both source variants are pre-keyed. Render one family, never both.
// The low layer is below controls and cannot capture input.
const titleSparks = Object.freeze({
  embers: { frames: 33, step: 44, opacity: .54 },
  drift: { frames: 28, step: 140, opacity: .36 }
});

function mountLowerSparks(host, poster, variant, sync) {
  const config = titleSparks[variant] || titleSparks.embers;
  const asset = titleSparks[variant] ? variant : 'embers';
  const surface = document.createElement('canvas');
  surface.className = 'title-sparks';
  surface.dataset.sparkVariant = asset;
  surface.setAttribute('aria-hidden', 'true');
  surface.style.cssText = 'position:absolute;inset:auto 0 3%;width:100%;height:36%;pointer-events:none;mix-blend-mode:screen';
  poster.insertBefore(surface, poster.querySelector('.title-logo'));
  const ctx = surface.getContext('2d');
  return { surface, paint(elapsed, active) {
    surface.hidden = !active;
    if (!active || !ctx) return;
    if (!this.sheet) {
      const sheet = this.sheet = new Image();
      sheet.decoding = 'async';
      sheet.onload = sync;
      sheet.src = 'assets/runtime/ui/title-fx/' + asset + '.webp?v=' + (globalThis.EW?.VERSION || '');
    }
    const sheet = this.sheet;
    if (!sheet.complete || !sheet.naturalWidth) return;
    const bounds = surface.getBoundingClientRect();
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.round(bounds.width*dpr), h = Math.round(bounds.height*dpr);
    if (!w || !h) return;
    const tick = Math.floor(elapsed / config.step);
    if (surface.width === w && surface.height === h && this.tick === tick) return;
    if (surface.width !== w || surface.height !== h) {
      surface.width = w; surface.height = h;
    }
    this.tick = tick;
    ctx.clearRect(0,0,w,h);
    const frame = (offset) => (tick + offset) % config.frames;
    const draw = (i, x, y, size) => ctx.drawImage(sheet, i%6*160, Math.floor(i/6)*160, 160,160, x,y,size,size);
    const size = Math.min(w*.59, h*1.23);
    ctx.save();
    ctx.globalAlpha = config.opacity;
    draw(frame(0), -w*.13, h-size*.91, size);
    ctx.translate(w,0); ctx.scale(-1,1);
    ctx.globalAlpha = config.opacity*.85;
    draw(frame(13), -w*.11, h-size*.78, size);
    ctx.restore();
  } };
}

export function mountTitleFire(host, reduce, { sparks = 'embers' } = {}) {
  const canvas = host.querySelector('.title-flames');
  if (!canvas) return () => {};
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const poster = host.querySelector('.title-poster');
  const lower = poster ? mountLowerSparks(host, poster, sparks, sync) : null;
  let frame;
  function draw(time) {
    const visible = !host.hidden && !document.hidden;
    const still = reduce() || motion.matches;
    lower?.paint(time, visible && !still);
    if (!visible) return;
    paintFire(canvas, still ? 800 : time % cycle);
    if (!still) frame = requestAnimationFrame(draw);
  }
  function sync() {
    host.classList.toggle('still', reduce() || motion.matches);
    cancelAnimationFrame(frame);
    draw(performance.now());
  }
  new ResizeObserver(sync).observe(canvas);
  new MutationObserver(sync).observe(host, { attributes: true, attributeFilter: ['hidden'] });
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  return sync;
}
