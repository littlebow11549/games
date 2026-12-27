import { preloadStage } from '../core/preload.js';
import { KEYART } from './stage-keyart.js';
import { t } from '../core/i18n.js';
// Quick Pass is opt-in and intentionally does not use the campaign save.
export function quickPassHref(href, active) {
  const url = new URL(href);
  const settings = new URLSearchParams();
  for (const key of ['lang', 'reduce']) if (url.searchParams.has(key)) settings.set(key, url.searchParams.get(key));
  if (active) settings.set('quickpass', '1');
  const beasts=url.searchParams.get('beasts');
  if(beasts==='old' || (active && ['3d','tripo','tripo-far'].includes(beasts))) settings.set('beasts',beasts);
  const mode = url.searchParams.get('terrain');
  if (['new','art','studio','master'].includes(mode) || (active && mode==='atelier')) settings.set('terrain',mode);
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

// Match Brave Guy's 5-second hold and 16 px tolerance. Never start on a control.
export function bindReviewHold(title, request) {
  const doc = title.ownerDocument;
  const listeners = new AbortController(), options = { signal:listeners.signal };
  let down = null, timer;
  function cancel() {
    clearTimeout(timer);
    down = null;
  }
  title.addEventListener('pointerdown', e => {
    cancel();
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button,a,input,select,textarea,[role="button"],dialog')) return;
    e.preventDefault();
    title.setPointerCapture(e.pointerId);
    down = e;
    timer = setTimeout(() => {
      cancel();
      request();
    }, 5000);
  }, options);
  title.addEventListener('pointermove', e => {
    if (down && e.pointerId === down.pointerId && Math.hypot(e.clientX-down.clientX, e.clientY-down.clientY)>16) cancel();
  }, options);
  title.addEventListener('contextmenu', e => { if (down) e.preventDefault(); }, options);
  for (const name of ['pointercancel','pointerup','lostpointercapture']) title.addEventListener(name, cancel, options);
  doc.defaultView.addEventListener('blur', cancel, options);
  doc.addEventListener('visibilitychange', cancel, options);
  return () => { cancel(); listeners.abort(); };
}

export function mountQuickPass({ root, title, enabled, game, levels, order, stageLabel, picked, onEnter, onBoss }) {
  const doc = root.ownerDocument;
  const href = doc.location.href;
  if (!enabled) {
    return bindReviewHold(title, () => {
      const dialog = doc.getElementById('review-confirm');
      if (doc.hidden || doc.getElementById('title').hidden || !doc.getElementById('overlay').hidden || dialog.open) return;
      dialog.returnValue = '';
      dialog.addEventListener('close', () => {
        if (dialog.returnValue === 'enter') onEnter(quickPassHref(href, true));
      }, { once:true });
      // A touch hold can trigger :focus-visible on the native autofocus target.
      const cancel = dialog.querySelector?.('button[autofocus]');
      cancel?.classList.add('hold-focus');
      cancel?.addEventListener('blur', () => cancel.classList.remove('hold-focus'), { once: true });
      dialog.showModal();
    });
  }

  const stages = game.review ? order : order.filter(id => Object.hasOwn(levels, id) && levels[id]);
  const panel = element(doc, 'details', '', 'ew-quick-pass');
  const control = element(doc, 'summary', t('quick.mode'), 'ew-quick-trigger');
  const body = element(doc, 'div', '', 'ew-quick-panel');
  const explain = element(doc, 'p', t('quick.explain'), 'ew-quick-info');
  const select = element(doc, 'select');
  select.setAttribute('aria-label', t('quick.stages'));
  for (const id of stages) {
    const opt = element(doc, 'option', id + ' · ' + (stageLabel(id) || id));
    opt.value = id;
    select.append(opt);
  }
  const actions = element(doc, 'div', '', 'ew-quick-actions');
  const go = element(doc, 'button', t('quick.go'));
  go.dataset.quickAction = 'enter';
  const clear = element(doc, 'button', t('quick.clear'), 'ew-quick-trigger ew-quick-clear');
  go.type = clear.type = 'button';
  const exit = element(doc, 'a', t('quick.exit'), 'ew-quick-exit');
  exit.href = quickPassHref(href, false);
  const feedback = element(doc, 'p', '', 'ew-quick-feedback');
  feedback.setAttribute('aria-live', 'polite');

  function jump(id) {
    if (!stages.includes(id)) return;
    if (game.storyOn || game.kaijuOn || game.openingActive || doc.getElementById('story')
      || !doc.getElementById('loading')?.hidden) {
      feedback.textContent = t('quick.busy');
      return;
    }
    feedback.textContent = '';
    panel.open = false;
    game.storySeen = null;
    if (game.enterStage) void game.enterStage(id);
    else game.startStage(id, { briefing: false });
  }
  const encounter = element(doc, 'button', '', 'ew-quick-boss');
  encounter.dataset.quickAction = 'boss';
  const targetStage = () => game.phase === 'combat' ? game.stage?.id : select.value;
  function syncEncounter() {
    const id = targetStage();
    // Stage 6 is loaded on demand. Other story-only chapters have no maze.
    encounter.hidden = !(id === '6-1' || levels[id]) ||
      (game.phase === 'combat' && !!(game.stage?.awakenFoe || game.stage?.bossDead));
    encounter.textContent = t(id === '2-1' ? 'quick.elite' : 'dev.jumpBoss');
  }
  // A native change event can precede the deferred details toggle.
  let userPicked = false;
  control.addEventListener('click', () => { userPicked = false; });
  select.addEventListener('change', () => { userPicked = true; });
  function renderStage() {
    const id = select.value;
    if (!panel.open || !stages.includes(id)) return;
    preloadStage(id);
    if (KEYART[id]) body.style?.setProperty('--stage-art', `url("${new URL("assets/runtime/pic/" + KEYART[id], href).href}?v=${globalThis.EW?.VERSION || ''}")`);
    explain.textContent = t(id === '6-1' || levels[id] ? 'quick.explain' : 'quick.storyOnly');
  }
  select.addEventListener('change', renderStage);
  function refresh() {
    if (!panel.open) return;
    game.input?.reset();
    const current = game.stage?.id ?? picked?.();
    if (!userPicked && stages.includes(current)) select.value = current;
    if (onBoss) syncEncounter();
    renderStage();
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
  const canStartReview = () => canAct() || (game.phase === 'menu' && !game.storyOn && !game.kaijuOn
    && !game.openingActive && !game.pres.cutActive && doc.getElementById('overlay').hidden
    && doc.getElementById('loading').hidden && !doc.getElementById('story'));
  actions.append(go);
  if (game.review) {
    const watch = element(doc, 'button', t('quick.panelStory'));
    const fight = element(doc, 'button', t('quick.panelBattle'));
    watch.dataset.quickAction = 'story';
    fight.dataset.quickAction = 'duel';
    watch.type = fight.type = 'button';
    for (const btn of [watch, fight]) btn.addEventListener('click', () => {
      if (!canStartReview()) return;
      panel.open = false;
      void game.review.run(select.value, btn === fight);
    });
    actions.append(watch, go);
    if (onBoss) {
      encounter.type = 'button';
      select.addEventListener('change', syncEncounter);
      encounter.addEventListener('click', () => {
        if (encounter.hidden || !canStartReview()) return;
        const id = targetStage();
        panel.open = false;
        void onBoss(id);
      });
      actions.append(encounter);
    }
    actions.append(fight);
    const home = element(doc, 'button', t('map.title'), 'ew-quick-home');
    home.addEventListener('click', () => { panel.open = false; game.review.toMap(); });
    const heading = element(doc, 'h2', t('quick.mode'), 'ew-quick-heading');
    const label = element(doc, 'label', t('quick.stages'), 'ew-quick-label');
    select.id = 'ew-quick-stage';
    label.setAttribute('for', select.id);
    body.append(heading, home, label);
  }
  body.append(explain, select, actions, clear, exit, feedback);
  panel.append(control, body);
  const bar = element(doc, 'div', '', 'ew-quick-bar');
  bar.append(panel);
  root.append(bar);
}
