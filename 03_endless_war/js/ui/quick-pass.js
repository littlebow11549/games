// Quick Pass is opt-in and intentionally does not use the campaign save.
const TEXT = {
  'zh-Hant': {
    entry: '快速過關測試', mode: '測試模式', explain: '自由選關或一鍵結算，不記錄通關與獎勵。',
    stages: '測試關卡', go: '進入關卡', clear: '一鍵過關', preview: '試播衛焰大招',
    exit: '回正式模式', busy: '演出進行中，結束後即可換關。',
  },
  en: {
    entry: 'Quick Pass test', mode: 'Test mode', explain: 'Choose a stage or clear it in one tap. Progress and rewards are not saved.',
    stages: 'Test stage', go: 'Enter stage', clear: 'Clear stage now', preview: 'Preview Wei Yan’s ultimate',
    exit: 'Return to normal mode', busy: 'Wait for the current sequence to finish.',
  },
  ja: {
    entry: 'クイッククリアテスト', mode: 'テストモード', explain: 'ステージ選択とワンタップクリアができます。進行や報酬は保存されません。',
    stages: 'テストステージ', go: 'ステージへ', clear: '即時クリア', preview: '衛焰の必殺技をプレビュー',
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
  const clear = element(doc, 'button', words.clear, 'ew-quick-trigger ew-quick-clear');
  const preview = element(doc, 'button', words.preview);
  go.type = clear.type = preview.type = 'button';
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
    if (game.enterStage) void game.enterStage(id);
    else game.startStage(id, { briefing: false });
  }
  function refresh() {
    if (!panel.open) return;
    const current = game.stage?.id;
    if (stages.includes(current)) select.value = current;
    feedback.textContent = '';
  }
  panel.addEventListener('toggle', refresh);
  root.addEventListener('menu', refresh);
  go.addEventListener('click', () => jump(quickPassStage(game.stage?.id, stages, select.value)));
  function canAct() {
    return !(game.phase !== 'combat' || !game.stage || game.stage.done || game.paused || game.storyOn
      || game.kaijuOn || game.openingActive || game.briefingOn || game.blessingOpen
      || game.awakening || game.pres?.cutActive || doc.getElementById('story')
      || !doc.getElementById('loading')?.hidden || !doc.getElementById('overlay')?.hidden);
  }
  clear.addEventListener('click', () => {
    if (!canAct()) return;
    panel.open = false;
    game.stage.clearForQuickPass();
  });
  preview.addEventListener('click', () => {
    if (!canAct()) return;
    const ult = game.data.heroes?.heroes?.find(h => h.id === 'weiyan')?.ult;
    if (!ult) return;
    panel.open = false;
    game.pres.cutIn({ heroId: 'weiyan', name: ult.nameZh, color: '#ef7d2c',
      sec: ult.cutIn.sec, portrait: ult.cutIn.portrait, artKey: 'weiyan-bifang' });
  });
  actions.append(go, preview);
  body.append(explain, select, actions, exit, feedback);
  panel.append(control, body);
  const bar = element(doc, 'div', '', 'ew-quick-bar');
  bar.append(clear, panel);
  root.append(bar);
}
