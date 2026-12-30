// Nine actions shared by the live studio and the exported glTF clips.
export const clips=['Hover','Launch','Glide','BankLeft','BankRight','Climb','Dive','Boost','Impact'];
export const durationOf=name=>name==='Launch'?2.25:name==='Impact'?.84:name==='Hover'?3.6:2.4;
export function frame(name,u,duration){
  const ease=u*u*(3-2*u),end=name==='Launch'?ease:1;
  const push=Math.sin(Math.PI*u)**2;
  const hit=name==='Impact'?Math.min(1,u*18)*(1-u)**3:0;
  const boost=name==='Boost'?push:0;
  return {time:duration*u,dt:duration/32,idle:name==='Hover',takeoff:name==='Hover'?0:end,
    speed:name==='Hover'?0:165*end+boost*218,hit,boost,skill:0,reduced:false,
    turn:name==='BankLeft'?-push:name==='BankRight'?push:0,pitch:name==='Climb'?.72*push:name==='Dive'?-.94*push:0};
}
