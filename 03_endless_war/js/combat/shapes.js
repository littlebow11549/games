// 預警與判定的幾何：圓、扇形、長條、環。dir 是單位向量 {x,z}。純函式。
const deg = Math.PI / 180;

/** 點 p（半徑 pr）是否被 shape 打到。 */
export function hitShape(shape, origin, dir, p, pr = 0.4) {
  const dx = p.x - origin.x, dz = p.z - origin.z;
  const dist = Math.hypot(dx, dz);
  switch (shape.shape) {
    case 'circle': return dist <= shape.r + pr;
    case 'ring': return dist <= shape.rOut + pr && dist >= shape.rIn;
    case 'cone': {
      if (dist > shape.r + pr) return false;
      if (dist < 0.001) return true;
      const cos = (dx * dir.x + dz * dir.z) / dist;
      const ang = Math.acos(Math.max(-1, Math.min(1, cos)));
      const slack = Math.atan2(pr, Math.max(dist, 0.5));
      return ang <= (shape.arc / 2) * deg + slack;
    }
    case 'rect': case 'trail': {
      const along = dx * dir.x + dz * dir.z;
      const side = Math.abs(-dx * dir.z + dz * dir.x);
      return along >= -pr && along <= shape.len + pr && side <= shape.w / 2 + pr;
    }
    default: return false;
  }
}

export const normalize = (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; };
