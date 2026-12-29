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
  'dijiang-small':  ['emitter',  0.45, 0.47, .84],
  'dijiang-big':    ['rift',     0.56, 0.67, .88],
  'divine-small':   ['fly',      0.39, 0.46, .90],
  'divine-big':     ['contact',  0.59, 0.66, .93],
});
// J47 selected FX-003 sheet (after the horizontal mirror): measured visible
// emission edge of each frame, not the transparent atlas rectangle.
export const BREATH_ORIGIN = [
  [.650,.717],[.230,.618],[.078,.428],[.138,.516],[.099,.473],
  [.083,.513],[.120,.498],[.078,.428],[.138,.516],[.099,.473],
  [.083,.513],[.120,.498],[.078,.428],[.138,.516],[.099,.473],
  [.083,.513],[.120,.488],[.329,.607],[.329,.607],[.329,.607],
];
// The beak is at (1195,294) in the untrimmed 1254² painted Bifang art.
export function bifangBeak(actor,world,anchor) {
  const art=actor.querySelector(':scope > canvas:not(.kaiju-model)');
  if (art && art.width && art.height) {
    const bounds=art.getBoundingClientRect();
    const fit=Math.min(bounds.width/art.width,bounds.height/art.height);
    const w=art.width*fit,h=art.height*fit;
    if (w>0 && h>0) return [
      bounds.left+(bounds.width-w)*.5+w*(1195/1254)-world.left,
      bounds.bottom-h+h*(294/1254)-world.top,
    ];
  }
  // If the authored 3D emitter is present, prefer its projected head coordinate.
  if (Number.isFinite(anchor?.x)&&Number.isFinite(anchor?.y)) return [anchor.x-world.left,anchor.y-world.top];
  const fallback=actor.getBoundingClientRect();
  return [fallback.left+fallback.width*.84-world.left,fallback.top+fallback.height*.245-world.top];
}
// Measured center of the brightest orange/yellow core in the same atlas;
// the beak jet is textured from these exact source pixels, not the retired SVG.
const BREATH_HOT_CORE=[
  [56,130],[88,119],[95,118],[90,119],[95,119],[91,119],[92,119],
  [95,118],[90,119],[95,119],[91,119],[92,119],[95,118],[90,119],
  [95,119],[91,119],[89,119],
];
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
      const url = new URL('../../assets/runtime/pic/fx/attack-pairs/' + key + '.webp', import.meta.url);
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
    active.el.remove();active.mouthJet?.remove();active = null;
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
    const mouthJet=mode==='breath' ? document.createElement('canvas') : null;
    const jet=mouthJet?.getContext('2d');
    if (mouthJet) {
      mouthJet.width=192;mouthJet.height=48;
      mouthJet.className='kj-bifang-breath-origin';
      mouthJet.setAttribute('aria-hidden','true');
      mouthJet.style.cssText='position:absolute;left:0;top:0;z-index:2;pointer-events:none;mix-blend-mode:screen';
    }
    sheet.alt='';sheet.draggable=false;sheet.className='kj-attack-atlas';
    sheet.style.width=(d.cols*100)+'%'; sheet.style.height=(d.rows*100)+'%';
    el.style.opacity=String(opacity); box.append(sheet);el.append(box);
    const born=battle.clock;
    let prev=-1, stageW=-1, stageH=-1, lastX, lastY, geom;
    function drawMouthJet(frame,x,y,width,height) {
      if (!jet) return;
      const core=BREATH_HOT_CORE[frame];
      mouthJet.hidden=!core;
      if (!core) return;
      const tailWidth=width*(frame===0?.136:frame===1?.255:.355), tailHeight=height*.20;
      const left=orient>0?x:x-tailWidth,top=y-tailHeight*.5;
      mouthJet.style.width=tailWidth+'px';mouthJet.style.height=tailHeight+'px';
      mouthJet.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0)'+(orient<0?' scaleX(-1)':'');
      if (frame===prev) return;
      const w=mouthJet.width,h=mouthJet.height,cy=h*.5;
      jet.clearRect(0,0,w,h);
      const sx=(frame%d.cols)*d.w+core[0]-28,sy=Math.floor(frame/d.cols)*d.h+core[1]-10;
      jet.save();
      // Horizontal mirror of the very same luminous flame detail.
      jet.translate(w,0);jet.scale(-1,1);
      jet.drawImage(sheet,sx,sy,56,20,0,0,w,h);
      jet.restore();
      jet.globalCompositeOperation='source-atop';
      jet.fillStyle='rgba(255,112,27,.22)';jet.fillRect(0,0,w,h);
      jet.globalCompositeOperation='destination-in';
      const fade=jet.createLinearGradient(0,0,w,0);
      fade.addColorStop(0,'rgba(0,0,0,.94)');fade.addColorStop(.43,'rgba(0,0,0,.98)');
      fade.addColorStop(.76,'rgba(0,0,0,.83)');fade.addColorStop(1,'rgba(0,0,0,0)');
      jet.fillStyle=fade;
      // A feathered alpha taper makes a connected nozzle, opening into the main fire.
      const pulse=Math.sin(frame*1.37)*2.9;
      jet.beginPath();jet.moveTo(0,cy-2.4);
      jet.bezierCurveTo(w*.15,cy-6,w*.24,cy-4+ pulse,w*.34,cy-9+pulse);
      jet.bezierCurveTo(w*.54,cy-16-pulse,w*.68,cy-9+ pulse,w,cy-19);
      jet.lineTo(w,cy+18);
      jet.bezierCurveTo(w*.74,cy+14+ pulse,w*.56,cy+18-pulse,w*.38,cy+9-pulse);
      jet.bezierCurveTo(w*.20,cy+6-pulse,w*.12,cy+4,0,cy+2.4);
      jet.closePath();jet.filter='blur(1.45px)';jet.fill();jet.filter='none';
      jet.globalCompositeOperation='source-over';
    }
    const nextSize = (w,h) => {
      if (el._attackWidth===w && el._attackHeight===h) return false;
      el._attackWidth=w;el._attackHeight=h;return true;
    };
    const position = (progress, frame=0) => {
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
      if (mode==='breath') {
        // Follow the painted beak through the actor's original hover/lunge.
        const [mouthX,mouthY]=bifangBeak(attacker,v.world.getBoundingClientRect(),anchor);
        const [u,z]=BREATH_ORIGIN[frame] ?? BREATH_ORIGIN.at(-1);
        const shift=u*bw;
        const sx=Math.round(orient>0 ? mouthX-shift : mouthX-bw+shift);
        const sy=Math.round(mouthY-z*bh);
        if (nextSize(bw,bh)) { el.style.width=bw+'px';el.style.height=bh+'px'; }
        drawMouthJet(frame,mouthX,mouthY,bw,bh);
        if (sx!==lastX||sy!==lastY) {
          lastX=sx;lastY=sy;el.style.transform='translate3d('+sx+'px,'+sy+'px,0)';
          el.dataset.emitterX=String(Math.round(mouthX));el.dataset.emitterY=String(Math.round(mouthY));
        }
        return true;
      }
      let x=tx,y=ty;
      if (mode==='fly') {const s=.11+.84*progress; x=sx+(tx-sx)*s;y=sy+(ty-sy)*s;}
      if (mode==='feather') {
        // Same horizontal lane throughout; starting at the wing, never tracking the target's height.
        const travel=Math.max(stageW*.18,(tx-sx)*orient);
        x=sx+orient*travel*(.04+.99*progress);y=sy;
      }
      if (mode==='bite') {x=sx+(tx-sx)*(.13+.36*progress);y=sy+(ty-sy)*.18;}
      if (mode==='eye') {x=sx;y=sy-h*.10;}
      if (mode==='beam') {x=(sx+tx)/2;y=(sy+ty)/2;}
      if (mode==='quake'||mode==='stomp') {x=Number.isFinite(anchor?.x)?sx:ax;y=Number.isFinite(anchor?.y)?limit(sy-bh*.23,h*.64,h*.82):floor-bh*.23;}

      if (mode==='inward') {x=sx+(tx-sx)*.27;y=sy;}

      // The bell chime expands from the caster; it is not a projectile.
      if (mode==='emitter') {x=sx;y=sy;}
      if (mode==='rise') {x=(sx+tx)/2;y=h*.59;}
      if (mode==='rift') {x=(sx+tx)/2;y=h*.51;}
      if (nextSize(bw,bh)) { el.style.width=bw+'px';el.style.height=bh+'px'; }
      const nextX=Math.round(limit(x-bw/2,w*.025,w*.975-bw)),nextY=Math.round(limit(y-bh/2,h*.18,h*.94-bh));
      if (nextX!==lastX || nextY!==lastY) {
        lastX=nextX; lastY=nextY; el.style.transform='translate3d('+nextX+'px,'+nextY+'px,0)';
      }
      return true;
    };
    const tick = (now) => {
      if (noMotion() || now-born>=d.ms) { clear(); return; }
      const progress=limit((now-born)/d.ms,0,1);
      const index=Math.min(d.n-1,Math.floor(progress*d.n));
      position(progress,index);
      if (index===prev) return;
      prev=index;
      sheet.style.transform='translate3d('+(-100*(index%d.cols)/d.cols)+'%,'+(-100*Math.floor(index/d.cols)/d.rows)+'%,0)';
      el.dataset.fxFrame=String(index);
    };
    if (!position(0)) return false;
    active={el,tick,mouthJet};
    v.world.append(el);
    if (mouthJet) v.world.append(mouthJet);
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
