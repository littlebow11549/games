// Review bar for ?dev=all&pick=on (pick-check.html): straight to each of the four picks. Never loaded in the game itself.
import { POINTS, cleanBoons, count } from './boons.js?v=20261229pick3';
const D = window.__dev, G = window.__game, NEXT = { '1-4': '2-1', '2-2': '3-0', '3-4': '3-6', '3-5': '4-1' };
const css = document.createElement('style'); css.textContent = `#pc{position:fixed;z-index:10000;left:0;right:0;top:0;padding:calc(5px + env(safe-area-inset-top)) 6px 5px;background:rgba(18,12,34,.88);color:#ffe9a8;font:700 13px/1.3 system-ui,"PingFang TC","Noto Sans TC",sans-serif;touch-action:manipulation}#pc div{display:flex;gap:5px}#pc button{flex:1;min-height:42px;padding:0 2px;border:1px solid #ffffff44;border-radius:8px;background:#3b2c66;color:#fff;font:inherit}#pc button.on{background:#ffd34d;color:#231500}#pc p{margin:4px 2px 0;text-align:center}#pc.min div,#pc.min p{display:none}#pc>button{position:absolute;right:6px;top:100%;width:44px;min-height:28px;opacity:.85}#dev-badge{display:none!important}`; document.head.append(css);
const bar = document.createElement('section'); bar.id = 'pc'; bar.setAttribute('aria-label', '三選一強化預覽');
bar.innerHTML = `<div>${POINTS.map((p, i) => `<button data-at="${p}">第 ${i + 1} 次<br>打完 ${p}</button>`).join('')}<button data-clear>全部<br>清空</button></div><p>選一次，挑完卡會直接進下一關試玩；之前挑的會一直帶著</p><button data-fold aria-label="收起或展開">▲</button>`;
document.body.append(bar); const note = bar.querySelector('p');
for (const e of ['pointerdown', 'pointerup', 'touchstart']) bar.addEventListener(e, ev => ev.stopPropagation());
const fold = on => { bar.classList.toggle('min', on); bar.querySelector('[data-fold]').textContent = on ? '▼' : '▲'; };
function go(at) {
  document.getElementById('boon-pick')?.remove();
  bar.querySelectorAll('[data-at]').forEach(b => b.classList.toggle('on', b.dataset.at === at)); location.replace('#' + at);
  const b = cleanBoons(G.save.boons); b.at = POINTS.slice(0, POINTS.indexOf(at)); b.offer = null; if (count(b) >= 4) b.picks = {};
  D.journey(NEXT[at], b); fold(true);
}
bar.onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return; b.blur();
  if ('fold' in b.dataset) fold(!bar.classList.contains('min'));
  else if ('clear' in b.dataset) { G.save.boons = cleanBoons(null); note.textContent = '清空了，重新挑吧'; }
  else go(b.dataset.at);
};
const first = location.hash.slice(1), wait = setInterval(() => { if (!window.__booted) return; clearInterval(wait); if (POINTS.includes(first)) go(first); }, 150);
