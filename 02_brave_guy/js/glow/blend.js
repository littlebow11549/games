// 光效一律加色混合；樣本階段只在 ?fx=new 啟用。
import * as THREE from '../../vendor/three/three.module.min.js';
export const glowOn = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).get('fx') === 'new';
/** 半透明光效材質改成加色；地面預警（userData.warning）不處理。 */
export function lighten(root, on = glowOn()) {
  if (on) root?.traverse?.((o) => { for (const m of [].concat(o.material ?? [])) if (m.transparent && !m.depthWrite && m.blending === THREE.NormalBlending) m.blending = THREE.AdditiveBlending; });
  return root;
}
