// Review bar for ?dev=all&boss=next (boss-check.html): straight to each new boss mechanic. Never loaded in the game itself.
const D=window.__dev,G=window.__game;
const ITEMS=[['3-7','打回鍋子','看到鍋子飛來就出拳，鍋子會飛回去打牠'],['3-4','回覆全部','一句話分裂成一整排，站到沒有紅線的那一格；掉在地上的字可以打碎'],['3-2','新雞學招','你剛用哪個小招，新雞就學哪一招'],['4-1','字海','勇氣集滿後一直往前走，走到他面前'],['end','結局選項','看完結局後選一條路']];
const css=document.createElement('style');css.textContent=`#bc{position:fixed;z-index:10000;left:0;right:0;top:0;padding:calc(5px + env(safe-area-inset-top)) 6px 5px;background:rgba(18,12,34,.86);color:#ffe9a8;font:700 13px/1.3 system-ui,"PingFang TC","Noto Sans TC",sans-serif;touch-action:manipulation}#bc div{display:flex;gap:5px}#bc button{flex:1;min-height:40px;padding:0 2px;border:1px solid #ffffff44;border-radius:8px;background:#3b2c66;color:#fff;font:inherit}#bc button.on{background:#ffd34d;color:#231500}#bc p{margin:4px 2px 0;text-align:center}#bc.min div,#bc.min p{display:none}#bc>button{position:absolute;right:6px;top:100%;flex:none;width:44px;min-height:28px;opacity:.85}#dev-badge{display:none!important}`;document.head.append(css);
const bar=document.createElement('section');bar.id='bc';bar.setAttribute('aria-label','魔王戰預覽');
bar.innerHTML=`<div>${ITEMS.map(([id,n])=>`<button data-id="${id}">${n}</button>`).join('')}</div><p>選一項直接進到魔王戰</p><button data-fold aria-label="收起或展開">▲</button>`;
document.body.append(bar);const note=bar.querySelector('p');
for(const e of['pointerdown','pointerup','touchstart','keydown'])bar.addEventListener(e,ev=>ev.stopPropagation());
let job=0;const until=async(f,ms=40000)=>{const end=Date.now()+ms;while(Date.now()<end){if(f())return true;await new Promise(r=>setTimeout(r,120));}return false;};
async function go(id){
  const mine=++job,live=()=>mine===job;bar.querySelectorAll('[data-id]').forEach(b=>b.classList.toggle('on',b.dataset.id===id));
  const item=ITEMS.find(i=>i[0]===id);location.replace('#'+id);note.textContent='載入中…';
  if(id==='end'){await D.start('4-1');await until(()=>{if(!live())return true;D.skipDialog();return G.game.phase==='playing';});if(live()){D.ending();note.textContent=item[2];}return;}
  await D.start(id);
  await until(()=>{if(!live())return true;if(D.state().dialog)D.skipDialog();return D.state().stage===id&&G.game.phase==='playing'&&!D.state().dialog;});
  if(!live())return;if(id!=='4-1')D.jumpToBoss();
  await until(()=>{if(!live())return true;if(D.state().dialog)D.skipDialog();if(G.cinematics.active)document.querySelector('.cinema-skip')?.click();return G.game.bossSpawned&&G.game.phase==='playing'&&!G.cinematics.active;});
  if(!live())return;
  if(id==='4-1'){G.game.awakened=true;await until(()=>!live()||D.bossHp(.1));}else D.fill();
  note.textContent=item[2];
}
bar.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;b.blur();if('fold' in b.dataset){const m=bar.classList.toggle('min');b.textContent=m?'▼':'▲';}else go(b.dataset.id);};
const first=location.hash.slice(1),wait=setInterval(()=>{if(!window.__booted)return;clearInterval(wait);if(ITEMS.some(i=>i[0]===first))go(first);},150);
