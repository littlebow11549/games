// 輸入：虛擬搖桿（觸控）、鍵盤 WASD／方向鍵、畫面按鈕。按鈕以 data-act 標記。
const KEYS = { j: 'attack', J: 'attack', ' ': 'dodge', k: 'skill', K: 'skill', Tab: 'switch', l: 'ult', L: 'ult', q: 'summon', e: 'interact', E: 'interact', 1: 'switch0', 2: 'switch1', 3: 'switch2' };
const DIRS = { w: [0, 1], W: [0, 1], ArrowUp: [0, 1], s: [0, -1], S: [0, -1], ArrowDown: [0, -1], a: [-1, 0], A: [-1, 0], ArrowLeft: [-1, 0], d: [1, 0], D: [1, 0], ArrowRight: [1, 0] };

export class Input {
  constructor(root, joyZone, base, knob) {
    this.down = new Set(); this.edge = new Map(); this.dirs = new Set(); this.joy = { x: 0, y: 0 }; this.enabled = true;
    window.addEventListener('keydown', (e) => {
      if (!this.enabled || e.repeat) return;
      if (DIRS[e.key]) { this.dirs.add(e.key); e.preventDefault(); return; }
      const a = KEYS[e.key]; if (a) { this.down.add(a); this.edge.set(a, performance.now()); e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => { this.dirs.delete(e.key); const a = KEYS[e.key]; if (a) this.down.delete(a); });
    // 畫面按鈕：放開、取消、失去指標捕捉（按鈕被遮住或隱藏時只會收到這個）都要放開
    this.btnUps = [];
    root.querySelectorAll('[data-act]').forEach((b) => {
      const act = b.dataset.act;
      b.addEventListener('pointerdown', (e) => { if (!this.enabled) return; e.preventDefault(); this.down.add(act); this.edge.set(act, performance.now()); b.classList.add('on'); b.setPointerCapture?.(e.pointerId); });
      const up = () => { this.down.delete(act); b.classList.remove('on'); };
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up);
      this.btnUps.push(up);
    });
    // 虛擬搖桿（浮動）：按下處是中心，手指拉超過半徑時中心跟著手指走，方向不會卡在邊緣。
    // 之前只靠 pointerup 解除：劇情卡／暫停蓋上、轉向、切出 App 時收不到，搖桿會以為手指還按著而不再回應。
    let pid = null, ox = 0, oy = 0;
    const R = 46, DEAD = 0.12, FOLLOW = 1.25;
    const rest = () => { const r = joyZone.getBoundingClientRect(); base.classList.add('rest'); base.style.left = (r.left + Math.min(96, r.width * 0.35)) + 'px'; base.style.top = (r.bottom - 120) + 'px'; knob.style.transform = 'translate(-50%,-50%)'; };
    const endJoy = () => { if (pid !== null) { try { joyZone.releasePointerCapture?.(pid); } catch { /* 已釋放 */ } } pid = null; this.joy = { x: 0, y: 0 }; rest(); };
    this.endJoy = endJoy;
    joyZone.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      if (pid !== null && pid !== e.pointerId) endJoy(); // 舊手指沒正常放開時，新的一按直接接管
      pid = e.pointerId; ox = e.clientX; oy = e.clientY; e.preventDefault();
      try { joyZone.setPointerCapture(pid); } catch { /* 部分瀏覽器不支援 */ }
      base.classList.remove('rest'); base.style.left = ox + 'px'; base.style.top = oy + 'px'; knob.style.transform = 'translate(-50%,-50%)';
    });
    joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy);
      if (l > R * FOLLOW) { ox += dx / l * (l - R * FOLLOW); oy += dy / l * (l - R * FOLLOW); base.style.left = ox + 'px'; base.style.top = oy + 'px'; dx = e.clientX - ox; dy = e.clientY - oy; }
      const k = Math.min(1, Math.hypot(dx, dy) / R), cx = k > 0 ? dx / Math.hypot(dx, dy) * k * R : 0, cy = k > 0 ? dy / Math.hypot(dx, dy) * k * R : 0;
      const m = k < DEAD ? 0 : (k - DEAD) / (1 - DEAD);
      this.joy = k > 0 ? { x: cx / (k * R) * m, y: -cy / (k * R) * m } : { x: 0, y: 0 };
      knob.style.transform = `translate(calc(${cx}px - 50%),calc(${cy}px - 50%))`;
    });
    const end = (e) => { if (e.pointerId === pid) endJoy(); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) joyZone.addEventListener(ev, end);
    window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
    // 轉向、切出 App、視窗失焦：全部放開
    const releaseAll = () => { this.dirs.clear(); this.down.clear(); this.btnUps.forEach((f) => f()); endJoy(); };
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
    window.addEventListener('orientationchange', releaseAll);
    rest(); window.addEventListener('resize', () => { if (pid === null) rest(); });
  }

  get move() {
    let x = this.joy.x, y = this.joy.y;
    for (const k of this.dirs) { x += DIRS[k][0]; y += DIRS[k][1]; }
    const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }
  pressed(a) { return this.edge.delete(a); }
  held(a) { return this.down.has(a); }
  /** 有推進遊戲時清掉邊緣輸入；命中停頓、字卡期間不推進，輸入保留 0.2 秒（輸入緩衝），避免吃鍵。 */
  endFrame(stepped = true) { const now = performance.now(); for (const [a, t] of this.edge) if (stepped || now - t > 200) this.edge.delete(a); }
  reset() { this.down.clear(); this.edge.clear(); this.dirs.clear(); this.btnUps?.forEach((f) => f()); this.endJoy?.(); }
}
