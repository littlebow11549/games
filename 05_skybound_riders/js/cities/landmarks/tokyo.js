import {rainbow} from './bridges.js?v=r54-world';
import {kaminarimon,sensoji,palace,station} from './tokyo-heritage.js?v=r54-world';

const {PI,sin,cos,sqrt,max}=Math;
const white=0xfff8e9,red=0xff531b,rust=0x9c321b,ivory=0xf1ecdb;
const steel=0x8198a8,slate=0x526775,blue=0x85d8ff;
const sides=[-1,1];
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);

// Surveyed square at the feet is 80 m across. A different coefficient of
// taper above 150 m gives the characteristic waist and open steel arches.
function tokyoTower(lot){
  const {a,c,solid,strut,ground,plinth,low}=lot;
  const stages=[
    [0,80,red],[20,63,red],[40,50,red],[62,38,red],[80,29,red],
    [100,23,red],[119,20,red],[133,19,red],[150,18,red],[162,16,white],
    [175,15,white],[188,14,red],[201,13,red],[214,11.9,red],[226,11,white],
    [242,10,white],[254,9,red],[266,7.6,red],[278,6.4,white]
  ];
  for(let j=1;j<stages.length;j++){
    const [lo,w,paint]=stages[j-1],[hi,d]=stages[j];
    const bottom=a.corners(0,lo,0,w,w),top=a.corners(0,hi,0,d,d);
    const girder=j<3?1.94:j<8?1.36:.94;
    for(let i=0;i<4;i++){
      const k=(i+1)%4,p=bottom[i],q=top[i];
      strut(p,q,girder,paint,paint===white?.82:.73);
      // Narrow sun-facing flanges read as separate members in a close pass.
      if(!low){
        const flange=v=>[v[0]+Math.sign(v[0])*girder*.69,v[1],v[2]+Math.sign(v[2])*girder*.69];
        a.beam(flange(p),flange(q),girder*.25,paint===red?0xff8c3e:white,.92);
      }
      if(j<=2){
        const inner=v=>[v[0]*.84,v[1],v[2]*.84];
        const s=inner(p),t=inner(q);
        strut(s,t,1.31,paint,.26);
        strut(s,q,.87,paint,.33);
        strut(t,p,.87,paint,.33);
        a.beam(t,q,1.08,paint,.29);
        if(j===1)continue;
      }
      strut(q,top[k],girder*.72,paint,.62);
      if(j===2){
        const arc=t=>{
          const h=33.6-30*(2*t-1)**2,r=80-h*.766;
          const line=a.corners(0,h,0,r,r);
          return mix(line[i],line[k],t);
        };
        const count=low?8:14;
        for(let n=0;n<count;n++){
          const t=n/count,u=(n+1)/count;
          const arcPoint=arc(t);
          strut(arcPoint,arc(u),1.03,red,.35,6);
          strut(arcPoint,mix(q,top[k],t),.59,red,.32);
          if(!low)strut(arcPoint,mix(q,top[k],u),.49,red,.32);
        }
        continue;
      }
      strut(p,top[k],girder*.58,paint,.59);
      strut(bottom[k],q,girder*.58,paint,.56);
      if(!low&&j<11){
        const m=mix(q,top[k],.5);
        a.beam(m,mix(p,bottom[k],.5),girder*.32,paint,.68);
        a.beam(mix(p,q,.5),mix(bottom[k],top[k],.5),girder*.34,paint,.61);
      }
    }
  }
  // The ground-floor relation 4247313 includes a projecting south door.
  // Open bays in the arches on either side remain accessible above grade.
  plinth(76.4,45.33,1.41,0xb3b3a5,-.29,.38);
  solid(-.29,1.31,.38,76.34,18.82,45.25,0x7a8fa4,-2);
  solid(27.5,.48,26.17,18.57,19.66,7.37,0x4f6e82,-1);
  for(const h of [2.5,6.6,11,15.41,20.3])a.box(-.29,h,.38,76.92,.97,45.69,ivory,.25);
  a.box(-.29,20.86,.38,69,.81,40,steel,.21);
  a.box(27.5,20.29,26.17,19,.98,7.67,white,.26);
  for(let j=-8;j<=8;j++){
    for(const t of sides)a.box(j*4.2,11,t*22.68+.38,.41,17.57,.47,white,.28);
  }
  for(const [x,,z] of a.corners(0,0,0,80,80)){
    const h=Math.min(ground(x,z)-1,-.6);
    solid(x,h,z,7.05,3.5-h,7.05,0x977565,.12);
    a.box(x,2.99,z,7.65,.62,7.65,ivory,.25);
    a.box(x,4.16,z,5.21,1.89,5.21,rust,.16);
  }
  for(const s of sides){
    solid(s*2.16,20,0,3.81,123,4.86,rust,.29);
    for(const t of sides){
      a.box(s*3.95,79,t*2.48,.4,126,.4,white,.19);
      a.box(s*2.86,79,t*2.48,.56,126,.34,0xa73b2e,.19);
    }
  }
  // Emergency stairs wind between the two vertical lift shafts.
  const levels=low?14:29;
  for(let j=0;j<levels;j++){
    const side=j%2?1:-1,lo=21+j*101/levels,hi=lo+101/levels;
    a.beam([3.1*side,lo,2.98],[-3.1*side,hi,2.98],.38,ivory,.32);
    a.box(-3.1*side,hi,2.89,2.54,.48,1.64,red,.46);
    if(!low)a.beam([3.1*side,lo,-2.98],[-3.1*side,hi,-2.98],.32,ivory,.27);
  }
  c.box(0,21,0,8.14,7.47,121);
  // Chamfered service floors below the main deck, from way 313815246.
  const floor=h=>[[-9.6,14.7],[9.6,14.7],[14.7,9.6],[14.7,-9.6],
    [9.6,-14.7],[-9.6,-14.7],[-14.7,-9.6],[-14.7,9.6]].map(([x,z])=>[x,h,z]);
  a.shell(floor(120),floor(130),0x694034,-1);
  for(const h of [120.5,125,129.49])a.shell(floor(h-.68),floor(h+.68),h===125?white:red,.66,false);
  const face=floor(120);
  for(let j=0;j<8;j++){
    const p=face[j],q=face[(j+1)%8];
    for(const t of [0,.33,.66]){
      const r=mix(p,q,t);
      a.beam(r,[r[0],130,r[2]],.43,red,.61);
    }
  }
  c.box(0,120,0,29.5,19.29,130);
  c.box(0,120,0,19.29,29.5,130);
  c.disc(0,120,0,15.41,130);
  solid(0,153,0,4,123,4,0xb74c37,.24);
  for(const [y,w,h] of [[146,21.16,16.41],[249.6,15.12,11]]){
    a.box(0,y,0,w,h,w,0x294770,-1);
    for(const s of sides){
      a.box(0,y+s*h*.5,0,w+1.32,2.01,w+1.32,red,.62);
      a.box(0,y+s*h*.36,0,w+.96,1.21,w+.96,white,.98);
    }
    a.box(0,y,0,w+.7,.61,w+.7,red,.31);
    const level=y+h*.5+2.11;
    const rim=a.corners(0,level,0,w+.8,w+.8);
    for(let k=0;k<4;k++){
      const p=rim[k],q=rim[(k+1)%4];
      a.beam(p,q,.14,steel,.34);
      const count=low?4:9;
      for(let j=0;j<count;j++){
        const [x,,z]=mix(p,q,j/count);
        a.beam([x,level,z],[x,level-1.42,z],.094,steel,.37);
        a.beam([x*.978,y-h*.41,z*.978],[x*.978,y+h*.41,z*.978],.137,red,.28);
      }
      a.orb(...p,.48,0xff421c,2.86,6);
    }
    c.box(0,y-h*.5-.72,0,w+1.14,w+1.14,level);
  }
  for(let j=0;j<4;j++)a.ring(0,267+j*3.1,0,5.1,1.32,j%2?white:red,.31,10);
  for(let j=0;j<6;j++){
    const r=3.45-j*.46,y=277.1+j*9.12;
    a.ring(0,y+4.56,0,r,9.17,j%2?red:white,.32,8,r-.31);
    if(j%2===0)a.ring(0,y+2.24,0,r+1.17,1.22,red,.56,8);
    c.disc(0,y,0,r+.41,y+9.12);
  }
  a.orb(0,331.95,0,1.05,0xff2b1d,3.93,8);
  c.disc(0,331,0,1,333);
}

function skytree({a,c,strut,low,high}){
  // A three-point section gradually becomes circular beneath the Tembo deck.
  // The shaft, peripheral diagonals and observation floors are independent.
  const ring=t=>Array.from({length:12},(_,i)=>{
    const angle=i*PI/6;
    const r=13.6+14.6*(1-t)**2.38+(1-t)**3*6.93*cos(3*angle);
    return [r*sin(angle),474*t,r*cos(angle)];
  });
  const count=low?14:20;
  for(let j=0;j<count;j++){
    const p=ring(j/count),q=ring((j+1)/count);
    for(let i=0;i<12;i++){
      const k=(i+1)%12;
      strut(p[i],q[i],i%4?1.02:1.34,white,.23);
      strut(p[i],q[k],.74,ivory,.32);
      strut(p[i],q[(i+11)%12],.59,white,.27);
      if(j%2)strut(q[i],q[k],.72,steel,.32);
      if(high&&j<13){
        a.beam(mix(p[i],q[i],.5),mix(p[k],q[k],.5),.31,0xc8d6da,.23);
      }
    }
  }
  a.ring(0,7,0,23,18,0x7593a7,-1,12,21);
  a.ring(0,16,0,21.51,1.11,ivory,.36,12);
  c.disc(0,-2,0,22,16.6);
  a.ring(0,237,0,10.96,474,0x526575,-1,12,8.13);
  c.disc(0,0,0,10.22,474);
  for(const [y,r,h] of [[344,32.1,33],[449,22.8,22]]){
    const n=low?16:28;
    a.ring(0,y,0,r*.63,h,0x7292b6,-1,n,r);
    for(let i=0;i<4;i++){
      const hi=y+h*(i/3-.5),w=r*(.654+.122*i);
      a.ring(0,hi,0,w,1.03,i%2?white:blue,.76,n);
      c.disc(0,hi-1,0,w,i===3?hi+1:hi+h/3);
    }
    for(let i=0;i<n;i++){
      const angle=2*PI*i/n;
      const p=(t,theta=angle)=>[r*(.646+.38*t)*sin(theta),y+h*(t-.5),r*(.646+.38*t)*cos(theta)];
      a.beam(p(0),p(1),.33,white,.21);
      if(y>400)a.beam(p(i/n),p((i+1)/n,angle+2*PI/n),1.32,0xcbe8f9,.49,6);
    }
  }
  // The antenna mast emerges from a pale steel cage above the second
  // gallery. The longitudinal seams continue into the narrower whip.
  a.ring(0,501,0,7.24,71,steel,.17,16,4.18);
  const harness=t=>a.wheel(0,465.5+t*71,0,13.1-t*5.56,low?8:12);
  for(let j=0;j<6;j++){
    const p=harness(j/6),q=harness((j+1)/6);
    for(let k=0;k<p.length;k++){
      const s=(k+1)%p.length;
      a.beam(p[k],q[k],.67,white,.36);
      a.beam(p[k],q[s],.39,ivory,.42);
      a.beam(p[k],p[s],.54,white,.23);
    }
  }
  c.disc(0,465,0,12.04,537);
  for(let j=0;j<8;j++){
    const r=8-j*.916,y=536.4+12*j;
    a.ring(0,y+6,0,r,12.1,white,.28,12,r-.91);
    a.ring(0,y+5,0,r+.91,1.32,blue,1.23,12);
    a.ring(0,y+8.4,0,r+.51,.92,white,.49,12);
    c.disc(0,y,0,r+.25,y+12.1);
  }
  a.orb(0,632.9,0,1.1,0xff482e,3.46,8);
  c.disc(0,632,0,1.26,634);
}

function shinjuku({a,c,solid,plinth,low}){
  const stone=0xb6b5b4,cap=0xe1d7c6;
  plinth(108,45,2.75,0x97918d);
  solid(0,2.6,0,105,119,41,0x6e7787,-2);
  solid(0,120,0,95,31,36,0x85868d,-2);
  solid(0,3,0,108,16,46,0x878789,-2);
  for(const y of [18.6,23,74,118,121.6,147.5]){
    a.box(0,y,0,y<123?105.7:96,1.43,y<123?41.82:36.6,stone,.18);
  }
  for(const t of sides){
    for(let j=-6;j<=6;j++){
      const x=j*8.28;
      a.box(x,73,t*20.89,j%2===0?2.2:1.24,102,1.26,stone,.16);
      if(j%2===0)a.box(x,71,t*21.6,1.04,104,.22,slate,.12);
      if(Math.abs(j)<6)a.box(x,136,t*18.3,1.54,28,1.51,stone,.14);
    }
    for(let j=-2;j<=2;j++)a.box(t*52.8,71,j*7.47,.93,101,1.74,stone,.18);
    const cx=t*30.68;
    const shape=(h,w)=>a.wheel(cx,h,0,w,8,PI/8);
    for(const [lo,hi,w] of [[150,183,22.2],[183,216,20.45],[216,237.5,17.46]]){
      const bottom=shape(lo,w),top=shape(hi,w);
      a.shell(bottom,top,0x7a8293,-2);
      c.disc(cx,lo,0,w*.977,hi);
      for(let k=0;k<8;k++){
        const i=(k+1)%8;
        a.beam(bottom[k],top[k],1.26,stone,.19);
        a.beam(top[k],top[i],1.21,cap,.18);
        if(!low){
          for(const frac of [.31,.69]){
            a.beam(mix(bottom[k],bottom[i],frac),mix(top[k],top[i],frac),.7,stone,.18);
          }
          for(let j=1;j<=4;j++){
            a.beam(mix(bottom[k],top[k],j/5),mix(bottom[i],top[i],j/5),.38,stone,.19);
          }
        }
      }
    }
    a.ring(cx,238.4,0,15.4,2.9,cap,.2,8,11.61);
    a.ring(cx,240.8,0,10.1,2.7,slate,.14,8,9.38);
    a.orb(cx,242.67,0,.73,0xff3921,3.21,6);
    c.disc(cx,237.5,0,12.3,243.4);
  }
}

function shibuya({a,c,solid,plinth,low}){
  const glass=0x7fa6bb,wall=0xa7bfcb;
  plinth(67,58,1.27,0x949da4);
  solid(0,1.2,0,67,44.8,58,0x5c839d,-1);
  for(const y of [7.1,11.6,21.9,38.3,46]){
    a.box(0,y,0,68,.95,59,wall,.16);
  }
  solid(-1.9,44,1.6,60.4,169,48.8,glass,-1);
  solid(1.5,45,-13.65,51.31,170,24.13,0x638dad,-1);
  const sidesPerWall=low?9:19;
  for(const s of sides){
    const f=1.6+24.46*s;
    for(let i=0;i<=sidesPerWall;i++){
      const x=-32.2+i*60.6/sidesPerWall;
      a.box(x,129,f,.33,166,.45,wall,.22);
    }
    a.box(s*30.36-1.9,128,1.5,.62,169,2.33,0xd1dce0,.19);
    a.box(s*30.36-1.9,128,-14.4,.61,169,2.33,0xd1dce0,.19);
    for(let j=0;j<=7;j++)a.box(s*30.32-1.9,129,1.6+(j/7-.5)*48.8,.45,166,.35,wall,.22);
  }
  for(const y of [75,151,204,212])a.box(-1.9,y,1.6,61,.76,49.25,0x98b0ba,.24);
  solid(-2.12,212,1.6,59.7,9.4,48.4,0x718ea1,-1);
  solid(-2.12,221,1.6,59.85,1.46,48.48,wall,.17);
  solid(-14.1,222,3,29.46,6.5,27.11,0x839eac,-2);
  solid(-10.2,227,6,16.9,2.55,19.2,0xeae7d7,.31);
  const edge=a.corners(-2.12,225,1.6,58.8,47.84);
  for(let i=0;i<4;i++){
    const p=edge[i],q=edge[(i+1)%4];
    a.beam(p,q,.23,blue,.64);c.beam(p,q,.36);
    a.orb(...p,.54,0xff452f,2.73,6);
  }
}

function tokyoDome({a,c,low}){
  const n=low?24:48,r=105.8;
  const tube=(y,size)=>a.wheel(0,y,0,size,n,0,size*.991);
  a.shell(tube(-2,99),tube(19,r),0xc0b8aa,.18);
  a.shell(tube(8,104.9),tube(18,106),0x597384,-2);
  for(const y of [8,11,16,19])a.ring(0,y,0,106.71,1.09,ivory,.22,n);
  c.disc(0,-2,0,105.7,21);
  // Air-supported membrane and the two fields of crossed tension cables.
  const at=(x,z)=>19+37*max(0,1-(x*x+z*z)/r**2)**.68;
  const m=low?6:11;
  for(let j=0;j<m;j++){
    const lo=r*(1-j/m),hi=r*(1-(j+1)/m);
    const y=at(lo,0),h=at(hi,0);
    a.shell(tube(y,lo),tube(h,hi),j%2?0xecf4f3:0xe0eceb,.2,false);
    c.disc(0,y,0,(lo+hi)*.5,h);
  }
  const sub=low?10:18;
  for(const dir of [0,1])for(let j=-6;j<=6;j++){
    const u=j*15.5,l=sqrt(r**2-u**2);
    const p=i=>{
      const v=l*(2*i/sub-1),h=at(u,v)+.18;
      return dir?[u,h,v*.991]:[v,h,u*.991];
    };
    for(let k=0;k<sub;k++)a.beam(p(k),p(k+1),.215,steel,.19);
  }
  for(let j=0;j<n;j++){
    const angle=2*PI*j/n,x=sin(angle),z=cos(angle);
    a.beam([x*100,0,z*100],[x*106.7,19,z*106.7],1.43,ivory,.19);
    if(j%4===0)a.box(x*103,6,z*103,17,3.2,6,steel,.28,angle);
  }
}

export const models={tokyoTower,skytree,kaminarimon,sensoji,palace,station,
  shinjuku,shibuya,tokyoDome,rainbow};
