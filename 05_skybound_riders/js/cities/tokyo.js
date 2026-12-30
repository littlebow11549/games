import {architecture} from './architecture.js?v=r54-world';
import {express} from './viaducts.js?v=r54-world';
import {lightway} from './lightways.js?v=r54-world';
import {inlet,parkway} from './profiles.js?v=r54-world';

const {sin,cos,PI}=Math;
const white=0xfff5dc, red=0xe73b19, orange=0xf34919, ivory=0xe6e1ce;
const steel=0x8296a6, blue=0x94d6ff, copper=0x498383;

function tokyoTower(ctx) {
  const a=architecture(ctx,'Tokyo Tower · two observation decks');
  const {collision:c}=ctx;
  const x=76,z=76;
  const stages=[
    [5,124,red], [24,98,red], [44,76,red], [65,54,red], [85,40,red],
    [103,31,red],[119,27,red],[136,24,red],[154,23,red],[166,21,white],
    [179,20,white],[192,18,red],[205,16,red],[218,14,red],[230,13,white],[246,11,white],
    [258,10,red],[270,8,red],[282,7,white]
  ];
  for(let j=1;j<stages.length;j++) {
    const [lo,w,paint]=stages[j-1], [hi,d]=stages[j];
    const lower=a.corners(x,lo,z,w,w), upper=a.corners(x,hi,z,d,d);
    const girder=j<3 ? 2.44 : j<8 ? 1.62 : 1.17;
    for(let i=0;i<4;i++) {
      const next=(i+1)%4, p=lower[i], q=upper[i];
      a.beam(p,q,girder,paint,.41);
      c.beam(p,q,girder);
      if(j<3) {
        // Paired inclined posts and curved knee braces leave the lower arch open.
        const innermost=v=>[x+(v[0]-x)*.84,v[1],z+(v[2]-z)*.84];
        const innerP=innermost(p),innerQ=innermost(q);
        a.beam(innerP,innerQ,1.77,paint,.39);
        a.beam(innerP,q,1.22,paint,.45);
        a.beam(innerQ,p,1.22,paint,.45);
        a.beam(q,innerQ,1.6,paint,.41);
        c.beam(innerP,innerQ,2.55);
        if(j===1)continue;
      }
      a.beam(q,upper[next],girder*.62,paint,.41);
      c.beam(q,upper[next],girder*.62);
      if(j===2) {
        const curve=t=>{
          const h=38-31*(2*t-1)**2;
          const l=a.corners(x,h,z,124-1.25*(h-5),124-1.25*(h-5));
          return l[i].map((v,k)=>v+(l[next][k]-v)*t);
        };
        for(let k=0;k<12;k++) {
          const v=curve(k/12),u=curve((k+1)/12);
          const high=t=>q.map((f,s)=>f+(upper[next][s]-f)*t/12);
          a.beam(v,u,1.73,red,.44,6);
          a.beam(v,high(k),.98,red,.38);
          a.beam(v,high(k+1),.85,red,.36);
          c.beam(v,u,2.12);
          c.beam(v,high(k),1.31);
        }
        continue;
      }
      a.beam(p,upper[next],girder*.51,paint,.43);
      a.beam(lower[next],q,girder*.51,paint,.43);
      c.beam(p,upper[next],girder*.51);
      c.beam(lower[next],q,girder*.51);
    }
  }
  // Service lifts climb inside the open framework. Recessed column clusters
  // preserve the negative space along the tower's edges.
  for(const side of [-1,1]){
    a.box(x+3.2*side,82,z,4.36,122,5.33,0x963723,.21);
    for(const face of [-1,1]){
      a.box(x+5.22*side,82,z+2.75*face,.44,122,.48,white,.11);
    }
  }
  a.box(x,203,z,5.2,87,5.2,0xbd503b,.18);
  c.box(x,21,z,11,6,147);
  c.box(x,158,z,5.2,5.2,247);
  a.box(x,13,z,55,16,55,0x7095a4,-2);
  a.box(x,21,z,57,2,57,ivory,.19);
  a.box(x,21.8,z,39,1.53,39,0x496078,.23);
  c.box(x,4,z,57,57,22.5);
  for(let i=0;i<4;i++){
    const p=a.corners(x,5.9,z,124,124)[i];
    a.box(...p,16,3,16,0xe7c4ad);
    a.box(...p,11,7,11,0x8c4d3c);
    c.box(p[0],4,p[2],12,12,9.4);
  }
  for(const [y,w,d,h] of [[151,42,42,17],[254,25,25,11]]) {
    a.box(x,y,z,w,h,d,0x264d79,-1);
    for(const s of [-1,1]){
      a.box(x,y+s*h*.5,z,w+2,3,d+2,red,.33);
      a.box(x,y+s*h*.35,z,w+1,1.5,d+1,white,.87);
    }
    a.box(x,y,z,w+1,1,d+1,red,.36);
    const level=y+h*.5+2.5;
    const rail=a.corners(x,level,z,w+2,d+2);
    for(let side=0;side<4;side++){
      const p=rail[side], q=rail[(side+1)%4];
      a.beam(p,q,.22,steel,.39);
      for(let j=0;j<9;j++){
        const p0=p.map((v,k)=>v+(q[k]-v)*j/9);
        a.beam(p0,[p0[0],level-1.7,p0[2]],.18,steel,.36);
        const lx=x+(p0[0]-x)*(w+.46)/(w+2);
        const lz=z+(p0[2]-z)*(d+.46)/(d+2);
        a.beam([lx,y-h*.42,lz],[lx,y+h*.42,lz],.26,red,.25);
      }
      a.orb(...p,.49,0xff471c,2.4,6);
    }
    c.box(x,y-h*.5-1,z,w+2,d+2,y+h*.5+1);
  }
  for(let i=0;i<4;i++){
    const h=270+i*3.1;
    a.ring(x,h,z,6.6,1.3,i%2?white:red,.33,12);
  }
  for(let i=0;i<6;i++) {
    a.ring(x,286+i*9.4,z,4-i*.53,9.5,i%2?red:white,.41,8,3.95-i*.53);
    if(i%2===0) a.ring(x,287+i*9.4,z,5-i*.52,1.38,orange,.68,8);
  }
  a.orb(x,338,z,1.55,0xff271d,3.8,8);
  c.disc(x,280,z,3.45,339);
  a.finish();
}

function skyTree(ctx) {
  const a=architecture(ctx,'Tokyo Skytree · changing section lattice');
  const x=1750,z=-2080;
  const {collision:c}=ctx;
  function floor(t) {
    return Array.from({length:12},(_,i)=>{
      const u=i*PI/6;
      const r=18+33*(1-t)**2.4+(1-t)**3*11*cos(3*u);
      return [x+sin(u)*r,5+472*t,z+cos(u)*r];
    });
  }
  for(let k=0;k<16;k++){
    const low=floor(k/16), high=floor((k+1)/16);
    for(let i=0;i<12;i++) {
      const j=(i+1)%12;
      a.beam(low[i],high[i],i%3?1.36:2.15,white,.39);
      a.beam(low[i],high[j],1.14,ivory,.42);
      a.beam(low[i],high[(i+11)%12],.86,white,.36);
      if(k%2===1)a.beam(high[i],high[j],1.16,steel,.47);
      c.beam(low[i],high[i],1.85);
      c.beam(low[i],high[j],1.21);
      c.beam(low[i],high[(i+11)%12],1.14);
    }
  }
  a.ring(x,240,z,16,470,0x506578,-1,12,11);
  c.disc(x,4,z,15,475);
  for(const [y,r,h] of [[349,37,34],[454,27,26]]){
    a.ring(x,y,z,r*.65,h,0x6f93b3,-1,24,r);
    for(let i=0;i<4;i++) a.ring(x,y+h*(i/3-.5),z,r*(.70+i*.108),1.96,i%2?white:blue,1.4,24);
    c.disc(x,y-h*.5,z,r,y+h*.5+1);
  }
  a.ring(x,501,z,14,83,steel,.28,16,8);
  for(let i=0;i<6;i++){
    const r=10-i*1.4;
    a.ring(x,550+i*16,z,r,16,white,.48,12,r-1.4);
    a.ring(x,547+i*16,z,r+.8,1.71,blue,1.83,12);
  }
  c.disc(x,468,z,13,540); c.disc(x,540,z,6.77,639);
  a.orb(x,639,z,1.96,0xff5240,3.85,8);
  a.finish();
}

function temple(ctx) {
  const a=architecture(ctx,'Tokyo · cedar pagoda and shrine gate');
  const {collision:c}=ctx;
  const x=-190,z=-90;
  a.box(x,6.5,z,52,4,52,0x9c9898);
  for(let i=0;i<5;i++) {
    const edge=37-i*4.42, y=8+12.5*i;
    a.box(x,y+4.3,z,edge*.7,9.1,edge*.7,0xa52e1b);
    a.box(x,y+4.9,z,edge*.73,4.3,edge*.73,white);
    const r=edge*.5;
    for(let k=0;k<4;k++) {
      const q=k*PI*.5;
      const corner=(side,h,v)=>[x+side*cos(q)+v*sin(q),y+h,z-side*sin(q)+v*cos(q)];
      for(let j=-2;j<=2;j++) {
        a.beam(corner(j*.295*r,1,.37*edge),corner(j*.295*r,8,.37*edge),.59,red);
      }
      const p=corner(0,8.4,r), s=corner(-r,11,r), t=corner(r,11,r);
      const left=corner(-r*.41,14.5,r*.41),right=corner(r*.41,14.5,r*.41);
      a.tri(s,p,left,copper);
      a.tri(p,t,right,copper);
      a.tri(left,p,right,copper);
      a.beam(s,p,.68,0x202b37); a.beam(p,t,.68,0x202b37);
      a.beam(t,right,.48,0xe2ac57,.21);
    }
    c.box(x,y,z,edge,edge,y+12.5);
  }
  a.ring(x,78,z,1.07,25,0xd39837,.52,8,.18);
  for(let i=0;i<8;i++) a.ring(x,73+1.57*i,z,2-i*.13,.51,0xffcf66,.48,8);
  c.disc(x,70,z,1.37,91);

  // Low stone lanterns and a vermilion perimeter fence border the shrine walk.
  for(const side of [-1,1]){
    for(let k=0;k<12;k++){
      const px=-190+side*12.2,pz=-49+k*27;
      a.box(px,6,pz,2.8,2,2.8,steel,.14);
      a.ring(px,8,pz,.57,3,ivory,.17,6);
      a.box(px,10,pz,1.59,1.8,1.59,0xffac6b,1.32);
      a.ring(px,11.4,pz,1.96,1.47,copper,.19,4,.31);
      a.orb(px,12.2,pz,.33,ivory,.21,6);
      c.disc(px,5,pz,1,12.2);
    }
    for(let i=0;i<17;i++){
      const px=-190+side*33,pz=-142+i*7;
      a.box(px,6.75,pz,1.45,3.5,1.45,red,.13);
      a.box(px,8.77,pz,1.77,.81,1.77,copper,.21);
    }
    a.box(-190+side*33,7.3,-86,1,1,112,red,.12);
    c.box(-190+side*33,5,-86,1.48,113,9);
  }
  for(const [tx,tz] of [[-190,42],[-190,140],[-190,223]]){
    for(const side of [-1,1]){
      const p=[tx+side*11,4,tz],q=[tx+side*9,25,tz];
      a.beam(p,q,1.44,red,.12,8,1.12);
      c.beam(p,q,1.5);
      a.ring(p[0],7,p[2],1.68,4,0x262128,.12,8);
    }
    a.box(tx,21,tz,27,1.87,2,red);
    a.box(tx,25,tz,32,1.81,3,red,.16);
    a.box(tx,26.4,tz,34,1.14,4,0x252632);
    c.box(tx,20,tz,33,3,27);
  }
  a.finish();
}

// A stepped civic complex and a curved glass tower frame the view of Fuji.
function westSide(ctx){
  const a=architecture(ctx,'Shinjuku · twin towers and cocoon');
  const c=ctx.collision;
  const x=-430,z=-866;
  const stone=0xb0a4a1,glass=0x7291a8;
  function facade(x,y0,z,w,y1,d,panels){
    a.box(x,(y0+y1)*.5,z,w,y1-y0,d,glass,-1);
    c.box(x,y0,z,w,d,y1);
    for(const side of [-1,1]){
      for(let i=0;i<panels;i++) {
        const s=(i/(panels-1)-.5)*(w-3);
        a.box(x+s,(y0+y1)*.5,z+side*d*.5,i%3===1?3.46:1.77,y1-y0,2.4,stone,.17);
      }
      for(let i=0;i<5;i++){
        const s=(i/4-.5)*(d-3);
        a.box(x+side*w*.5,(y0+y1)*.5,z+s,2.4,y1-y0,2.73,stone,.17);
      }
    }
    a.box(x,y1,z,w+2,2.54,d+2,stone,.24);
  }
  facade(x,5,z,130,134,60,17);
  facade(x,17,z+41,92,106,22,11);
  for(const side of [-1,1]) {
    const tx=x+side*41.5;
    facade(tx,134,z,47,204,54,7);
    facade(tx,204,z,39,228,41,6);
    facade(tx,228,z,32,245,34,5);
    a.ring(tx,248,z,14,5,ivory,.37,12);
    a.ring(tx,251,z,14.5,1,steel,.41,12);
    a.orb(tx,252,z,1.26,0xff371e,3.5,6);
    c.disc(tx,245,z,14,252);
  }
  const coil=(y,i)=>{
    const t=y/11, h=5+182*t, r=14+22*sin(t*PI);
    const phi=i*PI/6;
    return [-632+r*cos(phi),h,-714+r*.81*sin(phi)];
  };
  for(let j=0;j<11;j++){
    const low=[], high=[];
    for(let k=0;k<12;k++){
      const p=coil(j,k),q=coil(j+1,k);
      low.unshift(p); high.unshift(q);
      a.beam(p,coil(j+1,k+1),.96,white,.42);
      a.beam(p,coil(j+1,k-1),.96,white,.42);
      if(k%3===0)a.beam(p,q,1.55,white,.52);
    }
    a.shell(low,high,0x6d9bba,-1,j===10);
    c.disc(-632,low[0][1],-714,14+22*sin((j+.5)*PI/11),high[0][1]);
  }
  for(const [px,pz,h,width,paint] of [
    [-616,-1040,154,58,0x8da5ad],[-683,-873,108,64,0x737f99],
    [-331,-1038,131,73,0x81bfce],[-260,-762,99,67,0x92716e],
    [-195,-974,187,58,0x819aa5],[-459,-626,87,83,0x8492b8],
    [-531,-1060,117,51,0x947e76],[-298,-636,116,69,0x7aa1ab]
  ]){
    a.box(px,(5+h)*.5,pz,width,h-5,width*.81,paint,-1);
    a.box(px,h,pz,width+1,2.36,width*.81+1,ivory,.31);
    a.box(px,h+3,pz,width*.66,6,width*.48,steel,.14);
    c.box(px,4,pz,width,width*.81,h+6);
  }
  a.finish();
}

function coastalWheel(ctx) {
  const a=architecture(ctx,'Tokyo Bay · observation wheel');
  const x=1990,z=2870,y=85,r=63;
  const {collision:c}=ctx;
  function p(i,d,s=r) {
    const t=i*PI/18;
    return [x+s*cos(t),y+s*sin(t),z+d];
  }
  for(let i=0;i<36;i++) {
    const col=[0xff8381,0x70d1ff,0xc5afef,0xffc776][i%4];
    a.beam(p(i,0),p(i+1,0),1.32,white,.61);
    a.beam(p(i,0),[x,y,z],.48,col,.76);
    c.beam(p(i,0),p(i+1,0),2.2);
    a.box(...p(i,0),4.65,5.9,6.2,col,.47);
  }
  for(const side of [-1,1]) {
    for(const b of [-1,1]){
      const p=[x+24*side,5,z+b*24],q=[x,y,z+b*4];
      a.beam(p,q,2.41,white,.52);
      c.beam(p,q,2.41);
    }
  }
  a.orb(x,y,z,5.6,0xff7676,1.44,12);
  a.finish();
}
export async function tokyo(ctx) {
  tokyoTower(ctx);
  await ctx.yieldIfBusy();
  skyTree(ctx);
  await ctx.yieldIfBusy();
  temple(ctx);
  await ctx.yieldIfBusy();
  westSide(ctx);
  await ctx.yieldIfBusy();
  coastalWheel(ctx);
  await ctx.yieldIfBusy();
  express(ctx,'Rainbow Bridge · Tokyo Bay',1550,58,2050,1680,-PI*.5,39,'suspension');
  await ctx.yieldIfBusy();
  express(ctx,'Sumida river bridge',inlet(-912),35,-912,1115,0,27,'suspension');
  await ctx.yieldIfBusy();
  lightway(ctx,'Shiba parkway',parkway,-730,1298,24,12);
  await ctx.yieldIfBusy();
  express(ctx,'Shinjuku expressway',-2540,22,-1368,2870,0,20);
}
