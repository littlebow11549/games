// Block non-combat screens on handhelds without relying on the OS orientation-lock API.
export function needsPortrait({ handheld, landscape, phase, paused, opening, cinematic, menu }) {
  return Boolean(handheld && landscape &&
    (paused || opening || cinematic || menu || (phase !== 'playing' && phase !== 'ending')));
}

export function handheldViewport(win, nav) {
  return nav.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod/i.test(nav.userAgent ?? '') ||
    (nav.maxTouchPoints > 0 && (/Macintosh/.test(nav.userAgent ?? '') ||
      win.matchMedia('(any-pointer: coarse) and (max-width: 1366px)').matches));
}

const prompt = {
  'zh-Hant': ['請轉回直式', '把手機或平板轉直，就能繼續。戰鬥中可以直玩或橫玩。'],
  en: ['Turn your phone upright', 'Rotate to portrait to continue. Battles support both orientations.'],
  ja: ['端末を縦向きにしてください', '縦向きに戻すと続きます。バトル中は縦・横どちらでも遊べます。'],
};

export function createOrientationGate({ root, title, copy, input, getState, getLang, onBlock }) {
  const blocked = () => needsPortrait(getState());
  let shownLang;
  input.addEventListener('keydown', (event) => {
    if (!blocked()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  root.addEventListener('cancel', (event) => event.preventDefault());
  return {
    get blocked() { return blocked(); },
    sync() {
      if (!blocked()) {
        if (root.open) root.close();
        return false;
      }
      const locale = getLang();
      if (shownLang !== locale) {
        [title.textContent, copy.textContent] = prompt[locale] ?? prompt['zh-Hant'];
        shownLang = locale;
      }
      if (!root.open) {
        onBlock?.();
        root.showModal();
      }
      return true;
    },
  };
}