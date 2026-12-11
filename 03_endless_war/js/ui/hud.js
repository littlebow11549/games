// HUD：隊員、共鳴值、目標、首領血條、橫幅、祝福三選一、結算。文字暫放在這裡，之後由 ⑩ 搬進 data/i18n。
const $ = (r, s) => r.querySelector(s);

export class Hud {
  constructor(root, g) {
    this.root = root; this.g = g;
    this.el = { party: [...root.querySelectorAll('.pm')], obj: $(root, '#obj-text'), room: $(root, '#room-name'), meter: $(root, '#meter i'), meterTxt: $(root, '#meter b'), boss: $(root, '#bossbar'), bossName: $(root, '.bb-name'), bossFill: $(root, '.bb-bar i'),
      banner: $(root, '#banner'), toast: $(root, '#toast'), overlay: $(root, '#overlay'), cd: $(root, '.btn.skill .cd'), ult: $(root, '.btn.ult'), dev: $(root, '#devbar') };
    this.bossFoe = null; this.toastT = 0; this.bannerT = 0;
  }

  toast(text) { this.el.toast.textContent = text; this.el.toast.classList.add('on'); this.toastT = 1.8; }
  banner(title, sub = '') { const b = this.el.banner; b.querySelector('b').textContent = title; b.querySelector('span').textContent = sub; b.classList.add('on'); this.bannerT = 2.2; }
  setRoom(n) { this.el.room.textContent = n; }
  bossBar(foe, name) { this.bossFoe = foe; this.el.boss.hidden = !foe; if (foe) this.el.bossName.textContent = name ?? foe.def.titleZh; }

  update(dt) {
    const g = this.g, P = g.party;
    P.heroes.forEach((h, i) => {
      const el = this.el.party[i]; if (!el) return;
      el.classList.toggle('active', i === P.idx); el.classList.toggle('down', !h.alive);
      el.querySelector('.pm-hp i').style.width = `${Math.max(0, h.hp / h.maxHp) * 100}%`;
    });
    const m = g.meter; this.el.meter.style.width = `${m}%`; this.el.meterTxt.textContent = `共鳴 ${Math.floor(m)}`;
    this.el.ult.classList.toggle('ready', m >= 100);
    const a = P.active, s = a.def.skills.find((k) => k.slot === 'tap'), cd = Math.max(0, a.cds[s.id] ?? 0);
    this.el.cd.style.transform = `scaleY(${cd / s.cd})`;
    $(this.root, '#skill-name').textContent = s.nameZh; $(this.root, '#atk-name').textContent = a.def.attack.nameZh;
    this.el.obj.textContent = g.stage?.objective ?? '';
    if (this.bossFoe) this.el.bossFill.style.width = `${this.bossFoe.hpFrac * 100}%`;
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.el.toast.classList.remove('on');
    if (this.bannerT > 0 && (this.bannerT -= dt) <= 0) this.el.banner.classList.remove('on');
  }

  overlay(title, body, actions, html = '') {
    const o = this.el.overlay; o.hidden = false;
    $(o, '#ov-title').textContent = title; $(o, '#ov-body').textContent = body; $(o, '#ov-extra').innerHTML = html;
    const box = $(o, '.ov-actions'); box.innerHTML = '';
    for (const [label, fn] of actions) { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', () => { this.closeOverlay(); fn(); }); box.appendChild(b); }
    this.g.paused = true;
  }
  closeOverlay() { this.el.overlay.hidden = true; $(this.el.overlay, '#ov-extra').innerHTML = ''; this.g.paused = false; }

  showBlessing(cards, pick) {
    const o = this.el.overlay; o.hidden = false; this.g.paused = true;
    $(o, '#ov-title').textContent = '精靈祝福　三選一'; $(o, '#ov-body').textContent = '';
    $(o, '.ov-actions').innerHTML = '';
    const box = $(o, '#ov-extra'); box.innerHTML = '';
    for (const c of cards) {
      const b = document.createElement('button'); b.className = 'card'; b.dataset.blessing = c.id;
      b.innerHTML = `<small>${c.spirit}・${c.ability}</small><b>${c.name}</b><span>${c.desc}</span>`;
      b.addEventListener('click', () => { this.closeOverlay(); pick(c); this.toast(`取得祝福：${c.name}`); });
      box.appendChild(b);
    }
  }

  showEnd(win, detail) {
    const g = this.g;
    const acts = win ? [['回選單', () => g.toMenu()]] : [['重試', () => g.startStage(g.stage.id)], ['回選單', () => g.toMenu()]];
    if (win) { const next = g.nextStageId(); if (next) acts.unshift(['下一關', () => g.startStage(next)]); }
    this.overlay(win ? `${g.stage.id} 過關` : '全滅', detail, acts);
  }
}
