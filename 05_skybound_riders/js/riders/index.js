import { flightMotion } from './inertia.js?v=r54-world';
import { fitActor } from './costume.js?v=r55-flight';
import { Atelier } from './rig.js?v=r55-flight';
import { createBlade } from './blade.js?v=r55-flight';
import { createAngel } from './angel.js?v=r55-flight';
import { createPilot } from './pilot.js?v=r55-flight';
import { createPsy } from './psy.js?v=r55-flight';
import { createArmor } from './armor.js?v=r55-flight';

const sculptors = {
  blade: createBlade, angel: createAngel, pilot: createPilot, psy: createPsy, armor: createArmor
};

export function createRider(id, quality = 'medium', fitted = false) {
  if (!Object.hasOwn(sculptors,id)) throw new RangeError('Unknown rider ' + id);
  const shop=new Atelier(id,quality);
  shop.fitted=!!fitted;
  const actor=sculptors[id](shop);
  actor.update({
    time:0, dt:0, speed:0, turn:0, pitch:0, boost:0, hit:0, takeoff:0, idle:true, reduced:false
  });
  return fitted===true ? flightMotion(fitActor(actor,quality)) : actor;
}
