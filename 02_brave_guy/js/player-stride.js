// Distances are in leg lengths. Each clip is one left/right stride; the mixer
// advances by the distance the player actually travelled after collision.
const profiles = {
  // Stride and clearance are relative to leg length. Walks keep their own
  // stance, arm carriage and rhythm even when played at the same travel speed.
  student:        {walk: 3, run: 11, drive: 42, elbow: 77, stride:1.57, width:.14, lift:1.06, swing:24, bend:31, open:.21, twist:.13, sway:.052, bounce:.039},
  worker:         {walk: 4, run: 13, drive: 38, elbow: 73, stride:1.70, width:.16, lift:.87, swing:14, bend:18, open:.18, twist:.075,sway:.048, bounce:.029},
  brave:          {walk: 7, run: 19, drive: 49, elbow: 85, stride:1.79, width:.19, lift:1.05, swing:22, bend:34, open:.32, twist:.16, sway:.061, bounce:.029},
  nightmare:      {walk: 6, run: 15, drive: 45, elbow: 81, stride:1.64, width:.18, lift:.95, swing:19, bend:51, open:.27, twist:.17, sway:.042, bounce:.028},
  angel_playable: {walk: 8, run: 17, drive: 37, elbow: 75, stride:1.53, width:.12, lift:1.24, swing:16, bend:26, open:.36, twist:.085,sway:.066, bounce:.042},
};
const tau = 2*Math.PI, rad = Math.PI/180;
const samples = Float32Array.from({length:81}, (_,i) => i/80);

// Hermite pivots [time, position, velocity]. At toe-off and touchdown the
// foot travels backwards at the same rate as the ground, not at zero speed.
function curve(knots, t) {
  for (let i=1;i<knots.length;i++) {
    const [b,y,v=0]=knots[i];
    if (t>b) continue;
    const [a,x,u=0]=knots[i-1], k=(t-a)/(b-a);
    return x+(y-x)*k*k*(3-2*k)+(b-a)*k*(1-k)*(u*(1-k)-v*k);
  }
  return knots.at(-1)[1];
}

function footPath(run, stride, stance) {
  const reach=stride*stance/2, velocity=-stride*(1-stance);
  const path=[[0,-reach,velocity], [.08,-reach-(run ? .105 : .03)],
    [.49,run ? -.09 : .025,run ? 2.55 : 1.64], [.92,reach+(run ? .085 : .025)], [1,reach,velocity]];
  // Recover the heel behind the body, then unfold the shin before landing.
  const lift=run ? [[0,0],[.09,.196,1.8],[.29,.316],[.51,.27,-.47],[.87,.108,-.38],[1,0]]
    : [[0,0],[.24,.124,.17],[.38,.134],[.76,.064,-.23],[1,0]];
  const pitch=run ? [[0,0],[.24,.94],[.56,.37,-1.8],[.85,-.14],[1,0]]
    : [[0,0],[.24,.36],[.55,.07,-1.1],[.81,-.11],[1,0]];
  return phase=>{
    if (phase<=stance) return [reach-stride*phase,0,0];
    const t=(phase-stance)/(1-stance);
    return [curve(path,t),curve(lift,t),curve(pitch,t)];
  };
}

export function buildPlayerStride(T, model, source, kind, yaw = 0) {
  const profile=profiles[kind];
  if (!profile) return null;
  const worker=kind==='worker';
  const bone=name=>model.getObjectByName((worker?'':'mixamorig')+name);
  const hips=bone('Hips'), spine=bone('Spine'), head=bone('Head');
  const limbs=['Left','Right'].map((side,i)=>{
    const [thigh,shin,foot,arm,elbow,hand]=worker
      ? ['Thigh','Shin','Foot','Arm','Forearm','Hand'].map(n=>bone(side[0]+'_'+n))
      : ['UpLeg','Leg','Foot','Arm','ForeArm','Hand'].map(n=>bone(side+n));
    return {thigh,shin,foot,arm,elbow,hand,sign:i?-1:1};
  });
  if (!hips || !spine || !head || limbs.some(l=>Object.values(l).some(v=>!v))) return null;
  const at=b=>b.getWorldPosition(new T.Vector3());
  const orientation=b=>b.getWorldQuaternion(new T.Quaternion());
  const rotation=(axis,a)=>new T.Quaternion().setFromAxisAngle(axis,a);
  const up=new T.Vector3(0,1,0);
  const forward=new T.Vector3(0,0,1).applyAxisAngle(up,-yaw);
  const across=new T.Vector3(1,0,0).applyAxisAngle(up,-yaw);
  const center=at(hips), start=hips.position.clone();
  // Use the bind pose to resolve each rig's local axes, including Angel's
  // quarter turn. Keep the original secondary tracks (hair, scarf, wings).
  const joints=[];
  model.traverse(b=>{
    if (b.isBone && /(Hips|Spine\d*|Chest|Neck|Head|Shoulder|Arm|Hand|Thigh|Shin|Leg|Foot|ToeBase)$/i.test(b.name)) joints.push(b);
  });
  const rest=joints.map(b=>b.quaternion.clone());
  const bind=new Map(joints.map(b=>[b,orientation(b)]));
  for (const l of limbs) {
    l.anchor=at(l.foot);
    l.upper=at(l.thigh).distanceTo(at(l.shin));
    l.lower=at(l.shin).distanceTo(l.anchor);
    l.length=l.upper+l.lower;
    l.height=at(l.thigh).y-l.anchor.y;
  }
  const length=(limbs[0].length+limbs[1].length)/2;
  const height=(limbs[0].height+limbs[1].height)/2;
  function orient(b,q) {
    b.quaternion.copy(orientation(b.parent).invert().multiply(q).multiply(bind.get(b))).normalize();
  }
  function aim(b,child,dir) {
    const pivot=at(b),parent=orientation(b.parent);
    const turn=new T.Quaternion().setFromUnitVectors(at(child).sub(pivot).normalize(),dir.normalize());
    b.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent)).normalize();
  }
  function poseLeg(l,point,pitch) {
    const origin=at(l.thigh),delta=point.clone().sub(origin);
    const reach=T.MathUtils.clamp(delta.length(),Math.abs(l.upper-l.lower)+1e-7,l.length*.9999);
    const dir=delta.normalize(),pole=forward.clone().addScaledVector(across,l.sign*.08);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    const along=(l.upper*l.upper-l.lower*l.lower+reach*reach)/(2*reach);
    aim(l.thigh,l.shin,dir.multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l.upper*l.upper-along*along))));
    aim(l.shin,l.foot,point.sub(at(l.shin)));
    orient(l.foot,rotation(across,pitch));
  }
  function poseArm(l,phase,run) {
    const beat=-l.sign*Math.cos(tau*(phase+(run ? .118 : -.018)));
    const angle=rad*((run ? profile.drive : profile.swing)*beat-(run ? 32 : profile.bend*.42));
    const flex=rad*((run ? profile.elbow : profile.bend)+(run ? 9 : 7)*beat);
    const direction=(a,side)=>up.clone().multiplyScalar(-Math.cos(a))
      .addScaledVector(forward,Math.sin(a)).addScaledVector(across,l.sign*side);
    aim(l.arm,l.elbow,direction(angle,run ? .28 : profile.open));
    aim(l.elbow,l.hand,direction(angle+flex,run ? -.18-.19*beat : (kind==='angel_playable' ? .22 : .045)-.085*beat));
  }
  function bake(run) {
    const stance=run ? .25 : .55;
    const stride=run ? (kind==='brave'?4.28:4.12) : profile.stride;
    const path=footPath(run,stride,stance);
    const rotations=joints.map(()=>new Float32Array(samples.length*4));
    const positions=new Float32Array(samples.length*3);
    const lean=rad*(run ? profile.run : profile.walk);
    for (const [i,time] of samples.entries()) {
      const phase=time%1,beat=Math.cos(tau*(phase+(run ? .09 : 0)));
      const weight=Math.cos(tau*(phase-stance/2));
      const bounce=Math.cos(2*tau*(phase-(run ? .115 : .055)));
      joints.forEach((b,j)=>b.quaternion.copy(rest[j]));
      // The pelvis leads the stepping leg. The shoulders counter-rotate
      // while the head stays level. Weight settles over the supporting leg.
      orient(hips,rotation(up,-beat*(run ? .16 : .14)).multiply(rotation(forward,weight*(run ? .025 : .044))));
      orient(spine,rotation(up,beat*(run ? .19 : profile.twist)).multiply(rotation(across,lean)).multiply(rotation(forward,-weight*.025)));
      orient(head,rotation(up,beat*.025).multiply(rotation(across,lean*.23)));
      const body=center.clone().addScaledVector(across,length*(run ? .026 : profile.sway)*weight);
      body.y+=length*(run ? .857-.054*bounce : (kind==='nightmare' ? .879 : .922)-profile.bounce*bounce)-height;
      hips.position.copy(hips.parent.worldToLocal(body.clone()));
      const targets=limbs.map((l,j)=>{
        const [z,y,pitch]=path((phase+j*.5)%1);
        const point=center.clone().addScaledVector(forward,z*length)
          .addScaledVector(across,l.sign*length*(run ? .13 : profile.width));
        point.y=l.anchor.y+length*y*(run ? 1 : profile.lift);
        return {point,pitch};
      });
      // Smoothly compress the support knee near full extension rather than
      // snapping the pelvis down for a single unreachable frame.
      for(const [j,l] of limbs.entries()){
        const d=at(l.thigh).sub(targets[j].point);
        const limit=Math.sqrt(Math.max(0,(l.length*.985)**2-d.x*d.x-d.z*d.z));
        const over=d.y-limit;
        body.y-=(over+Math.hypot(over,length*.022))*.5;
      }
      hips.position.copy(hips.parent.worldToLocal(body));
      hips.position.toArray(positions,i*3);
      limbs.forEach((l,j)=>{
        poseLeg(l,targets[j].point,targets[j].pitch);
        poseArm(l,phase,run);
      });
      joints.forEach((b,j)=>b.quaternion.toArray(rotations[j],i*4));
    }
    const tracks=[new T.VectorKeyframeTrack(hips.name+'.position',samples,positions),
      ...joints.map((b,j)=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',samples,rotations[j]))];
    const keys=new Set(tracks.map(t=>t.name));
    for(const t of source.tracks)if(!keys.has(t.name) && !t.name.endsWith('.morphTargetInfluences'))tracks.push(t.clone().scale(1/source.duration));
    return {clip:new T.AnimationClip(kind+(run ? '_strideRun' : '_strideWalk'),1,tracks),stride:stride*length,offset:0,stance};
  }
  try {
    return {walk:bake(false),run:bake(true)};
  } finally {
    joints.forEach((b,j)=>b.quaternion.copy(rest[j]));
    hips.position.copy(start);
    model.updateMatrixWorld(true);
  }
}
