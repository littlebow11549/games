import * as T from '../vendor/three/three.module.min.js';

// Work in world space: the stride of a scaled boss and the outside foot in a
// corner both travel farther. Keep the original upper-body and combat clips.
const v = () => new T.Vector3();
const q = () => new T.Quaternion();
const unit = n => Math.max(0,Math.min(1,n));
const smooth = n => n*n*(3-2*n);

// A dragon's claws are skinned across both ends of a single rigid limb.
// Pin a real near-floor vertex in addition to solving its ankle. All clones
// reuse the bind-pose vertex index from their shared geometry.
const clawPoints = new WeakMap();
function bindClaw(mesh,leg) {
  const geometry=mesh.geometry;
  let cache=clawPoints.get(geometry);
  if (!cache) {cache=new Map();clawPoints.set(geometry,cache);}
  const footIndex=mesh.skeleton.bones.indexOf(leg.foot);
  if (footIndex<0) return;
  if (!cache.has(footIndex)) {
    const topIndex=mesh.skeleton.bones.indexOf(leg.top);
    const indices=geometry.attributes.skinIndex, weights=geometry.attributes.skinWeight;
    const point=v(), candidates=[];
    let lowest=Infinity;
    for (let i=0;i<indices.count;i++) {
      let weight=0,footWeight=0;
      for (let j=0;j<4;j++) {
        const index=indices.getComponent(i,j);
        if (index===footIndex) footWeight+=weights.getComponent(i,j);
        if (index===topIndex || index===footIndex) weight+=weights.getComponent(i,j);
      }
      if (weight<.65 || footWeight<.4) continue;
      mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld);
      lowest=Math.min(lowest,point.y);
      candidates.push({index:i,weight,point:point.clone()});
    }
    const sole=candidates.filter(s=>s.point.y<lowest+leg.length*.05);
    const center=v();
    for (const s of sole) center.add(s.point);
    center.divideScalar(sole.length || 1);
    let nearest=null;
    for (const s of sole) if (!nearest || s.point.distanceToSquared(center)<nearest.point.distanceToSquared(center)) nearest=s;
    cache.set(footIndex,nearest && {index:nearest.index,weight:nearest.weight});
  }
  const point=cache.get(footIndex);
  if (point) leg.claw={...point,mesh,planted:false,lock:v(),offset:v(),swing:v()};
}

export function createEnemyFooting(root, model, kind) {
  const bone = name => model.getObjectByName(name);
  const hips = bone('Hips') || bone('mixamorigHips') || bone('Body');
  if (!hips) return null; // Coil / serpentine rigs keep their authored slither.
  const legs = [];
  for (const [j,side] of ['L','R'].entries()) {
    const prefix = 'mixamorig'+(j ? 'Right' : 'Left');
    const add = (top,mid,foot,offset) => {
      if (!top || !foot) return;
      const anchor = root.worldToLocal(foot.getWorldPosition(v()));
      const a = top.getWorldPosition(v()), b = (mid || foot).getWorldPosition(v());
      const upper = a.distanceTo(b), lower = mid ? b.distanceTo(foot.getWorldPosition(v())) : 0;
      legs.push({top,mid,foot,offset,anchor,upper,lower,side:j ? -1 : 1,
        sole:root.getWorldQuaternion(q()).invert().multiply(foot.getWorldQuaternion(q())),
        length:upper+lower, goal:v(), last:v(),lastQ:q(),start:v(),startQ:q(),goalQ:q(),lock:v(), lockYaw:q(),hasLock:false, planted:false});
    };
    if (bone(side+'_FrontPaw')) {
      add(bone(side+'_FrontLeg'),null,bone(side+'_FrontPaw'),j*.5);
      add(bone(side+'_HindLeg'),null,bone(side+'_HindPaw'),(1-j)*.5);
    } else {
      add(bone(side+'_Thigh') || bone(prefix+'UpLeg') || bone(side+'_Leg'),
        bone(side+'_Shin') || bone(prefix+'Leg'),bone(side+'_Foot') || bone(prefix+'Foot'),j*.5);
    }
  }
  if (!legs.length) return null;
  if (kind==='ganqiaoFull') root.updateMatrixWorld(true); // refresh the cloned skin's bind inverse at its gameplay scale
  if (legs.length===4) model.traverse(mesh=>{
    if (mesh.isSkinnedMesh) for (const l of legs) bindClaw(mesh,l);
  });
  // This rig has four rigid limbs. Track their actual sole positions through
  // the short stationary ticks that naturally occur at pursuit range.
  const dragon = kind==='ganqiaoFull' && legs.length===4 && legs.every(l=>l.claw);
  if (dragon) for (const l of legs) {
    const {mesh,index}=l.claw;
    l.claw.bind=root.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(index,v())));
    l.claw.target=v();
    l.claw.takeoff=v();
  }
  const length = legs.reduce((sum,leg)=>sum+leg.length,0)/legs.length;
  const stance = legs.length===4 ? .41 : .44;
  const stride = length*(legs[0].mid ? 3.0 : 2.18);
  const radius = Math.max(...legs.map(l=>Math.hypot(l.anchor.x,l.anchor.z)));
  const joints = [hips,...legs.flatMap(l=>[l.top,...(l.mid?[l.mid]:[]),l.foot])].map(b=>({
    b, restP:b.position.clone(),restQ:b.quaternion.clone(),p:v(),rot:q(),
    lastP:b.position.clone(),lastQ:b.quaternion.clone(),exitP:v(),exitQ:q(),
  }));
  const position=v(),rotation=q(),forward=v(),right=v(),previousRoot=v();
  const a=v(),b=v(),c=v(),d=v(),e=v(),goalKnee=v(),axis=v();
  const parentQ=q(),turn=q(),targetQ=q();
  let modified=false, started=false, handoff=0, elapsed=0, entry=0, yaw=0, speed=0, backwards=false;

  let stillTime=0;

  function restore() {
    if (!modified) return;
    for (const j of joints) {j.b.position.copy(j.p);j.b.quaternion.copy(j.rot);}
    modified=false;
  }
  function release() {
    restore();
    started=false;handoff=0;rig.transitioning=false;
    for (const leg of legs) {leg.planted=false;leg.hasLock=false;if(leg.claw)leg.claw.planted=false;}
  }
  function interrupt(duration=.16) {
    if (!started) return;
    started=false;handoff=duration;elapsed=0;rig.transitioning=true;
    for (const l of legs) {
      l.start.copy(l.last);l.startQ.copy(l.lastQ);
      l.delay=l.planted ? .045 : 0;
    }
    for (const j of joints) {
      j.exitP.copy(j.lastP);j.exitQ.copy(j.lastQ);
    }
  }
  function select(mode,worldSpeed) {
    if (mode==='idle' || worldSpeed<.015) {
      if (dragon && started) speed=0;
      else interrupt(.23);
      return;
    }
    speed=worldSpeed;
    if (!started || backwards!==(mode==='backstep')) {
      root.getWorldPosition(previousRoot);root.getWorldQuaternion(rotation);
      started=true;handoff=0;rig.transitioning=false;entry=0;yaw=root.rotation.y;
      rig.phase=stance/2;stillTime=0;
      for (const l of legs) {
        l.foot.getWorldPosition(l.start);l.foot.getWorldQuaternion(l.startQ);
        l.last.copy(l.start);l.lastQ.copy(l.startQ);l.lock.copy(l.start);
        l.planted=(rig.phase+l.offset)%1<stance;l.hasLock=true;l.entering=true;l.lockYaw.copy(rotation);
        if (dragon) {
          const claw=l.claw;
          claw.mesh.localToWorld(claw.mesh.getVertexPosition(claw.index,claw.target));
          claw.takeoff.copy(claw.target);
          claw.target.y=root.position.y+claw.bind.y*root.scale.y;
        }
      }
    }
    backwards=mode==='backstep';
  }
  function aim(joint,child,point) {
    joint.getWorldPosition(a);
    child.getWorldPosition(b).sub(a).normalize();
    c.copy(point).sub(a).normalize();
    turn.setFromUnitVectors(b,c);
    joint.parent.getWorldQuaternion(parentQ);
    joint.quaternion.premultiply(targetQ.copy(parentQ).invert().multiply(turn).multiply(parentQ)).normalize();
  }
  function update(dt) {
    if ((!started && !handoff) || dt<=0) return;
    restore();
    // A culled crowd member may have travelled for many frames without an IK
    // tick. Resume from its current pose instead of reaching for an old anchor.
    if (root.getWorldPosition(position).distanceToSquared(previousRoot)>(length*root.scale.x*1.6)**2) {
      const resume=started;
      release();
      if (!resume) return;
      select(backwards?'backstep':'run',speed);
    }
    if (handoff && elapsed>=handoff) {release();return;}
    if (handoff) for (const l of legs) {
      const u=unit((elapsed-l.delay)/(handoff-l.delay)), blend=smooth(u);
      // Land the airborne foot first. The supporting foot holds its world
      // position through the attack anticipation, then steps into the authored pose.
      l.foot.getWorldPosition(l.goal);
      const gap=l.goal.distanceTo(l.start);
      l.goal.lerp(l.start,1-blend);
      l.goal.y+=Math.min(gap*.17,l.length*root.scale.x*.13)*Math.sin(Math.PI*u)**2;
      l.foot.getWorldQuaternion(l.goalQ).slerp(l.startQ,1-blend);
      l.planted=!u && l.delay>0;
    }
    root.getWorldQuaternion(rotation);
    const scale=root.getWorldScale(a).x;
    if (scale<.01) {release();return;}
    const dyaw=Math.atan2(Math.sin(root.rotation.y-yaw),Math.cos(root.rotation.y-yaw));
    yaw=root.rotation.y;
    forward.set(position.x-previousRoot.x,0,position.z-previousRoot.z);
    const travel=forward.length();
    stillTime=travel<.00001 && speed===0 ? stillTime+dt : 0;
    if (travel>.001) forward.multiplyScalar(1/travel);
    else forward.set(0,0,backwards ? -1 : 1).applyQuaternion(rotation);
    previousRoot.copy(position);
    right.set(1,0,0).applyQuaternion(rotation);
    if (started) rig.phase=(rig.phase+((dragon ? travel : speed*dt)+Math.abs(dyaw)*radius*scale)/(stride*scale))%1;
    for (const j of joints) {
      j.p.copy(j.b.position);j.rot.copy(j.b.quaternion);
      if (handoff) {
        const alpha=smooth(unit(elapsed/handoff));
        j.b.position.lerp(j.exitP,1-alpha);
        j.b.quaternion.slerp(j.exitQ,1-alpha);
      } else {
        j.b.position.copy(j.restP);
        if (j.b!==hips) j.b.quaternion.copy(j.restQ);
        else if (!legs[0].mid) j.b.quaternion.slerp(j.restQ,.70);
      }
    }
    modified=true;
    if (started) for (const l of legs) {
      const p=(rig.phase+l.offset)%1, localStep=stride*scale;
      l.goal.copy(l.anchor).applyMatrix4(root.matrixWorld);
      if (p<stance) {
        if (!l.planted) {
          l.lock.copy(l.goal).addScaledVector(forward,localStep*(stance/2-p));
          l.lockYaw.copy(rotation);l.hasLock=true;l.entering=false;
        }
        l.goal.copy(l.lock);l.planted=true;
      } else {
        const u=(p-stance)/(1-stance);
        l.goal.addScaledVector(forward,localStep*stance*(smooth(u)-.5));
        // Release from the real planted point rather than popping to the new
        // facing on the first frame of a turn.
        if (l.planted) l.lock.copy(l.last);
        if (l.hasLock) l.goal.lerp(l.lock,(1-u)**4);
        l.goal.y+=l.length*scale*(l.mid ? .32 : .18)*Math.sin(Math.PI*u)**2;
        l.planted=false;
      }
      l.goalQ.copy(l.planted ? l.lockYaw : rotation).multiply(l.sole);
      if (entry<.11 && l.entering) {
        const blend=smooth(entry/.11);
        l.goal.lerp(l.start,1-blend);l.goalQ.slerp(l.startQ,1-blend);
      }
    }
    // A lowered pelvis keeps the knees bent even at the end of the stance.
    let sink=0;
    for (const l of legs) {
      const delta=l.top.getWorldPosition(a).sub(l.goal);
      const reach=l.length*scale*.992;
      sink=Math.max(sink,delta.y-Math.sqrt(Math.max(0,reach**2-delta.x**2-delta.z**2)));
    }
    hips.getWorldPosition(d);
    if (started) d.y-=Math.min(length*scale*(legs[0].mid ? .38 : .14),sink);
    hips.position.copy(hips.parent.worldToLocal(d));
    for (const l of legs) {
      const origin=l.top.getWorldPosition(d);
      e.copy(l.goal).sub(origin);
      const span=e.length(), dir=e.normalize();
      if (l.mid) {
        const reach=Math.max(Math.abs(l.upper-l.lower)*scale+1e-6,Math.min(l.length*scale*.999,span));
        const along=((l.upper*scale)**2-(l.lower*scale)**2+reach**2)/(2*reach);
        axis.set(0,0,1).applyQuaternion(rotation).addScaledVector(right,l.side*.12);
        axis.addScaledVector(dir,-axis.dot(dir)).normalize();
        goalKnee.copy(origin).addScaledVector(dir,along).addScaledVector(axis,Math.sqrt(Math.max(0,(l.upper*scale)**2-along**2)));
        aim(l.top,l.mid,goalKnee);
        aim(l.mid,l.foot,l.goal);
      } else {
        // These source rigs have a rigid shin directly under the belly, no knee.
        // Articulate at its mount without scaling or bending the paw mesh.
        goalKnee.copy(l.goal).addScaledVector(dir,-l.upper*scale).sub(origin).clampLength(0,l.length*scale*.34).add(origin);
        l.top.position.copy(l.top.parent.worldToLocal(goalKnee));
        aim(l.top,l.foot,l.goal);
      }
      l.foot.parent.getWorldQuaternion(parentQ);
      l.foot.quaternion.copy(parentQ.invert().multiply(l.goalQ)).normalize();
      const claw=l.claw;
      if (started && claw) {
        l.foot.updateWorldMatrix(true,false);
        const point=claw.mesh.getVertexPosition(claw.index,a).applyMatrix4(claw.mesh.matrixWorld);
        if (dragon) {
          const ground=position.y+claw.bind.y*scale;
          if (stillTime>dt*1.5) {
            // Finish only the vertical part of the last step. Asking the
            // idle clip for a new horizontal position would drag the paw.
            claw.target.y=Math.max(ground,claw.target.y-dt*l.length*scale*12);
            if (claw.target.y<=ground+.00001) l.planted=true;
            claw.takeoff.copy(claw.target);
          } else if (!stillTime) {
            const p=(rig.phase+l.offset)%1;
            if (p<stance) {
              if (!claw.planted) {
                claw.target.copy(claw.bind).applyMatrix4(root.matrixWorld)
                  .addScaledVector(forward,stride*scale*(stance/2-p));
              }
              claw.target.y=ground;
            } else {
              if (claw.planted) claw.takeoff.copy(claw.target);
              const u=(p-stance)/(1-stance);
              // Predict the next contact from the moving root; the foot
              // leaves and arrives at zero horizontal velocity.
              claw.target.copy(claw.bind).applyMatrix4(root.matrixWorld)
                .addScaledVector(forward,stride*scale*(1-p+stance/2))
                .lerp(claw.takeoff,1-smooth(u));
              claw.target.y=ground+l.length*scale*.22*Math.sin(Math.PI*u)**2;
            }
          }
          claw.offset.copy(claw.target).sub(point).multiplyScalar(1/claw.weight).clampLength(0,l.length*scale*.7);
        } else if (l.planted) {
          if (!claw.planted) claw.lock.copy(point);
          claw.offset.copy(claw.lock).sub(point).multiplyScalar(1/claw.weight).clampLength(0,l.length*scale*.13);
        } else {
          const u=unit((((rig.phase+l.offset)%1)-stance)/(1-stance));
          if (claw.planted) claw.swing.copy(claw.offset);
          claw.offset.copy(claw.swing).multiplyScalar(1-smooth(u));
        }
        claw.planted=l.planted;
        l.top.getWorldPosition(d).add(claw.offset);
        l.top.position.copy(l.top.parent.worldToLocal(d));
      }
      l.foot.getWorldPosition(l.last);
      l.foot.getWorldQuaternion(l.lastQ);
    }
    for (const j of joints) {j.lastP.copy(j.b.position);j.lastQ.copy(j.b.quaternion);}
    if (handoff) elapsed+=dt;
    else entry+=dt;
  }
  const rig={legs,stance,stride,phase:0,transitioning:false,restore,release,interrupt,select,update,
    get briefStop(){return dragon && started && stillTime<.05;},
  };
  return rig;
}
