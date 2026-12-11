// Quick Pass is opt-in and intentionally does not use the campaign save.
const TEXT = {
  'zh-Hant': {
    entry: '快速過關測試', mode: '測試模式', explain: '自由選關或略過本關，不記錄通關與獎勵。',
    stages: '測試關卡', go: '進入關卡', skip: '略過本關 →', last: '已是最後一關',
    exit: '回正式模式', busy: '演出進行中，結束後即可換關。',
  },
  en: {
    entry: 'Quick Pass test', mode: 'Test mode', explain: 'Jump to any stage or skip the current one. Progress and rewards are not saved.',
    stages: 'Test stage', go: 'Enter stage', skip: 'Skip stage →', last: 'Final stage',
    exit: 'Return to normal mode', busy: 'Wait for the current sequence to finish.',
  },
  ja: {
    entry: 'クイッククリアテスト', mode: 'テストモード', explain: 'ステージ選択・スキップができます。進行や報酬は保存されません。',
    stages: 'テストステージ', go: 'ステージへ', skip: 'スキップ →', last: '最終ステージ',
    exit: '通常モードに戻る', busy: '演出が終わってから切り替えてください。',
  },
};

export function quickPassHref(href, active) {
  const url = new URL(href);
  const settings = new URLSearchParams();
  for (const key of ['lang', 'reduce']) if (url.searchParams.has(key)) settings.set(key, url.searchParams.get(key));
  if (active) settings.set('quickpass', '1');
  url.search = settings;
  url.hash = '';
  return url.href;
}

export function quickPassStage(current, stages, picked) {
  if (picked != null) return stages.includes(picked) ? picked : null;
  const i = stages.indexOf(current);
  return i < 0 ? null : stages[i + 1] ?? null;
}

function element(doc, tag, text, cls) {
  const n = doc.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

export function mountQuickPass({ root, title, enabled, game, levels, order, lang, stageLabel }) {
  const doc = root.ownerDocument;
  const words = TEXT[lang] ?? TEXT['zh-Hant'];
  const style = doc.createElement('link');
  style.rel = 'stylesheet';
  const css = new URL('../../css/quick-pass.css', import.meta.url);
  css.search = new URL(import.meta.url).search;
  style.href = css.href;
  doc.head.append(style);
  const href = doc.location.href;
  if (!enabled) {
    const enter = element(doc, 'a', words.entry, 'ew-quick-entry');
    enter.href = quickPassHref(href, true);
    title.append(enter);
    return;
  }

  const stages = order.filter(id => Object.hasOwn(levels, id) && levels[id]);
  const panel = element(doc, 'details', '', 'ew-quick-pass');
  const control = element(doc, 'summary', words.mode, 'ew-quick-trigger');
  const body = element(doc, 'div', '', 'ew-quick-panel');
  const explain = element(doc, 'p', words.explain);
  const select = element(doc, 'select');
  select.setAttribute('aria-label', words.stages);
  for (const id of stages) {
    const opt = element(doc, 'option', id + ' · ' + (stageLabel(id) || id));
    opt.value = id;
    select.append(opt);
  }
  const actions = element(doc, 'div', '', 'ew-quick-actions');
  const go = element(doc, 'button', words.go);
  const skip = element(doc, 'button', words.skip, 'ew-quick-skip');
  go.type = skip.type = 'button';
  const exit = element(doc, 'a', words.exit, 'ew-quick-exit');
  exit.href = quickPassHref(href, false);
  const feedback = element(doc, 'p', '', 'ew-quick-feedback');
  feedback.setAttribute('aria-live', 'polite');

  function jump(id) {
    if (!stages.includes(id)) return;
    if (game.storyOn || game.kaijuOn || game.openingActive || doc.getElementById('story')
      || !doc.getElementById('loading')?.hidden) {
      feedback.textContent = words.busy;
      return;
    }
    feedback.textContent = '';
    panel.open = false;
    game.storySeen = null;
    game.startStage(id, { briefing: false });
  }
  function refresh() {
    if (!panel.open) return;
    const current = game.stage?.id;
    skip.disabled = !quickPassStage(current, stages);
    skip.textContent = skip.disabled && current === stages.at(-1) ? words.last : words.skip;
    if (stages.includes(current)) select.value = current;
    feedback.textContent = '';
  }
  panel.addEventListener('toggle', refresh);
  root.addEventListener('menu', refresh);
  go.addEventListener('click', () => jump(quickPassStage(game.stage?.id, stages, select.value)));
  skip.addEventListener('click', () => jump(quickPassStage(game.stage?.id, stages)));
  actions.append(go, skip);
  body.append(explain, select, actions, exit, feedback);
  panel.append(control, body);
  root.append(panel);
}
