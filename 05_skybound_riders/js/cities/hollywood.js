import {architecture} from './architecture.js?v=r52-ar122';
import {express} from './viaducts.js?v=r52-ar122';
import {lightway} from './lightways.js?v=r52-ar122';
import {signal,pacific,valleyRoad,la,canyonWay,hash} from './profiles.js?v=r52-ar122';

const {cos,sin,PI,hypot,atan2}=Math;
const white=0xfffae7, iron=0x665644, stone=0xd1b08e;
const warm=0xffb143, mint=0x7bdaf7;
const strokes = {
  H:[[[0,0],[0,1]],[[1,0],[1,1]],[[0,.5],[1,.5]]],
  O:[[[.24,0],[.76,0],[1,.18],[1,.82],[.76,1],[.24,1],[0,.82],[0,.18],[.24,0]]],
  L:[[[0,1],[0,0],[1,0]]],
  Y:[[[0,1],[.5,.54],[1,1]],[[.5,.54],[.5,0]]],
  W:[[[0,1],[.2,0],[.5,.63],[.8,0],[1,1]]],
  D:[[[0,0],[.68,0],[1,.19],[1,.81],[.68,1],[0,1],[0,0]]]
};
function hillside(ctx){
  const a=architecture(ctx,'Hollywood · hillside lettering and radio mast');
  const {field,collision:c}=ctx;
  let stride=-238;
  for(const glyph of 'HOLLYWOOD'){
    const w=glyph==='W'? 51:glyph==='L'?27:35;
    const x=signal.x+stride, z=signal.z+stride*.083+2*sin(stride*.025);
    const y=field.heightAt(x,z)+12;
    const pos=(u,v)=>[x+u*w,y+v*56,z+u*w*.083];
    // Each white panel has a solid edge and a steel A-frame behind it.
    for(const path of strokes[glyph]){
      for(let i=1;i<path.length;i++){
        const p=pos(...path[i-1]),q=pos(...path[i]);
        const dx=q[0]-p[0],dy=q[1]-p[1],l=hypot(dx,dy);
        const edge=(t,s)=>{
          const u=t*dx-s*dy/l;
          return [p[0]+u,p[1]+t*dy+s*dx/l,p[2]+u*.083];
        };
        const m=3.54/l;
        const corners=[edge(-m,-4.78),edge(1+m,-4.78),edge(1+m,4.78),edge(-m,4.78)];
        a.quad(...corners,white,1.15);
        const back=corners.map(([x,y,z])=>[x,y,z-1.2]);
        a.quad(...back.slice().reverse(),stone,.22);
        for(let k=0;k<4;k++){
          const j=(k+1)%4;
          a.quad(corners[k],back[k],back[j],corners[j],ivoryEdge,.28);
        }
        c.beam(p,q,4.87);
      }
    }
    for(const u of [.12,.88]){
      const foot=pos(u,-.51), tip=pos(u,.95);
      foot[2]-=12; tip[2]-=2;
      a.beam(foot,tip,1.51,iron);
      a.beam(pos(u,-.39),tip,1.18,iron);
      c.beam(foot,tip,1.25);
    }
    stride+=w+18.2;
  }
  const x=577,z=-712,y=field.heightAt(x,z);
  for(let k=0;k<8;k++){
    const r=11-k*1.1;
    const low=a.wheel(x,y+17*k,z,r,3),hi=a.wheel(x,y+17*(k+1),z,r-1.1,3);
    for(let i=0;i<3;i++){
      const paint=k%2?white:0xe85432;
      a.beam(low[i],hi[i],1.1,paint,.34);
      a.beam(low[i],hi[(i+1)%3],.62,paint,.17);
    }
  }
  a.orb(x,y+136,z,1.92,0xff341c,3.73,8);
  c.disc(x,y,z,7.44,y+136);
  for(let i=0;i<4;i++){
    const px=x-36+i*21,py=field.heightAt(px,z+22),pz=z+22;
    a.box(px,py+4,pz,18,12,14,i%2?stone:0xd3c2ab,.3);
    a.box(px,py+10,pz,19,1,15,iron,.15);
    c.box(px,py-2,pz,18,14,py+10);
    a.beam([px,py+10,pz],[px,py+21,pz],.47,iron,.14);
    a.orb(px,py+19,pz,3.6,white,.24,12,3.2);
  }
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const py=y+21+i*23, px=x+side*(10-i*1.5);
      a.orb(px,py,z+5,4.62-i*.61,white,.36,10,4.27-i*.35);
    }
  }
  a.finish();
}
const ivoryEdge=0xc4b9a1;

// Terraced houses follow the local grade. A retaining wall meets the low
// side of each lot and the upper floor looks out over the canyon road.
function canyon(ctx){
  const a=architecture(ctx,'Beachwood · terraces and pools');
  const {collision:c,field}=ctx;
  function house(x,z,k){
    const rnd=i=>hash(k,i,188);
    x+=9*(rnd(12)-.5);
    z+=11*(rnd(13)-.5);
    const w=24+13*rnd(1),d=15+8*rnd(2);
    const level=field.heightAt(x,z)+3.6;
    const angle=(rnd(3)-.5)*.54;
    const paint=[0xd5aa81,0xd8c1b0,0x907663,0xc1a67f][k%4];
    const h=6.4+3.3*rnd(4);
    const tiled=rnd(10)>.55,tall=rnd(5)>.49;
    const place=(u,y,v)=>[x+cos(angle)*u+sin(angle)*v,level+y,z+cos(angle)*v-sin(angle)*u];
    const box=(u,y,v,width,height,depth,col,e)=>a.box(...place(u,y,v),width,height,depth,col,e,angle);
    const hit=(u,y,v,width,depth,top)=>c.box(...place(u,y,v),width,depth,level+top,angle);
    const roof=[0x7b4026,0x954c32,0x58352b,0x45353b][k%4];
    const side=rnd(7)>.5 ? -1:1;
    const face=d*.5,base=d*.5+10;
    box(0,-5.5,4,w+4.5,11,d+10,0x6a4431,.04);
    box(0,.25,4,w+6,.81,d+12,paint,.22);
    box(0,h*.5,0,w,h,d,paint,.18);
    box(0,h+.35,0,w+4,.86,d+4,0x523f38,.09);
    hit(0,-11,4,w+6,d+12,.67);
    hit(0,0,0,w+2,d+2,h+1.5);
    box(0,h*.5,face,w*.88,h*.71,.39,0x432f29,.06);
    const n=rnd(14)>.54?6:4;
    for(let i=0;i<n;i++){
      const px=(i+.5-.5*n)*w*.84/n;
      const lit=rnd(17+i)>.39;
      const col=lit?(k%3?0xff9335:0xffc275):0x40506b;
      box(px,h*.52,face+.18,w*.74/n,h*.53,.24,col,lit ? .31+.43*rnd(27+i):.02);
    }
    if(rnd(6)>.53){
      box(-3,.67,face+5,w*.59,.23,5.56,0x46aece,.47);
      box(-3,.85,face+5,w*.54,.15,4.61,0x326f91,.27);
    }else {
      box(0,-1,base-.74,w+6,3.8,1.64,paint,.12);
      box(side*w*.31,1.38,face+5,w*.31,1.73,6.63,0x425327,.06);
    }
    if(tall){
      box(5*side,h+3.6,-3,w*.62,6.5,d*.72,paint,.21);
      box(5*side,h+3.9,-3+d*.36,w*.49,4.16,.43,0x915522,.42);
      box(5*side,h+7.21,-3,w*.68,.95,d*.81,0x574439,.16);
      hit(5*side,h,-3,w*.65,d*.81,h+7.71);
    }
    if(tiled){
      const width=tall ? .68*w:w+4,depth=tall ? .81*d:d+4;
      const y=tall?h+7.54:h+.74,px=tall?5*side:0,pz=tall?-3:0;
      const corners=a.corners(...place(px,y,pz),width,depth,angle);
      const left=place(px-width*.31,y+4.3,pz),right=place(px+width*.31,y+4.3,pz);
      a.quad(corners[0],corners[1],right,left,roof,.16);
      a.quad(corners[2],corners[3],left,right,roof,.16);
      a.tri(corners[1],corners[2],right,roof,.17);
      a.tri(corners[3],corners[0],left,roof,.17);
      hit(px,y,pz,width*.82,depth*.73,y+3.95);
    }else{
      box(-side*w*.26,h+1.43,-d*.16,w*.19,1.58,d*.38,stone,.16);
    }
    // White coping and a deep return under the roof anchor each home on
    // its retaining wall even on the mobile mesh.
    box(0,.96,base-.37,w+3,.38,.76,0xe2c5a0,.31);
    box(-side*w*.22,-2.2,base-.96,w*.42,4,.25,0x453538,.03);
    box(0,h-.3,face+1.48,w*.91,.77,2.6,tiled?roof:ivoryEdge,.22);
    if(ctx.quality==='low')return;
    // Patio rails and garage lights for the close approach.
    box(-side*w*.22,-.49,base-.79,w*.42,.24,.46,0xda7c48,.59);
    for(const s of [-1,1]) {
      box(s*(w*.5+2),1.5,face+5,.45,2.56,9.4,0x584036,.11);
      box(s*w*.37,h*.54,face+2,.58,h,1.14,paint,.19);
    }
  }
  for(let i=0;i<12;i++) {
    const x=-119+i*64;
    house(x,canyonWay(x)-51+6*sin(i*3),i);
    house(x+15,canyonWay(x+15)+45+7*cos(i*3.33),i+13);
    if(i>1 && i%3!==0)house(x,164+14*cos(i),i+28);
  }
  // Parked cars and low planting along the flat valley blocks make the
  // scale of the approach legible. No object reaches the flight floor.
  for(let row=1;row<=3;row++)for(let k=-13;k<=13;k++){
    const x=k*13+6*hash(k,row,42),z=row*152;
    const side=hash(k,row,21)>.5?1:-1;
    const y=field.heightAt(x,z+side*6.45);
    if(Math.abs(y-5)>.01||Math.abs(x%152)<16||hash(k,row,217)<.37)continue;
    const tint=[0xafaeb0,0xd5b176,0x384359,0x8d3326][Math.floor(hash(k,row,61)*4)];
    const lane=z+side*6.45;
    a.box(x,y+.56,lane,4.8,.74,1.95,tint,.14);
    a.shell(a.corners(x,y+.92,lane,3.46,1.88),a.corners(x,y+1.58,lane,2.07,1.55),0x253347,.26);
    a.box(x,y+1.61,lane,2.13,.12,1.61,tint,.1);
    if(field.heightAt(x,z+side*14)===5){
      a.orb(x,5.72,z+side*14,2.97,0x566333,.13,5,1.28);
      a.orb(x+3,5.68,z+side*13.65,2.32,0x394829,.17,5,1.06);
    }
  }
  for(let x=-160;x<=630;x+=26) {
    const z=canyonWay(x)+8, y=field.heightAt(x,z);
    a.beam([x,y-1,z],[x,y+6.3,z],.21,iron,.26);
    a.orb(x,y+6.3,z,.54,0xff8d32,2.86,6);
    a.light(x,y+6.3,z,7.36,warm);
  }
  a.finish();
}

function downtown(ctx) {
  const a=architecture(ctx,'Los Angeles · downtown financial district');
  const {collision:c}=ctx;
  const {x,z}=la;
  const levels=[5,41,109,174,227,261,281,295,310];
  for(let i=1;i<levels.length;i++){
    const bottom=levels[i-1],top=levels[i];
    const r=52-i*3.46;
    a.ring(x,(bottom+top)*.5,z,r,top-bottom,0x6e858e,-1,16);
    a.ring(x,top,z,r+1.15,3.1,white,.33,16);
    const lo=a.wheel(x,bottom,z,r+.43,16),hi=a.wheel(x,top,z,r+.43,16);
    for(let j=0;j<16;j++)a.beam(lo[j],hi[j],i>5 ? .98:1.36,stone,.22);
    c.disc(x,bottom,z,r+1,top+1.8);
  }
  a.ring(x,313,z,25,4,warm,1.63,16);
  a.ring(x,315,z,19,1.6,0x6e8193,.3,16);
  for(const s of [-1,1])a.box(x+s*5,316,z,2,.41,14,white,.75);
  a.box(x,316,z,11,.41,2,white,.62);
  c.disc(x,310,z,25,317);

  const west=x-188,north=z-116;
  const bottom=a.corners(west,5,north,94,67);
  const upper=a.corners(west,270,north,87,59);
  const crest=a.corners(west,312,north-17,85,21);
  a.shell(bottom,upper,0x527695,-1);
  a.shell(upper,crest,0x668aa4,-1);
  for(let i=0;i<4;i++){
    a.beam(bottom[i],upper[i],1.44,white,.56);
    a.beam(upper[i],crest[i],1.74,mint,.97);
  }
  a.ring(west+30,330,north-19,3,53,white,.74,8,1.31);
  a.orb(west+30,357,north-19,1.73,0xff3422,4.1,8);
  c.box(west,5,north,94,67,274);
  c.box(west,274,north-8,88,45,312);
  c.disc(west+30,304,north-19,2.9,357);
  for(const [dx,dz,h,w,paint] of [
    [217,-65,243,76,0xb39a86],[240,104,167,69,0x56576a],
    [93,206,207,62,0x77a2b1],[173,-227,118,75,0x787784],
    [-147,153,112,82,0x907767],[-255,231,89,87,0x736a66],
    [-99,-238,179,73,0x787187],[50,-170,140,62,0x647d8d]
  ]){
    a.box(x+dx,4+h*.5,z+dz,w,h,w*.82,paint,-1);
    a.box(x+dx,5+h,z+dz,w+2,2,w*.82+1,white,.37);
    a.ring(x+dx,7+h,z+dz,16,4,0x9e9992,.18,12);
    a.ring(x+dx,9+h,z+dz,17,1,warm,1.16,12);
    c.box(x+dx,4,z+dz,w,w*.82,h+9);
  }
  a.finish();
}

function interchange(ctx) {
  const a=architecture(ctx,'Santa Monica freeway · cloverleaf');
  const c=ctx.collision;
  const x=1368,z=1368;
  for(const s of [-1,1]){
    for(const b of [-1,1]){
      function arc(i) {
        const q=PI*1.5*i/18;
        return [x+s*(110-94*cos(q)),33-i*.85,z+b*(110-94*sin(q))];
      }
      for(let i=0;i<18;i++){
        const p=arc(i),q=arc(i+1);
        const u=(q[0]+p[0])*.5,v=(p[1]+q[1])*.5,w=(p[2]+q[2])*.5;
        const len=hypot(q[0]-p[0],q[2]-p[2]);
        const angle=atan2(p[2]-q[2],q[0]-p[0]);
        a.box(u,v,w,len+1.61,2.2,12.8,0x4a4d54,.06,angle);
        c.box(u,v-1.1,w,len,12.8,v+1.8,angle);
        for (const side of [-1,1]){
          a.box(u+side*sin(angle)*6,v+1.5,w+side*cos(angle)*6,len+1.46,.94,.9,warm,.79,angle);
        }
        if(i%4===1){
          a.ring(u,v*.5,w,2.65,v,stone,.07,6);
          c.disc(u,4,w,2.64,v);
        }
      }
    }
  }
  a.finish();
}
function pier(ctx) {
  const a=architecture(ctx,'Pacific · timber pier');
  const c=ctx.collision;
  const z=3270,x=pacific(z);
  a.box(x-123,9,z,422,2.2,37,0xa98163,.21);
  c.box(x-123,7.9,z,422,37,10.3);
  for(let i=0;i<17;i++) {
    for(const side of [-1,1]) {
      const px=x+76-i*25,pz=z+side*17;
      a.ring(px,1.5,pz,1.61,13.8,0x705646,.09,6);
      c.disc(px,-5,pz,1.65,9);
      a.ring(px,12,pz,.44,6,iron,.08,6);
      a.orb(px,15,pz,.94,warm,3.32,6);
    }
  }
  for(let k=0;k<4;k++) {
    const cx=x-292+k*42;
    a.box(cx,14.5,z,33,9,21,k%2?0xd6b58b:0x978399,-2);
    a.box(cx,20,z,36,2,24,k%2?0x7d8fb6:0xdb6245,.27);
    c.box(cx,10,z,34,22,21);
  }
  // The wheel stands on a separate pile-supported deck beside the midway.
  const wx=x-221,wz=z-48,wy=55,r=35;
  a.box(wx,9,wz,80,2.3,67,0xb5824c,.22);
  c.box(wx,7.82,wz,80,67,10.17);
  const ring=(i,offset)=>{
    const t=i*PI/12;
    return [wx+r*cos(t),wy+r*sin(t),wz+offset];
  };
  for(const s of [-1,1]){
    for(const b of [-1,1]){
      const px=wx+29*s,pz=wz+27*b;
      a.ring(px,-.25,pz,1.64,17.5,iron,.23,6);
      c.disc(px,-8,pz,1.69,10);
      const p=[px,10,pz],q=[wx,wy,wz+b*4];
      a.beam(p,q,1.74,ivoryEdge,.84);
      c.beam(p,q,1.78);
    }
    for(let i=0;i<24;i++){
      const p=ring(i,s*4),q=ring(i+1,s*4);
      a.beam(p,q,.63,s>0?warm:mint,1.73);
      a.beam(p,[wx,wy,wz+s*3],.27,stone,.64);
      c.beam(p,q,.92);
      if(s<0)continue;
      const [px,py,pz]=ring(i,0);
      a.box(px,py,pz,3.77,3.48,6.3,[warm,0xf66262,mint][i%3],1.32);
      c.box(px,py-1.75,pz,3.81,6.39,py+1.75);
      a.orb(...p,.49,0xffd379,3.21,6);
    }
  }
  a.beam([wx,wy,wz-5],[wx,wy,wz+5],4.3,warm,1.72,12);
  c.disc(wx,wy-4,wz,5.3,wy+4);
  a.finish();
}
export async function hollywood(ctx) {
  hillside(ctx);
  await ctx.yieldIfBusy();
  downtown(ctx);
  await ctx.yieldIfBusy();
  canyon(ctx);
  await ctx.yieldIfBusy();
  interchange(ctx);
  await ctx.yieldIfBusy();
  pier(ctx);
  await ctx.yieldIfBusy();
  express(ctx,'Hollywood freeway',1368,34,2340,3890,-PI*.5,37);
  await ctx.yieldIfBusy();
  express(ctx,'Santa Monica freeway',398,18,1368,6650,0,38);
  await ctx.yieldIfBusy();
  lightway(ctx,'Golden State · canyon approach',valleyRoad,-1820,1240,36,21);
}
