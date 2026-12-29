import { stateBridge } from './pose-transition.js';
import { auditMotion } from './hero-pose.js';
// AR-052 maze rig. Poses are offsets from the native bind pose, in the
// creature's coordinate system (+Z towards its target). AI owns the root.
import { Euler, Quaternion } from 'three';

const ramp = (x, a, b) => {
  const u = Math.max(0, Math.min(1, (x-a)/(b-a)));
  return u*u*(3-2*u);
};
const wave = Math.sin;
// Upper pair and crown listen first. On the second bell the left bank
// answers, then the last three unfurl to the right for the final chorus.
const order = [0,1,5,2,6,3,7,4,8];

export function createXiangliuMotion(model,candidate=auditMotion) {
  const nodes = new Map();
  model.updateMatrixWorld(true);
  model.traverse(node => { if (node.isBone) nodes.set(node.name,node); });
  const angles = new Euler(), delta = new Quaternion();
  function joint(name) {
    const bone = nodes.get(name);
    if (!bone) return null;
    const basis = bone.getWorldQuaternion(new Quaternion());
    const parent = bone.quaternion.clone().multiply(basis.clone().invert());
    return { bone, rest:bone.position.clone(), scale:bone.scale.clone(),
      turn(x,y,z) {
        delta.setFromEuler(angles.set(x,y,z,'YXZ'));
        bone.quaternion.copy(parent).multiply(delta).multiply(basis);
      }
    };
  }
  const body = joint('body'), tail = joint('tail_coil');
  const chains = order.map((id, rank) => {
    const n = String(id+1).padStart(2,'0');
    return {
      base:joint('neck_'+n+'_01'), mid:joint('neck_'+n+'_02'),
      end:joint('neck_'+n+'_03'), face:joint('head_'+n),
      rank, side:id===0 ? 0 : id<5 ? -1 : 1, row:Math.ceil(rank/2),
      offset:1.67*rank, awake:0
    };
  });
  if (!body || !tail || chains.some(c=>!c.base||!c.mid||!c.end||!c.face)) return null;

  const bridge=candidate?stateBridge(model):null;
  let clock=0, glide=0, injury=0, sink=0, hit=false, first=true, opacity=1;
  const materials=new Set();
  model.traverse(o=>{ if(o.isMesh) for(const m of [o.material].flat()) materials.add(m); });
  // One mesh, one pass. Fade the skin only where it would obscure the player.
  for(const m of materials) { m.transparent=true; m.depthWrite=true; }

  return function pose(f,dt,moving,behind,reduced) {
    bridge?.enter(f.down?'down':f.flash>0?'hit':/^(windup|multi|recover)$/.test(f.state)?f.atk.id:'free');
    const count=f.def.phases[f.phase].heads;
    if (first) opacity=behind ? .36 : 1;
    opacity+=((behind ? .36 : 1)-opacity)*(1-Math.exp(-26*dt));
    for(const m of materials) m.opacity=opacity;
    const travel=moving && f.state==='chase' && !f.down;
    glide+=((travel?1:0)-glide)*(1-Math.exp(-9*dt));
    clock+=dt*(1+glide*.75);
    if (f.flash>0 && !hit) injury=1;
    hit=f.flash>0;
    injury=Math.max(0,injury-dt*4.5);
    sink=f.down ? Math.min(1,sink+dt/0.79) : 0;
    const fall=ramp(sink,0,.94), recoil=injury*injury;
    const amount=reduced ? .32 : 1;
    const winding=f.state==='windup', multi=f.state==='multi', returning=f.state==='recover';
    const move=winding||multi||returning ? f.atk.id : '';
    const progress=winding ? 1-f.t/f.w : 1;
    const elapsed=returning ? f.atk.recover-f.t : 0;
    const load=winding ? ramp(progress,0,.77) : 0;
    // Lead the strike into the last instant of the warning. Recovery starts
    // on the *actual* damage tick, including the last tick of a multi-hit.
    const release=winding ? ramp(progress,.84,1) : returning ? 1-ramp(elapsed,.05,.46) : 0;
    const charge=load*(1-release);
    const slam=move==='xiangliu_headstrike', breath=move==='xiangliu_miasma';
    const sweep=move==='xiangliu_tail', bite=move==='xiangliu_bites', wail=move==='xiangliu_wail';
    const sweepArc=sweep ? -.69*charge+.83*release : 0;
    const heave=wail ? -.20*charge+.19*release : 0;
    const rise=wave(clock*2.3);
    const swim=wave(clock*4.1)*glide;
    const lean=amount*(.028*rise+.14*swim+.4*sweepArc);
    const pitch=amount*(.026*rise+.1*glide-.13*recoil-heave+
      (slam||breath ? -.14*charge+.25*release : 0))+.42*fall;
    body.turn(pitch,lean,-.08*swim*amount+.13*fall);
    body.bone.position.copy(body.rest);
    body.bone.position.y+=amount*(.006*rise-.017*glide)-.056*fall;
    body.bone.position.z+=amount*((slam ? .082*release : 0)-.024*recoil);
    // The coil sits on the floor. Counter the torso pitch so it can
    // sweep around the spine without lifting the tail out of the pool.
    tail.turn(-pitch,amount*(.11*wave(clock*1.6-1.1)-.37*swim+sweepArc)-lean,
      .08*swim*amount-.13*fall);
    tail.bone.position.copy(tail.rest);
    tail.bone.position.y-=body.bone.position.y-body.rest.y;
    tail.bone.position.x+=amount*(.037*swim+.072*sweepArc);

    for(const c of chains) {
      const {rank,side,row,offset,base,mid,end,face}=c;
      const awake=rank<count ? 1 : 0;
      c.awake=first ? awake : c.awake+Math.sign(awake-c.awake)*Math.min(dt*1.8,Math.abs(awake-c.awake));
      const fold=1-ramp(c.awake,0,1);
      // Dormant chains curl back into the plated chest. Moving each first
      // joint to its socket keeps the hair and face inside the silhouette.
      base.bone.scale.copy(base.scale).multiplyScalar(1-.87*fold);
      base.bone.position.copy(base.rest);
      base.bone.position.x+=(side*.007-base.rest.x)*fold;
      base.bone.position.z+=(.026-base.rest.z)*fold;
      const ripple=wave(clock*2.07-offset);
      const drift=wave(clock*1.64+offset);
      const listen=ramp(wave(clock*.98+offset),.48,1);
      const tuck=ramp(sink,.047*row,.69+.067*row);
      let rear=0, thrust=0, spread=0, look=0;
      if(slam) {
        rear=charge*(rank===0 ? .61 : .17);
        thrust=(rank===0 ? .95 : rank<=2 ? .50 : .23)*release;
        spread=.14*charge;
      } else if(breath) {
        rear=.36*charge;
        thrust=.62*release;
        spread=.15*release-.14*charge;
        look=-side*.19*release;
      } else if(sweep) {
        look=-sweepArc*.53;
        thrust=.23*release;
        spread=-.14*charge;
      } else if(bite) {
        // Follow the five predicted splashes. The AI empties pending on
        // the final bite and changes to recover on that same tick.
        const beat=rank%f.targets.length;
        const last=f.targets.at(-1).at;
        const t=(returning ? last+elapsed : -f.t)-f.targets[beat].at;
        const snap=ramp(t,-.135,0)*(1-ramp(t,.025,.24));
        rear=.4*ramp(t,-.4,-.14)*(1-ramp(t,-.14,-.04));
        thrust=1.12*snap;
        spread=.22*(winding ? load : multi ? 1 : 1-ramp(elapsed,0,.28));
        const p=f.targets[beat];
        look=Math.max(-.48,Math.min(.48,Math.atan2(
          (p.x-f.x)*f.face.z-(p.z-f.z)*f.face.x,
          (p.x-f.x)*f.face.x+(p.z-f.z)*f.face.z)))*snap;
      } else if(wail) {
        rear=-.28*charge+.32*release;
        spread=-.16*charge+.23*release;
        thrust=.76*ramp(elapsed,.1,.54)*(1-ramp(elapsed,.73,1.6));
      }
      const life=(1-tuck)*amount;
      const curl=(thrust-rear-.24*recoil+.133*ripple+.12*swim)*life;
      const fan=side*spread*life;
      const sway=(.095*drift+.09*glide*wave(clock*4.1-offset*.23))*life;
      base.turn(.30*curl+.45*tuck-.35*fold, .18*look*life, sway-.4*fan-.13*side*tuck);
      mid.turn(.44*curl+.51*tuck,.35*look*life,.46*sway-.42*fan);
      end.turn(.34*curl+.39*tuck,.31*look*life,-.52*sway-.18*fan);
      face.turn(.29*curl+(.1*drift-.15*listen)*life+.30*tuck,
        (.16*look+.19*ripple-side*.19*listen)*life, .13*drift*life+.15*side*tuck);
    }
    bridge?.finish(dt,multi || (returning && elapsed<.05) || (winding && progress>.95));
    first=false;
  };
}
