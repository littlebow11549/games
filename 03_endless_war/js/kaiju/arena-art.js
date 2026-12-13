// Independent plates. Tiles are lossless halves, joined at native resolution before scaling.
const halves = name => ['_0','_1'].map(s => 'bg/duel/'+name+s);
const city = ['far','city','deck','scale','gravel','fore'].map(s=>'bg/kaiju01/'+s);
export const arenas = {
  zhuyan:   { back:city, foe:['bg/duel/beasts_0'], light:'#ff9754' },
  xiangliu: { back:halves('sea'), foe:[0,1].map(i=>'bg/endless_war_terrain22_xiangliu_'+i), light:'#25ffe5' },
  kui:      { back:['bg/duel/worlds_0'], foe:['bg/duel/beasts_1'], light:'#b38bff' },
  paoxiao:  { back:['bg/duel/worlds_1'], foe:['bg/duel/beasts_2'], light:'#ff5a90' },
  zhulong:  { back:['bg/duel/worlds_2'], foe:['bg/duel/beasts_3'], light:'#ff632e' },
  dijiang:  { back:['bg/duel/worlds_3'], foe:halves('dijiang'), light:'#799bff' },
};
export function composition(slug, form) {
  const set=arenas[slug];
  if (slug==='dijiang' && form==='mirror') return {
    ...set, ally:['portraits/portrait_weiyan_angry'], foe:['portraits/portrait_sijing_mirror']
  };
  return {...set, ally:halves(slug==='dijiang' ? 'divine' : 'bifang')};
}
async function read(name) {
  const img = new Image();
  img.alt=''; img.decoding='async';
  img.src='assets/runtime/'+name+'.webp?v='+globalThis.EW.VERSION;
  await img.decode();
  return img;
}
async function join(names) {
  const images=await Promise.all(names.map(read));
  if (images.length===1) return images[0];
  const canvas=document.createElement('canvas');
  canvas.width=images[0].naturalWidth;
  canvas.height=images.reduce((sum,img)=>sum+img.naturalHeight,0);
  const ctx=canvas.getContext('2d');
  let y=0;
  for(const img of images) { ctx.drawImage(img,0,y); y+=img.naturalHeight; }
  return canvas;
}

export async function paintArena(v,slug,form) {
  const {el,world,fp,fc}=v, scene=composition(slug,form);
  const [back,bird,enemy]=await Promise.all([
    scene.back===city ? Promise.all(city.map(read)) : join(scene.back),
    join(scene.ally),join(scene.foe)
  ]);
  if (!el.isConnected || !el.classList.contains('painting')) return;
  if (Array.isArray(back)) {
    world.querySelector('.city-layers').append(...back.slice(0,4));
    world.querySelector('.city-fore').append(...back.slice(4));
    el.classList.add('city-ready');
  } else world.querySelector('.bgimg').replaceChildren(back);
  fp.append(bird); fc.append(enemy);
  const lights=document.createElement('div');
  lights.className='arena-lights'; lights.setAttribute('aria-hidden','true');
  for(let i=0;i<24;i++){
    const spark=document.createElement('i');
    spark.style.cssText='left:'+(i*37%100)+'%;bottom:'+(i*7%18)+'%;animation-delay:-'+(i*.7)+'s;animation-duration:'+(3+i%4)+'s';
    lights.append(spark);
  }
  world.append(lights);
  el.style.setProperty('--enemy-light',scene.light);
  el.classList.remove('illustrated');
  el.classList.replace('painting','painted');
  // Wait for the reveal cue. Never show the true form during the human confrontation.
  if (form==='mirror') {
    const reveal=join(arenas.dijiang.foe).catch(()=>null);
    v.reveal=async()=>{
      const image=await reveal;
      if (!image || !el.isConnected || !el.classList.contains('rewind')) return;
      fc.replaceChildren(image); fc.classList.add('revealed');
    };
  }
}

// Energy travels from the acting side to the opposing side. Mirror only the effect,
// never the HUD, typography or the authored attack films.
export function energyTrail(el, effect, who, kind) {
  if (!el.classList.contains('painted') || el.classList.contains('still') ||
      !['big','small'].includes(kind)) return;
  const big=kind==='big', enemy=who==='c';
  const key=enemy ? el.dataset.kaiju : el.dataset.form==='true' ? 'divine' : 'bifang';
  const patterns={
    bifang: ['M190 185 Q356 300 590 212','M200 171 Q345 245 607 206'],
    xiangliu:['M215 163 C339 300 379 108 607 208','M219 123 C368 133 375 314 607 208','M228 245 Q370 304 607 208'],
    kui:['M213 154 L360 212 338 167 452 220 432 180 607 214','M430 4 L488 123 495 84 572 201'],
    paoxiao:['M307 76 Q432 93 592 254','M318 55 Q490 113 612 235','M349 45 Q477 69 645 211'],
    zhulong:['M190 170 C295 88 451 284 607 208','M229 186 C351 55 429 325 607 208'],
    divine:['M184 162 Q335 153 641 217','M202 197 Q386 264 641 217','M277 102 Q466 105 641 217','M192 264 Q408 307 641 217'],
    dijiang:['M175 167 L378 184 436 103 469 221 636 211','M175 167 L313 228 467 153 498 245 636 211','M342 20 L409 169 485 126 636 211']
  };
  const tracks=patterns[key];
  if (!tracks) return;
  const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
  svg.classList.add('arena-trail');
  svg.setAttribute('viewBox','0 0 844 390');
  svg.setAttribute('preserveAspectRatio','none');
  if (enemy) svg.style.transform='scaleX(-1)';
  for (const [index,d] of tracks.slice(0,big?tracks.length:1).entries()) {
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d',d); path.setAttribute('pathLength','100');
    path.setAttribute('stroke-width',big && index===0?'5':'2');
    path.style.animationDelay=(index*36)+'ms';
    svg.append(path);
  }
  effect.prepend(svg);
}
