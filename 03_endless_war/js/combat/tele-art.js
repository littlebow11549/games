// 預警貼圖的幾何：把 1024×1024 的圈／扇／長條／環貼圖貼到遊戲的碰撞形狀上。純幾何，貼圖像素座標來自 AR-041 交付檔
// （遮罩內緣＝碰撞範圍，青銅飾邊在範圍外側）。換圖時若輪廓位置改變，只需改 TX。
import * as THREE from 'three';

export const TX = {
  circle: { r: 388 },                                  // 遮罩半徑（px），圓心 512,512
  ring: { rIn: 261, rOut: 388, aIn: 242, aOut: 410 },  // 遮罩內外緣；aIn／aOut 是含飾邊的內外緣
  fan: { ax: 512, ay: 829, R: 646, Rart: 665, half: 45 }, // 頂點朝下、90° 扇；Rart 含飾邊
  line: { x0: 64, x1: 928, y0: 399, y1: 625 },         // 長條遮罩框，箭頭朝右
};
export const TELE_KIND = { circle: 'circle', ring: 'ring', cone: 'fan', rect: 'line', trail: 'line' };

const build = (pos, uv, idx) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
};
const tuv = (px, py) => [px / 1024, 1 - py / 1024];

/** 回傳與貼圖對位的幾何（y=0 平面，原點＝攻擊起點，前方＝+z）。 */
export function teleGeometry(s) {
  const kind = TELE_KIND[s.shape];
  if (kind === 'circle') {
    const k = s.r / TX.circle.r, h = 512 * k;
    return build([-h, 0, -h, h, 0, -h, h, 0, h, -h, 0, h], [...tuv(0, 0), ...tuv(1024, 0), ...tuv(1024, 1024), ...tuv(0, 1024)], [0, 2, 1, 0, 3, 2]);
  }
  if (kind === 'line') {
    const L = TX.line, kx = s.len / (L.x1 - L.x0), ky = s.w / (L.y1 - L.y0);
    const P = (px, py) => [(512 - py) * ky, 0, (px - L.x0) * kx]; // 圖右＝前進方向，圖上＝+x
    return build([...P(0, 0), ...P(1024, 0), ...P(1024, 1024), ...P(0, 1024)], [...tuv(0, 0), ...tuv(1024, 0), ...tuv(1024, 1024), ...tuv(0, 1024)], [0, 1, 2, 0, 2, 3]);
  }
  if (kind === 'ring') {
    const R = TX.ring, sc = (s.rOut - s.rIn) / (R.rOut - R.rIn), N = 56;
    const tMin = Math.max(R.aIn, R.rIn - (s.rIn - 0.05) / sc), tMax = R.aOut;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      for (const t of [tMin, tMax]) { const w = s.rIn + (t - R.rIn) * sc; pos.push(sn * w, 0, c * w); uv.push(...tuv(512 + sn * t, 512 - c * t)); }
      if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    return build(pos, uv, idx);
  }
  // fan：扇角 arc 改變時，貼圖角度同比例壓伸（φ = θ·90/arc），半徑照碰撞半徑
  const F = TX.fan, A = s.arc, m = 1.06, N = 28, rw = s.r * F.Rart / F.R;
  const pos = [0, 0, 0], uv = [...tuv(F.ax, F.ay)], idx = [];
  for (let j = 0; j <= N; j++) {
    const th = (-A / 2 * m + (j / N) * A * m) * Math.PI / 180, ph = th * (2 * F.half / A);
    pos.push(-Math.sin(th) * rw, 0, Math.cos(th) * rw); uv.push(...tuv(F.ax + Math.sin(ph) * F.Rart, F.ay - Math.cos(ph) * F.Rart));
    if (j < N) idx.push(0, j + 1, j + 2);
  }
  return build(pos, uv, idx);
}
