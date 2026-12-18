// 巨獸決戰畫面：橫式側視、城市層、巨獸和 HUD。只負責 DOM 與樣式，不含規則。字串走 i18n（dev.kaiju.*）。
import { t } from '../core/i18n.js';
import { energyTrail } from './arena-art.js';

// Draw the burst once per battle. The four compound paths keep the number
// of composited layers low even on a high-density phone.
function supportRays() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox','-500 -250 1000 500');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('support-rays');
  const paths = ['', '', '', ''];
  // A stable distribution independent of the game's combat randomness.
  for (let i = 0; i < 212; i++) {
    const a = i * 2.399963, x = Math.cos(a), y = Math.sin(a);
    const edge = 1 / Math.max(Math.abs(x)/500, Math.abs(y)/250);
    const tip = edge * (.31 + .48 * ((i*47 % 101)/101));
    const base = edge * (i%5 ? 1.32 : .92);
    const w = i%7 ? 1.2 + (i%5)*.53 : 6.4;
    const point = (r, d) => Math.round(r*x - d*y) + ' ' + Math.round(r*y + d*x);
    paths[i%4] += 'M'+point(base,w)+'L'+point(tip,0)+'L'+point(base,-w)+'Z';
  }
  for (const d of paths) {
    const path = document.createElementNS(ns,'path');
    path.setAttribute('d',d);
    svg.append(path);
  }
  return svg;
}

// Negative space in the left half of a support cut-in, under the portrait.
// Open contours for water and foxfire, straight joints for the turtle shell.
const marks = {
  yueli:'M15 80 Q32 7 94 18 Q159 28 145 99 A66 66 0 0 1 15 80Z M80 1L97 57 157 80 97 102 80 159 61 102 2 80 61 57Z M80 20L87 71 138 80 87 89 80 140 73 89 22 80 73 71Z',
  baizhi:'M74 139C-13 127 28 51 5 37Q47 49 40 81Q65 43 36 6Q96 28 83 85Q92 59 131 17Q123 57 147 68Q170 119 86 142Q126 114 118 82Q97 113 80 109Q46 85 50 71Q33 103 74 139Z',
  shenting:'M-8 149L44 94 23 90 76 37 67 66 156 0 104 71 137 55 75 125 79 98Z M5 25L41 48 33 51 54 70 M102 113L143 86 131 115 157 107',
  hailan:'M-5 111Q40 115 63 65C101-3 166 38 142 80Q137 46 111 57Q152 80 89 108Q112 55 74 103Q34 144-5 111Z M5 132Q39 151 90 120Q144 90 163 107 M14 96C43 76 48 41 81 23Q48 26 40 43',
  shipo:'M80 4L144 42 144 117 80 156 16 117 16 42Z M80 42L113 61 113 99 80 118 47 99 47 61Z M80 4V42M16 42L47 61M16 117L47 99M80 156V118M144 117L113 99M144 42L113 61 M80 14L136 47 136 112 80 146 24 112 24 47Z',
};
function supportSeal(hero) {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 160 160');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('support-seal');
  path.setAttribute('d',marks[hero]);
  path.setAttribute('pathLength','1');
  svg.append(path);
  return svg;
}

// Floor, ambient bolts and aura stay behind the actors; sparks and speed lines screen over them.
function clashMedia(surface, world, player, field) {
  const layer = document.createElement('div');
  layer.className = 'kj-clash-media';
  layer.setAttribute('aria-hidden','true');
  // Huaban 5879123091: all 23 original frames, all three impacts, at 40 ms per frame.
  const starLayer = document.createElement('div');
  starLayer.className = 'kj-jade-backdrop-field';
  starLayer.setAttribute('aria-hidden','true');
  field.prepend(starLayer);
  const pin = document.createElement('div');
  pin.className = 'kj-pin587-full';
  const pinURL = 'assets/runtime/fx/huaban_5879123091_full.webp?v=' + (globalThis.EW?.VERSION ?? '');
  pin.style.setProperty('--pin587-sheet', 'url("' + pinURL + '")');
  const pinPreload = new Image();
  pinPreload.src = pinURL;
  pin.addEventListener('animationend', () => pin.classList.remove('is-flashing'));
  starLayer.append(pin);
  // Start the black/white accent on the same tick as each orange burst.
  const clashFlash = document.createElement('div');
  clashFlash.className = 'kj-clash-bwb';
  clashFlash.setAttribute('aria-hidden','true');
  surface.append(clashFlash);
  const clearClashFlash = () => clashFlash.classList.remove('is-burst');
  clashFlash.addEventListener('animationend', clearClashFlash);
  const clearClashShake = () => world.classList.remove('kj-clash-recoil');
  world.addEventListener('animationend', (e) => {
    if (e.target === world && e.animationName === 'kj-clash-recoil') clearClashShake();
  });
  // Cosmetic randomness stays separate from the battle RNG.
  let fxSeed = crypto.getRandomValues(new Uint32Array(1))[0];
  const randomFx = (min,max) => {
    fxSeed = (Math.imul(fxSeed,1664525) + 1013904223) >>> 0;
    return min+(max-min)*(fxSeed / 4294967296);
  };
  let nextFlash = 0;
  const make = (name, loop) => {
    const v = document.createElement('video');
    v.className = 'kj-fx-' + name; v.muted = v.defaultMuted = true; v.playsInline = true;
    v.loop = loop; v.preload = 'metadata'; v.disablePictureInPicture = true;
    v.src = 'assets/runtime/video/clash/' + name + '.mp4?v=' + (globalThis.EW?.VERSION ?? '');
    layer.append(v);
    return v;
  };
  const floor = make('floor',true), bolt = make('bolt',true), core = make('collision',true), flare = make('flare',false), surge = make('surge',false), thunder = make('thunder',false), charge = make('charge',true);
  floor.preload = 'auto';
  floor.poster = 'assets/runtime/video/clash/floor-poster.jpg?v=' + (globalThis.EW?.VERSION ?? '');
  const ns = 'http://www.w3.org/2000/svg';
  const graphic = (name,box) => {
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox',box);
    svg.setAttribute('preserveAspectRatio','none');
    svg.classList.add(name);
    layer.append(svg);
    return svg;
  };
  const line = (svg,d,attrs) => {
    const path = document.createElementNS(ns,'path');
    path.setAttribute('d',d);
    for (const [key,value] of Object.entries(attrs)) path.setAttribute(key,String(value));
    svg.append(path);
  };
  const rays = graphic('kj-fx-speed','0 0 1200 675');
  for (let i=0;i<42;i++) {
    const a=(i+.17*(i%4))*Math.PI/21, dx=Math.cos(a),dy=Math.sin(a);
    const rim=1/Math.max(Math.abs(dx)/640,Math.abs(dy)/365);
    const edge=rim*(.86+(i*7%11)/56);
    const len=edge*(.09+(i*19%23)/102);
    const x=600+dx*edge,y=338+dy*edge, b=i%7===1?3.6:1.35;
    line(rays,`M ${x-dy*b} ${y+dx*b} L ${x+dy*b} ${y-dx*b} L ${x-dx*len} ${y-dy*len} Z`,{
      fill:i%5===0?'#f6b977':'#fff3d5',opacity:.29+(i*7%13)/24
    });
  }
  // Original, deliberately narrow strike: stays inside the space between both fighters.
  const crack = graphic('kj-fx-center-crack','0 0 220 350');
  const spine='M174 9 151 43 169 68 122 101 146 118 90 158 128 181 92 209 108 237 64 271 81 294 46 337';
  const offshoots='M122 101 93 89 78 67 M90 158 63 148 35 169 13 170 M92 209 123 210 151 230 176 217 M64 271 48 257 23 272';
  const stroke = (d,stroke,width,cls) => line(crack,d,{class:cls,fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round',pathLength:1});
  stroke(spine,'#e85d20',12,'kj-crack-rim');
  stroke(spine,'#ffd278',7,'kj-crack-trace');
  stroke(spine,'#fffefa',4.1,'kj-crack-trace');
  stroke(offshoots,'#ffdc8c',3.5,'kj-crack-branch');
  stroke(offshoots,'#fffdf0',1.65,'kj-crack-branch');
  // Hard-edged wedges radiate out of the collision, without a blurred light overlay.
  const sparks = graphic('kj-fx-center-sparks','0 0 320 210');
  sparks.setAttribute('preserveAspectRatio','xMidYMid meet');
  for (const [i,[dx,dy,len,w]] of [[1,-.22,57,4],[.8,.42,46,4],[.44,-.86,39,3],[-1,.08,62,4],[-.82,-.43,51,4],[-.4,.83,34,3],[.8,-.62,31,2.8],[-.74,.63,27,2.5],[.23,.96,24,2.5]].entries()) {
    const x=160+dx*(29+(i%3)*11),y=105+dy*(29+(i%3)*11);
    const tipX=x+dx*len,tipY=y+dy*len;
    line(sparks,`M ${x-dy*w} ${y+dx*w} L ${tipX} ${tipY} L ${x+dy*w} ${y-dx*w} Z`,{
      fill:i%3===0?'#fff2cb':i%3===1?'#ffac43':'#ff6933',opacity:i%3===0?1:.9
    });
  }
  // Pinterest 655484920813138396: isolated blue-white arc, no original checkerboard.
  const arc = document.createElement('div');
  arc.className = 'kj-fx-center-arc';
  const arcSheet = 'assets/runtime/fx/kaiju_center_arc.webp?v=' + (globalThis.EW?.VERSION ?? '');
  arc.style.setProperty('--center-arc', 'url("' + arcSheet + '")');
  const arcPreload = new Image(); arcPreload.src = arcSheet;
  arc.addEventListener('animationend', () => arc.classList.remove('is-arc'));
  layer.append(arc);
  world.insertBefore(layer,player);
  layer.classList.add('fx-held');
  let nextArc = 0, arcSign = 1;
  let alive = true, clash = false, burst = false, charging = false, striking = false, hold = true, floorHold = true, lastBolt = 0, lastStrike = 0, side = 1, facing = 1;
  const set = (v, active, suspended = hold) => {
    if (active && !suspended) { if (v.paused) v.play().catch(()=>{}); }
    else if (!v.paused) v.pause();
  };
  const sync = () => {
    layer.classList.toggle('fx-held',hold);
    starLayer.classList.toggle('fx-held',hold);
    if (hold) { clearClashFlash(); clearClashShake(); }
    set(floor,alive,floorHold); set(core,clash); set(bolt,clash && !striking); set(flare,clash && !flare.ended); set(surge,burst); set(thunder,clash && striking && !thunder.ended); set(charge,charging);
  };
  const safeSeek = (v,t) => { try { v.currentTime = t; } catch {} };
  const relocate = () => {
    const r=player.getBoundingClientRect(), b=world.getBoundingClientRect();
    if (b.width && b.height && r.width && r.height) {
      surge.style.left=((r.left+r.width*.5-b.left)/b.width*100)+'%';
      surge.style.top=((r.bottom-b.top-r.height*.14)/b.height*100)+'%';
      surge.style.width=Math.min(64,Math.max(23,r.width/b.width*112))+'%';
      charge.style.left=surge.style.left; charge.style.top=((r.top+r.height*.66-b.top)/b.height*100)+'%'; charge.style.width=Math.min(36,Math.max(19,r.width/b.width*78))+'%';
    }
  };
  surge.addEventListener('ended',()=>{ burst=false; layer.classList.remove('surging'); });
  thunder.addEventListener('ended',()=>{striking=false;layer.classList.remove('striking');sync();});
  return {
    start() {
      clash=true; layer.classList.add('dueling'); starLayer.classList.add('dueling'); lastBolt=-1; lastStrike=720; nextFlash=0; nextArc=1150; clearClashFlash();
      safeSeek(core,0); safeSeek(bolt,0); safeSeek(flare,0); sync();
    },
    lightning(ms) {
      if (!clash || hold) return;
      if (ms>=nextFlash && !pin.classList.contains('is-flashing')) {
        pin.classList.add('is-flashing');
        clashFlash.classList.add('is-burst');
        world.classList.add('kj-clash-recoil');
        nextFlash=ms+randomFx(1300,1930);
      }
      if (ms>=nextArc) {
        arcSign=-arcSign;
        nextArc=ms+randomFx(1420,2070);
        arc.style.setProperty('--arc-angle', (arcSign*randomFx(9,25))+'deg');
        arc.style.setProperty('--arc-size', randomFx(34,51)+'%');
        arc.classList.add('is-arc');
      }
      if (ms>=lastStrike) {
        lastStrike=ms+2700; lastBolt=Math.max(lastBolt,ms+580);
        side=-side; thunder.style.left=(side<0?'22%':'78%'); thunder.style.setProperty('--side',side);
        striking=true; layer.classList.add('striking'); safeSeek(thunder,0); sync();
      }
      if (striking || ms<lastBolt) return;
      lastBolt=ms+780+Math.random()*650;
      facing=-facing;
      bolt.style.left=(facing===1?9+Math.random()*12:77+Math.random()*12)+'%';
      bolt.style.setProperty('--side',facing);
      if (bolt.readyState>0 && Number.isFinite(bolt.duration)) safeSeek(bolt,Math.random()*Math.max(0,bolt.duration-1.4));
    },
    end() { clash=striking=false; layer.classList.remove('dueling','striking'); starLayer.classList.remove('dueling'); arc.classList.remove('is-arc'); pin.classList.remove('is-flashing'); clearClashFlash(); clearClashShake(); sync(); },
    surge() { relocate(); burst=true; layer.classList.add('surging'); safeSeek(surge,0); sync(); },
    charge(on) { charging=on; if(on){relocate();safeSeek(charge,0);} layer.classList.toggle('charging',on);sync(); },
    hold(value, floorValue = value) { if (hold === value && floorHold === floorValue) return; hold=value; floorHold=floorValue; sync(); },
    close() { alive=clash=burst=charging=striking=false; starLayer.remove(); clashFlash.remove(); clearClashShake(); sync(); for(const v of [floor,bolt,core,flare,surge,thunder,charge]) {v.removeAttribute('src');v.load();} }
  };
}

const CSS = `
#kj{position:fixed;inset:0;z-index:9000;background:#12141a;color:#fff;font:600 14px/1.3 system-ui,sans-serif;overflow:hidden;user-select:none;touch-action:none}
#kj *{box-sizing:border-box}
#kj .world{position:absolute;inset:0;isolation:isolate;transition:transform .05s}
#kj .kj-attack-overlay{position:absolute;left:0;top:0;z-index:2;pointer-events:none;mix-blend-mode:screen;overflow:hidden}
#kj .kj-attack-frame{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#kj .kj-attack-atlas{position:absolute;left:0;top:0;display:block;max-width:none;max-height:none;pointer-events:none}
@media(prefers-reduced-motion:reduce){#kj .kj-attack-overlay{display:none!important}}

#kj .bgimg{position:absolute;inset:0;background:#12141a var(--kj-bg) center 60%/cover no-repeat}
#kj .bgimg:after{content:"";position:absolute;inset:0;background:linear-gradient(#0009,#000a 60%,#000c)}
#kj .kj-clash-media{display:contents;pointer-events:none}
#kj .kj-clash-media video{position:absolute;display:none;mix-blend-mode:screen;pointer-events:none;max-width:none}
#kj :is(.kj-fx-speed,.kj-fx-center-crack,.k-signature,.k-impact[data-impact=small],.k-impact[data-impact=big]){mix-blend-mode:screen}
#kj .kj-clash-media .kj-fx-floor,#kj .kj-clash-media.dueling :is(.kj-fx-bolt,.kj-fx-collision,.kj-fx-flare),#kj .kj-clash-media.surging .kj-fx-surge,#kj .kj-clash-media.striking .kj-fx-thunder,#kj .kj-clash-media.charging .kj-fx-charge{display:block}
#kj .kj-fx-floor{left:0;bottom:-2%;width:100%;height:63%;object-fit:fill;opacity:.84;mask-image:linear-gradient(transparent,#000 64%)}
#kj .kj-fx-bolt{top:11%;left:79%;height:84%;width:47%;object-fit:contain;opacity:.74;transform:translateX(-50%) scaleX(var(--side,1));mask-image:linear-gradient(transparent,#000 13%,#000 93%,transparent)}
#kj .kj-fx-collision{z-index:2;left:50%;top:48%;width:49%;height:67%;object-fit:contain;transform:translate(-50%,-50%);filter:brightness(1.24) saturate(1.10);opacity:1}
#kj .kj-fx-flare{z-index:2;left:50%;top:49%;width:48%;height:78%;object-fit:contain;transform:translate(-50%,-50%);opacity:.92}
 #kj .kj-clash-media.striking .kj-fx-bolt{visibility:hidden}
#kj .kj-fx-thunder{top:11%;width:52%;height:87%;object-fit:contain;transform:translateX(-50%) scaleX(var(--side,1));opacity:.90;mask-image:linear-gradient(transparent,#000 10%,#000 94%,transparent)}
#kj .kj-fx-charge{aspect-ratio:1;object-fit:contain;transform:translate(-50%,-50%);opacity:.72}
#kj .kj-jade-backdrop-field{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none;mix-blend-mode:screen;-webkit-mask-image:linear-gradient(transparent,#000 9%,#000 92%,transparent);mask-image:linear-gradient(transparent,#000 9%,#000 92%,transparent)}
#kj .kj-pin587-full{display:none;position:absolute;left:50%;top:50%;width:min(96%,calc(91dvh * 16 / 9));aspect-ratio:16/9;transform:translate(-50%,-50%);pointer-events:none;background:var(--pin587-sheet) 0 0/500% 500% no-repeat;-webkit-mask-image:linear-gradient(to right,transparent,#000 11%,#000 89%,transparent),linear-gradient(to bottom,transparent,#000 13%,#000 87%,transparent);mask-image:linear-gradient(to right,transparent,#000 11%,#000 89%,transparent),linear-gradient(to bottom,transparent,#000 13%,#000 87%,transparent);-webkit-mask-composite:source-in;mask-composite:intersect}
#kj .kj-jade-backdrop-field.dueling .kj-pin587-full.is-flashing{display:block;animation:kj-pin587-frames .92s steps(1,end) both;filter:brightness(1.28) saturate(1.08);scale:1.12}
#kj:not(.rm,.still) .world.kj-clash-recoil{animation:kj-clash-recoil 255ms linear both}
@media(prefers-reduced-motion:reduce){#kj:not(.rm,.still) .world.kj-clash-recoil{animation:none}}
@keyframes kj-clash-recoil{
  0%{translate:0 0;scale:1}
  12%{translate:-1.05% .38%;scale:1.03}
  28%{translate:.98% -.42%;scale:1.03}
  45%{translate:-.72% .28%;scale:1.024}
  61%{translate:.42% -.18%;scale:1.014}
  80%{translate:-.18% .09%;scale:1.006}
  100%{translate:0 0;scale:1}
}
#kj .kj-jade-backdrop-field.dueling.fx-held .kj-pin587-full.is-flashing{animation-play-state:paused}
#kj:is(.rm,.still) .kj-jade-backdrop-field.dueling .kj-pin587-full.is-flashing{display:none}
@media(prefers-reduced-motion:reduce){#kj .kj-jade-backdrop-field.dueling .kj-pin587-full.is-flashing{display:none}}
#kj .kj-clash-bwb{display:none;position:absolute;inset:0;z-index:100;pointer-events:none;background:#000}
#kj .kj-clash-bwb.is-burst{display:block;animation:kj-clash-bwb 90ms step-end both;will-change:opacity}
#kj .kj-clash-bwb.is-burst::before{content:"";position:absolute;inset:0;background:#fff;animation:kj-clash-white 90ms step-end both;will-change:opacity}
#kj:is(.rm,.still) .kj-clash-bwb.is-burst{display:none}
@media(prefers-reduced-motion:reduce){#kj .kj-clash-bwb.is-burst{display:none}}
@keyframes kj-clash-bwb{
  from{opacity:1}
  to{opacity:0}
}
@keyframes kj-clash-white{
  0%{opacity:0}
  33.333333%{opacity:1}
  66.666667%,100%{opacity:0}
}
@keyframes kj-pin587-frames{
  0.00000000%{background-position:0% 0%}
  4.34782609%{background-position:25% 0%}
  8.69565217%{background-position:50% 0%}
  13.04347826%{background-position:75% 0%}
  17.39130435%{background-position:100% 0%}
  21.73913043%{background-position:0% 25%}
  26.08695652%{background-position:25% 25%}
  30.43478261%{background-position:50% 25%}
  34.78260870%{background-position:75% 25%}
  39.13043478%{background-position:100% 25%}
  43.47826087%{background-position:0% 50%}
  47.82608696%{background-position:25% 50%}
  52.17391304%{background-position:50% 50%}
  56.52173913%{background-position:75% 50%}
  60.86956522%{background-position:100% 50%}
  65.21739130%{background-position:0% 75%}
  69.56521739%{background-position:25% 75%}
  73.91304348%{background-position:50% 75%}
  78.26086957%{background-position:75% 75%}
  82.60869565%{background-position:100% 75%}
  86.95652174%{background-position:0% 100%}
  91.30434783%{background-position:25% 100%}
  95.65217391%{background-position:50% 100%}
  100%{background-position:50% 100%}
}
#kj .field:has(.kj-orb-contact){overflow:visible}
#kj .kj-orb-contact{position:absolute;pointer-events:none;z-index:3}
#kj .kj-jade-glint-clip{display:block;position:absolute;inset:-70.62%;z-index:2;overflow:hidden;pointer-events:none;mix-blend-mode:screen}
#kj .kj-jade-glint-atlas{display:block;position:absolute;top:0;left:0;width:400%;height:400%;max-width:none;max-height:none;pointer-events:none;animation:kj-jade-glint 600ms steps(1,end) 1 both;will-change:transform}
@keyframes kj-jade-glint{0.000000000%{transform:translate3d(0%,0%,0)}6.666666667%{transform:translate3d(-25%,0%,0)}13.333333333%{transform:translate3d(-50%,0%,0)}20.000000000%{transform:translate3d(-75%,0%,0)}26.666666667%{transform:translate3d(0%,-25%,0)}33.333333333%{transform:translate3d(-25%,-25%,0)}40.000000000%{transform:translate3d(-50%,-25%,0)}46.666666667%{transform:translate3d(-75%,-25%,0)}53.333333333%{transform:translate3d(0%,-50%,0)}60.000000000%{transform:translate3d(-25%,-50%,0)}66.666666667%{transform:translate3d(-50%,-50%,0)}73.333333333%{transform:translate3d(-75%,-50%,0)}80.000000000%{transform:translate3d(0%,-75%,0)}86.666666667%{transform:translate3d(-25%,-75%,0)}93.333333333%{transform:translate3d(-50%,-75%,0)}100%{transform:translate3d(-50%,-75%,0);visibility:hidden}}
#kj .kj-fx-surge{height:auto;aspect-ratio:7/4;transform:translate(-50%,-50%);object-fit:contain}
#kj .sijing-slash{position:absolute;left:43%;top:20%;width:48%;height:auto;aspect-ratio:236/185;
  pointer-events:none;z-index:1;transform:scaleX(-1);background:var(--fx43) 0 0/700% 100% no-repeat;
  animation:kj-sijing-slash .42s steps(7,end) both;mix-blend-mode:screen}
@keyframes kj-sijing-slash{from{background-position-x:0}to{background-position-x:116.6667%}}
#kj.rm .sijing-slash,#kj.still .sijing-slash{display:none}
@media(prefers-reduced-motion:reduce){#kj .sijing-slash{display:none}}
#kj :is(.kj-fx-speed,.kj-fx-center-crack){position:absolute;z-index:2;display:none;pointer-events:none;overflow:visible;opacity:0}
#kj .kj-fx-speed{inset:0;width:100%;height:100%;transform-origin:50% 50%;clip-path:inset(13% 0 9% 0)}
#kj .kj-fx-center-crack{left:50%;top:49%;width:27%;height:62%;transform:translate(-50%,-50%)}
#kj .kj-fx-center-sparks{display:none;position:absolute;left:50%;top:48%;z-index:3;width:min(43%,530px);height:51%;transform:translate(-50%,-50%);pointer-events:none;mix-blend-mode:screen;opacity:0}
#kj .kj-clash-media.dueling .kj-fx-center-sparks{display:block;animation:kj-center-sparks 2.3s 85ms ease-out infinite both}
#kj .kj-clash-media.dueling.fx-held .kj-fx-center-sparks{animation-play-state:paused}
@keyframes kj-center-sparks{
  0%{opacity:0;transform:translate(-50%,-50%) scale(.52)}
  6%{opacity:.95}
  15%{opacity:.55}
  24%,100%{opacity:0;transform:translate(-50%,-50%) scale(1.17)}
}
#kj .kj-fx-center-arc{display:none;position:absolute;left:50%;top:48%;z-index:3;width:min(var(--arc-size,44%),640px);aspect-ratio:384/290;transform:translate(-50%,-50%) rotate(var(--arc-angle,0deg));pointer-events:none;mix-blend-mode:screen;background:var(--center-arc) 0 0/900% 100% no-repeat;opacity:0}
#kj .kj-clash-media.dueling .kj-fx-center-arc.is-arc{display:block;animation:kj-center-arc .38s linear both}
#kj .kj-clash-media.dueling.fx-held .kj-fx-center-arc.is-arc{animation-play-state:paused}
@keyframes kj-center-arc{
  0%{opacity:1;background-position-x:0;animation-timing-function:steps(8,end)}
  86%{opacity:1;background-position-x:100%}
  100%{opacity:0;background-position-x:100%}
}
#kj .kj-crack-rim{opacity:.76;stroke-dasharray:1;animation:kj-crack-draw .19s 115ms ease-out both}
#kj .kj-crack-branch{opacity:.93}
#kj .kj-clash-media.dueling .kj-fx-speed{display:block;animation:kj-edge-sweep 1.18s cubic-bezier(.23,.6,.35,1) both}
#kj .kj-clash-media.dueling .kj-fx-center-crack{display:block;animation:kj-center-crack .53s 100ms linear both}
#kj .kj-clash-media.dueling .kj-crack-trace{stroke-dasharray:1;animation:kj-crack-draw .19s 115ms ease-out both}
#kj .kj-clash-media.dueling .kj-crack-branch{animation:kj-crack-branch .24s 195ms ease-out both}
#kj .kj-clash-media.fx-held :is(.kj-fx-speed,.kj-fx-center-crack,.kj-crack-rim,.kj-crack-trace,.kj-crack-branch){animation-play-state:paused}
@keyframes kj-edge-sweep{0%{transform:scale(.89);opacity:0}15%{opacity:.59}48%{opacity:.37}100%{transform:scale(1.12);opacity:0}}
@keyframes kj-center-crack{0%{opacity:0}15%,51%{opacity:1}72%{opacity:.82}100%{opacity:0}}
@keyframes kj-crack-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes kj-crack-branch{0%{opacity:0}34%{opacity:.88}100%{opacity:0}}
#kj.rm .kj-clash-media :is(video,.kj-fx-center-crack,.kj-fx-center-sparks,.kj-fx-center-arc,.kj-fx-speed),#kj.still .kj-clash-media :is(video,.kj-fx-center-crack,.kj-fx-center-sparks,.kj-fx-center-arc,.kj-fx-speed){display:none!important}
@media(prefers-reduced-motion:reduce){#kj .kj-clash-media :is(video,.kj-fx-center-crack,.kj-fx-center-sparks,.kj-fx-center-arc,.kj-fx-speed){display:none!important}}
#kj .sky,#kj .mid,#kj .ground{display:none}
#kj .sky{position:absolute;inset:0 0 38% 0;background:linear-gradient(#2a2238,#5a3a3a 70%,#7a4a3a)}
#kj .mid{position:absolute;left:0;right:0;bottom:30%;height:30%;background:repeating-linear-gradient(90deg,#2b2630 0 8%,#34303a 8% 13%,#262229 13% 21%)}
#kj .ground{position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(#3a2e2a,#241c1a)}
#kj .fighter{position:absolute;bottom:20%;transition:transform .18s}
#kj .bifang{left:1.5%;bottom:19%;width:36%;height:64%}
#kj .kaiju{right:9%;width:21%;height:62%}
/* Tighter two-shot on the modeled duel only. Keep the city and HUD at their
   original scale; the model cameras refit inside these wider, taller slots. */
#kj[data-kaiju=zhuyan] .bifang.has-model{left:.5%;bottom:17%;width:41%;height:74%}
#kj[data-kaiju=zhuyan] .kaiju.has-model{right:7%;bottom:18%;width:25%;height:72%}
@media (max-aspect-ratio:3/2){
  #kj[data-kaiju=zhuyan] .bifang.has-model{left:0;width:42%}
  #kj[data-kaiju=zhuyan] .kaiju.has-model{right:5%;width:28%}
}

/* Use the complete illustration until the stage and both actors can replace it together. */
#kj[data-kaiju=zhuyan]:not(.painted):not(:has(.bifang.has-model):has(.kaiju.has-model)) .world>:not(.bgimg,.kj-clash-media),
#kj[data-kaiju=zhuyan]:not(.painted):not(.city-ready,.city-webgl) .fighter{visibility:hidden}
#kj[data-kaiju=zhuyan]:not(.painted):not(:has(.bifang.has-model):has(.kaiju.has-model)) .bgimg{visibility:visible}
#kj.illustrated .bgimg{background:var(--kj-scene) center 23%/cover;filter:blur(15px) brightness(.47);transform:scale(1.12)}
#kj.illustrated .kaiju{right:0;bottom:0;width:min(63vw,138vh);height:100%;background:var(--kj-scene) center 6%/cover no-repeat;
  mask-image:linear-gradient(90deg,transparent,#000 29%);-webkit-mask-image:linear-gradient(90deg,transparent,#000 29%)}
#kj[data-kaiju=kui] .kaiju,#kj[data-kaiju=zhulong] .kaiju{background-position:center top}
#kj.illustrated .world::after{content:"";position:absolute;inset:0;background:linear-gradient(#040e2188,transparent 30% 66%,#030c1ec9);pointer-events:none}
#kj.illustrated .bifang{left:2%;width:40%;height:72%;bottom:12%}
#kj.illustrated .bifang:not(.has-model){background:var(--kj-bird) left center/auto 100% no-repeat;mask-image:linear-gradient(90deg,#000 65%,transparent);-webkit-mask-image:linear-gradient(90deg,#000 65%,transparent)}
#kj .city-canvas,#kj .city-layers,#kj .city-layer{position:absolute;inset:0;pointer-events:none}
#kj .city-layer{background:var(--kj-layer) center center/cover no-repeat}
#kj .city-fore{position:absolute;inset:0;pointer-events:none}
#kj .city-layers{visibility:hidden;isolation:isolate}
#kj .city-fore{visibility:hidden;isolation:isolate}
#kj.city-ready .city-layers,#kj.city-ready .city-fore{visibility:visible}
#kj .city-canvas{width:100%;height:100%;visibility:hidden}
#kj.city-webgl .city-canvas{visibility:visible}
#kj.city-webgl .city-layers,#kj.city-webgl .city-fore,#kj.city-webgl .bgimg,
#kj.city-ready .bgimg{visibility:hidden}
#kj .fighter .kaiju-model{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#kj .fighter.has-model.guard .kaiju-model{filter:drop-shadow(0 0 4px #7ad) drop-shadow(0 0 7px #7ad)}
#kj .fighter.idle{animation:kjbob 1.2s ease-in-out infinite}
#kj .fighter.hit{filter:brightness(2.2)}
#kj .fighter.lunge-p{transform:translateX(30vw)}#kj .fighter.lunge-c{transform:translateX(-30vw)}

#kj .fighter.lunge-p,#kj .fighter.lunge-c{animation:none}
#kj .giant-hit-star{position:absolute;left:var(--hit-x,26%);top:52%;z-index:2;width:min(32vw,48vh,330px);aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;mix-blend-mode:screen;background:var(--giant-hit) left center/900% 100% no-repeat;animation:giantHitStar .32s steps(8,end) both}
@keyframes giantHitStar{to{background-position:100% center}}
#kj.is-user-paused .giant-hit-star{animation-play-state:paused}
#kj.still .giant-hit-star{display:none}
@media(prefers-reduced-motion:reduce){#kj .giant-hit-star{display:none}}
#kj .k-impact{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}
#kj .k-impact>i{position:absolute;left:var(--ix);top:var(--iy);display:block;opacity:0}
#kj .k-impact .k-slice{width:min(var(--spread),43vw);height:clamp(24px,8vh,68px);transform-origin:50% 50%;background:linear-gradient(95deg,transparent 4%,var(--edge) 30%,var(--flare) 61%,#fff5 76%,transparent 92%);clip-path:polygon(0 73%,23% 48%,4% 50%,49% 29%,36% 33%,88% 9%,72% 25%,100% 8%,86% 47%,64% 65%,79% 62%,39% 90%);animation:kjSlice .48s cubic-bezier(.13,.55,.35,1) both}
#kj .k-impact .k-wave{width:clamp(78px,26vw,385px);aspect-ratio:2.9;border:2px solid var(--edge);border-radius:50%;box-shadow:0 0 17px var(--edge),inset 0 0 18px var(--edge);animation:kjWave .64s ease-out both}
#kj .k-impact .k-dust{width:clamp(95px,24vw,350px);aspect-ratio:2.6;border-radius:50%;background:radial-gradient(ellipse,var(--dust),transparent 65%);animation:kjDust .68s ease-out both}
#kj .k-impact .k-spark{width:clamp(4px,1vw,14px);height:3px;border-radius:50%;background:var(--flare);box-shadow:0 0 6px var(--edge);animation:kjSpark .52s ease-out both}
@keyframes kjSlice{0%{opacity:0;transform:translate(-75%,-40%) rotate(var(--tilt)) scale(.32)}29%{opacity:.92}100%{opacity:0;transform:translate(-44%,-61%) rotate(var(--tilt)) scale(1.08)}}
@keyframes kjWave{0%{opacity:0;transform:translate(-50%,-50%) scale(.28)}20%{opacity:.7}100%{opacity:0;transform:translate(-50%,-50%) scale(1.3)}}
@keyframes kjDust{0%{opacity:0;transform:translate(-50%,-24%) scale(.4)}30%{opacity:.55}100%{opacity:0;transform:translate(-50%,-65%) scale(1.3)}}
@keyframes kjSpark{0%{opacity:0;transform:translate(-50%,-50%) rotate(var(--angle))}20%{opacity:.95}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) rotate(var(--angle))}}
#kj .k-impact.still>i{animation:none;opacity:.42;transform:translate(-50%,-50%) rotate(var(--tilt))}
#kj .k-impact.still .k-slice,#kj .k-impact.still .k-spark{display:none}

#kj .fighter.guard:after{box-shadow:0 0 0 3px #7ad}
@keyframes kjbob{50%{transform:translateY(-1.2%)}}

#kj .k-signature{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;width:100%;height:100%}
#kj .k-signature .fire-fan{transform-origin:0 0;animation:kSigFan 720ms cubic-bezier(.12,.71,.18,1) both}
#kj .k-signature .feather{animation:kSigFeather 420ms ease-in both;animation-delay:var(--stagger)}
#kj .k-signature .impact-kernel{transform-origin:0 0;animation:kSigKernel 430ms cubic-bezier(.03,.75,.2,1) both}
#kj .k-signature .chip{animation:kSigChips 690ms cubic-bezier(.13,.63,.45,1) both}
#kj .k-signature .heat-tail{transform-origin:0 0;animation:kSigHeat 800ms cubic-bezier(.1,.53,.4,1) both}
@keyframes kSigKernel{0%{opacity:1;transform:scale(.24)}24%{opacity:.95}100%{opacity:0;transform:scale(1.75,.85)}}
@keyframes kSigChips{0%{opacity:0;transform:translate(0,0) scale(.25)}14%{opacity:1}70%{opacity:.92}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--twist,0deg))}}
@keyframes kSigHeat{0%{opacity:0;transform:scale(.12,.3)}23%{opacity:.87}100%{opacity:0;transform:scale(1.5,1.15)}}
#kj .k-signature .fissures{transform-origin:0 0;animation:kSigGround 770ms ease-out both}
#kj .k-signature .dust-burst{transform-origin:0 0;animation:kSigDust 800ms ease-out both}
#kj .k-signature .flying-rock{animation:kSigRock 550ms ease-in both}
#kj .k-signature.still g{animation:none}
#kj .k-signature.still .chip{display:none}
#kj .k-signature.still .feather{transform:translate(34px,var(--level))}
#kj .k-signature.still .flying-rock{transform:translate(-45px,-15px)}
#kj .k-signature.still{opacity:.72}
@keyframes kSigFan{0%{opacity:.85;transform:scale(.17,.42)}28%{opacity:1}100%{opacity:0;transform:scale(1.51,1.22)}}
@keyframes kSigFeather{0%{opacity:0;transform:translate(0,var(--level)) scale(.72)}12%{opacity:1}77%{opacity:1}100%{opacity:0;transform:translate(455px,var(--level))}}
@keyframes kSigGround{0%{opacity:.85;transform:scale(.08,.35)}28%{opacity:1}100%{opacity:0;transform:scale(1.45,1.05)}}
@keyframes kSigDust{0%{opacity:0;transform:scale(.09,.2)}28%{opacity:.9}100%{opacity:0;transform:scale(1.45,1.55) translate(-20px,-12px)}}
@keyframes kSigRock{0%{opacity:1;transform:translate(0,0)}50%{transform:translate(-178px,-61px)}88%{opacity:1}100%{opacity:0;transform:translate(-540px,50px)}}

#kj .hud{z-index:3;position:absolute;left:0;right:0;top:0;padding:calc(4px + var(--kj-safe-top,env(safe-area-inset-top,0px))) calc(var(--kj-safe-right,env(safe-area-inset-right,0px)) + 10px) 0 calc(var(--kj-safe-left,env(safe-area-inset-left,0px)) + 10px);display:flex;gap:10px;align-items:flex-start;pointer-events:none}
#kj .side{flex:1;min-width:0}#kj .side.r{text-align:right}
#kj .nm{font-size:14px;line-height:18px;text-shadow:0 1px 3px #000}
#kj .bar{height:14px;background:#000a;border:1px solid #f3d9a8;border-radius:7px;overflow:hidden}
#kj .bar i{display:block;height:100%;width:100%;background:linear-gradient(#F7B25A,#E88826 55%,#B8651A);border-right:2px solid #FFD9A0}
#kj .side.r .bar i{background:linear-gradient(#A8472F,#7A2E1F 55%,#4F1B12);margin-left:auto;border-right:0;border-left:2px solid #D98A5E}
#kj .bar i.low{background:repeating-linear-gradient(115deg,#E88826 0 8px,#8a4a12 8px 14px)}
#kj .side.r .bar i.low{background:repeating-linear-gradient(115deg,#7A2E1F 0 8px,#3a120b 8px 14px)}
#kj .pips{display:flex;gap:4px;margin-top:3px;align-items:center}#kj .side.r .pips{justify-content:flex-start;flex-direction:row-reverse}
#kj .pips b{width:22px;height:14px;border-radius:3px;background:#fff2;border:1px solid #fff6}
#kj .pips b.on{background:linear-gradient(#ffe38a,#ffb020);border-color:#fff3c0;box-shadow:0 0 6px #ffd23c}
#kj .pips span{font-size:14px;font-weight:800;line-height:14px;margin:0 4px;text-shadow:0 1px 3px #000;font-variant-numeric:tabular-nums}
#kj .mid-hud{width:min(250px,42vw);text-align:center;flex:none}
#kj .mid-hud .rd{font-size:13px;line-height:15px;opacity:.9}
#kj .tug{position:relative;width:250px;height:22px;margin:2px auto 0;border:2px solid #f3d9a8;border-radius:11px;overflow:hidden;background:#7A2E1F}
#kj .tug i{position:absolute;left:0;top:0;bottom:0;width:50%;background:linear-gradient(#F7B25A,#E88826);transition:width .15s}
#kj .tug b.sc{position:absolute;inset:0;font-size:16px;font-weight:800;line-height:18px;text-align:center;white-space:nowrap;text-shadow:0 1px 3px #000,0 0 4px #000}
#kj.rm .tug i{transition:none}
#kj .marks{position:absolute;left:0;right:0;top:78px;bottom:30px;pointer-events:none}
#kj .cm{position:absolute;width:96px;height:96px;margin:-48px 0 0 -48px;border:4px solid #d9643a;border-radius:50%;opacity:.7;animation:kjrip .4s ease-out forwards}
#kj .cm:before{content:"";position:absolute;inset:8px;background:repeating-linear-gradient(115deg,transparent 0 11px,#d9643a 11px 16px);clip-path:circle(50%)}
@keyframes kjrip{0%{transform:scale(.4);opacity:.7}100%{transform:scale(1.15);opacity:0}}
#kj .fighter.cpuhit{filter:sepia(1) saturate(7) hue-rotate(-35deg) brightness(1.3)}
#kj .banner{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:28px;font-weight:800;text-shadow:0 2px 8px #000;pointer-events:none}
#kj .banner small{display:block;font-size:14px;font-weight:600;opacity:.85}
#kj .field{position:absolute;left:calc(var(--kj-safe-left,env(safe-area-inset-left,0px)) + 8px);right:calc(var(--kj-safe-right,env(safe-area-inset-right,0px)) + 8px);top:78px;bottom:calc(var(--kj-safe-bottom,env(safe-area-inset-bottom,0px)) + 30px);overflow:hidden;pointer-events:none}
#kj .field .targets{position:absolute;inset:0;z-index:1;pointer-events:none}
#kj .tg{position:absolute;border-radius:50%;border:3px solid #f0cf80;box-shadow:0 0 0 2px #3a2410,0 0 16px 2px rgba(70,230,255,.55),inset 0 0 10px #000a;display:none;pointer-events:auto;touch-action:none}
#kj .tg:before{content:"";position:absolute;left:50%;top:50%;width:22%;height:22%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#eaffff 0,#5ff0ff 45%,#168a9c 100%);box-shadow:0 0 12px #4ff}
#kj .tg.L{background:radial-gradient(circle,#0b2c36 0 30%,#d9a84e 32% 42%,#0b2c36 44% 60%,#c28a38 62% 100%)}
#kj .tg.M{background:radial-gradient(circle,#0b2c36 0 52%,#d9a84e 54% 100%)}#kj .tg.M:before{width:30%;height:30%}
#kj .tg.S{background:#6b4a22}#kj .tg.S:before{width:76%;height:76%}
#kj .tg.on{display:block;animation:kjpop .18s cubic-bezier(.2,1.6,.4,1) both}
#kj .tg.fake{background:radial-gradient(circle,#2a0a08,#7A2E1F);border-color:#b86a4a;box-shadow:0 0 12px #7A2E1F}#kj .tg.fake:before{width:46%;height:46%;background:#140403;box-shadow:none}
#kj .tg.gone{display:block;pointer-events:none;filter:grayscale(1) brightness(.55);animation:kjfade .25s ease-out both}
@keyframes kjpop{0%,100%{transform:scale(1)}55%{transform:scale(1.10)}}
@keyframes kjfade{0%{opacity:.8}100%{opacity:0}}
#kj.clashing .bgimg:after{background:linear-gradient(#000c,#000d 60%,#000e)}
#kj .aura{position:absolute;inset:0;pointer-events:none;opacity:0}
#kj.clashing .aura{opacity:1;animation:kjpulse 1.1s ease-in-out infinite}
#kj.clashing.last .aura{animation-duration:.3s}
#kj.rm .aura{animation:none}
#kj .aura i{position:absolute;top:0;bottom:0;width:22%;opacity:var(--o,.5)}
#kj .aura .al{left:0;background:linear-gradient(90deg,#E88826,transparent)}
#kj .aura .ar{right:0;background:linear-gradient(270deg,#7A2E1F,transparent)}
@keyframes kjpulse{50%{opacity:.55}}
#kj .rush{position:absolute;inset:0;pointer-events:none;display:none;align-items:center;justify-content:center}
#kj .rush.on{display:flex}
/* Two thin angled rails give the title direction without covering either giant. */
#kj .rush{isolation:isolate;z-index:3;inset:0 0 17%}
#kj .rush u{position:absolute;top:50%;height:clamp(9px,3vh,22px);width:19%;
  transform:translateY(-50%) scaleX(var(--flip));background:linear-gradient(90deg,transparent,var(--rush-edge) 94%);
  clip-path:polygon(0 46%,90% 46%,98% 0,100% 0,92% 59%,41% 59%,32% 100%,30% 100%,39% 59%,0 59%);
  animation:kjRailIn .24s ease-out both}
#kj .rush .rl{right:calc(50% + min(15vw,112px));--flip:1;--entry:-18%;--rush-edge:#ffcf83}
#kj .rush .rr{left:calc(50% + min(15vw,112px));--flip:-1;--entry:18%;--rush-edge:#ff927c}
@keyframes kjRailIn{from{opacity:0;transform:translate(var(--entry),-50%) scaleX(var(--flip))}to{opacity:1;transform:translate(0,-50%) scaleX(var(--flip))}}
#kj.rm .rush u,#kj.still .rush u{animation:none}
#kj .rush span{position:relative;z-index:1;display:grid;place-items:center;max-width:70vw;padding:3px 12px;font-size:clamp(21px,6.8vh,39px);
  font-weight:950;line-height:1.18;letter-spacing:.095em;text-align:center;color:#fff2d4;transform:skewX(-7deg);
  text-shadow:0 2px 1px #170e0a,0 0 5px #16100e,0 0 12px #110907,0 0 18px #000}
#kj .cd{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);font-size:22px;font-weight:900;color:#ff6a4a;text-shadow:0 2px 6px #000;display:none;pointer-events:none}
#kj.last .cd{display:block}
#kj .tg.out.on{animation:kjout .28s cubic-bezier(.2,1.3,.4,1) both}
@keyframes kjout{0%{transform:translate(var(--ox),var(--oy)) scale(.15);opacity:0}100%{transform:none;opacity:1}}
#kj.rm .tg.on,#kj.rm .tg.out.on{animation:none}
#kj.dim .sky{filter:brightness(.55)}
#kj .acts{position:absolute;left:0;right:0;bottom:44px;display:flex;justify-content:center;gap:14px}
#kj .acts button,#kj .ctl button{min-width:120px;min-height:56px;font:700 16px system-ui;color:#fff;background:#2a5fb0;border:3px solid #9cf;border-radius:12px}
#kj .acts button.big{background:#a8322e;border-color:#f99}#kj .acts button.wait{background:#4a4a52;border-color:#bbb}
#kj .acts button:disabled{filter:grayscale(1) brightness(.6)}
#kj.touch .acts kbd{display:none}
#kj .acts kbd{font-size:11px;opacity:.8;margin-left:6px}
#kj .ctl{position:absolute;left:10px;bottom:10px}
#kj .ctl button{min-width:84px;min-height:44px;font-size:14px;background:#35705a;border-color:#8fd}
#kj .sup{position:absolute;left:10px;bottom:58px;display:none;flex-direction:column;gap:4px}
#kj .sup.on{display:flex}#kj .sup button{min-height:34px;font-size:12px;background:#35705a;color:#fff;border:2px solid #8fd;border-radius:8px;padding:0 10px}
#kj .tell{position:absolute;left:50%;top:22%;transform:translateX(-50%);padding:6px 18px;border:4px solid #7ad;border-radius:10px;font-size:20px;font-weight:800;background:#0008;display:none}
#kj .tell.big{border-color:#e55}#kj .tell.on{display:block}
#kj .k-clash-bolts{position:absolute;left:0;top:15.3846%;width:100%;height:61.5385%;display:none;mix-blend-mode:screen;pointer-events:none}
#kj.clashing .k-clash-bolts{display:block}
/* The contact ring is separate from the original Screen sprite. Neither can accept input. */
#kj .kj-orb-contact.cpu-contact{z-index:4}
#kj .kj-cpu-jade-tap{position:absolute;inset:0;pointer-events:none;z-index:4}
#kj .kj-cpu-jade-asset{position:absolute;left:50%;top:50%;width:clamp(44px,155%,124px);aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;background:var(--cpu-contact-asset) 0 0/500% 200% no-repeat;mix-blend-mode:screen;animation:kj-cpu-tap-frames var(--cpu-contact-time) steps(1,end) 1 both}
#kj .kj-cpu-jade-ring{position:absolute;left:50%;top:50%;width:clamp(27px,81%,65px);aspect-ratio:1;transform:translate(-50%,-50%);border:2px solid #b8ff94;border-radius:50%;box-shadow:0 0 0 2px #092922,0 0 13px #49ef9d}
#kj .kj-cpu-jade-cursor{position:absolute;left:50%;top:50%;width:34px;height:36px;overflow:visible;filter:drop-shadow(0 2px 2px #081b15);animation:kj-cpu-tap-cursor 170ms ease-out both}
#kj .kj-cpu-jade-label{position:absolute;left:50%;top:calc(50% - 14px);transform:translate(-50%,-100%);font:900 13px/1 system-ui,sans-serif;letter-spacing:.06em;color:#f3fff3;background:#0b3022;border:1px solid #afff9d;border-radius:5px;padding:4px 7px;white-space:nowrap;box-shadow:0 1px 5px #07170f}
@keyframes kj-cpu-tap-cursor{0%{transform:translate(6px,7px)}24%,100%{transform:translate(-2px,-2px)}}

@keyframes kj-cpu-tap-frames{0%{background-position:0 0}10%{background-position:25% 0}20%{background-position:50% 0}30%{background-position:75% 0}40%{background-position:100% 0}50%{background-position:0 100%}60%{background-position:25% 100%}70%{background-position:50% 100%}80%{background-position:75% 100%}90%,100%{background-position:100% 100%}}
#kj .kj-orb-contact.still :is(.kj-cpu-jade-label,.kj-cpu-jade-ring){animation:none;box-shadow:none}


#kj .card{position:absolute;inset:0;background:#000d;display:none;align-items:center;justify-content:center;flex-direction:column;gap:6px;font-size:40px;font-weight:800;letter-spacing:2px}
#kj .card.on{display:flex}#kj .card small{font-size:14px;opacity:.7;font-weight:600}
#kj .card .txt{font-size:30px;text-align:center;padding:0 16px}
#kj .end{position:absolute;inset:0;background:#000b;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-size:44px;font-weight:800}
#kj .end.on{display:flex}#kj .end div{display:flex;gap:14px}#kj .end button{min-width:120px;min-height:48px;font:700 16px system-ui;color:#fff;background:#2a5fb0;border:3px solid #9cf;border-radius:10px}
#kj .hint{position:absolute;left:50%;transform:translateX(-50%);bottom:5px;max-width:calc(100% - 220px);font-size:13px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.85;text-shadow:0 1px 3px #000;pointer-events:none}
#kj .rot{position:absolute;inset:0;background:#000e;display:none;align-items:center;justify-content:center;font-size:28px;font-weight:800;z-index:5}
/* Keep pause above the film and external ultimate layers, not in the combat HUD. */
.kj-pause-ui{position:fixed;inset:0;z-index:9016;pointer-events:none;color:#fff4de;font:800 16px/1.3 system-ui,sans-serif}
.kj-pause-ui .kj-pause-toggle,.kj-pause-ui .kj-music-toggle{top:calc(6px + var(--kj-safe-top,var(--safe-t)));right:max(6px,var(--kj-safe-right,env(safe-area-inset-right,0px)))}
.kj-pause-ui > .kj-music-toggle{right:calc(max(6px,var(--kj-safe-right,env(safe-area-inset-right,0px))) + 44px)}
.kj-pause-ui[hidden],.kj-pause-ui .kj-pause-panel[hidden],.kj-pause-ui button[hidden]{display:none}
/* Restore the original HUD spacing. Only mirror the energy row. */
#kj .hud{padding-right:calc(var(--kj-safe-right,env(safe-area-inset-right,0px)) + 108px)}
#kj .side.l .pips{justify-content:flex-start}
#kj .side.r .pips{justify-content:flex-start;flex-direction:row-reverse}
@media(max-width:680px){#kj .hud{padding-right:calc(var(--kj-safe-right,env(safe-area-inset-right,0px)) + 98px)}}

.kj-pause-panel{
  position:absolute;inset:0;display:grid;place-items:center;pointer-events:auto;touch-action:manipulation;
  background:radial-gradient(ellipse,#040b15a8,#020712e8);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);
  --gold:#ffdb8f;--cut:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);
}
.kj-pause-round{color:#ffdb8f;font-size:clamp(12px,3.4dvh,16px);letter-spacing:.06em}
.kj-pause-duel{display:flex;position:relative;isolation:isolate;border-block:1px solid #c39b5859;overflow:hidden;background:#081528}
.kj-pause-side{
  --accent:#ffbe55;position:relative;width:50%;height:clamp(114px,40dvh,210px);
  display:flex;flex-direction:column;justify-content:end;gap:5px;padding:0 5% clamp(10px,3.5dvh,18px);
}
.kj-pause-side:last-child{--accent:#ff8975;text-align:right}
.kj-pause-side .kj-plate{position:absolute;inset:0 -5% 0 0;z-index:-1;overflow:hidden;background:radial-gradient(ellipse at top,#ac4e1c,#142033 89%)}
.kj-pause-side:last-child .kj-plate{inset:0 0 0 -5%;background:radial-gradient(ellipse at top,#345576,#101d2b 89%);clip-path:polygon(9.52% 0,100% 0,100% 100%,0 100%)}
.kj-plate canvas{width:100%;height:100%;object-fit:cover;object-position:50% 21%}
.kj-pause-side:last-child canvas{object-position:50% 5%}
.kj-pause-frame[data-enemy=dijiang] .kj-pause-side:last-child canvas{object-position:50% 33%}
.kj-plate:after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 22%,#050d19ad 57%,#050d19 94%)}
.kj-pause-duel:after{content:"";position:absolute;inset:0;background:linear-gradient(#926637,#ffe69c,#ae7431);clip-path:polygon(52.35% 0,52.65% 0,47.65% 100%,47.35% 100%)}
.kj-pause-name{font:900 clamp(15px,4.8dvh,24px)/1.2 serif;text-shadow:0 1px 4px #000}
.kj-pause-health{height:5px;transform:skew(-22deg);box-shadow:0 0 0 1px #fff3ce66;background:#06101c}
.kj-pause-health i{display:block;height:100%;background:linear-gradient(0deg,var(--accent),#fff0be)}
.kj-pause-side:last-child i{margin-left:auto}
.kj-pause-stats{display:flex;align-items:center;justify-content:space-between;gap:4px;font:700 clamp(11px,3.3dvh,15px)/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums}
.kj-pause-stats span:last-child{color:var(--accent)}
.kj-pause-actions button svg{height:1em;width:1em;fill:currentColor;flex:none}

#kj.is-user-paused *,#kj.is-user-paused *::before,#kj.is-user-paused *::after,
body:has(#kj.is-user-paused) #cutin,body:has(#kj.is-user-paused) #cutin *,body:has(#kj.is-user-paused) #cutin::before,body:has(#kj.is-user-paused) #cutin::after{animation-play-state:paused!important}
/* Story interludes use the same controls but leave the actual fight visible. */
#kj > #story.kj-story{position:absolute;--story-gutter:max(8px,var(--kj-safe-left,env(safe-area-inset-left,0px)),var(--kj-safe-right,env(safe-area-inset-right,0px)));inset:auto var(--story-gutter) calc(var(--kj-safe-bottom,env(safe-area-inset-bottom,0px)) + 12px) var(--story-gutter);
  margin-inline:auto;width:min(660px,78%,calc(100% - 2 * var(--story-gutter)));transform:none;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;
  padding:7px 9px;background:#0a1520f7;border-block-start:1px solid #deb572;box-shadow:0 6px 21px #0008;z-index:40;cursor:pointer}
#kj > #story.kj-story .st-img{display:none}
#kj > #story.kj-story.st-speaking{--face:clamp(38px,14vh,60px);padding-left:calc(var(--face) + 20px);min-height:calc(var(--face) + 12px)}
#kj > #story.kj-story .st-bust{position:absolute;left:9px;top:50%;translate:0 -50%;height:var(--face);width:var(--face);border-radius:50%;background:#12202c;border:1.5px solid #e5c88e;box-shadow:0 0 0 2px #081322,0 0 0 3px #d9af6860;object-fit:cover;object-position:50% 10%;mask-image:none;pointer-events:none}
#kj > #story.kj-story .st-cap{position:static;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;column-gap:8px;background:none;border:0;padding:2px 0;font:650 clamp(13px,3.7vh,17px)/1.28 system-ui,sans-serif}
#kj > #story.kj-story .st-who{grid-column:1 / -1;margin:0 0 3px;padding:0;display:flex;gap:5px;background:none;color:#ffd594;border-radius:0;box-shadow:none;letter-spacing:.05em;font-size:12px}
#kj > #story.kj-story .st-who[hidden]{display:none}
#kj > #story.kj-story .st-who img{height:22px;width:22px;border:0}
#kj > #story.kj-story .st-who img[hidden]+b{padding:0}
#kj > #story.kj-story p{grid-column:1 / -1;margin:0;max-height:3.9em;overflow:auto;overflow-wrap:anywhere}
#kj > #story.kj-story .st-foot{grid-column:1 / -1;margin-top:2px;color:#ead7b2}
#kj > #story.kj-story .st-foot small{font-size:11px}
#kj > #story.kj-story .st-actions{position:static;display:flex;align-items:center;gap:4px}
#kj > #story.kj-story .st-mode,#kj > #story.kj-story .st-skip{min-width:44px;min-height:44px;padding:0 7px;font-size:12px}
@media (orientation:portrait){#kj:has(> #story.kj-story) .rot,#kj .rot{display:flex;z-index:41}#kj .kj-banter,.kj-pause-ui{display:none}}
`;

// Request the short sprite during arena setup, not on the first tap.
export const JADE_GLINT_MS = 600;
const CPU_SPRITE_MS = 500;
export const CPU_TAP_MS = 780;
const cpuTapURL = () => 'assets/runtime/ui/kaiju_cpu_tap.webp?v=' + (globalThis.EW?.VERSION ?? '');
const jadeGlintURL = () => 'assets/runtime/fx/jade-hit-6685380890-compact.webp?v=' + (globalThis.EW?.VERSION ?? '');

export function buildView(root = document.body, _rotateArt = false, slug = '') {
  document.getElementById('kj')?.remove();
  if (!document.getElementById('kj-css')) { const s = document.createElement('style'); s.id = 'kj-css'; s.textContent = CSS; document.head.appendChild(s); }
  const el = document.createElement('div'); el.id = 'kj';
  el.innerHTML = `<div class="world"><div class="bgimg"></div><div class="city-layers"></div><div class="sky"></div><div class="mid"></div><div class="ground"></div>
  <div class="fighter bifang idle" data-f="p"></div><div class="fighter kaiju idle" data-f="c"></div><div class="city-fore"></div></div><div class="marks"></div><div class="field"><div class="targets"></div></div>
  <div class="hud"><div class="side l"><div class="nm"></div><div class="bar"><i></i></div><div class="pips"></div></div>
  <div class="mid-hud"><div class="rd"></div><div class="tug"><i></i><b class="sc"></b></div></div>
  <div class="side r"><div class="nm"></div><div class="bar"><i></i></div><div class="pips"></div></div></div>
  <div class="rush"><u class="rl"></u><u class="rr"></u><span></span></div><div class="cd"></div><div class="banner"></div><div class="tell"></div>
  <div class="acts"></div><div class="sup"></div><div class="ctl"><button data-a="support"></button></div>
  <div class="hint"></div><div class="card"></div><div class="end"></div><div class="rot"><div class="ew-rotate-prompt" data-orientation="landscape"><span class="ew-rotate-icon" aria-hidden="true"></span><span class="rot-text"></span></div></div>`;
  el.style.setProperty('--kj-bg', `url(assets/runtime/bg/bg_kaiju.webp?v=${globalThis.EW?.VERSION ?? ''})`);
  el.dataset.kaiju = slug;
  const zone = { xiangliu:2, kui:3, paoxiao:4, zhulong:5 }[slug];
  if (zone) {
    const ver = globalThis.EW?.VERSION ?? '';
    el.classList.add('illustrated');
    el.style.setProperty('--kj-scene', `url("assets/runtime/bg/keyart_${zone}-2.webp?v=${ver}")`);
    el.style.setProperty('--kj-bird', 'var(--kj-bg)');
  }
  root.appendChild(el);
  const pauseUI = document.createElement('div'); pauseUI.className = 'kj-pause-ui';
  pauseUI.innerHTML = `<button type="button" class="kj-pause-toggle" aria-controls="kj-pause-panel" aria-haspopup="dialog" aria-keyshortcuts="P"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg></button>
    <button type="button" class="kj-music-toggle ew-secondary ew-tool" data-music-toggle aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#music-glyph"/><path class="title-music-slash" d="M3 3 21 21" stroke-linecap="round" fill="none"/></svg></button>
    <section id="kj-pause-panel" class="kj-pause-panel" role="dialog" aria-modal="true" aria-labelledby="kj-pause-title" hidden>
    <div class="kj-pause-frame ew-modal-card">
      <header class="ew-modal-head"><h2 id="kj-pause-title"></h2><span class="kj-pause-round"></span></header>
      <div class="kj-pause-duel">${`<div class="kj-pause-side">
        <div class="kj-plate" aria-hidden="true"><canvas></canvas></div>
        <strong class="kj-pause-name"></strong><div class="kj-pause-health"><i></i></div>
        <div class="kj-pause-stats"><span></span><span></span></div>
      </div>`.repeat(2)}</div>
      <div class="kj-pause-actions ew-modal-actions">
        <button type="button"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2l13 8-13 8z"/></svg></button>
        <button type="button" class="kj-return"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 1h10v18H8v-2h8V3H8zM1 10l6-6v5h6v2H7v5z"/></svg></button>
      </div>
    </div></section>`;
  root.appendChild(pauseUI);
  const pauseBtn = pauseUI.querySelector('.kj-pause-toggle'), pausePanel = pauseUI.querySelector('.kj-pause-panel');
  const musicBtn = pauseUI.querySelector('.kj-music-toggle');
  musicBtn.setAttribute('aria-label',t('set.music'));
  musicBtn.title=t('set.music');
  const resumeBtn = pausePanel.querySelector('button');
  pauseBtn.setAttribute('aria-label', t('pause.title'));
  pauseBtn.title = t('pause.title');
  pausePanel.querySelector('h2').textContent = t('duel.paused');
  resumeBtn.append(t('btn.resume'));
  const menuBtn = pausePanel.querySelector('.kj-return');
  menuBtn.append(t('btn.menu'));
  const q = (s) => el.querySelector(s);
  const pips = (box, n) => { box.innerHTML = '<b></b>'.repeat(n) + '<span class="pn"></span>'; };
  const v = { el, pauseUI, pauseBtn, musicBtn, pausePanel, resumeBtn, menuBtn, world: q('.world'), targets: q('.targets'), field: q('.field'), fp: q('[data-f=p]'), fc: q('[data-f=c]'), tugFill: q('.tug i'), rush: q('.rush'), rushTxt: q('.rush span'), cd: q('.cd'), marks: q('.marks'), hint:q('.hint'), banner: q('.banner'), tell: q('.tell'), acts: q('.acts'), sup: q('.sup'), supBtn: q('[data-a=support]'), card: q('.card'), end: q('.end'),
    nm: [q('.side.l .nm'), q('.side.r .nm')], bar: [q('.side.l .bar i'), q('.side.r .bar i')], pips: [q('.side.l .pips'), q('.side.r .pips')], rd: q('.rd'), sc: q('.sc') };
  q('.rot-text').textContent = t('dev.kaiju.rotate');
  v.touch = !!(matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0); el.classList.toggle('touch', v.touch); v.supBtn.disabled = true; v.supBtn.textContent = t('dev.kaiju.support');
  pips(v.pips[0], 5); pips(v.pips[1], 5);
  v.sijingSlash = () => {
    const mark=document.createElement('i');
    mark.className='sijing-slash'; mark.setAttribute('aria-hidden','true');
    mark.style.setProperty('--fx43','url(assets/runtime/video/clash/sijing-slash.webp?v='+(globalThis.EW?.VERSION??'')+')');
    v.world.append(mark);
    return () => mark.remove();
  };
  v.clashMedia = clashMedia(el, v.world, v.fp, v.field);
  const supportColors={baizhi:'#76ffe8',shenting:'#c6a6ff',yueli:'#eed6ff',hailan:'#6be7ff',shipo:'#ffd080'};
  // Cache the actual decoded nodes for this battle. Recreating <img> at cut-in
  // time can incur another fetch/decode even after a preload on mobile.
  const supportArt = new Map();
  const loadArt = async (className, ...paths) => {
    for (const path of paths) {
      const img = new Image();
      img.className = className;
      img.alt = '';
      img.src = `assets/runtime/${path}.webp?v=${globalThis.EW?.VERSION ?? ''}`;
      try { await img.decode(); return img; } catch { /* try the next size */ }
    }
    return null;
  };
  v.prepareSupport = hero => {
    if (supportArt.has(hero)) return supportArt.get(hero).ready;
    const pair = {};
    const portraits = [`portraits/portrait_${hero}_neutral`, `portraits/avatar_${hero}`];
    if (hero === 'hailan' || hero === 'shenting') portraits.unshift(`portraits/portrait_${hero}_angry`);
    pair.ready = Promise.all([
      loadArt('hero-art', ...portraits).then(img => { pair.hero = img; }),
      loadArt('support-spirit', `ui/ult-gallery/spirit_${hero}`).then(img => { pair.spirit = img; }),
    ]);
    supportArt.set(hero, pair);
    return pair.ready;
  };
  let rays;
  v.supportBanner = (hero, name) => {
    const surge = document.createElement('div');
    surge.className='k-support-surge';
    surge.dataset.assist = hero;
    const panel = document.createElement('div'), label = document.createElement('div');
    panel.className='k-support-wide'; panel.setAttribute('aria-live','polite');
    surge.style.setProperty('--support-accent',supportColors[hero]??'#ffd080');
    label.className='support-label';
    const pair = supportArt.get(hero);
    // On a stalled connection the roster icon may be the only art available.
    const avatar = !pair.hero && v.sup.querySelector(`img[src*="/avatar_${hero}.webp"]`);
    const band = document.createElement('div');
    band.className = 'support-band';
    panel.append(band);
    if (document.documentElement.dataset.artReview && marks[hero]) panel.append(supportSeal(hero));
    const portrait = pair.hero || (avatar?.naturalWidth && avatar.cloneNode(false));
    if (portrait) {
      portrait.className = 'hero-art';
      if (portrait.src.includes('/avatar_')) panel.classList.add('avatar-only');
      panel.append(portrait);
    }
    if (pair.spirit) band.append(pair.spirit);
    if (!pair.hero || !pair.spirit) supportArt.delete(hero); // retry next round
    const head=document.createElement('b'), text=document.createElement('small');
    // Keep the same localized name and effect as the support button.
    const parts = name.split(/\u3000|: /, 2);
    if (parts.length === 2) {
      const actor = document.createElement('strong');
      actor.textContent = parts[0];
      label.append(actor);
    }
    head.textContent=t('dev.kaiju.support');
    text.textContent=parts.at(-1);
    label.append(head,text); panel.append(label);
    rays ??= supportRays();
    surge.append(rays,panel);
    el.append(surge);
    return surge;
  };
  // Pin 5879123091: the same keyed star on the damaged side in every giant duel.
  const starSheet = 'assets/runtime/fx/kaiju_hit_star.webp?v=' + (globalThis.EW?.VERSION ?? '');
  const starPreload = new Image(); starPreload.src = starSheet;
  v.jadeGlintAsset = new Image();
  v.jadeGlintAsset.src = jadeGlintURL();
  v.jadeGlintAsset.decode?.().catch(() => {});
  const cpuTapAsset = new Image(); cpuTapAsset.src = cpuTapURL();
  cpuTapAsset.decode?.().catch(() => {});
  const cpuTapDecoded = cpuTapAsset.src;
  el.style.setProperty('--cpu-contact-asset', `url("${cpuTapDecoded}")`);
  el.style.setProperty('--cpu-contact-time', `${CPU_SPRITE_MS}ms`);
  v.giantHitStar = (target) => {
    const star = document.createElement('div');
    star.className = 'giant-hit-star';
    star.dataset.target = target;
    star.setAttribute('aria-hidden','true');
    star.style.setProperty('--hit-x',target === 'c' ? '74%' : '26%');
    star.style.setProperty('--giant-hit', 'url("' + starSheet + '")');
    el.append(star);
    return () => star.remove();
  };
  // First-battle live cues bridge the unfinished authored clips, without hiding the ruined city or either fighter.
  v.impact = (who, kind, reduce) => {
    const effect = document.createElement('div'); effect.className = 'k-impact' + (reduce ? ' still' : '');
    effect.dataset.impact = kind; effect.setAttribute('aria-hidden', 'true');
    const player = who === 'p', shield = ['block', 'reflect', 'heal', 'shield'].includes(kind);
    const x = shield ? (player ? 23 : 77) : kind === 'big' ? 52 : player ? 66 : 34;
    const y = shield ? 52 : 58;
    const colors = shield ? ['#69ddec','#f1ffff','#77f4f040'] : player ? ['#ff752e','#fff1aa','#ff95375e'] : ['var(--enemy-light,#c39861)','#fff4ee','color-mix(in srgb,var(--enemy-light,#a2764e) 44%,transparent)'];
    Object.entries({'--ix':x+'%','--iy':y+'%','--edge':colors[0],'--flare':colors[1],'--dust':colors[2],
      '--tilt':(player ? -18 : 18)+'deg','--spread':kind==='big'?'400px':'260px'}).forEach(([k,val])=>effect.style.setProperty(k,val));
    function add(cls){ const n=document.createElement('i'); n.className=cls; effect.append(n); return n; }
    add('k-wave');
    if (!reduce) energyTrail(el, effect, who, kind);
    if (!shield) { add('k-slice'); add('k-dust'); }
    const total = kind==='big' ? 13 : 8;
    if (!reduce) for (let j=0;j<total;j++){
      const a = j * 2.399963, d = 28 + 7*j;
      const n=add('k-spark');n.style.setProperty('--angle',a+'rad');
      n.style.setProperty('--dx',Math.round(Math.cos(a)*d)+'px');n.style.setProperty('--dy',Math.round(Math.sin(a)*d*.57)+'px');
    }
    el.append(effect); return () => effect.remove();
  };

  // Presentation only. The battle passes the model's cue position and owns cleanup on its pause-aware clock.
  v.signatureFx = (who, kind, anchor, reduce) => {
    if (slug !== 'zhuyan' || !['p','c'].includes(who) || !['big','small'].includes(kind)) return null;
    const bounds = el.getBoundingClientRect();
    const player = who === 'p', big = kind === 'big';
    const cue = player ? (big ? 'flame-fan' : 'fire-feathers') : (big ? 'ground-stomp' : 'rock-throw');
    const fallback = player ? [big ? .254 : .265, big ? .45 : .47] : [big ? .755 : .82, big ? .73 : .54];
    const ux = Number.isFinite(anchor?.x) && bounds.width ? (anchor.x - bounds.left) / bounds.width : fallback[0];
    const uy = Number.isFinite(anchor?.y) && bounds.height ? (anchor.y - bounds.top) / bounds.height : fallback[1];
    const x = Math.min(.96,Math.max(.04,ux)) * 844, y = Math.min(.94,Math.max(.06,uy)) * 390;
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 844 390');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('class','k-signature' + (reduce ? ' still' : ''));
    svg.setAttribute('aria-hidden','true');
    svg.dataset.signatureFx = cue;
    const fragments = (flame) => Array.from({length:17},(_,i) => {
      const x=(flame?1:-1)*(36+i*(flame?20:13));
      const y=(flame?Math.sin(i*3.91)*57:-(8+i%5*12));
      const color=flame?['#fff0ab','#ffc356','#fa6527'][i%3]:['#ffd392','#967453','#564435'][i%3];
      return `<g class="chip" style="--x:${x}px;--y:${y.toFixed(1)}px;--twist:${i*19}deg"><path d="${flame?'M-9 1L11-1 5 2Z':'M-5 2L-2-5 7-3 4 3Z'}" fill="${color}"/></g>`;
    }).join('');
    let fx = '';
    if (player && big) {
      fx = `<g class="heat-tail"><path fill="url(#kjSigRadiance)" d="M0 0Q90-76 346-69L425 20 365 75Q99 65 0 0Z"/></g>
        <g class="impact-kernel"><ellipse rx="48" ry="30" fill="url(#kjSigRadiance)"/><path d="M-26 0L-5-4 1-27 7-4 34 0 7 6 1 21-4 5Z" fill="#ffe8ae"/></g>
        <g class="fire-fan">
        <path d="M0 0Q58-30 157-53L128-38Q218-75 313-79Q292-48 328-36Q355-33 379-21L350-6Q407 5 406 27Q374 49 326 57L350 69Q233 69 151 42L173 55Q62 43 0 0Z" fill="url(#kjSigFlame)" opacity=".48"/>
        <path d="M0 0Q54-18 155-34L121-24Q222-62 330-67Q277-38 276-35Q237-17 193-14L213-6Q98 2 0 0Z" fill="url(#kjSigFlame)"/>
        <path d="M0 0Q77-10 231-15L201-5Q288-31 387-23L336-10Q370-4 414 13L381 25L341 24 365 39Q239 11 197 13L172 7Q75 15 0 0Z" fill="url(#kjSigFlame)"/>
        <path d="M0 0Q106 11 215 34L194 33Q274 50 342 53L314 61 300 59 315 72Q208 61 131 36L154 47Q50 20 0 0Z" fill="url(#kjSigFlame)"/>
        <path d="M2 0Q149-9 276-43Q208-13 131-9Q246-8 347 13Q190-1 117 3Q237 34 292 47Q160 27 2 0Z" fill="#fff1af"/>
        <path d="M86 -12l47 -12m34 3l80 -32m64 19l42 -9m-35 47l51 5m-205 9l39 12m40 2l45 14" stroke="#ffb43f" stroke-width="2"/>
      </g>${fragments(true)}`;
    } else if (player) {
      fx = [-14,0,14].map((level,i)=>`<g class="feather" style="--stagger:${i*24}ms;--level:${level}px">
        <path d="M-47 1L7-3l-14-4 52 7-34 8 4-5Z" fill="#fa7919" opacity=".5"/>
        <path d="M-15 2L11-5l-6 4 35 1-18 5 3-3Z" fill="#ffbd59" stroke="#ff8b22" stroke-width="1.3"/>
        <path d="M4 1L34 0l-10 2Z" fill="#fff4bd"/>
      </g>`).join('');
    } else if (big) {
      fx = `<g class="impact-kernel"><ellipse cx="-34" rx="94" ry="24" fill="url(#kjSigRadiance)"/><path d="M10 0L-38-22-26-6-88-9-56 0-96 11-28 7-40 19Z" fill="#ffe0aa"/></g>
        <g class="dust-burst" fill="url(#kjSigDust)"><ellipse cx="-48" cy="-7" rx="119" ry="27"/><ellipse cx="-130" cy="9" rx="129" ry="36"/><ellipse cx="-221" cy="4" rx="59" ry="20"/></g>
        <g class="fissures">
        <path d="M0 0L-31 14l-12-3-44 15-15-4-44 17-60 3 48-14 14 2 30-16 20 2 42-13Z M0 0L-43 0l-18-8-37 4-29-10-66 5 63-13 34 10 39-3 22 11Z M-31 14l-9 12-17 2-14 13-24 7 21-14 17-16Z M-83 5l-33 8-7-6-42 4 33-9 11 3Z" fill="#251a14" stroke="#bb8854" stroke-width="1.3"/>
        <path d="M0 3Q-103-32-246-17L-214-19-184-24Q-80-29 0 3ZM5 8Q-104 56-257 34l41 2-35-6Q-103 47 5 8Z" fill="#f4d29a" opacity=".78"/>
        <path d="M-26 6l-12-11-3 8zm-47 10l-12-14 3 13zm-49-8l-8-9-8 9zm-30 16l-10-5 2 8z" fill="#dbb281"/>
        </g>${fragments(false)}`;
    } else {
      fx = `<g class="flying-rock">
        <path d="M-15 3L83-13 31 1l37 2-71 15Z" fill="#c59b62" opacity=".32"/>
        <path d="M-27 -4l10-17 27-7 22 14 6 21-14 17-29 2-17-13Z" fill="#645242" stroke="#dabb8c" stroke-width="1.4"/>
        <path d="M-27-4l19-6 18-18-27 7Z M-8-10l17 4 23-8-22-14Z" fill="#b0926b"/>
        <path d="M-8-10l-19 6 5 17 17 13 14-32Z M9-6l15 30 14-17-6-21Z" fill="#493b35"/>
        <path d="M-8-10l-7 13 8 6-5 10m21-25 5 13 10 2 4 8" fill="none" stroke="#342827" stroke-width="1.6"/>
        <path d="M51 8l-7 3 9 2zm-4-24 6 3 4-6zm18 20 6 2-2-5z" fill="#c49f70"/>
      </g>`;
    }
    svg.innerHTML = `<defs>
      <linearGradient id="kjSigFlame"><stop stop-color="#fff6c5"/><stop offset=".24" stop-color="#ffce61"/><stop offset=".68" stop-color="#ff8322"/><stop offset="1" stop-color="#fa4614" stop-opacity=".42"/></linearGradient>
      <radialGradient id="kjSigRadiance"><stop stop-color="#fff6ca"/><stop offset=".35" stop-color="#ffb74e" stop-opacity=".65"/><stop offset="1" stop-color="#ff6440" stop-opacity="0"/></radialGradient>
      <radialGradient id="kjSigDust"><stop stop-color="#fff1cb" stop-opacity=".8"/><stop offset=".66" stop-color="#c9a579" stop-opacity=".63"/><stop offset="1" stop-color="#9c805e" stop-opacity="0"/></radialGradient>
    </defs><g transform="translate(${x} ${y})">${fx}</g>`;
    // Prevent overlapping or duplicate gradient IDs if the next cue starts early.
    el.querySelector('.k-signature')?.remove();
    el.append(svg);
    return () => svg.remove();
  };
  const pauseSides = [...pausePanel.querySelectorAll('.kj-pause-side')];
  v.pauseRound = pausePanel.querySelector('.kj-pause-round');
  v.snapshot = m => {
    pausePanel.querySelector('.kj-pause-frame').dataset.enemy = el.dataset.form === 'mirror' ? 'mirror' : slug;
    pauseSides.forEach((side, i) => {
      const actor = i ? v.fc : v.fp, stats = i ? m.c : m.p;
      const art = actor.querySelector('img:not(.reflection),canvas:not(.kaiju-model)');
      const plate = side.querySelector('canvas');
      if (art && !plate.dataset.drawn) {
        const w = art.naturalWidth || art.width, h = art.naturalHeight || art.height;
        if (w && h) {
          plate.width = Math.min(768, w);
          plate.height = Math.round(h * plate.width / w);
          plate.getContext('2d')?.drawImage(art, 0, 0, plate.width, plate.height);
          plate.dataset.drawn = '1';
        }
      }
      side.querySelector('i').style.width = Math.max(0, stats.hp / stats.maxHp * 100) + '%';
      const [hp, qi] = side.querySelectorAll('span');
      hp.textContent = 'HP ' + Math.max(0, Math.round(stats.hp)) + '/' + stats.maxHp;
      qi.textContent = t('duel.energy') + ' ' + stats.energy + '/' + m.sh.energy.max;
    });
  };
  v.setSide = (i, name, s) => {
    pauseSides[i].querySelector('.kj-pause-name').textContent = name;
    v.nm[i].textContent = `${name}  ${Math.round(s.hp)}/${s.maxHp}${s.berserk ? '  ' + t('dev.kaiju.berserk') : ''}`;
    if (el.classList.contains('kj-review')) {
      const label = document.createElement('strong'), hp = document.createElement('span');
      label.textContent = name;
      hp.textContent = v.nm[i].textContent.slice(name.length);
      v.nm[i].replaceChildren(label,hp);
    }
    v.bar[i].style.width = `${Math.max(0, (s.hp / s.maxHp) * 100)}%`; v.bar[i].classList.toggle('low', s.hp / s.maxHp < 0.3);
    [...v.pips[i].querySelectorAll('b')].forEach((b, k) => b.classList.toggle('on', k < s.energy)); v.pips[i].querySelector('.pn').textContent = `${s.energy}/5`;
  };
  v.say = (text, sub = '') => { v.banner.replaceChildren();
    if (!text && (!sub || !el.classList.contains("kj-review"))) return;
    const title = document.createElement('b');
    title.textContent = text || sub;
    v.banner.append(title);
    if (text && sub) {
      const detail = document.createElement('small');
      detail.textContent = sub;
      v.banner.append(detail);
    } };
  v.showCard = (label) => { v.card.innerHTML = `<div class="txt">${label}</div><small></small><button class="skip" type="button">${t('dev.kaiju.skip')}</button>`; v.skip = v.card.querySelector('.skip'); v.card.classList.add('on'); };
  v.hideCard = () => v.card.classList.remove('on');
  return v;
}

// Contact marker only. The source orb and its hit box are removed by the caller.
export function playOrbContact(v, target, { still, kick, buzz, cpuTap = false }) {
  if (still && !cpuTap) return null;
  const burst = document.createElement('div');
  burst.className = 'kj-orb-contact';
  if (cpuTap) {
    burst.classList.add('cpu-contact');
    const tap = document.createElement('span');
    tap.className = 'kj-cpu-jade-tap';
    const hand = '<svg class="kj-cpu-jade-cursor" viewBox="0 0 33 35" focusable="false"><path d="M3 2c-1.3 0-2 1-2 2.3v10.8l-1-1v5.5l6.4 9.9c1.1 1.5 2.4 2 4.5 2h8.4c4.5 0 7.3-3 7.3-7.8v-7.4c0-2.5-3.6-3.2-4.7-1.3-.3-3-4.6-3.8-5.8-1.4-.5-2.7-4.1-3-5.6-.8V5c0-2-1.3-3-3-3-1 0-1.8.5-2.1 1.2C5 2.5 4.2 2 3 2Z" transform="translate(2 0)" fill="#d7ffe4" stroke="#0a251b" stroke-width="2" stroke-linejoin="round"/></svg>';
    tap.innerHTML = (still ? '' : '<span class="kj-cpu-jade-asset"></span>') + '<span class="kj-cpu-jade-ring"></span>' + (still ? '' : hand) + '<b class="kj-cpu-jade-label">CPU</b>';
    burst.append(tap);
  }
  if (!cpuTap) {
    burst.classList.add('jade-glint');
    const clip = document.createElement('span');
    clip.className = 'kj-jade-glint-clip';
    const atlas = v.jadeGlintAsset.cloneNode();
    atlas.className = 'kj-jade-glint-atlas';
    atlas.alt = '';
    atlas.draggable = false;
    clip.append(atlas);
    burst.append(clip);
  }
  burst.setAttribute('aria-hidden','true');
  // Sample the animated location, including entrance travel and enemy interference.
  const rect = target.getBoundingClientRect(), field = v.field.getBoundingClientRect();
  const size = rect.width || target.offsetWidth;
  burst.style.width = burst.style.height = size + 'px';
  burst.style.left = (rect.left - field.left + (rect.width - size) / 2) + 'px';
  burst.style.top = (rect.top - field.top + (rect.height - size) / 2) + 'px';
  burst.classList.toggle('still', still);
  // Keep the last hit alive after the target list is cleared at round end.
  v.field.append(burst);
  if (buzz) {
    try { navigator.vibrate?.(18); } catch { /* Haptics may be unavailable. */ }
  }
  if (kick) {
    // Move the stage and HUD together. Input targets stay fixed for the next tap.
    const sign = rect.left + rect.width / 2 < field.left + field.width / 2 ? 1 : -1;
    const frames = [[0,0],[5,-3],[-4,2],[2,-1],[-1,0],[0,0]]
      .map(([x,y]) => ({ translate: (sign*x) + 'px ' + y + 'px' }));
    for (const layer of [v.world, v.el.querySelector('.hud')]) {
      layer?.animate?.(frames, { duration:135, easing:'ease-out' });
    }
  }
  return burst;
}
