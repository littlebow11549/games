// 俯視斜角跟隨鏡頭：指數平滑（不受幀率影響）、移動前瞻、首領房拉遠、震動疊在最後。
import * as THREE from 'three';
import { CAM } from './config.js';

export class CameraRig {
  constructor(camera, yawDeg = CAM.yaw) {
    this.camera = camera;
    this.focus = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.dist = CAM.dist;
    this.wantDist = CAM.dist;
    this.setYaw(yawDeg);
    this.shakeT = 0;
  }

  setYaw(deg) {
    this.yaw = THREE.MathUtils.degToRad(deg);
    const p = THREE.MathUtils.degToRad(CAM.pitch);
    // 鏡頭在目標的「後上方」：yaw=0 時位於 +z 側往 -z 看
    this.dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(p), Math.sin(p), Math.cos(this.yaw) * Math.cos(p));
  }

  /** 螢幕方向（x 右、y 上）轉成地面世界方向 */
  screenToWorld(x, y) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    // 螢幕右 = (cos, -sin)，螢幕上 = (-sin, -cos)（世界 x,z）
    return { x: x * c - y * s, z: -x * s - y * c };
  }

  snap(x, z) {
    this.focus.set(x, 0, z);
    this.dist = this.wantDist;
    this._apply(0, 0);
  }

  update(dt, target, vel, trauma, time) {
    const k = 1 - Math.exp(-CAM.follow * dt);
    const lx = target.x + vel.x * CAM.lookAhead * 0.16;
    const lz = target.z + vel.z * CAM.lookAhead * 0.16;
    this.focus.x += (lx - this.focus.x) * k;
    this.focus.z += (lz - this.focus.z) * k;
    this.dist += (this.wantDist - this.dist) * (1 - Math.exp(-3 * dt));
    const s = trauma * trauma;
    const sx = s * 0.5 * noise(time * 31, 1), sz = s * 0.5 * noise(time * 31, 2);
    this._apply(sx, sz, s * 0.06 * noise(time * 31, 3));
  }

  _apply(sx, sz, roll = 0) {
    const c = this.camera;
    c.position.copy(this.focus).addScaledVector(this.dir, this.dist);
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
