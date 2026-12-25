// Third-person view: name the side an unseen attack is coming from.
const {sin,cos,atan2,hypot,min,max,PI}=Math;

// World direction -> direction on screen (x right, y up), for a camera heading in game yaw.
export function screenBearing(dx,dz,heading){
  const s=sin(heading),c=cos(heading);
  return atan2(-c*dx+s*dz,s*dx+c*dz);
}
// Enemies that are about to strike the hero from outside the picture, nearest first.
export function unseenThreats(enemies,hero,heading,visible,limit=3){
  const list=[];
  for(const e of enemies){
    if(e.state==='dead'||!(e.cast||e.state==='windup'&&!e.struck)||visible(e))continue;
    const dx=e.pos.x-hero.x,dz=e.pos.z-hero.z,far=hypot(dx,dz);
    if(far<18)list.push({far,angle:screenBearing(dx,dz,heading),boss:!!e.def?.boss});
  }
  list.sort((a,b)=>a.far-b.far);
  const kept=[];
  for(const t of list){
    // One mark per side: overlapping arrows say nothing more.
    if(kept.some(k=>Math.abs(atan2(sin(k.angle-t.angle),cos(k.angle-t.angle)))<.42))continue;
    kept.push(t);if(kept.length===limit)break;
  }
  return kept;
}
// Marks ride an oval around the hero, clear of the corner controls.
export function markSpot(angle,w,h){
  const tall=h>w,rx=tall?w*.29:min(w*.5-34,h*.62),ry=max(64,h*(tall?.13:.24));
  return {x:w/2+sin(angle)*rx,y:h*(tall&&h<640?.52:.56)-cos(angle)*ry,turn:angle*180/PI};
}

export function createEdgeThreats(layer){
  const box=document.createElement('div');box.className='edge-threats';box.setAttribute('aria-hidden','true');
  const marks=[0,1,2].map(()=>{
    const el=document.createElement('i');el.hidden=true;
    el.innerHTML='<svg viewBox="0 0 48 40"><path d="M24 3 45 35 24 27 3 35Z"/></svg>';
    box.append(el);return el;
  });
  const attach=()=>{if(!box.isConnected)layer.append(box);};
  return {
    update(threats){
      attach();
      marks.forEach((el,i)=>{
        const t=threats[i];el.hidden=!t;if(!t)return;
        const p=markSpot(t.angle,innerWidth,innerHeight);
        el.classList.toggle('boss',t.boss);
        el.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%) rotate(${p.turn.toFixed(1)}deg)`;
      });
    },
    dispose(){box.remove();},
  };
}
