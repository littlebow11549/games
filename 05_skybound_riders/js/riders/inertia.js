// Visual inertia runs before the pose solver. Filtering joint matrices after
// the fact would lift boots off the blade and pull fingers through the grips.
// Each rider owns its state. No dependency on draw count or loading time.
class Channel {
  reset(value){
    this.goal=this.x=value;
    this.v=0;
    return value;
  }
  // Exact critically damped response to a linear ramp. Events observed
  // at t apply from t onwards, never retroactively over the previous frame.
  follow(value,dt,w,edge=false){
    if(!dt)return this.reset(value);
    const end=edge?this.goal:value;
    const slope=(end-this.goal)/dt;
    const offset=this.x-this.goal+2*slope/w;
    const decay=Math.exp(-w*dt);
    const rate=this.v-slope+w*offset;
    this.x=end-2*slope/w+(offset+rate*dt)*decay;
    this.v=slope+(this.v-slope-w*rate*dt)*decay;
    this.goal=value;
    return this.x;
  }
}

export function flightMotion(actor){
  const animate=actor.update;
  const bank=new Channel(),pitch=new Channel(),boost=new Channel(),speed=new Channel();
  const skill=new Channel(),shock=new Channel();
  const cloth=new Channel(),fall=new Channel(),drag=new Channel(),echo=new Channel();
  const pose={};
  let last;
  actor.update=input=>{
    const {time,turn,hit,reduced}=input;
    const power=input.skill??0;
    const elapsed=time-last;
    if(elapsed===0&&turn===bank.goal&&input.pitch===pitch.goal&&input.boost===boost.goal&&
      hit===shock.goal&&reduced===pose.reduced&&input.takeoff===pose.takeoff){
      // A touch can trigger the skill (and sword speed jump) between two
      // fixed simulation ticks. Record the edge without snapping on redraw.
      if(power!==skill.goal){
        echo.goal=skill.goal=power;
        speed.goal=input.speed;
      }
      if(input.speed===speed.goal)return animate(pose);
    }
    // Studio bounds, stills, clock rewind and cuts start at the requested pose.
    const dt=elapsed>0&&elapsed<.35&&input.dt!==0?elapsed:0;
    last=time;
    Object.assign(pose,input);
    pose.turn=bank.follow(turn,dt,58);
    pose.pitch=pitch.follow(input.pitch,dt,56);
    pose.boost=boost.follow(input.boost,dt,46);
    pose.speed=speed.follow(input.speed,dt,39,Math.abs(input.speed-speed.goal)>40);
    pose.hit=shock.follow(hit,dt,38,hit-shock.goal>.4);
    pose.skill=skill.follow(power,dt,skill.goal?24:19,true);
    // Difference between two responses gives a transient load. It vanishes
    // in a sustained turn, reverses on rollout and never accumulates drift.
    const gain=reduced?.12:1;
    pose.bankLoad=gain*(pose.turn-cloth.follow(turn,dt,11));
    pose.liftLoad=gain*(pose.pitch-fall.follow(input.pitch,dt,10));
    pose.thrust=gain*(pose.boost-drag.follow(input.boost,dt,12));
    pose.pulse=gain*(pose.skill-echo.follow(power,dt,9,true));
    animate(pose);
  };
  return actor;
}
