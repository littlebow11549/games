// The attack clock always runs at combat speed. Give the hips and feet time
// to finish the step, with a shorter blend for the striking arm and torso.
const entries = {
  student:        [.105,.074],
  worker:         [.118,.086],
  brave:          [.143,.104],
  nightmare:      [.072,.055],
  angel_playable: [.124,.052],
};

export const offensiveMove = state=>/^(attack[123]?|skill[123]|ult)$/.test(state);

export function strikeWindow(kind,state,seconds,fromStride) {
  const [plant,upper]=entries[kind];
  const kick=state==='attack3';
  const special=!state.startsWith('attack');
  const legs=Math.min(seconds*.34,kick ? .118 : plant);
  const arms=Math.min(legs,special ? .058 : kick ? .079 : upper);
  return {legs:fromStride ? legs : Math.min(legs,.059), arms:fromStride ? arms : Math.min(arms,.05)};
}

const samplers=new WeakMap();
function curves(action) {
  const clip=action.getClip();
  if(!samplers.has(clip))samplers.set(clip,new Map(clip.tracks.map(t=>[t.name,t.createInterpolant()])));
  return samplers.get(clip);
}

// The two live actions are the reusable displayed pose and the attack.
// Decelerate the outgoing stride inside the snapshot instead of cutting its
// velocity to zero. A second interruption always starts at the displayed pose.
export function carryStep(T, fade, gait, phase, arms) {
  const incoming=curves(fade.current), outgoing=gait && curves(gait);
  const channels=[];
  for(const {track,size} of fade.samples){
    const key=track.name;
    if(!key.endsWith('.quaternion') && !key.endsWith('Hips.position'))continue;
    const leg=/(Hips|Leg|Thigh|Shin|Foot|ToeBase)\./.test(key);
    const from=outgoing?.get(key), to=!leg && incoming.get(key);
    if(!from && !to)continue;
    channels.push({start:track.values.slice(0,size),values:track.values,from,to,size});
  }
  const smooth=x=>x*x*(3-2*x);
  function mix(out,a,b,t,size){
    if(size===4)T.Quaternion.slerpFlat(out,0,a,0,b,0,t);
    else for(let j=0;j<size;j++)out[j]=a[j]+(b[j]-a[j])*t;
  }
  fade.shape=(t,w)=>{
    const release=smooth(Math.min(1,fade.elapsed/arms));
    // Combined weight after the mixer = w + (1-w)*u.
    const u=T.MathUtils.clamp((release-w)/(1-w),0,1);
    const time=fade.elapsed*fade.current.timeScale;
    const next=gait && (phase+fade.duration*(1-(1-t)**3)*gait.timeScale/3)%gait.getClip().duration;
    for(const {start,values,from,to,size} of channels){
      if(from && t>0)values.set(from.evaluate(next));
      else values.set(start);
      if(to && u>0)mix(values,values,to.evaluate(time),u,size);
      values.copyWithin(size,0,size);
    }
  };
}

// A two-handed cast rises from below the shoulders, opens on release and
// settles with the wrists trailing the elbows. Rotate in bind-space so Angel's
// quarter turn is respected. Spin kicks keep their authored leg contacts.
export function finishStrike(T,model,clip,kind,state,yaw) {
  const tracks=new Map(clip.tracks.filter(t=>!t.name.endsWith('.morphTargetInfluences')).map(t=>[t.name,t]));
  const cast=kind==='angel_playable' && state==='attack', kick=state==='attack3';
  if(cast || kick) {
    const up=new T.Vector3(0,1,0), across=new T.Vector3(1,0,0).applyAxisAngle(up,-yaw);
    const forward=new T.Vector3(0,0,1).applyAxisAngle(up,-yaw);
    for(const side of ['Left','Right']){
      const sign=side==='Left'?1:-1;
      for(const joint of ['Arm','ForeArm','Hand']){
        const bone=model.getObjectByName('mixamorig'+side+joint);
        if(!bone)continue;
        const name=bone.name+'.quaternion', src=tracks.get(name)?.createInterpolant();
        const basis=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();
        const axis=across.clone().applyQuaternion(basis), spread=forward.clone().applyQuaternion(basis);
        const times=[],values=[],q=new T.Quaternion(),turn=new T.Quaternion();
        for(let i=0;i<=64;i++){
          const t=i/64, time=clip.duration*t;
          if(src)q.fromArray(src.evaluate(time));else q.copy(bone.quaternion);
          const wave=(a,b)=>Math.sin(Math.PI*T.MathUtils.clamp((t-a)/(b-a),0,1))**2;
          const lift=cast ? (joint==='Hand' ? .30*wave(.12,.73) : joint==='Arm' ? .19*wave(0,.48) : .26*wave(.08,.58)) : 0;
          const open=cast ? .22*wave(.10,.8) : (kind==='brave'?.35:.47)*wave(.04,.83);
          q.premultiply(turn.setFromAxisAngle(axis,lift));
          if(joint==='Arm')q.premultiply(turn.setFromAxisAngle(spread,sign*open));
          times.push(time);q.normalize().toArray(values,values.length);
        }
        tracks.set(name,new T.QuaternionKeyframeTrack(name,times,values));
      }
    }
  }
  return new T.AnimationClip(clip.name+'|strike',clip.duration,[...tracks.values()]);
}
