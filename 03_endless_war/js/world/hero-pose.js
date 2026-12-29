import * as THREE from 'three';

// Precise skinned render bounds at 12 evenly spaced samples; normalized
// to the approved body height. Correct foot float on the visual pivot only.
const footGuide = {
  moon: {
    run:[.08087,.05929,.06685,.06582,.05935,.10001,.07599,.05374,.07058,.06560,.06243,.09182,.08087],
    hit_to_body_01:[.04872,.04476,.03726,.02722,.02007,.01884,.02347,.02682,.02683,.02556,.02471,.02539,.02539],
    football_save:[.04574,.03623,.04556,.07242,.08457,.08864,.09191,.09929,.10804,.11706,.10422,.10626,.10626],
  },
  sea: {
    run:[.07715,.06344,.04241,.05370,.07266,.09600,.06972,.05754,.04616,.05157,.07246,.09895,.07715],
    hit_to_body_01:[.04908,.04542,.03876,.02986,.02323,.02312,.03009,.03369,.03314,.03020,.02796,.02766,.02766],
    football_save:[.06303,.05064,.06656,.09325,.11852,.14410,.14312,.14673,.15489,.15879,.15434,.16198,.16198],
  },
};
export function settleMazeActor(a, dt) {
  const clip=a.current?.getClip();
  const samples=clip && footGuide[a.mazeStyle]?.[clip.name];
  let offset=0;
  if(samples) {
    const i=THREE.MathUtils.clamp(a.current.time/clip.duration,0,1)*(samples.length-1), lo=Math.floor(i);
    offset=THREE.MathUtils.lerp(samples[lo],samples[Math.min(lo+1,samples.length-1)],i-lo)*a.bodyHeight;
    offset*=THREE.MathUtils.clamp(a.current.getEffectiveWeight(),0,1);
  }
  a.model.position.y=THREE.MathUtils.damp(a.model.position.y,a.restY-offset,34,dt);
}
// EW-AUDIT.3 / E47. The candidate affects poses only. Replaying a clip and
// interrupting a fade both need the currently *displayed* pose before reset.
export const auditMotion = typeof location !== 'undefined' && new URLSearchParams(location.search).get('auditMotion') === '1';
export function discardPose(a) {
  a.retiring=null;
  if (!a.poseBlend) return;
  a.mixer.uncacheClip(a.poseBlend.action.getClip());
  for (const {binding} of a.poseBlend.channels) binding.unbind();
  a.poseBlend=null;
}
export function capturePose(a, duration) {
  // A late-loaded tidal_cry may extend the set of animated properties.
  if (a.poseBlend?.size !== a.clips.size) {
    const names = new Set(), channels=[];
    for (const clip of a.clips.values()) for (const t of clip.tracks) {
      if (names.has(t.name)) continue;
      names.add(t.name);
      const binding=THREE.PropertyBinding.create(a.model,t.name);
      binding.bind();
      const track=new t.constructor(t.name,[0],new Float32Array(t.getValueSize()));
      channels.push({binding,track});
    }
    const clip=new THREE.AnimationClip('audit_pose',1,channels.map(c=>c.track));
    // Read the old contribution before releasing an active snapshot.
    for (const c of channels) c.binding.getValue(c.track.values,0);
    discardPose(a);
    a.poseBlend={action:a.mixer.clipAction(clip),channels,size:a.clips.size};
  } else {
    for (const c of a.poseBlend.channels) c.binding.getValue(c.track.values,0);
  }
  a.mixer.stopAllAction();
  a.poseBlend.age=0;
  a.poseBlend.duration=duration;
  a.poseBlend.action.reset().setEffectiveWeight(1).play();
}
export function advancePose(a,dt) {
  const p=a.poseBlend;
  if (!p || p.age>=p.duration) return;
  p.age+=dt;
  const t=Math.min(1,p.age/p.duration), w=t*t*(3-2*t);
  a.current.setEffectiveWeight(w);
  p.action.setEffectiveWeight(1-w);
  if (t===1) p.action.stop();
}
// Work on private copies: the GLB, retargeted clips and authored cache are shared.
// Close the five stock run cycles over the last 160 ms; the grounded pivot and
// the duration of the cycle stay untouched. Only filter fast wrist spikes and two matching forearm tracks.
export function polishMotion(source) {
  if (!source) return source;
  const clip=source.clone();
  // Shi Po lands at key 11 and holds the ground pose through 26. Redistribute
  // the wind-up by angular distance, preserving the entire contact and recovery.
  if (clip.name==='quake') {
    const tracks=clip.tracks.filter(t=>t.times.length===43);
    const arm=tracks.filter(t=>/Right(Arm|ForeArm|Hand)\.quaternion$/.test(t.name));
    if (arm.length===3) {
      const times=arm[0].times.slice(), energy=[0];
      const a=new THREE.Quaternion(), b=a.clone();
      for(let i=1;i<=11;i++){
        const travel=Math.max(...arm.map(t=>a.fromArray(t.values,i*4-4).normalize().angleTo(b.fromArray(t.values,i*4).normalize())));
        energy.push(energy[i-1]+travel+.25);
      }
      for (const track of tracks) for(let i=1;i<11;i++) track.times[i]=times[11]*energy[i]/energy[11];
    }
    for (const t of arm) {
      if (t.name.endsWith('RightArm.quaternion')) continue;
      const a=new THREE.Quaternion(),b=a.clone(),q=a.clone();
      for (let pass=0;pass<3;pass++) {
        const prev=t.values.slice();
        for (let i=1;i<11;i++) {
          const u=(t.times[i]-t.times[i-1])/(t.times[i+1]-t.times[i-1]);
          a.fromArray(prev,i*4-4).normalize().slerp(b.fromArray(prev,i*4+4).normalize(),u);
          q.fromArray(prev,i*4).normalize().slerp(a,.45).toArray(t.values,i*4);
        }
      }
    }
    return clip;
  }
  for (const track of clip.tracks) {
    if (!track.name.endsWith('.quaternion')) continue;
    const {times,values}=track, last=times.length-1;
    const a=new THREE.Quaternion(), b=a.clone(), q=a.clone();
    if (clip.name==='run' && last>1) {
      const correction=b.fromArray(values,last*4).normalize().invert().multiply(a.fromArray(values).normalize());
      for (let i=last; i>0 && times[last]-times[i]<.16; i--) {
        const w=THREE.MathUtils.smoothstep(times[i],times[last]-.16,times[last]);
        a.fromArray(values,i*4).multiply(q.identity().slerp(correction,w)).normalize().toArray(values,i*4);
      }
    } else if (last>1 && (/(Left|Right)Hand\.quaternion$/i.test(track.name)
        || (clip.name==='punch_finish' && /ForeArm\.quaternion$/i.test(track.name)))) {
      for (let pass=0;pass<Math.min(10,Math.ceil(.15*last/clip.duration));pass++) {
        const prev=values.slice();
        for (let i=1;i<last;i++) {
          a.fromArray(prev,i*4-4).normalize();
          b.fromArray(prev,i*4+4).normalize();
          q.fromArray(prev,i*4).normalize();
          const speed=Math.max(q.angleTo(a)/(times[i]-times[i-1]),q.angleTo(b)/(times[i+1]-times[i]));
          const weight=/^(first|second)$/.test(clip.name)?THREE.MathUtils.smoothstep(speed,4,9)*.45:THREE.MathUtils.smoothstep(speed,12,24)*.5;
          if (weight) q.slerp(a.slerp(b,.5),weight).normalize().toArray(values,i*4);
        }
      }
    }
  }
  return clip;
}
