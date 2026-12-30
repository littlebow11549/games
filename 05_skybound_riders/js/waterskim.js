import {clamp,smooth} from './math.js?v=r54-world';

// Non-contact skimming is mostly air. Pressure under the board entrains a
// thin sheet of water. Making the sheet costs energy, and pitching into it
// pushes the rider back up. All feedback is integrated at the physics rate.
const area={blade:.85,angel:.91,pilot:1.17,psy:.81,armor:1.07};
export function waterResponse(f,x,y,z,ground,dt){
  const s=f.skim;
  // Avoid extra terrain queries at cruising altitude.
  if(y-ground>12){s.pressure=0;s.resistance=0;s.wet=false;return}
  const level=f.world.waterAt?f.world.waterAt(x,z):f.world.heightAt(x,z)<0?0:null;
  if(level==null){s.pressure=0;s.resistance=0;s.wet=false;return}
  const gap=y-level;
  const pressure=smooth(11.7,2.5,gap)*smooth(7,66,f.speed);
  // Approximate induced drag in m/s². Scale kinetic loss with dynamic
  // pressure, limit it in a powered sprint, preserve the ability to climb.
  const forward=Math.max(0,f.speed*Math.cos(f.pitch));
  const slip=1+.22*Math.abs(f.roll)+.28*clamp(-f.vertical/30);
  const resistance=Math.min(13,.00028*area[f.id]*forward*forward)*slip*pressure;
  const loss=Math.min(f.speed,resistance*dt);
  if(!f.flow)s.loss+=loss;
  f.speed-=loss;
  if(f.vertical<0){
    // A shallow brush levels gradually. Steep entries still hit the water
    // and the normal collision, guard and recovery rules remain in force.
    const cushion=pressure*(1-smooth(17,34,-f.vertical));
    f.vertical=Math.min(0,f.vertical+cushion*(7.4-forward*.007-1.9*f.vertical)*dt);
    if(gap<2.55&&-f.vertical>8&&f.time-s.at>.38){
      s.at=f.time;s.entry=-f.vertical;
      if(-f.vertical<34)f.vertical=Math.min(5.7,-f.vertical*.22);
    }
  }
  s.wet=true;s.level=level;s.pressure=pressure;s.resistance=resistance;
}
