// 用途 ID 登錄表：每個佔位物都對應未來的正式檔案（assets/runtime/...）。
// GPT／Tripo 交檔後，把 status 改成 'ready' 並放入檔案，載入處改用 loadAsset 即可，不必改玩法程式。
import * as THREE from 'three';

export const ASSET_STATUS = 'placeholder';

const reg = {};
const add = (id, path, kind, extra = {}) => { reg[id] = { id, path, kind, status: 'placeholder', ...extra }; };
for (const h of ['model01', 'model02', 'model03']) add(h, `assets/runtime/models/${h}.glb`, 'model');
for (let i = 1; i <= 10; i++) add(`enemy${String(i).padStart(2, '0')}`, `assets/runtime/models/enemy${String(i).padStart(2, '0')}.glb`, 'model');
for (const b of ['beast01', 'miniboss01', 'prop_nestcore']) add(b, `assets/runtime/models/${b}.glb`, 'model');
for (const h of ['weiyan', 'shenting', 'baizhi']) add(`cutin_${h}`, `assets/runtime/ui/cutin_${h}.png`, 'ui');
for (const o of ['hong', 'qiang', 'peng', 'xiu', 'hua', 'pa', 'ka', 'pi', 'weng']) add(`ono_${o}`, `assets/runtime/ui/ono_${o}.png`, 'ui');
for (const f of ['impact_lines', 'telegraph_circle', 'telegraph_cone', 'telegraph_rect', 'telegraph_ring']) add(`fx_${f}`, `assets/runtime/fx/${f}.png`, 'fx');
for (const s of ['floor_greybox', 'wall_greybox']) add(s, `assets/runtime/tiles/${s}.png`, 'tile');
add('shard', 'assets/runtime/models/shard.glb', 'model');
add('key_item', 'assets/runtime/models/key_item.glb', 'model');

export const ASSETS = reg;
export const assetPath = (id) => reg[id]?.path ?? null;

/** 佔位模型：膠囊 + 朝向標記。userData.assetId 用於日後換檔。 */
export function placeholderMesh(id, { radius = 0.4, height = 1.7, color = 0x888888, box = false } = {}) {
  const g = new THREE.Group();
  const geo = box ? new THREE.BoxGeometry(radius * 2, height, radius * 2) : new THREE.CapsuleGeometry(radius, Math.max(0.01, height - radius * 2), 3, 8);
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
  body.position.y = height / 2;
  body.castShadow = true;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.5, radius * 0.4, radius * 0.9), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  nose.position.set(0, height * 0.7, radius * 0.9);
  g.add(body, nose);
  g.userData.assetId = id;
  g.userData.body = body;
  return g;
}
