// UI-only outcome treatment. State comes from the game response, never from matching message text.
const icons = Object.freeze({success:'✓',error:'!',warning:'!',info:'i'});
const escape = text => String(text ?? '').replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
const validTone = tone => Object.hasOwn(icons,tone) ? tone : 'info';

export function outcomeCard({tone='info',title,message,className='',live=false,focus=false}) {
  tone=validTone(tone);
  return '<div class="sj-outcome '+escape(className)+'" data-tone="'+tone+'"'+
    (live?' role="status" aria-atomic="true"':'')+(focus?' tabindex="-1"':'')+'>'+
    '<span class="sj-outcome-icon" aria-hidden="true">'+icons[tone]+'</span>'+
    '<div><strong>'+escape(title)+'</strong><p>'+escape(message)+'</p></div></div>';
}

export function setOutcome(region,{tone='info',title,message},{reveal=true}={}) {
  if (!region || !message) return false;
  region.innerHTML=outcomeCard({tone,title,message});
  if (reveal) region.scrollIntoView({block:'nearest',inline:'nearest'});
  return true;
}
