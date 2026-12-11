// The artwork measures 320 × 243.5 in this coordinate space. The canvas adds
// 32 units on every side so feather tips and rising embers can clear its edge.
const margin = 32;
const cycle = 4000;
const plumes = [
  // x, y, sweep, rise, base half-width, phase offset
  [49, 95, -15, 44, 8, .07], [54, 76, -9, 43, 6, .36],
  [67, 53, -5, 30, 6, .18], [87, 37, 4, 28, 5, .64],
  [107, 24, 12, 22, 4, .22], [125, 16, 12, 18, 3, .74],
  [250, 78, 16, 46, 8, .48], [245, 58, 13, 36, 6, .21],
  [230, 43, 8, 32, 5, .83], [210, 28, 1, 25, 5, .34],
  [197, 21, -6, 19, 3, .55],
  [99, 193, -19, 26, 6, .65], [225, 188, 16, 26, 5, .1],
  [152, 228, -12, -20, 5, .43], [159, 226, 10, -16, 4, .75]
];

export function paintFire(canvas, elapsed) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const phase = elapsed / cycle;
  const turn = 2 * Math.PI;
  const bounds = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(bounds.width * dpr), height = Math.round(bounds.height * dpr);
  if (!width || !height) return;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width; canvas.height = height;
  }
  ctx.setTransform(width / 384, 0, 0, height / 307.5, 0, 0);
  ctx.clearRect(0, 0, 384, 307.5);
  ctx.save();
  ctx.translate(margin, margin);
  for (const [x,y,sweep,rise,base,offset] of plumes) {
    const a = (phase + offset) * turn;
    const h = rise * (.92 + .13 * Math.sin(2*a) + .09 * Math.cos(3*a));
    const curl = 5.5 * Math.sin(2*a) + 2.5 * Math.cos(3*a);
    ctx.save(); ctx.translate(x,y);
    for (const [scale,color] of [[1,'#ff491dcc'],[.79,'#ff9124'],[.47,'#ffde79']]) {
      ctx.save(); ctx.scale(scale,scale);
      ctx.beginPath(); ctx.moveTo(-base,2);
      ctx.bezierCurveTo(-base*1.6,-h*.33, sweep+curl+5,-h*.59,sweep+curl,-h);
      ctx.bezierCurveTo(sweep+curl+11,-h*.62,-base*.6,-h*.36,base,0);
      ctx.closePath(); ctx.fillStyle=color; ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }
  for (let i=0;i<16;i++) {
    const age=(phase + i*.381966)%1, side=i%2 ? 1 : -1;
    const x=160+side*(55+(i*17)%52+age*16)+4*Math.sin(turn*(age+i*.21));
    const y=17+(i*19)%75-age*(29+(i*11)%29);
    ctx.save(); ctx.translate(x,y); ctx.rotate(side*.45); ctx.globalAlpha=Math.sin(Math.PI*age)*.92;
    ctx.fillStyle=i%3 ? '#ffc468' : '#ff752d';
    ctx.beginPath(); ctx.ellipse(0,0,.7+(i%2)*.25,1.5+(i%3)*.55,0,0,turn); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

const canvas = document.querySelector('.title-flames');
if (canvas) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame;
  function draw(time) {
    paintFire(canvas, reduced.matches ? 800 : time % cycle);
    if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!document.hidden) draw(performance.now());
  }
  new ResizeObserver(sync).observe(canvas);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
}
