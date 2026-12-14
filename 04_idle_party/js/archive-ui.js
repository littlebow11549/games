import { ARCHIVE, archivePage, relatedEntries, previewPath } from './archive.js';

export function mountArchive(container, initialSourceId) {
  const section = document.createElement('section');
  section.className = 'archive-library';
  container.replaceChildren(section);
  const toolbar = document.createElement('div');
  toolbar.className = 'archive-toolbar';
  const query = document.createElement('input');
  query.type = 'search';
  query.placeholder = '搜尋名稱、招式或圖號';
  query.setAttribute('aria-label', query.placeholder);
  const filter = document.createElement('select');
  filter.setAttribute('aria-label', '篩選典藏類別');
  for (const label of ['全部', '角色設定', '招式與分鏡', '原畫', '短片', '設計資料', 'RAINBOW', 'UR', 'SSR', 'SR', 'R', 'N']) {
    filter.add(new Option(label, label));
  }
  toolbar.append(query, filter);
  const results = document.createElement('div');
  const details = document.createElement('article');
  details.className = 'archive-details';
  section.append(toolbar, results, details);
  let page = 0;

  function element(tag, content, cls) {
    const node = document.createElement(tag);
    node.textContent = content;
    if (cls) node.className = cls;
    return node;
  }
  function button(label, fn) {
    const node = element('button', label);
    node.type = 'button';
    node.addEventListener('click', fn);
    return node;
  }
  function showEntry(entry) {
    toolbar.hidden = results.hidden = true;
    details.hidden = false;
    const back = button('‹ 返回列表', () => { draw(); results.querySelector('[data-id="' + entry.id + '"]')?.focus(); });
    const heading = element('h3', entry.title);
    heading.tabIndex = -1;
    details.replaceChildren(back, element('small', '#' + entry.code + '　' + entry.kind), heading);
    const img = document.createElement('img');
    img.src = previewPath(entry);
    img.alt = entry.title + '的局部畫面';
    img.className = 'archive-detail-image';
    details.append(img);
    if (entry.kind === '短片') {
      const frames = document.createElement('div');
      frames.className = 'archive-frame-nav';
      const controls = [2, 5, 8].map((seconds, i) => button(seconds + ' 秒', () => {
        img.src = previewPath(entry, i);
        controls.forEach((node, j) => node.setAttribute('aria-pressed', String(j === i)));
      }));
      controls.forEach((node, i) => node.setAttribute('aria-pressed', String(i === 0)));
      frames.append(...controls);
      details.append(frames);
    }
    if (entry.note) details.append(element('p', entry.note));
    if (entry.rarity) details.append(element('p', '原稿稀有度　' + entry.rarity));
    if (entry.rarity === 'RAINBOW') details.append(element('p', '首版典藏展示'));
    const related = relatedEntries(entry);
    if (related.length) {
      details.append(element('h4', '同名相關稿件'));
      for (const other of related) details.append(button('#' + other.code + '　' + other.title, () => showEntry(other)));
    }
    heading.focus();
  }
  function draw() {
    details.hidden = true;
    toolbar.hidden = results.hidden = false;
    const { items, count, pages } = archivePage(query.value, filter.value, page);
    const status = element('p', '共 ' + count + ' 件' + (count ? '　·　第 ' + (page + 1) + ' / ' + pages + ' 頁' : ''));
    status.setAttribute('role', 'status');
    results.replaceChildren(status);
    if (!items.length) { results.append(element('p', '找不到相符的設定稿。')); return; }
    const grid = document.createElement('div');
    grid.className = 'archive-grid';
    for (const entry of items) {
      const card = button('', () => showEntry(entry));
      card.dataset.id = entry.id;
      const image = document.createElement('img');
      image.src = previewPath(entry);
      image.loading = 'lazy';
      image.alt = '';
      card.append(image, element('small', '#' + entry.code + '　' + (entry.rarity || entry.kind)), element('strong', entry.title));
      grid.append(card);
    }
    const pager = document.createElement('div');
    pager.className = 'archive-pager';
    const prev = button('上一頁', () => { page--; draw(); query.focus(); });
    const next = button('下一頁', () => { page++; draw(); query.focus(); });
    prev.disabled = page === 0;
    next.disabled = page + 1 >= pages;
    pager.append(prev, next);
    results.append(grid, pager);
  }
  const reset = () => { page = 0; draw(); };
  query.addEventListener('input', reset);
  filter.addEventListener('change', reset);
  draw();
  const selected = ARCHIVE.find(entry => entry.id === Number(initialSourceId));
  if (selected) showEntry(selected);
}
