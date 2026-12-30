import {clamp,damp,mix,smooth} from './math.js?v=r54-world';

// Same coordinates, obstructions and 90 Hz flight integrator as the full game.
// A starting velocity and pitch are initial conditions only. No waypoints or autopilot.
export const departures=[
  {x:-318,y:604,z:1540,yaw:.011,pitch:-.118,speed:75},
  {x:1,y:408,z:658,yaw:0,pitch:-.696,speed:96},
  {x:-469,y:10.85,z:584,yaw:-.042,pitch:0,speed:68}
];

// In a timed course we sense wind without switching to free-glide physics.
export function airflow(f){
  return {left:0,right:0,ceiling:0,ground:0,pressure:0,lean:0,pull:0,acceleration:0,
    bankArm:0,liftArm:0,descending:f.pitch<-.25,sample:0,previous:f.speed,previousV:f.vertical,resistance:0,pass:0,clearance:200};
}
export function depart(session,index){
  const p=(session.world?.departures||departures)[index];
  const {f,chase,options}=session;
  if(!(options.mapped||options.map==='taipei'&&(options.soar||options.streets))||!p)throw Error('Invalid departure');
  f.reset(p);
  Object.assign(f,{takeoff:1,speed:p.speed,throttle:p.speed,pitch:p.pitch,vertical:Math.sin(p.pitch)*p.speed});
  f.flow=airflow(f);
  chase.heading=p.yaw;chase.bank=0;chase.pitch=p.pitch;chase.reset=true;
  options.departure=index;
}

// The pressure field is examined along both shoulders, above the rider and
// below the feet. Off-axis objects shift the filtered wind toward the nearer ear.
export function senseAir(f,dt){
  const a=f.flow||f.breeze;
  const delta=(f.speed-a.previous)/dt, rise=(f.vertical-a.previousV)/dt;
  a.previous=f.speed;a.previousV=f.vertical;
  a.acceleration=damp(a.acceleration,clamp(delta/82,-1,1),4,dt);
  a.pull=damp(a.pull,clamp(rise/105,-1,1),3.1,dt);
  a.lean=damp(a.lean,-f.roll,4.8,dt);
  // React to the banking effort and positive vertical acceleration. A held
  // climb settles, just as a level glide does. Keep this on the physics clock.
  const lateral=clamp(f.turn*.57+a.lean*.72,-1,1);
  const lift=smooth(.098,.309,a.pull);
  a.bankArm=damp(a.bankArm,lateral,Math.abs(lateral)>Math.abs(a.bankArm)?7.1:5.3,dt);
  a.liftArm=damp(a.liftArm,lift,lift>a.liftArm?10.7:4.4,dt);
  a.sample-=dt;
  if(a.sample<=0){
    a.sample=clamp(3.8/Math.max(20,f.speed),f.flow?1/90:1/36,.075);
    const sin=Math.sin(f.track),cos=Math.cos(f.track);
    const x=f.x+sin*3,z=f.z-cos*3,w=f.world;
    const near=(dx,dy,dz,steps)=>{
      for(const step of steps){
        const px=x+dx*step,pz=z+dz*step,py=f.y+dy*step;
        if(py<w.heightAt(px,pz)||w.probe(px,py,pz,step*.44))return 1-smooth(0,64,step);
      }
      return 0;
    };
    a.left=near(-cos,0,-sin,sideSteps);
    a.right=near(cos,0,sin,sideSteps);
    a.ceiling=near(0,1,0,upSteps);
    a.clearance=Math.min(200,f.alt);
    if(f.alt<34)a.ground=1-smooth(2,48,f.alt);
    else {
      a.ground=0;
      for(const step of sideSteps){
        const hit=w.probe(f.x,f.y-step,f.z,step*.42);
        if(!hit||hit.top>f.y)continue;
        a.clearance=Math.min(a.clearance,f.y-hit.top);
        a.ground=1-smooth(2,57,a.clearance);break;
      }
    }
    a.resistance=Math.max(.96*a.left,.96*a.right,a.ground*.87,a.ceiling);
  }
  a.pressure=damp(a.pressure,a.resistance,a.resistance>a.pressure?14:3,dt);
  a.pass=damp(a.pass,Math.max(a.ceiling,a.left,a.right),11,dt);
}
const sideSteps=[3.1,7,14,27,48],upSteps=[3,6,10,15];

// Street flight response rates (s⁻¹) and sustained boost thrust (m/s²).
// The same cruise, turn limits, max speed and fuel costs as the full game
// still come from craft. All five use the same takeoff positions and entry speeds.
export const handling={
  blade:{bank:5.8, track:8,   pitch:3.52, level:1.72, boost:122},
  angel:{bank:6.5, track:9.5, pitch:4.3,  level:2.46, boost:103},
  pilot:{bank:4.2, track:5,   pitch:2.9,  level:1.48, boost:136},
  psy:  {bank:9.4, track:13,  pitch:5.6,  level:2.02, boost:129},
  armor:{bank:5.3, track:7,   pitch:3.85, level:1.61, boost:166}
};
// Pulling out of a dive conserves momentum. At idle, drag gradually
// returns the rider to a 57 m/s glide and the horizon levels gently.
export function glide(f,input,dt){
  const st=f.stats;
  if(input.brake)f.throttle=Math.max(2,f.throttle-83*dt);
  else if(input.throttle)f.throttle=Math.min(st.cruise,f.throttle+input.throttle*st.accel*dt);
  else f.throttle=damp(f.throttle,57,.32,dt);
  let target=f.burn?st.max:f.throttle;
  if(f.effects.turbo)target=Math.max(target*1.14,st.max*.83);
  if(f.effects.slow)target*=.46;
  if(input.brake&&!f.burn)target=Math.min(target,f.throttle);
  const potential=-Math.sin(f.pitch)*33;
  const liftDrag=2.1*Math.abs(f.roll)+f.speed*.015*Math.abs(f.pitch);
  const recovery=f.rebound>0?1.6:.64;
  const thrust=clamp((target-f.speed)*(input.brake?5:f.burn?2:recovery),input.brake?-110:-65,f.burn?handling[f.id].boost:st.accel);
  f.speed=clamp(f.speed+(thrust+potential-liftDrag)*dt,0,st.max);
}

// These values drive both the real-time graph and the deterministic capture mix.
export function airMix(f){
  const a=f.flow||f.breeze;
  const pace=Math.sqrt(clamp(f.speed/238));
  const rush=clamp(-f.vertical/95);
  const low=clamp(a.pressure),turn=clamp(Math.abs(a.lean));
  const gust=(.38*Math.sin(f.time*1.7)+.52*Math.sin(f.time*.67+1.9)+.1*Math.sin(f.time*4.95))*.067;
  const altitude=smooth(12,570,f.alt);
  return {
    rate:clamp(.57+.71*pace+.17*rush+low*.104+gust,.55,1.7),
    air:clamp((.12+.74*pace+.11*rush+.137*low+turn*.1)*(1+gust),.04,1.1),
    pitch:650+4950*pace+2200*rush+1600*low+920*turn+660*altitude,
    bass:.026+pace*(.08+.52*low+.27*a.pass+.3*Math.abs(a.pull)+.12*f.boost+.135*rush),
    hiss:pace*(.052+.34*low+.31*rush+.22*turn+.15*Math.abs(a.acceleration)+.12*a.pass),
    pan:clamp((a.right-a.left)*.49+a.lean*.3+gust*.49,-.75,.75),
    whoosh:clamp(a.pass*.42+a.ceiling*.29+rush*.10+turn*.12),
    focus:mix(110,390,pace)
  };
}
