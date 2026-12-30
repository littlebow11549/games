// Shared AR-122 stress input. Skill is a one second test pulse, not a change to in-game durations.
const impulse=(t,start,end,amount)=>t>=start&&t<end?amount:0;
const ramp=(t,start,end)=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,(t-start)/(end-start))));
export function input(t,hz,reduced=false){
  const takeoff=Math.min(1,t/2.25),boost=ramp(t,4,4.5)-ramp(t,5,5.5);
  return {time:t,dt:1/hz,idle:t===0,takeoff,boost,speed:165*takeoff+boost*136,
    turn:ramp(t,2.5,3)-2*ramp(t,3.5,4)+ramp(t,4.5,5),
    pitch:.72*ramp(t,3,4)-1.54*ramp(t,4,5)+.82*ramp(t,5,6),
    skill:impulse(t,6,7,1),hit:impulse(t,8,8.65,1-1.53*(t-8)),reduced};
}
