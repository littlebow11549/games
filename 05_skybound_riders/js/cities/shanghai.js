import {architecture} from './architecture.js?v=r52-ar122';
import {ferries} from './ferries.js?v=r52-ar122';
import {express} from './viaducts.js?v=r52-ar122';
import {lightway} from './lightways.js?v=r52-ar122';
import {huangpu,hash} from './profiles.js?v=r52-ar122';

const {cos,sin,PI,sqrt,atan2} = Math;
const blue=0x96e4ff, steel=0x98b3cd, ice=0xf2ebff, gold=0xffbd55;
const pink=0xff2488, violet=0x652c95, red=0xff4259;

function orientalPearl(ctx) {
  const a=architecture(ctx,'Oriental Pearl · rose mirrored spheres');
  const {collision:c}=ctx;
  const x=-310,z=110;
  const radial=(i,y,r)=>[x+sin(i*PI*2/3)*r,y,z+cos(i*PI*2/3)*r];
  a.ring(x,12,z,77,18,0x6c7c9e,-1,24,63);
  a.ring(x,21,z,65,1.7,gold,2.1,24);
  c.disc(x,4,z,74,22);
  for(let i=0;i<3;i++) {
    const low=radial(i,7,96),high=radial(i,91,23);
    a.beam(low,high,10,0xf790c7,.87,12,7.3); c.beam(low,high,9.2);
    const p=radial(i,20,14),q=radial(i,281,14);
    a.beam(p,q,6.2,0xdf3187,.81,12);
    c.beam(p,q,6.25);
    a.beam(radial(i,21,20),radial(i,279,20),.89,pink,2.2);
  }
  function globe(y,r,paint,lit,detail) {
    a.orb(x,y,z,r,paint,5.2,detail);
    for(const p of a.wheel(x,y,z,r+1,8))a.light(...p,r*.34,lit);
    for(let i=-3;i<=3;i+=3) {
      const rise=i*.196;
      const band=r*sqrt(1-rise*rise)+1;
      a.ring(x,y+r*rise,z,band,1.16,lit,.78,detail,band,false);
    }
    for (let i=-4;i<5;i++) {
      const h= i*.16;
      const band=r*sqrt(1-h*h)+.58;
      c.disc(x,y+r*(h-.11),z,band,y+r*(h+.11));
    }
    c.disc(x,y-r,z,r*.56,y+r);
    for(const s of [-1,1]) {
      a.ring(x,y+s*r*.74,z,r*.74,4,ice,.86,detail);
      a.ring(x,y+s*r*.83,z,r*.625,4,lit,.97,detail);
    }
  }
  globe(98,47,0x9b2459,pink,24);
  a.ring(x,108,z,49,7,0x322450,-1,24);
  for(let i=0;i<5;i++) {
    a.orb(x,157+18*i,z,17.8,violet,.81,12,9);
    a.ring(x,157+18*i,z,18.6,1.64,i%2?red:blue,2,16,18.6,false);
  }
  globe(277,33,0xce3269,0xff5794,24);
  a.ring(x,276,z,35,7,0x231357,-1,24);
  a.ring(x,327,z,8.74,74,steel,.66,12,6.1);
  c.disc(x,305,z,8.72,365);
  for(let i=0;i<8;i++) a.ring(x,310+i*6.8,z,10.16-i*.35,1,blue,1.6,12);
  globe(356,12,0xc83c85,ice,16);
  for(let i=0;i<13;i++){
    const r=5.6-i*.35;
    a.ring(x,370+i*8,z,r,8.2,i%2?pink:ice,1.2,12,r-.35);
  }
  a.orb(x,474,z,2.16,red,4.6,8);
  c.disc(x,365,z,4.4,474);
  a.finish();
}

function shanghaiTower(ctx) {
  const a=architecture(ctx,'Shanghai Tower · twisted double skin');
  const x=596,z=46;
  // Rounded triangular floor plates shrink and turn through 120 degrees.
  const seg=24;
  function floor(t){
    const r=74-38*t+3.4*sin(t*PI);
    return Array.from({length:seg},(_,i)=>{
      const f=i*2*PI/seg, d=r*(1+.105*cos(3*f));
      const angle=f+t*2.094+.65;
      return [x+sin(angle)*d,5+632*t,z+cos(angle)*d];
    });
  }
  const sections=27;
  for(let i=0;i<sections;i++) {
    const lo=floor(i/sections),hi=floor((i+1)/sections);
    a.shell(lo,hi,i>24?0x99c9d9:0x547acc,-5,false);
    for(let j=0;j<seg;j+=2){
      a.beam(lo[j],hi[j],j%8===0?1.84:.56,j%8===0?blue:steel,j%8===0?1.94:.32);
    }
    if(i%3===2 || i>=25){
      for(let j=0;j<seg;j++){
        if(i>=25 && j%3===0)a.light(...hi[j],14,blue);
        a.beam(hi[j],hi[(j+1)%seg],i>=25?2.1:1.12,i>=25?ice:blue,i>=25?2.9:1.26);
      }
    }
    ctx.collision.disc(x,lo[0][1],z,74.8-i*1.3,hi[0][1]);
  }
  a.shell(floor(.993),floor(1),ice,.82);
  a.ring(x,22,z,103,36,0x3f527d,-1,24,86);
  a.ring(x,41,z,88,2.35,0x398dff,3,24);
  ctx.collision.disc(x,4,z,102,42);
  a.finish();
}

function worldFinancialCenter(ctx) {
  const a=architecture(ctx,'World Financial Center · open sky gate');
  const {collision:c}=ctx;
  const x=210,z=-32;
  const base=a.corners(x,5,z,121,94);
  const crown=a.corners(x,425,z,87,32);
  a.shell(base,crown,0x416d9e,-1);
  for(let i=0;i<4;i++) a.beam(base[i],crown[i],2.26,blue,1.93);
  for(let i=0;i<10;i++) c.box(x,5+i*42,z,121-3.4*i,94-6.2*i,47+i*42);
  for(const s of [-1,1]){
    const p=a.corners(x+s*32,425,z,23,32), q=a.corners(x+s*40,481,z,10,23);
    a.shell(p,q,steel,.78);
    for(let i=0;i<4;i++) a.beam(p[i],q[i],1.29,ice,2.62);
    for(let i=0;i<5;i++) c.box(x+s*(32+i*1.6),425+i*11,z,23-i*2.6,32-i*1.8,437+i*11);
    a.beam([x,84,z+41.8],[x+s*41,422,z+16],1.7,0x2699ff,1.92);
  }
  for(let i=0;i<29;i++){
    const t=i/28, w=40.3*t;
    const center=z+43.8-25.6*t;
    a.beam([x-w,84+337*t,center],[x+w,84+337*t,center],1.26,0x1474ff,1.34);
  }
  a.box(x,488,z,93,14,25,0x6482ae,-1);
  a.box(x,496,z,94,2,27,blue,2.7);
  a.box(x,481,z,92,2,26,ice,2);
  a.box(x,425,z,92,2.1,34,ice,2);
  c.box(x,479,z,94,26,498);
  a.finish();
}

function jinMao(ctx) {
  const a=architecture(ctx,'Jin Mao · stepped crown');
  const x=390,z=134;
  let base=5;
  for(let i=0;i<12;i++) {
    const r=48-i*3.04, h=48-i*3.47;
    a.ring(x,base+h*.5,z,r,h,0x81726a,-1,8);
    a.ring(x,base+h-.6,z,r+1.24,2.1,gold,1.71,8);
    const corners=a.wheel(x,base,z,r,8);
    for(let j=0;j<8;j++){
      const p=corners[j], top=[p[0],base+h+2,p[2]];
      a.beam(p,top,1.82,0xffe0a9,.98,4);
    }
    ctx.collision.disc(x,base,z,r+.5,base+h);
    base+=h;
  }
  a.ring(x,base+14,z,13,29,0xffc487,1.25,8,4.1);
  a.ring(x,402,z,3.58,45,ice,1.3,8,.81);
  a.orb(x,425,z,1.62,red,3.9,8);
  ctx.collision.disc(x,base,z,12,base+26);
  ctx.collision.disc(x,base+26,z,3.59,426);
  a.finish();
}

function bund(ctx) {
  const a=architecture(ctx,'The Bund · stone colonnades and customs clock');
  const {collision:c}=ctx;
  for(let i=-12;i<=11;i++){
    const x=i*95+26,z=huangpu(x)+451;
    const angle=atan2(huangpu(x-4)-huangpu(x+4),8);
    const h=30+Math.floor(hash(i,3,99)*5)*4;
    const local=(u,y,v)=>[x+cos(angle)*u+sin(angle)*v,y,z-sin(angle)*u+cos(angle)*v];
    const wall=(u,y,v,w,t,d,col,e)=>a.box(...local(u,y,v),w,t,d,col,e,angle);
    wall(0,h*.5+5,0,87,h,54,0xbd9776,-2);
    c.box(x,4,z,87,54,h+6,angle);
    for(const y of [10,18,h+2,h+5]) wall(0,y,0,89,1.82,56,0xffce8a,.89);
    for(let j=-5;j<=5;j++) wall(j*8,h*.5+9,-28,2,h-7,3.8,0xffe3ac,.68);
    wall(0,7,-58,99,1.06,12,0xb3988c,.31);
    wall(0,7.57,-64,99,1.2,1.2,gold,1.92);
    if(i===-3 || i===5){
      const y=h+35;
      wall(0,h+20,0,26,41,24,0xffc474,.41);
      wall(0,y-2,0,30,2,28,0xffce98,1.77);
      wall(0,y+8,0,31,2,29,gold,1.68);
      a.orb(...local(0,y+10,0),13,0x83aa9d,.75,16,12);
      a.beam(local(0,y+13,0),local(0,y+36,0),.94,gold,2.3);
      const face=local(0,y+3,-14);
      for(let k=0;k<16;k++) {
        const point=i=>local(4.3*sin(i*PI/8),y+3+4.3*cos(i*PI/8),-14);
        a.tri(face,point(k),point(k+1),ice,1.83);
      }
      wall(0,y+3,-14.2,.63,6,.4,0x2a2740,0);
      wall(1.4,y+3,-14.3,3,.6,.42,0x2a2740,0);
      c.box(x,h+4,z,28,26,y+25,angle);
    } else if(i%4===0) {
      a.orb(x,h+5,z,16,0x6eab91,.44,16,16);
      c.disc(x,h+5,z,16,h+21);
    }
  }
  a.finish();
}

function quays(ctx) {
  const a=architecture(ctx,'Lujiazui · quaysides and pavilion');
  for(const edge of [-1,1]) {
    for(let x=-1510;x<1420;x+=50) {
      const p=[x,5.2,huangpu(x)+edge*384],q=[x+50,5.2,huangpu(x+50)+edge*384];
      a.beam(p,q,1.29,edge>0?0xff8c27:0xffa235,1.36);
      a.light(...p,7.37,edge>0?gold:blue);
      a.beam([x,2,p[2]],[x+50,2,q[2]],3.3,0x74647e,.31);
    }
  }
  a.ring(-66,18,189,78,26,0x495c95,-1,20,64);
  a.orb(-66,33,189,66,0x6b96b9,.48,20,23);
  a.ring(-66,28,189,72,2.4,0xc485ff,2.24,20);
  ctx.collision.disc(-66,5,189,75,52);
  for(let i=-13;i<14;i++){
    const x=i*38,z=huangpu(x)-401;
    a.ring(x,10,z,1.08,11,steel,.11,6);
    a.light(x,16,z,10.5,i%3?0xff8a33:0xe5368e);
    a.orb(x,16,z,.95,0xffb64a,1.4,6);
  }
  a.finish();
}

function waterfront(ctx) {
  const a=architecture(ctx,'Pudong · finance and waterfront');
  const {collision:c}=ctx;
  for (const [x,z,w,h,col] of [
    [-553,45,63,180,pink],[-452,-171,53,137,ice],[-173,9,54,157,blue],
    [-66,-175,76,204,pink],[63,-145,61,180,ice],[23,54,54,117,blue],
    [117,131,51,146,pink],[250,172,61,89,blue],[376,-184,73,179,ice],
    [463,-52,49,203,pink],[701,-188,58,177,blue],
    [-561,342,65,95,blue],[-471,214,48,72,pink],
    [-545,510,62,62,warmAmber],[-412,475,61,48,pink],[-279,398,51,56,blue],
    [139,311,53,41,blue],[-3,346,54,43,pink]
  ]) {
    const d=w*.79;
    const height=h+5;
    const seed=hash(Math.round(x),Math.round(z),57);
    const cladding=seed<.36?0x526591:seed<.68?0x234d63:0x785576;
    const podium=Math.min(19,h*.27);
    a.box(x,5+podium*.5,z,w,podium,d,0x5f6781,-2);
    a.box(x,5+podium+(h-podium)*.5,z,w-.16,h-podium,d-.16,cladding,seed<.35?-3:-1);
    a.box(x,5+podium,z,w+.26,.69,d+.26,seed<.45?gold:ice,.85);
    a.box(x,height,z,w+2,2.1,d+2,col,1.15);
    a.box(x,height+6,z,w*.78,10.2,d*.62,0x584974,-1);
    for (const side of [-1,1]) {
      a.box(x+w*.48*side,h*.5+5,z+d*.501,1.13,h,1.57,col,.92);
      a.light(x+w*.4*side,height+2,z+d*.51,6.8+seed*3,col);
      // Flush metal returns catch alternating harbour lights.
      a.box(x+w*.28*side,5+podium*.5,z+d*.5,.88,podium,.42,0xeff4f7,.38);
      a.box(x+w*.49*side,h*.5+5,z-d*.43,.92,h,.83,col,.56);
    }
    c.box(x,5,z,w,d,height+11);
  }
  // A colonnaded hall facing the river and a glass conservatory.
  a.box(-116,23,424,122,36,70,0x534557,-2);
  a.box(-116,42,424,126,3.4,73,0xffac59,1.52);
  a.box(-116,8,424,126,5.5,73,0xffbe65,1.62);
  c.box(-116,5,424,126,74,44);
  for(let i=-5;i<=5;i++) {
    a.box(-116+i*11,24,460,3.7,31,3.2,0xffc28e,1.18);
    a.light(-116+i*11,10,463,9,gold);
  }
  a.orb(-203,24,465,48,0x1e478c,-1,16,31);
  c.disc(-203,5,465,43,55);
  a.ring(-203,19,465,48,3.21,gold,1.31,16);
  a.finish();
}
const warmAmber=0xff8a24;

export async function shanghai(ctx) {
  orientalPearl(ctx);
  await ctx.yieldIfBusy();
  shanghaiTower(ctx);
  await ctx.yieldIfBusy();
  worldFinancialCenter(ctx);
  await ctx.yieldIfBusy();
  jinMao(ctx);
  await ctx.yieldIfBusy();
  bund(ctx);
  await ctx.yieldIfBusy();
  waterfront(ctx);
  await ctx.yieldIfBusy();
  quays(ctx);
  ctx.ferries=ferries(ctx);
  await ctx.yieldIfBusy();
  lightway(ctx,'Bund · riverside avenue',x=>huangpu(x)+411,-1200,1250,7,9.4,true);
  await ctx.yieldIfBusy();
  express(ctx,'Huangpu · west crossing',-1824,40,huangpu(-1824),1420,-PI*.5,40,'cables');
  await ctx.yieldIfBusy();
  express(ctx,'Huangpu · east crossing',1672,44,huangpu(1672),1510,-PI*.5,44,'arch');
}
