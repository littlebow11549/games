import {detailSurface,inscription} from './taiwan-finish.js?v=r54-world';
import {localSite} from './frame.js?v=r54-world';
import {taiwanSites,taiwanExtras} from './taiwan-sites.js?v=r54-world';

const models={};
export async function buildTaiwan(ctx){
  const entries=[];
  function update({x,z}){
    for(const {mesh,rangeSq} of entries){
      const dx=x-mesh.position.x,dz=z-mesh.position.z;
      mesh.visible=dx*dx+dz*dz<rangeSq;
    }
  }
  function dispose(){
    for(const {mesh} of entries){
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    entries.length=0;
  }
  try{
    for(const site of [...taiwanSites,...taiwanExtras]){
      const local=localSite(ctx,site);
      models[site.key](local);
      const mesh=local.finish();
      detailSurface(mesh);
      const range=1340+site.height*30+Math.max(...site.footprint)*6;
      entries.push({mesh,rangeSq:range*range});
      await ctx.yieldIfBusy?.();
    }
  }catch(e){dispose();throw e;}
  return {update,dispose};
}

// Construction helpers use local metres. Roof tile coursing and facade bays are
// geometry in the site's indexed mesh, without per-window draw calls or atlases.
const signs=[-1,1],{sin,cos,PI,max,min}=Math;
const marble=0xe6e4dc,stone=0xafafad,blue=0x22518e,azure=0x367bc1,bronze=0xffc969;
const scarlet=0xb63825,brick=0xa54934,ochre=0xdf8a21,shadow=0x422d29,glass=0x294055;
const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
const up=([x,y,z],dy)=>[x,y+dy,z];

function face(a,x,y,z,w,h,paint,mode=0,yaw=0){
  const u=cos(yaw)*w*.5,v=-sin(yaw)*w*.5;
  a.quad([x-u,y,z-v],[x+u,y,z+v],[x+u,y+h,z+v],[x-u,y+h,z-v],paint,mode);
}
function floor(a,x,y,z,w,d,paint,mode=0,yaw=0){
  a.quad(...a.corners(x,y,z,w,d,yaw),paint,mode);
}
function hallRoof(l,x,y,z,w,d,h,ridge,paint,edge,lift=1.8){
  const {a,c,low,high}=l;
  const rim=a.corners(x,y,z,w,d),cap=a.corners(x,y+h,z,ridge,1);
  const n=low?4:high?10:6;
  // Concave hip with a lifting curve through each bird-tail corner.
  const point=(i,t,s)=>{
    const j=(i+1)%4;
    const p=lerp(lerp(rim[i],rim[j],t),lerp(cap[i],cap[j],t),s);
    p[1]=y+h*s*(.39+.61*s)+lift*(2*t-1)**4*(1-s)**3;
    return p;
  };
  for(let i=0;i<4;i++){
    const strips=low?2:3;
    for(let k=0;k<n;k++){
      const start=k/n,end=(k+1)/n;
      let p=point(i,start,0),q=point(i,end,0);
      a.quad(up(p,-.58),up(q,-.58),q,p,edge,.25);
      a.tri(up(q,-.58),up(p,-.58),[x,y-.3,z],shadow);
      for(let j=1;j<=strips;j++){
        const r=point(i,start,j/strips),s=point(i,end,j/strips);
        a.quad(p,q,s,r,paint,.08);
        if(!k)a.beam(p,r,min(.46,w*.016),edge,.16);
        if(high||(!low&&w>26)){
          for(const f of high?[.18,.52,.85]:[.34,.72]){
            const b=up(lerp(p,q,f),.07),t=up(lerp(r,s,f),.07);
            a.quad(b,up(lerp(p,q,f+.024),.07),up(lerp(r,s,f+.024),.07),t,edge,.08);
          }
        }
        p=r;q=s;
      }
    }
    const tip=point(i,0,0);
    a.beam(tip,up(lerp(tip,[x,y,z],-.035),lift*.67),min(.52,w*.019),edge,.28,4,.07);
  }
  a.box(x,y+h,z,ridge+1,.87,1.2,edge,.22);
  for(const f of signs)a.beam([x+f*ridge*.46,y+h,z],[x+f*(ridge*.52+.25),y+h+lift*.6,z],.47,edge,.2,4,.17);
  c.box(x,y-.58,z,w,d,y+h*.16);
  c.box(x,y,z,(w+ridge)*.5,d*.51,y+h*.64);
  c.box(x,y,z,ridge+1,d*.17,y+h+.45);
}
// Paired flights flank a contrasting central stone ramp.
function steps({a,c,low},x,z,dir,w,d,h){
  const n=low?8:18;
  for(let j=0;j<n;j++){
    const span=(n-j)*d/n;
    a.box(x,h*(j+.5)/n,z+dir*span*.5,w,h/n,span,j%2?0xc9c6bd:0xdbd9d5);
  }
  for(const f of [-1,0,1]){
    const cx=x+f*w*.492;
    a.beam([cx,h+.2,z],[cx,.3,z+dir*d],f?.68:w*.067,marble,.1,4);
  }
  for(let j=0;j<5;j++)c.box(x,-.2,z+dir*d*(j+.5)/5,w,d/5,h*(5-j)/5);
}
function pillars({a,low},z,w,count,bottom,h,paint,r){
  for(let j=0;j<=count;j++){
    const u=w*(j/count-.5);
    a.ring(u,bottom+h*.5,z,r,h,paint,.08,low?5:8);
    if(!low)a.box(u,bottom+h-.6,z,r*3.3,1.2,r*3,bronze,.23);
  }
}
function windows(a,w,y,z,bays,floors,h,paint,side=1,x=0){
  for(let j=0;j<floors;j++)for(let i=0;i<bays;i++){
    const u=x+w*((i+.5)/bays-.5),lit=(i*119+j*23)%13<4;
    face(a,u,y+h*j,z,w/bays*.62,h*.64,lit?0xe2ac6a:paint,lit?.67:.07,side<0?PI:0);
  }
}
// Visible voussoirs frame a physical, traversable opening. The thin soffit
// follows the ellipse instead of a solid bounding box across the passage.
function arch({a,c,low},x,w,d,y,rise,top,paint,rim){
  const n=low?10:18,r=w*.5;
  function pt(i,s,dr=0){
    const t=PI*i/n;
    return [x-(r+dr)*cos(t),y+(rise+dr)*sin(t),s*(d*.5+dr*.08)];
  }
  for(let i=0;i<n;i++){
    const p=pt(i,1),q=pt(i+1,1),m=pt(i,-1),b=pt(i+1,-1);
    a.quad(p,m,b,q,shadow);
    for(const s of signs){
      const j=s>0?i:i+1,k=s>0?i+1:i;
      const t=pt(j,s),u=pt(k,s);
      a.quad(t,u,[u[0],top,u[2]],[t[0],top,t[2]],paint);
      a.quad([t[0],t[1],t[2]+s*.03],[u[0],u[1],u[2]+s*.03],pt(k,s,.38),pt(j,s,.38),rim,.12);
    }
    c.box((p[0]+q[0])/2,(p[1]+q[1])/2,0,q[0]-p[0],d,top);
  }
  a.box(x,top+.08,0,w,.18,d,rim);
}

// Eight roof planes and two skirts over the white drum. The projecting
// staircase faces the gate along the actual NW axis of the memorial park.
function memorial(l){
  const {a,c,solid,low}=l;
  // Recess the centre of each terrace behind the staircase. A continuous
  // box here would cover the upper treads and block the climb.
  for(let i=0;i<4;i++){
    const width=124-i*6,front=width*.5-38;
    const bottom=i?5+(i-1)*3:-.4,height=i?3:5.4;
    const course=(x,z,w,d)=>{
      solid(x,bottom,z,w,height,d,i?marble:stone,.09);
      a.box(x,bottom+height,z,w+.32,.36,d+.32,0xd3d1ce,.15);
    };
    course(0,front*.5,width,width-front);
    for(const f of signs)course(f*(width+39)*.25,-38-front*.5,(width-39)*.5,front);
  }
  steps(l,0,-38,-1,39,47,14.3);
  for(const f of signs){
    a.box(f*50,14.85,0,.66,1.6,100,marble,.13);
    for(let i=0;i<=16;i++)a.box(f*50,15,6.25*i-50,1.2,2.6,1.2,marble,.08);
    a.box(f*35,14.8,-50,30,1.6,.66,marble,.13);
    for(let i=0;i<5;i++)a.box(f*(20+i*6),15,-50,1.2,2.6,1.2,marble,.08);
  }
  const oct=(y,r)=>a.wheel(0,y,0,r,8,PI/8);
  a.shell(oct(14,29),oct(39,28.7),marble,.1);
  c.disc(0,14,0,28,39);
  for(let i=0;i<8;i++){
    const yaw=PI*i/4,px=sin(yaw),pz=cos(yaw);
    face(a,px*26.9,14,pz*26.9,15,20,0xc9c3b8,0,yaw);
    face(a,px*27,14,pz*27,12,17.4,0x433627,0,yaw);
    const filigree=0xb48346;
    for(let j=-2;j<=2;j++){
      face(a,px*27.06+cos(yaw)*j*2.4,14.3,pz*27.06-sin(yaw)*j*2.4,.18,17,filigree,.12,yaw);
    }
    for(let j=0;j<5;j++)face(a,px*27.09,15.7+3.6*j,pz*27.09,11.9,.21,filigree,.12,yaw);
    face(a,px*27.1,31.9,pz*27.1,9,2.5,i===4?bronze:0xab834f,.4,yaw);
    for(const f of signs)a.box(px*27+f*7*cos(yaw),24,pz*27-f*7*sin(yaw),1.4,20.3,1.7,marble,.18,yaw);
  }
  inscription(a,'中正紀念堂',0,32.3,-27.19,1.54,0x382715,-1);
  for(const [h,r,high,top] of [[38,36,46,23],[46,31,63,3.2]]){
    a.shell(oct(h-1.3,r-3),oct(h,r),blue,.1);
    const n=low?4:8;
    const level=(i,f,t)=>{
      const p=lerp(lerp(oct(h,r)[i],oct(h,r)[(i+1)%8],f),lerp(oct(high,top)[i],oct(high,top)[(i+1)%8],f),t);
      p[1]=h+(high-h)*t*(.38+.62*t)+2.7*(2*f-1)**4*(1-t)**3;
      return p;
    };
    for(let i=0;i<8;i++){
      for(let k=0;k<n;k++){
        let p=level(i,k/n,0),q=level(i,(k+1)/n,0);
        a.quad([p[0],h,p[2]],[q[0],h,q[2]],up(q,.28),up(p,.28),azure,.33);
        for(let j=1;j<=3;j++){
          const m=level(i,k/n,j/3),b=level(i,(k+1)/n,j/3);
          a.quad(p,q,b,m,blue,.22);
          if(!k)a.beam(p,m,.5,azure,.35);
          if(!low) a.quad(up(p,.08),up(lerp(p,q,.06),.08),up(lerp(m,b,.06),.08),up(m,.08),azure,.16);
          p=m;q=b;
        }
      }
      const tip=level(i,0,0);
      a.beam(tip,up(tip,1.6),.46,bronze,.47,5,.06);
      a.light(...tip,2,0xfab351);
    }
    c.disc(0,h-1,0,r-1,h+2.3);c.disc(0,h,0,(r+top)*.5,high-2.2);
  }
  a.shell(oct(44,23),oct(46,24),0x303e5a);
  a.ring(0,64,0,3.5,2,bronze,.58,12,1.6);
  a.ring(0,67.5,0,1.6,5,bronze,.58,10,.11);
  c.disc(0,57,0,5,70);
  a.light(0,70,0,3,bronze);
}
function gate(l){
  const {a,plinth,solid}=l;
  // Five archways and the six paired piers of the Liberty Square pailou.
  for(const f of signs)for(const [x,h] of [[8.4,20],[22.1,15.5],[33.25,11.6]]){
    plinth(3.4,16,1.5,stone,f*x,0);
    solid(f*x,1.5,0,2.5,h-1.5,7,marble,.12);
    for(const s of signs){
      l.strut([f*x,1.4,s*7],[f*x,h*.64,s*3],1.4,marble,.11,4,.72);
      a.box(f*x,h*.84,s*3.5,2.8,.67,.94,stone);
    }
  }
  for(const [x,w,h] of [[0,14.3,21],[15.25,11.2,16],[-15.25,11.2,16],[27.675,8.65,12],[-27.675,8.65,12]]){
    arch(l,x,w,5,h*.51,h*.26,h,marble,stone);
    a.box(x,h,0,w+2,.54,6.4,blue);
    hallRoof(l,x,h+.41,0,w+4.3,8.4,w*.18,w*.72,blue,azure,1.08);
    if(!x){
      solid(0,22,0,12,3.2,5.9,marble,.18);
      hallRoof(l,0,25,0,16.7,7.7,3.8,11,blue,azure,1.13);
    }
    for(const f of signs){
      face(a,x,h-.24*h,f*2.58,w*.77,h*.177,marble,.24,f>0?0:PI);
      if(!x)inscription(a,'自由廣場',0,16.55,f*2.68,2.17,0x211e1e,f);
      a.light(x,h-.33,f*3.35,1.05,bronze);
    }
  }
  // Paving grid and radiating inlays beneath the two performing arts halls.
  floor(a,0,.17,195,86,394,0xbebbb4,.07);
  for(const f of signs)floor(a,f*41,.21,195,1.1,394,stone);
  for(let j=0;j<33;j++)floor(a,0,.21,12*j,82,.29,0x928d88);
  const ring=r=>a.wheel(0,.26,115,r,32);
  const outer=ring(39),inner=ring(33);
  for(let i=0;i<32;i++){
    const j=(i+1)%32;
    a.quad(outer[i],outer[j],inner[j],inner[i],i%2?stone:marble);
    if(i%2)a.tri(inner[i],inner[j],[0,.26,115],0xd5d0ca);
  }
}
function theater(l){
  const {a,solid,plinth,site}=l;
  const opera=site.key==='theaterHall';
  plinth(101,68,4,stone,0,-3);
  steps(l,0,29,1,20,22,5.1);
  solid(0,4,-3,70,14,56,0x762f22,.13);
  for(const f of signs){
    windows(a,65,6,f*28.1-3,13,1,15,shadow,f);
    pillars(l,f*32-3,70,12,4,14,scarlet,1);
    a.box(0,17,f*32-3,72,1.5,2,0x24534b,.28);
  }
  hallRoof(l,0,18,-3,81,76,7,57,ochre,bronze,2.8);
  solid(0,23,-3,56,3.2,34,scarlet,.12);
  hallRoof(l,0,26,-3,69,48,10,opera?47:30,ochre,bronze,2.7);
  for(const f of signs)for(const g of signs){
    hallRoof(l,f*42,9,g*11-3,22,33,5,13,ochre,bronze,1.1);
    solid(f*42,4,g*11-3,16,5,24,scarlet);
  }
}
function sunHall(l){
  const {a,plinth,solid}=l;
  plinth(106,101,2.6,stone);
  steps(l,0,41,1,35,15,2.9);
  solid(0,2.6,0,75,13.8,77,0x753124);
  for(const f of signs){
    pillars(l,f*43,83,12,2.6,13.9,scarlet,1.22);
    windows(a,71,3.3,f*38.7,12,1,15,shadow,f);
    a.box(0,15.5,f*43,89,1.4,3,shadow);
    for(let i=-5;i<=5;i++)a.box(f*42,9,7*i,2,14,2,scarlet);
  }
  hallRoof(l,0,16.7,0,109,108,12.4,69,0xf6ad30,0xffdb74,5.5);
  face(a,0,13,44.53,18,3,0x193e53);
  face(a,0,13.8,44.56,13,.4,bronze,.14);
}
Object.assign(models,{chiangHall:memorial,libertyGate:gate,concertHall:theater,theaterHall:theater,sunYatSen:sunHall});

function hotel(l){
  const {a,plinth,solid,low}=l;
  plinth(103,55,8.3,0x9a6747,0,-6);
  solid(0,8,-6,91,58,44,0x47231f,.13);
  // Projecting balconies behind the tall vermilion colonnade.
  for(const s of signs){
    const z=s*21-6;
    windows(a,90,10,s*22.1-6,low?14:22,12,4.52,glass,s);
    for(let j=0;j<13;j++){
      a.box(0,9.8+j*4.52,z+s*2.7,94,.69,4.9,0xd9703e,.13);
      if(!low)a.box(0,11.1+j*4.52,z+s*4.7,94,.23,.29,bronze,.35);
    }
    pillars(l,z+s*4,94,14,8.2,57.5,scarlet,1.11);
    for(let j=-3;j<=3;j++)a.box(s*46.3,36,7*j-6,2,56,2,scarlet,.18);
    a.box(s*46.4,37.5,-6,1.3,54,42,0x9b3423,-.34);
    for(const t of signs)a.light(s*49,65,t*27-6,4,bronze);
  }
  solid(0,64,-6,98,2.8,52,scarlet,.23);
  a.box(0,65,-6,101,1.15,55,bronze,.27);
  hallRoof(l,0,67,-6,112,65,18.8,71,0xde651e,0xffba50,4.2);
  plinth(41,17,4,stone,0,27);
  steps(l,0,34,1,38,8,4.25);
  pillars(l,33,35,6,4,10,scarlet,1.15);
  solid(0,13.6,27,39,1.2,16,scarlet);
  hallRoof(l,0,15,27,45,21,7,24,ochre,bronze,1.6);
  // Dark blue horizontal plaque above the centre bay.
  a.box(0,58,19.9,18,5,1,0x173044);
  inscription(a,'圓山大飯店',0,56.8,20.51,2.76,bronze);
}
function station(l){
  const {a,solid,plinth}=l;
  plinth(158,127,1.4,stone);
  solid(0,1.4,0,151,18.9,121,0xc1b5a5);
  for(const s of signs){
    for(let j=0;j<4;j++){
      a.box(0,5+4*j,60.8*s,148,2.6,.85,glass,-.24);
      a.box(s*75.6,5+4*j,0,.8,2.6,120,glass,-.24);
    }
    for(let i=-10;i<=10;i++)a.box(i*7.25,10.4,61.8*s,2,18,2,0xd3cdc2);
    for(let i=-8;i<=8;i++)a.box(76.3*s,10.4,i*7.25,2,18,2,0xd3cdc2);
    a.box(0,6.8,63*s,77,.9,7,stone);
    face(a,0,14,s*63.1,31,5,0x672f25,0,s>0?0:PI);
    inscription(a,'臺北車站',0,14.65,s*63.28,4,marble,s);
    // Station clock mounted on the main facade.
    const z=s*63.5;
    a.beam([0,10,z],[0,10,z+s*.44],2.25,0x29231c,.13,16);
    for(let j=0;j<16;j++){
      const p=t=>[s*2.1*cos(t*PI/8),10+2.1*sin(t*PI/8),z+s*.44];
      a.tri([0,10,z+s*.44],p(j),p(j+1),marble,.65);
    }
    for(const [u,v] of [[.4,1.8],[-1.34,.1]])a.beam([0,10,z+s*.52],[u,10+v,z+s*.52],.13,shadow);
  }
  // Four tiled bands around the glazed central skylight.
  for(let j=0;j<3;j++){
    const w=161-24*j,d=130-24*j,y=19.8+3.1*j;
    a.shell(a.corners(0,y,0,w,d),a.corners(0,y+3.2,0,w-26,d-26),0xb05139);
    a.box(0,y,0,w,.65,d,0x743d31);
    l.c.box(0,y,0,w,d,y+2.6);
    for(const f of signs)for(let i=-6;i<=6;i++)a.beam([10*i,y+.15,d*.5*f],[7.3*i,y+3.29,(d*.5-13)*f],.23,0xc4704b);
  }
  solid(0,29,0,85,1,54,glass,.18);
  for(let i=-5;i<=5;i++)a.box(i*7,30.22,0,.6,.44,54,stone);
  for(let i=-3;i<=3;i++)a.box(0,30.26,i*6,85,.46,.52,stone);
}
function brickGate(l){
  const {a,solid}=l;
  for(const f of signs){
    solid(f*4.85,-.35,0,5.4,6.15,10.8,0x887465);
    for(let i=1;i<7;i++)a.box(f*4.85,i*.8,0,5.43,.044,10.85,0x60534b);
  }
  arch(l,0,4.3,10.8,3.4,2.15,5.8,0x897b72,0xbeae95);
  solid(0,5.8,0,15.5,.5,11.5,stone);
  solid(0,6.3,0,12.4,4,8.8,brick);
  for(const f of signs){
    face(a,0,5.62,f*5.51,2.55,.78,marble,.1,f>0?0:PI);
    windows(a,10.9,7.25,4.44*f,3,1,2.99,shadow,f);
    for(const g of signs)a.box(f*6,8.3,4.22*g,.57,4,.62,marble,.1);
  }
  // Northern gatehouse has a grey gable, unlike the blue palace gates.
  hallRoof(l,0,10.2,0,14.6,10.8,2.55,13.2,0x4b5154,0x7b8084,.48);
}
function redHouse(l){
  const {a,c,solid}=l;
  const slate=0x46575a;
  solid(-11,-.5,0,69,8.4,9,brick);
  solid(-24,-.5,0,10,8.42,47.5,brick);
  for(const f of signs){
    windows(a,40,1,4.55*f,11,2,3.42,glass,f,2);
    a.quad([-11.5-34.5*f,8,4.9*f],[-11.5+34.5*f,8,4.9*f],[-11.5+34.5*f,11,0],[-11.5-34.5*f,11,0],slate);
    a.quad([-24+5.4*f,8,24*f],[-24+5.4*f,8,-24*f],[-24,11.4,-24*f],[-24,11.4,24*f],slate);
    a.tri([-24-5*f,7.8,24*f],[-24+5*f,7.8,24*f],[-24,11.4,24*f],brick);
  }
  c.box(-11,7.9,0,69,6,10.6);c.box(-24,7.9,0,7,47,10.9);
  const oct=(y,r)=>a.wheel(34,y,-1,r,8,PI/8);
  a.shell(oct(-.4,12.6),oct(10,12.6),brick);
  for(const y of [.42,5.1,9.9])a.shell(oct(y,12.9),oct(y+.44,12.9),0xe8c0a1);
  a.shell(oct(10.4,13.3),oct(13.2,3.8),slate);
  a.shell(oct(13.2,3.7),oct(14.2,3.7),glass,.32);
  a.shell(oct(14.2,4.2),oct(15,.4),slate);
  c.disc(34,-.5,-1,12.3,11);c.disc(34,11,-1,6,15);
  for(let j=0;j<8;j++){
    const t=j*PI/4,u=sin(t),v=cos(t);
    for(const i of [-1,0,1])for(const y of [1,6]){
      const x=34+11.75*u+i*2.6*v,z=-1+11.75*v-i*2.6*u;
      face(a,x,y,z,1.78,3.12,0xe9baa0,.14,t);
      face(a,x+.045*u,y+.14,z+.045*v,1.35,2.83,glass,.19,t);
    }
    a.beam(oct(10.5,13.3)[j],oct(13.4,3.8)[j],.14,stone);
    a.light(34+12*u,5.4,-1+12*v,.86,bronze);
  }
}
Object.assign(models,{grandHotel:hotel,taipeiStation:station,northGate:brickGate,redHouse});

function office(l){
  const {a,c,solid,plinth,low}=l,stucco=0xe5cfb5,roof=0x596970;
  plinth(128,76,1.2,stone);
  // Two open courtyards in the E-W government building.
  solid(0,1,0,17,21,64,brick);
  for(const f of signs){
    solid(0,1,30*f,128,20,16,brick);
    solid(55*f,1,0,16,19.9,56,brick);
    a.box(0,21.5,30*f,129,1.2,17,roof);
    a.box(55*f,21.4,0,17,1.2,56,roof);
    windows(a,110,2.3,38.15*f,low?21:31,5,3.78,glass,f);
    for(let i=-8;i<=8;i++)a.box(i*6.4,11,38.24*f,.81,19,.62,stucco);
    for(let i=0;i<6;i++){
      const y=1.64+i*3.8;
      a.box(0,y,30*f,129,i%5===0?1:.42,17,stucco);
      a.box(55*f,y,0,17,i%5===0?1:.42,55,stucco);
    }
    for(const g of signs){
      a.ring(55*f,11,37*g,8,22,stucco,0,8);
      a.ring(55*f,23.25,37*g,8.7,2.5,roof,0,8,5.5);
      c.disc(55*f,0,37*g,8,24.5);
      for(let j=0;j<3;j++)a.ring(55*f,5.4+j*6.3,37*g,8.35,1.2,brick,.05,8);
    }
  }
  a.box(0,21.4,0,17,1,50,roof);
  solid(0,1,32,21,29,18,stucco);
  solid(0,30,32,15,20,14,brick);
  for(const f of signs){
    for(let i=-2;i<=2;i++)a.box(i*3,39,32+f*7.1,.85,20,1,stucco);
    for(let i=-2;i<=2;i++)a.box(f*7.5,39,32+i*2.9,.86,20,1,stucco);
    for(let j=0;j<4;j++)a.box(0,31+6*j,32,16,.72,15,stucco);
    for(const z of [25,39])a.box(7.45*f,40,z,1.7,22,1.7,stucco);
    windows(a,12,32,32+7.23*f,4,3,5.72,shadow,f);
    a.light(6*f,52,39,2.3,bronze);
  }
  for(const g of signs){
    windows(a,16,18.2,32+9.1*g,5,3,3.48,glass,g);
    for(let j=-2;j<=2;j++)a.box(j*4,23.1,32+9.22*g,.73,11.8,.44,0xb88a70);
  }
  pillars(l,42,15,5,1,16,stucco,.9);
  a.box(0,17,41,19,1,4,stucco);
  a.ring(0,52,32,10.8,5,roof,.04,8,6.9);
  a.ring(0,56.7,32,6.9,4.4,stucco,.11,8,2.7);
  c.disc(0,50,32,8,59);
  l.strut([0,58,32],[0,64,32],.21,stone);
}
function airport(l){
  const {a,solid,plinth,site}=l;
  if(site.key==='domesticAir'){
    plinth(120,69,2,stone);
    solid(0,2,0,117,12.5,66,glass,-.51);
    for(let j=-4;j<=4;j++)a.box(j*13.3,15,.4,12.9,1.7,67,0xd3d6cd);
    return;
  }
  runway(l);
  // Apron 1 (w498435009), aligned to the international terminal's survey
  // frame. The ramp itself is ground paint, not a raised collision surface.
  const apron=[[-271,-166],[-271,-64],[-232,-64],[-212,-49],[105,-48],
    [234,-46],[259,-57],[383,-88],[354,-211],[170,-165]];
  const centre=[40,.18,-106];
  for(let i=0;i<apron.length;i++){
    const [u,v]=apron[i],[q,r]=apron[(i+1)%apron.length];
    a.tri(centre,[u,.18,v],[q,.18,r],0x9a9ea0,.04);
  }
  for(let j=-12;j<=13;j++)floor(a,j*19,.23,-111,.22,98,0x646771);
  for(let j=0;j<6;j++)floor(a,0,.23,-63-j*19,460,.22,0x646771);
  floor(a,1,.27,-149,516,.87,bronze,.23);
  for(const u of [-204,-153,-88,-35,27,99,166,220]){
    floor(a,u-12,.26,-102,.85,92,bronze,.21);
    floor(a,u-12,.27,-69,8,1,bronze,.21);
    for(const f of signs){
      floor(a,u-12+f*22,.25,-97,.8,70,0xda6552,.18);
      floor(a,u-12+f*15,.25,-127,13,.79,marble);
    }
  }
  plinth(232,73,1,stone,-24,13);
  solid(-24,1,13,231,15,72,glass,-.44);
  solid(149,0,-9,116,13,32,glass,-.4);
  solid(0,0,-28,444,10,10,0x97a1a6,-.7);
  a.box(0,10,-28,445,.88,11,marble);
  a.box(149,13,-9,118,.8,33,stone);
  for(let i=-8;i<=8;i++){
    const x=i*13.5-24;
    const rib=(t,v)=>[x-6.75+13.5*t,17+3.8*sin(PI*t),v];
    for(let k=0;k<4;k++){
      const left=k/4,right=(k+1)/4;
      a.quad(rib(left,53),rib(right,53),rib(right,-23),rib(left,-23),k===1?0x748386:marble);
      a.quad([rib(left,53)[0],16,53],[rib(right,53)[0],16,53],rib(right,53),rib(left,53),stone);
    }
    a.box(x,8,49.3,1.2,16,1.3,marble);
    a.beam([x,0,55],[x+4,16.9,51],.75,stone);
  }
  l.c.box(-24,16,13,231,78,20.4);
  a.box(-24,7,54,232,1,12,stone);
  for(const x of [-88,-35,27,99,166,220]){
    solid(x,5,-44,5,4.8,23,0xd5d8c9);
    a.box(x,7.4,-44,5.25,2,22,glass);
    solid(x,0,-54,7,10,8,stone);
    a.light(x,10,-54,1.9,0xe3bb87);
  }
}
// Runway 10/28. Reproject the two surveyed endpoints into the terminal frame.
// Paint and lamps follow the existing airport surface, adding no runway wall.
function runway(l){
  const {a,site:{x,z,footprint:[,,az]},ground}=l;
  const yaw=-.03894-az,len=2600;
  function sample(u,v){
    const dx=2775.86-x,dz=-2835.71-z;
    const i=dx*cos(az)-dz*sin(az)+u*cos(yaw)+v*sin(yaw);
    const j=dx*sin(az)+dz*cos(az)-u*sin(yaw)+v*cos(yaw);
    return [i,ground(i,j)+.22,j];
  }
  function stripe(u,v,w,d,tint=marble){
    a.quad(sample(u-w/2,v+d/2),sample(u+w/2,v+d/2),sample(u+w/2,v-d/2),sample(u-w/2,v-d/2),tint,.28);
  }
  for(let i=-21;i<=21;i++){
    const u=i*len/44;
    if(Math.abs(i)<19)stripe(u,0,30,1.6);
    for(const f of signs){
      stripe(u,f*29,59.1,1);
      a.light(...sample(u,30*f),2.2,Math.abs(i)>18?0xff743b:0xffe5be);
    }
  }
  for(const f of signs){
    for(let i=-6;i<=6;i++)if(i)stripe(f*1253,i*3.6,37,1.85);
    for(const s of signs){
      stripe(f*1020,s*13,43,6);
      stripe(f*864,s*13,31,3);
    }
  }
}
Object.assign(models,{presidentHall:office,songshanAir:airport,domesticAir:airport});
