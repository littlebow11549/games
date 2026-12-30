import {block} from './profiles.js?v=r54-world';

// All authored collision lives in the same metres as the model. Test deck spans
// separately from their supports, so a low bridge pass has actual clearance.
const cellId = (i,j) => i + j*1024;
export function colliders() {
  const bins = new Map();
  // Survey parcels all use the same kind. Store eight doubles per parcel
  // rather than a distinct object with boxed numeric fields. Cell entries
  // remain insertion ordered, including ties with authored boxes or spans.
  let survey;
  function surveyBoxes(count){
    if(survey)return null;
    const records=survey=new Float64Array(count*8);
    let k=0;
    return function register(x,bottom,z,w,d,top,co,si){
      const ox=.5*(w*Math.abs(co)+d*Math.abs(si));
      const oz=.5*(w*Math.abs(si)+d*Math.abs(co));
      records[k]=x;records[k+1]=z;
      records[k+2]=bottom;records[k+3]=top;
      records[k+4]=co;records[k+5]=si;
      records[k+6]=w*.5;records[k+7]=d*.5;
      put(x-ox,z-oz,x+ox,z+oz,k);
      k+=8;
    };
  }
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
    let top=-Infinity,kind=null;
    const data=survey;
    for(let j=Math.floor((z-r)/block);j<=Math.floor((z+r)/block);j++){
      for(let i=Math.floor((x-r)/block);i<=Math.floor((x+r)/block);i++){
        const cell = bins.get(cellId(i,j));
        if(!cell) continue;
        for(let k=0;k<cell.length;k++){
          const c=cell[k];
          if(typeof c==='number'){
            const roof=data[c+3];
            if(roof+r<y||data[c+2]-r>y||top>=roof)continue;
            const dx=x-data[c],dz=z-data[c+1],co=data[c+4],si=data[c+5];
            const a=Math.max(0,Math.abs(dx*co-dz*si)-data[c+6]);
            if(a>r)continue;
            const b=Math.max(0,Math.abs(dx*si+dz*co)-data[c+7]);
            if(a*a+b*b<=r*r){top=roof;kind='building';}
          }else if(!(c.top+r<y||c.bottom-r>y||top>=c.top)&&hit(c,x,y,z,r)){
            top=c.top;kind=c.kind;
          }
        }
      }
    }
    return kind===null?null:{kind,top};
  }
  return {box, disc, beam, probe, surveyBoxes, clear(){bins.clear();survey=null;}};
}
