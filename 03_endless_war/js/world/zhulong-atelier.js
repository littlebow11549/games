// AR-103 | Atelier sculpt. All coordinates are local to the existing boss rig.
import * as T from 'three';
import { Shell } from './zhulong-studio.js';

const {sin,cos,PI}=Math;
const v=(...args)=>new T.Vector3(...args);
const smooth=T.MathUtils.smoothstep;

// Start at the tapered tail. The upper turn travels diagonally above the
// flatter lower coil, then rolls its underside forward as it rises.
export function atelierCurves(){
  const path=[
    [3.62,.067,1.91],[3.15,.185,2.36],[2.12,.262,2.68],[.67,.383,2.78],
    [-1.18,.506,2.36],[-2.53,.633,1.49],[-2.82,.63,.34],[-2.28,.64,-1.02],
    [-.63,.65,-1.73],[1.18,.65,-1.39],[2.59,.67,-.28],[2.58,.66,.96],
    [1.37,.71,1.61],[.03,.8,1.03],[-1.38,1.18,.78],[-2.15,1.65,-.18],
    [-1.64,2.12,-1.51],[-.07,2.27,-1.96],[1.65,2.18,-1.34],
    [2.19,2.03,.01],[1.88,1.75,1.42],[1.13,1.34,2.10],
    [.49,1.29,2.29],[.095,1.79,2.32],[0,2.79,2.07]
  ];
  return {
    coil:new T.CatmullRomCurve3(path.map(p=>v(...p))),
    neck:new T.CatmullRomCurve3([v(...path.at(-1)),v(.01,3.94,1.69),v(.016,5.36,.97),v(0,6.8,.42),v(0,7.88,.29)])
  };
}

export function atelierSection(d,u,upper,height=Infinity) {
  const roll=upper?1:smooth(u,.889,.962);
  const under=v(0,-cos(roll*PI/2),sin(roll*PI/2));
  const x=v().crossVectors(d,under).normalize();
  const z=v().crossVectors(x,d).normalize();
  const r=upper ? .74-.35*u :
    (.048+.689*smooth(u,-.015,.20))*(1+.092*sin(16*u)-.063*sin(32*u));
  x.multiplyScalar(r*(upper?1:1.04+.072*sin(16*u)));
  // Flatten the grounded turns. Keep clearance for scute relief and the breathing wave.
  const depth=r*(upper?1:.83+.17*roll);
  const floor=(height-.012-.043*smooth(u,.085,.31))/1.066;
  z.multiplyScalar(!upper && u<.62 ? Math.min(depth,floor) : depth);
  return {x,z};
}

// Engraved, stepped spiral built on the same parametric surface as the scales.
// Running the relief through the skinning helper keeps it anchored while coiling.
export function hookBands(shell,frames) {
  const edge=new T.Color(0x8b431a), center=new T.Color(0xf7ba53), high=new T.Color(0xffec9b);
  for (const [j,a,sign] of [[55,1.91,1],[121,1.89,1],[112,2.06,-1],[156,1.85,1]]) {
    const guide=[[0,-.92],[6,-.46],[6,.48],[1,.48],[1,-.08],[3,-.08],[3,.16]];
    function point(t,u,w,color) {
      const row=j+t*sign, low=Math.floor(row);
      const surface=frames[low].sample(a-u,w).lerp(frames[low+1].sample(a-u,w),row-low);
      return frames[Math.round(row)](a-u,w,color,surface);
    }
    for(let n=1;n<guide.length;n++) {
      const [x,y]=guide[n-1], [x1,y1]=guide[n], len=Math.max(Math.abs(x-x1),Math.ceil(8*Math.abs(y-y1)));
      for(let k=0;k<=len;k++) {
        const tx=x+(x1-x)*k/len, ty=y+(y1-y)*k/len, dx=x===x1?.31:0, dy=x===x1?0:.091;
        const size=n===1?.12+.88*k/len:1;
        const i=point(tx-dx*size,ty-dy*size,1.067,edge);
        point(tx,ty,1.086,high);
        point(tx+dx*size,ty+dy*size,1.069,center);
        if(k) shell.index.push(i-3,i-2,i,i-2,i+1,i,i-2,i-1,i+1,i-1,i+2,i+1);
      }
    }
  }
}

function curl(shell, points, width, root, end, subdivisions, depth) {
  const spline=new T.CatmullRomCurve3(points.map(p=>v(...p)));
  const axes=spline.computeFrenetFrames(subdivisions,false);
  const dark=new T.Color(root), tip=new T.Color(end);
  const ridge=new T.Color(0xf8b488);
  shell.loft(subdivisions,4,(t,a,j,i)=>{
    const w=width*Math.pow(1-t,.72)*(.73+.57*sin(t*PI))+.0008;
    const p=spline.getPointAt(t)
      .addScaledVector(axes.normals[j],cos(a)*w)
      .addScaledVector(axes.binormals[j],sin(a)*w*depth);
    const c=dark.clone().lerp(tip,smooth(t,.16,.87));
    if(i===1)c.lerp(ridge,.076+.075*sin(t*PI));
    if(i===3)c.multiplyScalar(.51);
    return [p,c];
  });
}

export function atelierMane(keep,material) {
  const locks=[];
  for(const side of [-1,1]) for(let layer=0;layer<2;layer++) {
    const batch=new Shell(), weights=[];
    for(let i=0;i<16;i++){
      const start=batch.p.length/3;
      const seed=i*1.718+layer*2.827+side*.31, phase=cos(seed);
      const silk=layer===1, near=i>=9, ivory=i===4||i===13;
      const len=2.18+.49*sin(seed*1.32)+.53*layer;
      const reach=(1.21+.41*phase+.24*layer)*side+.32;
      const height=.17+.66*sin(seed)+.21*layer;
      const k=side*.12*sin(seed);
      const path=[[.02*side,.72,.426],[side*(.42+k),1.062+.15*phase,.19],
        [side*(.79+.127*phase),.68+.19*phase,-.48],
        [reach*.86,.36+height*.37,-.46*len],
        [reach+.28,.22+height*.59,-.73*len],
        [reach+.34+.23*phase,-.31+height*.88,-len],
        [reach+.41+side*.2,-.48+height,-1.24*len],
        [reach+.55+side*.39,-.17+height,-1.33*len],
        [reach+.43+side*.54,-.043+height,-1.19*len]];
      if(near)path.splice(2,7,[.68*side,.42,.25],[.79*side,-.05,.02],
        [(1.02+.22*phase)*side,-.73,-.34],[(1.32+.4*phase)*side,-1.55-height*.25,-.99],
        [(1.19+.4*phase)*side,-2.34-height*.6,-1.32],[(1.43+.37*phase)*side,-2.93-height*.95,-1.31],[(1.83+.41*phase)*side,-3.03-height*1.13,-1.05],[(2.11+.36*phase)*side,-2.79-height*1.16,-.98]);
      const width=silk?.035+.012*phase:.139+.034*phase;
      curl(batch,path,width,ivory?0x9e847d:i%3?0x1d101a:0x3d1922,
        ivory?0xfff5e0:i%2?0xf23824:0xb01721,25,.46);
      const size=batch.p.length/3-start;
      for(let j=0;j<size;j++)weights.push(Math.pow(j/size,1.72));
    }
    const m=batch.mesh(keep,material,'ZhulongSilk');
    // Continuous, root-pinned displacement. The head drives two damped
    // spring targets and the finer hairs coast longer than the undercoat.
    const g=m.geometry, bend=[], lift=[];
    for(const w of weights){
      bend.push(w,.12*w*side,.11*w);
      lift.push(.08*w*side,w,-.18*w);
    }
    g.morphTargetsRelative=true;
    g.morphAttributes.position=[new T.Float32BufferAttribute(bend,3),new T.Float32BufferAttribute(lift,3)];
    m.updateMorphTargets();
    locks.push({m,side,layer,x:0,y:0,vx:0,vy:0});
  }
  return locks;
}

export function flowHair(locks,dt,time,yaw,windup,hit,drop,still) {
  for(const lock of locks) {
    const {m,side,layer}=lock;
    const phase=time*2.15-side*.37-layer*.83;
    const tx=.34*sin(phase)+side*.19*hit+1.4*yaw;
    const ty=.22*cos(phase*1.14)+.26*windup+.73*hit-.68*drop;
    const freq=10.8-layer*3.2;
    if(still)lock.x=lock.y=lock.vx=lock.vy=0;
    else for(let left=Math.min(.1,dt);left>0;left-=1/90){
      const h=Math.min(left,1/90);
      lock.vx+=h*(freq*freq*(tx-lock.x)-1.12*freq*lock.vx);
      lock.vy+=h*(freq*freq*(ty-lock.y)-1.12*freq*lock.vy);
      lock.x+=h*lock.vx;lock.y+=h*lock.vy;
    }
    m.morphTargetInfluences[0]=lock.x;
    m.morphTargetInfluences[1]=lock.y;
  }
}
