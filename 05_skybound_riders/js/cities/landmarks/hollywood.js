import {downtown,wilshire,capitol} from './hollywood-towers.js?v=r54-world';
import {coast} from './hollywood-pier.js?v=r54-world';

const {PI,sin,cos,hypot,max,min}=Math;
const white=0xfffae9,stone=0xd8b894,steel=0x596473,iron=0x685340;
const amber=0xffb453,red=0xc54228,blue=0x79d2ff;
const sides=[-1,1];

// Centre, width and orientation relative to the hill frame for each separate
// sign way. The bases have different elevations and are not on a straight line.
const letters=[
  ['H',-47.79,3.82,9.6,-.076],['O',-35.19,8.15,7.6,-.145],
  ['L',-22.64,6.76,9.1,.048],['L',-13.24,5.92,7.4,.078],
  ['Y',-3.77,5.38,9.2,.074],['W',8.78,1.59,11,.08],
  ['O',21.57,1.02,9.7,-.03],['O',34.29,.04,8.9,.012],['D',48.68,5.63,8.5,-.116]
];
const strokes={
  H:[[[0,0],[0,1]],[[1,0],[1,1]],[[0,.5],[1,.5]]],
  O:[[[.23,0],[.77,0],[1,.16],[1,.83],[.78,1],[.22,1],[0,.83],[0,.16],[.23,0]]],
  L:[[[0,1],[0,0],[1,0]]],
  Y:[[[0,1],[.5,.52],[1,1]],[[.5,.52],[.5,0]]],
  W:[[[0,1],[.19,0],[.49,.55],[.8,0],[1,1]]],
  D:[[[0,0],[.66,0],[1,.19],[1,.81],[.66,1],[0,1],[0,0]]]
};
// Draw each letter as a continuous, two-sided steel panel with real openings.
// The simple centrelines above remain useful for narrow capsule colliders.
function letterPanel({THREE},a,glyph,w,point,y){
  const h=13.72,s=2.13/w,t=2.16/h;
  const body={
    H:[[0,0],[s,0],[s,.42],[1-s,.42],[1-s,0],[1,0],[1,1],[1-s,1],[1-s,.58],[s,.58],[s,1],[0,1]],
    L:[[0,0],[1,0],[1,t],[s,t],[s,1],[0,1]],
    Y:[[.5-s*.5,0],[.5+s*.5,0],[.5+s*.5,.47],[1,1],[1-s,1],[.5,.65],[s,1],[0,1],[.5-s*.5,.47]],
    W:[[0,1],[.18,1],[.275,.35],[.42,.78],[.58,.78],[.725,.35],[.82,1],[1,1],[.85,0],[.66,0],[.5,.43],[.34,0],[.15,0]],
    O:[[.22,0],[.78,0],[1,.16],[1,.84],[.78,1],[.22,1],[0,.84],[0,.16]],
    D:[[0,0],[.71,0],[1,.19],[1,.81],[.71,1],[0,1]]
  };
  const opening={
    O:[[s+.083,t],[1-s-.083,t],[1-s,t+.071],[1-s,1-t-.071],[1-s-.083,1-t],[s+.083,1-t],[s,1-t-.071],[s,t+.071]],
    D:[[s,t],[.64,t],[1-s,.29],[1-s,.71],[.64,1-t],[s,1-t]]
  };
  const path=(ring,hole=false)=>{
    const p=ring.map(([u,v])=>new THREE.Vector2((u-.5)*w,v*h));
    if(THREE.ShapeUtils.isClockWise(p)!==hole)p.reverse();
    return p;
  };
  const outline=path(body[glyph]),holes=opening[glyph]?[path(opening[glyph],true)]:[];
  const faces=THREE.ShapeUtils.triangulateShape(outline,holes);
  const all=[outline,...holes],corners=all.flat();
  const front=corners.map(v=>point(v.x,y+v.y,0));
  const back=corners.map(v=>point(v.x,y+v.y,-.22));
  for(const [i,j,k] of faces){
    a.tri(front[i],front[j],front[k],white,1.13);
    a.tri(back[k],back[j],back[i],stone,.26);
  }
  let off=0;
  for(const ring of all){
    for(let k=0;k<ring.length;k++){
      const i=off+k,j=off+(k+1)%ring.length;
      a.quad(front[i],back[i],back[j],front[j],0xc8b294,.21);
    }
    off+=ring.length;
  }
}

// Mount Lee's radio mast is a separate 92 m surveyed structure behind the
// sign (node 2291855283). It uses its own sloping footings and collision.
function antenna({a,c,strut,ground,site,low}){
  const dx=4475.92-site.x,dz=-9498.7-site.z,yaw=site.footprint[2];
  const x=dx*cos(yaw)-dz*sin(yaw),z=dx*sin(yaw)+dz*cos(yaw),y=ground(x,z);
  const n=low?7:11;
  const floor=j=>a.corners(x,y+j*81/n,z,8.1-5.86*j/n,8.1-5.86*j/n);
  for(let j=0;j<n;j++){
    const p=floor(j),q=floor(j+1);
    const tone=j>=n-2?white:0xc8b59d;
    for(let k=0;k<4;k++){
      const i=(k+1)%4;
      if(!j)p[k][1]=ground(p[k][0],p[k][2])-.33;
      strut(p[k],q[k],.34,tone,.37);
      strut(p[k],q[i],.23,tone,.31);
      strut(q[k],q[i],.22,steel,.21);
      if(!low)a.beam(q[k],p[i],.14,steel,.21);
    }
  }
  strut([x,y+79,z],[x,y+91.75,z],.31,white,.43,6);
  for(const h of [35,58,71,80]){
    a.box(x,y+h,z,6.21,.69,6.21,steel,.23);
    c.box(x,y+h-.38,z,6.21,6.21,y+h+.38);
    for(const side of sides)a.orb(x+2.42*side,y+h+1.71,z,1.21,white,.26,8,1.41);
  }
  a.orb(x,y+91.49,z,.51,0xff2b1d,3.76,8);
}

function sign(lot){
  const {a,c,ctx,ground,strut,low}=lot;
  antenna(lot);
  for(const [glyph,x,z,w,angle] of letters){
    const r=glyph==='W'?.97:1.08;
    const point=(u,h,v=0)=>[x+u*cos(angle)+v*sin(angle),h,z-u*sin(angle)+v*cos(angle)];
    const grade=s=>ground(x+s*w*cos(angle),z-s*w*sin(angle));
    const y=max(grade(-.5),grade(0),grade(.5))+.89;
    letterPanel(ctx,a,glyph,w,point,y);
    const center=([u,v])=>point((u-.5)*(w-2*r),y+r+v*(13.72-2*r));
    for(const section of strokes[glyph]){
      for(let j=1;j<section.length;j++)c.beam(center(section[j-1]),center(section[j]),r);
    }
    for(const s of sides){
      const u=s*(w*.5-1.13);
      const support=(v)=>{
        const p=point(u,0,v);
        p[1]=ground(p[0],p[2])-.59;
        return p;
      };
      const tip=point(u,y+13,-.37);
      strut(support(-.29),tip,.157,steel,.14);
      strut(support(-3.72),tip,.165,iron,.18);
      if(!low){
        a.beam(support(-1.58),point(-u,y+7,-.48),.08,steel,.17);
        a.beam(point(u,y+6,-.33),point(u,y+6,-2.27),.08,steel,.17);
      }
    }
  }
}

function observatory(lot){
  const {a,c,solid,plinth,low}=lot;
  const wall=0xf5ddba,copper=0x4b7776,jamb=0x886b4f;
  // North entrance, flanking telescope rotundas, south-facing planetarium.
  plinth(59.3,14.71,2.12,stone,0,-17.68);
  plinth(31.25,32.63,2.42,stone,0,1.1);
  solid(0,2,-17.56,56.2,9.61,12.47,wall,.23);
  solid(0,2,-9.66,21.74,13.98,31.29,wall,.24);
  solid(0,2,-23,16.7,11,6.72,wall,.29);
  for(let j=-5;j<=5;j++){
    const x=1.41*j;
    a.box(x,7.22,-26.39,1.21,9.06,.21,0x46342d,.19);
    a.box(x+.71,7.61,-26.57,.26,10.34,.57,stone,.31);
    a.box(x,9.12,-26.58,.93,.14,.12,amber,.9);
  }
  for(const side of sides){
    for(let j=0;j<7;j++){
      const x=side*(11.21+j*2.29);
      a.box(x,6.73,-23.91,1.26,5.26,.34,0x685044,.19);
      a.box(x,6.73,-24.12,.13,5.26,.23,jamb,.27);
      a.box(x,8.08,-24.12,1.26,.21,.23,jamb,.27);
    }
    for(const y of [3.28,10.7,11.68])a.box(side*18.33,y,-17.56,16,.51,13.26,stone,.23);
  }
  function dome(x,z,r,h,crown){
    const n=low?16:28;
    let lowPoint=-1;
    for(const [u,,v] of a.wheel(x,0,z,r,n))lowPoint=min(lowPoint,lot.ground(u,v)-.41);
    a.ring(x,(lowPoint+h)/2,z,r,h-lowPoint,wall,.24,n);
    c.disc(x,lowPoint,z,r,h);
    for(const y of [2.19,h-1.36,h]){
      a.ring(x,y,z,r+.5,.67,stone,.26,n);
      a.ring(x,y+.36,z,r+.46,.21,jamb,.16,n);
    }
    for(let k=0;k<n;k++){
      const theta=k*2*PI/n,u=x+r*sin(theta),v=z+r*cos(theta);
      a.box(u,h*.53,v,r*.076,h*.48,.22,0x4f5354,.16,theta);
      a.box(u,h*.59,v,r*.084,.29,.37,stone,.23,theta);
    }
    const arc=(theta,t)=>[x+r*cos(t)*sin(theta),h+crown*sin(t),z+r*cos(t)*cos(theta)];
    for(let j=0;j<7;j++){
      const p=j*PI/14,q=(j+1)*PI/14;
      const ring=t=>a.wheel(x,h+crown*sin(t),z,r*cos(t),n);
      a.shell(ring(p),ring(q),j%2?copper:0x517e7c,.23,false);
      c.disc(x,h+crown*sin(p),z,r*cos((p+q)/2),h+crown*sin(q));
      for(let k=0;k<n;k+=2)a.beam(arc(k*2*PI/n,p),arc(k*2*PI/n,q),.14,0x809b8c,.26);
    }
    a.ring(x,h+crown,z,r*.12,.76,0x325f61,.28,10);
  }
  dome(0,8.32,17.67,18.11,17.41);
  for(const s of sides){
    dome(s*29.46,-17.57,6.23,13.14,6.64);
    a.box(s*29.46,19.71,-17.57,1.22,.47,4.61,0x7c9186,.26);
  }
}

function bowl({a,c,ground,solid,strut,low}){
  // Front of the band shell follows the southeast edge of way 427527131.
  // The open seating widens to the southwest and follows the hillside DEM.
  const angle=-.377,ca=cos(angle),sa=sin(angle);
  const p=(u,y,v)=>[30+ca*u+sa*v,y,-53-sa*u+ca*v];
  const floor=(u,v)=>{const [x,,z]=p(u,0,v);return ground(x,z);};
  const h=max(-4.8,floor(-25,1)+.39,floor(25,1)+.39);
  const arch=(t,r,v)=>p(r*cos(t),h+.87*r*sin(t),v);
  solid(...p(0,h-8,-7.58),56,8,35.3,0xa97a53,.19,angle);
  solid(...p(0,h,-17),40,16.81,10.91,0x514948,.14,angle);
  const n=low?14:26;
  for(let j=0;j<6;j++){
    const r=27.4-2.07*j,front=2.6-3.11*j;
    for(let k=0;k<n;k++){
      const v=k*PI/n,w=(k+1)*PI/n;
      const f=arch(v,r,front),g=arch(w,r,front);
      const b=arch(v,r-2.11,front-3.16),d=arch(w,r-2.11,front-3.16);
      a.quad(g,f,b,d,0x8c8390,.17);a.quad(d,b,f,g,0x74707b,.22);
      strut(f,g,1.04,white,.68,6);
      a.beam(arch(v,r-.44,front+.87),arch(w,r-.44,front+.87),.26,j%2?amber:blue,.94);
      if(!j&&k%5===0)a.light(...f,2.54,amber);
    }
  }
  for(const s of sides){
    solid(...p(s*27,h,1),2.34,9.1,5.28,0x4d4947,.11,angle);
    a.box(...p(s*20,h+.39,6),10,.71,5.31,0x745843,.23,angle);
  }
  for(let k=-4;k<=4;k++){
    const x=k*3.4;
    a.box(...p(x,h+4.97,-11.31),2.81,9.86,.43,0x2b2731,.17,angle);
    a.orb(...p(x,h+10.84,-10.84),.49,k%2?amber:white,1.41,6);
  }
  for(let k=0;k<5;k++){
    const w=31.84-2.41*k,d=3.59-1.46*k;
    a.box(...p(0,h+.22+k*.46,d),w,.45,1.55,0xbb8960,.32,angle);
  }
  const seat=(t,v)=>{
    const half=min(57.2,24.6+v*.452),u=half*t;
    const d=v-(7+22*(v/138)**2)*t*t;
    const height=max(h+.218*(v-13),floor(u,d)+.87);
    return p(u,height,d);
  };
  const rows=low?18:34,kCount=low?10:16;
  for(let j=0;j<rows;j++){
    const d=16+j*122/rows;
    for(let k=0;k<kCount;k++){
      const t=k*2/kCount-1,u=(k+1)*2/kCount-1;
      const left=seat(t,d),right=seat(u,d);
      const back=seat(t,d+122/rows),far=seat(u,d+122/rows);
      const down=v=>[v[0],v[1]-.81,v[2]];
      const aisle=j%8===0;
      a.quad(right,left,back,far,aisle?0xad9076:j%2?0x5b4847:0x84665a,.24);
      a.quad(left,right,down(right),down(left),0x473733,.12);
      if(!aisle){
        a.beam(left,right,.38,j%3?stone:0xc89360,.19,4);
        if(!low){
          const up=q=>[q[0],q[1]+.78,q[2]];
          a.quad(left,right,up(right),up(left),0x724339,.31);
          a.quad(up(left),up(right),right,left,0x7f4d3e,.26);
          a.beam(up(left),up(right),.13,0xb37857,.37);
        }
      }
      if(k%4===0)a.beam(left,back,.74,stone,.28);
      if(j===rows-1||k===0||k===kCount-1){
        const flank=(p,q)=>{
          const base=v=>[v[0],ground(v[0],v[2])-.47,v[2]];
          a.quad(p,q,base(q),base(p),0x8c7256,.21);
          a.quad(base(p),base(q),q,p,0x8c7256,.21);
          a.beam(p,q,.52,0xbc9a70,.32);
          if(j%5===0||j===rows-1)a.light(...p,2.37,amber);
        };
        if(k===0)flank(left,back);
        if(k===kCount-1)flank(right,far);
        if(j===rows-1)flank(back,far);
      }
      const mid=seat((t+u)/2,d+61/rows);
      const length=hypot(left[0]-right[0],left[2]-right[2]);
      const direction=Math.atan2(left[2]-right[2],right[0]-left[0]);
      c.box(mid[0],mid[1]-3.9,mid[2],length+.24,122/rows+.17,mid[1]+.52,direction);
    }
  }
}

function cinema(lot){
  const {a,c,solid,plinth,low}=lot;
  const jade=0x34766e,trim=0xf8bd53,graphite=0x2c363b;
  plinth(43,58,1.12,stone,0,-9);
  solid(0,.91,-8.63,41.88,12.13,57.41,0xc5ac87,.19);
  solid(0,12.92,-9,34.56,2.8,45.44,0x8b7a68,.14);
  for(const s of sides){
    plinth(8.64,20.17,1.12,stone,s*17.27,27.69);
    solid(s*17.27,1,27.66,8.59,9.27,20.17,0xb65733,.23);
    a.box(s*17.27,10.23,27.66,9,.68,20.66,trim,.42);
    a.box(s*17.27,1.28,27.67,9,.57,20.75,stone,.23);
    for(let k=0;k<6;k++){
      const z=21.12+k*2.75;
      a.box(s*12.91,6.18,z,.29,5.62,1.89,graphite,.18);
      a.box(s*12.82,2.73,z,.46,.69,2.12,trim,.55);
      for(const t of sides)a.box(s*12.73,6.18,z+t*.81,.29,5.62,.13,trim,.37);
      for(const y of [4.15,7.94])a.box(s*12.71,y,z,.21,.13,1.91,trim,.41);
      a.box(s*12.71,6.23,z,.21,5.41,.12,0xb58d5b,.38);
    }
    for(const x of [8.18,10.31]){
      a.ring(s*x,7.19,20.37,.81,14.47,red,.37,10);
      for(const y of [1.11,3.13,11.66,13.12])a.ring(s*x,y,20.37,.97,.45,trim,.63,10);
      c.disc(s*x,0,20.37,.83,14);
    }
  }
  solid(0,.22,20.12,14.69,12.61,.87,graphite,.15);
  for(let k=-3;k<=3;k++){
    const x=k*1.84;
    a.box(x,3.27,20.69,1.43,5.82,.27,0x9a3424,.29);
    a.box(x,4.36,20.87,1.16,2.19,.12,0x4f3028,.21);
    a.box(x,1.92,20.87,1.17,1.94,.12,0x7d261c,.23);
    a.box(x+.49,3.07,20.99,.15,.75,.14,trim,.63);
    a.box(x,4.36,20.97,.093,2.18,.11,trim,.56);
    a.box(x,4.36,20.97,1.14,.09,.11,trim,.56);
  }
  for(const y of [6.31,7.2,12.56])a.box(0,y,20.79,15.72,.42,.48,trim,.62);
  // A brass sunburst, paneled doors and paired lacquer lanterns dress
  // the recessed auditorium entrance without importing theatre branding.
  const ray=(k,r,d=21.02)=>[r*cos(k*PI/16),9.98+r*sin(k*PI/16),d];
  for(let k=0;k<32;k++){
    a.tri(ray(0,0),ray(k,2.23),ray(k+1,2.23),k%2?0x794f2b:0xa46435,.33);
    a.beam(ray(k,2.23),ray(k+1,2.23),.13,trim,.64);
    if(k%2===0)a.beam(ray(k,.81,21.16),ray(k+.5,1.82,21.16),.11,trim,.51);
  }
  a.orb(0,9.98,21.2,.61,0xeb7742,.91,12);
  for(const side of sides){
    for(const x of [5.41,7.22]){
      a.box(side*x,9.87,21,.32,4.83,.41,trim,.42);
      a.orb(side*x,9.74,21.45,.6,0xe64626,.67,10,.89);
      a.ring(side*x,8.92,21.45,.53,.22,trim,.53,8);
    }
    a.box(16.89*side,6.03,37.83,5.46,6.21,.31,graphite,.14);
    for(let j=-2;j<=2;j++)a.box(side*16.89+j*.91,6.17,38.16,.17,5.31,.32,trim,.51);
  }
  for(let j=0;j<2;j++){
    const w=14-j*2.88,y=12.82+j*2.49;
    const rim=t=>[w*t,y+1.27*t*t,25-j*.7];
    const n=low?8:16;
    const support=w*1.48;
    a.box(0,y-.65,18.79,support,2.31,5.86,0x72251e,.28);
    a.box(0,y-.46,21.84,support+.1,.25,.22,trim,.51);
    for(let k=-5;k<=5;k++){
      a.box(k*support*.087,y-.61,21.87,.26,1.81,.25,trim,.37);
    }
    for(let k=0;k<n;k++){
      const t=2*k/n-1,v=2*(k+1)/n-1;
      const peak=s=>[s*w*.59,y+2.53,17.83];
      const rear=s=>[s*w,y+1.27*s*s,11.16+j*.7];
      a.quad(rim(t),rim(v),peak(v),peak(t),jade,.28);
      a.quad(rear(v),rear(t),peak(t),peak(v),jade,.27);
      a.quad(peak(t),peak(v),rim(v),rim(t),0x693829,.26);
      a.beam(rim(t),rim(v),.27,trim,.77);
      a.beam(rim(t),peak(t),.16,0x589288,.27);
    }
    a.box(0,y+2.48,17.83,w*1.39,.58,.98,jade,.33);
    c.box(0,y,21,w*1.71,7,y+2.53);
  }
  const level=lot.ground(0,36)+.29;
  lot.span([0,1.14,20],[0,level,37.55],24,.44,0x705551,.23);
  const pave=(x,z)=>[x,1.19+(level-1.14)*(z-20)/17.55,z];
  for(let row=0;row<6;row++)for(let i=0;i<8;i++){
    const x=(i-3.5)*3,z=21.46+row*2.925;
    const panel=(w,d)=>[pave(x-w,z+d),pave(x+w,z+d),pave(x+w,z-d),pave(x-w,z-d)];
    a.quad(...panel(1.44,1.39),(i+row)%3?0xc6ab8d:0xd4b99a,.26);
    if(!low){
      const spot=(u,v)=>[x+u,pave(x,z+v)[1]+.024,z+v];
      a.quad(spot(-.69,.46),spot(.69,.46),spot(.69,.34),spot(-.69,.34),0x8a6b59,.24);
      for(const s of sides)a.quad(spot(s*.35-.13,0),spot(s*.35+.13,0),
        spot(s*.35+.13,-.36),spot(s*.35-.13,-.36),0xab8a70,.24);
    }
  }
}

function walk({a,c,ground,low,strut}){
  const tiles=low?63:115,step=247.6/tiles;
  for(const s of sides){
    const v=12.35*s;
    const point=(x,z,d)=>[x,ground(x,z)+d,z];
    for(let j=0;j<tiles;j++){
      const x=(j+.5-tiles/2)*step;
      const corners=(w,d,h)=>[
        point(x-w,v+d,h),point(x+w,v+d,h),point(x+w,v-d,h),point(x-w,v-d,h)];
      a.quad(...corners(step*.501,1.77,.28),0xd2b98d,.23);
      a.quad(...corners(step*.47,1.69,.31),0x342e34,.22);
      const star=(k,scale,h)=>{
        const r=(k%2?.37:.85)*scale,t=k*PI/5;
        return point(x+r*sin(t),v+r*cos(t),h);
      };
      for(let k=0;k<10;k++){
        a.tri(point(x,v,.336),star(k,1,.336),star(k+1,1,.336),0xf1c478,.57);
        if(!low)a.tri(point(x,v,.36),star(k,.86,.36),star(k+1,.86,.36),0xe78d86,.53);
      }
    }
    for(let j=-4;j<=4;j++){
      const x=j*26.66+s*3,z=s*10.46,h=ground(x,z);
      const top=h+10.13+1.37*sin(j*12+s),crown=[x+.36,top,z];
      strut([x,h-.41,z],crown,.32,0x906843,.19,6,.18);
      for(let i=0;i<10;i++){
        const t=i*.628,q=1.3+sin(i*4)*.41;
        const leaf=(r,y,d)=>[x+.36+sin(t)*r+d*cos(t),top+y,z+r*cos(t)-d*sin(t)];
        const green=i%2?0x73884c:0x566842;
        const strip=(f,side)=>{
          const v=q*3.2*f*(1-f)-f*f*(.84+.53*cos(i*2));
          const r=f*(2.46+.44*cos(i*4.1));
          return leaf(r,v,side*(.13+.26*sin(f*PI)));
        };
        const n=low?2:4;
        for(let j=0;j<n;j++){
          const s=j/n,e=(j+1)/n;
          const p=strip(s,-1),q=strip(e,-1),u=strip(e,1),v=strip(s,1);
          a.quad(p,q,u,v,green,.21);a.quad(v,u,q,p,green,.14);
          if(!low)a.beam(strip(s,0),strip(e,0),.066,0xa8a05b,.24);
        }
      }
      c.disc(x,top-.42,z,1.74,top+1.35);
    }
  }
}

function freeway({a,c,ground,strut,solid}){
  for(const side of sides){
    const z=side*9.62;
    strut([0,ground(0,z)-.53,z],[0,8.66,z],.34,steel,.16,6);
    a.ring(0,ground(0,z)+.27,z,.67,1.11,stone,.21,6);
  }
  for(const h of [7.37,8.63])strut([0,h,-9.62],[0,h,9.62],.24,steel,.24);
  for(let j=0;j<15;j++){
    const z=-9.62+j*1.28;
    a.beam([0,7.37,z],[0,8.61,z+1.28],.12,steel,.31);
  }
  for(const side of sides){
    const z=side*4.31;
    solid(-.31,6.02,z,.29,2.92,7.93,0x29695d,.21);
    for(const h of [6.15,8.82])a.box(-.52,h,z,.16,.11,7.86,white,.47);
    for(const t of sides){
      const v=z+t*1.58;
      a.box(-.49,7.95,v,.17,.36,2.31,white,.36);
      a.box(-.49,7.11,v,.17,.7,.21,white,.46);
      for(const k of sides)a.beam([-.51,7.09,v+.37*k],[-.51,6.72,v],.11,white,.46);
    }
    a.light(-.71,8.8,z,2.2,amber);
  }
}

export const models={sign,walk,bowl,cinema,observatory,freeway,coast,downtown,wilshire,capitol};
