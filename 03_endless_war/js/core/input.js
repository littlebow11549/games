// 輸入：虛擬搖桿（觸控）、鍵盤 WASD／方向鍵、畫面按鈕。按鈕以 data-act 標記。
const KEYS = { j: 'attack', J: 'attack', ' ': 'dodge', k: 'skill', K: 'skill', Tab: 'switch', t: 'cycleTarget', T: 'cycleTarget', l: 'ult', L: 'ult', q: 'summon', e: 'interact', E: 'interact', 1: 'switch0', 2: 'switch1', 3: 'switch2' };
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
    window.addEventListener('blur', () => { this.dirs.clear(); this.down.clear(); });
    root.querySelectorAll('[data-act]').forEach((b) => {
      const act = b.dataset.act;
      if (act === 'cycleTarget') b.addEventListener('click', (e) => { if (this.enabled && e.detail === 0) this.edge.set(act, performance.now()); });
      b.addEventListener('pointerdown', (e) => { if (!this.enabled) return; e.preventDefault(); this.down.add(act); this.edge.set(act, performance.now()); b.classList.add('on'); b.setPointerCapture?.(e.pointerId); });
      const up = () => { this.down.delete(act); b.classList.remove('on'); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    });
    let pid = null, ox = 0, oy = 0;
    const R = 46;
    joyZone.addEventListener('pointerdown', (e) => {
      if (pid !== null) return; pid = e.pointerId; ox = e.clientX; oy = e.clientY; joyZone.setPointerCapture(pid);
      base.classList.remove('rest'); base.style.left = ox + 'px'; base.style.top = oy + 'px'; knob.style.transform = 'translate(-50%,-50%)';
    });
    joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy);
      if (l > R) { dx = dx / l * R; dy = dy / l * R; }
      this.joy = { x: dx / R, y: -dy / R }; knob.style.transform = `translate(calc(${dx}px - 50%),calc(${dy}px - 50%))`;
    });
    // 靜止時搖桿停在左下固定位置，讓玩家看得到左手的移動操作；按下時移到手指位置。
    const rest = () => { const r = joyZone.getBoundingClientRect(); base.classList.add('rest'); base.style.left = (r.left + Math.min(96, r.width * 0.35)) + 'px'; base.style.top = (r.bottom - 120) + 'px'; knob.style.transform = 'translate(-50%,-50%)'; };
    rest(); window.addEventListener('resize', rest);
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; this.joy = { x: 0, y: 0 }; rest(); };
    joyZone.addEventListener('pointerup', end); joyZone.addEventListener('pointercancel', end);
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
  reset() { this.down.clear(); this.edge.clear(); this.dirs.clear(); this.joy = { x: 0, y: 0 }; }
}
