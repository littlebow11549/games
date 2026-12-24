// Coordinates follow the 320 × 243.5 title artwork. Overscan keeps the light trails intact.
const margin = 60;
const cycle = 4000;
const tau = 2 * Math.PI;
const feathers = [
  // Roots sit underneath the painted crest. Flames open outward instead of crossing the wording.
  [58,129,-47,90,13,.04],[57,96,-38,85,11,.32],[67,72,-26,89,11,.62],
  [82,55,-14,98,12,.17],[101,46,-10,89,10,.46],[119,34,-5,71,7,.08],
  [264,125,44,84,13,.52],[262,92,40,89,11,.18],[249,70,30,93,11,.77],
  [231,51,18,94,12,.29],[212,42,7,84,10,.61],[197,34,7,70,7,.43],
  [92,177,-52,44,9,.74],[226,177,54,46,9,.26],
  [134,213,-30,-42,7,.40],[178,214,32,-43,7,.68],
];

function ribbon(ctx, x, y, dx, reach, base, phase) {
  const steps=18, left=[], right=[], mid=[];
  const swell=.91+.16*Math.sin(phase);
  for (let i=0;i<=steps;i++) {
    const t=i/steps, py=y-reach*t*swell;
    const px=x+dx*t+Math.sin(t*8-phase)*(4+12*t)*t;
    const w=base*Math.pow(1-t,.86)*(1+.23*Math.sin(t*8-phase));
    left.push([px-w,py]);right.push([px+w,py]);mid.push([px,py]);
  }
  const end=mid[steps];
  const body=ctx.createLinearGradient(x,y,...end);
  body.addColorStop(0,'#a8180300'); body.addColorStop(.18,'#e03b0ee9');
  body.addColorStop(.52,'#ff711bf5'); body.addColorStop(.74,'#ffbe51cf');body.addColorStop(1,'#ff6a2600');
  ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(...left[0]);
  for (let i=1;i<=steps;i++) ctx.lineTo(...left[i]);
  for (let i=steps;i>=0;i--) ctx.lineTo(...right[i]);
  ctx.closePath();ctx.fill();
  const core=ctx.createLinearGradient(x,y,...end);
  core.addColorStop(0,'#ff941900');core.addColorStop(.25,'#ffb8457a');
  core.addColorStop(.48,'#ffe5a7c6');core.addColorStop(.68,'#fff1c46c');core.addColorStop(1,'#ff9c2800');
  ctx.strokeStyle=core;ctx.lineWidth=1.35+base*.145;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(...mid[0]);for(let i=1;i<=steps;i++)ctx.lineTo(...mid[i]);ctx.stroke();
}

export function paintFire(canvas, elapsed) {
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  const phase=elapsed/cycle, bounds=canvas.getBoundingClientRect();
  const dpr=Math.min(window.devicePixelRatio || 1,1.7);
  const width=Math.round(bounds.width*dpr),height=Math.round(bounds.height*dpr);
  if (!width || !height) return;
  if (canvas.width!==width || canvas.height!==height) {
    canvas.width=width;canvas.height=height;
  }
  ctx.setTransform(width/440,0,0,height/363.5,0,0);
  ctx.clearRect(0,0,440,363.5);
  ctx.save();ctx.translate(margin,margin);
  // A steady red rim behind the bright tongues preserves heat without an all-screen flash.
  for (const [gx,gy,r] of [[48,77,67],[274,76,67],[91,35,54],[230,37,54],[151,218,44],[185,218,44]]) {
    const halo=ctx.createRadialGradient(gx,gy,3,gx,gy,r);
    halo.addColorStop(0,'#ff561b65');halo.addColorStop(.34,'#e3391648');halo.addColorStop(1,'#ac180700');
    ctx.fillStyle=halo;ctx.fillRect(gx-r,gy-r,r*2,r*2);
  }
  ctx.globalCompositeOperation='screen';
  for (const [x,y,dx,rise,w,offset] of feathers) ribbon(ctx,x,y,dx,rise,w,tau*(phase+offset));
  for (let i=0;i<27;i++) {
    const age=(phase+i*.381966)%1, side=i%2 ? 1 : -1;
    const x=160+side*(57+(i*17)%65+age*24)+6*Math.sin(tau*(age+i*.21));
    const y=28+(i*19)%105-age*(43+(i*11)%44);
    ctx.save();ctx.translate(x,y);ctx.rotate(side*.46);ctx.globalAlpha=Math.sin(Math.PI*age)**1.65*.86;
    ctx.fillStyle=i%4===0?'#ff5427':i%3===0?'#ff9e32':'#ffd486';
    ctx.beginPath();ctx.ellipse(0,0,.6+(i%3)*.31,1.8+(i%3)*.72,0,0,tau);ctx.fill();ctx.restore();
  }
  ctx.restore();
}

// Both source variants are pre-keyed. Render one family, never both.
// The low layer is below controls and cannot capture input.
const titleSparks = Object.freeze({
  embers: { frames: 33, step: 44, opacity: .88 },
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
      sheet.src = 'assets/runtime/pic/ui/title-fx/' + asset + '.webp?v=' + (globalThis.EW?.VERSION || '');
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
    const pulse = (i) => Math.min(1,(i+1)/4,(config.frames-i)/4);
    const draw = (i, x, y, size) => ctx.drawImage(sheet, i%6*160, Math.floor(i/6)*160, 160,160, x,y,size,size);
    const size = Math.min(w*.67, h*1.32);
    ctx.save();
    ctx.globalAlpha = config.opacity*pulse(frame(0));
    draw(frame(0), -w*.17, h-size*.96, size);
    ctx.translate(w,0); ctx.scale(-1,1);
    ctx.globalAlpha = config.opacity*.88*pulse(frame(13));
    draw(frame(13), -w*.16, h-size*.86, size);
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
