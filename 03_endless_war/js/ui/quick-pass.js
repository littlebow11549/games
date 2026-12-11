import { hasKey, t } from '../core/i18n.js';
import { heroUltArtKey } from './presentation.js';
// Quick Pass is opt-in and intentionally does not use the campaign save.
const TEXT = {
  'zh-Hant': {
    entry: '快速過關測試', mode: '測試模式', explain: '自由選關或一鍵結算，不記錄通關與獎勵。',
    stages: '測試關卡', go: '進入關卡', clear: '一鍵過關', preview: '試播大招', hero: '選擇大招角色', divine: '神焰・畢方（演出預覽）',
    exit: '回正式模式', busy: '演出進行中，結束後即可換關。',
  },
  en: {
    entry: 'Quick Pass test', mode: 'Test mode', explain: 'Choose a stage or clear it in one tap. Progress and rewards are not saved.',
    stages: 'Test stage', go: 'Enter stage', clear: 'Clear stage now', preview: 'Preview ultimate', hero: 'Ultimate character', divine: 'Divine Bifang (art preview)',
    exit: 'Return to normal mode', busy: 'Wait for the current sequence to finish.',
  },
  ja: {
    entry: 'クイッククリアテスト', mode: 'テストモード', explain: 'ステージ選択とワンタップクリアができます。進行や報酬は保存されません。',
    stages: 'テストステージ', go: 'ステージへ', clear: '即時クリア', preview: '必殺技をプレビュー', hero: '必殺技を試すキャラクター', divine: '神焔・畢方（演出プレビュー）',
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
  const heroPicker = element(doc, 'select');
  heroPicker.setAttribute('aria-label', words.hero);
  const heroes = (game.data.heroes?.heroes ?? []).filter(h => h.ult && heroUltArtKey(h.id));
  for (const h of heroes) {
    const opt = element(doc, 'option', h.nameKey && hasKey(h.nameKey) ? t(h.nameKey) : h.nameZh);
    opt.value = h.id; heroPicker.append(opt);
  }
  const divine = element(doc, 'option', words.divine); divine.value = 'divine'; heroPicker.append(divine);
  const go = element(doc, 'button', words.go);
  const clear = element(doc, 'button', words.clear, 'ew-quick-trigger ew-quick-clear');
  const preview = element(doc, 'button', words.preview);
  for (const control of [heroPicker, preview]) control.addEventListener('pointerenter', () => game.pres?.warmComposition(heroPicker.value), { passive: true });
  heroPicker.addEventListener('change', () => game.pres?.warmComposition(heroPicker.value));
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
  preview.addEventListener('click', async () => {
    if (!canAct()) return;
    const id = heroPicker.value, stage = game.stage;
    const h = heroes.find(x => x.id === id);
    const ult = h?.ult;
    if (!ult && id !== 'divine') return;
    const previewKey = heroUltArtKey(id);
    preview.disabled = true;
    try {
      await game.pres.prepareUltArt(previewKey);
      if (!canAct() || game.stage !== stage) return;
      panel.open = false;
      const name = ult ? (ult.nameKey && hasKey(ult.nameKey) ? t(ult.nameKey) : ult.nameZh) : words.divine.split(/[（(]/)[0].trim();
      game.pres.cutIn({ heroId: id, name, color: h?.color ?? '#ef7d2c',
        sec: ult?.cutIn.sec ?? 1.5, portrait: ult?.cutIn.portrait, artKey: previewKey });
    } finally { preview.disabled = false; }
  });
  actions.append(go);
  const previews = element(doc, 'div', '', 'ew-quick-actions ew-quick-previews');
  previews.append(heroPicker, preview);
  body.append(explain, select, actions, previews, exit, feedback);
  panel.append(control, body);
  const bar = element(doc, 'div', '', 'ew-quick-bar');
  bar.append(clear, panel);
  root.append(bar);
}
