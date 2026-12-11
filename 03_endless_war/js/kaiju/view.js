// 巨獸決戰灰模畫面：橫式側視、色塊角色、HUD。只負責 DOM 與樣式，不含規則。字串走 i18n（dev.kaiju.*）。
import { t } from '../core/i18n.js';

const CSS = `
#kj{position:fixed;inset:0;z-index:9000;background:#12141a;color:#fff;font:600 14px/1.3 system-ui,sans-serif;overflow:hidden;user-select:none;touch-action:none}
#kj *{box-sizing:border-box}
#kj .world{position:absolute;inset:0;transition:transform .05s}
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
#kj .fighter.idle{animation:kjbob 1.2s ease-in-out infinite}
#kj .fighter.hit{filter:brightness(2.2)}
#kj .fighter.lunge-p{transform:translateX(30vw)}#kj .fighter.lunge-c{transform:translateX(-30vw)}
#kj .fighter.guard:after{box-shadow:0 0 0 3px #7ad}
@keyframes kjbob{50%{transform:translateY(-1.2%)}}
#kj .hud{position:absolute;left:0;right:0;top:0;padding:6px 10px;display:flex;gap:10px;align-items:flex-start;pointer-events:none}
#kj .side{flex:1}#kj .side.r{text-align:right}
#kj .nm{font-size:12px;opacity:.85}
#kj .bar{height:12px;background:#0007;border:1px solid #fff6;border-radius:6px;overflow:hidden}
#kj .bar i{display:block;height:100%;background:#4cd37a;width:100%}#kj .side.r .bar i{background:#d24a4a;margin-left:auto}
#kj .bar i.low{background:#e8a33a}
#kj .pips{display:flex;gap:4px;margin-top:4px}#kj .side.r .pips{justify-content:flex-end}
#kj .pips b{width:18px;height:10px;border-radius:2px;background:#fff2;border:1px solid #fff5}
#kj .pips b.on{background:#ffd23c;box-shadow:0 0 6px #ffd23c}
#kj .mid-hud{width:130px;text-align:center}
#kj .mid-hud .rd{font-size:13px}#kj .mid-hud .sc{font-size:20px;font-weight:800}
#kj .flame{position:absolute;right:3%;top:30%;font-size:22px;font-weight:800;color:#ff9a3c;text-shadow:0 0 10px #f50}
#kj .banner{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:28px;font-weight:800;text-shadow:0 2px 8px #000;pointer-events:none}
#kj .banner small{display:block;font-size:14px;font-weight:600;opacity:.85}
#kj .field{position:absolute;left:calc(env(safe-area-inset-left,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 8px);top:58px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);pointer-events:none}
#kj .field .targets{position:absolute;inset:0;pointer-events:none}
#kj .tg{position:absolute;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0,#ffd23c 45%,#e08a1a 100%);border:3px solid #fff;box-shadow:0 0 14px #ffb020;display:none;pointer-events:auto;touch-action:none}
#kj .tg.S{background:radial-gradient(circle at 35% 30%,#fff 0,#7ad 50%,#2a5fb0 100%);box-shadow:0 0 12px #7ad}
#kj .tg.M{background:radial-gradient(circle at 35% 30%,#fff 0,#9e9 45%,#3a9a5a 100%);box-shadow:0 0 12px #7e9}
#kj .tg.on{display:block;animation:kjpop .18s cubic-bezier(.2,1.6,.4,1) both}
#kj .tg.fake{background:radial-gradient(circle,#600,#c33);border-color:#f88;box-shadow:0 0 12px #c33}
#kj .tg.burst{display:block;pointer-events:none;animation:kjburst .24s ease-out both}
#kj .tg.gone{display:block;pointer-events:none;background:#a33;animation:kjfade .25s ease-out both}
@keyframes kjpop{0%{transform:scale(0)}70%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes kjburst{0%{transform:scale(1);opacity:1}100%{transform:scale(1.9);opacity:0}}
@keyframes kjfade{0%{opacity:.8}100%{opacity:0}}
#kj.dim .sky{filter:brightness(.55)}
#kj .acts{position:absolute;left:0;right:0;bottom:6%;display:flex;justify-content:center;gap:14px}
#kj .acts button,#kj .ctl button{min-width:120px;min-height:56px;font:700 16px system-ui;color:#fff;background:#2a5fb0;border:3px solid #9cf;border-radius:12px}
#kj .acts button.big{background:#a8322e;border-color:#f99}#kj .acts button.wait{background:#4a4a52;border-color:#bbb}
#kj .acts button:disabled{filter:grayscale(1) brightness(.6)}
#kj .acts kbd{font-size:11px;opacity:.8;margin-left:6px}
#kj .ctl{position:absolute;left:10px;bottom:10px}
#kj .ctl button{min-width:84px;min-height:40px;font-size:13px;background:#35705a;border-color:#8fd}
#kj .sup{position:absolute;left:10px;bottom:58px;display:none;flex-direction:column;gap:4px}
#kj .sup.on{display:flex}#kj .sup button{min-height:34px;font-size:12px;background:#35705a;color:#fff;border:2px solid #8fd;border-radius:8px;padding:0 10px}
#kj .arrow{position:absolute;left:50%;top:50%;width:120px;height:120px;margin:-60px 0 0 -60px;display:none;align-items:center;justify-content:center;font-size:84px;font-weight:900;color:#fff;background:#0007;border:5px solid #7ad;border-radius:50%;text-shadow:0 0 12px #7ad}
#kj .arrow.on{display:flex}#kj .arrow.gold{border-color:#ffd23c;color:#ffd23c;text-shadow:0 0 14px #fc0}
#kj .tell{position:absolute;left:50%;top:22%;transform:translateX(-50%);padding:6px 18px;border:4px solid #7ad;border-radius:10px;font-size:20px;font-weight:800;background:#0008;display:none}
#kj .tell.big{border-color:#e55}#kj .tell.on{display:block}
#kj .card{position:absolute;inset:0;background:#000d;display:none;align-items:center;justify-content:center;flex-direction:column;gap:6px;font-size:40px;font-weight:800;letter-spacing:2px}
#kj .card.on{display:flex}#kj .card small{font-size:14px;opacity:.7;font-weight:600}
#kj .end{position:absolute;inset:0;background:#000b;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-size:44px;font-weight:800}
#kj .end.on{display:flex}#kj .end div{display:flex;gap:14px}#kj .end button{min-width:120px;min-height:48px;font:700 16px system-ui;color:#fff;background:#2a5fb0;border:3px solid #9cf;border-radius:10px}
#kj .hint{position:absolute;right:10px;bottom:6px;font-size:11px;opacity:.55}
#kj .rot{position:absolute;inset:0;background:#000e;display:none;align-items:center;justify-content:center;font-size:28px;font-weight:800;z-index:5}
@media (orientation:portrait){#kj .rot{display:flex}}
`;

export function buildView(root = document.body) {
  document.getElementById('kj')?.remove();
  if (!document.getElementById('kj-css')) { const s = document.createElement('style'); s.id = 'kj-css'; s.textContent = CSS; document.head.appendChild(s); }
  const el = document.createElement('div'); el.id = 'kj';
  el.innerHTML = `<div class="world"><div class="sky"></div><div class="mid"></div><div class="ground"></div>
  <div class="fighter bifang idle" data-f="p"></div><div class="fighter kaiju idle" data-f="c"></div></div><div class="field"><div class="targets"></div></div>
  <div class="flame"></div>
  <div class="hud"><div class="side l"><div class="nm"></div><div class="bar"><i></i></div><div class="pips"></div></div>
  <div class="mid-hud"><div class="rd"></div><div class="sc"></div></div>
  <div class="side r"><div class="nm"></div><div class="bar"><i></i></div><div class="pips"></div></div></div>
  <div class="banner"></div><div class="tell"></div><div class="arrow"></div>
  <div class="acts"></div><div class="sup"></div><div class="ctl"><button data-a="support"></button></div>
  <div class="hint"></div><div class="card"></div><div class="end"></div><div class="rot"></div>`;
  root.appendChild(el);
  const q = (s) => el.querySelector(s);
  const pips = (box, n) => { box.innerHTML = '<b></b>'.repeat(n); };
  const v = { el, world: q('.world'), targets: q('.targets'), field: q('.field'), fp: q('[data-f=p]'), fc: q('[data-f=c]'), flame: q('.flame'), banner: q('.banner'), tell: q('.tell'), arrow: q('.arrow'), acts: q('.acts'), sup: q('.sup'), supBtn: q('[data-a=support]'), card: q('.card'), end: q('.end'),
    nm: [q('.side.l .nm'), q('.side.r .nm')], bar: [q('.side.l .bar i'), q('.side.r .bar i')], pips: [q('.side.l .pips'), q('.side.r .pips')], rd: q('.rd'), sc: q('.sc') };
  q('.rot').textContent = t('dev.kaiju.rotate'); q('.hint').textContent = t('dev.kaiju.hint'); v.supBtn.textContent = t('dev.kaiju.support');
  pips(v.pips[0], 5); pips(v.pips[1], 5);
  v.setSide = (i, name, s) => {
    v.nm[i].textContent = `${name}  ${Math.round(s.hp)}/${s.maxHp}${s.berserk ? '  ' + t('dev.kaiju.berserk') : ''}`;
    v.bar[i].style.width = `${Math.max(0, (s.hp / s.maxHp) * 100)}%`; v.bar[i].classList.toggle('low', s.hp / s.maxHp < 0.3);
    [...v.pips[i].children].forEach((b, k) => b.classList.toggle('on', k < s.energy));
  };
  v.say = (text, sub = '') => { v.banner.innerHTML = text ? `${text}${sub ? `<small>${sub}</small>` : ''}` : ''; };
  v.showCard = (id) => { v.card.innerHTML = `${id}<small>${t('dev.kaiju.cutscene')}</small>`; v.card.classList.add('on'); };
  v.hideCard = () => v.card.classList.remove('on');
  return v;
}
