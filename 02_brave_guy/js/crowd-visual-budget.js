// Presentation budget only: simulation positions, active state, damage and radar
// membership are deliberately not modified.
export const needsChaseSight=(ranged,d,reach)=>d<=reach||(ranged&&d<=7);

export function makeCrowdVisualBudget(THREE){
 const projection=new THREE.Matrix4(),frustum=new THREE.Frustum(),shape=new THREE.Sphere();
 const hidden=[],elapsed=new WeakMap();
 let pressure=false;
 function classify(enemies,camera,hero,locked){
  hidden.length=0;
  pressure=enemies.length>=36;
  if(pressure){
   camera.updateMatrixWorld();
   projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   frustum.setFromProjectionMatrix(projection);
  }
  for(const e of enemies){
   const protectedActor=e.def.boss||e===locked;
   const dx=e.pos.x-hero.x,dz=e.pos.z-hero.z,d2=dx*dx+dz*dz;
   let omit=false,step=0;
   if(pressure&&!protectedActor&&d2>7.5*7.5){
    // Explicit generous margin for body animation, weapons, launch, shadows,
    // and camera movement. Bias toward keeping anything near the frame.
    const height=e.def.height||1.8, r=e.def.radius||.5;
    shape.center.set(e.pos.x,(e.y||0)+height*.52,e.pos.z);
    shape.radius=Math.max(height*.95,r*2.1)+1.9;
    omit=!frustum.intersectsSphere(shape);
    if(d2>10*10)step=omit?.10:.046;
   }
   e.crowdDrawOmit=omit;
   e.crowdAnimStep=step;
   if(omit&&e.visual.root.visible)hidden.push(e.visual.root);
  }
 }
 function animate(e,dt,groundSpeed){
  const visual=e.visual;
  const mode=e.state==='chase'&&!e.fly&&!e.y&&!e.vy&&!e.stun&&!e.guestHold ? e.strideMode : null;
  if(mode) visual.playGroundStride(mode,groundSpeed);
  else if(e.lastGroundMode && ['walk','run','backstep'].includes(visual.state) && !e.freezePose) visual.play('idle');
  const sameMode=!!mode&&mode===e.lastGroundMode;
  e.lastGroundMode=mode;
  const duration=dt+(sameMode ? elapsed.get(e)||0 : 0);
  const budget=mode&&e.shown ? e.crowdAnimStep||0 : 0;
  if(sameMode&&duration+1e-9<budget) elapsed.set(e,duration);
  else {
   elapsed.delete(e);
   if(!e.freezePose) visual.update(duration);
  }
  // Feet must see this frame's resolved root even when a distant actor's
  // upper-body mixer is budgeted. Hidden actors need no leg solve.
  const grounded=!e.crowdDrawOmit&&!e.fly&&!e.y&&!e.vy&&!e.freezePose;
  const solveFeet=grounded && (!!mode || visual.footing?.transitioning);
  if(solveFeet) visual.updateGroundFeet?.(dt);
  else if(e.hasGroundFeet && !grounded) visual.clearGroundFeet?.(true);
  e.hasGroundFeet=solveFeet;
 }
 function draw(drawFrame){
  for(const root of hidden)root.visible=false;
  try{return drawFrame();}
  finally{for(const root of hidden)root.visible=true;}
 }
 return {classify,animate,draw,get hiddenCount(){return hidden.length;}};
}

// Lower only the WebGL drawing resolution when a crowd is actually slow.
// The HTML HUD and the radar remain at their original resolution.
export function makeCrowdResolution(){
 const levels=[1,.85,.72];
 let tier=0,total=0,frames=0,slow=0,fast=0;
 return {
  get scale(){return levels[tier];},
  tick(dt,count,playing){
   if(!playing){total=frames=slow=fast=0;return false;}
   const t=Math.min(.18,Math.max(0,dt));
   const canRecover=tier>0&&(count<30||t<1/55);
   fast=canRecover?fast+t:0;
   // An occasional fast frame must not erase sustained load. Require both a
   // slow average and a majority of slow samples so one stall is not enough.
   if(count>=36&&tier<levels.length-1){total+=t;frames++;if(t>1/38)slow++;}
   else {total=frames=slow=0;}
   if(total>=.48&&frames>=7){
    const shouldLower=total/frames>1/38&&slow>=Math.ceil(frames*.6);
    total=frames=slow=0;
    if(shouldLower){tier++;fast=0;return true;}
   }
   if(fast>=1.8){tier--;total=frames=slow=fast=0;return true;}
   return false;
  },
 };
}

// Monitor a painted wave below the heavy crowd's rendering threshold.
// Isolated hitches should not slow down the next reinforcement group.
export function makeWaveLoad(){
 let mean=1/60,limited=false;
 return {
  get limited(){return limited;},
  tick(dt,active){
   if(!active){mean=1/60;limited=false;return;}
   const sample=Math.min(.10,Math.max(0,dt));
   mean+=(sample-mean)*(1-Math.exp(-sample/1.4));
   if(mean>1/38)limited=true;
   else if(mean<1/48)limited=false;
  }
 };
}

export function waveSupply(roomLimit,deviceLimit,difficulty,limited){
 const slots=Math.round(deviceLimit*Math.min(1.25,difficulty));
 const cap=Math.min(roomLimit,limited ? Math.max(4,Math.ceil(slots*.6)) : slots);
 return {cap,batch:limited ? 1 : Math.max(2,Math.min(4,Math.ceil(cap/7))),interval:limited ? .55 : .28};
}
