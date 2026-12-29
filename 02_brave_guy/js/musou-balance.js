// Crowd and outgoing damage tuning. The caller owns the flag; these rules do not
// alter animation, hit timing or progression.
import {waveSupply} from './crowd-visual-budget.js?v=20261226duo';

const attackKinds = new Map([
  ['combo','combo'], ['pushPalm','skill'], ['skill1','skill'], ['skill2','skill'],
  ['skill3','skill'], ['ult','ult']
]);

export function musouDamageScale(enabled, def, hit, form){
  const kind = hit.power === 'skill' || hit.power === 'ult' ? hit.power : attackKinds.get(hit.src);
  if (!enabled || !kind) return 1;
  if (def.boss) return kind==='ult' ? 1.08 : 1.18;
  if (kind==='combo') return form==='brave' ? 1.40 : 1.55;
  return kind==='ult' ? 1.22 : 1.42;
}

// Horde bodies fall quickly: one hero punch drops an ordinary one, two a large one.
// Armoured kinds keep their guard rule and still ask for a skill or a counter.
const HORDE_HP={ganqiao:40,kaban:42,folaidi:42,ganqiao_mid:58,jiasen:50,jiamang:50};
// A stage that already softens an opening wave (no transformation yet) stays softer.
export function hordeHp(kind,standard,stageScale=1){
  const light=HORDE_HP[kind];
  return light ? Math.min(standard*stageScale,light*Math.max(.5,Math.min(1,stageScale))) : standard*stageScale;
}

export function musouWaveCount(count, enabled){
  return enabled ? Math.max(count,Math.round(count*1.28)) : count;
}

export function musouWaveSupply(roomLimit,deviceLimit,difficulty,limited,onField){
  // A slow device shows a smaller crowd, but replaces the fallen quickly enough to keep fighting.
  if(limited) return {...waveSupply(roomLimit,deviceLimit,difficulty,true),batch:2,interval:.3};
  const extra=deviceLimit<=16 ? 4 : deviceLimit<=24 ? 6 : 8;
  const cap=Math.min(roomLimit,Math.round((deviceLimit+extra)*Math.min(1.25,difficulty)));
  const opening=onField<Math.ceil(cap*.6);
  const batch=Math.max(1,Math.min(cap,opening ? (deviceLimit<=16 ? 4 : 5) : (deviceLimit<=16 ? 3 : 4)));
  return {cap,batch,interval:opening ? .16 : .24};
}

// Nearby reinforcements should look like a squad, not overlap or spawn through
// walls. Give up in narrow passages and let the established spawn logic pick
// its next location. The clearance covers the largest ordinary enemy variant.
export function musouSquadPoint(maze,hero,anchor,enemies,allowed=()=>true){
  if(!maze?.lineClear || !maze?.blocked || !anchor) return null;
  const dx=hero.x-anchor.x,dz=hero.z-anchor.z,d=Math.hypot(dx,dz);
  if(d<.01) return null;
  const fx=dx/d,fz=dz/d;
  const slots=[[1.8,0],[-1.8,0],[.9,-1.7],[-.9,-1.7],[2.5,-1.35],[-2.5,-1.35],[0,-2.8]];
  for(const [side,forward] of slots){
    const p={x:anchor.x+fz*side+fx*forward,z:anchor.z-fx*side+fz*forward};
    if(Math.hypot(p.x-hero.x,p.z-hero.z)<4 || !allowed(p)) continue;
    if(enemies.some(e=>e.state!=='dead' && Math.hypot(p.x-e.pos.x,p.z-e.pos.z)<.90+e.def.radius)) continue;
    if(maze.blocked(p,.92)||!maze.lineClear(anchor,p,.92)) continue;
    return p;
  }
  return null;
}
