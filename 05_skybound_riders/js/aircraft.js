import * as T from '../vendor/three/three.module.js';
import {TAU} from './math.js?v=r54-world';

// The aircraft's model axis is -Z. One merged batch contains the hull, windows, fins and nacelles.
function buildJet(){
  const vertices=[],colors=[],normals=[];
  const white=0xf5f7ff,ice=0x9fb6d4,blue=0x1858a0,deep=0x142356,gold=0xf4a32e,dark=0x0c172b;
  const color=new T.Color(),d=new T.Vector3(),e=new T.Vector3();
  const tri=(a,b,c,tint)=>{
    color.setHex(tint);
    d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    e.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);d.cross(e).normalize();
    for(const q of [a,b,c]){
      vertices.push(...q);colors.push(color.r,color.g,color.b);normals.push(d.x,d.y,d.z);
    }
  };
  const quad=(a,b,c,d,col)=>{tri(a,b,d,col);tri(d,b,c,col);};
  const shell=(x,y,rings,segments,skin)=>{
    const points=rings.map(([z,r,dy=0])=>Array.from({length:segments+1},(_,i)=>
      [x+Math.cos(TAU*i/segments)*r,y+dy+Math.sin(TAU*i/segments)*r,z]));
    for(let j=0;j<points.length-1;j++){
      const a=points[j],b=points[j+1];
      for(let i=0;i<segments;i++)quad(a[i],a[i+1],b[i+1],b[i],skin(j,(i+.5)/segments));
    }
  };
  shell(0,0,[[-34.3,.02,-1],[-33,1.62,-.89],[-31.5,2.52,-.54],[-29,3.12,-.21],
    [-26,3.43],[-23,3.55],[17,3.55],[24,2.93,.55],[29,1.81,1.32],[34,.38,2],[34.3,.01,2]],36,
    (i,u)=>i===2&&Math.sin(TAU*u)>.28&&Math.sin(TAU*u)<.86?dark:
      u<.5?white:u>.521&&u<.98?(u>.58&&u<.92?blue:deep):gold);
  for(let side of [-1,1]){
    for(let k=0;k<35;k++){
      if(k===6||k===28)continue;
      const x=3.553*side,z=-22.8+k*1.19;
      for(const y of [.36,1.72]){
        const v=y>1?.894:1;
        quad([x*v,y,z],[x*v,y,z+.49],[(x*v-side*.091),y+.56,z+.49],[x*v-side*.091,y+.56,z],dark);
      }
    }
    // Hinged wing with a swept trailing edge, taper and a raised tip.
    const wing=(a,b,c,d,thick,col)=>{
      const top=[a,b,c,d].map(([x,y,z])=>[x*side,y,z]);
      const bottom=top.map(([x,y,z],i)=>[x,y-(i===0||i===3?thick:thick*.26),z]);
      quad(...top,col);quad(...bottom,ice);
      for(let j=0;j<4;j++)quad(top[j],bottom[j],bottom[(j+1)%4],top[(j+1)%4],j===0?ice:col);
    };
    wing([1.6,-.37,-8],[31,1.21,8.6],[31,1.13,11.4],[1.6,-.37,4],1.52,white);
    wing([30.75,1,8.5],[32.1,4.49,10.8],[32.17,4.49,12.3],[30.75,1.1,11.4],.36,blue);
    wing([.75,3.1,22.4],[11.9,3.95,27.7],[11.9,3.95,30.1],[.73,3.1,29.26],.92,white);
    wing([8,-1.7,-4.34],[10,-.13,-1],[10,-.23,.54],[8,-1.75,-.62],2.2,ice);
    shell(10*side,-3.22,[[-7.99,0],[-8,1.8],[-9.2,1.87],[-9.25,2.04],[-8.7,2.27],[-7,2.39],
      [-3,2.13],[-2.72,1.92],[-2.58,1.42],[-.46,.92],[-.44,.01]],18,
      i=>i===0?dark:i===1||i===2?ice:i===3?gold:i<=6?blue:i===7?deep:dark);
    shell(10*side,-3.22,[[-9,.005],[-8.13,.49],[-8,.46]],10,()=>ice);
    for(let n=0;n<13;n++){
      const a=n/13*TAU;
      const v=(r,t)=>[side*10+Math.cos(t)*r,-3.22+Math.sin(t)*r,-8.14];
      tri(v(1.8,a),v(1.8,a+.19),v(.4,a-.46),0x43485d);
    }
    quad([side*.46,3,17],[side*.21,14.19,28.2],[side*.21,14.19,31],[side*.46,2.63,31.6],blue);
    quad([side*.49,3.6,18.5],[side*.256,12.61,29.1],[side*.26,11.68,30.08],[side*.48,3.49,23.3],gold);
  }
  const geometry=new T.BufferGeometry();
  for(const [attr,array] of [['position',vertices],['normal',normals],['color',colors]]){
    geometry.setAttribute(attr,new T.Float32BufferAttribute(array,3));
  }
  return geometry;
}

export function makeAirliner(first){
  // All aircraft blink on the same clock. A second crossing only needs
  // its own transform, never another fuselage or material upload.
  if(first)return {root:first.root.clone(),update:first.update};
  const root=new T.Group();
  const hull=new T.Mesh(buildJet(),new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.25,side:T.DoubleSide}));
  root.add(hull);
  const light=new T.BufferGeometry();
  light.setAttribute('position',new T.Float32BufferAttribute([-32,4.5,11.2,32,4.5,11.2,0,14.2,31,0,3.64,-4,0,-1,-34.3],3));
  light.setAttribute('color',new T.Float32BufferAttribute([1,0,0,.1,1,.2,1,1,1,1,.08,0,1,.94,.87],3));
  const leds=new T.Points(light,new T.PointsMaterial({size:1.52,vertexColors:true,toneMapped:false,transparent:true}));
  root.add(leds);
  return {root,update(t){leds.material.opacity=.4+.6*Math.pow(Math.max(0,Math.cos(t*8.7)),4);}};
}

function birdForm(flock){
  const positions=[],color=[],factor=[],hue=new T.Color();
  const wings=flock?0xeae1cc:0x1e2342;
  function feather(a,b,c,shade,k){
    hue.setHex(shade);
    for(const v of [a,b,c]){
      positions.push(...v);color.push(hue.r,hue.g,hue.b);factor.push(k);
    }
  }
  for(let sign of [-1,1]){
    const a=[.1*sign,.05,-.27],b=[1.01*sign,.08,-.34],c=[1.85*sign,.04,-.3];
    const d=[1.03*sign,.015,.36],e=[.1*sign,.05,.25];
    feather(a,b,d,wings,1);feather(a,d,e,wings,1);feather(b,c,d,wings,1);
    for(let j=0;j<5;j++)feather(d,[sign*(1.3+.104*j),0,.31-.099*j],
      [sign*(1.67+.076*j),0,.29-.123*j],0x17182c,1);
    const tail=[0,0,.77],back=[0,.24,-.06],nose=[0,.08,flock?-1.05:-.6],low=[0,-.13,-.14];
    feather(nose,back,a,0x202132,0);feather(nose,a,low,0x10131e,0);
    feather(a,back,tail,wings,0);feather(a,tail,low,wings,0);
    feather(e,tail,[.34*sign,-.08,.93],0x18192a,0);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geom.setAttribute('lift',new T.Float32BufferAttribute(factor,1));
  return geom;
}

export function makeFlock(kind,capacity){
  const flock=kind==='flock';
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const time={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.beat=time;
    shader.vertexShader='uniform float beat; attribute float lift; attribute float phase;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float wing=sin(beat+phase);
      float a=wing*.79*lift;
      transformed.y+=abs(transformed.x)*sin(a)+.31*sin(beat*.5+phase);
      transformed.x*=cos(a);
      transformed.y+=lift*.28*sin(beat+phase-1.3)*max(0.,abs(transformed.x)-.87);
    `);
  };
  const root=new T.InstancedMesh(birdForm(flock),material,capacity);
  const m=new T.Object3D();
  const phases=new T.InstancedBufferAttribute(new Float32Array(capacity),1);
  root.geometry.setAttribute('phase',phases.setUsage(T.DynamicDrawUsage));
  root.instanceMatrix.setUsage(T.DynamicDrawUsage);
  function place(birds){
    root.count=birds.length;
    for(let i=0;i<birds.length;i++){
      const b=birds[i];
      m.position.set(b.x,b.y,b.z);m.rotation.y=Math.cos(i)*.185;m.scale.setScalar(b.size);
      m.updateMatrix();root.setMatrixAt(i,m.matrix);phases.setX(i,b.phase);
    }
    root.instanceMatrix.needsUpdate=phases.needsUpdate=true;
    // A reused flock may be wider or offset differently. Include flapping.
    root.computeBoundingSphere();
    root.boundingSphere.radius+=3;
  }
  return {root,place,update(t){time.value=t*(flock?9.6:15);}};
}
