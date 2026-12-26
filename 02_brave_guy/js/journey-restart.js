import { lang } from './i18n.js?v=20261226items';
import { words } from './run-records.js?v=20261226items';
// Asks before a cleared journey starts over from the prologue. Unlocked stages survive the restart.
export function createJourneyRestart({ getAudio, onConfirm }) {
 const dialog=document.createElement('dialog');dialog.id='restart-journey';dialog.setAttribute('aria-labelledby','restart-title');
 dialog.innerHTML='<h2 id="restart-title"></h2><p id="restart-copy"></p><div class="reset-actions"><button id="restart-confirm"></button><button id="restart-cancel" autofocus></button></div>';
 document.body.append(dialog);const $=s=>dialog.querySelector(s),tr=(...s)=>words(lang,...s);
 $('#restart-cancel').addEventListener('click',()=>{getAudio().sfx('ui_back');dialog.close();});
 dialog.addEventListener('cancel',()=>getAudio().sfx('ui_back'));
 $('#restart-confirm').addEventListener('click',()=>{getAudio().sfx('ui_confirm');dialog.close();onConfirm();});
 return {open(){
  $('#restart-title').textContent=tr('從序章再走一次？','Start again from the prologue?','序章からもう一度？');
  $('#restart-copy').textContent=tr('劇情和招式會從頭開始，招式照劇情重新拿回來。已經通過的關卡不會鎖起來，隨時能從「選關」進去。','The story and your moves start over, and you earn the moves back as you go. Cleared stages stay unlocked in the stage list.','物語と技は最初からになり、技は物語に沿って取り戻します。クリア済みのステージは「ステージ選択」からいつでも遊べます。');
  $('#restart-confirm').textContent=tr('從序章開始','Start from the prologue','序章から始める');
  $('#restart-cancel').textContent=tr('先不要','Not now','やめておく');
  dialog.showModal();$('#restart-cancel').focus();
 }};
}
