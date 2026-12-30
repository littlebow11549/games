import {waibaidu,nanpu} from './bridges.js?v=r54-world';

const {cos,sin,PI,sqrt}=Math;
const blue=0x66bdff,steel=0x8ba3be,ice=0xe5f0ff,gold=0xffab48;
const pink=0xff2b83,red=0xff3347;

// Three inclined struts, three lift shafts, the five small 'hotel' spheres
// and the three observation balls use separate solids with open gaps.
function pearl({a,c,strut,ground,low}){
  const segments=low?16:28;
  const radial=(i,y,r)=>[sin(i*2*PI/3)*r,y,cos(i*2*PI/3)*r];
  a.ring(0,3.6,0,24,12.8,0x5a6176,-1,segments,23);
  a.ring(0,10.6,0,23.5,1.2,gold,.87,segments,23.5,false);
  a.ring(0,10.25,0,23.1,.76,0x534163,.16,segments,16.4);
  a.ring(0,10.81,0,16.4,.54,0x9d72ae,.47,segments,14.9);
  c.disc(0,-2,0,24,11);
  for(let i=0;i<3;i++) {
    const p=radial(i,0,56.5);
    p[1]=ground(p[0],p[2])-.64;
    strut(p,radial(i,87,12),4.4,0xd69ac1,.36,10,4.75);
    strut(radial(i,8,8.8),radial(i,292,8.8),4.62,0x845a85,.36,12);
    a.beam(radial(i,9,13.47),radial(i,287,13.47),.69,pink,1.89);
    // Pearl-coloured concrete, paired service strips and the small ring
    // collars read separately from the points on the glass spheres.
    const [x,,z]=radial(i,0,8.8);
    for(const t of [-1,1]){
      const u=i*2*PI/3+t*1.25;
      const shift=y=>[x+4.6*sin(u),y,z+4.6*cos(u)];
      a.beam(shift(8),shift(287),.36,t===1?0xff91ec:0x8cc7ff,1.64);
    }
    for(const y of [21,34,47,60,116,193,239]){
      a.ring(x,y,z,4.78,.77,0xbd81b5,.72,low?8:12,4.78,false);
    }
    const lo=radial(i,18,47.3),hi=radial(i,78,15);
    a.beam(lo,hi,.72,ice,1.35);
    const toe=radial(i,0,56.5);
    a.ring(toe[0],p[1]+1.71,toe[2],5.74,3.48,0x986980,.44,10,5.29);
    c.disc(toe[0],p[1],toe[2],5.41,p[1]+3.41);
    if(!low){
      for(let j=1;j<6;j++){
        const t=j/6;
        const m=p.map((v,k)=>v*(1-t)+radial(i,87,12)[k]*t);
        const q=radial(i,m[1]+.42,56.5-44.5*t-.22);
        a.beam(m,q,4.77,0x764866,.42,10);
      }
    }
    for(const y of [126,173,218]){
      strut(radial(i,y,8.81),radial(i+1,y,8.81),1.25,ice,.64);
    }
  }
  function globe(y,r,lit,n){
    a.orb(0,y,0,r,0xb02365,5.2,n);
    for(const p of a.wheel(0,y,0,r+.87,8))a.light(...p,r*.24,lit);
    for(const h of [-.73,-.51,0,.51,.73]){
      const radius=r*sqrt(1-h*h)+.36;
      a.ring(0,y+h*r,0,radius,.81,lit,1.17,n,radius,false);
    }
    for(let j=-5;j<=5;j++){
      const v=j/5.52;
      c.disc(0,y+r*(v-.095),0,r*sqrt(1-v*v)+.43,y+r*(v+.095));
    }
  }
  globe(90,25,pink,segments);
  a.ring(0,94,0,25.4,4.41,0x463861,-1,segments);
  for(let i=0;i<5;i++) {
    const y=130+i*22;
    a.orb(0,y,0,13.63,0xa46a93,.52,16,7.4);
    a.ring(0,y,0,13.82,3.68,0x755683,-1,16);
    a.ring(0,y,0,14.11,1.24,i%2?red:blue,1.63,16,14.11,false);
    c.disc(0,y-6.36,0,13.5,y+6.36);
  }
  globe(267,22.5,0xff6a9c,segments);
  a.ring(0,265,0,23,4.8,0x281952,-1,segments);
  a.ring(0,311,0,7.21,65,steel,.77,12,4.76);
  c.disc(0,279,0,7.28,345);
  for(let i=0;i<7;i++)a.ring(0,295+i*6.81,0,8.21-i*.37,.71,blue,1.38,12);
  globe(350,8.15,ice,16);
  for(let i=0;i<14;i++){
    const r=3.62-i*.221;
    a.ring(0,360+i*8,0,r,8.1,i%2?pink:ice,1.26,10,r-.22);
  }
  c.disc(0,356,0,3.54,414);
  c.disc(0,414,0,1.85,468);
  a.orb(0,467,0,.99,red,4,8);
}

function lujiazui({a,c,site,base,low}){
  // Each zone turns 13⅓ degrees. The rounded triangle narrows as it rises.
  const segments=low?18:30;
  const floor=t=>Array.from({length:segments},(_,i)=>{
    const f=i*2*PI/segments;
    const r=(44.1-17*t+2.8*sin(PI*t))*(1+.093*cos(3*f));
    const angle=f+t*2*PI/3+.73;
    return [r*sin(angle),632*t,r*cos(angle)];
  });
  const sections=low?18:36;
  for(let i=0;i<sections;i++){
    const lo=floor(i/sections),hi=floor((i+1)/sections);
    a.shell(lo,hi,i>=sections-2?0x8faad9:0x6081b7,-5,false);
    const rib=segments/3;
    for(let j=0;j<segments;j++){
      if(j%rib===0)a.beam(lo[j],hi[j],.91,blue,1.42);
      else if(!low&&j%2===0)a.beam(lo[j],hi[j],.24,steel,.15);
      if((i+1)%(sections/9)===0||i>=sections-2){
        const top=i>=sections-2;
        if(i===sections-1&&j%rib===0)a.light(...hi[j],5.3,blue);
        a.beam(hi[j],hi[(j+1)%segments],top?.83:.62,top?ice:blue,top?1.79:.72);
      }
    }
    const t=(i+.5)/sections;
    c.disc(0,lo[0][1],0,44.45-17*t+2.8*sin(PI*t),hi[0][1]);
  }
  a.shell(floor(.996),floor(1),ice,.66);
  a.ring(0,8,0,46.6,20,0x364571,-1,segments,45);
  a.ring(0,18,0,46,1.4,0x2f79ff,2.18,segments);
  c.disc(0,-2,0,46.6,19);
  return {mount(mesh){
    // The shared pane shader also serves the legacy game layout. Re-anchor
    // its rotating LED seams to the surveyed tower, only on this material.
    const material=mesh.material;
    material.fragmentShader=material.fragmentShader
      .replace('p.y-5.)/632.', 'p.y-'+base.toFixed(3)+')/632.')
      .replace('p.xz-vec2(596.,46.)','p.xz-vec2('+site.x+','+site.z+')');
  }};
}

function swfc({a,c,low}){
  // The 60.2 x 59.8 m square footprint and the thin crown have different
  // bearings. Work in the axis of roof way 279942892. Its two ends overhang
  // the diagonal of the street-level square by less than 20 cm.
  const tip=42.36,glow=0x58d9ff;
  const plan=(y,d)=>{
    const u=tip-d;
    return [[-tip,y,0],[-u,y,d],[u,y,d],[tip,y,0],[u,y,-d],[-u,y,-d]];
  };
  const depth=t=>42.17-23.18*t**2.05;
  const floors=low?12:23;
  for(let i=0;i<floors;i++){
    const lo=i/floors,hi=(i+1)/floors;
    const bottom=plan(i===0?-1:430*lo,depth(lo)),top=plan(430*hi,depth(hi));
    a.shell(bottom,top,0x4778a8,-1,false);
    for(let j=0;j<6;j++){
      const side=j%3===0;
      a.beam(bottom[j],top[j],side?.71:.91,side?blue:glow,side?1.14:1.83);
      if(side)continue;
      if(!low){
        const k=j%3===1?j+1:j-1;
        const pane=(ring,t)=>ring[j].map((v,s)=>v+(ring[k][s]-v)*t);
        for(const t of [.19,.4])a.beam(pane(bottom,t),pane(top,t),.24,steel,.32);
      }
    }
    for(const j of [1,4]){
      const end=top[j+1];
      a.beam(top[j],end,.43,i%4?0x3985db:ice,i%4?1.06:1.52);
    }
  }
  // Horizontal bands in plan follow the diamond instead of closing off the
  // sidewalks at its four corners with a single 85 m square collider.
  const slices=24,dz=tip/slices;
  for(let i=0;i<slices;i++){
    const z=(i+.5)*dz;
    const h=z<18.99?430:430*((42.17-z)/23.18)**(1/2.05);
    for(const side of [-1,1])c.box(0,-1,z*side,2*(tip-z),dz+.02,h);
  }
  const shelf=plan(430,18.99);
  a.shell(plan(429.82,19),shelf,steel,.24);
  // Way 279942896 ends at 430 m. The two outer halves taper inward on
  // the short axis, while the 32.6 m opening widens to 54.8 m at 470 m.
  for(const side of [-1,1]){
    const edge=t=>{
      const d=18.99-11*t,x=16.3+11.05*t,y=430+40*t;
      const row=[[x*side,y,d],[(tip-d)*side,y,d],[tip*side,y,0],
        [(tip-d)*side,y,-d],[x*side,y,-d]];
      return side===1?row:row.reverse();
    };
    const bottom=edge(0),top=edge(1);
    a.shell(bottom,top,0x78a0bb,-1);
    for(let i=0;i<5;i++){
      const inner=i===0||i===4;
      a.beam(bottom[i],top[i],inner?1.03:.77,inner?ice:glow,inner?2.13:1.81);
    }
    for(let j=0;j<10;j++){
      const t=(j+.5)/10,d=18.99-11*t,inner=16.3+11.05*t,y=430+4*j;
      for(let k=-2;k<=2;k++){
        const z=.4*d*k,width=tip-Math.abs(z)-inner;
        c.box(side*(inner+width*.5),y,z,width,.4*d+.06,y+4);
      }
      if(!low||j%2===0){
        const rib=edge(t);
        a.beam(rib[0],rib[4],.34,blue,.95);
        a.beam(rib[0],rib[1],.32,steel,.63);
        a.beam(rib[3],rib[4],.32,steel,.63);
      }
    }
    a.beam([-23.37,430,side*18.99],[23.37,430,side*18.99],1.02,ice,2.06);
    a.beam([-34.37,470,side*8],[34.37,470,side*8],1.02,ice,2.04);
    for(const t of [-1,1]){
      a.light(t*16.31,430,side*18.99,3.81,glow);
      a.light(t*27.36,470,side*8,3.81,ice);
    }
  }
  a.shell(plan(470,8),plan(492,8),0x48749d,-1);
  for(const y of [470.6,474.1,485.7,491.31]){
    const outline=plan(y,8.15);
    for(let k=0;k<6;k++){
      const edge=y<472||y>490;
      a.beam(outline[k],outline[(k+1)%6],edge?.91:.33,edge?glow:steel,edge?1.97:.56);
    }
  }
  c.box(0,470,0,68.9,16,492);
  for(const s of [-1,1]){
    c.box(36.43*s,470,0,4.24,12.16,492);
    c.box(40.36*s,470,0,4.01,4.43,492);
  }
}

function jinMao({a,c,low}){
  const tiers=[-2,64,123,175,221,261,295,322,343,358,369,377,383];
  for(let i=1;i<tiers.length;i++){
    const lo=tiers[i-1],hi=tiers[i],r=37.5-2.18*i;
    a.ring(0,(hi+lo)/2,0,r,hi-lo,0x8e755a,-1,8);
    a.ring(0,hi-.83,0,r+.81,1.46,gold,1.4,8);
    for(const p of a.wheel(0,lo,0,r,8)){
      a.beam(p,[p[0],hi,p[2]],1.19,0xffdeaa,1.06);
      if(i<9&&!low)a.beam([p[0]*.87,hi+3,p[2]*.87],[p[0]*1.1,hi-4,p[2]*1.1],.93,ice,.95);
    }
    if(i<8){
      for(let k=0;k<4;k++){
        const theta=k*PI/2;
        const x=sin(theta)*r,z=cos(theta)*r;
        a.box(x,(lo+hi)/2,z,r*.42,hi-lo,8.6,0xb3936a,-1,theta);
        a.box(x,hi,z,r*.45,1.28,9,gold,1.67,theta);
        c.box(x,lo,z,r*.42,8.6,hi,theta);
      }
    }
    c.disc(0,lo,0,r+.24,hi);
  }
  a.ring(0,390,0,10.66,14,0xffc587,1.2,8,3.45);
  a.ring(0,407.8,0,2.6,24,ice,1.36,8,.44);
  a.orb(0,419.6,0,.9,red,3.7,8);
  c.disc(0,383,0,10.6,395);
  c.disc(0,395,0,2.74,420.5);
}

function neoclassical(lot,dome){
  const {a,c,solid,plinth,low}=lot;
  const w=dome?85:43,d=dome?59:39,h=dome?30:36;
  const plaster=0xf2c086,trim=0xffd888,stone=0xbd936d;
  plinth(w+1,d+1,1.36,stone);
  solid(0,1,0,w,h-1,d,0xbca277,-2);
  for(const y of [4,10,h-2,h])a.box(0,y,0,w+1.32,1.23,d+1.12,trim,.49);
  a.box(0,h+.67,0,w-2.6,.53,d-2.4,0x625764,.13);
  for(const side of [-1,1]){
    a.box(0,h+1.25,side*(d*.5-.66),w,.85,1.18,stone,.31);
    a.box(side*(w*.5-.64),h+1.25,0,1.18,.85,d,stone,.31);
    for(const t of [-1,1]){
      const u=side*(w*.5-5.31),v=t*(d*.5-6.17);
      a.box(u,h+1.47,v,5.91,1.32,6.71,0x866e63,.16);
      a.box(u,h+2.24,v,6.31,.27,7.02,stone,.27);
    }
  }
  for(const side of [-1,1]){
    const n=dome?16:8;
    for(let j=0;j<=n;j++){
      const x=w*(j/n-.5)*.938;
      a.ring(x,h*.52+2,d*.5*side,.81,h-8,plaster,.38,8);
      if(j<n&&!low){
        const u=x+w*.469/n,v=side*(d*.5+.16);
        a.box(u,6.61,v,w*.72/n,5.79,.21,0x76594e,.19);
        for(let k=0;k<(dome?3:4);k++){
          const y=13.45+k*5.32;
          a.box(u,y,v,w*.47/n,3.71,.22,0x735848,.18);
          a.box(u,y,v+side*.16,w*.39/n,3.29,.23,j%5===0?0xf7c875:0x332b36,.42);
          a.box(u,y,v+side*.33,.19,3.33,.15,stone,.39);
          a.box(u,y-1.71,v+side*.22,w*.63/n,.37,.47,plaster,.41);
        }
      }
      if(!low){
        a.box(x,h-2.8,d*.5*side,1.94,1.45,2.31,trim,.47);
        a.box(x,7,d*.5*side,2.08,3.5,2.39,stone,.32);
      }
    }
    for(let k=-2;k<=2;k++)a.box(w*.5*side,h*.53,k*d*.21,1.35,h-6,1.72,trim,.45);
  }
  if(dome){
    a.ring(0,35,0,17,10,0xceb17d,-2,20);
    for(const p of a.wheel(0,30,0,17.6,20)){
      a.beam(p,[p[0],41,p[2]],.83,plaster,.81);
    }
    a.ring(0,40,0,18.42,1.6,trim,.72,24);
    a.orb(0,40,0,17.39,0x4b968e,.44,24,14);
    for(let i=0;i<12;i++){
      const phi=i*PI/6;
      const arch=t=>[17.6*sin(phi)*cos(t),40+14.2*sin(t),17.6*cos(phi)*cos(t)];
      for(let j=0;j<5;j++)a.beam(arch(j*PI/10),arch((j+1)*PI/10),.32,0x33686e,.45);
    }
    a.ring(0,56,0,2.7,6,plaster,1.07,8,1.84);
    a.orb(0,59,0,1.5,gold,1.68,8);
    c.disc(0,30,0,18,46);
    c.disc(0,46,0,12.6,54);
    c.disc(0,54,0,2.79,60);
    return;
  }
  // Four luminous faces on the Bund customs clock, above the riverfront colonnade.
  const z=7.25;
  solid(0,36,z,19,19,18,0xc09466,-3);
  solid(0,55,z,17,17,17,0xb18158,.46);
  for(const y of [39,52,55,70,72])a.box(0,y,z,20,1.46,20,trim,.93);
  for(let i=0;i<4;i++){
    const f=PI*.5*i;
    const p=(u,v,d=8.61)=>[u*cos(f)+d*sin(f),62.72+v,z+d*cos(f)-u*sin(f)];
    const rim=k=>p(5*cos(k*PI/12),5*sin(k*PI/12));
    for(let k=0;k<24;k++)a.tri(p(0,0),rim(k),rim(k+1),0xffe598,1.37);
    for(let j=0;j<12;j++){
      const t=j*PI/6;
      a.beam(p(4.2*cos(t),4.2*sin(t),8.8),p(4.86*cos(t),4.86*sin(t),8.8),.18,0x402e26);
    }
    a.beam(p(0,0,8.96),p(3.41,2.01,8.96),.22,0x18151b);
    a.beam(p(0,0,8.96),p(-2.71,1.16,8.96),.26,0x18151b);
    a.box(...p(8,0,8),1.23,16,1.23,plaster,.78);
  }
  a.ring(0,75,z,12.2,6,0x948376,.37,4,5.68);
  a.ring(0,84,z,.58,12,trim,1.03,8,.21);
  a.orb(0,89.5,z,.52,red,2.8,6);
  c.disc(0,72,z,9,78);
  c.disc(0,78,z,.56,90);
}

function heroes({a,c,strut}){
  a.ring(0,1,0,19.9,3.2,0x8a8792,.25,18);
  a.ring(0,2.9,0,15.7,.92,0xffc278,.81,18);
  c.disc(0,-1,0,19.9,3.3);
  for(let i=0;i<3;i++){
    const phi=i*2*PI/3;
    const v=(r,y)=>[sin(phi)*r,y,cos(phi)*r];
    strut(v(11,3),v(4,22),3.29,0xa69e91,.39,4,3.3);
    strut(v(4,22),v(4,60),3.31,0xdac2aa,.43,4,2.1);
    a.beam(v(7,22),v(6,59),.43,gold,.81);
    a.light(...v(4,58),7,gold);
  }
}

function yuyuan({a,c,ground,span,low}){
  const lacquer=0xad401c,tile=0x455166;
  const y=Math.max(1.85,ground(11,13)+.3,ground(-17,-14)+.3);
  a.box(0,y-.58,0,14.39,1.12,9.71,0x988275,.54);
  c.box(0,-3,0,14.39,9.71,y);
  for(const side of [-1,1])for(const end of [-1,1]){
    a.ring(5.3*side,y*.44,3.5*end,.45,y+2,0x61524c,.52,6);
  }
  for(let j=0;j<2;j++){
    const w=6.9-j*.91,d=4.1-j*.65,h=y+5.4*j;
    a.box(0,h+2.2,0,w*1.61,4.4,d*1.69,0xd19347,-2);
    c.box(0,h,0,w*1.8,d*1.92,h+5.5);
    const lo=a.corners(0,h+4.72,0,2*w,2*d),hi=a.corners(0,h+6.38,0,w,.56*d);
    for(let k=0;k<4;k++){
      const p=lo[k],q=lo[(k+1)%4];
      const u=hi[k],v=hi[(k+1)%4];
      const m=[(p[0]+q[0])*.5,h+3.84,(p[2]+q[2])*.5];
      a.tri(p,m,u,tile,.32);a.tri(m,v,u,tile,.32);a.tri(m,q,v,tile,.32);
      a.beam(p,m,.19,gold,.91);a.beam(m,q,.19,gold,.91);
      a.beam(p,u,.18,0x8499a6,.52);
      const n=low?4:8;
      for(let i=0;i<n;i++){
        const x=.86*(p[0]+(q[0]-p[0])*i/n),z=.86*(p[2]+(q[2]-p[2])*i/n);
        a.beam([x,h,z],[x,h+4.1,z],.16,lacquer,.54);
        if(i%2===0)a.orb(x,h+3.1,z,.3,0xff792a,1.68,6,.41);
      }
    }
    if(j)a.ring(0,h+6.68,0,.47,.85,gold,.76,8,.11);
  }
  // The turns are the surveyed centreline of Jiuqu Bridge (way 62072384)
  // in the pavilion's rotated frame, to a tenth of a metre.
  const path=[[-25.6,18.9],[-19.6,17.8],[-20.6,12.5],[-15.7,11.6],
    [-16.8,6],[-12,5],[-13,-.1],[-8.9,-.8],[-9.7,-4.7],[-.6,-6.4],[8.1,-8],
    [7.1,-13],[11.5,-13.8],[10.7,-18.3],[15.2,-19.2],[14.4,-24],[18.4,-24.8],[16.3,-35.4]];
  const points=path.map(([x,z])=>[x*cos(.19)-z*sin(.19),y,x*sin(.19)+z*cos(.19)]);
  for(let j=1;j<points.length;j++){
    const p=points[j-1],q=points[j];
    span(p,q,2.47,.56,0xd59c6a,.46);
    a.ring(q[0],y*.38,q[2],.38,y+1,0x70554a,.41,6);
    c.disc(q[0],-1,q[2],.46,y);
    a.light(...p,2.86,0xff9f45);
  }
}
export const models={pearl,lujiazui,swfc,jinMao,yuyuan,heroes,waibaidu,nanpu,
  bund:l=>neoclassical(l,false),bundDome:l=>neoclassical(l,true)};
