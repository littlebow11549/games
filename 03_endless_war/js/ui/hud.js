// HUD：隊員、共鳴值、失控度、目標、首領血條、橫幅、祝福三選一、結算、喚醒提示。文字全部走 i18n key。
import { t } from '../core/i18n.js';
import { Minimap } from './minimap.js';
// Keep the original localized string for briefings and wide layouts. On narrow
// screens group the location and action instead of leaving an orphaned word.
export function objectivePhrases(text, lang) {
  let split;
  if (lang === 'en') {
    split = text.match(/ · | (?:at|to) (?:the )?(?=[A-Z])/);
  } else if (lang === 'ja') {
    split = text.match(/[\u3067\u3001](?=.{3,}$)/u);
  } else {
    split = text.match(/\uFF0C/u);
  }
  if (!split) return [text];
  const index = lang === 'en' && !split[0].includes('·') ? split.index : split.index + split[0].length;
  return [text.slice(0, index), text.slice(index)];
}

const AVATARS = new Set(['weiyan', 'shenting', 'baizhi', 'yueli', 'hailan']); // 石破沒有立繪：保留文字徽章
const $ = (r, s) => r.querySelector(s);
// Original 8 × 5 sheet, row-major. The nine revised slots use their separate assets.
const glyphRows = [
  ['skill_weiyan_atk', 'skill_weiyan_flamedash', null, 'skill_weiyan_ult', 'skill_shenting_atk', null, 'skill_shenting_stomp', 'skill_shenting_ult'],
  [null, 'skill_baizhi_healzone', 'skill_baizhi_foxorbs', 'skill_baizhi_ult', 'skill_yueli_atk', 'skill_yueli_dayshield', 'skill_yueli_nightveil', 'skill_yueli_ult'],
  [null, 'skill_hailan_tidedash', 'skill_hailan_glide', 'skill_hailan_ult', 'skill_shipo_atk', 'skill_shipo_shell', null, 'skill_shipo_ult'],
  [null, 'skill_dodge', 'skill_switch', null, 'skill_bond_shenting_baizhi', null, null, 'skill_bond_hailan_shipo'],
  ['soul_zhuyan', 'soul_xiangliu', 'soul_kui', 'soul_paoxiao', 'soul_zhulong'],
];
const glyphPositions = new Map();
glyphRows.forEach((row, y) => row.forEach((name, x) => {
  if (name) glyphPositions.set(`icon_${name}`, `${100 * x / 7}% ${100 * y / 4}%`);
}));
const GLYPHS = new Set(['weiyan_featherkick', 'shenting_chain', 'baizhi_atk', 'shipo_quake', 'divine_bifang', 'bond_weiyan_baizhi', 'bond_yueli_weiyan']);
const blessArt = (sid, kind) => `assets/runtime/bless/${kind}_${sid.slice(-2)}.${kind === 'card' ? 'webp' : 'png'}?v=${globalThis.EW?.VERSION ?? '0'}`; // bless01～08 → card_01.webp／icon_01.png
// AR-058. Each row follows attack, tap, dodge follow-up and ultimate.
// Both atlases have square cells; the gold button clips the corners.
const painted = new Map();
const rows = [
  ['weiyan_atk','weiyan_flamedash','weiyan_featherkick','weiyan_ult'],
  ['shenting_atk','shenting_chain','shenting_stomp','shenting_ult'],
  ['baizhi_atk','baizhi_healzone','baizhi_foxorbs','baizhi_ult'],
  ['yueli_atk','yueli_dayshield','yueli_nightveil','yueli_ult'],
  ['hailan_atk','hailan_tidedash','hailan_glide','hailan_ult'],
  ['shipo_atk','shipo_shell','shipo_quake','shipo_ult'],
  ['bond_weiyan_shenting','bond_shenting_baizhi','bond_weiyan_baizhi','bond_yueli_weiyan'],
  ['bond_hailan_shipo','divine_bifang','dodge','switch'],
];
rows.forEach((row,y)=>row.forEach((key,x)=>painted.set('icon_skill_'+key,{
  sheet: y<4 ? 'heroes' : 'bonds', half: Math.floor(y%4/2), position:`${x*100/3}% ${y%2*100}%`,
})));
const tilePath = tile => `assets/runtime/icons/endless_war_${tile.sheet}_v6-${tile.half}.webp?v=${globalThis.EW.VERSION}`;
export function setHudIcon(el, id, review=false) {
  const tile=review && painted.get(id);
  if (!el || (el.dataset.assetId === id && !!el.dataset.painted===!!tile)) return;
  el.parentElement?.classList.toggle('painted',!!tile);
  if(tile) {
    el.dataset.assetId=id;
    el.dataset.painted=tile.sheet;
    el.classList.toggle('atlas',false);
    el.style.backgroundImage=`url("${tilePath(tile)}")`;
    el.style.backgroundPosition=tile.position;
    return;
  }
  delete el.dataset.painted;
  el.dataset.assetId = id;
  const position = glyphPositions.get(id);
  el.classList.toggle('atlas', position !== undefined);
  el.style.backgroundPosition = position ?? '';
  if (position !== undefined) {
    el.style.removeProperty('background-image');
    return;
  }
  const skill = id.replace(/^icon_skill_/, '');
  const asset = GLYPHS.has(skill) ? `glyph_${skill}` : id;
  el.style.backgroundImage = `url("assets/runtime/icons/${asset}.png?v=${globalThis.EW?.VERSION ?? '0'}")`;
}

export class Hud {
  constructor(root, g) {
    this.root = root; this.g = g;
    this.minimap = new Minimap(root);
    this.el = { party: [...root.querySelectorAll('.pm')], obj: $(root, '#obj-text'), room: $(root, '#room-name'), meter: $(root, '#meter i'), meterTxt: $(root, '#meter b'), boss: $(root, '#bossbar'), bossName: $(root, '.bb-name'), bossFill: $(root, '.bb-bar i'),
      banner: $(root, '#banner'), toast: $(root, '#toast'), overlay: $(root, '#overlay'), cd: $(root, '.btn.skill .cd'), ult: $(root, '.btn.ult'), bond: $(root, '.btn.bond'), dev: $(root, '#devbar'),
      interact: $(root, '.btn.interact'), hold: $(root, '#hold'), holdFill: $(root, '#hold i') };
    this.ico = Object.fromEntries(['atk', 'dodge', 'skill', 'swap', 'ult', 'bond'].map((k) => [k, $(root, `.btn.${k} .ico`)]));
    const rim = new URL('assets/runtime/icons/skill_rim_v6.svg',document.baseURI);
    root.style.setProperty('--skill-rim',`url("${rim.href}?v=${globalThis.EW.VERSION}")`);
    this.icon = (slot,id) => setHudIcon(slot,id,true);
    this.icon(this.ico.dodge, 'icon_skill_dodge'); this.icon(this.ico.swap, 'icon_skill_switch');
    // 招式／大招 ID → 中文名（祝福卡的「搭配招式」要顯示名稱，不顯示原始 ID）。
    this.skillNames = new Map();
    for (const h of g.data.heroes.heroes) for (const k of [h.attack, h.ult, h.dodge, ...(h.skills ?? [])]) if (k?.id && k.nameZh) this.skillNames.set(k.id, k.nameZh);
    this.bossFoe = null; this.toastT = 0; this.toastDelay = 0; this.bannerT = 0; this.hold = false;
    this.refreshParty();
  }
  refreshParty() {
    this.g.party.heroes.forEach((h, i) => { const el = this.el.party[i]; if (!el) return; el.style.setProperty('--c', h.css); const bd = $(el, '.pm-badge'); if (AVATARS.has(h.id)) { bd.style.backgroundImage = `url(assets/runtime/portraits/avatar_${h.id}.webp?v=${globalThis.EW?.VERSION ?? '0'})`; bd.classList.add('av'); } else bd.textContent = h.name.slice(-1); $(el, '.pm-name').textContent = h.name; });
  }

  toast(text) {
    this.el.toast.textContent = text;
    this.toastT = 1.8;
    this.el.toast.classList.toggle('on', this.toastDelay <= 0);
  }
  banner(title, sub = '', boss = null) {
    const el = this.el.banner;
    if (boss && this.g.flags?.bossBanner) {
      el.classList.remove('on');
      this.el.boss.classList.add('arriving');
      this.bannerT = 1.4;
      return;
    }
    // Leave the center clear until the banner has faded. Keep only the latest notice.
    this.el.toast.classList.remove('on');
    this.bannerT = 1.4;
    this.toastDelay = this.bannerT + 0.25;
    el.querySelector('b').textContent = title;
    el.querySelector('span').textContent = sub;
    el.classList.add('on');
  }
  setRoom(n) { this.el.room.textContent = n; }
  bossBar(foe, name) {
    this.bossFoe = foe;
    this.el.boss.hidden = !foe;
    if (foe) {
      const soul = { beast01:'zhuyan', beast02:'xiangliu', beast03:'kui', beast04:'paoxiao', beast05:'zhulong' }[foe.id];
      const crest = soul && new URL(`assets/runtime/icons/icon_soul_${soul}.png?v=${globalThis.EW.VERSION}`, document.baseURI);
      this.el.boss.style.setProperty('--crest', crest ? `url("${crest.href}")` : 'radial-gradient(closest-side,#fff3c7 10%,#da962e 24%,#152530 40%,#d7ab66 48%,transparent 58%)');
      this.el.bossName.textContent = name ?? (soul ? foe.def.nameZh : foe.def.titleZh);
    }
    else this.el.boss.classList.remove('arriving');
  }
  /** 喚醒提示：靠近倒地的首領時顯示長按互動的進度。 */
  holdPrompt(show, frac, label = null) {
    if (show && label !== this.holdLabel) {
      this.holdLabel = label;
      this.el.hold.querySelector('span').textContent = t(label ? label + '.hold' : 'awaken.prompt');
      this.el.interact.querySelector('b').textContent = t(label || 'act.interact');
    }
    this.hold = show; this.el.hold.hidden = !show; this.el.interact.hidden = !show; this.el.holdFill.style.width = `${Math.min(1, frac) * 100}%`; }

  update(dt) {
    const g = this.g, P = g.party, od = g.overdrive;
    this.minimap.update(g);
    P.heroes.forEach((h, i) => {
      const el = this.el.party[i]; if (!el) return;
      el.classList.toggle('active', i === P.idx); el.classList.toggle('down', !h.alive);
      el.querySelector('.pm-hp i').style.setProperty('--p', `${Math.max(0, h.hp / h.maxHp) * 100}%`);
      const q = od.hidden(h.id, g.stage?.id), bar = el.querySelector('.pm-od');
      bar.classList.toggle('q', q); bar.firstElementChild.style.setProperty('--p', q ? '0%' : `${od.v[h.id] ?? 0}%`);
      bar.classList.toggle('berserk', !!od.berserk && od.berserk.hero === h);
    });
    const m = g.meter; this.el.meter.style.setProperty('--p', `${m}%`); this.el.meterTxt.textContent = t('hud.meter', { n: Math.floor(m) });
    this.el.ult.classList.toggle('ready', m >= 100);
    const bond = P.bondFor?.();
    this.el.bond.hidden = !bond || !!P.cast || m < g.data.resonance.bonds.trigger.meterCost;
    if (!this.el.bond.hidden) {
      this.el.bond.dataset.label = t('act.ult');
      this.icon(this.ico.bond, 'icon_skill_' + bond.id);
    }
    const label = t('act.resonance');
    if (this.el.ult.dataset.label !== label) {
      this.el.ult.dataset.label = label;
      this.el.ult.setAttribute('aria-label', label);
    }
    this.icon(this.ico.ult, `icon_skill_${P.active.id}_ult`);
    const a = P.active;
    const followUp = P.dodge || P.dodgeWin > 0;
    const s = (followUp && P.skillOf('dodge')) || P.skillOf('tap');
    const cd = Math.max(0, a.cds[s.id] ?? 0);
    this.el.cd.style.transform = `scaleY(${cd / s.cd})`; this.el.cd.parentElement.classList.toggle('cooling', cd > 0);
    this.icon(this.ico.atk, `icon_skill_${a.id}_atk`); this.icon(this.ico.skill, `icon_skill_${s.id}`);
    $(this.root, '#skill-name').textContent = s.nameZh; $(this.root, '#atk-name').textContent = a.def.attack.nameZh;
    const objective = g.stage?.objective ?? '';
    if (objective !== this.lastObjective) {
      this.lastObjective = objective;
      const doc = this.el.obj.ownerDocument;
      this.el.obj.replaceChildren(...objectivePhrases(objective, doc.documentElement.lang).map(phrase => {
        const span = doc.createElement('span');
        span.textContent = phrase;
        return span;
      }));
    }
    if (this.bossFoe) this.el.bossFill.style.setProperty('--p', `${Math.max(0, this.bossFoe.hpFrac) * 100}%`);
    if (this.toastDelay > 0) {
      this.toastDelay -= dt;
      if (this.toastDelay <= 0 && this.toastT > 0) this.el.toast.classList.add('on');
    } else if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.el.toast.classList.remove('on');
    if (this.bannerT > 0 && (this.bannerT -= dt) <= 0) {
      this.el.banner.classList.remove('on');
      this.el.boss.classList.remove('arriving');
    }
  }

  /** html 可以是字串或 DOM 節點。opts.close：右上 X（關閉面板，可附 onClose）。opts.kind：面板框（dialog 通用／win 勝利／lose 失敗）。 */
  overlay(title, body, actions, html = '', opts = {}) {
    const o = this.el.overlay; o.classList.toggle('still', this.g.reduceMotion); o.hidden = false; o.dataset.kind = opts.kind ?? 'dialog'; o.querySelectorAll('.ov-close').forEach((e) => e.remove());
    if (opts.close) { const x = document.createElement('button'); x.type = 'button'; x.className = 'ov-close'; x.setAttribute('aria-label', t('btn.close')); x.addEventListener('click', () => { this.closeOverlay(); opts.onClose?.(); }); $(o, '.ov-card').appendChild(x); }
    $(o, '#ov-title').textContent = title; $(o, '#ov-body').textContent = body;
    const ex = $(o, '#ov-extra'); ex.innerHTML = ''; if (typeof html === 'string') ex.innerHTML = html; else ex.appendChild(html);
    const box = $(o, '.ov-actions'); box.innerHTML = '';
    for (const [label, fn] of actions) { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', () => { this.closeOverlay(); fn(); }); box.appendChild(b); }
    this.g.input.reset();
    this.g.paused = true;
    (o.querySelector('.ov-close') ?? box.querySelector('button'))?.focus({ preventScroll: true });
  }
  closeOverlay() { this.el.overlay.hidden = true; this.el.overlay.querySelectorAll('.ov-close').forEach((e) => e.remove()); $(this.el.overlay, '#ov-extra').innerHTML = ''; this.g.paused = false; this.g.briefingOn = false; this.g.blessingOpen = false; }

  /** 祝福三選一。欄位互斥的卡會先問要不要取代舊的。 */
  showBlessing(cards, pick) {
    this.g.input.reset();
    const o = this.el.overlay; o.hidden = false; o.dataset.kind = 'bless'; this.g.paused = true; this.g.blessingOpen = true;
    $(o, '#ov-title').textContent = t('bless.title'); $(o, '#ov-body').textContent = '';
    $(o, '.ov-actions').innerHTML = '';
    const box = $(o, '#ov-extra');
    const choose = (c) => { this.closeOverlay(); pick(c); this.toast(t('bless.got', { name: c.name })); };
    const render = () => {
      box.innerHTML = '';
      for (const c of cards) {
        const b = document.createElement('button'); b.className = `card bless r-${c.rarity}`; b.dataset.blessing = c.id; b.dataset.rarity = c.rarity;
        // 卡面：AR-040 插圖在下、稀有度卡框在上；文字由程式疊在右欄，圖示 44 px 接在精靈名前。和鳴卡用兩位精靈的圖示。
        const sids = c.duo ? (this.g.data.blessings.duos.find((d) => d.id === c.id)?.requires ?? []) : [c.spiritId];
        const art = sids[0] ? `<img class="bc-ill" alt="" draggable="false" src="${blessArt(sids[0], 'card')}">` : '';
        const icons = sids.map((s) => `<img class="bc-ico" alt="" draggable="false" src="${blessArt(s, 'icon')}">`).join('');
        const lines = [`<span class="bc-head">${icons}<small>${c.duo ? t('bless.duo') : `${c.spirit} / ${c.ability}`} ${t(`rarity.${c.rarity}`)}${c.level > 1 ? ` ${t('bless.level', { n: c.level })}` : ''}</small></span>`, `<b>${c.name}</b>`, `<span>${c.desc}</span>`];
        for (const x of c.interactions) {
          const name = this.skillNames.get(x.skill);
          lines.push(`<em>${name ? `${name} · ` : ''}${x.desc}</em>`);
        }
        if (c.replaces) lines.push(`<em class="warn">${t('bless.replaces', { name: c.replaces.name })}</em>`);
        b.innerHTML = `<span class="bc-art">${art}</span><span class="bc-txt">${lines.join('')}</span>`;
        b.addEventListener('click', () => (c.replaces ? confirmReplace(c) : choose(c)));
        box.appendChild(b);
      }
      box.querySelector('button')?.focus({ preventScroll: true });
    };
    const confirmReplace = (c) => {
      box.innerHTML = '';
      const p = document.createElement('p'); p.textContent = t('bless.confirm', { old: c.replaces.name, name: c.name }); box.appendChild(p);
      const yes = document.createElement('button'); yes.className = 'card choice'; yes.dataset.confirm = 'yes'; yes.textContent = t('bless.replace'); yes.addEventListener('click', () => choose(c));
      const no = document.createElement('button'); no.className = 'card choice'; no.dataset.confirm = 'no'; no.textContent = t('bless.back'); no.addEventListener('click', render);
      box.append(yes, no);
    };
    render();
  }

  /** 出擊簡報：目標、隊伍三人、首領名稱（資料有才顯示）、出擊與返回。 */
  showBrief(st) {
    const g = this.g, V = globalThis.EW?.VERSION ?? '0';
    const box = document.createElement('div'); box.className = 'brief-ex';
    const row = document.createElement('div'); row.className = 'br-party';
    for (const h of g.party.heroes) {
      const d = document.createElement('div'); d.className = 'br-hero'; d.style.setProperty('--c', h.css);
      const im = AVATARS.has(h.id) ? `<img alt="" draggable="false" src="assets/runtime/portraits/avatar_${h.id}.webp?v=${V}">` : `<i class="br-ph">${h.name.slice(-1)}</i>`;
      d.innerHTML = `${im}<b></b>`; d.querySelector('b').textContent = h.name; row.appendChild(d);
    }
    box.appendChild(row);
    const boss = g.data.bosses?.bosses?.find((b) => b.stage === st.id);
    if (boss && st.id !== '6-1') { const r = document.createElement('div'); r.className = 'br-boss'; r.innerHTML = '<span></span><b></b>'; r.firstChild.textContent = t('brief.boss'); r.lastChild.textContent = boss.titleZh ?? boss.nameZh; box.appendChild(r); }
    this.overlay(`${st.id} ${st.map.title}`, t('briefing.objective', { text: st.objective }), [[t('btn.sortie'), () => {}], [t('btn.back'), () => g.toMenu()]], box);
  }

  /** 結算：stats＝{ time, kills, shards, bless, cause }。過關有下一關且已解鎖才給「下一關」；死因沒有資料就不顯示。 */
  showEnd(win, stats = {}) {
    const g = this.g;
    const next = win ? g.nextStageId() : null, canNext = !!next && (g.flags.quickPass || g.save.isUnlocked(next, g.stageIds));
    const acts = win ? [[t('btn.menu'), () => g.toMenu()]] : [[t('btn.retry'), () => g.retryAfterWipe()], [t('btn.menu'), () => g.toMenu()]];
    if (canNext) acts.unshift([t('btn.next'), () => g.enterStage?.(next) ?? g.startStage(next)]);
    const sec = Math.max(0, Math.round(stats.time ?? 0)), clock = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    const rows = [['end.stat.time', clock], ['end.stat.kills', stats.kills ?? 0], ['end.stat.shards', `${stats.shards ?? 0}/1`], ['end.stat.bless', stats.bless ?? 0]];
    const box = document.createElement('div'); box.className = 'end-ex';
    const grid = document.createElement('dl'); grid.className = 'end-stats';
    for (const [k, v] of rows) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = t(k); dd.textContent = String(v); grid.append(dt, dd); }
    box.appendChild(grid);
    if (!win) { const p = document.createElement('p'); p.className = 'rule'; p.textContent = g.diff.wipeRuleZh; box.appendChild(p); }
    this.overlay(win ? t('end.win', { id: g.stage.id }) : t('end.lose'), !win && stats.cause ? t('end.cause', { cause: stats.cause }) : '', acts, box, { kind: win ? 'win' : 'lose' });
  }
}
