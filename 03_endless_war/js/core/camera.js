// 俯視斜角跟隨鏡頭：指數平滑（不受幀率影響）、移動前瞻、首領房拉遠、震動疊在最後。
// 直式與橫式各有一組參數，旋轉時即時切換，不重載。
import * as THREE from 'three';
import { CAM } from './config.js';

export class CameraRig {
  constructor(camera, yawDeg = CAM.yaw) {
    this.camera = camera;
    this.focus = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.yaw = THREE.MathUtils.degToRad(yawDeg);
    this.boss = false;
    this.configure(camera.aspect);
    this.dist = this.targetDist();
  }

  /** 依畫面比例套用直式或橫式參數；回傳是否換了方向 */
  configure(aspect) {
    const portrait = aspect < 1;
    const changed = portrait !== this.portrait;
    this.portrait = portrait;
    this.aspect = aspect;
    this.p = portrait ? CAM.portrait : CAM.landscape;
    this.camera.fov = this.p.fov;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    const pitch = THREE.MathUtils.degToRad(this.p.pitch);
    this.dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yaw) * Math.cos(pitch));
    if (changed) this.dist = this.targetDist();   // 旋轉時直接跳到新距離，不慢慢拉
    return changed;
  }

  targetDist() {
    const stage=this.temple ?? this.city;
    const enemy=this.boss && stage?.boss;
    if (enemy) {
      const gap=Math.abs(enemy.z-stage.g.party.active.z);
      // Leave a clear band below the HUD on entry, and close in again for melee.
      if (!this.portrait) return THREE.MathUtils.clamp(13 + gap * (this.city ? 1.47 : 1.21), 24, 41);
      const wide=Math.max(this.p.widthBoss, this.city ? Math.min(23.5, gap * .95 + 6.5) : Math.min(20.5, gap * .71 + 6.7));
      return wide / (2 * Math.tan(THREE.MathUtils.degToRad(this.p.fov / 2)) * this.aspect);
    }
    if (!this.portrait) return this.boss ? this.p.distBoss : this.p.dist;
    const halfW = (this.boss ? this.p.widthBoss : this.p.width) / 2;
    return halfW / (Math.tan(THREE.MathUtils.degToRad(this.p.fov / 2)) * this.aspect);
  }

  setBoss(on) { this.boss = on; }

  get focusZ() { return this.p.focusZ; }

  /** 螢幕方向（x 右、y 上）轉成地面世界方向 */
  screenToWorld(x, y) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    // 螢幕右 = (cos, -sin)，螢幕上 = (-sin, -cos)（世界 x,z）
    return { x: x * c - y * s, z: -x * s - y * c };
  }

  /** Lean the view toward a set piece for a moment, then settle back on the party. */
  peek(x, z, sec, reach = Infinity) { this.glance = { x, z, sec, reach, t: 0 }; }

  snap(x, z) {
    this.glance = null;
    this.focus.set(x, 0, z);
    this.dist = this.targetDist();
    this._apply(0, 0);
  }

  update(dt, target, vel, trauma, time, pushIn = 0) {
    const k = 1 - Math.exp(-CAM.follow * dt);
    const opponent = this.boss && (this.temple ?? this.city)?.boss;
    const gap=opponent ? target.z-opponent.z : 0;
    const bossFocus = opponent ? THREE.MathUtils.clamp(this.city ? .56*gap+2.55 : .51*gap+1.35, -3, this.city ? 13.2 : 11.4) : this.p.bossBias ?? 0;
    const midpoint = opponent && !this.portrait ? THREE.MathUtils.clamp(-gap*.46-(this.city ? 2.05 : 1.38),-11.4,4) : 0;
    const track = opponent && !this.portrait ? THREE.MathUtils.clamp((opponent.x-target.x)*.32,-3.5,3.5) : 0;
    const lx = target.x + track + vel.x * CAM.lookAhead * 0.16;
    // 首領房（直式）：鏡頭焦點往首領側偏，讓高大的首領整個落在頂部 HUD 下緣以下。
    const lz = target.z + midpoint + vel.z * CAM.lookAhead * 0.16 - (this.boss && this.portrait ? bossFocus : 0);
    let aimX = lx, aimZ = lz;
    const seen = this.glance;
    if (seen) {
      const w = .7 * Math.min(1, seen.t / .4, (seen.sec - seen.t) / .6);
      const k = w * Math.min(1, seen.reach / (Math.hypot(seen.x - aimX, seen.z - aimZ) || 1));
      aimX += (seen.x - aimX) * k; aimZ += (seen.z - aimZ) * k;
      if ((seen.t += dt) >= seen.sec) this.glance = null;
    }
    this.focus.x += (aimX - this.focus.x) * k;
    this.focus.z += (aimZ - this.focus.z) * k;
    this.dist += (this.targetDist() - this.dist) * (1 - Math.exp(-3 * dt));
    const s = trauma * trauma;
    const sx = s * 0.5 * noise(time * 31, 1), sz = s * 0.5 * noise(time * 31, 2);
    this._apply(sx, sz, s * 0.06 * noise(time * 31, 3), pushIn);
  }

  _apply(sx, sz, roll = 0, pushIn = 0) {
    const c = this.camera;
    c.position.copy(this.focus).addScaledVector(this.dir, this.dist*(1-pushIn));
    c.position.x += sx; c.position.z += sz;
    this.look.set(this.focus.x + sx, 0.8, this.focus.z + sz);
    c.lookAt(this.look);
    c.rotation.z += roll;
  }
}

function noise(t, seed) {
  const x = Math.sin(t * 12.9898 + seed * 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}
