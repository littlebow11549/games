import {architecture} from '../architecture.js?v=r54-world';

const {PI,cos,sin,sqrt,max,min}=Math;
const red=0xeb422a,ivory=0xffedcf,cyan=0x42ddec,gold=0xffbd4c;
const sides=[-1,1];

// Western fishing platform, narrow connection, Pacific Park deck and the
// beach entrance. These bands follow the width changes of pier way 22728853.
const decks=[
  [-250.8,-219.2,-56.7,-3.5],[-219.2,-196.6,-48.51,-5.44],
  [-196.6,-174,-29.63,-17.3],[-174,-148,-32.9,-13.31],
  [-148,-78.7,-31.18,-21.27],[-78.7,-16,-34.15,57.18],
  [-16,97.85,-38.46,54.32],[97.85,124.61,-56.13,51.98],
  [124.61,179.91,-43.79,50.83],[179.91,223.3,-45.27,49.14],
  [223.3,238.82,-45.73,15.48],[238.82,251.31,-46,-35.67]
];
// Roof footprints measured from the respective OSM building parts.
const roofs=[
  [-212,-14,26,13,7.8],[-215,-35,18,21,7.8],[-55,-1,22,23,9.6],
  [-16,-11,25,18,6],[-12,7,19,13,5.45],[38,-5,22,32,7.1],
  [59,-11,17,19,5.6],[85,-6,7,26,5.7],[103,-8,22,26,7.1],
  [111,-46,19,12,10.1],[170,-13,39,29,10.3],[210,-12,28,29,18.2]
];

function wheel(lot,deck){
  const {a,c,strut,ctx,low}=lot;
  // OSM way 742372514 runs nearly north-south in world coordinates.
  const x=-43.35,z=36.73,h=deck+14.54,yaw=1.557-lot.site.footprint[2];
  const p=(u,y,v)=>[x+cos(yaw)*u+sin(yaw)*v,h+y,z-sin(yaw)*u+cos(yaw)*v];
  const rim=12.71;
  for(const s of sides){
    const center=p(0,0,2.55*s);
    for(const t of sides)strut(p(t*7,-14.53,s*4.31),center,.49,ivory,.34,6);
    a.beam(p(-6,-11,3.55*s),p(6,-11,3.55*s),.24,red,.61);
    a.orb(...center,.95,cyan,1.37,8);
  }
  strut(p(0,0,-2.94),p(0,0,2.94),.54,gold,.92,8);
  // The occupied envelope is circular in elevation. Avoid a wall-sized
  // collider which would close off the two gaps either side of the A-frame.
  for(let j=-6;j<=6;j++){
    const y=2.03*j,w=sqrt(13.68**2-y*y);
    c.box(x,h+y-1.02,z,w*2,4.41,h+y+1.02,yaw);
  }

  const holder=new ctx.THREE.Group();
  holder.name='Pacific Wheel · axle';
  holder.position.set(x,h,z);holder.rotation.y=yaw;
  const material={root:holder,mat:ctx.mat,lights:[]};
  const rotating=architecture(material,'Pacific Wheel · rim');
  const cabins=architecture(material,'Pacific Wheel · cabins');
  const palette=[red,gold,cyan,0xff5797,0x7bdc93];
  const n=20,polar=(i,r,d)=>[cos(i*2*PI/n)*r,sin(i*2*PI/n)*r,d];
  for(let j=0;j<n;j++){
    const paint=palette[j%palette.length];
    for(const s of sides){
      const v=1.51*s;
      const r=polar(j,rim,v),q=polar(j+1,rim,v);
      rotating.beam(r,q,.26,ivory,.68);
      rotating.beam(polar(j,rim-1,v),polar(j+1,rim-1,v),.19,paint,1.73);
      rotating.beam([0,0,v],r,.12,ivory,.58);
      if(!low)rotating.beam(polar(j-1,5.61,v),q,.08,paint,1.34);
      rotating.orb(...r,.29,paint,1.39,6);
    }
    rotating.beam(polar(j,rim,1.51),polar(j,rim,-1.51),.21,paint,.67);
    const [x,y]=polar(j,rim,0);
    cabins.box(x,y-.87,0,1.72,.77,2.45,paint,.84);
    cabins.box(x,y-.23,0,1.52,.68,2.33,0x433744,.26);
    cabins.box(x,y+.18,0,1.91,.21,2.58,gold,.74);
  }
  const rotor=rotating.finish(),cars=cabins.finish();
  const attribute=cars.geometry.getAttribute('position');
  const template=attribute.array.slice(),stride=template.length/n;
  attribute.setUsage(ctx.THREE.DynamicDrawUsage);
  let last=-1;
  return {mount(mesh){
    mesh.add(holder);holder.updateMatrixWorld(true);
  },update(time){
    const angle=time*.1047;
    if(last===angle)return;
    last=angle;rotor.rotation.z=angle;
    // Translate each pre-batched car around the axle without tipping it.
    // All twenty cabins are one draw and retain their original normals.
    for(let j=0;j<n;j++){
      const t=j*2*PI/n;
      const dx=rim*(cos(t+angle)-cos(t)),dy=rim*(sin(t+angle)-sin(t));
      for(let k=j*stride;k<(j+1)*stride;k+=3){
        attribute.array[k]=template[k]+dx;
        attribute.array[k+1]=template[k+1]+dy;
      }
    }
    attribute.needsUpdate=true;
  }};
}

// Two interleaved helixes on the real Pacific Park track. X and Z are the
// simplified centrelines of ways 742001941, 742002180, 749374125, 742002179
// and 749374126. The vertical profile interpolates between their layer tags.
function coaster({a,c,solid,strut,low},deck){
  const line=[
    [-39.75,48,3.54],[-22.51,47.45,3.54],[6.6,46,16.24],[27.8,44.88,8.13],
    [44.89,44.07,11.8],[48.15,42.35,11.6],[50.56,39.4,11.1],[51.64,36.11,10.7],
    [50.86,32.4,10.3],[48.95,29.45,10],[45.92,27.3,9.67],[41.59,26.47,9.34],
    [38.79,26.95,8.87],[34.87,30.28,8.16],[33.27,35.47,7.41],
    [33.98,38.65,6.7],[37.63,43.11,5.97],[42.99,43.98,5.32],[46.33,43.25,5],
    [49.99,39.6,4.56],[51.43,33.89,4.27],[48.99,29.03,4.41],[43.32,26.09,4.81],
    [14.7,26.96,9.74],[-15.74,27.74,6.42],[-27.02,25.67,10.2],[-54.99,15.77,11.21],
    [-60.64,16.69,10.87],[-64.04,18.39,10.71],[-67.16,23.25,10.44],[-68.11,28.38,10.13],
    [-66.64,33.31,9.71],[-64.68,35.6,9.31],[-61.98,37.85,9.14],
    [-56.17,38.95,8.51],[-50.41,36.98,7.62],[-47.93,34.61,7.16],
    [-45.86,29.37,6.61],[-45.94,25.17,6.19],[-48.47,20.4,5.61],[-50.73,18.33,5],
    [-53.41,17.15,4.82],[-60.28,17.01,4.31],[-65.93,20.14,4.13],[-68.47,26.29,3.82],
    [-67.87,37.99,3.54],[-65.12,44.26,3.53],[-60.8,47.07,3.63],
    [-57.12,47.9,3.56],[-39.75,48,3.54]
  ];
  const toPoint=([x,z,h])=>[x,h+deck,z];
  const frame=0x77c9be;
  for(let j=1;j<line.length;j++){
    const p=toPoint(line[j-1]),q=toPoint(line[j]);
    const dx=q[0]-p[0],dz=q[2]-p[2],length=Math.hypot(dx,dz);
    const point=(t,v,h)=>[p[0]+dx*t-dz*v/length,p[1]+(q[1]-p[1])*t+h,p[2]+dz*t+dx*v/length];
    a.beam(p,q,.44,red,.51,6);
    c.beam(p,q,.84);
    for(const s of sides)a.beam(point(0,s*.68,.31),point(1,s*.68,.31),.164,gold,.97);
    const sleepers=Math.ceil(length/(low?4.5:2));
    for(let k=0;k<sleepers;k++)a.beam(point(k/sleepers,-.81,.16),point(k/sleepers,.81,.16),.11,red,.56);
    const count=Math.ceil(length/9.5);
    if(j===1||j%2===0&&length<7)continue;
    for(let k=0;k<count;k++){
      const [x,y,z]=point(k/count,0,0);
      const off=(y>deck+7.51?2.16:0)*(j%3===0?-1:1);
      const ground=point(k/count,off,0);
      ground[1]=deck;
      strut(ground,[x,y,z],.24,frame,.31);
      if(!low&&off)strut([x,deck,z],[x,y,z],.18,frame,.29);
      if(j%5===0)a.light(x,y+.24,z,1.85,gold);
    }
  }
  solid(-31.1,deck,47.07,17,2.85,7.87,0xc35530,.32);
  solid(-31.1,deck+6.53,47.07,18,.44,8.29,0x3696a1,.51);
  for(const s of sides){
    for(const t of sides)strut([-31.1+s*8,deck+2.81,47.07+3.42*t],
      [-31.1+s*8,deck+6.7,47.07+3.42*t],.19,ivory,.37);
  }
}

export function coast(lot){
  const {a,c,solid,ground,base,low}=lot;
  const wood=0xbd8954,post=0x7c5740;
  const deck=8.15-base;
  for(const [lo,hi,north,south] of decks){
    const w=hi-lo,d=south-north,x=(lo+hi)*.5,z=(north+south)*.5;
    solid(x,deck-1.18,z,w,1.18,d,wood,.27);
    const count=Math.ceil(w/(low?12:7)),rows=Math.ceil(d/(low?19:10));
    for(let k=0;k<count;k++){
      const u=lo+(k+.5)*w/count;
      a.box(u,deck-1.24,z,.63,.71,d-.41,post,.17);
      for(let j=0;j<=rows;j++){
        const v=north+.9+j*(d-1.8)/rows;
        const h=min(ground(u,v)-1,deck-1.8);
        a.ring(u,(h+deck-1)*.5,v,.47,deck-1-h,post,.17,6,.38);
        c.disc(u,h,v,.46,deck-1);
      }
      for(const v of [north,south]){
        a.box(u,deck+.61,v,.19,1.25,.19,ivory,.46);
        if(k%3!==0)continue;
        a.beam([u,deck,v],[u,deck+3.14,v],.091,0x5f5446,.29);
        a.orb(u,deck+3.14,v,.26,gold,1.55,6);
      }
    }
    for(const v of [north,south]){
      a.box(x,deck+1.15,v,w,.21,.19,ivory,.56);
      a.box(x,deck-.36,v,w,.43,.23,0x836556,.26);
      c.box(x,deck-1,v,w,.19,deck+1.19);
    }
    const boards=Math.ceil(w/(low?4:1.91));
    for(let j=0;j<boards;j++){
      const u=lo+(j+.5)*w/boards;
      a.quad([u-.045,deck+.04,south],[u+.045,deck+.04,south],
        [u+.045,deck+.04,north],[u-.045,deck+.04,north],post,.13);
    }
  }
  let i=0;
  for(const [x,z,w,d,h] of roofs){
    const color=[0x9f6453,0x4d878a,0x5e7384,0xbb543b][i++%4];
    const level=deck+h*.77;
    solid(x,deck,z,w,h*.77,d,0xd7ba90,.19);
    a.shell(a.corners(x,level,z,w+1.31,d+.95),
      a.corners(x,deck+h,z,w*.74,d*.17),color,.23);
    c.box(x,level,z,w*.77,d*.72,deck+h);
    for(const s of sides){
      const v=z+s*d*.5;
      a.box(x,level-.5,v,w+.21,.55,.32,color,.41);
      const n=max(2,Math.round(w/4));
      for(let j=0;j<n;j++){
        const u=x+((j+.5)/n-.5)*w;
        a.box(u,deck+2.27,v,w*.77/n,2.48,.23,j%2?0x69432f:0xffb660,j%2?.22:.79);
      }
    }
  }
  // Open truss awnings on the Pacific Park boardwalk.
  for(let i=0;i<7;i++){
    const u=-23.5+i*11.17,v=18.41;
    a.ring(u,deck+1.83,v,.28,3.66,ivory,.44,6);
    a.ring(u,deck+4.21,v,3.64,1.29,i%2?red:gold,.58,10,.44);
    c.disc(u,deck,v,.31,deck+3.65);
    c.disc(u,deck+3.61,v,3.45,deck+4.86);
  }
  coaster(lot,deck);
  return wheel(lot,deck);
}
