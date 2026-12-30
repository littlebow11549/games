import { Atelier } from './rig.js?v=r51';
import { createBlade } from './blade.js?v=r51';
import { createAngel } from './angel.js?v=r51';
import { createPilot } from './pilot.js?v=r51';
import { createPsy } from './psy.js?v=r51';
import { createArmor } from './armor.js?v=r51';

const sculptors = {
  blade: createBlade, angel: createAngel, pilot: createPilot, psy: createPsy, armor: createArmor
};

export function createRider(id, quality = 'medium') {
  if (!Object.hasOwn(sculptors,id)) throw new RangeError('Unknown rider ' + id);
  const actor = sculptors[id](new Atelier(id,quality));
  actor.update({
    time:0, dt:0, speed:0, turn:0, pitch:0, boost:0, hit:0, takeoff:0, idle:true, reduced:false
  });
  return actor;
}
