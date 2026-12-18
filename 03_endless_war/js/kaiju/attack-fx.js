import { ATTACK_ATLASES } from './attack-fx-assets.js';

// Sprite size limits are relative to the landscape world, not the untrimmed source.
// [anchor style, stage width, stage height, opacity]
export const ATTACK_LAYOUT = Object.freeze({
  'bifang-small':   ['feather',  0.35, 0.35, .88],
  'bifang-big':     ['breath',   0.59, 0.50, .94],
  'zhuyan-small':   ['contact',  0.31, 0.41, .81],
  'zhuyan-big':     ['quake',    0.57, 0.31, .79],
  'xiangliu-small': ['bite',     0.31, 0.38, .84],
  'xiangliu-big':   ['contact',  0.50, 0.50, .82],
  'kui-small':      ['stomp',    0.33, 0.38, .88],
  'kui-big':        ['beam',     0.59, 0.52, .84],
  'paoxiao-small':  ['contact',  0.34, 0.42, .86],
  'paoxiao-big':    ['inward',   0.54, 0.63, .85],
  'zhulong-small':  ['eye',      0.27, 0.36, .85],
  'zhulong-big':    ['rise',     0.58, 0.60, .92],
  'weiyan-small':   ['fly',      0.33, 0.39, .89],
  'weiyan-big':     ['contact',  0.48, 0.60, .92],
  'sijing-small':   ['fly',      0.37, 0.39, .89],
  'dijiang-big':    ['rift',     0.56, 0.67, .88],
  'divine-small':   ['fly',      0.39, 0.46, .90],
  'divine-big':     ['contact',  0.59, 0.66, .93],
});
const MOTION = '(prefers-reduced-motion: reduce)';
const limit = (value, min, max) => Math.max(min, Math.min(max, value));
export function createAttackFx(battle, actors) {
  const { v } = battle;
  const motion = matchMedia(MOTION);
  const images = new Map(), preparing = new Map();
  let active = null, alive = true, started = false;
  const noMotion = () => battle.reduce || v.el.classList.contains('still') || motion.matches;
  function preload() {
    if (!alive || started || noMotion()) return;
    started = true;
    for (const actor of new Set(actors)) for (const kind of (actor==='bifang' ? ['big','small'] : ['small','big'])) {
      const key = actor + '-' + kind, d = ATTACK_ATLASES[key];
      if (!d) continue;
      const url = new URL('../../assets/runtime/fx/attack-pairs/' + key + '.webp', import.meta.url);
      url.search = new URL(import.meta.url).search;
      const image = new Image();
      if (key==='bifang-big') image.fetchPriority='high';
      image.src = url.href;
      const ready = image.decode().then(() => { if (alive) images.set(key,image); }).catch(() => {});
      preparing.set(key,ready);
    }
  }
  function clear() {
    if (!active) return;
    battle.tickers.delete(active.tick);
    active.el.remove(); active = null;
  }
  const onMotion = () => { if (noMotion()) clear(); else preload(); };
  motion.addEventListener('change',onMotion);
  preload();
  function play(actor, kind, who, anchor) {
    if (!alive || noMotion()) return false;
    const key=actor + '-' + kind, d=ATTACK_ATLASES[key], atlas=images.get(key), layout=ATTACK_LAYOUT[key];
    if (!atlas || !d || !layout) return false;
    clear();
    const orient = who === 'p' ? 1 : -1;
    const attacker = who === 'p' ? v.fp : v.fc, target = who === 'p' ? v.fc : v.fp;
    const [mode, width, height, opacity] = layout;
    const el = document.createElement('div'), box = document.createElement('div');
    el.className='kj-attack-overlay'; el.dataset.attackFx=key; el.dataset.anchor=mode;
    el.dataset.direction=['fly','bite','breath','beam','feather'].includes(mode) ? (orient > 0 ? 'right' : 'left') : mode;
    if (mode === 'feather') el.dataset.trajectory='horizontal';
    el.setAttribute('aria-hidden','true'); box.className='kj-attack-frame';
    // Reparent the pre-decoded image; cloning src can start another network request and drop the first frames.
    const sheet = atlas;
    sheet.alt='';sheet.draggable=false;sheet.className='kj-attack-atlas';
    sheet.style.width=(d.cols*100)+'%'; sheet.style.height=(d.rows*100)+'%';
    el.style.opacity=String(opacity); box.append(sheet);el.append(box);
    const born=battle.clock;
    let prev=-1, stageW=-1, stageH=-1, lastX, lastY, geom;
    const position = (progress) => {
      const w=v.world.clientWidth,h=v.world.clientHeight;
      if (!(w > 0 && h > 0)) return false;
      if (w !== stageW || h !== stageH) {
        stageW=w;stageH=h;
        const world=v.world.getBoundingClientRect(), a=attacker.getBoundingClientRect(), t=target.getBoundingClientRect();
        const ax=limit((a.left+(orient>0?.69:.31)*a.width-world.left),w*.10,w*.90);
        const ay=limit(a.top+a.height*(mode==='breath'?.28:.46)-world.top,h*.28,h*.68);
        const tx=limit(t.left+t.width*.5-world.left,w*.22,w*.78);
        const ty=limit(t.top+t.height*.53-world.top,h*.33,h*.69);
        const hasX=Number.isFinite(anchor?.x) && anchor.x>=world.left && anchor.x<=world.right;
        const hasY=Number.isFinite(anchor?.y) && anchor.y>=world.top && anchor.y<=world.bottom;
        const sx=hasX ? limit(anchor.x-world.left,w*.08,w*.92) : ax;
        const sy=hasY ? limit(anchor.y-world.top,h*.28,h*.80) : ay;
        let bw=w*width,bh=h*height;
        const directional=['fly','bite','breath','beam','feather'].includes(mode);
        // Intentional flatten for a floor ring; otherwise respect trimmed atlas aspect.
        if (!['quake'].includes(mode)) {
          const long=(['breath','beam'].includes(mode) ? Math.max(bw,Math.abs(tx-sx)*1.12) : bw);
          const fit=Math.min(long/d.w,bh/d.h);
          bw=d.w*fit;bh=d.h*fit;
        }
        if (mode==='breath'||mode==='beam') {
          bw=limit(Math.max(w*width,Math.abs(tx-sx)*1.04),w*.42,w*.62);
          bh=Math.min(h*height,bw*d.h/d.w);
        }
        const floor=limit(a.bottom-world.top-h*.015,h*.66,h*.83);
        geom={sx,sy,tx,ty,ax,ay,floor,bw,bh,directional};
        box.style.width=bw+'px';box.style.height=bh+'px';
        // The curated source direction is authoritative, mirroring only for these directed graphics.
        const nativeDir=d.direction==='left' ? -1 : 1;
        box.style.transform=geom.directional && nativeDir!==orient ? 'scaleX(-1)' : '';
      }
      if (!geom) return false;
      const { sx,sy,tx,ty,ax,ay,floor,bw,bh }=geom;
      let x=tx,y=ty;
      if (mode==='fly') {const s=.11+.84*progress; x=sx+(tx-sx)*s;y=sy+(ty-sy)*s;}
      if (mode==='feather') {
        // Same horizontal lane throughout; starting at the wing, never tracking the target's height.
        const travel=Math.max(stageW*.18,(tx-sx)*orient);
        x=sx+orient*travel*(.04+.99*progress);y=sy;
      }
      if (mode==='bite') {x=sx+(tx-sx)*(.13+.36*progress);y=sy+(ty-sy)*.18;}
      if (mode==='eye') {x=sx;y=sy-h*.10;}
      if (mode==='breath') {x=sx+orient*bw*.39;y=sy;}
      if (mode==='beam') {x=(sx+tx)/2;y=(sy+ty)/2;}
      if (mode==='quake'||mode==='stomp') {x=Number.isFinite(anchor?.x)?sx:ax;y=Number.isFinite(anchor?.y)?limit(sy-bh*.23,h*.64,h*.82):floor-bh*.23;}

      if (mode==='inward') {x=sx+(tx-sx)*.27;y=sy;}

      if (mode==='rise') {x=(sx+tx)/2;y=h*.59;}
      if (mode==='rift') {x=(sx+tx)/2;y=h*.51;}
      if (!el.style.width || el._attackWidth !== bw || el._attackHeight !== bh) {
        el.style.width=bw+'px';el.style.height=bh+'px';el._attackWidth=bw;el._attackHeight=bh;
      }
      const nextX=Math.round(limit(x-bw/2,w*.025,w*.975-bw)),nextY=Math.round(limit(y-bh/2,h*.18,h*.94-bh));
      if (nextX!==lastX || nextY!==lastY) {
        lastX=nextX; lastY=nextY; el.style.transform='translate3d('+nextX+'px,'+nextY+'px,0)';
      }
      return true;
    };
    const tick = (now) => {
      if (noMotion() || now-born>=d.ms) { clear(); return; }
      const progress=limit((now-born)/d.ms,0,1);
      position(progress);
      const index=Math.min(d.n-1,Math.floor(progress*d.n));
      if (index===prev) return;
      prev=index;
      sheet.style.transform='translate3d('+(-100*(index%d.cols)/d.cols)+'%,'+(-100*Math.floor(index/d.cols)/d.rows)+'%,0)';
      el.dataset.fxFrame=String(index);
    };
    if (!position(0)) return false;
    active={el,tick};
    v.world.append(el);
    tick(born);
    battle.tickers.add(tick);
    return true;
  }
  return {
    play, clear,
    // If the selected fire has already decoded, return nothing; the cast does not wait.
    pendingBifangBreath() { return alive && !noMotion() && !images.has('bifang-big') ? preparing.get('bifang-big') : null; },
    close() { alive=false; clear();motion.removeEventListener('change',onMotion);images.clear();preparing.clear(); }
  };
}
