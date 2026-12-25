// 擊中反饋：鏡頭震動、朝出拳方向的頂動、鏡頭瞬間拉近、畫面邊緣閃光與手機震動。
// 三個不同頻率的正弦疊成平滑亂動；逐格亂數會變成雜訊，看起來像掉格。
const wob = (t, s) => (Math.sin(t * 61 + s) + Math.sin(t * 97 + s * 2.3) * .6 + Math.sin(t * 37 + s * 4.1) * .5) / 2.1;
// 由普攻到大招逐級加重；tick 是大招光束持續命中，final 是大招收尾。
export const LEVELS = Object.freeze({ //  震動  頂動  拉近  閃光  手機(ms)
  light: [.24, .07, .008, 0, 0], heavy: [.36, .14, .018, 0, 10], skill1: [.55, .28, .04, .22, 22], skill2: [.76, .36, .06, .42, 38],
  skill3: [.98, .44, .085, .66, 60], tick: [.55, .05, 0, 0, 0], final: [1.4, .8, .14, 1, 140],
});
export class ImpactFeel {
  constructor(glow, reduce = () => false) { this.glow = glow; this.reduce = reduce; this.clear(); }
  clear() { this.t = this.kick = this.zoom = 0; this.flashAt = this.buzzAt = -9; this.dir = { x: 0, z: 0 }; }
  /** 回傳要套到 game.shake 的震動量；減少動態時全部關閉。 */
  hit(level, dir) {
    if (this.reduce()) return 0;
    const [shake, kick, zoom, flash, buzz] = LEVELS[level];
    if (kick >= this.kick) { this.kick = kick; this.dir = dir ?? this.dir; }
    this.zoom = Math.max(this.zoom, zoom);
    // 閃光一秒最多 3 次，避免高頻閃爍造成不適。
    if (flash && this.t - this.flashAt > .34) { this.flashAt = this.t; this.glow.flash = Math.max(this.glow.flash, flash); }
    if (buzz && this.t - this.buzzAt > .12) { this.buzzAt = this.t; try { globalThis.navigator?.vibrate?.(buzz); } catch { /* 裝置不支援時略過 */ } }
    return shake;
  }
  /** 在 lookAt 之前呼叫：位移。shake 為 game.shake。 */
  move(camera, shake, dt) {
    this.t += dt; this.kick *= Math.exp(-dt * 11); this.zoom *= Math.exp(-dt * 9);
    if (this.reduce()) return;
    const a = Math.min(1.25, shake) ** 1.5 * .42;
    camera.position.x += wob(this.t, 1) * a + this.dir.x * this.kick; camera.position.y += wob(this.t, 5) * a * .8; camera.position.z += wob(this.t, 9) * a + this.dir.z * this.kick;
  }
  /** 在 lookAt 之後呼叫：畫面滾轉與拉近。 */
  tilt(camera, shake, fov) {
    if (this.reduce()) return;
    const a = Math.min(1.25, shake) ** 1.5;
    camera.rotateX(wob(this.t, 3) * a * .014); camera.rotateY(wob(this.t, 7) * a * .014); camera.rotateZ(wob(this.t, 11) * a * .035);
    const want = fov * (1 - this.zoom); if (Math.abs(camera.fov - want) > .01) { camera.fov = want; camera.updateProjectionMatrix(); }
  }
}
