// 最小劇情卡播放器：全畫面圖＋下方字幕框；點擊或 Space／Enter 換下一張，右上「跳過」，結束後 resolve。
// 圖片在進入劇情卡時才載入（不佔首屏）；減少動態偏好下不做轉場。字幕全部走 i18n（story.<id>）。
import { t } from '../core/i18n.js';

/** 進關前的劇情卡：關卡 → CG 用途 ID（對應 assets/runtime/cg/<id>.webp）。CG03、CG06 小修中，不接。 */
export const STORY_FLOW = { '1-1': ['cg01', 'cg02'] };
const url = (id) => `assets/runtime/cg/${id}.webp?v=${globalThis.EW?.VERSION ?? '0'}`;

export function playStory(root, ids, { reduce = false } = {}) {
  return new Promise((resolve) => {
    if (!ids?.length) { resolve(false); return; }
    const el = document.createElement('div'); el.id = 'story'; if (reduce) el.classList.add('still');
    el.innerHTML = '<img class="st-img" alt="" draggable="false"><div class="st-cap"><p></p><small></small></div><button type="button" class="st-skip"></button>';
    root.appendChild(el);
    const img = el.querySelector('.st-img'), p = el.querySelector('p'), hint = el.querySelector('small'), skip = el.querySelector('.st-skip');
    skip.textContent = t('story.skip'); let i = 0, done = false;
    const show = () => {
      el.classList.remove('in'); img.src = url(ids[i]); p.textContent = t(`story.${ids[i]}`);
      hint.textContent = t(i + 1 < ids.length ? 'story.next' : 'story.go');
      if (ids[i + 1]) new Image().src = url(ids[i + 1]);
      requestAnimationFrame(() => el.classList.add('in'));
    };
    const finish = (skipped) => { if (done) return; done = true; removeEventListener('keydown', onKey, true); el.remove(); resolve(skipped); };
    const next = () => { if (++i >= ids.length) finish(false); else show(); };
    const onKey = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); next(); } else if (e.key === 'Escape') { e.stopImmediatePropagation(); finish(true); } };
    addEventListener('keydown', onKey, true);
    el.addEventListener('click', (e) => { if (e.target !== skip) next(); });
    skip.addEventListener('click', () => finish(true));
    show();
  });
}

/** 進關載入畫面：loading01 插圖，載入完成且至少顯示 minMs 後關閉。 */
export async function showLoading(root, work, { minMs = 700, area = '' } = {}) {
  const el = root.querySelector('#loading'), [img, logo] = el.querySelectorAll('img'), V = globalThis.EW?.VERSION ?? '0';
  const bar = el.querySelector('.ld-bar i'), pct = el.querySelector('#ld-pct');
  img.src = `assets/runtime/bg/bg_loading.webp?v=${V}`; logo.src = `assets/runtime/ui/ui_logo_title.webp?v=${V}`;
  el.querySelector('#ld-title').textContent = area ? t('load.enter', { area }) : t('boot.loading');
  const set = (p) => { bar.style.width = `${p}%`; pct.textContent = `${Math.round(p)}%`; };
  set(0); el.hidden = false;
  await Promise.all([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 60))]);
  const t0 = performance.now(); set(18); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  work(); set(88);
  const rest = minMs - (performance.now() - t0); if (rest > 0) await new Promise((r) => setTimeout(r, rest));
  set(100); await new Promise((r) => setTimeout(r, 120));
  el.hidden = true;
}
