// Steering for a decorative traffic pair. The lane number is stored in
// four spare bits per side of the same instanced junction record. Check
// all trees on that stretch together, so clearing tree A cannot hit B.
// 0 = normal lane, 1..13 = (code+1)/16 of the carriageway, 14 = refuge.
export function laneCenter(h,code){
  return h*(code?(code+1)/16:h>=4.3?.713:.508);
}
export function selectLane(h,blocked){
  if(!(blocked&1))return 0;
  const normal=laneCenter(h,0),width=Math.min(.94,h*.28);
  let best=14,error=Infinity;
  for(let i=1;i<=13;i++){
    if(blocked&(1<<i))continue;
    const center=laneCenter(h,i);
    if(center<width+.092||center>h-width-.15)continue;
    const d=Math.abs(center-normal);
    if(d<error){best=i;error=d;}
  }
  return best;
}
// Exact same projected half-width used in urban-traffic.js, plus 20 cm
// clearance to the outer kerb, on both straight and sloping roads.
export function blockedLanes(h,side,r){
  const clearance=r+Math.min(.94,h*.28)+.2;
  if(side< -clearance||side>h+clearance)return 0;
  let mask=Math.abs(side-laneCenter(h,0))<clearance?1:0;
  const step=16/h;
  const first=Math.max(1,Math.ceil((side-clearance)*step)-1);
  const last=Math.min(13,Math.floor((side+clearance)*step)-1);
  if(first<=last)mask|=(2<<last)-(1<<first);
  return mask;
}
