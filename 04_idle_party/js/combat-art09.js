// ART-09 candidate: approved ability pairs only; visuals never enter game state.
const abilities = {
  'bear': {skill:'primary', ally:false, ms:[105, 100, 145, 65, 125, 90, 105, 125] },
  'flag': {skill:'primary', ally:false, ms:[100, 85, 95, 150, 125, 100, 100, 120] },
  'pot': {skill:'primary', ally:false, ms:[120, 95, 105, 90, 145, 85, 120, 130] },
  'medic': {skill:'secondary', ally:true, ms:[100, 110, 100, 80, 140, 90, 90, 120] },
  'runner': {skill:'primary', ally:false, ms:[100, 75, 70, 65, 105, 95, 110, 100] },
  'runner-sr': {skill:'primary', ally:false, ms:[100, 90, 75, 65, 110, 95, 105, 105] },
  'kuroha': {skill:'primary', ally:true, ms:[100, 120, 140, 80, 150, 110, 100, 120] },
  'neon': {skill:'primary', ally:false, ms:[120, 90, 85, 75, 100, 85, 95, 115] },
  'yaocen': {skill:'primary', ally:false, ms:[110, 105, 75, 55, 95, 95, 115, 150] },
  'queen': {skill:'primary', ally:false, ms:[115, 90, 85, 145, 70, 75, 110, 115] },
  'selevna': {skill:'primary', ally:true, ms:[110, 115, 120, 100, 160, 130, 110, 115] },
};
const sheets = new Map();
const WARM_START_MS = 300, WARM_GAP_MS = 300, WARM_RENDER_FRESH_MS = 1000;
let warmingImage = null, afterWarm = 0;

function loadArt09(id, warm=false) {
  if(sheets.has(id)) return sheets.get(id);
  const image=new Image();
  if(warm) image.fetchPriority='low';
  sheets.set(id,image); // Both paths reuse success, pending, and failed requests.
  image.src=new URL('../assets/runtime/pic/combat-art09/'+id+'.webp',import.meta.url).href;
  return image;
}

function constrainedArt09(motion) {
  const connection=navigator.connection;
  return Boolean(document.hidden||motion?.matches||connection?.saveData||
    ['slow-2g','2g'].includes(connection?.effectiveType));
}

function visibleArt09(canvas) {
  if(!canvas.isConnected||canvas.closest('[hidden]')||document.querySelector('#entry-screen[open]')) return false;
  if(canvas.id==='trail'){
    const cover=canvas.closest('.battlefield')?.querySelector('#cover:not([hidden])');
    if(cover&&getComputedStyle(cover).display!=='none'&&getComputedStyle(cover).visibility!=='hidden') return false;
  }
  // Do not warm behind unrelated modal dialogs. A side battlefield inside the
  // visible dialog is allowed, just like the main field.
  for(const dialog of document.querySelectorAll('dialog[open]')) {
    const blocking=dialog.id==='panel'||(globalThis.CSS?.supports?.('selector(:modal)')&&dialog.matches(':modal'));
    if(blocking&&!dialog.contains(canvas)) return false;
  }
  if(canvas.checkVisibility&&!canvas.checkVisibility({visibilityProperty:true,opacityProperty:true})) return false;
  if(getComputedStyle(canvas).visibility!=='visible') return false;
  const rect=canvas.getBoundingClientRect();
  return rect.width>0&&rect.height>0&&rect.right>0&&rect.bottom>0&&rect.left<innerWidth&&rect.top<innerHeight;
}

export function createArt09Warmup(canvas,motion) {
  let timer, party=[], current=false, lastRender=0, nextProbe=0, stopped=false;
  const pending=member=>member.hp>0&&Object.hasOwn(abilities,member.id)&&!sheets.has(member.id);
  function cancel(){
    if(timer!==undefined){clearTimeout(timer);timer=undefined;}
  }
  function attempt(){
    timer=undefined;
    if(stopped||!current||performance.now()-lastRender>WARM_RENDER_FRESH_MS||
        constrainedArt09(motion)||!visibleArt09(canvas)||warmingImage||
        performance.now()<afterWarm) return;
    const member=party.find(m=>m.id==='bear'&&pending(m))??party.find(pending);
    if(!member)return;
    const image=loadArt09(member.id,true);
    warmingImage=image;
    // Decode well before a matching cast, but do not make rendering await it.
    // Failed requests stay cached so rendering cannot retry a 404 on every frame.
    const decoded=image.decode ? image.decode() : new Promise(resolve=>{
      if(image.complete)resolve();
      else {image.addEventListener('load',resolve,{once:true});image.addEventListener('error',resolve,{once:true});}
    });
    decoded.catch(()=>{}).finally(()=>{
      warmingImage=null;
      afterWarm=performance.now()+WARM_GAP_MS;
    });
  }
  return {
    update(state){
      current=Boolean(state&&(state.phase==='march'||state.phase==='battle'));
      party=current&&Array.isArray(state.party)?state.party:[];
      lastRender=performance.now();
      if(stopped||!current||constrainedArt09(motion)){cancel();return;}
      if(timer===undefined&&!warmingImage&&lastRender>=nextProbe&&party.some(pending)){
        // Checking an obscured field at most 8 times/second avoids scheduling
        // pending timers for a title/cover/modal that is still visible.
        if(!visibleArt09(canvas)){nextProbe=lastRender+120;return;}
        nextProbe=0;
        // Never start from boot. Only a rendering scene schedules this delay.
        timer=setTimeout(attempt,Math.max(WARM_START_MS,afterWarm-lastRender));
      }
    },
    destroy(){stopped=true;current=false;party=[];cancel();}
  };
}

export function art09Ability(id, event) {
  const spec=Object.hasOwn(abilities,id) ? abilities[id] : null;
  return event?.type==='cast' && spec?.skill===event.skillId ? spec : null;
}

export function readyArt09(id) {
  if(!Object.hasOwn(abilities,id)) return null;
  const image=loadArt09(id);
  return image!==warmingImage && image.complete && image.naturalWidth===2048 && image.naturalHeight===2048 ? image : null;
}

export function art09Direction(from,to) {
  if(!from || !to || Math.hypot(to[0]-from[0],to[1]-from[1])<1) return 4;
  return (Math.round(Math.atan2(to[0]-from[0],from[1]-to[1])*4/Math.PI)+8)%8;
}

export function art09Frame(durations,elapsedSeconds) {
  let elapsed=elapsedSeconds*1000;
  if(elapsed < 0) return -1;
  for(let col=0;col<durations.length;col++) {
    if(elapsed < durations[col] - 1e-7) return col;
    elapsed-=durations[col];
  }
  return -1;
}
