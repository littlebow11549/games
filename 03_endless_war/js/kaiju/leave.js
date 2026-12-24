// 決戰的離開確認：第一次點按顯示說明並換成「確定離開」，第二次才離開。暫停視窗與轉向提示共用。
import { t } from '../core/i18n.js';

export function armLeave(button, note, { kept, leave }) {
  const label = button.querySelector('span');
  let armed = false;
  const reset = () => {
    armed = false;
    label.textContent = t('btn.menu');
    note.textContent = '';
    note.hidden = true;
  };
  button.addEventListener('click', () => {
    if (armed) { leave(); return; }
    armed = true;
    label.textContent = t('duel.leaveYes');
    note.textContent = t(kept ? 'duel.leaveKept' : 'duel.leaveLost');
    note.hidden = false;
  });
  reset();
  return reset;
}

/** 敗北結算的補充說明：連敗後會放慢、離開不會丟進度。 */
export function loseNotes({ eased, kept }) {
  return [eased && t('duel.eased'), kept && t('duel.leaveKept')].filter(Boolean);
}
