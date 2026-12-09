// Collision is attached to grounded fixtures by their true conservative footprint.
const eps=1e-7;
const bounds=({x,z,w,d,yaw=0})=>{
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {x,z,c,s,w:w/2,d:d/2};
};
const rel=(p,o)=>{const x=p.x-o.x,z=p.z-o.z;return {x:x*o.c-z*o.s,z:x*o.s+z*o.c}};
const contains=(a,o,r)=>Math.abs(a.x)<o.w+r+eps&&Math.abs(a.z)<o.d+r+eps;
function hit(a,b,o,r){
 const u=rel(a,o),v=rel(b,o);let lo=0,hi=1;
 for(const [p,q,w] of [[u.x,v.x,o.w+r],[u.z,v.z,o.d+r]]){
  const d=q-p;if(Math.abs(d)<eps){if(Math.abs(p)>w)return false;continue;}
  const a=(-w-p)/d,b=(w-p)/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  if(lo>hi)return false;
 }
 return true;
}
export function fixtureWalkBoundary(base,props){
 const objects=props.filter(o=>o.collisionPolicy==='fixture').map(bounds);
 if(!objects.length)return base;
 return {
  blocked:(p,r=.2)=>base.blocked(p,r)||objects.some(o=>contains(rel(p,o),o,r)),
  lineClear:(a,b,r=.2)=>base.lineClear(a,b,r)&&!objects.some(o=>hit(a,b,o,r))
 };
}
