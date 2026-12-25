// Registered paths include unshipped art. Ready models are rendered from their GLBs.
import * as THREE from 'three';
import { shipoOn } from './config.js';

export const ASSET_STATUS = 'mixed';

const reg = {};
const add = (id, path, kind, extra = {}) => { reg[id] = { id, path, kind, status: 'placeholder', ...extra }; };
for (const h of ['model01', 'model02', 'model03', 'model08', 'stage11', 'stage12']) add(h, `assets/runtime/models/${h}.glb`, 'model');
for (let i = 1; i <= 10; i++) add(`enemy${String(i).padStart(2, '0')}`, `assets/runtime/models/enemy${String(i).padStart(2, '0')}.glb`, 'model');
for (const b of ['beast01', 'miniboss01', 'prop_nestcore']) add(b, `assets/runtime/models/${b}.glb`, 'model');
for (const h of ['weiyan', 'shenting', 'baizhi']) add(`cutin_${h}`, `assets/runtime/pic/ui/cutin_${h}.png`, 'ui');
for (const o of ['hong', 'qiang', 'peng', 'xiu', 'hua', 'pa', 'ka', 'pi', 'weng']) add(`ono_${o}`, `assets/runtime/pic/ui/ono_${o}.png`, 'ui');
for (const f of ['impact_lines', 'telegraph_circle', 'telegraph_cone', 'telegraph_rect', 'telegraph_ring']) add(`fx_${f}`, `assets/runtime/pic/fx/${f}.png`, 'fx');
add('shard', 'assets/runtime/models/shard.glb', 'model');
add('key_item', 'assets/runtime/models/key_item.glb', 'model');

for (const item of Object.values(reg)) {
  if (item.kind === 'model' && !['enemy08', 'enemy10', 'miniboss01', 'shard', 'key_item'].includes(item.id)) item.status = 'ready';
}
// Mark a rig ready here only when the matching GLB and its clips have been checked.
// These two meshes have Chapter 2-only model/animation contracts; the
// maze loader enforces scope rather than enabling them on every stage.
add('model04', 'assets/runtime/models/model04.glb', 'model', { status:'ready', scope:'chapter2-maze' });
add('model05', 'assets/runtime/models/model05.glb', 'model', { status:'ready', scope:'chapter2-maze' });
add('model06', 'assets/runtime/models/model06.glb', 'model', { status:shipoOn() ? 'ready' : 'placeholder', scope:'chapter4-maze' });
add('beast02', 'assets/runtime/models/beast02.glb', 'model', { status:'ready', scope:'chapter2-maze' });
for (const kind of ['loot', 'supply', 'shard']) add('pickup_' + kind, 'assets/runtime/models/pickup-' + kind + '.glb', 'model', { status:'ready', scope:'maze-pickup' });
for (const p of ['prop_echostele', 'prop_stormguardian', 'prop_stormtrain_head', 'prop_stormtrain_car']) add(p, `assets/runtime/models/${p}.glb`, 'model', { status:'ready', scope:'storm-maze' });
export const ASSETS = reg;
export const assetPath = (id) => reg[id]?.path ?? null;

/** Art is attached to an empty transform. Combat uses data radii, never render geometry. */
export function modelRoot(id) {
  const root = new THREE.Group();
  root.userData.assetId = id;
  return root;
}
