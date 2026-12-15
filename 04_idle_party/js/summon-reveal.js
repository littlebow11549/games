import {showSummonJournal} from './summon-journal.js?v=20261215-r2';
// Only a successful command opens this view. The paid result belongs to the game session.
const shown = new WeakSet();

export function showSummonReveal(result, parent) {
  if (!result?.ok || !parent?.open || shown.has(result)) return;
  const cards = result.results ?? (result.hero ? [result] : []);
  if (!cards.length || cards.some(card => !(card.hero?.id || card.weapon?.id))) return;
  shown.add(result);
  showSummonJournal(cards, parent);
}
