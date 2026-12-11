// 劇情卡播放器：全畫面 CG＋下方字幕框（說話者名牌、小頭像、進度 n/total）；點擊或 Space／Enter 換下一句，右上「跳過」，結束後 resolve。
// 腳本來自 data/story/cg-scripts.json、文字來自 i18n/story.<lang>.json（loadStory 載入）；沒載到腳本時退回舊的整張一句 story.<cgId>。
// 圖片在進入劇情卡時才載入（不佔首屏）；減少動態偏好下不做轉場。
import { t, addDict, hasKey } from '../core/i18n.js';

/** 進關前的劇情卡：關卡 → CG 用途 ID（對應 assets/runtime/cg/<id>.webp，腳本以 cgNN_ 開頭配對）。 */
export const STORY_FLOW = { '1-1': ['cg01', 'cg02'] };
/** 關卡中的劇情卡：關卡 → 時點（對應 cg-scripts.json 的 timing）→ CG 用途 ID。
 *  boss_intro＝首領房開戰前；boss_mid＝首領進入第二階段；boss_awaken＝按住喚醒完成、消散前。 */
export const STORY_BEATS = { '1-2': { boss_intro: ['cg03'], boss_mid: ['cg04', 'cg05'], boss_awaken: ['cg06'] } };

/** 戰鬥中播劇情卡：暫停戰鬥時鐘與輸入，播完（或跳過）恢復再呼叫 after。
 *  timings 可給陣列，未播過的依序合併（例：一擊跳過第二階段時，喚醒前補播 boss_mid）。同一次挑戰每段只播一次。 */
export function playBeat(g, timings, after = () => {}) {
  const id = g.stage?.id, seen = (g.storySeen ??= new Set()), ids = [];
  for (const tm of [].concat(timings)) {
    const key = `${id}:${tm}`, list = STORY_BEATS[id]?.[tm];
    if (list?.length && !seen.has(key)) { seen.add(key); ids.push(...list); }
  }
  if (!ids.length) { after(); return Promise.resolve(false); }
  const was = g.paused; g.paused = true; g.storyOn = true; g.input?.reset();
  return playStory(g.root, ids, { reduce: g.reduceMotion }).then((skipped) => {
    g.paused = was; g.storyOn = false; g.input?.reset(); g.last = 0; after(); return skipped;
  });
}
// 依原劇本順序供美術審稿；不排入進關前劇情。
export const STORY_REVIEW_FLOW = {
  ...STORY_FLOW,
  '1-2': ['cg03', 'cg04', 'cg05', 'cg06'],
  '2-1': ['cg07'],
  '2-2': ['cg08'],
};
const AVATARS = new Set(['weiyan', 'shenting', 'baizhi', 'yueli', 'hailan']);
const V = () => globalThis.EW?.VERSION ?? '0';
const url = (id) => `assets/runtime/cg/${id}.webp?v=${V()}`;
let scripts = null;

/** 開機時載入劇情腳本與文字（失敗只退回舊文字，不擋遊戲）。 */
export async function loadStory(fetchJson, lang = 'zh-Hant') {
  try { const [sc, tx] = await Promise.all([fetchJson('data/story/cg-scripts.json'), fetchJson(`i18n/story.${lang}.json`)]); scripts = sc; addDict(tx); } catch { scripts = null; }
}

/** 一組 CG id → 逐句清單 [{ img, speaker, key, portrait }]。 */
export function storyLines(ids) {
  const out = [];
  for (const id of ids) {
    const cg = scripts?.cgs.find((c) => c.id.startsWith(`${id}_`));
    if (cg) for (const l of cg.lines) out.push({ img: id, speaker: l.speaker, key: l.key, portrait: l.portrait });
    else out.push({ img: id, speaker: 'narration', key: `story.${id}` });
  }
  return out;
}

export function playStory(root, ids, { reduce = false, endHint = 'story.go' } = {}) {
  return new Promise((resolve) => {
    if (!ids?.length) { resolve(false); return; }
    const lines = storyLines(ids), total = lines.length;
    const el = document.createElement('div'); el.id = 'story'; if (reduce) el.classList.add('still');
    el.innerHTML = '<img class="st-img" alt="" draggable="false"><div class="st-cap"><div class="st-who" hidden><img alt="" draggable="false"><b></b></div><p></p><div class="st-foot"><span class="st-prog"></span><small></small></div></div><button type="button" class="st-skip"></button>';
    const review = new URLSearchParams(location.search).get('storyUI') === 'review';
    el.classList.toggle('dialog-review', review);
    const previousFocus = document.activeElement;
    el.tabIndex = -1;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    root.appendChild(el);
    el.focus({ preventScroll: true });
    const img = el.querySelector('.st-img'), p = el.querySelector('p'), hint = el.querySelector('small'), skip = el.querySelector('.st-skip'), prog = el.querySelector('.st-prog');
    const who = el.querySelector('.st-who'), whoImg = who.querySelector('img'), whoName = who.querySelector('b');
    let bust;
    if (review) {
      bust = document.createElement('img');
      bust.className = 'st-bust';
      bust.alt = '';
      bust.draggable = false;
      bust.hidden = true;
      img.after(bust);
    }
    skip.textContent = t('story.skip'); let i = 0, done = false, cur = null;
    const show = () => {
      const l = lines[i];
      if (l.img !== cur) { cur = l.img; el.classList.remove('in'); img.src = url(l.img); requestAnimationFrame(() => el.classList.add('in')); }
      p.textContent = t(l.key); prog.textContent = `${i + 1}/${total}`;
      const named = l.speaker !== 'narration' && hasKey(`story.name.${l.speaker}`);
      who.hidden = !named; who.dataset.speaker = l.speaker;
      if (named) {
        whoName.textContent = t(`story.name.${l.speaker}`);
        whoImg.hidden = review || !AVATARS.has(l.speaker);
        if (!whoImg.hidden) whoImg.src = `assets/runtime/portraits/avatar_${l.speaker}.webp?v=${V()}`;
      }
      if (bust) {
        const portrait = l.portrait || (AVATARS.has(l.speaker) ? `portrait_${l.speaker}_neutral` : null);
        const dean = l.speaker === 'sijing';
        const source = dean ? 'portrait_sijing_story' : portrait;
        bust.hidden = !source;
        el.classList.toggle('st-speaking', Boolean(source));
        el.classList.toggle('st-dean', dean);
        if (source) bust.src = `assets/runtime/portraits/${source}.webp?v=${V()}`;
      }
      hint.textContent = t(i + 1 < total ? 'story.next' : endHint);
      const nx = lines[i + 1]; if (nx && nx.img !== cur) new Image().src = url(nx.img);
    };
    const finish = (skipped) => {
      if (done) return;
      done = true;
      removeEventListener('keydown', onKey, true);
      el.remove();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
      resolve(skipped);
    };
    const next = () => { if (++i >= total) finish(false); else show(); };
    const onKey = (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        e.stopImmediatePropagation();
        skip.focus();
      } else if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        finish(true);
      } else if ((e.key === ' ' || e.key === 'Enter') && e.target !== skip) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) next();
      }
    };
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
