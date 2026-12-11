// HUD：隊員、共鳴值、失控度、目標、首領血條、橫幅、祝福三選一、結算、喚醒提示。文字全部走 i18n key。
import { t } from '../core/i18n.js';
const AVATARS = new Set(['weiyan', 'shenting', 'baizhi', 'yueli', 'hailan']); // 石破沒有立繪：保留文字徽章
const $ = (r, s) => r.querySelector(s);
const iconUrl = (id) => `assets/runtime/icons/${id}.png?v=${globalThis.EW?.VERSION ?? '0'}`;
/** 圖示只在用途 ID 改變時才換 src（隊員切換、合力技可用時）；ID 對應 assets/runtime/icons/<id>.png。 */
const setIcon = (img, id) => { if (img && img.dataset.assetId !== id) { img.dataset.assetId = id; img.src = iconUrl(id); } };

export class Hud {
  constructor(root, g) {
    this.root = root; this.g = g;
    this.el = { party: [...root.querySelectorAll('.pm')], obj: $(root, '#obj-text'), room: $(root, '#room-name'), meter: $(root, '#meter i'), meterTxt: $(root, '#meter b'), boss: $(root, '#bossbar'), bossName: $(root, '.bb-name'), bossFill: $(root, '.bb-bar i'),
      banner: $(root, '#banner'), toast: $(root, '#toast'), overlay: $(root, '#overlay'), cd: $(root, '.btn.skill .cd'), ult: $(root, '.btn.ult'), dev: $(root, '#devbar'),
      summon: $(root, '.btn.summon'), summonCd: $(root, '.btn.summon .cd'), interact: $(root, '.btn.interact'), hold: $(root, '#hold'), holdFill: $(root, '#hold i') };
    this.ico = Object.fromEntries(['atk', 'dodge', 'skill', 'swap', 'ult', 'summon'].map((k) => [k, $(root, `.btn.${k} .ico`)]));
    setIcon(this.ico.dodge, 'icon_skill_dodge'); setIcon(this.ico.swap, 'icon_skill_switch');
    this.bossFoe = null; this.toastT = 0; this.bannerT = 0; this.hold = false;
    g.party.heroes.forEach((h, i) => { const el = this.el.party[i]; if (!el) return; el.style.setProperty('--c', h.css); const bd = $(el, '.pm-badge'); if (AVATARS.has(h.id)) { bd.style.backgroundImage = `url(assets/runtime/portraits/avatar_${h.id}.webp?v=${globalThis.EW?.VERSION ?? '0'})`; bd.classList.add('av'); } else bd.textContent = h.name.slice(-1); $(el, '.pm-name').textContent = h.name; });
  }

  toast(text) { this.el.toast.textContent = text; this.el.toast.classList.add('on'); this.toastT = 1.8; }
  banner(title, sub = '') { const b = this.el.banner; b.querySelector('b').textContent = title; b.querySelector('span').textContent = sub; b.classList.add('on'); this.bannerT = 2.2; }
  setRoom(n) { this.el.room.textContent = n; }
  bossBar(foe, name) { this.bossFoe = foe; this.el.boss.hidden = !foe; if (foe) this.el.bossName.textContent = name ?? foe.def.titleZh; }
  /** 喚醒提示：靠近倒地的首領時顯示長按互動的進度。 */
  holdPrompt(show, frac) { this.hold = show; this.el.hold.hidden = !show; this.el.interact.hidden = !show; this.el.holdFill.style.width = `${Math.min(1, frac) * 100}%`; }

  update(dt) {
    const g = this.g, P = g.party, od = g.overdrive;
    P.heroes.forEach((h, i) => {
      const el = this.el.party[i]; if (!el) return;
      el.classList.toggle('active', i === P.idx); el.classList.toggle('down', !h.alive);
      el.querySelector('.pm-hp i').style.setProperty('--p', `${Math.max(0, h.hp / h.maxHp) * 100}%`);
      const q = od.hidden(h.id, g.stage?.id), bar = el.querySelector('.pm-od');
      bar.classList.toggle('q', q); bar.firstElementChild.style.width = q ? '0%' : `${od.v[h.id] ?? 0}%`;
      bar.classList.toggle('berserk', !!od.berserk && od.berserk.hero === h);
    });
    const m = g.meter; this.el.meter.style.setProperty('--p', `${m}%`); this.el.meterTxt.textContent = t('hud.meter', { n: Math.floor(m) });
    this.el.ult.classList.toggle('ready', m >= 100);
    const bond = P.bondFor?.();
    setIcon(this.ico.ult, bond ? `icon_skill_${bond.id}` : `icon_skill_${P.active.id}_ult`);
    const a = P.active, s = a.def.skills.find((k) => k.slot === 'tap'), cd = Math.max(0, a.cds[s.id] ?? 0);
    this.el.cd.style.transform = `scaleY(${cd / s.cd})`; this.el.cd.parentElement.classList.toggle('cooling', cd > 0);
    setIcon(this.ico.atk, `icon_skill_${a.id}_atk`); setIcon(this.ico.skill, `icon_skill_${s.id}`);
    $(this.root, '#skill-name').textContent = s.nameZh; $(this.root, '#atk-name').textContent = a.def.attack.nameZh;
    const sm = g.summons.current; this.el.summon.hidden = !sm || this.hold;
    if (sm) { setIcon(this.ico.summon, `icon_soul_${sm.id.replace(/^summon_/, '')}`); this.el.summonCd.style.transform = `scaleY(${g.summons.cdFrac})`; this.el.summon.classList.toggle('cooling', g.summons.cd > 0); this.el.summon.classList.toggle('ready', g.summons.cd <= 0); $(this.el.summon, 'b').textContent = sm.nameZh.replace(/^[^:\uff1a]*[:\uff1a]/, ''); }
    this.el.obj.textContent = g.stage?.objective ?? '';
    if (this.bossFoe) this.el.bossFill.style.width = `${this.bossFoe.hpFrac * 100}%`;
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.el.toast.classList.remove('on');
    if (this.bannerT > 0 && (this.bannerT -= dt) <= 0) this.el.banner.classList.remove('on');
  }

  /** html 可以是字串或 DOM 節點。 */
  overlay(title, body, actions, html = '') {
    const o = this.el.overlay; o.hidden = false; o.querySelectorAll('.ov-close').forEach((e) => e.remove());
    $(o, '#ov-title').textContent = title; $(o, '#ov-body').textContent = body;
    const ex = $(o, '#ov-extra'); ex.innerHTML = ''; if (typeof html === 'string') ex.innerHTML = html; else ex.appendChild(html);
    const box = $(o, '.ov-actions'); box.innerHTML = '';
    for (const [label, fn] of actions) { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', () => { this.closeOverlay(); fn(); }); box.appendChild(b); }
    this.g.paused = true;
  }
  closeOverlay() { this.el.overlay.hidden = true; this.el.overlay.querySelectorAll('.ov-close').forEach((e) => e.remove()); $(this.el.overlay, '#ov-extra').innerHTML = ''; this.g.paused = false; this.g.briefingOn = false; this.g.blessingOpen = false; }

  /** 祝福三選一。欄位互斥的卡會先問要不要取代舊的。 */
  showBlessing(cards, pick) {
    const o = this.el.overlay; o.hidden = false; this.g.paused = true; this.g.blessingOpen = true;
    $(o, '#ov-title').textContent = t('bless.title'); $(o, '#ov-body').textContent = '';
    $(o, '.ov-actions').innerHTML = '';
    const box = $(o, '#ov-extra');
    const choose = (c) => { this.closeOverlay(); pick(c); this.toast(t('bless.got', { name: c.name })); };
    const render = () => {
      box.innerHTML = '';
      for (const c of cards) {
        const b = document.createElement('button'); b.className = `card r-${c.rarity}`; b.dataset.blessing = c.id; b.dataset.rarity = c.rarity;
        const lines = [`<small>${c.duo ? t('bless.duo') : `${c.spirit} / ${c.ability}`} ${t(`rarity.${c.rarity}`)}${c.level > 1 ? ` ${t('bless.level', { n: c.level })}` : ''}</small>`, `<b>${c.name}</b>`, `<span>${c.desc}</span>`];
        for (const x of c.interactions) lines.push(`<em>${x.skill}: ${x.desc}</em>`);
        if (c.replaces) lines.push(`<em class="warn">${t('bless.replaces', { name: c.replaces.name })}</em>`);
        b.innerHTML = lines.join('');
        b.addEventListener('click', () => (c.replaces ? confirmReplace(c) : choose(c)));
        box.appendChild(b);
      }
    };
    const confirmReplace = (c) => {
      box.innerHTML = '';
      const p = document.createElement('p'); p.textContent = t('bless.confirm', { old: c.replaces.name, name: c.name }); box.appendChild(p);
      const yes = document.createElement('button'); yes.className = 'card'; yes.dataset.confirm = 'yes'; yes.textContent = t('bless.replace'); yes.addEventListener('click', () => choose(c));
      const no = document.createElement('button'); no.className = 'card'; no.dataset.confirm = 'no'; no.textContent = t('bless.back'); no.addEventListener('click', render);
      box.append(yes, no);
    };
    render();
  }

  showEnd(win, detail) {
    const g = this.g;
    const acts = win ? [[t('btn.menu'), () => g.toMenu()]] : [[t('btn.retry'), () => g.retryAfterWipe()], [t('btn.menu'), () => g.toMenu()]];
    if (win) { const next = g.nextStageId(); if (next) acts.unshift([t('btn.next'), () => g.startStage(next)]); }
    const extra = win ? '' : `<p class="rule">${g.diff.wipeRuleZh}</p>`;
    this.overlay(win ? t('end.win', { id: g.stage.id }) : t('end.lose'), detail, acts, extra);
  }
}
