// Trace the walkable outline and the central garden directly on the selected 1122 × 1402 painting.
import {Path} from '../../vendor/three/three.module.min.js';

export const mapScale=.063, pitch=.72;
export function mapPoint(x,y) { return {x:(x-561)*mapScale,z:(y-770)*mapScale/pitch}; }
export const bellBase = {...mapPoint(656,1005),r:.62};
const outline = new Path();
outline.moveTo(523,1348);
outline.lineTo(593,1348);outline.lineTo(593,1133);
outline.bezierCurveTo(648,1123,676,1093,679,1051);
outline.bezierCurveTo(740,1040,760,977,803,928);
outline.bezierCurveTo(856,872,871,817,833,775);
outline.lineTo(737,695);outline.lineTo(987,695);outline.lineTo(987,660);outline.lineTo(861,650);outline.lineTo(723,649);
outline.bezierCurveTo(720,598,674,568,593,553);
outline.lineTo(593,337);outline.lineTo(680,335);
outline.quadraticCurveTo(735,330,735,269);outline.lineTo(735,187);
outline.quadraticCurveTo(731,144,693,143);outline.lineTo(593,141);
outline.lineTo(593,106);outline.lineTo(529,106);outline.lineTo(529,141);outline.lineTo(423,144);
outline.quadraticCurveTo(387,147,385,189);outline.lineTo(385,276);
outline.quadraticCurveTo(385,332,435,335);outline.lineTo(525,337);outline.lineTo(525,553);
outline.bezierCurveTo(430,568,378,611,408,679);
outline.bezierCurveTo(412,708,397,715,400,749);
outline.bezierCurveTo(406,789,347,792,287,827);
outline.bezierCurveTo(205,873,202,969,267,1029);
outline.bezierCurveTo(306,1064,372,1081,434,1080);
outline.quadraticCurveTo(465,1127,523,1133);outline.closePath();
const garden=new Path();
garden.moveTo(435,1016);
garden.bezierCurveTo(379,1012,315,992,304,949);
garden.bezierCurveTo(286,884,361,863,414,834);
garden.bezierCurveTo(460,805,480,775,457,720);
garden.bezierCurveTo(517,754,612,753,680,716);
garden.lineTo(779,801);
garden.bezierCurveTo(803,831,778,866,743,902);
garden.quadraticCurveTo(700,947,674,977);
garden.bezierCurveTo(600,948,485,932,435,1016);
export const routeRings=[outline,garden].map(path=>path.getPoints(10).slice(0,-1).map(p=>{
  const q=mapPoint(p.x,p.y);return {x:q.x,y:q.z};
}));
const routeEdges = routeRings.flatMap(ring=>ring.map((a,i)=> {
  const b=ring[(i+1)%ring.length], dx=b.x-a.x, dz=b.y-a.y;
  return {a,b,dx,dz,len2:dx*dx+dz*dz};
}));
function distance2(x,z,ax,az,dx,dz,len2) {
  const t=len2 ? Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)) : 0;
  return (x-ax-t*dx)**2+(z-az-t*dz)**2;
}
function blocked({x,z},radius=.2) {
  if ((x-bellBase.x)**2+(z-bellBase.z)**2 < (bellBase.r+radius)**2) return true;
  let inside=false;
  for (const {a,b,dx,dz,len2} of routeEdges) {
    if ((a.y>z)!==(b.y>z) && x<a.x+(z-a.y)*dx/dz) inside=!inside;
    if (Math.abs(x-a.x)<=Math.abs(dx)+radius && Math.abs(z-a.y)<=Math.abs(dz)+radius &&
        distance2(x,z,a.x,a.y,dx,dz,len2)<=radius*radius) return true;
  }
  return !inside;
}
// Test the swept disc against each boundary segment, including a crossing at zero clearance.
function lineClear(a,b,r) {
  const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz;
  if (distance2(bellBase.x,bellBase.z,a.x,a.z,dx,dz,len2)<(r+bellBase.r)**2) return false;
  for (const edge of routeEdges) {
    const {a:u,b:v}=edge;
    if (Math.max(a.x,b.x)+r<Math.min(u.x,v.x)||Math.min(a.x,b.x)-r>Math.max(u.x,v.x)||
        Math.max(a.z,b.z)+r<Math.min(u.y,v.y)||Math.min(a.z,b.z)-r>Math.max(u.y,v.y)) continue;
    const det=dx*edge.dz-dz*edge.dx;
    if (Math.abs(det)>1e-9) {
      const ox=u.x-a.x,oz=u.y-a.z;
      const t=(ox*edge.dz-oz*edge.dx)/det,s=(ox*dz-oz*dx)/det;
      if (t>=0&&t<=1&&s>=0&&s<=1) return false;
    }
    if (distance2(u.x,u.y,a.x,a.z,dx,dz,len2)<=r*r || distance2(v.x,v.y,a.x,a.z,dx,dz,len2)<=r*r) return false;
  }
  return true;
}
export function campusLayout() {
  const size=129,centre=Math.floor(size/2);
  const markers=new Map([[1220,'S'],[235,'B'],[123,'E']].map(([y,kind])=>[Math.round(mapPoint(561,y).z),kind]));
  const rows=Array.from({length:size},(_,i)=>Array.from({length:size},(_,j)=>{
    const x=j-centre,z=i-centre;
    if (x===0 && markers.has(z)) return markers.get(z);
    return blocked({x,z},.08)?'#':'.';
  }).join(''));
  return {cell:1,rows,boundary:{blocked,lineClear}};
}
