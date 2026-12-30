import { useFittedRig } from './rig-policy.js';
import * as THREE from 'three';
import { bind4 } from './hero-bind4.js';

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
export const releasedMotion = typeof location !== 'undefined' && new URLSearchParams(location.search).get('auditMotion') !== '0';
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

// EW-AUDIT.3.3. Bind-space components of the approved meshes. Restrict the
// flood fill to the lower body so it cannot travel to the hands via shoulders.
// Accessory roots are from these specific GLBs; never apply to another revision.
const skinRegions = {
  weiyan: [7160, 1, .56, [0]],
  yueli: [22048, 2, .13, [237, 435, 6200, 7288, 901, 16944, 16268]],
  hailan: [21906, 2, .13, [0, 1920, 1926, 1884, 531, 8826, 705, 6514, 8670, 903]],
  shipo: [9733, 1, 2, []],
};
const adjusted = new WeakMap();
function releasedSkin(model,id) {
  const spec=skinRegions[id];
  if(!spec)return;
  const [count,axis,cut,seeds]=spec;
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const src=mesh.geometry, bones=mesh.skeleton.bones;
    const {position:pos,skinIndex:ix,skinWeight:wt}=src.attributes;
    if(!src.index || pos.count!==count || bones.length!==65)return;
    if(adjusted.has(src)){mesh.geometry=adjusted.get(src);return;}
    // Same bind position may have multiple UVs. Use a shared neighbourhood
    // without welding vertices, changing normals or touching the asset cache.
    const at=new Map(),ids=[],adj=new Map();
    const geo=src.clone(),index=geo.attributes.skinIndex,weight=geo.attributes.skinWeight;
    const p=new THREE.Vector3();
    for(let i=0;i<count;i++){
      p.fromBufferAttribute(pos,i);
      const key=p.x+','+p.y+','+p.z;
      if(!at.has(key)){at.set(key,i);adj.set(i,new Set());}
      ids.push(at.get(key));
    }
    const tris=src.index.array;
    for(let t=0;t<tris.length;t+=3){
      const a=ids[tris[t]],b=ids[tris[t+1]],c=ids[tris[t+2]];
      if(Math.max(pos.getComponent(a,axis),pos.getComponent(b,axis),pos.getComponent(c,axis))>cut && id!=='weiyan')continue;
      adj.get(a).add(b).add(c);
      adj.get(b).add(a).add(c);
      adj.get(c).add(a).add(b);
    }
    const region=new Set(seeds.map(i=>ids[i]));
    for(const v of region) for(const n of adj.get(v))if(pos.getComponent(n,axis)<=cut)region.add(n);
    const distal=bones.map(b=>/(Hand|Arm)/.test(b.name));
    const head=bones.map(b=>/Head/.test(b.name));
    for(let i=0;i<count;i++){
      const v=ids[i], edits=new Map();
      if(id==='shipo' || (id==='weiyan' && pos.getY(v)>.56)){
        // Soften the abrupt 100% head → deltoid step along the collar only.
        const collar=id==='shipo';
        if(collar ? pos.getY(v)<1.53 || pos.getY(v)>1.81 || Math.abs(pos.getX(v))>.37 : pos.getY(v)>.72 || Math.abs(pos.getX(v))>.135)continue;
        const ring=adj.get(v);
        const groups=collar?head:distal;
        if(![...ring].some(n=>groups[ix.getX(n)]!==groups[ix.getX(v)]))continue;
        for(const n of [v,...ring])for(let k=0;k<4;k++){
          const j=ix.getComponent(n,k);
          edits.set(j,(edits.get(j)||0)+wt.getComponent(n,k)*(n===v?2:1));
        }
      } else {
        if(!region.has(v))continue;
        let removed=false;
        for(let k=0;k<4;k++){
          const j=ix.getComponent(i,k),w=wt.getComponent(i,k);
          if(w && distal[j])removed=true;
          else if(w)edits.set(j,w);
        }
        if(!removed)continue;
      }
      const top=[...edits].sort((a,b)=>b[1]-a[1]).slice(0,4);
      const sum=top.reduce((s,e)=>s+e[1],0);
      if(!sum)continue;
      for(let k=0;k<4;k++){
        index.setComponent(i,k,top[k]?.[0]||0);
        weight.setComponent(i,k,(top[k]?.[1]||0)/sum);
      }
    }
    adjusted.set(src,geo);
    mesh.geometry=geo;
  });
}

// EW-AUDIT.3.4. Fit the released weights offline across real game poses.
// Guard the vertex order; clone only once, never mutate the shared r31 mesh.
const fitted = new WeakMap();
export function repairHeroSkin(model,id) {
  releasedSkin(model,id);
  if(!useFittedRig())return;
  const spec=bind4[id];
  if(!spec)return;
  const [count,hash,records]=spec;
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh || mesh.skeleton.bones.length!==65)return;
    const src=mesh.geometry, pos=src.attributes.position;
    if(pos.count!==count)return;
    if(fitted.has(src)){mesh.geometry=fitted.get(src);return;}
    let h=2166136261;
    const positions=Float32Array.from(pos.array,x=>x||0);
    for(const byte of new Uint8Array(positions.buffer))h=Math.imul(h^byte,16777619);
    if((h>>>0)!==hash)return;
    const geo=src.clone(), {skinWeight:w,skinIndex:ix}=geo.attributes;
    const data=new DataView(Uint8Array.from(atob(records),c=>c.charCodeAt(0)).buffer);
    for(let offset=0;offset<data.byteLength;offset+=14){
      const i=data.getUint16(offset,true);
      let sum=0;
      for(let k=0;k<4;k++)sum+=data.getUint16(offset+6+2*k,true);
      for(let k=0;k<4;k++){
        ix.setComponent(i,k,data.getUint8(offset+2+k));
        w.setComponent(i,k,data.getUint16(offset+6+2*k,true)/sum);
      }
    }
    fitted.set(src,geo);
    mesh.geometry=geo;
  });
}

// EW-AUDIT.3.8B. Bake a low directional step and a right-leg sweep once
// per preview rig. Keep the existing lengths, ankle orientation and root.
// Limit yaw on the rendered child only. Give the shield and spear extra
// time to travel while preserving the simulation's original contact frames.
const profiles={
  weiyan:  {turn:18,hit:.072,enter:.092},
  shenting:{turn:16,hit:.089,enter:.105},
  baizhi:  {turn:19,hit:.086,enter:.098},
  yueli:   {turn:16,hit:.090,enter:.110},
  hailan:  {turn:19,hit:.083,enter:.116},
  shipo:   {turn:15,hit:.096,enter:.115},
};
export function battleProfile(id){
  const flags=new URLSearchParams(globalThis.location?.search);
  return flags.get('look')==='film' && flags.get('battle')==='1' ? profiles[id] : null;
}
export function battleMoves(hero,model,limbSolver){
  if(hero.id!=='weiyan'||!battleProfile(hero.id))return [];
  const bones=new Map();
  model.traverse(b=>{if(b.isBone)bones.set(b.name.replace(/^mixamorig:?/i,''),b);});
  const hips=bones.get('Hips'),chest=bones.get('Spine2'),spine=bones.get('Spine1');
  const chains=names=>['Left','Right'].map(side=>names.map(k=>bones.get(side+k)));
  const legs=chains(['UpLeg','Leg','Foot']),arms=chains(['Arm','ForeArm','Hand']);
  const keys=[hips,chest,spine,...legs.flat(),...arms.flat()];
  if(!keys.every(Boolean))return [];
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  const quat=()=>new THREE.Quaternion(), root=model.getWorldQuaternion(quat());
  const {solve,pos}=limbSolver(model,root);
  const rest=hips.position.clone(),bind=keys.map(b=>b.quaternion.clone());
  const sole=legs.map(l=>l[2].getWorldQuaternion(quat()));
  const ground=legs.map(l=>pos(l[2]));
  const rotate=(bone,yaw,pitch)=>{
    const q=bone.parent.getWorldQuaternion(quat()).invert().multiply(root);
    const delta=quat().setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));
    bone.quaternion.premultiply(q.clone().multiply(delta).multiply(q.invert()));
    bone.updateWorldMatrix(false,true);
  };
  const reset=()=>{
    keys.forEach((b,i)=>b.quaternion.copy(bind[i]));
    hips.position.copy(rest);
    model.updateWorldMatrix(true,true);
  };
  function bake(kick){
    const time=Array.from({length:33},(_,i)=>i/32), xyz=[], samples=keys.map(()=>[]);
    for(const t of time){
      reset();
      const step=(a,b)=>THREE.MathUtils.smoothstep(t,a,b);
      const load=step(0,.27)*(1-step(.31,.64));
      const push=step(.16,.51)*(1-step(.57,.97));
      const lift=step(.04,.39)*(1-step(.63,.98));
      const sweep=step(.23,.76);
      const delta=kick ? vec(.105*lift,-.042-.043*load,-.045*lift) :
        vec(-.035*load,-.045-.113*lift,.083*push);
      hips.position.add(hips.parent.worldToLocal(model.localToWorld(delta))
        .sub(hips.parent.worldToLocal(model.localToWorld(vec(0,0,0)))));
      rotate(hips,kick ? -.26*load+.51*push : -.20*push,0);
      rotate(spine,kick ? .25*load-.36*push : .22*push,kick ? -.17*push : .27*lift);
      rotate(chest,kick ? -.22*push : .14*lift,kick ? -.10*push : .16*lift);
      for(let i=0;i<2;i++){
        const side=i?-1:1, foot=legs[i][2];
        const target=ground[i].clone(), pole=vec(.26*side,0,1);
        if(kick&&i){
          // Chamber to the outside, extend through the arc, then retract.
          target.add(vec((-.23+.54*sweep)*lift,.58*lift+.065*push,.31*lift+.49*push));
          pole.set(-.26-.48*lift,.78*lift,1-.80*lift);
        }else if(!kick){
          target.add(vec(0,i?.067*load:.065*push,side*(.16*push-.085*load)));
        }
        solve(legs[i],target,pole);
        foot.quaternion.copy(foot.parent.getWorldQuaternion(quat()).invert().multiply(sole[i]));
        if(kick&&i)rotate(foot,-.26*lift,.34*lift);
        // Keep bent elbows in guard while the leading arm counterbalances.
        rotate(arms[i][0],side*(kick?.30*push:.12*lift),side*(kick?.16*load:.31*push));
        rotate(arms[i][1],side*.12*lift,-.18*lift);
      }
      xyz.push(...hips.position.toArray());
      keys.forEach((b,i)=>samples[i].push(...b.quaternion.toArray()));
    }
    reset();
    const tracks=keys.map((b,i)=>new THREE.QuaternionKeyframeTrack(b.name+'.quaternion',time,samples[i]));
    tracks.push(new THREE.VectorKeyframeTrack(hips.name+'.position',time,xyz));
    return new THREE.AnimationClip(kick?'flame_roundhouse':'flame_step',1,tracks);
  }
  return [bake(false),bake(true)];
}

// These curves are private to the preview. Preserve all original clip
// names and timing for the shield sockets, sea cast and foot alignment.
const arcs={
  weiyan:/^(punch_.*|flame_.*|chop)$/,
  shenting:/^(side_step|spear_thrust|spear_drive|chop|link_cast)$/,
  baizhi:/^(side_step|fox_.*|link_cast|shoot)$/,
  yueli:/^(side_step|first|second|fan|night_veil|day_shield)$/,
  hailan:/^(side_step|shoot|tide_cast|tide_glide)$/,
  shipo:/^(punch_.*|roll|quake|guard_bash|invoke)$/,
};
export function battleArcs(id,clips){
  const copies=new Map();
  for(const [name,original] of clips){
    if(!arcs[id]?.test(name))continue;
    const clip=original.clone();
    for(const track of clip.tracks){
      if(!/(Arm|Hand|Foot|Leg)\.quaternion$/.test(track.name))continue;
      const q=new THREE.Quaternion(),a=q.clone(),b=q.clone();
      const {times,values}=track;
      const passes=name==='side_step'?6:4;
      for(let pass=0;pass<passes;pass++){
        const source=values.slice();
        for(let i=1;i<times.length-1;i++){
          const fraction=(times[i]-times[i-1])/(times[i+1]-times[i-1]);
          if(!Number.isFinite(fraction))continue;
          q.fromArray(source,i*4).normalize();
          a.fromArray(source,i*4-4).normalize();
          b.fromArray(source,i*4+4).normalize();
          q.slerp(a.slerp(b,fraction),.52).normalize().toArray(values,i*4);
        }
      }
    }
    copies.set(name,clip);
  }
  return copies;
}

// When returning from an interrupted action prefer the stride whose knees
// and upper legs already match, instead of always restarting on the same foot.
export function strideStart(a,clip){
  const cache=a.strideKeys??=new Map();
  if(!cache.has(clip)){
    const keys=[];
    for(const track of clip.tracks){
      if(!/(Right|Left)(UpLeg|Leg)\.quaternion$/.test(track.name))continue;
      const bone=a.model.getObjectByName(track.name.split('.')[0]);
      if(bone)keys.push({bone,curve:track.createInterpolant()});
    }
    cache.set(clip,keys);
  }
  let best=Infinity,phase=0;
  const sample=new THREE.Quaternion();
  for(let i=0;i<16;i++){
    const t=clip.duration*i/16;
    let score=0;
    for(const {bone,curve} of cache.get(clip)){
      sample.fromArray(curve.evaluate(t)).normalize();
      score+=1-Math.abs(bone.quaternion.dot(sample));
    }
    if(score<best){best=score;phase=t;}
  }
  return phase;
}

// The Party root remains authoritative for targeting, FX and hit tests.
// Limit only the model's visible heading, along the shortest arc.
export function battleHeading(a,hero,party,dt){
  if(!a.profile)return;
  a.battle=/^(?:[1-5]-[12]|6-1)$/.test(party.g.stage?.id)&&!party.g.reduceMotion;
  if(!a.battle||!a.on){
    if(a.baseFacing)a.model.quaternion.copy(a.baseFacing);
    a.heading=null;return;
  }
  const yaw=hero.mesh.rotation.y;
  a.baseFacing??=a.model.quaternion.clone();
  a.heading??=yaw;
  const delta=Math.atan2(Math.sin(yaw-a.heading),Math.cos(yaw-a.heading));
  const limit=a.profile.turn*dt;
  a.heading+=THREE.MathUtils.clamp(delta,-limit,limit);
  a.model.quaternion.copy(a.baseFacing);
  a.model.rotateY(a.heading-yaw);
}
