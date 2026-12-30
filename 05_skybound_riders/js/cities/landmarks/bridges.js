const {cos,sin,abs,ceil,PI}=Math;
const steel=0x8d9fa8,slate=0x526476,pearl=0xe9efe8,amber=0xffaa4e;
const paint=0xeeeadd,asphalt=0x333d4c,ice=0x9fcaff,scarlet=0xff2d31;
const sides=[-1,1];

// Every span is built along the local X axis. Deck levels, unlike ordinary
// building heights, are fixed to the map's sea datum, even at a river bank.
function road(lot,width,thickness,trim){
  const {a,c,base,site,ctx,low,width:length}=lot;
  const {x,z,deck,footprint:[,,angle]}=site;
  const y=deck-base,edge=width*.5,half=length*.5;
  const small=site.key==='waibaidu';
  a.box(0,y-thickness*.5,0,length,thickness,width,slate,.1);
  a.box(0,y-.095,0,length,.19,width-.42,asphalt);
  c.box(0,y-thickness-.27,0,length,width,y+.05);
  const stripe=(u,v,l,d,color,emission=0)=>{
    const h=y+.038;
    a.quad([u-l/2,h,v+d/2],[u+l/2,h,v+d/2],[u+l/2,h,v-d/2],[u-l/2,h,v-d/2],color,emission);
  };
  const n=ceil(length/(low?24:14));
  for(let j=1;j<n;j++){
    const u=(j/n-.5)*length;
    a.box(u,y-thickness,0,.49,.64,width-.69,steel,.17);
    if(j%4===0)a.box(u,y-thickness-.32,0,.82,.04,width*.31,trim,1.07);
  }
  for(const side of sides){
    const v=side*edge;
    a.box(0,y-.48,v,length,1.75,.49,steel,.28);
    a.box(0,y+.88,v,length,.21,.26,pearl,.31);
    a.box(0,y-.33,v+side*.28,length,.32,.13,trim,1.89);
    a.box(0,y-thickness+.16,v*.59,length,.84,1.15,steel,.1);
    c.box(0,y-thickness,v,length,.52,y+.96);
    stripe(0,v*.908,length,.21,paint,.29);
    stripe(0,side*.31,length,.18,amber,.55);
    const lanes=small?2:3;
    for(let i=1;i<lanes;i++){
      for(let k=0;k<n;k++){
        stripe(((k+.5)/n-.5)*length,v*.908*i/lanes,5.29,.17,paint,.28);
      }
    }
    const posts=ceil(length/(low?14:7.25));
    for(let j=0;j<=posts;j++){
      const u=length*(j/posts-.5);
      a.box(u,y+.55,v,.22,.9,.25,steel,.29);
      if((j%(low?3:5))!==0)continue;
      const h=small?4.65:6.83;
      a.beam([u,y,v],[u,y+h,v],.14,steel,.13);
      c.beam([u,y,v],[u,y+h,v],.14);
      a.beam([u,y+h,v],[u,y+h+.64,v-side*1.93],.15,steel,.13);
      a.box(u,y+h+.53,v-side*1.64,.39,.22,1,pearl,2.2);
      a.light(u,y+h+.54,v-side*1.62,3.24,small?amber:pearl);
    }
  }
  ctx.routes.push({x,z,y:deck+1.06,length,angle,width:width-.74,
    rx:abs(cos(angle))*half+abs(sin(angle))*edge,
    rz:abs(sin(angle))*half+abs(cos(angle))*edge});
  return y;
}

export function waibaidu(lot){
  const {a,c,solid,strut,base,width,low}=lot;
  const green=0x597676,bronze=0xb88855;
  const h=road(lot,17.85,1.32,amber);
  const half=width/2;
  for(const u of [-half,0,half]){
    solid(u,-base-1,0,3.68,h+base-.27,17.7,0x8f8478,.35);
    for(const s of sides){
      a.ring(u,h*.5,8.66*s,1.81,h,bronze,.38,8);
      c.disc(u,-1,8.66*s,1.81,h);
    }
  }
  // Two Parker truss bays. The arched top chords and wind bracing are
  // independent beams so players can skim between them or below the deck.
  for(let j=-1;j<1;j++){
    const chord=(t,side)=>[(t+j)*half,h+7.88+4.64*sin(PI*t),7.71*side];
    for(let k=0;k<8;k++){
      const t=k/8;
      if(k%2===0)strut(chord(t,-1),chord(t,1),.32,green,.54);
      for(const side of sides){
        const p=chord(t,side),q=chord(t+.125,side);
        const foot=[p[0],h,p[2]],toe=[q[0],h,q[2]];
        strut(p,q,.51,green,.66);
        strut(p,foot,.35,green,.48);
        strut(k<4?p:foot,k<4?toe:q,.29,green,.52);
        if(!low){
          a.beam([p[0],p[1]+.23,p[2]+side*.34],[q[0],q[1]+.23,q[2]+side*.34],.12,amber,2.18);
          strut(p,chord(t+.125,-side),.11,bronze,.38);
          a.box(...p,.86,.83,.93,bronze,.63);
          for(let i=0;i<3;i++){
            a.box(p[0],h+1.45+i*.59,p[2]+side*.31,.14,.16,.1,amber,1.12);
          }
        }
        if(k%2===0)a.light(...p,3.65,amber);
      }
    }
  }
  for(const side of sides)strut([half,h,7.71*side],[half,h+7.88,7.71*side],.35,green,.48);
  strut([half,h+7.88,-7.71],[half,h+7.88,7.71],.32,green,.54);
}

export function nanpu(lot){
  const {a,c,strut,solid,base,ground,low}=lot;
  const h=road(lot,29.3,3.48,0xff8a33);
  const beige=0xffc985;
  for(const side of sides){
    const u=211.5*side;
    const top=150-base;
    solid(u,-base-2,0,15,8,41,0x747077,.1);
    for(const s of sides){
      const v=16.65*s;
      const P=[u,3-base,v],Q=[u,h,v],R=[u,h+18,v*.67],S=[u,top,v*.67];
      strut(P,Q,4.8,0xb8abb0,.39,4,4.35);
      strut(Q,R,4.37,0xd5ccbd,.52,4,3.94);
      strut(R,S,3.94,0xffdfba,.58,4,3.11);
      a.beam([u+2.68,h+19,v*.67],[u+2.18,top,v*.67],.66,beige,2.36);
      a.beam([u-2.68,h+19,v*.67],[u-2.18,top,v*.67],.66,beige,2.36);
      a.orb(u,top-.44,v*.67,.63,scarlet,3.74,8);
      // Semi-fan stays, two planes on each half. Keep separate physical
      // cables and the gaps between them on all graphics settings.
      for(const dir of sides){
        const reach=dir===side?167:207;
        for(let k=0;k<22;k++){
          const t=k/21;
          const p=[u,h+28+t*(top-h-31),v*.67];
          const q=[u+dir*(19+(reach-19)*t),h+.53,14.24*s];
          strut(p,q,.215,0xffb464,1.16,4);
          if(!low)a.beam(q,[q[0]-dir*2.44,q[1]+1.14,q[2]],.43,beige,1.42);
        }
      }
    }
    for(const y of [h-5,top-11]){
      solid(u,y,0,5.8,4.35,y>h?24:35,pearl,.52);
      a.box(u,y+3.7,0,6,.33,y>h?24:35,beige,1.46);
    }
    for(const x of [287*side,366*side]){
      const lowPoint=ground(x,0)-1;
      solid(x,lowPoint,0,4.15,h-3.6-lowPoint,12.7,steel,.08);
      solid(x,h-6.85,0,4.85,3.6,25,pearl,.21);
      for(const s of sides){
        c.beam([x,h-16,4*s],[x,h-5.2,11*s],1.39);
        a.beam([x,h-16,4*s],[x,h-5.2,11*s],1.39,pearl,.23);
      }
    }
  }
}

export function rainbow(lot){
  const {a,c,strut,solid,base,width,low}=lot;
  const h=road(lot,30.32,2.11,ice);
  const bottom=58-base;
  // The lower railway and local roads sit below the expressway. No centre
  // pier is placed in the 570 m navigation channel.
  solid(0,bottom-3.52,0,width,3.52,29.14,slate,.12);
  for(const s of sides){
    a.box(0,bottom+.22,s*12.83,width,.41,.25,paint,.53);
    a.box(0,bottom+.5,s*2.45,width,.81,.65,steel,.2);
    a.box(0,bottom-.46,s*14.77,width,.55,.42,pearl,.77);
    a.box(0,bottom-3.22,s*9.44,width,.92,1.11,steel,.24);
    const panels=64;
    for(let k=0;k<panels;k++){
      const u=width*(k/panels-.5),v=14.34*s;
      strut([u,bottom,v],[u,h-1.4,v],.41,pearl,.19);
      strut([u,bottom,v],[u+width/panels,h-1.4,v],.39,pearl,.19);
      if(k%4===0){
        a.box(u,bottom-3.56,0,.93,.36,28.67,steel,.13);
        a.light(u,bottom-.32,v+s,3.22,k%8===0?0x4ad4f9:0xffad71);
      }
    }
  }
  const high=124.56-base;
  for(const side of sides){
    const u=285*side;
    solid(u,-base-3,0,23,9.2,46,0x829297,.12);
    solid(u,5-base,0,15.41,2.11,44,pearl,.22);
    solid(u,7-base,0,11.22,2.36,42,pearl,.31);
    for(const s of sides){
      const v=s*18.12;
      const lerp=(y,r,d)=>a.corners(u,y,v,r,d);
      a.shell(lerp(7-base,11.43,7.22),lerp(high,6.55,5.38),pearl,.28);
      for(let j=0;j<8;j++){
        const d=(high-7+base)/8,z=7-base+j*d;
        c.box(u,z,v,11.43-j*.61,7.22-j*.23,z+d);
      }
      for(const k of sides){
        a.beam([u+k*5.69,7-base,v],[u+k*3.29,high,v],.52,0xbacbce,.26);
        a.beam([u+k*4.99,h,v+s*3.15],[u+k*3.18,high,v+s*2.71],.28,ice,1.1);
      }
      a.orb(u,high+.59,v,.8,scarlet,3.94,8);
    }
    for(const y of [bottom-7.39,h+22.2,high-7.45]){
      solid(u,y,0,6.09,5.22,35,pearl,.21);
      a.box(u,y+.19,0,6.25,.65,35,steel,.17);
    }
    const anchor=side*390;
    solid(anchor,-base-2,0,13,h+4+base,39,0x9cabae,.11);
    for(const s of sides){
      strut([u,high,s*18.12],[anchor,h+1.2,s*18.12],.71,pearl,.36,6);
    }
  }
  const cable=t=>[570*(t-.5),high-45.3*4*t*(1-t)];
  const panels=40;
  for(const side of sides){
    const p=t=>[...cable(t),side*18.12];
    for(let j=0;j<panels;j++){
      const v=p(j/panels),w=p((j+1)/panels);
      strut(v,w,.84,pearl,.39,6);
      strut(v,[v[0],h,14.68*side],.203,steel,.31);
      if(!low&&j>0){
        const q=p((j+.5)/panels);
        strut(q,[q[0],h,14.68*side],.17,steel,.28);
        a.orb(...q,.36,0xc4e2ff,1.66,6);
      }
    }
  }
}
