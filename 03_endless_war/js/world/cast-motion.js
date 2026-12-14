// Animation baked against each GLB's own joint lengths and bind axes. Coordinates
// below are relative to the pelvis in hip-height units (+Z faces downstage).
import * as T from 'three';

const {sin,cos,PI}=Math, tau=2*PI;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const q=()=>new T.Quaternion();
const ease=x=>x*x*(3-2*x);
const mix=T.MathUtils.lerp;
const blend=(a,b,t)=>a.map((n,i)=>mix(n,b[i],t));
const arch=(x,start,peak,end)=>ease(Math.max(0,Math.min((x-start)/(peak-start),(end-x)/(end-peak))));
const cached=new WeakMap();

// Feet: extra width and stride. Pelvis: shift, drop, turn. Torso: pitch,
// turn, roll. Hands: x, y, z and finger direction. Keep distinct silhouettes.
const poses={
  weiyan:{period:5.4,feet:[.114,.145],body:[-.048,.078,-.34,.19,-.22,.056],
    left:[.23,.39,.45,-.14,.82,.53],right:[-.24,.43,.28,.36,.84,.37]},
  shenting:{period:8.6,feet:[.053,-.157],body:[.072,.05,.38,.004,.18,-.048],
    left:[.38,.14,.22,.08,.25,.96],right:[-.235,-.004,.14,.16,-.93,.19]},
  baizhi:{period:6.3,feet:[.023,.092],body:[-.075,.053,-.23,.026,-.18,.11],
    left:[.318,.197,.23,.19,.74,.65],right:[-.203,.092,.17,.48,-.71,.47]},
  yueli:{period:8.1,feet:[.003,-.112],body:[.045,.038,.14,-.027,.06,-.066],
    left:[.049,.18,.19,-.29,.95,.09],right:[-.049,.18,.19,.29,.95,.09]},
  hailan:{period:4.8,feet:[.096,.17],body:[.046,.108,-.38,.20,-.28,-.04],
    left:[.265,.175,.292,-.45,.22,.86],right:[-.219,.052,-.085,.26,-.83,.42]},
};

function idle(id,p,t,still) {
  const phase=t*tau, breath=still?0:sin(phase*2), shift=still?0:sin(phase);
  const look=still?0:sin(phase-.4)**5;
  const body=p.body.slice(),left=p.left.slice(),right=p.right.slice();
  const gaze=[0,-body[5]*2,0];
  body[0]+=.026*shift; body[1]-=.006*breath; body[3]-=.021*breath;
  body[5]-=.033*shift;
  switch(id){
    case 'weiyan': // Bounce behind the lead fist, check the rear guard.
      body[1]+=.023*(1-breath); left[2]+=.045*shift; right[1]+=.042*breath;
      gaze[0]=.014; gaze[1]=.36+.19*look; break;
    case 'shenting': // Watch past the shoulder without moving the supporting hand.
      left[2]-=.028*shift; right[2]+=.024*breath;
      gaze[0]=-.08; gaze[1]=-.44-.25*look; break;
    case 'baizhi': // Fox light rocking above an open palm.
      left[1]+=.056*breath; left[0]+=.045*shift;
      gaze[0]=.087+.062*breath; gaze[1]=.54+.31*look; gaze[2]=.185+.095*shift; break;
    case 'yueli': // Both hands rise together, then a quiet bow.
      left[1]=right[1]=.18+.015*breath;
      gaze[0]=.115+.094*Math.max(0,look); gaze[1]=-.07+.087*shift; break;
    case 'hailan': // Ride the swell, glance towards the next opening.
      body[2]+=.08*shift; left[0]+=.036*breath; right[2]-=.05*shift;
      gaze[0]=-.145; gaze[1]=.50+.32*look; break;
  }
  return {body,left,right,gaze};
}

// Moon runs with short, quick steps and low shoulders to keep the weighted
// mantle clear. Ankle travels backwards at constant speed in stance.
function run(t) {
  const phase=(t-.1575)*tau, c=-sin(phase);
  const arm=side=>[side*.155,.034+.04*side*c,.113-.155*side*c,
    -side*.18,.28,.85];
  return {body:[.019*cos(phase),.085+.048*cos(phase*2),.13*c,.19,-.29*c,.038*cos(phase)],
    gaze:[-.13,.15*c,0],left:arm(1),right:arm(-1)};
}
function stride(t) {
  const d=.315, reach=.395;
  if(t<d)return [0,reach*(1-2*t/d),0];
  const s=(t-d)/(1-d);
  return [.238*sin(PI*s)**2,reach*(2*ease(s)-1)-.081*sin(tau*s),.92*sin(PI*s)**2];
}

function gesture(id,p,action,t) {
  const moon=id==='yueli', pose=idle(id,p,0,true);
  const {body,left,right,gaze}=pose;
  const cast=action==='invoke', tap=action==='guard', evade=action==='evade';
  const draw=arch(t,0,cast?.42:.18,cast?.71:.37);
  const thrust=arch(t,cast?.40:.14,cast?.88:.41,cast?1.17:1);
  const hand=(side,point,weight)=>{ const a=side>0?left:right;a.splice(0,6,...blend(a,point,weight)); };
  const both=(fn,weight)=>{for(const side of [1,-1])hand(side,fn(side),weight);};
  const lift=arch(t,0,.53,1);
  if(action==='recoil'||evade){
    body[1]+=(evade?.156:.094)*lift;body[3]+=(evade?.45:-.31)*lift;
    body[4]+=(evade?.38:-.27)*lift;gaze[0]+=.11*lift;
    both(i=>[i*.215,.17,evade?-.066:.245,i*.31,.52,.64],lift);
  }else if(moon) {
    if(cast||tap||action==='arrival'||action==='veil'){
      const veil=action==='veil', high=cast||action==='arrival';
      body[1]+=(high?.055:.034)*draw;body[3]+=.17*draw-.105*thrust;
      gaze[0]+=.21*draw-(high?.39:.17)*thrust;
      both(i=>[i*.041,.267,.145,-i*.14,.96,.22],draw);
      // Prayer blooms at the moment the seal opens. Day pushes forward,
      // night sweeps low and out; the mantle stays below the jaw.
      both(i=> high ? [i*.333,.378,.171,i*.7,.68,.2] :
        veil ? [i*.376,.07,.126,i*.89,-.3,.18] : [i*.135,.265,.354,i*.23,.82,.18], thrust);
    }else{
      const sign=action==='first'?1:-1, finish=action==='fan';
      body[4]+=(finish?.21:sign*.38)*draw-sign*.43*thrust;
      body[3]+=.094*thrust;
      gaze[1]+=.18*sign*thrust;
      both(i=>[i*.248,.147,.17,i*.60,.53,.57],draw);
      if(finish)both(i=>[i*.27,.294,.279,i*.68,.59,.42],thrust);
      else hand(sign,[-sign*.043,.264,.367,-sign*.72,.18,.66],thrust);
    }
  }else {
    const sign=action==='second'?1:-1;
    if(action==='first'||action==='second'){
      body[4]+=sign*(.49*draw-.75*thrust); body[3]+=.19*thrust;
      body[1]+=.065*draw; gaze[1]+=sign*.38*thrust;
      hand(sign,[sign*.46,.31,-.068,sign*.8,.35,-.38],draw);
      hand(sign,[sign*.023,.319,.516,-sign*.45,.25,.84],thrust);
      hand(-sign,[-sign*.35,.113,-.18,-sign*.32,-.84,-.37],thrust);
    }else if(tap||action==='veil'){
      // Breaker dash vs. airborne glide.
      body[3]+=(tap?.48:.18)*lift;body[1]+=(tap?.10:-.04)*lift;
      body[4]+=(tap?.37:-.2)*lift;
      both(i=>[i*(tap?.295:.557),tap?.035:.38,tap?-.21:.07,i*.51,-.26,-.81],lift);
    }else {
      body[1]+=.122*draw;body[3]+=.16*draw-(cast?.23:.08)*thrust;
      body[4]+=.37*thrust;gaze[0]-=.14*thrust;
      both(i=>[i*.125,.32,.307,-i*.78,.14,.55],draw);
      both(i=>[i*(cast?.453:.344),cast?.54:.292,.33,i*.79,.27,.55],thrust);
    }
  }
  return pose;
}

export function castCue(cue){
  switch(cue?.name){
    case 'attack':return ['first','second','fan'][cue.step%3]??'first';
    case 'skill':return ['glide_volley','debuff_dome'].includes(cue.skill)?'veil':'guard';
    case 'tag':return 'arrival';
    case 'ult':return 'invoke';
    case 'hurt':return 'recoil';
    case 'dodge':return 'evade';
  }
}

// Generate once per source asset. Only the immutable keyframes are shared
// between the player and escort; each instance owns its bones and playback.
export function castClips(source,model,id,limbSolver) {
  if(cached.has(source))return cached.get(source);
  const p=poses[id];
  if(!p)return [];
  const bones={};
  model.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig:?/i,'')]=o;});
  const {Hips:hips,Spine1:spine,Spine2:chest,Head:head}=bones;
  const sides=['Left','Right'];
  const chain=parts=>sides.map(s=>parts.map(k=>bones[s+k]));
  const legs=chain(['UpLeg','Leg','Foot']), arms=chain(['Arm','ForeArm','Hand']);
  const joints=[hips,spine,chest,head,...arms.flat(),...legs.flat()];
  // Keep the guard closed and the spear hand wrapped around its grip.
  const fingers=[];
  for(const side of (id==='weiyan'?sides:id==='shenting'?['Left']:[])){
    for(const digit of ['Index','Middle','Ring','Pinky']){
      const chain=[1,2,3,4].map(k=>bones[side+'Hand'+digit+k]);
      if(chain.every(Boolean)){
        fingers.push({chain,side});
        joints.push(...chain.slice(0,3));
      }
    }
  }
  if(!joints.every(Boolean))return [];
  const basis=model.getWorldQuaternion(q()), inverse=basis.clone().invert();
  const {pos,solve}=limbSolver(model,basis);
  const rest=joints.map(o=>o.quaternion.clone()), origin=pos(hips), local=hips.position.clone();
  const height=origin.y;
  const curl=[];
  for(const {chain,side} of fingers){
    const normal=v(0,0,side==='Left'?-1:1).applyQuaternion(bones[side+'Hand'].getWorldQuaternion(q()));
    for(let j=0;j<3;j++){
      const b=chain[j], axis=chain[j+1].position.clone().normalize();
      const inward=normal.clone().applyQuaternion(b.getWorldQuaternion(q()).invert());
      const angle=[.76,.91,.6][j]*(id==='weiyan'?1:.78);
      curl.push([b,q().setFromAxisAngle(axis.cross(inward).normalize(),angle)]);
    }
  }
  const feet=legs.map(([, ,f])=>({point:pos(f),angle:f.getWorldQuaternion(q())}));
  const offsets=hips.parent.getWorldQuaternion(q()).invert().multiply(basis);
  const unit=height*model.getWorldScale(v()).y/hips.parent.getWorldScale(v()).y;
  const turn=(bone,x,y,z)=>{
    const frame=inverse.clone().multiply(bone.parent.getWorldQuaternion(q()));
    bone.quaternion.premultiply(frame.clone().invert().multiply(q().setFromEuler(new T.Euler(x,y,z))).multiply(frame));
  };
  function reset(){
    hips.position.copy(local);
    joints.forEach((b,i)=>b.quaternion.copy(rest[i]));
  }
  function sample(pose,running,t){
    reset();
    const [dx,drop,yaw,pitch,twist,roll]=pose.body;
    hips.position.add(v(dx,-drop,0).multiplyScalar(unit).applyQuaternion(offsets));
    turn(hips,0,yaw,-.38*roll);
    turn(spine,.58*pitch,.58*twist,.7*roll);
    turn(chest,.42*pitch,.42*twist,.68*roll);
    turn(head,...pose.gaze);
    for(const [bone,angle] of curl)bone.quaternion.multiply(angle);
    const hip=pos(hips);
    for(let i=0;i<2;i++){
      const side=i?-1:1;
      const [lift,forward,angle]=running?stride((t+i*.5)%1):[0,p.feet[1]*side,0];
      const delta=v(running?0:side*p.feet[0],lift,forward).multiplyScalar(height);
      const goal=feet[i].point.clone().add(delta);
      solve(legs[i],goal,v(side*(running?.06:.21),0,1));
      const foot=legs[i][2];
      foot.quaternion.copy(foot.parent.getWorldQuaternion(q()).invert().multiply(basis)
        .multiply(q().setFromAxisAngle(v(1,0,0),angle)).multiply(inverse).multiply(feet[i].angle));
      const [x,y,z,tx,ty,tz]=i?pose.right:pose.left;
      const target=v(x,y,z).multiplyScalar(height).add(hip);
      solve(arms[i],target,v(side*.68,-.85,-.6),v(tx,ty,tz));
    }
  }
  function clip(name,duration,steps,pose){
    const times=[],xyz=[],rot=joints.map(()=>[]);
    for(let k=0;k<=steps;k++){
      const t=k/steps;
      sample(pose(t),name==='run',t);
      times.push(t*duration);
      xyz.push(...hips.position.toArray());
      joints.forEach((b,i)=>rot[i].push(...b.quaternion.toArray()));
    }
    const tracks=joints.map((b,i)=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,rot[i]));
    tracks.push(new T.VectorKeyframeTrack(hips.name+'.position',times,xyz));
    return new T.AnimationClip(name,duration,tracks);
  }
  const clips=[];
  try {
    clips.push(clip('idle',p.period,48,t=>idle(id,p,t,false)));
    if(id==='yueli')clips.push(clip('run',.69,40,run));
    if(id==='yueli'||id==='hailan'){
      for(const part of ['first','second','fan','invoke','guard','veil','arrival','evade','recoil']){
        clips.push(clip(part,1,20,t=>gesture(id,p,part,t)));
      }
    }
  } finally {reset();model.updateWorldMatrix(true,true);}
  cached.set(source,clips);
  return clips;
}
