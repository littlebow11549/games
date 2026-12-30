const {PI,sin,cos}=Math;
const stone=0xdcd1bd,steel=0x7d8895,blue=0x8fddff,white=0xfff9ea;
const glass=0x7392a8,orange=0xffac4b;
const sides=[-1,1];

export function downtown({a,c,plinth,low}){
  const n=low?16:28;
  plinth(50,43,3.4,0xab9788);
  // Stepped office wings on the central drum end at their measured levels.
  // The helipad occupies the 33.5 m circular cap recorded in way 495115500.
  a.ring(0,142,0,17.7,282,0x907f70,-2,n);
  c.disc(0,1,0,17.73,283);
  for(const side of sides){
    for(const [x,z,w,d,h] of [[21,0,10.71,26,195],[0,17.64,21.3,10.4,280],[17.16,1.15,10.68,17,250]]){
      const u=x*side,v=z*side;
      a.box(u,h*.5,v,w,h,d,0x9d8e7c,-2);
      c.box(u,0,v,w,d,h);
      for(const k of sides){
        for(const t of sides){
          a.box(u+k*w*.5,h*.5,v+t*d*.5,1.21,h,1.28,stone,.21);
        }
      }
      a.box(u,h-.75,v,w+.96,1.84,d+.71,stone,.29);
      for(let j=1;j*38<h;j++)a.box(u,j*38,v,w+.24,.83,d+.31,stone,.12);
    }
    for(const t of sides){
      const theta=side*t*PI*.25,x=side*15.62,z=t*15.62;
      a.box(x,112.5,z,10.1,225,6.57,0xaaa397,-2,theta);
      a.box(x,224.45,z,10.5,1.21,7.14,stone,.31,theta);
      c.box(x,0,z,10.11,6.59,225,theta);
    }
  }
  for(const y of [34,76,119,155,195,225,250,280]){
    a.ring(0,y,0,18.16,.98,stone,.14,n);
  }
  for(const p of a.wheel(0,0,0,17.71,n)){
    a.beam(p,[p[0],281,p[2]],.53,stone,.19);
  }
  a.ring(0,288,0,16.48,17,0xc5b9a9,-1,n,16.48);
  a.ring(0,300.2,0,15.21,9.41,0x596976,-2,n);
  a.ring(0,307.71,0,15.74,4.2,steel,.28,n,16.7);
  for(const y of [281.4,296,304.4,309.5]){
    a.ring(0,y,0,16.82,.63,orange,.97,n);
  }
  for(const p of a.wheel(0,282,0,16.72,16)){
    a.beam(p,[p[0],296.21,p[2]],.41,white,.63);
  }
  for(const p of a.wheel(0,309.39,0,15.3,8)){
    a.orb(...p,.49,0xff4725,3.18,6);
  }
  a.ring(0,309.88,0,8.6,.02,0xeee4d8,.37,n);
  a.ring(0,309.91,0,8.12,.02,steel,.21,n);
  a.box(0,309.95,0,6,.067,1.47,white,.46);
  for(const s of sides)a.box(s*3,309.95,0,1.55,.07,8.53,white,.46);
  c.disc(0,280,0,16.69,309.9);
}

export function wilshire({a,c,solid,plinth,low}){
  plinth(78,73,2.8,0x918c86,-18,-11);
  solid(-19,2.68,-9,76,22.34,77.74,0x6d8494,-1);
  solid(-38,2,32,37,23,20,0x665646,-3);
  solid(25,1,-31,59.3,24,35.08,glass,-1);
  for(const h of [7,16,24.8]){
    a.box(-19,h,-9,77,1.23,78.36,stone,.21);
    a.box(25,h,-31,60,1.23,35.68,steel,.24);
  }
  // The tower occupies the north edge of its much wider seven-storey podium.
  // The blade and mast terminate over the recorded rooftop part 901739648.
  const n=low?16:30;
  const floor=(h,rx=29.17,rz=17.33)=>{
    return Array.from({length:n},(_,j)=>{
      const u=2*PI*j/n;
      const shape=t=>Math.sign(t)*Math.abs(t)**.78;
      return [28.67+rx*shape(sin(u)),h,-31.46+rz*shape(cos(u))];
    });
  };
  const lo=floor(23),roof=floor(268,27.31,15.41);
  a.shell(lo,roof,0x648ba1,-1);
  c.box(28.67,23,-31.46,53.41,30.64,268);
  for(let i=0;i<n;i++){
    a.beam(lo[i],roof[i],i%5===0?.71:.29,i%5===0?blue:steel,.36);
  }
  for(let j=1;j<9;j++){
    const t=j/9;
    const h=23+245*t,w=29.37-1.86*t,d=17.54-1.92*t;
    a.shell(floor(h,w,d),floor(h+.71,w,d),0xbdc7cb,.28,false);
  }
  const blade=(t,v,h)=>[2.56+t*51.5,268+h,-31.46+v*(1-t*.62)];
  const rise=t=>1+37*Math.sin(t*PI*.55)**1.36;
  for(let i=0;i<14;i++){
    const t=i/14,s=(i+1)/14;
    const p=blade(t,-6,rise(t)),q=blade(s,-6,rise(s));
    const r=blade(t,6,rise(t)),u=blade(s,6,rise(s));
    a.quad(r,u,q,p,white,.45);
    a.quad(blade(t,6,0),blade(s,6,0),u,r,0x97b0c6,-1);
    a.quad(blade(s,-6,0),blade(t,-6,0),p,q,0x97b0c6,-1);
    a.beam(p,q,.69,blue,.93);
    a.beam(r,u,.69,blue,.93);
    if(i%2===0)a.beam(blade(t,6,0),r,.41,steel,.29);
    c.box(2.56+(t+s)*25.75,268,-31.46,3.88,12*(1-t*.62),268+rise(s));
  }
  const x=54.1,z=-32.35;
  a.ring(x,189,z,1.31,287,0xbac4cb,.23,10,.61);
  a.beam([x,268,z],[x,335.1,z],.46,white,.66,8);
  a.orb(x,334.71,z,.59,0xff5032,3.9,8);
  c.disc(x,264,z,1.11,335.3);
}

export function capitol({a,c,solid,plinth,low}){
  const x=-2.8,z=-4.55;
  plinth(34,53,.94,0x949498);
  solid(-4,.92,0,26.5,6.71,53,0xa2896e,-2);
  solid(9,.92,-17.5,15.1,6.71,17.6,0x946751,-2);
  const n=low?16:28;
  a.ring(x,24.3,z,14.47,39.38,0x665349,-1,n);
  for(let k=0;k<12;k++){
    const h=7.52+k*3.32;
    a.ring(x,h,z,15.41,.76,stone,.37,n);
    if(!low)a.ring(x,h-.4,z,15.26,.22,0x805e44,.21,n,15.26,false);
  }
  c.disc(x,6.8,z,15.41,44.67);
  for(const [u,,v] of a.wheel(x,8,z,14.37,n)){
    a.beam([u,8,v],[u,44,v],.37,white,.41);
  }
  a.ring(x,44.78,z,9.16,1.19,steel,.23,16,7);
  a.ring(x,45.74,z,4.61,.98,stone,.39,12,1.14);
  a.orb(x,46.41,z,.39,0xff472e,3.17,8);
  c.disc(x,44.6,z,6.62,46.8);
}
