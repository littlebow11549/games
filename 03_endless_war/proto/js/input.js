// 鍵盤＋觸控輸入。動作有 0.18 秒緩衝：在攻擊動作中先按下的閃避或技能，動作結束後仍會觸發。
const KEY_ACTIONS = {
  KeyJ: 'attack', Space: 'dodge', KeyK: 'skill', KeyL: 'ult', KeyQ: 'summon', KeyE: 'interact',
  Tab: 'switch', Digit1: 'switch0', Digit2: 'switch1', Digit3: 'switch2',
  KeyR: 'restart', KeyH: 'help', Escape: 'help', Enter: 'interact',
};
const MOVE_KEYS = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const JOY_MAX = 56;

export class Input {
  constructor(hud) {
    this.down = new Set();        // 按住中的移動鍵
    this.held = new Set();        // 按住中的動作（普攻可長按連打）
    this.pressedAt = new Map();   // 動作 → 按下時間（秒）
    this.joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
    this.lastDevice = 'keyboard';
    this.hud = hud;
    this.now = 0;
    this._bindKeyboard();
    this._bindTouch();
  }

  _press(action) {
    // Start the buffer on the first simulation tick that can consume this input.
    this.pressedAt.set(action, null);
    this.held.add(action);
  }

  _release(action) { this.held.delete(action); }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (MOVE_KEYS[e.code] || KEY_ACTIONS[e.code]) e.preventDefault();
      this.lastDevice = 'keyboard';
      if (MOVE_KEYS[e.code]) { this.down.add(e.code); return; }
      const a = KEY_ACTIONS[e.code];
      if (a && !e.repeat) this._press(a);
    });
    window.addEventListener('keyup', (e) => {
      if (MOVE_KEYS[e.code]) { this.down.delete(e.code); return; }
      const a = KEY_ACTIONS[e.code];
      if (a) this._release(a);
    });
    window.addEventListener('blur', () => { this.down.clear(); this.held.clear(); this._joyEnd(); });
  }

  _bindTouch() {
    const zone = this.hud.el.joyZone;
    zone.addEventListener('pointerdown', (e) => {
      if (this.joy.id !== null) return;
      e.preventDefault();
      this.lastDevice = 'touch';
      zone.setPointerCapture(e.pointerId);
      this.joy.id = e.pointerId;
      this.joy.ox = e.clientX; this.joy.oy = e.clientY;
      this.joy.x = 0; this.joy.y = 0;
      this.hud.showJoy(e.clientX, e.clientY, 0, 0);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joy.id) return;
      let dx = e.clientX - this.joy.ox, dy = e.clientY - this.joy.oy;
      const len = Math.hypot(dx, dy);
      if (len > JOY_MAX) { dx *= JOY_MAX / len; dy *= JOY_MAX / len; }
      this.joy.x = dx / JOY_MAX; this.joy.y = -dy / JOY_MAX;
      this.hud.showJoy(this.joy.ox, this.joy.oy, dx, dy);
    });
    const end = (e) => { if (e.pointerId === this.joy.id) this._joyEnd(); };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);

    for (const btn of this.hud.el.actionButtons) {
      const action = btn.dataset.act;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (e.pointerType !== 'mouse') this.lastDevice = 'touch';
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('down');
        this._press(action);
      });
      const up = () => { btn.classList.remove('down'); this._release(action); };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
    }
    // 觸控時阻止頁面捲動與雙擊縮放
    document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _joyEnd() {
    this.joy.id = null; this.joy.x = 0; this.joy.y = 0;
    this.hud.hideJoy();
  }

  /** 螢幕座標的移動向量：x 右、y 上，長度 0..1 */
  move() {
    let x = 0, y = 0;
    for (const code of this.down) { x += MOVE_KEYS[code][0]; y += MOVE_KEYS[code][1]; }
    const kl = Math.hypot(x, y);
    if (kl > 0) { x /= kl; y /= kl; }
    if (this.joy.id !== null) {
      const jl = Math.hypot(this.joy.x, this.joy.y);
      if (jl > 0.18) { x = this.joy.x; y = this.joy.y; if (jl > 1) { x /= jl; y /= jl; } }
    }
    return { x, y };
  }

  /** 取用一次緩衝中的動作；成功回傳 true */
  consume(action, window = 0.18) {
    const t = this.pressedAt.get(action);
    if (t === undefined) return false;
    this.pressedAt.delete(action);
    return this.now - t <= window;
  }

  isHeld(action) { return this.held.has(action); }

  peek(action, window = 0.18) {
    const t = this.pressedAt.get(action);
    return t !== undefined && this.now - t <= window;
  }

  tick(now) {
    this.now = now;
    for (const [action, time] of this.pressedAt) {
      if (time === null) this.pressedAt.set(action, now);
      else if (now - time > 1) this.pressedAt.delete(action);
    }
  }
}
