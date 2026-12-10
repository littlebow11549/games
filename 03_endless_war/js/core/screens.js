// 畫面切換：每個畫面是 <section class="screen" data-screen="名稱">，一次只顯示一個。
export const SCREENS = ['title', 'select', 'story', 'combat', 'results'];

export function createScreens(root, onChange) {
  const els = new Map([...root.querySelectorAll('.screen[data-screen]')].map((el) => [el.dataset.screen, el]));
  let current = null;
  return {
    get current() { return current; },
    show(name) {
      if (!els.has(name)) throw new Error(`unknown screen: ${name}`);
      for (const [n, el] of els) el.hidden = n !== name;
      const prev = current;
      current = name;
      document.body.dataset.screen = name;
      onChange?.(name, prev);
    },
  };
}
