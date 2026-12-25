// Closed rings around the walkable ground, read from the stage's own collision test.
// Points use {x, y} with y = world z, the form the kerb and floor builders take.
export function traceOutline(blocked,[x0,z0,x1,z1],step=.4){
  x0-=step*1.5;z0-=step*1.5;x1+=step*1.5;z1+=step*1.5;
  const nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step),W=nx+1,open=new Uint8Array(W*(nz+1));
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)open[i+j*W]=i&&j&&i<nx&&j<nz&&!blocked(x0+i*step,z0+j*step)?1:0;
  const pts=new Map(),links=new Map();
  // One crossing per grid edge, refined by bisection.
  const cross=(i,j,down)=>{
    const key=(i+j*W)*2+(down?1:0);if(pts.has(key))return key;
    let a=0,b=1;const first=open[i+j*W],at=t=>[x0+(i+(down?0:t))*step,z0+(j+(down?t:0))*step];
    for(let n=0;n<7;n++){const m=(a+b)/2;if((blocked(...at(m))?0:1)===first)a=m;else b=m;}
    const [x,y]=at((a+b)/2);pts.set(key,{x,y});links.set(key,[]);return key;
  };
  const join=(a,b)=>{links.get(a).push(b);links.get(b).push(a);};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const a=open[i+j*W],b=open[i+1+j*W],c=open[i+1+(j+1)*W],d=open[i+(j+1)*W],n=a+b+c+d;
    if(!n||n===4)continue;
    const top=()=>cross(i,j,false),right=()=>cross(i+1,j,true),low=()=>cross(i,j+1,false),left=()=>cross(i,j,true);
    if(n===2&&a===c){
      const mid=blocked(x0+(i+.5)*step,z0+(j+.5)*step)?0:1;
      if((a===1)===(mid===1)){join(top(),right());join(low(),left());}else{join(top(),left());join(low(),right());}
      continue;
    }
    const e=[];if(a!==b)e.push(top());if(b!==c)e.push(right());if(c!==d)e.push(low());if(d!==a)e.push(left());
    join(e[0],e[1]);
  }
  const seen=new Set(),rings=[];
  for(const start of pts.keys()){
    if(seen.has(start))continue;
    const ring=[];let at=start,from=-1;
    while(!seen.has(at)){seen.add(at);ring.push(pts.get(at));const [p,q]=links.get(at);const next=p!==from&&!seen.has(p)?p:q;from=at;at=next;}
    if(ring.length>=6)rings.push(ring);
  }
  return rings.map(r=>{
    const points=simplify(relax(r),step*.16);
    // Shoelace with y pointing down the map: a ring is a hole when its inside is solid.
    const p=points[0],q=points[1],l=Math.hypot(q.x-p.x,q.y-p.y)||1,sign=area(points)>0?1:-1,mx=(p.x+q.x)/2,my=(p.y+q.y)/2;
    const inx=-(q.y-p.y)/l*sign*step*.5,iny=(q.x-p.x)/l*sign*step*.5;
    return {points,hole:blocked(mx+inx,my+iny),area:Math.abs(area(points))};
  }).filter(r=>r.points.length>=3&&r.area>.12).sort((a,b)=>b.area-a.area);
}
const area=r=>r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p.x*q.y-q.x*p.y;},0)/2;
const relax=r=>r.map((p,i)=>{const a=r[(i+r.length-1)%r.length],b=r[(i+1)%r.length];return {x:(a.x+2*p.x+b.x)/4,y:(a.y+2*p.y+b.y)/4};});
function simplify(ring,tol){
  // Split the loop at its two farthest-apart points, then Douglas-Peucker each half.
  let far=0,best=-1;ring.forEach((p,i)=>{const d=(p.x-ring[0].x)**2+(p.y-ring[0].y)**2;if(d>best){best=d;far=i;}});
  const run=(a)=>{
    if(a.length<3)return a;
    const p=a[0],q=a.at(-1),dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1;let k=0,m=0;
    for(let i=1;i<a.length-1;i++){const d=Math.abs((a[i].x-p.x)*dy-(a[i].y-p.y)*dx)/l;if(d>m){m=d;k=i;}}
    return m<=tol?[p,q]:[...run(a.slice(0,k+1)).slice(0,-1),...run(a.slice(k))];
  };
  return [...run(ring.slice(0,far+1)).slice(0,-1),...run([...ring.slice(far),ring[0]]).slice(0,-1)];
}
