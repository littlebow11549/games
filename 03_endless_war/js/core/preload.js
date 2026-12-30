// Keep compressed media on disk. Decode only the visible scene and its immediate neighbours.
import { ar112Cast, ar112File, relicOn, fourMode, fourKeys, shipoOn, artOn, studioOn, terrainFile } from './config.js';
import { useBattleFoe } from '../world/rig-policy.js';
let paths = [], priority = [], active = false, suffix = '', controlled = false;
const queued = new Set(), done = new Set(), retry = new Set();
const retained = new Map();
const plain = path => /^(css\/.*\.svg|assets\/runtime\/pic\/items\/|assets\/runtime\/(audio|fonts)\/)/.test(path);

export function decodeAhead(sources) {
  if (typeof Image === 'undefined') return Promise.resolve();
  return Promise.allSettled(sources.map(src => {
    if (!retained.has(src)) {
      const img = new Image();
      img.src = src;
      retained.set(src, img);
      if (retained.size > 24) retained.delete(retained.keys().next().value);
    }
    return retained.get(src).decode();
  }));
}

export function prioritize(sources) {
  const first = new Set(sources.map(s => s.split('?')[0]).filter(p => !done.has(p)));
  priority = [...first, ...priority.filter(p => !first.has(p))];
  pump();
}

// Match the selected district before the rest of the catalogue, including review shortcuts.
export function selectedBeast(path,mode=fourMode()){
  // The optional far colour atlas follows its own GLB, never a near rig.
  if(path.endsWith('-far-color.webp')){
    if(!useBattleFoe())return false;
    path=path.replace(/-far-color\.webp$/, '-far.glb');
  }
  if(!path.includes('/models/tripo4/'))return ar112File(path);
  if(mode==='tripo')return !path.endsWith('-far.glb');
  return mode==='tripo-far' && path.endsWith('-far.glb');
}
export function stagePriority(id, path) {
  if(path.includes('/models/tripo4/')){
    return fourKeys[id] && path.includes('/'+fourKeys[id]) ? 1 : 5;
  }
  if (path.includes('/models/ar112/')) return ar112Cast[id]?.some(key => path.includes('/' + key)) ? 1 : 5;
  if (path.includes('/models/model06')) return id === '4-1' ? 1 : 3;
  const zone = id[0];
  if (path.includes('/pic/ar111/')) return zone === '5' ? 1 : 6;
  if (path.includes('/terrain-v2/')) return (zone === '5' || (studioOn() && zone === '3')) ? 1 : 6;
  if (path.includes('/terrain-v1/')) return path.includes('/ew' + zone + '_tex_') ? 1 : 6;
  if (/\/prop_(storm|echostele)/.test(path)) return id === '3-1' ? 2 : 6;
  if (path.includes('/keyart_' + id)) return 0;
  if (path.includes('/bgm_z' + zone) || path.includes('terrain' + id.replace('-', '')) ||
      path.includes('/stage' + id.replace('-', '')) || path.includes('/bgm_b' + zone)) return 1;
  if (zone === '6' && /mirror|\/cg2[0-4]|\/review\.|6-1\.dungeon/.test(path)) return 2;
  if (zone === '2' && /harbour-|terrain_sea|model0[45]|beast02|xiangliu/.test(path)) return 2;
  if (id === '3-1' && /model0[45]|\/cg09/.test(path)) return 2;
  if (zone === '1' && /\/cg0[1-4]|zhuyan|beast01/.test(path)) return 2;
  if (/\/models\/(model0[123]|enemy|prop_)|\/portraits\/avatar_|\/ui\/(ui_|foe)|\/icons\/|\/fx\/|terrain_(district|walk)/.test(path)) return 3;
  if (id.endsWith('-2') && /\/duel|\/kaiju|\/strikes\/|bifang/.test(path)) return 4;
  if (/\/audio\/sfx\/|\/bless\/|\/portraits\/|\/ult-gallery\//.test(path)) return 5;
  return 6;
}
let stage;
export function preloadStage(id) {
  if (!id || stage === id) return;
  stage = id;
  rankStage();
}
function rankStage() {
  const ranked = paths.map(path => [path, stagePriority(stage, path)]).filter(([, rank]) => rank < 6);
  prioritize(ranked.sort((a,b) => a[1] - b[1]).map(([path]) => path));
}

async function warm(path) {
  try {
    const response = await fetch(path + (plain(path) ? '' : suffix), {
      priority:'low', headers:controlled ? {'X-EW-Preload':'1'} : {},
    });
    // Without a controller the browser's normal HTTP cache is the fallback.
    if (response.status === 507) {
      // Disk quota exhausted. Subsequent requests can still use the HTTP cache.
      controlled = false;
      return;
    }
    if (!response.ok) throw new Error(String(response.status));
    if (response.status !== 204) await response.blob();
    done.add(path);
  } catch {
    if (!retry.has(path)) {
      retry.add(path);
      setTimeout(() => prioritize([path]), 10000);
    }
  } finally {
    queued.delete(path);
    pump();
  }
}
function pump() {
  if (!active || document.hidden || navigator.onLine === false) return;
  while (queued.size < 3) {
    const path = priority.shift() || background.shift();
    if (!path) break;
    if (done.has(path) || queued.has(path) || !Object.hasOwn(globalThis.EW_ASSETS, path)) continue;
    queued.add(path);
    void warm(path);
  }
}
const background = [];
async function install() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  const worker = new URL('asset-worker.js' + suffix, document.baseURI).href;
  const matches = () => sw.controller?.scriptURL === worker;
  await sw.register(worker, {updateViaCache:'none'});
  if (!matches()) await new Promise(resolve => {
    const check = () => {
      if (!matches()) return;
      sw.removeEventListener('controllerchange', check);
      resolve();
    };
    sw.addEventListener('controllerchange', check);
    check();
  });
  controlled = true;
}
export function initPreload(version) {
  suffix = '?v=' + encodeURIComponent(version);
  const ready = Promise.all([
    import(new URL('data/asset-list.js' + suffix, document.baseURI).href),
    Promise.race([install().catch(() => {}), new Promise(resolve => setTimeout(resolve, 4000))]),
  ]).catch(() => {});
  return async (id, lang) => {
    // Resolve the three lazy module graphs with the same import map used at play time.
    void Promise.allSettled([import('../kaiju/index.js'), import('../ui/mirror.js'), import('../ui/ending.js')]);
    await ready;
    if (!globalThis.EW_ASSETS) return;
    // Warm compressed GLBs. Decode the current opponent during stage preparation.
    const mode=fourMode();
    paths = Object.keys(globalThis.EW_ASSETS).filter(p => selectedBeast(p,mode) &&
      (shipoOn() || !p.includes('/model06')) &&
      (artOn() || !p.includes('/terrain-v2/') || (relicOn() && p.endsWith('/ew5_sky.webp'))) && (relicOn() || !p.includes('/pic/ar111/')) && terrainFile(p) && !p.includes('/terrain-ar107-v2/'));
    if (controlled) {
      try {
        const base = new URL('./', document.baseURI).href;
        const cache = await caches.open('ew-assets:' + base);
        const keys = new Set((await cache.keys()).map(r => r.url));
        for (const p of paths) if (keys.has(base + p + '?sha=' + globalThis.EW_ASSETS[p])) done.add(p);
      } catch { /* Storage may be disabled. */ }
    }
    stage ||= id;
    const requested = priority;
    rankStage();
    prioritize(paths.filter(p => /worldmap\/|bgm_map|sfx_ui|\/keyart_|\/fonts\/|\/items\/|^css\//.test(p)));
    prioritize(['assets/runtime/video/opening-lyrics.' + lang + '.vtt','assets/runtime/video/opening-verse1.mp4']);
    prioritize(requested);
    background.push(...paths);
    document.addEventListener('visibilitychange', pump);
    window.addEventListener('online', pump);
    active = true;
    pump();
  };
}
