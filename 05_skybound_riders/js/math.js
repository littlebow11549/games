export const TAU = Math.PI * 2;
export const clamp = (x,lo=0,hi=1)=> Math.max(lo, Math.min(x,hi));
export const mix = (a,b,k)=>a+(b-a)*k;
export const damp = (v, target, rate, dt)=>mix(v,target,1-Math.exp(-rate*dt));
export const smooth = (a,b,v)=>{ const t=clamp((v-a)/(b-a)); return t*t*(3-2*t); };
export const angleDiff = (to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export function randomSeed(seed) {
  let h=seed>>>0;
  return ()=>{
    h=(h+0x6d2b79f5)>>>0;
    let v=Math.imul(h^(h>>>15),h|1);
    v^=v+Math.imul(v^(v>>>7),v|61);
    return ((v^(v>>>14))>>>0)/4294967296;
  };
}
export function hash(x,y) {
  let v=Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca6b);
  v=Math.imul(v^(v>>>15),0x7feb352d);
  v=Math.imul(v^(v>>>16),0x846ca68b);
  return ((v^(v>>>16))>>>0)/4294967296;
}
export function noise(x,y) {
  let i=Math.floor(x),j=Math.floor(y);
  x-=i; y-=j;
  x=x*x*(3-2*x); y=y*y*(3-2*y);
  return mix(mix(hash(i,j),hash(i+1,j),x),mix(hash(i,j+1),hash(i+1,j+1),x),y);
}
export function segmentDistanceSquared(a,b,p) {
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
  const t=clamp(((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/(x*x+y*y+z*z||1));
  return (a.x+x*t-p.x)**2+(a.y+y*t-p.y)**2+(a.z+z*t-p.z)**2;
}
export function disposeTree(root) {
  const assets=new Set();
  root.traverse(o=>{
    if(o.geometry) assets.add(o.geometry);
    if(o.isInstancedMesh) assets.add(o);
    if(o.material) for (const m of [].concat(o.material)){
      assets.add(m);
      if(m.map) assets.add(m.map);
    }
  });
  assets.forEach(a=>a.dispose());
  root.removeFromParent();
}
