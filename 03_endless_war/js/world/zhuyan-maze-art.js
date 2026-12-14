import * as THREE from 'three';

const boneNames = r => {
  const out = new Map();
  r.traverse(o => { if (o.isBone) out.set(o.name,o); });
  return out;
};
const clipNames = ['idle','walk','roar','slash','hurt','fall'];
const halfTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI);

// Both ActorCore skeletons are supported, but their absolute joint rotations and
// scene facing differ. Transfer world-space rotation deltas around the target
// bind pose, then project them back through its actual parent hierarchy.
export function retargetZhuyan(donor, target) {
  const old = boneNames(donor.scene), next = boneNames(target.scene);
  if (old.size !== 57 || next.size !== 78) throw new Error('Unexpected Zhu Yan skeleton');
  const names = [...old.keys()].filter(n=>n!=='BoneRoot' && next.has(n));
  if (names.length!==56) throw new Error('Unexpected Zhu Yan joint map');
  const rot = q=>q.clone().normalize();
  const inverse = q=>q.clone().invert();
  const forScene = (scene) => {
    scene.updateMatrixWorld(true);
    const locals=new Map(), worlds=new Map();
    scene.traverse(o=>{locals.set(o,rot(o.quaternion));worlds.set(o,o.getWorldQuaternion(new THREE.Quaternion()).normalize());});
    return {locals,worlds};
  };
  const a=forScene(donor.scene), b=forScene(target.scene);
  const restDeltas=new Map(names.map(n=>[n,inverse(a.worlds.get(old.get(n))).multiply(inverse(halfTurn)).multiply(b.worlds.get(next.get(n)))]));
  return clipNames.map(name=>{
    const source=donor.animations.find(c=>c.name===name);
    if (!source || !(source.duration>0)) throw new Error('Missing verified donor clip: '+name);
    const curves=new Map(), timeSet=new Set([0,source.duration]);
    for(const track of source.tracks) {
      const k=track.name.match(/^(.+)\.quaternion$/)?.[1];
      if (!old.has(k)) continue;
      curves.set(old.get(k),track.createInterpolant());
      for (const t of track.times) timeSet.add(t);
    }
    if (curves.size!==old.size) throw new Error('Incomplete source rotations: '+name);
    const times=[...timeSet].sort((x,y)=>x-y);
    const values=new Map(names.map(n=>[n,[]]));
    for(const time of times) {
      const src=new Map(), dst=new Map(), desired=new Map();
      donor.scene.traverse(o=>{
        const q=curves.has(o)?new THREE.Quaternion().fromArray(curves.get(o).evaluate(time)).normalize():a.locals.get(o);
        src.set(o,(src.get(o.parent)??new THREE.Quaternion()).clone().multiply(q));
      });
      for(const n of names) desired.set(next.get(n),halfTurn.clone().multiply(src.get(old.get(n))).multiply(restDeltas.get(n)).normalize());
      target.scene.traverse(o=>{
        const parent=dst.get(o.parent)??new THREE.Quaternion();
        const d=desired.get(o);
        dst.set(o,d??parent.clone().multiply(b.locals.get(o)));
        if (!d) return;
        const out=values.get(o.name), q=inverse(parent).multiply(d).normalize();
        if (![q.x,q.y,q.z,q.w].every(Number.isFinite)) throw new Error('Invalid joint rotation');
        const i=out.length-4;
        const sign=i>=0&&q.dot(new THREE.Quaternion().fromArray(out,i))<0?-1:1;
        out.push(q.x*sign,q.y*sign,q.z*sign,q.w*sign);
      });
    }
    const tracks=names.map(n=>new THREE.QuaternionKeyframeTrack(n+'.quaternion',times,values.get(n)));
    return new THREE.AnimationClip(name,source.duration,tracks);
  });
}

function bounds(obj) {
  obj.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(obj,true);
  if (!Number.isFinite(box.min.y) || !Number.isFinite(box.max.y) || !(box.max.y-box.min.y>.001)) throw new Error('Invalid Zhu Yan skinned bounds');
  return box;
}

export function fitZhuyan(model, donor, legacyScale) {
  const old=bounds(donor), refHeight=(old.max.y-old.min.y)*legacyScale;
  // The native face points +Z, matching Foe.render(). Keep the staging
  // 180-degree correction in the donor rotation math, not on the new mesh.
  const fresh=bounds(model);
  model.scale.multiplyScalar(refHeight/(fresh.max.y-fresh.min.y));
  model.position.y+=old.min.y*legacyScale-bounds(model).min.y;
  model.userData.zhuyanRestY=model.position.y;
  model.userData.zhuyanRestHeight=refHeight;
  model.updateMatrixWorld(true);
}


// Measured at 21 evenly spaced phases using precise WebGL skinned bounds.
// Ratios of rest body height. Offset only the render object; the ActorCore
// root, Foe transform, horizontal drift and collision all remain untouched.
const footGuide = {"walk":[0.01755,0.0174,0.01581,0.02165,0.03047,0.03399,0.03369,0.03125,0.02594,0.01688,0.01731,0.01698,0.01485,0.02544,0.03178,0.03412,0.03333,0.03028,0.02413,0.01501,0.01752],"fall":[0.0,0.00186,0.0094,0.01857,0.02572,0.02866,0.03336,0.0425,0.04491,0.03089,-0.00218,-0.04828,-0.09464,-0.12142,-0.12361,-0.1299,-0.14837,-0.17098,-0.1933,-0.21052,-0.2175]};
export function groundZhuyan(model, clip, duration, time, dt, immediate=false) {
  const samples=footGuide[clip];
  let offset=0;
  if (samples && duration>0) {
    const f=THREE.MathUtils.clamp(time/duration,0,1)*(samples.length-1);
    const i=Math.floor(f);
    offset=THREE.MathUtils.lerp(samples[i],samples[Math.min(i+1,samples.length-1)],f-i)*model.userData.zhuyanRestHeight;
  }
  const y=model.userData.zhuyanRestY+offset;
  model.position.y=immediate ? y : THREE.MathUtils.damp(model.position.y,y,32,dt);
}
