// 輸入：虛擬搖桿（觸控）、滑鼠、鍵盤 WASD／方向鍵、畫面按鈕。按鈕以 data-act 標記。
const KEYS = {
  KeyU: 'switch', KeyH: 'cycleTarget',
  KeyJ: 'attack', Space: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge',
  KeyK: 'skill', KeyR: 'skill', Tab: 'switch', KeyT: 'cycleTarget', KeyY: 'cycleTarget',
  KeyL: 'ult', KeyF: 'ult', KeyG: 'bond', KeyO: 'ult', KeyE: 'interact',
  Digit1: 'switch0', Digit2: 'switch1', Digit3: 'switch2',
};
const DIRS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

// 注音、日文 IME 可能回傳 Process 或不同字元，優先讀實體鍵位。
export function keyCodeOf(e) {
  if (e.code && e.code !== 'Unidentified') return e.code;
  if (/^[a-z]$/i.test(e.key)) return 'Key' + e.key.toUpperCase();
  if (/^[0-9]$/.test(e.key)) return 'Digit' + e.key;
  return e.key === ' ' ? 'Space' : e.key === 'Shift' ? 'ShiftLeft' : e.key;
}
export function systemKey(e) {
  return e.metaKey || e.ctrlKey || e.altKey || e.target?.isContentEditable ||
    e.target?.closest?.('input,textarea,select,[contenteditable=true]');
}

// Mobile WebKit can ignore viewport zoom limits. Cancel browser gestures only:
// pointer streams still drive both thumbs, and touchend still activates UI buttons.
export function lockTouchZoom(doc) {
  const capture = { capture:true, passive:false };
  const cancel = e => { if (e.cancelable) e.preventDefault(); };
  for (const name of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) {
    doc.addEventListener(name, cancel, capture);
  }
  doc.addEventListener('touchmove', e => {
    if (e.touches.length > 1) cancel(e);
  }, capture);
}

export class Input {
  constructor(root, joyZone, base, knob) {
    this.down = new Set(); this.edge = new Map(); this.dirs = new Set(); this.joy = { x: 0, y: 0 }; this.enabled = true;
    this.keys = new Set(); this.mouseAttack = false;
    this.canPlay = () => true;
    const bondButton = root.querySelector?.('[data-act="bond"]');
    window.addEventListener('keydown', (e) => {
      // Control by itself can be the first half of a Mac secondary click while moving.
      if (e.key === 'Control' && !e.metaKey && !e.altKey) return;
      // Safari 可能不送出 Command 組合期間的 keyup。
      if (e.metaKey || e.ctrlKey || e.altKey) { this.reset(); return; }
      if (!this.enabled || e.defaultPrevented || systemKey(e) || !this.canPlay()) return;
      const code = keyCodeOf(e);
      if (!Object.hasOwn(DIRS, code) && !Object.hasOwn(KEYS, code)) return;
      e.preventDefault();
      // 戰鬥劇情結束後仍長按互動鍵，可接回喚醒；不重發瞬發技能。
      if (e.repeat || this.keys.has(code)) {
        if (code === 'KeyE') this.keys.add(code);
        return;
      }
      if (DIRS[code]) this.dirs.add(code);
      else {
        const action = KEYS[code];
        if (action === 'bond' && bondButton?.disabled) return;
        if (!this.held(action)) this.edge.set(action, performance.now());
        this.keys.add(code);
      }
    });
    window.addEventListener('keyup', (e) => {
      const code = keyCodeOf(e);
      this.dirs.delete(code); this.keys.delete(code);
    });
    for (const type of ['blur', 'pagehide']) window.addEventListener(type, () => this.reset());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });
    // A release can land outside the original button if WebKit loses pointer capture.
    const releases = new Map();
    const finish = e => releases.get(e.pointerId)?.up(e);
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, finish, true);
    // iOS interruptions can end a touch without its matching pointerup. Touch and
    // pointer IDs differ, so check which controls still own a finger by target.
    const finishTouches = e => {
      for (const [pointerId, { control, up }] of releases) {
        if (control && !Array.from(e.touches).some(t => control.contains(t.target))) up({ pointerId });
      }
    };
    for (const type of ['touchend','touchcancel']) window.addEventListener(type, finishTouches, true);
    root.querySelectorAll('[data-act]').forEach((b) => {
      const act = b.dataset.act;
      const fingers = new Set();
      b.addEventListener('click', e => {
        if (!b.disabled && this.enabled && e.detail === 0 && this.canPlay()) this.edge.set(act, performance.now());
      });
      b.addEventListener('pointerdown', e => {
        if (b.disabled || !this.enabled || !this.canPlay() || e.button > 0) return;
        e.preventDefault();
        if (!this.down.has(act)) fingers.clear();
        fingers.add(e.pointerId);
        releases.set(e.pointerId, { control: e.pointerType === 'touch' ? b : null, up });
        if (!this.held(act)) this.edge.set(act, performance.now());
        this.down.add(act);
        b.classList.add('on');
        b.setPointerCapture?.(e.pointerId);
      });
      const up = e => {
        if (!fingers.delete(e.pointerId)) return;
        releases.delete(e.pointerId);
        if (fingers.size) return;
        this.down.delete(act); b.classList.remove('on');
      };
      for (const event of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(event, up);
    });
    // Only playfield surfaces handle mouse combat. HUD controls keep their own actions.
    const mouseReady = () => this.enabled && this.canPlay();
    for (const surface of [root.querySelector?.('#view'), joyZone]) {
      if (!surface) continue;
      surface.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || !mouseReady() || e.metaKey || e.altKey) return;
        if (e.button === 2 || (e.button === 0 && e.ctrlKey)) {
          this.edge.set('dodge', performance.now());
        } else if (e.button === 0) {
          if (!this.held('attack')) this.edge.set('attack', performance.now());
          this.mouseAttack = true;
        }
      });
      // Pointer Events only send pointerdown for the first held mouse button.
      surface.addEventListener('mousedown', e => {
        if (e.button === 2 && (e.buttons & 1) && mouseReady()) this.edge.set('dodge', performance.now());
      });
    }
    // Keep the browser's image-save menu off artwork and combat alike.
    document.addEventListener('contextmenu', e => {
      if (!e.pointerType || e.pointerType === 'mouse') e.preventDefault();
    }, true);
    const releaseMouse = e => {
      if (e.type === 'mouseup' ? e.button === 0 : e.pointerType === 'mouse') this.mouseAttack = false;
    };
    for (const type of ['mouseup', 'pointerup', 'pointercancel']) window.addEventListener(type, releaseMouse, true);
    let pid = null, ox = 0, oy = 0;
    const R = 46;
    joyZone.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || pid !== null || !this.enabled || !this.canPlay()) return;
      pid = e.pointerId; ox = e.clientX; oy = e.clientY;
      releases.set(pid, { control: e.pointerType === 'touch' ? joyZone : null, up: end });
      joyZone.setPointerCapture(pid);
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
    this.release = () => {
      releases.clear();
      if (pid !== null) { pid = null; rest(); }
      root.querySelectorAll('[data-act].on').forEach(b => b.classList.remove('on'));
    };
    rest(); window.addEventListener('resize', () => { this.reset(); rest(); });
    const end = (e) => { if (e.pointerId !== pid) return; releases.delete(pid); pid = null; this.joy = { x: 0, y: 0 }; rest(); };
    joyZone.addEventListener('pointerup', end); joyZone.addEventListener('pointercancel', end); joyZone.addEventListener('lostpointercapture', end);
  }

  get move() {
    let x = this.joy.x, y = this.joy.y;
    for (const k of this.dirs) { x += DIRS[k][0]; y += DIRS[k][1]; }
    const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }
  pressed(a) { return this.edge.delete(a); }
  held(a) {
    if (a === 'attack' && this.mouseAttack) return true;
    if (this.down.has(a)) return true;
    for (const code of this.keys) if (KEYS[code] === a) return true;
    return false;
  }
  /** 有推進遊戲時清掉邊緣輸入；命中停頓、字卡期間不推進，輸入保留 0.2 秒（輸入緩衝），避免吃鍵。 */
  endFrame(stepped = true) { const now = performance.now(); for (const [a, t] of this.edge) if (stepped || now - t > 200) this.edge.delete(a); }
  reset() { this.mouseAttack = false; this.release(); this.keys.clear(); this.down.clear(); this.edge.clear(); this.dirs.clear(); this.joy = { x: 0, y: 0 }; }
}
