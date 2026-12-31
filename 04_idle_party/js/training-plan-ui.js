import {trainingBlocked, getTrainingQuote, getTargetTrainingQuote, getTeamTrainingQuote, MAX_HERO_LEVEL} from './model.js?v=20261231-R6.8-monsters1';
import {confirmSpend} from './transaction-confirm.js?v=20261231-R6.8-monsters1';
import {cardPortrait} from './card-art.js?v=20261221-R5.1';

const num = n => n.toLocaleString('zh-TW');

export function teamTrainingButton(view) {
  const disabled = trainingBlocked(view) || view.party.every(h=>h.level>=MAX_HERO_LEVEL);
  return '<button type="button" class="ds-action ds-action--primary" data-train-team '+(disabled?'disabled':'')+'>隊伍平均升級</button>';
}

// A plan is a preview only. The session rechecks the entire quote before committing it.
export async function planTraining(view, id, trigger) {
  const team = !id;
  if (trainingBlocked(view)) return null;
  const members = team ? view.party : [getTrainingQuote(view,id)];
  if (!members.length || (!team && !members[0].ok)) return null;
  const base = Math.min(...members.map(h=>h.level));
  if (base>=MAX_HERO_LEVEL) return null;
  let quote;
  const ok = await confirmSpend({
    title:team?'隊伍平均升級':'指定升級',
    subject:team?'優先提升低等隊員，只使用金幣。':members[0].name+'　Lv.'+base,
    outcome:'',cost:0,balance:view.coins,currency:'金幣',action:'確認升級',trigger,
    configure(dialog,signal) {
      const box = document.createElement('section');
      box.className = 'level-plan';
      box.innerHTML = '<div class="level-picker"><label for="level-target">'+(team?'等級上限':'目標等級')+'</label>'+
        '<button type="button" data-step="-1" aria-label="降低目標等級">−</button>'+
        '<input id="level-target" data-target-level type="text" inputmode="numeric" autocomplete="off" aria-describedby="level-hint">'+
        '<button type="button" data-step="1" aria-label="提高目標等級">＋</button></div>'+
        '<div class="level-presets"><button type="button" data-add="1">+1 級</button><button type="button" data-add="10">+10 級</button>'+
        '<button type="button" data-add="'+MAX_HERO_LEVEL+'">'+(team?'依預算':'Lv.'+MAX_HERO_LEVEL)+'</button></div>'+
        '<div class="level-rows"></div><p id="level-hint" role="status"></p>';
      dialog.classList.add('training-plan');
      dialog.querySelector('#transaction-outcome').after(box);
      const input=box.querySelector('input'), hint=box.querySelector('#level-hint');
      const approve=dialog.querySelector('[data-confirm-action]');
      const rows=box.querySelector('.level-rows');
      if (team) for (const h of members) {
        const row=document.createElement('div');
        row.innerHTML='<img alt=""><span></span><b></b><small></small>';
        row.querySelector('img').src=cardPortrait(h.id);
        row.querySelector('span').textContent=h.name;
        rows.append(row);
      }
      function render() {
        const level=/^\d+$/.test(input.value) ? Number(input.value) : NaN;
        quote=team ? getTeamTrainingQuote(view,level) : getTargetTrainingQuote(view,id,level);
        const exchange=!!quote.canExchange;
        approve.disabled=!quote.canTrain && !exchange;
        approve.textContent=exchange?'查看兌換':'確認升級';
        box.querySelector('[data-step="-1"]').disabled=level<=base+1;
        box.querySelector('[data-step="1"]').disabled=level>=MAX_HERO_LEVEL;
        input.setAttribute('aria-invalid',String(!quote.ok));
        dialog.querySelector('[data-confirm-outcome]').textContent='持有 '+num(view.coins)+' 金幣'+
          (quote.ok ? '　•　'+(team?'共升 '+quote.levels+' 級':'升至 Lv.'+level) : '');
        dialog.querySelector('[data-confirm-cost]').textContent=quote.ok ? num(quote.cost)+' 金幣':'—';
        dialog.querySelector('[data-confirm-balance]').textContent=quote.canTrain||exchange ?
          num(view.coins+(exchange?quote.exchangeGain:0)-quote.cost)+' 金幣':'—';
        if (team) quote.rows.forEach((h,i)=>{
          const row=rows.children[i];
          row.querySelector('b').textContent=h.level===h.targetLevel?'Lv.'+h.level:h.level+' → '+h.targetLevel;
          row.querySelector('small').textContent=h.cost?num(h.cost)+' 金幣':'不變';
        });
        hint.classList.toggle('is-short',!!quote.message);
        hint.textContent=quote.message || (team && quote.remainingLevels?'依現有金幣分配，部分隊員未達上限。':'');
        if (!team && quote.ok && quote.shortfall>0) {
          hint.textContent='還差 '+num(quote.shortfall)+' 金幣。'+(exchange ?
            '用 '+num(quote.requiredStones)+' 星石補足嗎？':
            '需 '+num(quote.requiredStones)+' 星石，目前持有 '+num(view.stones)+' 星石。');
        }
      }
      input.value=team?MAX_HERO_LEVEL:base+1;
      input.addEventListener('input',render);
      input.addEventListener('focus',()=>input.select());
      input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();input.blur();}});
      box.addEventListener('click',e=>{
        const b=e.target.closest('button');
        if(!b)return;
        const target=b.dataset.step ? (Number(input.value)||base)+Number(b.dataset.step) : base+Number(b.dataset.add);
        input.value=Math.min(MAX_HERO_LEVEL,Math.max(base+1,target));
        render();
      });
      signal.addEventListener('abort',()=>{
        box.remove();
        dialog.classList.remove('training-plan');
        approve.disabled=false;
      });
      render();
    }
  });
  if (!ok || !quote) return null;
  if (quote.canTrain) return quote;
  if (team || !quote.canExchange) return null;
  const {requiredStones,stoneBalance,exchangeGain,balance,cost,coinsPerStone}=quote;
  const accepted=await confirmSpend({
    title:'金幣不足，要用星石兌換嗎？',subject:members[0].name+'　Lv.'+base+' → '+quote.targetLevel,
    outcome:'1 星石換 '+coinsPerStone+' 金幣。兌換 '+num(exchangeGain)+' 金幣後，升級花費 '+num(cost)+
      ' 金幣，剩餘 '+num(balance+exchangeGain-cost)+' 金幣。',
    cost:requiredStones,balance:stoneBalance,currency:'星石',action:'兌換並升級',trigger
  });
  return accepted ? {...quote,exchangeStones:requiredStones} : null;
}
