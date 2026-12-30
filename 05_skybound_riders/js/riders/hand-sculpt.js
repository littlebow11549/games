// A continuous skin from sleeve to fingertips. Coordinates below use mm,
// with x increasing from the index to the little finger, d along the fingers
// and z from the back of the hand to the palm. Mirror the entire right hand.
import { Euler, Quaternion, Vector3 } from '../../vendor/three/three.module.js';
import { paint } from './rig.js?v=r55-flight';
import { clamp, mix, smooth } from '../math.js?v=r54-world';

const {sin,cos,PI,abs,sqrt,exp}=Math;
const bell=t=>exp(-t*t);
const plans=[
  // base x, d, z, proximal/middle/distal length, radius, spread
  [-30.6,89.8,-.2,41.1,25.9,19.4,9.65,-.124],
  [-9.8,92.4,-2.4,44.3,28.3,20.7,9.83,-.027],
  [10.2,89.1,-1.3,40.3,25.6,19.6,9.37,.075],
  [28.9,79.9,1.1,33.8,20.1,16.9,8.38,.199],
  [-31.1,24.3,5.4,35.2,27.3,21.8,13.47,-.848]
];
const labels=['Index','Middle','Ring','Little','Thumb'];
const thumbAngle=new Euler();
const thumbTurn=new Quaternion();

function rigDigits(r,hand,s,id,scale,reach,pilot) {
  return plans.map(([x,d,z,l,m,e,w,spread],i)=>{
    const thumb=i===4;
    const name=id+labels[i];
    const center=new Vector3(s*x*scale,-d*reach,z*scale).multiplyScalar(.001);
    const a=r.bone(hand,name,center.x,center.y,center.z);
    // Bind the thumb across the side of the palm. Its rotating saddle joint
    // then has a neutral shape and outward normals before any animation.
    const rest=new Quaternion();
    if(thumb) {
      if(pilot)thumbAngle.set(-.995,s*.27,-s*.692,'ZXY');
      else thumbAngle.set(-.16,s*.92,s*spread,'ZXY');
      rest.setFromEuler(thumbAngle);
    }
    const u=new Vector3(0,-l*reach*.001,0).applyQuaternion(rest);
    const b=r.bone(a,name+'2',u.x,u.y,u.z);
    u.set(0,-m*reach*.001,0).applyQuaternion(rest);
    const c=r.bone(b,name+'3',u.x,u.y,u.z);
    return {i,thumb,a,b,c,spread,rest,inverse:rest.clone().invert(),center,
      x,d,z,l,m,e,w,s,scale,reach};
  });
}

export function poseThumb(digit,abduct,opposition,flex,proximal,curl,distal) {
  const {a,b,c,s,rest,inverse}=digit;
  a.quaternion.setFromEuler(thumbAngle.set(flex,s*opposition,s*abduct,'ZXY')).multiply(inverse);
  thumbTurn.setFromEuler(thumbAngle.set(proximal,-s*.13,s*curl,'ZXY'));
  b.quaternion.copy(rest).multiply(thumbTurn).multiply(inverse);
  thumbTurn.setFromEuler(thumbAngle.set(distal,s*.044,s*.16,'ZXY'));
  c.quaternion.copy(rest).multiply(thumbTurn).multiply(inverse);
}

// Each pair of neighbours at the fork shares an edge. The boundary of the
// thumb aperture is used in the same way, so there are no palm caps between
// the digits. The index buffer is shared with the rest of the Atelier rig.
function topology(r,s) {
  function face(a,b,c) {
    const i=r.indices;
    if(i+3>r.faces.length)r.expand();
    r.faces[i]=a;r.faces[i+1]=s>0?b:c;r.faces[i+2]=s>0?c:b;
    r.indices+=3;
  }
  function bridge(from,to) {
    const n=from.length;
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      face(from[i],from[j],to[i]);
      face(from[j],to[j],to[i]);
    }
  }
  function close(loop,pole,start=false) {
    for(let i=0;i<loop.length;i++) {
      const a=loop[i],b=loop[(i+1)%loop.length];
      face(start?b:a,start?a:b,pole);
    }
  }
  function vertex(bone,mat,x,y,z,shade,other,bias,first) {
    if(r.vertices===r.size)r.expand();
    const id=r.vertices;
    r.vertex(bone,mat,x,y,z,shade,other,bias,first);
    return id;
  }
  return {face,bridge,close,vertex};
}

function tone(base,dye,flush) {
  dye[0]=base[0]*(1+.037*flush);
  dye[1]=base[1]*(1-.188*flush);
  dye[2]=base[2]*(1-.131*flush);
  return dye;
}

// Each row spans the dorsal surface from thumb to little finger and
// returns under the palm. At the far end the row divides into four loops.
function palm(r,mesh,hand,fore,digits,uniform,m) {
  const {scale,reach,s}=digits[0];
  const {skin,gloved}=uniform;
  const dye=skin.slice();
  const width=m*4, count=2*(width+1);
  const radius=gloved?1.052:1;
  const rows=[
    // distance, half width, dorsal depth, palm depth, centre x
    [-46,38,25,28,0],[-26,35,23.6,24,0],[-15,33.4,21,21.9,0],
    [-7,32.9,19.8,20.7,-.15],[1,32.2,19.5,20.2,-.4],
    [11,33.1,19.1,20.5,-1.4],[21.4,34.4,18.7,21.1,-2.5],
    [33,36.4,18.2,21.3,-3.4],[46,39.2,17.5,20,-3.5],
    [58,40.9,16.9,18.4,-2.7],[68,42,16.5,16.8,-1.8],
    [76,42.4,16.1,15.3,-1.6],[83,42.1,15.4,14.2,-1.6],
    [88.5,41.6,14,13,-1.4],[93,41,11.7,12,-1.4]
  ];
  const inRow=5,outRow=9;
  const cut=r.high?3:r.low?1:2;
  const loops=[];
  const ulnar=count-cut-1;
  for(let row=0;row<rows.length;row++) {
    const [d,rx,back,inner,cx]=rows[row];
    const arch=smooth(43,94,d), fork=smooth(77,93,d);
    const ring=[];
    for(let i=0;i<count;i++) {
      const dorsal=i<=width,index=dorsal?i:count-1-i;
      if(row>inRow && row<outRow && index<cut) { ring.push(-1);continue; }
      const part=Math.min(3,Math.floor(index/m));
      const finger=digits[part],local=index-part*m;
      const xw=index*2/width-1;
      const theta=(local+.5)*PI/(m+1);
      const web=!local || local===m;
      const prev=digits[part-1];
      const endX=!local&&prev ? (prev.x+finger.x)*.5 :
        finger.x-1.08*finger.w*cos(theta);
      const endDepth=!local&&prev ? (prev.d+finger.d)*.5+4.5 :
        finger.d+(web?-2:dorsal?-.08:3.8);
      const endZ=(dorsal?-1:1)*finger.w*(web?.477:1.198)+finger.z;
      const y=mix(d,endDepth+d-93,arch);
      // Flatten the metacarpals and arc the ring and little knuckles away
      // from the index. The visible tendons are changes of profile and dye.
      const f=xw*(1+.28*(1-xw*xw));
      // The radial border turns inward under the thumb's first web.
      // Otherwise the thenar pad doubles back across the thumb knuckle.
      let x=cx+rx*f+5.84*bell((d-51)/19)*smooth(.35,1,-xw);
      const archHeight=sqrt(1-.96*f**4);
      const convex=1-.236*f*f;
      let z=(dorsal?-back:inner)*archHeight*convex;
      const tendon=(web?-.34:1)*smooth(-3,38,d)*(1-fork);
      const prominence=bell((d-83)/10);
      const styloid=bell((d+2)/7)*bell((xw-.763)/.158);
      if(dorsal) {
        z-=.83*tendon+1.52*prominence*(web?-.53:1)+1.49*styloid;
        z+=1.15*f;
      } else {
        z+=3*bell((f+.54)/.41)*bell((d-31)/22)+1.8*bell((f-.57)/.42);
      }
      x=mix(x,endX,smooth(55,93,d));
      z=mix(z,endZ,fork)*radius;
      const blushing=gloved?0:.62*prominence+.18*styloid+.11*abs(xw);
      const value=(.962+.084*tendon+.063*prominence+.086*styloid-.071*f*f)
        *(.597+.403*smooth(-25,14,d))*(1-(web?.192:.026)*fork);
      const wrist=smooth(-38,14,d);
      const influence=web?0:.305*smooth(76,94,d);
      const joint=wrist<1?fore:finger.a, bias=wrist<1?1-wrist:influence;
      const v=mesh.vertex(hand,tone(skin,dye,blushing),s*scale*x*.001,
        -reach*y*.001,z*scale*.001,value,joint,bias);
      ring.push(v);
    }
    if(row) {
      const last=loops.at(-1);
      for(let j=0;j<count;j++) {
        if(row>inRow && row<=outRow && (j<cut || j>=ulnar))continue;
        const k=(j+1)%count;
        mesh.face(last[j],last[k],ring[j]);
        mesh.face(last[k],ring[k],ring[j]);
      }
    } else mesh.close(ring,mesh.vertex(hand,skin,0,.046*reach,0,.51,fore,1),true);
    loops.push(ring);
  }
  const openings=[];
  for(let j=0;j<4;j++) {
    const rim=[];
    for(let k=0;k<=m;k++)rim.push(loops.at(-1)[j*m+k]);
    for(let k=m;k>=0;k--)rim.push(loops.at(-1)[count-1-j*m-k]);
    openings.push(rim);
  }
  const radial=[];
  for(let i=ulnar;i<=count+cut;i++)radial.push(loops[inRow][i%count]);
  for(let j=inRow+1;j<=outRow;j++)radial.push(loops[j][cut]);
  for(let i=count+cut-1;i>=ulnar;i--)radial.push(loops[outRow][i%count]);
  for(let j=outRow-1;j>inRow;j--)radial.push(loops[j][ulnar]);
  openings.push(radial);
  return {openings,loops};
}

// At build time project the chain, gloves and plates onto the actual
// metacarpal contours. These construction rows are not kept by the rig.
function dorsum(r,hand,fore,loops,s) {
  const origin=hand.bindPoint;
  const rows=loops.map(loop=>loop.slice(0,loop.length/2).filter(i=>i>=0).map(i=>[
    s*1000*(r.coords[3*i]-origin.x),
    1000*(origin.y-r.coords[3*i+1]),
    1000*(r.coords[3*i+2]-origin.z),
    r.joints[4*i+1]===fore.boneIndex?r.weights[4*i+1]:0
  ]));
  const sample=(row,x)=>{
    let k=1;
    while(k<row.length-1&&row[k][0]<x)k++;
    const a=row[k-1],b=row[k];
    const u=clamp((x-a[0])/(b[0]-a[0]));
    return [mix(a[1],b[1],u),mix(a[2],b[2],u),mix(a[3],b[3],u)];
  };
  return (x,d,rise=0,light=1)=>{
    let y=1,a=sample(rows[0],x),b=sample(rows[1],x);
    while(y<rows.length-1&&b[0]<d){a=b;b=sample(rows[++y],x);}
    const t=clamp((d-a[0])/(b[0]-a[0]));
    return [s*x*.001,-d*.001,(mix(a[1],b[1],t)-rise)*.001,light,fore,mix(a[2],b[2],t)];
  };
}

function thumbPort(r,mesh,uniform,hand,digit,rim,next) {
  const n=rim.length,p=r.coords;
  const score=rotation=>{
    let sum=0;
    for(let j=0;j<n;j++) {
      const a=rim[(j+rotation)%n]*3,b=next[j]*3;
      sum+=(p[a]-p[b])**2+(p[a+1]-p[b+1])**2+(p[a+2]-p[b+2])**2;
    }
    return sum;
  };
  let shift=0,best=Infinity;
  for(let k=0;k<n;k++) {
    const v=score(k);
    if(v<best){shift=k;best=v;}
  }
  const base=rim.map((_,i)=>rim[(i+shift)%n]);
  const bind=hand.bindPoint;
  const fillet=base.map((idx,j)=>{
    const a=3*idx,b=3*next[j];
    // Volar thenar pad and the slight concavity under the index finger.
    const x=mix(p[a],p[b],.47)-bind.x,y=mix(p[a+1],p[b+1],.47)-bind.y;
    const z=mix(p[a+2],p[b+2],.47)-bind.z;
    const muscle=smooth(-.005,.018,z);
    return mesh.vertex(hand,uniform.skin,x-digit.s*.0016*muscle,y,z+.0022*muscle,
      .92+.079*muscle,digit.a,.328);
  });
  mesh.bridge(base,fillet);
  mesh.bridge(fillet,next);
}

// The free edge and cuticle taper into the last joint. The nail follows
// the polygon under it, including on the lowest-detail silhouette.
function nailBed(r,digit,ringData,uniform) {
  const {s,c,w,e,rest,scale,reach,thumb}=digit;
  const nail=paint(uniform.name==='psy'?0xd78b80:uniform.name==='angel'?0xffcabd:0xefad9a,.439,0,.074);
  const point=new Vector3();
  const half=thumb?.586:.532;
  r.patch(c,nail,r.low?4:6,r.low?4:6,(u,t)=>{
    const q=sin((u-.5)*PI);
    const x=w*half*q*(1-.084*abs(2*t-1));
    const d=e*(.252+.581*t+.087*q*q*(1-2*t));
    let j=1;
    while(j<ringData.length-1&&ringData[j].d<d)j++;
    function top(row) {
      let i=1;
      while(i<row.top.length-1 && row.top[i][0]<x)i++;
      const [x0,z0]=row.top[i-1],[x1,z1]=row.top[i];
      return mix(z0,z1,clamp((x-x0)/(x1-x0)));
    }
    const a=ringData[j-1],b=ringData[j];
    const z=mix(top(a),top(b),clamp((d-a.d)/(b.d-a.d)))
      -.276-(.123+.277*sin(PI*t))*(1-q*q);
    point.set(s*x*.001*scale,-d*.001*reach,z*.001*scale).applyQuaternion(rest);
    return [point.x,point.y,point.z,.778+.263*t+.16*smooth(.76,.937,t)];
  },s<0);
}

function shaft(r,mesh,hand,digit,rim,uniform) {
  const {s,a,b,c,rest,l,m,e,w,thumb,scale,reach}=digit;
  const {skin,gloved}=uniform;
  const dye=skin.slice(),j=l+m,n=rim.length;
  const start=thumb?l*.771:l*.326;
  const rows=[
    // breadth, thickness, offset and shade are independent of flexion.
    [start,thumb?1.046:.988,1,.4,.974],
    [l*.774,.912,.933,.41,.96],
    [l-.104*l,.945,.934,.15,.953],
    [l,.996,.973,-.43,1.035],
    [l+.166*m,.949,.917,.21,.948],
    [l+.44*m,.856,.889,.52,.976],
    [j-.239*m,.839,.838,.31,.96],
    [j-.101*m,.883,.829,.06,.973],
    [j,.855,.831,-.135,1.018],
    [j+.154*e,.806,.813,.145,.971],
    [j+.38*e,.802,.842,.613,.975],
    [j+.63*e,.783,.837,.771,1.011],
    [j+.799*e,.714,.701,.773,1.005],
    [j+.913*e,.539,.548,.739,.967],
    [j+.981*e,.287,.286,.734,.927]
  ];
  if(r.low) {
    rows.splice(7,1);
  }
  if(thumb||r.low)rows.splice(1,1);
  let previous=rim;
  const point=new Vector3();
  const phalanx=[];
  for(const [d,rx,rz,z0,shade] of rows) {
    const loop=[];
    const radius=w*(gloved?1.044:1);
    const knuckle=bell((d-l)/5)+.76*bell((d-j)/4);
    const flush=gloved?0:.62*knuckle+.558*smooth(j,j+e,d);
    const pad=thumb?.918:1;
    const profile={d:d-j,top:[]};
    const proximal=d<l+.5*m;
    const joint=proximal?b:c;
    const first=proximal?a:b;
    const influence=proximal?smooth(l-.228*l,l+.309*m,d):smooth(j-.242*m,j+.22*e,d);
    for(let k=0;k<n;k++) {
      const q=(k+.5)*2*PI/n;
      const side=cos(q),back=sin(q);
      const x=-radius*rx*side;
      let z=z0-radius*rz*back*pad;
      if(back>0) {
        z+=.114*radius*back*(smooth(j,j+e*.42,d))*Math.min(.76,back);
        if(d>j-.5*m)profile.top.push([x,z]);
      }
      point.set(s*x*scale*.001,-d*reach*.001,z*scale*.001).applyQuaternion(rest);
      const light=shade*(.944+.056*back+.054*knuckle*back-.047*side*side);
      loop.push(mesh.vertex(a,tone(skin,dye,flush),point.x,point.y,point.z,
        light,joint,influence,first));
    }
    if(thumb && previous===rim)thumbPort(r,mesh,uniform,hand,digit,rim,loop);
    else mesh.bridge(previous,loop);
    if(profile.top.length)phalanx.push(profile);
    previous=loop;
  }
  point.set(0,-e*reach*.001,.000794*scale).applyQuaternion(rest);
  mesh.close(previous,mesh.vertex(c,skin,point.x,point.y,point.z,.852));
  if(!gloved)digit.phalanx=phalanx;
}

export function sculptHand(r,fore,hand,s,id,uniform) {
  const scale=uniform.name==='angel'?.884:uniform.gloved?1.034:1;
  const reach=uniform.name==='angel'?.981:1;
  const digits=rigDigits(r,hand,s,id,scale,reach,uniform.name==='pilot');
  const mesh=topology(r,s);
  const start=r.vertices;
  const {openings,loops}=palm(r,mesh,hand,fore,digits,uniform,r.low?3:r.high?7:5);
  for(const digit of digits)shaft(r,mesh,hand,digit,openings[digit.i],uniform);
  const end=r.vertices;
  if(!uniform.gloved) for(const digit of digits) {
    nailBed(r,digit,digit.phalanx,uniform);
    delete digit.phalanx;
  }
  const back=uniform.gloved||uniform.name==='angel'?dorsum(r,hand,fore,loops,s):null;
  return {digits,skin:{start,end},back};
}
