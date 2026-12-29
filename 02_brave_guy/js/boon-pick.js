// The screen that offers three cards. Tap one to look at it, then confirm, so a tap left over from the fight picks nothing.
import { CARDS, GROUPS, POINTS } from './boons.js?v=20261229pick3';
const ATLAS = { dash: [2, 0], ki: [0, 1], quake: [1, 1], dodge: [1, 0], gem: [0, 2] };
const SHIELD = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5 41 11v12c0 10-7 16-17 20C14 39 7 33 7 23V11Z" fill="#e92020" stroke="#111" stroke-width="3" stroke-linejoin="round"/><path d="M24 11 35 15v8c0 7-4 11-11 14Z" fill="#fff" opacity=".9"/></svg>';
export function boonIcon(icon) {
  const i = document.createElement('i'); i.className = 'bp-icon'; i.dataset.icon = icon; i.setAttribute('aria-hidden', 'true');
  if (ATLAS[icon]) { i.classList.add('atlas'); i.style.backgroundPosition = `${ATLAS[icon][0] * 50}% ${ATLAS[icon][1] * 50}%`; } else if (icon === 'shield') i.innerHTML = SHIELD;
  return i;
}
export const boonName = (id, level, say) => say(CARDS[id].name) + (level > 1 ? ' ＋' : '');

/** Fetch the pictures while the stage before a pick is still being played. */
export const warmBoonArt = () => ['ui/gui-v2/brave_guy_gui_modal_panel.webp', 'ui/gui-v2/brave_guy_gui_hero_card_unselected.webp', 'ui/gui-v2/brave_guy_gui_hero_card_selected.webp', 'ui/gui-v2/brave_guy_gui_hero_portrait_angel.webp', 'ui/ar116-item/glyph_empty_v3.png', 'icons/brave_guy_skill04_勇氣超人_原版2D技能圖集.webp', 'icons/brave_guy_ui35_鎖定治療圖集.webp'].forEach(f => { new Image().src = 'assets/runtime/pic/' + f; });

export function askBoon({ ids, boons, tr, sfx = () => {} }) {
  const say = line => tr(...line);
  return new Promise(done => {
    const root = document.createElement('section'); root.id = 'boon-pick'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'bp-title');
    const card = document.createElement('div'); card.className = 'bp-card';
    const title = document.createElement('h2'); title.id = 'bp-title'; title.textContent = tr('帶一個走', 'Take one with you', '一つ持っていこう');
    const angel = document.createElement('div'); angel.className = 'bp-angel'; const face = document.createElement('i'), line = document.createElement('p'); line.setAttribute('role', 'status'); line.textContent = tr('選一個。不要又說都可以。', "Pick one. And don't say 'whatever'.", '一つ選んで。「何でもいい」は禁止。'); angel.append(face, line);
    const list = document.createElement('div'); list.className = 'bp-list'; list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-labelledby', 'bp-title');
    const go = document.createElement('button'); go.type = 'button'; go.className = 'bp-go'; go.disabled = true; go.textContent = tr('帶這個走', 'Take this one', 'これにする');
    const foot = document.createElement('p'); foot.className = 'bp-foot'; const have = Object.values(boons.picks).reduce((a, b) => a + b, 0), left = POINTS.length - boons.at.length - 1;
    foot.textContent = left < 1 ? tr(`已經帶著 ${have} 個　・　這是最後一次`, `Carrying ${have} · This is the last pick`, `所持 ${have}　・　これが最後`) : tr(`已經帶著 ${have} 個　・　之後還能選 ${left} 次`, `Carrying ${have} · ${left} more picks to come`, `所持 ${have}　・　あと ${left} 回選べる`);
    let chosen = null, over = false; const born = performance.now(), early = () => performance.now() - born < 450;
    const buttons = ids.map((id, n) => {
      const c = CARDS[id], level = (boons.picks[id] || 0) + 1, b = document.createElement('button'); b.type = 'button'; b.className = 'bp-choice'; b.dataset.id = id; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
      const text = document.createElement('span'), name = document.createElement('b'), how = document.createElement('small'), tag = document.createElement('em');
      name.textContent = boonName(id, level, say); how.textContent = say(c.how[level - 1]); tag.textContent = say(GROUPS[c.group]); text.append(name, how); b.append(boonIcon(c.icon), text, tag);
      b.onclick = () => { if (!over && !early()) choose(n); }; return b;
    });
    const choose = n => { chosen = n; sfx('ui'); buttons.forEach((b, i) => { b.setAttribute('aria-checked', String(i === n)); b.classList.toggle('on', i === n); }); go.disabled = false; buttons[n].focus({ preventScroll: true }); };
    const finish = () => {
      if (over || chosen === null) return; over = true; sfx('ui_confirm'); go.disabled = true; root.classList.add('done'); line.textContent = tr('選這個？……你的人生我不干涉。', "This one? ...Well, it's your life.", 'それ？……あなたの人生だし、口は出さない。');
      const end = () => { clearTimeout(timer); removeEventListener('keydown', keys, true); root.remove(); done(ids[chosen]); }, timer = setTimeout(end, 1500); setTimeout(() => root.addEventListener('click', end, { once: true }), 250);
    };
    go.onclick = finish;
    const keys = e => {
      if (e.code === 'Tab') return; e.stopImmediatePropagation(); if (over || e.repeat || early()) return;
      const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code), step = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code];
      if (n >= 0) choose(n); else if (step) choose(chosen === null ? (step > 0 ? 0 : 2) : (chosen + step + 3) % 3);
      else if (e.code === 'Enter' || e.code === 'Space') { const f = buttons.indexOf(document.activeElement); if (chosen === null && f >= 0) choose(f); else finish(); } else return;
      e.preventDefault();
    };
    addEventListener('keydown', keys, true);
    for (const type of ['pointerdown', 'pointerup', 'touchstart', 'touchmove']) root.addEventListener(type, e => e.stopPropagation());
    list.append(...buttons); card.append(title, angel, list, foot, go); root.append(card); document.body.append(root); buttons[0].focus({ preventScroll: true });
  });
}
