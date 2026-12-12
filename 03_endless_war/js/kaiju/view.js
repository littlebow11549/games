// 巨獸決戰畫面：橫式側視、城市層、巨獸和 HUD。只負責 DOM 與樣式，不含規則。字串走 i18n（dev.kaiju.*）。
import { t } from '../core/i18n.js';

const CSS = `
#kj{position:fixed;inset:0;z-index:9000;background:#12141a;color:#fff;font:600 14px/1.3 system-ui,sans-serif;overflow:hidden;user-select:none;touch-action:none}
#kj *{box-sizing:border-box}
#kj .world{position:absolute;inset:0;transition:transform .05s}
#kj .bgimg{position:absolute;inset:0;background:#12141a var(--kj-bg) center 60%/cover no-repeat}
#kj .bgimg:after{content:"";position:absolute;inset:0;background:linear-gradient(#0009,#000a 60%,#000c)}
#kj .sky,#kj .mid,#kj .ground{display:none}
#kj .sky{position:absolute;inset:0 0 38% 0;background:linear-gradient(#2a2238,#5a3a3a 70%,#7a4a3a)}
#kj .mid{position:absolute;left:0;right:0;bottom:30%;height:30%;background:repeating-linear-gradient(90deg,#2b2630 0 8%,#34303a 8% 13%,#262229 13% 21%)}
#kj .ground{position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(#3a2e2a,#241c1a)}
#kj .fighter{position:absolute;bottom:20%;transition:transform .18s}
#kj .bifang{left:1.5%;bottom:19%;width:36%;height:64%}
#kj .kaiju{right:9%;width:21%;height:62%}
/* Use the complete illustration until the stage and both actors can replace it together. */
#kj[data-kaiju=zhuyan]:not(:has(.bifang.has-model):has(.kaiju.has-model)) .world>:not(.bgimg),
#kj[data-kaiju=zhuyan]:not(.city-ready,.city-webgl) .fighter{visibility:hidden}
#kj[data-kaiju=zhuyan]:not(:has(.bifang.has-model):has(.kaiju.has-model)) .bgimg{visibility:visible}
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
#kj .hud{z-index:3;position:absolute;left:0;right:0;top:0;padding:4px calc(env(safe-area-inset-right,0px) + 10px) 0 calc(env(safe-area-inset-left,0px) + 10px);display:flex;gap:10px;align-items:flex-start;pointer-events:none}
#kj .side{flex:1;min-width:0}#kj .side.r{text-align:right}
#kj .nm{font-size:14px;line-height:18px;text-shadow:0 1px 3px #000}
#kj .bar{height:14px;background:#000a;border:1px solid #f3d9a8;border-radius:7px;overflow:hidden}
#kj .bar i{display:block;height:100%;width:100%;background:linear-gradient(#F7B25A,#E88826 55%,#B8651A);border-right:2px solid #FFD9A0}
#kj .side.r .bar i{background:linear-gradient(#A8472F,#7A2E1F 55%,#4F1B12);margin-left:auto;border-right:0;border-left:2px solid #D98A5E}
#kj .bar i.low{background:repeating-linear-gradient(115deg,#E88826 0 8px,#8a4a12 8px 14px)}
#kj .side.r .bar i.low{background:repeating-linear-gradient(115deg,#7A2E1F 0 8px,#3a120b 8px 14px)}
#kj .pips{display:flex;gap:4px;margin-top:3px;align-items:center}#kj .side.r .pips{justify-content:flex-end;flex-direction:row-reverse}
#kj .pips b{width:22px;height:14px;border-radius:3px;background:#fff2;border:1px solid #fff6}
#kj .pips b.on{background:linear-gradient(#ffe38a,#ffb020);border-color:#fff3c0;box-shadow:0 0 6px #ffd23c}
#kj .pips span{font-size:14px;font-weight:800;line-height:14px;margin:0 4px;text-shadow:0 1px 3px #000;font-variant-numeric:tabular-nums}
#kj .mid-hud{width:250px;text-align:center;flex:none}
#kj .mid-hud .rd{font-size:13px;line-height:15px;opacity:.9}
#kj .cdn{font-size:30px;line-height:30px;font-weight:900;color:#ffe9b8;text-shadow:0 2px 6px #000,0 0 10px #E88826;min-height:30px;font-variant-numeric:tabular-nums}
#kj.last .cdn{color:#7ff3ff;text-shadow:0 0 12px #3ae,0 2px 6px #000;animation:kjcdn .5s ease-in-out infinite}
#kj.rm.last .cdn{animation:none}
@keyframes kjcdn{50%{transform:scale(1.25)}}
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
#kj .field{position:absolute;left:calc(env(safe-area-inset-left,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 8px);top:78px;bottom:calc(env(safe-area-inset-bottom,0px) + 30px);overflow:hidden;pointer-events:none}
#kj .field .targets{position:absolute;inset:0;pointer-events:none}
#kj .tg{position:absolute;border-radius:50%;border:3px solid #f0cf80;box-shadow:0 0 0 2px #3a2410,0 0 16px 2px rgba(70,230,255,.55),inset 0 0 10px #000a;display:none;pointer-events:auto;touch-action:none}
#kj .tg:before{content:"";position:absolute;left:50%;top:50%;width:22%;height:22%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#eaffff 0,#5ff0ff 45%,#168a9c 100%);box-shadow:0 0 12px #4ff}
#kj .tg.L{background:radial-gradient(circle,#0b2c36 0 30%,#d9a84e 32% 42%,#0b2c36 44% 60%,#c28a38 62% 100%)}
#kj .tg.M{background:radial-gradient(circle,#0b2c36 0 52%,#d9a84e 54% 100%)}#kj .tg.M:before{width:30%;height:30%}
#kj .tg.S{background:#6b4a22}#kj .tg.S:before{width:76%;height:76%}
#kj .tg.on{display:block;animation:kjpop .18s cubic-bezier(.2,1.6,.4,1) both}
#kj .tg.fake{background:radial-gradient(circle,#2a0a08,#7A2E1F);border-color:#b86a4a;box-shadow:0 0 12px #7A2E1F}#kj .tg.fake:before{width:46%;height:46%;background:#140403;box-shadow:none}
#kj .tg.gone{display:block;pointer-events:none;filter:grayscale(1) brightness(.55);animation:kjfade .25s ease-out both}
@keyframes kjpop{0%{transform:scale(0)}70%{transform:scale(1.25)}100%{transform:scale(1)}}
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
/* Match the angled brass UI. Project each side as its own plate, not a flat ribbon. */
#kj .rush{isolation:isolate;z-index:3}
#kj .rush u{position:absolute;top:50%;height:clamp(38px,15vh,94px);width:45%;margin:0;transform:translateY(-50%) scaleX(var(--flip));text-decoration:none;
  color:var(--rush-edge);background:linear-gradient(155deg,var(--rush-edge),var(--rush-line) 22%,#6e4c3677 62%,var(--rush-edge));opacity:.98;
  clip-path:polygon(0 10%,78% 10%,100% 50%,77% 90%,0 90%,9% 50%);animation:kjPlateIn .24s cubic-bezier(.12,.72,.24,1) both}
#kj .rush .rl{left:0;--flip:1;--entry:-22%;--rush-edge:#ffe1a2;--rush-line:#ba791f;--rush-dark:#53300d}
#kj .rush .rr{right:0;--flip:-1;--entry:22%;--rush-edge:#f5b097;--rush-line:#ad4938;--rush-dark:#49201e}
#kj .rush u::before,#kj .rush u::after{content:"";position:absolute;inset:0;pointer-events:none}
#kj .rush u::before{
  background:repeating-linear-gradient(126deg,#fff0 0 14px,#fff2 15px 16px,#fff0 17px 28px),linear-gradient(90deg,#0a131d 0%,var(--rush-dark) 58%,#1c151a 100%);
  clip-path:polygon(2% 16%,77.8% 16%,97% 50%,77% 84%,2% 84%,11% 50%)}
#kj .rush u::after{background:var(--rush-edge);opacity:.85;clip-path:polygon(20% 31%,66% 25%,78% 31%,67% 31%,59% 37%,13% 48%,21% 38%,5% 39%)}
@keyframes kjPlateIn{from{opacity:.25;transform:translate(var(--entry),-50%) scaleX(var(--flip))}to{opacity:.98;transform:translate(0,-50%) scaleX(var(--flip))}}
#kj.rm .rush u,#kj.still .rush u{animation:none}
#kj .rush span{position:relative;z-index:1;display:grid;place-items:center;min-width:min(35vw,260px);max-width:76vw;padding:clamp(7px,2vh,13px) clamp(14px,4vw,31px);font-size:clamp(18px,5.9vh,34px);font-weight:900;letter-spacing:.1em;text-align:center;text-shadow:0 2px 0 #1a1009,0 0 12px #ffc16c7e;color:#fff0be;
  background:linear-gradient(150deg,#21343e,#09121c 51%,#301818);border-block:2px solid #dfbd7d;clip-path:polygon(9% 0,91% 0,100% 50%,91% 100%,9% 100%,0 50%)}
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
#kj .arrow{position:absolute;left:50%;top:50%;width:120px;height:120px;margin:-60px 0 0 -60px;display:none;align-items:center;justify-content:center;font-size:84px;font-weight:900;color:#fff;background:#0007;border:5px solid #7ad;border-radius:50%;text-shadow:0 0 12px #7ad}
#kj .arrow.on{display:flex}#kj .arrow.gold{border-color:#ffd23c;color:#ffd23c;text-shadow:0 0 14px #fc0}
#kj .tell{position:absolute;left:50%;top:22%;transform:translateX(-50%);padding:6px 18px;border:4px solid #7ad;border-radius:10px;font-size:20px;font-weight:800;background:#0008;display:none}
#kj .tell.big{border-color:#e55}#kj .tell.on{display:block}
#kj .card{position:absolute;inset:0;background:#000d;display:none;align-items:center;justify-content:center;flex-direction:column;gap:6px;font-size:40px;font-weight:800;letter-spacing:2px}
#kj .card.on{display:flex}#kj .card small{font-size:14px;opacity:.7;font-weight:600}
#kj .card .txt{font-size:30px;text-align:center;padding:0 16px}
#kj .card .skip{position:absolute;right:calc(env(safe-area-inset-right,0px) + 14px);bottom:14px;min-width:96px;min-height:44px;font:700 16px system-ui;color:#fff;background:#4a3a24;border:3px solid #f0cf80;border-radius:10px}
#kj .end{position:absolute;inset:0;background:#000b;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-size:44px;font-weight:800}
#kj .end.on{display:flex}#kj .end div{display:flex;gap:14px}#kj .end button{min-width:120px;min-height:48px;font:700 16px system-ui;color:#fff;background:#2a5fb0;border:3px solid #9cf;border-radius:10px}
#kj .hint{position:absolute;left:50%;transform:translateX(-50%);bottom:5px;max-width:calc(100% - 220px);font-size:13px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.85;text-shadow:0 1px 3px #000;pointer-events:none}
#kj .rot{position:absolute;inset:0;background:#000e;display:none;align-items:center;justify-content:center;font-size:28px;font-weight:800;z-index:5}
/* Keep pause above the film and external ultimate layers, not in the combat HUD. */
.kj-pause-ui{position:fixed;inset:0;z-index:9016;pointer-events:none;color:#fff4de;font:800 16px/1.3 system-ui,sans-serif}
.kj-pause-ui[hidden],.kj-pause-ui .kj-pause-panel[hidden]{display:none}
.kj-pause-toggle{position:absolute;right:calc(env(safe-area-inset-right,0px) + 10px);bottom:calc(env(safe-area-inset-bottom,0px) + 8px);width:44px;height:44px;pointer-events:auto}
#kj:has(.kj-skip) ~ .kj-pause-ui .kj-pause-toggle,#kj:has(.card.on) ~ .kj-pause-ui .kj-pause-toggle{bottom:calc(env(safe-area-inset-bottom,0px) + 118px)}
#kj:has(.kj-skip):not(:has(.card.on)) ~ .kj-pause-ui .kj-pause-toggle{bottom:calc(env(safe-area-inset-bottom,0px) + 58px)}
.kj-pause-panel{position:absolute;inset:0;display:grid;place-items:center;background:#030a14da;pointer-events:auto;touch-action:manipulation}
.kj-pause-panel>div{width:min(260px,80vw);padding:22px 20px;display:grid;gap:14px;background:#0e1a2a;border:1px solid #efc56f;text-align:center}
.kj-pause-panel h2{margin:0;font-size:clamp(21px,6vmin,32px)}
.kj-pause-panel button{width:100%;min-height:44px;padding:8px 12px;font:inherit;color:#1a1207;background:linear-gradient(100deg,#ffe4a2,#eca83e);border:0}
.kj-pause-panel button:focus-visible{outline:2px solid #0e1a2a;outline-offset:-5px}
#kj.is-user-paused *,#kj.is-user-paused *::before,#kj.is-user-paused *::after,
body:has(#kj.is-user-paused) #cutin,body:has(#kj.is-user-paused) #cutin *,body:has(#kj.is-user-paused) #cutin::before,body:has(#kj.is-user-paused) #cutin::after{animation-play-state:paused!important}
@media (orientation:portrait){#kj .rot{display:flex}#kj .kj-banter,.kj-pause-ui{display:none}}
`;

export function buildView(root = document.body, _rotateArt = false, slug = '') {
  document.getElementById('kj')?.remove();
  if (!document.getElementById('kj-css')) { const s = document.createElement('style'); s.id = 'kj-css'; s.textContent = CSS; document.head.appendChild(s); }
  const el = document.createElement('div'); el.id = 'kj';
  el.innerHTML = `<div class="world"><div class="bgimg"></div><div class="city-layers"></div><div class="sky"></div><div class="mid"></div><div class="ground"></div>
  <div class="fighter bifang idle" data-f="p"></div><div class="fighter kaiju idle" data-f="c"></div><div class="city-fore"></div></div><div class="aura"><i class="al"></i><i class="ar"></i></div><div class="marks"></div><div class="field"><div class="targets"></div></div>
  <div class="hud"><div class="side l"><div class="nm"></div><div class="bar"><i></i></div><div class="pips"></div></div>
  <div class="mid-hud"><div class="rd"></div><div class="cdn"></div><div class="tug"><i></i><b class="sc"></b></div></div>
  <div class="side r"><div class="nm"></div><div class="bar"><i></i></div><div class="pips"></div></div></div>
  <div class="rush"><u class="rl"></u><u class="rr"></u><span></span></div><div class="cd"></div><div class="banner"></div><div class="tell"></div><div class="arrow"></div>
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
  pauseUI.innerHTML = `<button type="button" class="kj-pause-toggle ew-secondary ew-tool" aria-controls="kj-pause-panel" aria-haspopup="dialog" aria-keyshortcuts="P"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg></button><section id="kj-pause-panel" class="kj-pause-panel" role="dialog" aria-modal="true" aria-labelledby="kj-pause-title" hidden><div><h2 id="kj-pause-title"></h2><button type="button"></button></div></section>`;
  root.appendChild(pauseUI);
  const pauseBtn = pauseUI.querySelector('.kj-pause-toggle'), pausePanel = pauseUI.querySelector('.kj-pause-panel');
  const resumeBtn = pausePanel.querySelector('button');
  pauseBtn.setAttribute('aria-label', t('pause.title'));
  pauseBtn.title = t('pause.title');
  pausePanel.querySelector('h2').textContent = t('pause.title');
  resumeBtn.textContent = t('btn.resume');
  const q = (s) => el.querySelector(s);
  // Port the authored 2.5D environment planes, not the prototype controls or actor sprites.
  if (slug === 'zhuyan') {
    const layers = ['far', 'city', 'deck', 'scale', 'gravel', 'fore'];
    const ver = globalThis.EW?.VERSION ?? '';
    const ready = layers.map(async (name, i) => {
      const img = new Image();
      img.src = `assets/runtime/bg/kaiju01/${name}.webp?v=${ver}`;
      await img.decode();
      const layer = document.createElement('div'); layer.className = 'city-layer';
      layer.dataset.layer = name;
      layer.style.setProperty('--kj-layer', `url("${img.src}")`);
      layer.style.zIndex = i;
      return layer;
    });
    Promise.all(ready).then((planes) => {
      if (!el.isConnected) return;
      q('.city-layers').append(...planes.slice(0, 4));
      q('.city-fore').append(...planes.slice(4));
      el.classList.add('city-ready');
    }).catch(() => {}); // Missing layers must leave the existing city intact.
  }
  const pips = (box, n) => { box.innerHTML = '<b></b>'.repeat(n) + '<span class="pn"></span>'; };
  const v = { el, pauseUI, pauseBtn, pausePanel, resumeBtn, world: q('.world'), targets: q('.targets'), field: q('.field'), fp: q('[data-f=p]'), fc: q('[data-f=c]'), tugFill: q('.tug i'), rush: q('.rush'), rushTxt: q('.rush span'), cd: q('.cd'), aura: el.querySelector('.aura'), marks: q('.marks'), hint:q('.hint'), banner: q('.banner'), tell: q('.tell'), arrow: q('.arrow'), acts: q('.acts'), sup: q('.sup'), supBtn: q('[data-a=support]'), card: q('.card'), end: q('.end'),
    nm: [q('.side.l .nm'), q('.side.r .nm')], bar: [q('.side.l .bar i'), q('.side.r .bar i')], pips: [q('.side.l .pips'), q('.side.r .pips')], rd: q('.rd'), sc: q('.sc'), cdn: q('.cdn') };
  q('.rot-text').textContent = t('dev.kaiju.rotate');
  v.touch = !!(matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0); el.classList.toggle('touch', v.touch); v.supBtn.disabled = true; v.supBtn.textContent = t('dev.kaiju.support');
  pips(v.pips[0], 5); pips(v.pips[1], 5);
  // First-battle live cues bridge the unfinished authored clips, without hiding the ruined city or either fighter.
  v.impact = (who, kind, reduce) => {
    const effect = document.createElement('div'); effect.className = 'k-impact' + (reduce ? ' still' : '');
    effect.dataset.impact = kind; effect.setAttribute('aria-hidden', 'true');
    const player = who === 'p', shield = ['block', 'reflect', 'heal', 'shield'].includes(kind);
    const x = shield ? (player ? 23 : 77) : kind === 'big' ? 52 : player ? 66 : 34;
    const y = shield ? 52 : 58;
    const colors = shield ? ['#69ddec','#f1ffff','#77f4f040'] : player ? ['#ff752e','#fff1aa','#ff95375e'] : ['#c39861','#ffe8bc','#a2764e73'];
    Object.entries({'--ix':x+'%','--iy':y+'%','--edge':colors[0],'--flare':colors[1],'--dust':colors[2],
      '--tilt':(player ? -18 : 18)+'deg','--spread':kind==='big'?'400px':'260px'}).forEach(([k,val])=>effect.style.setProperty(k,val));
    function add(cls){ const n=document.createElement('i'); n.className=cls; effect.append(n); return n; }
    add('k-wave');
    if (!shield) { add('k-slice'); add('k-dust'); }
    const total = kind==='big' ? 13 : 8;
    if (!reduce) for (let j=0;j<total;j++){
      const a = j * 2.399963, d = 28 + 7*j;
      const n=add('k-spark');n.style.setProperty('--angle',a+'rad');
      n.style.setProperty('--dx',Math.round(Math.cos(a)*d)+'px');n.style.setProperty('--dy',Math.round(Math.sin(a)*d*.57)+'px');
    }
    el.append(effect); return () => effect.remove();
  };
  v.setSide = (i, name, s) => {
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

// Separate, non-interactive pieces so a tap can never score twice.
export function shatterOrb(v, target, { still, kick, buzz }) {
  const burst = document.createElement('div');
  burst.className = 'kj-shards';
  burst.setAttribute('aria-hidden','true');
  // Sample the animated location, including entrance travel and enemy interference.
  const rect = target.getBoundingClientRect(), field = v.field.getBoundingClientRect();
  const size = rect.width || target.offsetWidth;
  burst.style.width = burst.style.height = size + 'px';
  burst.style.left = (rect.left - field.left + (rect.width - size) / 2) + 'px';
  burst.style.top = (rect.top - field.top + (rect.height - size) / 2) + 'px';
  const ray = (a,r) => (50+r*Math.cos(a))+'% '+(50+r*Math.sin(a))+'%';
  const edges = [0, .49, 1.23, 1.84, 2.23, 3.03, 3.86, 4.26, 5.1, 5.72, Math.PI*2];
  const seam = a => ray(a+.13,27)+','+ray(a,64);
  for (let i=1; i<edges.length; i++) {
    const shard = document.createElement('i');
    const a = edges[i-1], b = edges[i], mid = (a+b)/2;
    shard.style.clipPath = 'polygon(48% 52%,'+seam(a)+','+ray(b,64)+','+ray(b+.13,27)+')';
    const force = 32 + (i*17)%36;
    shard.style.setProperty('--x', (Math.cos(mid)*force)+'%');
    shard.style.setProperty('--y', (Math.sin(mid)*force+13)+'%');
    shard.style.setProperty('--spin', (i%2 ? -33 : 47)+'deg');
    burst.append(shard);
  }
  burst.classList.toggle('still', still);
  burst.classList.toggle('light', !kick && !still);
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
