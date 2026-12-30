import {architecture} from './architecture.js?v=r54-world';
import {lightway} from './lightways.js?v=r54-world';
import {express} from './viaducts.js?v=r54-world';
import {tamsui,keelung,tamsuiWidth,xinyiCurve} from './profiles.js?v=r54-world';

const jade=0x239188, deep=0x125c5e, pale=0xb4d0bc, trim=0x8bb7a9;
const gold=0xffa53f, sky=0x56f9ea;
const theta=-.53;
function tier(x,z,y,w) {
  const r=w*.5,b=r*.77;
  return [[-b,r],[b,r],[r,b],[r,-b],[b,-r],[-b,-r],[-r,-b],[-r,b]].map(([i,j])=>[x+i*Math.cos(theta)+j*Math.sin(theta),y,z+j*Math.cos(theta)-i*Math.sin(theta)]);
}
export function tower(ctx,x=76,z=76) {
  const a=architecture(ctx,'Taipei 101 · eight bamboo sections');
  const {collision:c}=ctx;
  function drum(y,h,w,top,paint,mode=0) {
    a.shell(tier(x,z,y,w),tier(x,z,y+h,top),paint,mode);
  }
  const plunge=(y,w,h)=>c.box(x,y,z,w,w,y+h,theta);
  a.box(x,5.8,z,156,1.8,136,0x8b9288);
  a.box(x+59,17,z-5,113,26,140,0x788590,-2);
  c.box(x+59,4,z-5,113,140,30);
  for(let i=0;i<3;i++) a.box(x+59,12+i*9,z-5,116,1.5,143,trim,.42);
  if(ctx.mapped){
    // Glazed skylights and continuous parapets break up the broad podium roof.
    a.box(x+59,30.85,z-5,112,.3,139,0x46515c,.18);
    for(const side of [-1,1]){
      a.box(x+59,31.25,z-5+side*69,113,.75,1.5,0xb58e61,.94);
      a.box(x+59+side*56,31.25,z-5,1.3,.75,138,0xabab9e,.89);
    }
    for(let bay=0;bay<3;bay++){
      const sx=x+67+bay*17;
      a.box(sx,31.25,z-7,14,.72,78,0x527e89,.27);
      for(let rib=-6;rib<=6;rib++)a.box(sx,31.8,z-7+rib*6,14.4,.62,.75,0x78858a,.35);
      for(const side of [-1,1])a.box(sx+side*7,31.8,z-7,.65,.55,79,0xc4a372,.78);
    }
    for(let i=0;i<6;i++)a.box(x+53+i*10,32.1,z+44,7,2.8,10,0x737d81,.15);
    c.box(x+59,30,z-5,113,140,31.95);
    c.box(x+78,31,z+44,58,10,33.5);
  }
  drum(5,99,101,69,deep,ctx.mapped?-4:-1);
  if(ctx.mapped){
    for(let y=35;y<85;y+=12){
      const w=102-(y-5)*32/99;
      drum(y,.85,w,w,trim,.15);
    }
  }
  for(let k=0;k<5;k++) plunge(5+k*20,101-6.3*k,20);
  const base=tier(x,z,5,101), neck=tier(x,z,104,69);
  for(let i=0;i<8;i++) a.beam(base[i],neck[i],1.4,trim,.17);
  for(let j=0;j<3;j++) drum(86+j*6,2,78,82,pale,.48);

  for(let k=0;k<8;k++) {
    const y=105+k*40.1;
    drum(y,34.7,65,78,jade,ctx.mapped?-5:-4);
    if(ctx.mapped){
      // Eight horizontal floor divisions per section, with deeper spandrels
      // and a slim brushed-metal lip instead of a solid glowing cornice.
      for(let floor=1;floor<8;floor++){
        const width=65+13*floor/8+.4;
        drum(y+floor*34.7/8,.32,width,width,0x5d8787,.18);
      }
      drum(y+37.15,.31,83.45,83.5,0xffcb81,.83);
    }
    drum(y+34.7,2.6,78,83,deep,.04);
    if(ctx.mapped){
      // Folded aluminium returns under each cornice catch a narrow band of
      // the sky. The shadow gap separates them from the roof above.
      drum(y+35.28,.56,79.6,81.05,0x6d938d,.22);
      drum(y+36.28,.71,81.25,82.9,0x153336,.045);
    }
    drum(y+37.3,1.72,83,81,ctx.mapped?0x808f88:gold,ctx.mapped?.25:2.21);
    drum(y+38.5,1.8,75,65,deep,.04);
    const bottom=tier(x,z,y,65), top=tier(x,z,y+37.7,82);
    for(let j=0;j<8;j++) {
      const t=top[j], b=bottom[j];
      a.beam(b,t,.96,deep,.25);
      if(j%2) a.light(...t,7.45,0xff4e19);
      a.beam(t,[x+(t[0]-x)*1.11,t[1]+4,z+(t[2]-z)*1.11],1.21,ctx.mapped?0xc49f68:gold,ctx.mapped?.5:1.23,4,.38);
      if(j%2===0) continue;
      const j0=j-1;
      const ribs=ctx.mapped?10:5;
      for(let line=1;line<ribs;line++) {
        const u=line/ribs;
        const p=t.map((v,i)=>v*u+top[j0][i]*(1-u));
        const q=b.map((v,i)=>v*u+bottom[j0][i]*(1-u));
        const spine=ctx.mapped&&(line===2||line===8);
        a.beam(p,q,spine?.48:ctx.mapped?.225:.37,spine?0x6a837b:trim,spine?.32:.17);
      }
    }
    plunge(y,72,20); plunge(y+20,80,20.2);
  }
  for(let i=0;i<4;i++){
    const phi=theta+i*Math.PI/2, s=Math.sin(phi), co=Math.cos(phi);
    const medallion=(r,d,col)=>a.beam([x+37*s,103,z+37*co],[x+d*s,103,z+d*co],r,col,.53,24);
    // Copper cash medallions at the base of the upper sections.
    const far=[x+43*s,103,z+43*co];
    medallion(9.5,43,gold);

    a.box(...far,12.7,12.7,1.5,gold,.35,phi);
    a.box(x+44*s,103,z+44*co,6.3,6.3,1.2,deep,.11,phi);
  }
  a.ring(x,105,z,38,1,trim,.2,24);
  drum(425,21,49,49,deep,-1);
  drum(445,5,55,62,trim,.58);
  drum(450,2,62,58,ctx.mapped?0xf8c875:sky,ctx.mapped?.98:1.63);
  for(const p of tier(x,z,451,63))a.light(...p,6,sky);
  drum(452,22,27,27,jade,ctx.mapped?-.95:.4);
  for(let i=0;i<4;i++) drum(456+i*5,ctx.mapped?.81:1.57,29+i,31+i,ctx.mapped?0x96d5c7:sky,ctx.mapped?.8:1.54);
  drum(475,5,33,16,trim,.58);
  a.ring(x,493,z,5,31,gold,1.17,12,1.46);
  a.ring(x,510,z,1.52,6,pale,.9,8,1.05);
  a.orb(x,513,z,1.55,0xff4340,4,8);
  plunge(425,55,27); plunge(452,30,28); c.disc(x,480,z,4.64,514);
  a.finish();
}

function centre(ctx) {
  const {collision:c}=ctx;
  const a=architecture(ctx,'Xinyi · crystalline towers');
  for(const [x,z,w,d,h,paint] of [
    [532,-228,81,67,275,0x6694a7],[654,-249,49,61,173,0x6895ac],
    [403,-104,56,55,126,0x8d908b],[415,-381,67,68,156,0x687688],
    [671,-84,74,59,91,0x526a8c],[530,-64,43,62,79,0x748287]
  ]) {
    const base=a.corners(x,5,z,w,d),middle=a.corners(x,h*.81,z,w*.91,d);
    const top=a.corners(x+5,h,z,w*.51,d*.7);
    a.shell(base,middle,paint,-1);
    a.shell(middle,top,paint,-1);
    for(let i=0;i<4;i++){
      a.beam(base[i],middle[i],1.88,0xffab45,1.72);
      a.beam(middle[i],top[i],1.82,0xffbe6b,1.58);
    }
    a.box(x+5,h+.5,z,w*.55,1,d*.71,0xffd390,1.8);
    c.box(x,5,z,w,d,h*.81); c.box(x,h*.81,z,w*.83,d*.9,h);
  }
  a.finish();

  stadium(ctx);
}
export function stadium(ctx,dx=-1340,dz=-228){
  const {collision:c}=ctx;
  const dome=architecture(ctx,'Taipei Dome · ribbed stadium');
  dome.orb(dx,21,dz,154,0xc1d0d2,.12,32,66);
  dome.ring(dx,20,dz,158,32,0x576a76,-1,32);
  dome.ring(dx,37,dz,159,2,0xffd18a,1.6,32);
  for(let i=0;i<4;i++){
    const p=i*.26+.27;
    dome.ring(dx,21+66*Math.sin(p),dz,155*Math.cos(p),2,0x6e8698,.35,32);
    c.disc(dx,5+23*i,dz,158*Math.cos(.29*i),28+23*i);
  }
  dome.finish();
}
export async function taipei(ctx) {
  if(ctx.study){
    const {embankment}=await import('./waterfront.js?v=r54-world');
    embankment(ctx);
    await ctx.yieldIfBusy();
  }
  tower(ctx);
  await ctx.yieldIfBusy();
  centre(ctx);
  await ctx.yieldIfBusy();
  express(ctx,'Tamsui · south arch',tamsui(320),23,320,527,0,22,'arch');
  await ctx.yieldIfBusy();
  express(ctx,'Tamsui · cable crossing',tamsui(-456),29,-456,676,0,27,'cables');
  await ctx.yieldIfBusy();
  express(ctx,'Keelung · east express',912,21,keelung(912),1100,-Math.PI*.5,28,'arch');
  await ctx.yieldIfBusy();
  express(ctx,'Xinyi · elevated highway',0,23,-760,3350,0,21);
  await ctx.yieldIfBusy();
  if(ctx.study)ctx.crossings=ctx.routes.filter(r=>r.angle===0&&r.x<0);
  lightway(ctx,'Xinyi · amber interchange',xinyiCurve,-788,1720,57,17.6);
  await ctx.yieldIfBusy();
  for(const side of [-1,1]){
    const bank=z=>tamsui(z)+side*(tamsuiWidth(z)+72);
    lightway(ctx,'Tamsui · river embankment',bank,-1376,1130,11,8.7);
  }
}
