import {altSymbol} from './alt-symbols.js?v=r55-flight';
import {artPreview} from './emblem-mode.js?v=r56-art';
// 24-unit emblems, also used on the in-flight controls. All labels are live text.
const paths={
 orbit:'M12 2 5 6v8l7 4 7-4V6L12 2Zm0 16v-8l7-4M5 6l7 4M3 12c-4 4 0 9 8 9m3 0c7 0 11-5 7-9M8 19l3 2-3 2',
 lens:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6M6 10h8m-4-4v8',
 suit:'M15 4a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM3 13l5-4h8l5 4M9 10v5l-1 7m7-12v5l1 7',
 course:'M2 17 18 6 14 19 10 14 2 17Zm8-3 8-8M2 5h9M3 9h3',
 camera:'M3 6.5h4L8.6 4h6.8L17 6.5h4q1 0 1 1V19H2V7.5q0-1 1-1ZM16 12.7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18.5 9h.3',
 sight:'M4 9V5h4m8 0h4v4m0 6v4h-4m-8 0H4v-4M9 12h6M12 9v6',
 head:'M3 8V4h5m8 0h5v4m-9 10a6 6 0 0 1-5-6V9a5 5 0 1 1 10 0v3a6 6 0 0 1-5 6Zm-3-1-6 3m12-3 6 3',
 third:'M6 3H3v4m15-4h3v4m-15 14H3v-4m15 4h3v-4M12 3l2 4v3l5-2-1 3-4 2v3l1 2-3-1-3 1 1-2v-3l-4-2-1-3 5 2V7Z',
 play:'M6 3 21 12 6 21Z',
 close:'M5 5L19 19M19 5L5 19',
 options:'M10 2h4l1 3 3 1 3-1 2 4-2.5 2v2l2.5 2-2 4-3-1-3 1-1 3h-4l-1-3-3-1-3 1-2-4 2.5-2v-2L1 9l2-4 3 1 3-1Z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 exit:'M10.5 3H4v18h6.5M9 12h12m-4-5 5 5-5 5',
 back:'M14 5 7 12l7 7M8 12h13',
 arrow:'m10 5 7 7-7 7M16 12H3',
 next:'m5 5 7 7-7 7m8-14 7 7-7 7',
 up:'m5 15 7-7 7 7',
 down:'m5 9 7 7 7-7',
 audio:'M3 8v8h5l6 5V3L8 8H3m14-1q4 5 0 10m3-13q6 8 0 16',
 mute:'M3 8v8h5l6 5V3L8 8H3m14 1 5 6m0-6-5 6',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 shrink:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
 pause:'M6 4h4v16H6zM14 4h4v16h-4z',
 free:'m12 3 2 4v3l8-5-3 7-5 3v3l2 3-4-1.5L8 21l2-3v-3l-5-3-3-7 8 5V7Z',
 race:'M5 22V3m1 1c6-4 10 4 16 0v10c-6 4-10-4-16 0M10 4v9m6-8v9M6 9c6-4 10 4 16 0',
 mission:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-4.5 0a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M12 1v4m0 14v4M1 12h4m14 0h4',
 survive:'M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6ZM12 7v5m0 3v1',
 rank:'M7 3h10v5c0 10-10 10-10 0zM7 5H2c0 5 2 7 6 7m9-7h5c0 5-2 7-6 7M12 16v5M7 21h10',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
 pin:'M12 22c-8-9-8-11-8-13a8 8 0 0 1 16 0c0 2 0 4-8 13Zm3-13a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 9c0-5 8-5 8 0 0 3-4 3-4 5m0 3v.2',
 boost:'M14 2 4 14h7l-1 8 10-12h-7Z',
 check:'m4 12 5 5L20 6',
 caution:'M12 3 1 21h22ZM12 9v5m0 3v.3',
 altitude:'M1 20 9 7l4 6 3-4 7 11ZM12 2v7m-3-4 3-3 3 3',
 distance:'M4 19a2 2 0 1 0 0-.1M20 5a2 2 0 1 0 0-.1M6 19h10a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h8',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
 retry:'M3 4v6h6M4 9a9 9 0 1 1 0 7',
 home:'m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9',
 bladeSkill:'M5 16 16 3l5-1-1 5-13 11M3 12l9 9M7 17l-5 5M13 13l-4 1',
 angelSkill:'M12 7 2 4l2 6 4 2-3 1 3 3 4 4 4-4 3-3-3-1 4-2 2-6-10 3Zm0 1v12',
 pilotSkill:'M2 14 7 4l3 10-3-2-5 2Zm12 0 3-10 5 10-5-2-3 2ZM6 16l-1 4m13-4 1 4m-7-4v6',
 psySkill:'M12 2 9 9l-7 3 7 3 3 7 3-7 7-3-7-3-3-7ZM3 8q1-4 5-5m8 18q4-1 5-5',
 armorSkill:'M2 12h6l3-7 3 14 3-7h5M4 8a9 9 0 0 1 16 0M4 16a9 9 0 0 0 16 0',
 slow:'m4 7 8 6 8-6M4 13l8 6 8-6',
 turbo:'M4 17l8-6 8 6M4 11l8-6 8 6',
 magnet:'M3 3v10a9 9 0 0 0 18 0V3h-6v10a3 3 0 0 1-6 0V3ZM3 9h6m6 0h6',
};
paths.energy=paths.boost;
paths.shield=paths.survive.split('M12 7')[0];
const symbols=['bladeSkill','angelSkill','pilotSkill','psySkill','armorSkill','turbo','slow','energy','shield','magnet'];
// Distinct from inventory keys and score data. The same two-cell file is
// reused in selection, flight, pause and help. No art requests on the old path.
const sheets={blade:'skill02_blade',angel:'skill02_angel',pilot:'skill03_pilot',
  psy:'skill03_psy',armor:'skill04_armor',relics:'item02_relics'};
const loading=new Map();
const missing=new Set();
const pending=new Set();
// No second download on slow connections. Reuse the line icons until the
// selected sheet is visible, with separate silhouettes for the other cast.
const secondaryMarks={
  bladeAlt:'M12 21V3l-2 4m2-4 2 4M8 21 3 8l4 3M3 8v5m13 8 5-13-4 3m4-3v5',
  angelAlt:'M12 21V3l-4 5m4-5 4 5M8 17 4 13l3 1-5-5 5 1m9 7 4-4-3 1 5-5-5 1',
  pilotAlt:'M6 21V10a6 6 0 0 1 12 0v6m-4-4 4 4 4-4M3 18l3 3 3-3',
  psyAlt:'M8 3C2 4 2 19 8 21m8 0c6-2 6-17 0-18M2 12h14m-4-4 4 4-4 4',
  armorAlt:'M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6ZM13 7l-4 5h6l-4 5'
};
function waitingMark(key){
  return `<svg class="emblem-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="${secondaryMarks[key]||paths[key]}"/></svg>`;
}
function sheet(id){
  if(!loading.has(id)){
    const url=new URL('../assets/runtime/pic/icons/skybound_riders_'+sheets[id]+'.webp',import.meta.url).href;
    loading.set(id,url);
    if(typeof Image!=='undefined'){
      const image=new Image();
      image.decoding='async';
      pending.add(id);
      image.onload=()=>{
        pending.delete(id);
        for(const mark of document.querySelectorAll('[data-sheet="'+id+'"]>.emblem-mark'))mark.remove();
      };
      image.onerror=()=>{
        pending.delete(id);
        missing.add(id);
        // A missing atlas should never leave a pair of blank buttons.
        for(const el of document.querySelectorAll('[data-sheet="'+id+'"]')){
          el.outerHTML=standardIcon(el.dataset.emblem,el.dataset.extra);
        }
        if(id==='relics')document.documentElement.style.removeProperty('--comet-sheet');
      };
      image.src=url;
      image.decode?.().catch(()=>{});
    }
  }
  return loading.get(id);
}
export function prepareEmblems(id){
  if(!artPreview)return;
  if(Object.hasOwn(sheets,id))sheet(id);
  if(!missing.has('relics'))document.documentElement.style.setProperty('--comet-sheet','url("'+sheet('relics')+'")');
}
export function icon(key,cls=''){
  if(artPreview){
    const cell=symbols.indexOf(key),alt=key.endsWith('Alt');
    const id=cell>=5?'relics':alt?key.slice(0,-3):cell>=0?key.slice(0,-5):'';
    if(Object.hasOwn(sheets,id)&&!missing.has(id)){
      const type=cell>=5?'item':alt?'ability secondary':'ability';
      const frame=cell>=5?cell-5:Number(alt);
      const url=sheet(id);
      return `<i aria-hidden="true" class="ico insignia celestial ${type} ${cls}" data-sheet="${id}" data-emblem="${key}" data-extra="${cls}" style="--col:${frame%3};--row:${Math.floor(frame/3)};--sheet:url('${url}')">${pending.has(id)?waitingMark(key):''}</i>`;
    }
  }
  return standardIcon(key,cls);
}
function standardIcon(key,cls){
  if(key.endsWith('Alt'))return altSymbol(key,cls);
  const cell=symbols.indexOf(key);
  if(cell>=0)return '<i aria-hidden="true" class="ico insignia '+(cell<5?'ability':'item')+' '+cls+'" style="--cell:'+cell%5+'"></i>';
  return '<svg class="ico '+cls+'" viewBox="0 0 24 24" aria-hidden="true" fill="'+
    (key==='play'||key==='pause'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+
    (paths[key]||paths.next)+'"/></svg>';
}
export const pathFor=key=>paths[key];
