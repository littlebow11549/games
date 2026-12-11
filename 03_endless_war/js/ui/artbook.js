// Pages are rasterized from the approved Traditional Chinese art book. Load one leaf on demand.
import { t } from '../core/i18n.js';

const ARCHIVE = 'https://raw.githubusercontent.com/littlebow11549/games/03305cd28bb2fbdbea78dcf957add3cf68eef98b/artbook';
const CHAPTERS = [1, 3, 10, 28, 45, 79, 92, 109, 118, 142, 160];
const PAGE_COUNT = 160;

export function openArtbook() {
  const dialog = document.createElement('dialog');
  dialog.className = 'artbook-reader';
  dialog.setAttribute('aria-label', t('book.open'));
  dialog.innerHTML = `
    <header><h2></h2><button type="button" class="book-close">×</button></header>
    <select class="book-chapter"></select>
    <div class="book-viewport"><button type="button" class="book-zoom"><img></button><button type="button" class="book-retry" hidden></button></div>
    <footer><button type="button" class="book-prev">←</button><output aria-live="polite"></output><button type="button" class="book-next">→</button></footer>`;
  const get = selector => dialog.querySelector(selector);
  const prev = get('.book-prev'), next = get('.book-next'), close = get('.book-close');
  const chapters = get('select'), zoom = get('.book-zoom'), image = get('img'), retry = get('.book-retry');
  const viewport = get('.book-viewport'), counter = get('output');
  let page = 1;
  get('h2').textContent = t('book.open');
  for (const [control, key] of [[close,'btn.close'],[prev,'book.prev'],[next,'book.next'],[chapters,'book.chapter'],[zoom,'book.zoom']]) {
    control.setAttribute('aria-label', t(key));
  }
  retry.textContent = t('book.retry');
  for (const start of CHAPTERS) chapters.add(new Option(t('book.' + start), String(start)));
  function display(number) {
    page = Math.min(PAGE_COUNT, Math.max(1, number));
    zoom.disabled = true;
    zoom.hidden = false;
    retry.hidden = true;
    viewport.classList.remove('zoomed');
    viewport.scrollTo(0, 0);
    zoom.setAttribute('aria-pressed','false');
    chapters.value = String(CHAPTERS.filter(start => start <= page).pop());
    counter.textContent = page + ' / ' + PAGE_COUNT;
    prev.disabled = page === 1;
    next.disabled = page === PAGE_COUNT;
    image.alt = chapters.selectedOptions[0].text + ' · ' + counter.textContent;
    image.src = ARCHIVE + '/page-' + String(page).padStart(3, '0') + '.webp';
  }
  image.onload = () => { zoom.disabled = false; };
  image.onerror = () => { zoom.hidden = true; retry.hidden = false; };
  retry.onclick = () => display(page);
  zoom.onclick = () => zoom.setAttribute('aria-pressed', String(viewport.classList.toggle('zoomed')));
  chapters.onchange = () => display(Number(chapters.value));
  prev.onclick = () => display(page - 1);
  next.onclick = () => display(page + 1);
  close.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  display(1);
}
