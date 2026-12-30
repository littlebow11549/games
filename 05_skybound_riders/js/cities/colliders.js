import {block} from './profiles.js?v=r52-ar122';

// All authored collision lives in the same metres as the model. Test deck spans
// separately from their supports, so a low bridge pass has actual clearance.
const cellId = (i,j) => i + j*1024;
export function colliders() {
  const bins = new Map();
  function put(x0,z0,x1,z1,c) {
    for(let j=Math.floor(z0/block);j<=Math.floor(z1/block);j++){
      for(let i=Math.floor(x0/block);i<=Math.floor(x1/block);i++){
        const key = cellId(i,j);
        let cell = bins.get(key);
        if(!cell) bins.set(key,cell=[]);
        cell.push(c);
      }
    }
  }
  function box(x,bottom,z,w,d,top,angle=0,kind='building') {
    const co = Math.cos(angle), si = Math.sin(angle);
    const ox = .5*(w*Math.abs(co)+d*Math.abs(si));
    const oz = .5*(w*Math.abs(si)+d*Math.abs(co));
    put(x-ox,z-oz,x+ox,z+oz,{kind,x,z,bottom,top,co,si,a:w*.5,b:d*.5});
  }
  function disc(x,bottom,z,size,top,kind='building'){
    put(x-size,z-size,x+size,z+size,{kind,x,z,bottom,top,size});
  }
  function beam([x,y,z],[x1,y1,z1],size,kind='building'){
    const dx = x1-x, dy = y1-y, dz = z1-z;
    const norm = 1/(dx*dx+dy*dy+dz*dz||1);
    put(Math.min(x,x1)-size,Math.min(z,z1)-size,Math.max(x,x1)+size,Math.max(z,z1)+size,
      {kind,x,y,z,dx,dy,dz,norm,size,bottom:Math.min(y,y1)-size,top:Math.max(y,y1)+size});
  }
  function hit(c,x,y,z,r) {
    const dx=x-c.x, dz=z-c.z;
    if(c.norm){
      const dy=y-c.y;
      const t=Math.max(0,Math.min(1,(dx*c.dx+dy*c.dy+dz*c.dz)*c.norm));
      return (dx-t*c.dx)**2+(dy-t*c.dy)**2+(dz-t*c.dz)**2 <= (r+c.size)**2;
    }
    if(c.size) return dx*dx+dz*dz <= (r+c.size)**2;
    const a=Math.max(0,Math.abs(dx*c.co-dz*c.si)-c.a);
    const b=Math.max(0,Math.abs(dx*c.si+dz*c.co)-c.b);
    return a*a+b*b <= r*r;
  }
  function probe(x,y,z,r=1) {
    let best = null;
    for(let j=Math.floor((z-r)/block);j<=Math.floor((z+r)/block);j++){
      for(let i=Math.floor((x-r)/block);i<=Math.floor((x+r)/block);i++){
        const cell = bins.get(cellId(i,j));
        if(!cell) continue;
        for(const c of cell){
          if(c.top+r<y || c.bottom-r>y || best && best.top>=c.top) continue;
          if(hit(c,x,y,z,r)) best=c;
        }
      }
    }
    return best && {kind:best.kind,top:best.top};
  }
  return {box, disc, beam, probe, clear:()=>bins.clear()};
}
