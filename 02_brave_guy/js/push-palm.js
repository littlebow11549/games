// Normal-form short-range option; deliberately independent of transformed skill cooldowns.
export const PUSH_PALM=Object.freeze({range:3,arc:Math.PI*2/3,mult:1.55,kb:14,stun:.28,windup:.15,dur:.42,cd:6});
export function palmAllows(center,target,gates=[]){
 for(const g of gates){
  if(g.open)continue;
  const axis=g.axis==='z'?'z':'x',cross=axis==='z'?'x':'z';
  const d=target[axis]-center[axis]; if(!d)continue;
  const t=(g.at-center[axis])/d;
  if(t<0||t>1)continue;
  const x=center[cross]+(target[cross]-center[cross])*t;
  if(x>=g.lo&&x<=g.hi)return false;
 }
 return true;
}
export function palmTarget(center,target,yaw,radius,pathClear,gates){
 const dx=target.x-center.x,dz=target.z-center.z,d=Math.hypot(dx,dz);
 if(d>PUSH_PALM.range+radius||dx*Math.sin(yaw)+dz*Math.cos(yaw)<-.05)return false;
 if(d>.05&&Math.acos(Math.max(-1,Math.min(1,(dx*Math.sin(yaw)+dz*Math.cos(yaw))/d)))>PUSH_PALM.arc/2+Math.atan2(radius,d))return false;
 return pathClear(center,target)&&palmAllows(center,target,gates);
}
