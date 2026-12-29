// Review bar for item-check.html (AR-121): any character, day or night, new art against the current art. Never loaded in the game itself.
const D = window.__dev, G = window.__game, Q = new URLSearchParams(location.search), NEW = Q.get('stageprint') !== 'old', LANGS = [['zh-Hant', '中'], ['en', 'EN'], ['ja', '日']];
const FOODS = ['riceball', 'chicken', 'bento', 'bun', 'cocoa'], KINDS = ['toss', 'bomb', 'roll', 'slip', 'decoy'], ALL = [...KINDS, ...FOODS];
let [who, at] = (location.hash.slice(1) || 'brave,1-2').split(','), n = -1;
const css = document.createElement('style'); css.textContent = `#ic{position:fixed;z-index:10000;left:0;right:0;top:0;padding:calc(5px + env(safe-area-inset-top)) 6px 5px;background:rgba(18,12,34,.9);color:#ffe9a8;font:700 13px/1.3 system-ui,"PingFang TC","Noto Sans TC",sans-serif;touch-action:manipulation}#ic div{display:flex;gap:5px;margin-bottom:5px}#ic button{flex:1;min-height:40px;padding:0 2px;border:1px solid #ffffff44;border-radius:8px;background:#3b2c66;color:#fff;font:inherit}#ic button.on{background:#ffd34d;color:#231500}#ic p{margin:0 2px;text-align:center}#ic.min div,#ic.min p{display:none}#ic.min{padding:0;background:none}#ic>button{position:absolute;left:50%;margin-left:-32px;top:100%;width:64px;min-height:26px;opacity:.85}#dev-badge{display:none!important}`; document.head.append(css);
const bar = document.createElement('section'); bar.id = 'ic'; bar.setAttribute('aria-label', '道具新圖預覽');
bar.innerHTML = `<div><button data-who="brave">勇氣超人</button><button data-who="angel">小天使</button><button data-who="nightmare">惡夢超人</button></div>
<div><button data-at="1-2">校園</button><button data-at="2-1">夜景</button><button data-at="3-1">辦公室</button><button data-art="new">新圖</button><button data-art="old">現在</button></div>
<div><button data-next>換下一個道具</button><button data-row>全部擺地上</button>${LANGS.map(([c, l]) => `<button data-lang="${c}">${l}</button>`).join('')}</div><p></p><button data-fold aria-label="收起或展開">▲</button>`;
document.body.append(bar); const note = bar.querySelector('p');
for (const e of ['pointerdown', 'pointerup', 'touchstart']) bar.addEventListener(e, (ev) => ev.stopPropagation());
const fold = (on) => { bar.classList.toggle('min', on); bar.querySelector('[data-fold]').textContent = on ? '▼' : '▲'; };
const mark = () => { for (const b of bar.querySelectorAll('button')) b.classList.toggle('on', b.dataset.who === who || b.dataset.at === at || b.dataset.art === (NEW ? 'new' : 'old') || b.dataset.lang === document.documentElement.lang); };
const reload = (k, v) => { Q.set(k, v); location.replace(`play.html?${Q}#${who},${at}`); };
function go() { n = -1; history.replaceState(null, '', `#${who},${at}`); mark(); D.start(at, who); note.textContent = '左邊搖桿走動，道具鍵使用；這裡的存檔和正式遊戲分開'; }
const busy = () => D.state().dialog || D.state().phase !== 'playing';
/** Puts one item in hand, the way a pickup would. */
function next() { if (busy()) { note.textContent = '先把對話跳過'; return; } n = (n + 1) % ALL.length; const k = ALL[n], f = G.fieldItems; f.give(FOODS.includes(k) ? 'heal' : k, k); if (FOODS.includes(k)) G.hero.hp = Math.min(G.hero.hp, Math.round(G.hero.maxHp * .5)); G.updateHud(); note.textContent = `${n + 1}／${ALL.length}　${f.name}`; }
/** Two rows ahead of the player: the character's own five, then the shared food. */
function row() { if (busy()) { note.textContent = '先把對話跳過'; return; } const h = G.hero, f = G.fieldItems, s = Math.sin(h.yaw), c = Math.cos(h.yaw); f.clear(); G.hero.hp = Math.min(h.hp, Math.round(h.maxHp * .5)); ALL.forEach((k, i) => { const x = (i % 5 - 2) * 1.5, z = i < 5 ? 5.4 : 3.2, p = { x: h.pos.x + s * z - c * x, z: h.pos.z + c * z + s * x }; i < 5 ? f.drop(p, k) : f.drop(p, 'heal', k); }); note.textContent = '走過去就會撿起來'; fold(true); }
bar.onclick = (ev) => {
  const b = ev.target.closest('button'); if (!b) return; b.blur(); const d = b.dataset;
  if ('fold' in d) fold(!bar.classList.contains('min')); else if (d.who) { who = d.who; go(); } else if (d.at) { at = d.at; go(); }
  else if (d.art) reload('stageprint', d.art); else if (d.lang) reload('lang', d.lang); else if ('next' in d) next(); else if ('row' in d) row();
};
const wait = setInterval(() => { if (!window.__booted) return; clearInterval(wait); go(); }, 150);
