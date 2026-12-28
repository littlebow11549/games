// 可調數值與色盤。戰鬥數值一律在 data/combat/*.json，這裡只放鏡頭、世界尺寸與色票。
export const CAM = {
  yaw: 0,
  follow: 9,
  lookAhead: 1.3,
  landscape: { fov: 40, pitch: 52, dist: 14.5, distBoss: 17.5, focusZ: -1.0 },
  portrait: { fov: 55, pitch: 51, width: 10.2, widthBoss: 15.5, focusZ: 2.2, bossBias: 8 },
};

export const WORLD = { corridorW: 3, doorW: 3.2, corridorOut: 2.5, wallH: 1.3, wallT: 0.5 };

export const COLORS = {
  warn: 0xe0302a,    // 預警紅：只給敵方預警
  ally: 0x7fc8ff,    // 我方範圍
  spawn: 0x6fae8a,   // 出生點
  beastcore: 0xc2402a,
  bronze: 0xb8863b,
  floor: { start: 0x7d848e, hub: 0x8a919b, combat: 0x7f8690, loot: 0x93896f, secret: 0x6f8c88, objective: 0x8d8296, boss: 0x96746f, rest: 0x76927f, gauntlet: 0x7a8696, vault: 0x93896f },
  corridor: 0x626870,
  wall: 0x4a4f58,
  bg: 0x14161a,
};

export const HERO_ORDER = ['weiyan', 'shenting', 'baizhi'];

// 預警貼圖（assets/runtime/pic/fx/fx_telegraph_*）：填色用 mask 乘上 tint，所以預警紅可在這裡調（或換 mask／貼圖檔）。
export const TELE = { tint: COLORS.warn, fillOpacity: 0.5, artOpacity: 0.92 };
// Shi Po joins at the prison rescue. The old route is a rollback only.
export const shipoOn = () => typeof location === 'undefined' || new URLSearchParams(location.search).get('shipo') !== 'old';
// Keep model selection independent of terrain, GUI, and campaign save selection.
export function fourMode(){
  const q=new URLSearchParams(typeof location==='undefined'?'':location.search);
  const mode=q.get('beasts');
  if(mode==='old')return 'old';
  if(q.get('quickpass')==='1' && ['3d','tripo-far'].includes(mode))return mode;
  return 'tripo';
}
export const fourOn=()=>fourMode()!=='old';
export const fourKeys=Object.freeze({'1-1':'mini','3-2':'kui','4-2':'pao','6-1':'di'});
// AR-112 models are the release. ?ar112=old brings the stand-ins back; far uses the lighter dragon.
export const ar112Mode = () => {
  const mode = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('ar112');
  return mode === 'old' ? null : mode === 'far' ? 'far' : 'near';
};
export const ar112Cast = Object.freeze({ '4-1': ['miner'], '4-2': ['yanlie'], '5-1': ['guard'], '5-2': ['zhulong', 'guard'] });
/** Shipped files this session can use: one dragon, never both. */
export const ar112File = path => {
  if (!path.includes('/models/ar112/')) return true;
  const mode = ar112Mode();
  return !!mode && (!path.includes('/zhulong') || path.endsWith('-far.glb') === (mode === 'far'));
};
// AR-111 look for 5-1 and 5-2, the release since 2026-12-28. ?scene=old rolls back; ?terrain= comparisons keep their own look.
export const relicOn = id => {
  if (typeof location === 'undefined' || (id && id[0] !== '5')) return false;
  const q = new URLSearchParams(location.search), scene = q.get('scene');
  return scene === 'ar111' || (!['old', 'ar107-prior'].includes(scene) && [null, 'old'].includes(q.get('terrain')));
};
// Finished terrain for zones 1-4 and 6, the release since 2026-12-28. Zone 5 has its own AR-111 look.
// ?terrain=old rolls back this layer only; ?scene=... comparisons never get it. The stage loader names the zone.
let zone = '';
export const enterZone = id => { zone = id ? id[0] : ''; };
const terrainMode = () => {
  if (typeof location === 'undefined') return null;
  const q = new URLSearchParams(location.search);
  return q.get('terrain') ?? (q.has('scene') || !zone || zone === '5' ? null : 'atelier');
};
/** Which terrain-v1 plates to fetch ahead: the release needs all but zone 5; comparisons need every one. */
export const terrainFile = path => {
  if (!path.includes('/terrain-v1/') || terrainOn()) return true;
  const q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  return !q.has('scene') && !q.has('terrain') && !path.includes('/ew5_');
};
export const terrainOn = () => ['new','art','studio','master','atelier'].includes(terrainMode());
export const atelierOn = () => terrainMode() === 'atelier';
export const masterOn = () => terrainMode() === 'master' || atelierOn();
export const studioOn = () => terrainMode() === 'studio' || masterOn();
export const artOn = () => terrainMode() === 'art' || studioOn();
