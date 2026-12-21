import {showSummonJournal} from './summon-journal.js?v=20261221-R5-review';
export {mountSummonResults} from './summon-journal.js?v=20261221-R5-review';
// Only a successful command opens this view. The paid result belongs to the game session.
const shown = new WeakSet();

export function showSummonReveal(result, parent, context) {
  if (!result?.ok || !parent?.open || shown.has(result)) return;
  const cards = result.results ?? (result.hero ? [result] : []);
  if (!cards.length || cards.some(card => !(card.hero?.id || card.weapon?.id || card.gear?.id))) return;
  shown.add(result);
  document.querySelector('dialog.summon-journal[open]')?.close();
  showSummonJournal(cards,parent,context);
}
