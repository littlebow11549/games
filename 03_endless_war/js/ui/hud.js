// HUD：隊員、共鳴值、失控度、目標、首領血條、橫幅、祝福三選一、結算、喚醒提示。文字全部走 i18n key。
import { wipeNote } from '../combat/difficulty.js';
import { t } from '../core/i18n.js';
import { Minimap } from './minimap.js';
// Presentation thresholds only. Never infer healing from a reserve slot.
export function lifeBand(fraction) {
  if (fraction <= 0) return 'down';
  if (fraction <= .25) return 'critical';
  if (fraction <= .50) return 'warning';
  return 'normal';
}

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

// The active skill can change mid-roll. Read its own clock, never the one
// previously painted on the button. No UI timer runs during pause or hit stop.
function paintCooldown(button, seconds, base, blessings, kind) {
  const active = seconds > 0 && base > 0;
  if (!active && !button.classList.contains('cooling')) return;
  let dial = button.querySelector('.cd');
  if (!dial) {
    dial = button.ownerDocument.createElement('span');
    dial.className = 'cd';
    button.append(dial);
  }
  if (!dial.hasAttribute('aria-hidden')) dial.setAttribute('aria-hidden', 'true');
  button.classList.toggle('cooling', active);
  if (!active) {
    dial.textContent = '';
    dial.style.removeProperty('--remaining');
    return;
  }
  const total = base * (1 - blessings.cdr(kind));
  const percent = Math.min(100, Math.ceil(100 * seconds / total)) + '%';
  if (dial.style.getPropertyValue('--remaining') !== percent) dial.style.setProperty('--remaining', percent);
  const text = String(Math.ceil(seconds * 10) / 10);
  let digits = dial.firstElementChild;
  if (!digits) {
    digits = button.ownerDocument.createElement('span');
    digits.className = 'remaining-time';
    dial.append(digits);
  }
  if (digits.textContent !== text) digits.textContent = text;
}

const AVATARS = new Set(['weiyan', 'shenting', 'baizhi', 'yueli', 'hailan', 'shipo']);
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
const blessArt = (sid, kind) => `assets/runtime/pic/bless/${kind}_${sid.slice(-2)}.${kind === 'card' ? 'webp' : 'png'}?v=${globalThis.EW?.VERSION ?? '0'}`; // bless01～08 → card_01.webp／icon_01.png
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
const tilePath = tile => `assets/runtime/pic/icons/endless_war_${tile.sheet}_v6-${tile.half}.webp?v=${globalThis.EW.VERSION}`;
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
  el.style.backgroundImage = `url("assets/runtime/pic/icons/${asset}.png?v=${globalThis.EW?.VERSION ?? '0'}")`;
}

// A fixed portrait slot for each party member avoids loading a new image on a swap.
export function heroImage(id, portrait = false) {
  const img = new Image();
  img.alt = ''; img.draggable = false;
  img.src = `assets/runtime/pic/portraits/${portrait ? 'portrait_' + id + '_neutral' : 'avatar_' + id}.webp?v=${globalThis.EW.VERSION}`;
  return img;
}

// The last part of the outline is a latch. Full energy without a valid tag
// cannot close it. The clock counts down separately so a ready frame stays closed.
export function bondGauge(g, bond) {
  const { party, meter, save } = g, { trigger, list } = g.data.resonance.bonds;
  const { meterCost, windowAfterTagInSec } = trigger;
  const full = meter >= meterCost;
  const busy = party.cast || party.dash || g.overdrive?.locked;
  if (bond && full && !busy && party.active.alive) {
    const left = Math.max(0, windowAfterTagInSec - (g.time - party.lastSwitch.at));
    return { phase:'window', fill:1, value:t('hud.bondSeconds', { n:(Math.ceil(left * 10) / 10).toFixed(1) }) };
  }
  const pairs = list.filter(b => b.heroes.length === 2 && b.heroes.includes(party.active.id) &&
    b.heroes.every(id => party.heroes.some(h => h.id === id && h.alive)) && save.bondUnlocked(b.id));
  if (!pairs.length) return { phase:'locked', fill:0, value:t('hud.bondUnavailable') };
  if (full && !busy) return { phase:'swap', fill:.94, value:t('act.switch'), pairs };
  const fill = Math.min(1, Math.max(0, meter / meterCost));
  return { phase:'charge', fill:fill * .94, value:Math.floor(fill * 100) + '%', pairs };
}

export class Hud {
  constructor(root, g) {
    this.root = root; this.g = g;
    this.minimap = new Minimap(root);
    this.el = { party: [...root.querySelectorAll('.pm')], obj: $(root, '#obj-text'), room: $(root, '#room-name'), charge: $(root, '#ult-meter .charge'), boss: $(root, '#bossbar'), bossName: $(root, '.bb-name'), bossFill: $(root, '.bb-bar i'),
      banner: $(root, '#banner'), toast: $(root, '#toast'), overlay: $(root, '#overlay'), cd: $(root, '.btn.skill .cd'), ult: $(root, '.btn.ult'), bond: $(root, '.btn.bond'), dev: $(root, '#devbar'),
      interact: $(root, '.btn.interact'), hold: $(root, '#hold'), holdFill: $(root, '#hold i') };
    this.ico = Object.fromEntries(['atk', 'dodge', 'skill', 'swap', 'ult', 'bond'].map((k) => [k, $(root, `.btn.${k} .ico`)]));
    const rim = new URL('assets/runtime/pic/icons/skill_rim_v6.svg',document.baseURI);
    root.style.setProperty('--skill-rim',`url("${rim.href}?v=${globalThis.EW.VERSION}")`);
    this.icon = (slot,id) => setHudIcon(slot,id,true);
    this.icon(this.ico.dodge, 'icon_skill_dodge'); this.icon(this.ico.swap, 'icon_skill_switch');
    // 招式／大招 ID → 中文名（祝福卡的「搭配招式」要顯示名稱，不顯示原始 ID）。
    this.skillNames = new Map();
    for (const h of g.data.heroes.heroes) for (const k of [h.attack, h.ult, h.dodge, ...(h.skills ?? [])]) if (k?.id && k.nameZh) this.skillNames.set(k.id, k.nameZh);
    this.bossFoe = null; this.toastT = 0; this.toastDelay = 0; this.bannerT = 0; this.hold = false;
    this.pad = $(root, '#pad');
    this.comboInk = $(this.el.bond, '.ink');
    this.comboValue = $(this.el.bond, 'b');
    this.tag = document.createElement('div');
    this.tag.className = 'hero-tag';
    this.tag.setAttribute('aria-hidden', 'true');
    this.tag.hidden = true;
    $(root, '#joy-zone').before(this.tag);
    this.refreshParty();
  }
  refreshParty() {
    const { heroes } = this.g.party;
    this.tag.hidden = true;
    this.tag.replaceChildren();
    this.hpReadings = heroes.map(h => ({ value: h.hp, healTime: 0 }));
    this.tagArt = heroes.map(h => heroImage(h.id, true));
    this.tagName = document.createElement('b');
    this.tagTeam = document.createElement('div');
    this.tagTeam.append(...heroes.map(h => heroImage(h.id)));
    this.tag.append(...this.tagArt, this.tagName, this.tagTeam);
    this.pad.dataset.hero = this.g.party.active.id;
    this.tagStage = this.g.stage;
    this.g.party.heroes.forEach((h, i) => { const el = this.el.party[i]; if (!el) return; el.style.setProperty('--c', h.css); const bd = $(el, '.pm-badge'); if (AVATARS.has(h.id)) { bd.style.backgroundImage = `url(assets/runtime/pic/portraits/avatar_${h.id}.webp?v=${globalThis.EW?.VERSION ?? '0'})`; bd.classList.add('av'); } else bd.textContent = h.name.slice(-1); $(el, '.pm-name').textContent = h.name; });
  }

  updateHero() {
    if (this.still !== this.g.reduceMotion) {
      this.still = this.g.reduceMotion;
      this.pad.toggleAttribute('data-still', this.still);
    }
    const { active, idx } = this.g.party;
    if (this.tagStage !== this.g.stage) {
      this.tagStage = this.g.stage;
      this.pad.dataset.hero = active.id;
      this.tag.hidden = true;
    }
    if (this.pad.dataset.hero === active.id) return;
    this.pad.dataset.hero = this.tag.dataset.hero = active.id;
    this.tagName.textContent = active.name;
    this.tagArt.forEach((img,i) => {
      img.hidden = idx !== i;
      this.tagTeam.children[i].classList.toggle('current', idx === i);
    });
    this.tag.hidden = false;
    const still = this.still;
    // Alternate animation names so rapid swaps restart without forcing a layout read.
    const pulse = still ? 'still' : this.pad.dataset.pulse === 'a' ? 'b' : 'a';
    this.tag.dataset.pulse = this.pad.dataset.pulse = pulse;
    clearTimeout(this.tagTimer);
    this.tagTimer = setTimeout(() => { this.tag.hidden = true; }, 940);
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
      const crest = soul && new URL(`assets/runtime/pic/icons/icon_soul_${soul}.png?v=${globalThis.EW.VERSION}`, document.baseURI);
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
    this.updateHero();
    P.heroes.forEach((h, i) => {
      const el = this.el.party[i]; if (!el) return;
      el.classList.toggle('active', i === P.idx); el.classList.toggle('down', !h.alive);
      const ratio = h.alive ? Math.min(1, Math.max(0, h.hp / h.maxHp)) : 0;
      const band = lifeBand(ratio);
      const reading = this.hpReadings[i];
      if (h.hp > reading.value) reading.healTime = .45;
      else if (h.hp < reading.value || !h.alive) reading.healTime = 0;
      else reading.healTime = Math.max(0, reading.healTime - dt);
      reading.value = h.hp;
      if (el.dataset.life !== band) el.dataset.life = band;
      el.classList.toggle('healing', reading.healTime > 0);
      el.querySelector('.pm-hp i').style.setProperty('--p', `${ratio * 100}%`);
      const q = od.hidden(h.id, g.stage?.id), bar = el.querySelector('.pm-od');
      bar.classList.toggle('q', q); bar.firstElementChild.style.setProperty('--p', q ? '0%' : `${od.v[h.id] ?? 0}%`);
      bar.classList.toggle('berserk', !!od.berserk && od.berserk.hero === h);
    });
    const m = Math.min(100, Math.max(0, Math.floor(g.meter)));
    if (this.ultCharge !== m) {
      this.ultCharge = m;
      const portraitRail = this.el.party[0]?.parentElement;
      if (portraitRail) {
        portraitRail.style.setProperty('--active-resonance', m + '%');
        portraitRail.toggleAttribute('data-resonance-full', m === 100);
      }
      this.el.charge.setAttribute('stroke-dashoffset', String(100 - m));
      this.el.ult.classList.toggle('ready', m === 100);
    }
    const bond = P.bondFor?.();
    const { phase, fill, value, pairs } = bondGauge(g, bond);
    const button = this.el.bond;
    const ready = phase === 'window';
    const pair = bond || pairs?.[0];
    if (pair) this.icon(this.ico.bond, 'icon_skill_' + pair.id);
    if (button.dataset.phase !== phase || this.comboValue.textContent !== value) {
      button.dataset.phase = phase;
      button.disabled = !ready;
      this.comboValue.textContent = value;
      button.setAttribute('aria-label', t('hud.bond') + ' ' + value);
    }
    if (this.comboFill !== fill) {
      this.comboFill = fill;
      this.comboInk.setAttribute('stroke-dashoffset', String(100 - fill * 100));
    }
    this.el.party.forEach((el,i) => el.classList.toggle('pair-ready',
      phase === 'swap' && i !== P.idx && pairs.some(b => b.heroes.includes(P.heroes[i]?.id))));
    const label = t('hud.castMeter', { n: m });
    if (this.el.ult.dataset.label !== label) {
      this.el.ult.dataset.label = label;
      this.el.ult.setAttribute('aria-label', label);
    }
    this.icon(this.ico.ult, `icon_skill_${P.active.id}_ult`);
    const a = P.active;
    const followUp = P.dodge || P.dodgeWin > 0;
    const s = (followUp && P.skillOf('dodge')) || P.skillOf('tap');
    paintCooldown(this.el.cd.parentElement, a.cds[s.id], s.cd, g.bless, 'skill');
    paintCooldown(this.ico.dodge.parentElement, P.dodgeCd, P.common.dodgeDefault.cd, g.bless, 'dodge');
    paintCooldown(this.ico.swap.parentElement, P.switchCd, P.common.switchCd, g.bless, 'switch');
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

  // AR-040. The same illustration and effect text appear in the replacement preview.
  blessingTile(c, confirm = false) {
    const tile = document.createElement(confirm ? 'div' : 'button');
    tile.className = 'boon r-' + c.rarity;
    const ids = c.duo ? this.g.data.blessings.duos.find(d => d.id === c.id).requires : [c.spiritId];
    const part = (parent, tag, cls, text) => {
      const el = document.createElement(tag);
      el.className = cls;
      if (text) el.textContent = text;
      parent.append(el);
      return el;
    };
    const art = part(tile, 'span', 'boon-art');
    for (const id of ids) {
      const img = part(art, 'img', '');
      img.src = blessArt(id, 'card');
      img.draggable = false;
      img.alt = '';
    }
    const body = part(tile, 'span', 'boon-body');
    const meta = part(body, 'span', 'boon-meta');
    part(meta, 'span', 'boon-source', c.duo ? t('bless.duo') : c.spirit + ' · ' + c.ability);
    part(meta, 'span', 'boon-tier', t('rarity.' + c.rarity));
    const title = part(body, 'strong', 'boon-name', c.name);
    if (c.level > 1) part(title, 'small', 'boon-level', t('bless.level', { n:c.level }));
    const effect = (parent, text) => {
      for (const word of text.split(/([+−-]?\d+(?:\.\d+)?[%\uFF05]?)/g)) {
        if (/\d/.test(word)) part(parent, 'b', 'boon-value', word);
        else parent.append(word);
      }
    };
    effect(part(body, 'span', 'boon-effect'), c.desc);
    for (const x of c.interactions) {
      const line = part(body, 'span', 'boon-link');
      const name = this.skillNames.get(x.skill);
      if (name) part(line, 'strong', '', name + ' · ');
      effect(line, x.desc);
    }
    if (!confirm && c.replaces) part(body, 'span', 'boon-warning', t('bless.replaces', { name:c.replaces.name }));
    return tile;
  }

  /** 祝福三選一。欄位互斥的卡會先問要不要取代舊的。 */
  showBlessing(cards, pick) {
    this.g.input.reset();
    const o = this.el.overlay; o.hidden = false; o.dataset.kind = 'bless'; this.g.paused = true; this.g.blessingOpen = true;
    o.classList.toggle('still', this.g.reduceMotion);
    $(o, '#ov-title').textContent = t('bless.title'); $(o, '#ov-body').textContent = '';
    $(o, '.ov-actions').innerHTML = '';
    const box = $(o, '#ov-extra');
    const choose = (c) => { this.closeOverlay(); pick(c); this.toast(t('bless.got', { name: c.name })); };
    const render = (index = 0) => {
      box.replaceChildren();
      for (const c of cards) {
        const b = this.blessingTile(c);
        b.dataset.blessing = c.id;
        b.dataset.rarity = c.rarity;
        b.addEventListener('click', () => (c.replaces ? confirmReplace(c) : choose(c)));
        box.appendChild(b);
      }
      const focus = box.children[index];
      focus?.focus({ preventScroll: true });
      if (index) focus?.scrollIntoView({block:'nearest'});
    };
    const confirmReplace = (c) => {
      box.replaceChildren();
      box.append(this.blessingTile(c, true));
      const p = document.createElement('p'); p.textContent = t('bless.confirm', { old: c.replaces.name, name: c.name }); box.appendChild(p);
      const yes = document.createElement('button'); yes.className = 'card choice'; yes.dataset.confirm = 'yes'; yes.textContent = t('bless.replace'); yes.addEventListener('click', () => choose(c));
      const no = document.createElement('button'); no.className = 'card choice'; no.dataset.confirm = 'no'; no.textContent = t('bless.back'); no.addEventListener('click', () => render(cards.indexOf(c)));
      box.append(yes, no);
      no.focus({ preventScroll: true });
      box.scrollTop = 0;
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
      if (AVATARS.has(h.id)) d.append(heroImage(h.id, true));
      const name = document.createElement('b'); name.textContent = h.name; d.append(name); row.append(d);
    }
    box.append(row);
    // Keep the mirror chapter's reveal in its story. No opponent art on exploration stages.
    const boss = g.data.bosses?.bosses?.find(b => b.stage === st.id)
      ?? g.data.bosses?.minibosses?.find(b => b.stage === st.id);
    const title = boss?.titleZh || boss?.nameZh;
    if (title && st.id !== '6-1') {
      const r = document.createElement('div'); r.className = 'br-boss';
      const art = {beast01:'zhuyan',beast02:'xiangliu',beast03:'kui',beast04:'paoxiao',beast05:'zhulong'}[boss.id];
      if (art) {
        r.dataset.bossArt = art;
        const foe = new Image(); foe.alt = ''; foe.draggable = false;
        foe.addEventListener('error', () => foe.remove(), {once:true});
        foe.src = `assets/runtime/pic/strikes/${art}-big.webp?v=${V}`;
        r.append(foe);
      }
      const vs = document.createElement('i'); vs.className = 'br-vs'; vs.setAttribute('aria-hidden', 'true'); vs.textContent = 'VS';
      const label = document.createElement('span'); label.textContent = t('brief.boss');
      const name = document.createElement('b'); name.textContent = title;
      r.append(vs, label, name); box.append(r);
    }
    this.overlay(`${st.id} ${st.map.title}`, t('briefing.objective', { text: st.objective }), [[t('btn.sortie'), () => {}], [t('btn.back'), () => g.toMenu()]], box);
    const [sortie, back] = $(this.el.overlay, '.ov-actions').children;
    sortie.dataset.briefAction = 'sortie';
    back.dataset.briefAction = 'back';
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
    if (!win) { const p = document.createElement('p'); p.className = 'rule'; const note = wipeNote(g.diff, g.stage); p.textContent = note ? t(note) : g.diff.wipeRuleZh; box.appendChild(p); }
    this.overlay(win ? t('end.win', { id: g.stage.id }) : t('end.lose'), !win && stats.cause ? t('end.cause', { cause: stats.cause }) : '', acts, box, { kind: win ? 'win' : 'lose' });
  }
}
