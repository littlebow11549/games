// 巨獸決戰灰模畫面：橫式側視、色塊角色、HUD。只負責 DOM 與樣式，不含規則。字串走 i18n（dev.kaiju.*）。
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
#kj .bifang{left:10%;width:15%;height:44%;background:#e0592a;border-radius:40% 40% 18% 18%;box-shadow:0 0 28px #ff8a3c}
#kj .bifang:before{content:"";position:absolute;left:-30%;top:18%;width:60%;height:50%;background:#b8381a;clip-path:polygon(100% 0,0 50%,100% 100%)}
#kj .bifang:after{content:"";position:absolute;right:12%;top:14%;width:16%;height:10%;background:#fff;border-radius:50%}
#kj .kaiju{right:9%;width:21%;height:62%;background:#8d8a94;border-radius:28% 28% 10% 10%}
#kj .kaiju:before{content:"";position:absolute;left:8%;top:12%;width:38%;height:18%;background:#c23b3b;border-radius:30%}
#kj .kaiju:after{content:"";position:absolute;left:-14%;bottom:18%;width:30%;height:14%;background:#6e6b76;border-radius:30%}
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
#kj .fighter.has-model{background:none;border-radius:0}
#kj .fighter.has-model:before,#kj .fighter.has-model:after,#kj .fighter.has-model .gm{display:none}
#kj .fighter.has-model.guard .kaiju-model{filter:drop-shadow(0 0 4px #7ad) drop-shadow(0 0 7px #7ad)}
#kj .fighter .gm{position:absolute;left:50%;bottom:-20px;transform:translateX(-50%);padding:1px 8px;font-size:13px;font-weight:700;line-height:17px;white-space:nowrap;background:#000a;border:1px solid #fff7;border-radius:9px;color:#ddd}
#kj .review-layer{position:absolute;inset:0;pointer-events:none;background-position:50% 50%;background-size:cover;background-repeat:no-repeat}
@media (prefers-reduced-motion:no-preference){
#kj.review-scenery:not(.rm) .review-layer{inset:0 -3%;transition:transform .28s ease-out}
#kj .review-layer[data-plane=far]{--pan:2px}#kj .review-layer[data-plane=mid]{--pan:7px}#kj .review-layer[data-plane=near]{--pan:15px}
#kj.review-scenery:not(.rm) .world:has(.lunge-p) .review-layer{transform:translateX(calc(-1 * var(--pan)))}
#kj.review-scenery:not(.rm) .world:has(.lunge-c) .review-layer{transform:translateX(var(--pan))}
}
#kj.review-scenery .bgimg{visibility:hidden}
#kj.has-standing-art .fighter{width:34%;height:70%;bottom:14%;background:none;border-radius:0;box-shadow:none}
#kj.has-standing-art .bifang{left:4%}#kj.has-standing-art .kaiju{right:4%}
#kj.has-standing-art .fighter:before,#kj.has-standing-art .fighter:after,#kj.has-standing-art .fighter .gm,#kj.has-standing-art .fighter .kaiju-model{display:none}
#kj .review-standing{width:100%;height:100%;object-fit:contain;object-position:center bottom;display:block;pointer-events:none}
#kj.has-standing-art .fighter.guard .review-standing{filter:drop-shadow(0 0 5px #8beaff)}
#kj .fighter.idle{animation:kjbob 1.2s ease-in-out infinite}
#kj .fighter.hit{filter:brightness(2.2)}
#kj .fighter.lunge-p{transform:translateX(30vw)}#kj .fighter.lunge-c{transform:translateX(-30vw)}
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
#kj .tg.burst{display:block;pointer-events:none;animation:kjburst .3s ease-out both}
#kj .tg.burst:after{content:"";position:absolute;inset:-6px;border:4px solid #7ff;border-radius:50%;animation:kjring .3s ease-out both}
#kj.rm .tg.burst{animation:kjfade .2s ease-out both}#kj.rm .tg.burst:after{animation:none}
#kj .tg.gone{display:block;pointer-events:none;filter:grayscale(1) brightness(.55);animation:kjfade .25s ease-out both}
@keyframes kjpop{0%{transform:scale(0)}70%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes kjburst{0%{transform:scale(1);opacity:1;filter:brightness(2)}100%{transform:scale(1.6);opacity:0}}
@keyframes kjring{0%{transform:scale(.7);opacity:1}100%{transform:scale(1.5);opacity:0}}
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
#kj .rush u{position:absolute;top:44%;height:22%;width:42%;border-radius:40px;animation:kjl .3s ease-in both}
#kj .rush .rl{left:0;background:linear-gradient(90deg,#0000,#E88826);--dx:60%}
#kj .rush .rr{right:0;background:linear-gradient(270deg,#0000,#9a4a30);--dx:-60%}
#kj.rm .rush u{animation:none}
@keyframes kjl{0%{transform:translateX(calc(var(--dx)*-1.6));opacity:0}100%{transform:none;opacity:1}}
#kj .rush span{position:relative;font-size:34px;font-weight:900;letter-spacing:4px;text-shadow:0 0 12px #fc0,0 2px 6px #000;color:#ffe08a}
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
#kj .rot.with-art{flex-direction:column;gap:12px}
#kj .rot img{width:120px;height:120px;object-fit:contain}
@media (orientation:portrait){#kj .rot{display:flex}}
`;

export function buildView(root = document.body, rotateArt = false, slug = '', reviewArt = false) {
  document.getElementById('kj')?.remove();
  if (!document.getElementById('kj-css')) { const s = document.createElement('style'); s.id = 'kj-css'; s.textContent = CSS; document.head.appendChild(s); }
  const el = document.createElement('div'); el.id = 'kj';
  el.innerHTML = `<div class="world"><div class="bgimg"></div><div class="city-layers"></div><div class="sky"></div><div class="mid"></div><div class="ground"></div>
  <div class="fighter bifang idle" data-f="p"><span class="gm"></span></div><div class="fighter kaiju idle" data-f="c"><span class="gm"></span></div><div class="city-fore"></div></div><div class="aura"><i class="al"></i><i class="ar"></i></div><div class="marks"></div><div class="field"><div class="targets"></div></div>
  <div class="hud"><div class="side l"><div class="nm"></div><div class="bar"><i></i></div><div class="pips"></div></div>
  <div class="mid-hud"><div class="rd"></div><div class="cdn"></div><div class="tug"><i></i><b class="sc"></b></div></div>
  <div class="side r"><div class="nm"></div><div class="bar"><i></i></div><div class="pips"></div></div></div>
  <div class="rush"><u class="rl"></u><u class="rr"></u><span></span></div><div class="cd"></div><div class="banner"></div><div class="tell"></div><div class="arrow"></div>
  <div class="acts"></div><div class="sup"></div><div class="ctl"><button data-a="support"></button></div>
  <div class="hint"></div><div class="card"></div><div class="end"></div><div class="rot"></div>`;
  el.style.setProperty('--kj-bg', `url(assets/runtime/bg/bg_kaiju.webp?v=${globalThis.EW?.VERSION ?? ''})`);
  root.appendChild(el);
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
  const v = { el, world: q('.world'), targets: q('.targets'), field: q('.field'), fp: q('[data-f=p]'), fc: q('[data-f=c]'), tugFill: q('.tug i'), rush: q('.rush'), rushTxt: q('.rush span'), cd: q('.cd'), aura: el.querySelector('.aura'), marks: q('.marks'), banner: q('.banner'), tell: q('.tell'), arrow: q('.arrow'), acts: q('.acts'), sup: q('.sup'), supBtn: q('[data-a=support]'), card: q('.card'), end: q('.end'),
    nm: [q('.side.l .nm'), q('.side.r .nm')], bar: [q('.side.l .bar i'), q('.side.r .bar i')], pips: [q('.side.l .pips'), q('.side.r .pips')], rd: q('.rd'), sc: q('.sc'), cdn: q('.cdn') };
  el.querySelectorAll('.gm').forEach((g) => { g.textContent = t('dev.kaiju.gray'); });
  if (reviewArt) mountReviewArt(el, slug).catch(() => {});
  const rotate = q('.rot');
  rotate.textContent = t('dev.kaiju.rotate');
  if (rotateArt) {
    const icon = new Image();
    icon.alt = '';
    icon.onload = () => { rotate.classList.add('with-art'); rotate.prepend(icon); };
    icon.src = `assets/runtime/ui/rotate_landscape.webp?v=${globalThis.EW?.VERSION ?? '0'}`;
  }
  v.touch = !!(matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0); el.classList.toggle('touch', v.touch); q('.hint').textContent = t(v.touch ? 'dev.kaiju.hint_touch' : 'dev.kaiju.hint'); v.supBtn.textContent = t('dev.kaiju.support');
  pips(v.pips[0], 5); pips(v.pips[1], 5);
  v.setSide = (i, name, s) => {
    v.nm[i].textContent = `${name}  ${Math.round(s.hp)}/${s.maxHp}${s.berserk ? '  ' + t('dev.kaiju.berserk') : ''}`;
    v.bar[i].style.width = `${Math.max(0, (s.hp / s.maxHp) * 100)}%`; v.bar[i].classList.toggle('low', s.hp / s.maxHp < 0.3);
    [...v.pips[i].querySelectorAll('b')].forEach((b, k) => b.classList.toggle('on', k < s.energy)); v.pips[i].querySelector('.pn').textContent = `${s.energy}/5`;
  };
  v.say = (text, sub = '') => { v.banner.innerHTML = text ? `${text}${sub ? `<small>${sub}</small>` : ''}` : ''; };
  v.showCard = (label) => { v.card.innerHTML = `<div class="txt">${label}</div><small></small><button class="skip" type="button">${t('dev.kaiju.skip')}</button>`; v.skip = v.card.querySelector('.skip'); v.card.classList.add('on'); };
  v.hideCard = () => v.card.classList.remove('on');
  return v;
}

// Only an explicitly selected QA battle loads its new sprites and parallax art.
async function mountReviewArt(el, slug) {
  const base = new URL('../../assets/runtime/bg/ar043/', import.meta.url);
  const load = async file => {
    const url = new URL(file + '.webp', base);
    url.search = new URL(import.meta.url).search;
    const im = new Image();
    im.alt = '';
    im.src = url.href;
    await im.decode();
    return im;
  };
  const ally = slug === 'dijiang' ? 'divine' : 'bifang';
  const scenery = slug === 'zhuyan' ? [] : ['far', 'mid', 'near'];
  const [player, foe, ...plates] = await Promise.all([
    load('fighters/' + ally), load('fighters/' + slug),
    ...scenery.map(name => load(slug + '/' + name)),
  ]);
  if (!el.isConnected) return;
  const world = el.querySelector('.world');
  const hero = world.querySelector('.bifang');
  for (const [i, image] of plates.entries()) {
    const layer = document.createElement('div');
    layer.className = 'review-layer';
    layer.dataset.plane = scenery[i];
    layer.style.backgroundImage = `url("${image.src}")`;
    world.insertBefore(layer, i === 2 ? null : hero);
  }
  player.className = foe.className = 'review-standing';
  hero.appendChild(player);
  world.querySelector('.kaiju').appendChild(foe);
  el.classList.add('has-standing-art');
  el.classList.toggle('review-scenery', plates.length > 0);
  el.dataset.artStage = slug;
}
