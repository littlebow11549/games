import { useBattleFoe } from './rig-policy.js';
// Keep skinned trim independent of room geometry. Sample in rest coordinates,
// so the pattern follows the articulated shield and the folded sash.
import { auditSource } from './terrain-art.js';
import { auditOn, detailMaterial } from './scene-audit.js';

const cache = new Map();
export async function readDetail(role) {
  if (auditSource(role)) return auditSource(role);
  if (!cache.has(role)) cache.set(role,(async()=>{
    const image=new Image();
    const url=new URL('../../review/ew-audit/materials/'+role+'.webp',import.meta.url);
    url.search=new URL(import.meta.url).search;
    image.src=url.href;
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=image.width; canvas.height=image.height;
    canvas.getContext('2d').drawImage(image,0,0);
    return canvas;
  })().catch(()=>{cache.delete(role);return null;}));
  return cache.get(role);
}
const trim = {
  SashRim:'bronze', SashEdge:'bronze', SashEnamel:'ceramic',
  Shield_SilverFrame:'steel', Shield_CyanTrim:'jade'
};
export async function finishTrim(root) {
  if(!auditOn() && !useBattleFoe()) return;
  const materials=new Map();
  root.traverse(o=>{
    const source=o.material, role=trim[source?.name];
    if (!role || !source.isMeshStandardMaterial || source.map) return;
    if (!materials.has(source)) materials.set(source,readDetail(role).then(tile=>
      tile ? detailMaterial(source,role,tile,.35) : source));
    materials.get(source).then(copy=>{o.material=copy;});
  });
  await Promise.all(materials.values());
}
