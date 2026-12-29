// Bodies in the crowd push each other apart, so a wave reads as a crowd and not one pile.
// Numeric keys and reusable buckets avoid per-frame strings and arrays as waves fill the arena.
const STEP=3, STRIDE=65536;
const PASSES=3;        // one pass only moves an overlap on to the next neighbour
const MAX_PUSH=.05;    // per pass; a tight pack eases open instead of popping
const SQUEEZED=.36;    // the slimmer body used in gaps too narrow for the real one
const cell=x=>Math.floor(x/STEP);
const address=(x,z)=>x*STRIDE+z; // arena coordinates are clamped well inside this stride
export const crowdBody=e=>{const r=e.def.body??e.def.radius;return e.squeezed?Math.min(SQUEEZED,r):r;};
export function makeEnemySeparation(){
 const live=[], bins=new Map(), used=[], pool=[];
 return function separate(enemies,hero,heroRadius,alive){
  live.length=0;
  for(const b of used){b.length=0;pool.push(b);}
  used.length=0;bins.clear();
  // Arriving enemies hold their ground too, otherwise the next one lands inside them.
  for(const e of enemies)if((alive(e)||(e.state==='spawn'&&!e.def.boss))&&e.y<=0){
   e._si=live.length;e.crowded=false;live.push(e);
   const key=address(cell(e.pos.x),cell(e.pos.z));
   let b=bins.get(key);
   if(!b){b=pool.pop()||[];bins.set(key,b);used.push(b);}
   b.push(e);
   e._bin=key;
  }
  for(let pass=0;pass<PASSES;pass++)for(const a of live){
   for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
    const list=bins.get(a._bin+ox*STRIDE+oz);if(!list)continue;
    for(const b of list){
     if(b._si<=a._si)continue;
     let dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z;
     if(Math.abs(dx)+Math.abs(dz)<1e-6){const angle=(a._si*2.399+b._si)*2.399;dx=Math.cos(angle)*.001;dz=Math.sin(angle)*.001;}
     const min=crowdBody(a)+crowdBody(b);
     if(Math.abs(dx)>min||Math.abs(dz)>min||dx*dx+dz*dz>=min*min)continue;
     const d=Math.hypot(dx,dz)||.001;
     const boss=a.def.boss||b.def.boss;
     if(pass===0&&!boss){
      // Whoever stands behind stops shoving; main.js slows its approach.
      const lead=Math.hypot(b.pos.x-hero.pos.x,b.pos.z-hero.pos.z)-Math.hypot(a.pos.x-hero.pos.x,a.pos.z-hero.pos.z);
      if(lead>min*.3)b.crowded=true;else if(lead<-min*.3)a.crowded=true;
     }
     const push=boss?(min-d)/2:Math.min(MAX_PUSH,(min-d)/2);
     if(!a.def.boss){a.pos.x-=dx/d*push;a.pos.z-=dz/d*push;}
     if(!b.def.boss){b.pos.x+=dx/d*push;b.pos.z+=dz/d*push;}
    }
   }
  }
  if(hero.state==='dodge'||hero.state==='skill1')return; // the hero slips through
  for(const a of live){
   const dx=hero.pos.x-a.pos.x,dz=hero.pos.z-a.pos.z,min=a.def.radius+heroRadius;
   if(dx*dx+dz*dz>=min*min)continue;
   const d=Math.hypot(dx,dz)||.001;
   if(a.def.boss){hero.pos.x+=dx/d*(min-d);hero.pos.z+=dz/d*(min-d);}
   else {a.pos.x-=dx/d*(min-d);a.pos.z-=dz/d*(min-d);}
  }
 };
}
