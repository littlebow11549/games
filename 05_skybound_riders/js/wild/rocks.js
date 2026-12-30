import * as T from '../../vendor/three/three.module.js';
import {noise,hash,randomSeed,mix,clamp,TAU} from '../math.js';
import {heightAt,ravine} from './land.js';

function sculpt(seed,quality){
  const rnd=randomSeed(21+seed*5);
  const wide=(seed%3===0),step=seed%3===1;
  const n=quality==='far'?7:quality==='low'?9:14;
  const radius=quality==='far'?[1.23,.81,.74,.68,.52]:quality==='low'?[1.24,.87,.8,.86,.57,.68,.55]:[1.31,1.01,.86,.8,.84,.77,.81,.75,.69,.67,.59,.72,.69,.56];
  const outline=Array.from({length:n},()=>.67+rnd()*.54);
  const shear=(rnd()-.5)*.58;
  const p=[],idx=[],colors=[];
  let dx=0,dz=0;
  for(let j=0;j<radius.length;j++){
    const t=j/(radius.length-1);
    dx+=rnd()*.13-.06;dz+=rnd()*.12-.06;
    const tilt=rnd()*.35;
    for(let i=0;i<n;i++){
      const a=TAU*i/n+tilt*.46;
      const m=wide?Math.pow(radius[j],.48):step?radius[j]*(t>.6?.74:1):radius[j]*(1-.67*t*t);
      const r=(outline[i]+rnd()*.16-.08)*m;
      p.push(dx+r*Math.cos(a)+t*shear, (j===0?-.31:Math.min(1,t+(rnd()-.63)*.082)),dz+r*Math.sin(a));
      const band=(.89+rnd()*.14)*((j%3===0)?.71:1);
      colors.push(band,band*(.82+t*.22),band*(.82+t*.25));
      if(j){
        const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
        idx.push(a,a+n,b,b,a+n,b+n);
      }
    }
  }
  const top=p.length/3;
  p.push(dx+shear,1.012,dz);colors.push(1,1,1);
  for(let i=0;i<n;i++)idx.push(top,top-n+(i+1)%n,top-n+i);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(idx);
  // Share lighting across the low-poly outline. Retain a fraction of the
  // plane normal for the ledges so each shelf catches a distinct highlight.
  g.computeVertexNormals();
  const shape=g.toNonIndexed();g.dispose();
  const smooth=shape.attributes.normal.array.slice();
  shape.computeVertexNormals();
  const flat=shape.attributes.normal.array;
  for(let i=0;i<flat.length;i++)flat[i]=.28*flat[i]+.72*smooth[i];
  shape.normalizeNormals();
  return shape;
}

function sandstone(map){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.pattern={value:map};
    shader.vertexShader='varying vec3 vRock;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      `#include <worldpos_vertex>
      vRock=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
    shader.fragmentShader='uniform sampler2D pattern; varying vec3 vRock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvRock=vec2(vRock.x*.005+vRock.z*.004,vRock.y*.012);
    float m=texture2D(pattern,uvRock).g;
    float crust=texture2D(pattern,vec2(vRock.x*vRock.y*.0000011,vRock.z*.00051)).b;
    float grit=texture2D(pattern,uvRock*4.).r;
    float stratum=vRock.y*.37+vRock.z*.009+m*3.15+crust*1.7;
    float fold=sin(stratum)*(1.-smoothstep(.32,2.4,fwidth(stratum)));
    float beds=smoothstep(.36,.68,m*.74+crust*.26+.19*sin(stratum*.22));
    diffuseColor.rgb*=mix(vec3(.52,.36,.43),vec3(1.13,1.08,.91),beds);
    float sunHaze=pow(max(dot(normalize(vRock-cameraPosition),normalize(vec3(-.35,.14,-.92))),0.),6.);
    float sandFog=1.-exp(-length(vRock-cameraPosition)*(.00052+sunHaze*.00031));
    float facing=normalize(cross(dFdx(vRock),dFdy(vRock))).y;
    diffuseColor.rgb*=.72+.36*m+.20*crust+grit*.08+.09*fold-.28*smoothstep(.83,.97,fold);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.46,.22),smoothstep(.36,.99,facing)*.65);
    `).replace('#include <opaque_fragment>',`
      outgoingLight=mix(outgoingLight,vec3(.44,.238,.147)+vec3(.52,.38,.27)*sunHaze,sandFog*.62);
      #include <opaque_fragment>
    `);
  };
  return mat;
}

const stride=278;
const safe=(x,z,r)=> Math.abs(x+1050-(z+8550)*.06)<54+r && z>-10300 && z<-8020;
const arches=[
  [-1083,-9085,94,78],[-1650,-9890,133,92],[-820,-11050,143,164],
  [3630,-12350,174,208],[2130,-16520,190,214],[-4330,-14230,158,188]
];
function belt(root,material){
  const geom=new T.TorusGeometry(1,.156,15,62,Math.PI);
  // A wind-eroded span with wider feet and irregular ledges along the arch.
  const coords=geom.attributes.position;
  for(let i=0;i<coords.count;i++){
    const x=coords.getX(i),y=coords.getY(i),z=coords.getZ(i);
    const r=Math.hypot(x,y),v=y/r,u=x/r;
    const f=.84+.37*noise(x*11,y*7+z*3);
    const w=(1.3-.5*v+u*.18)*(1.01+.25*Math.sin(13*u));
    const width=(r-1)*w*f;
    const foot=1-v;
    coords.setXYZ(i,u*(1+width)-.154*v,
      v*(1+width)+.041*Math.cos(u*8)+.035*Math.sin(u*4)-.29*foot**5,
      z*(1.19+w*.55)+.28*u+.185*Math.sin(u*6.6));
  }
  const c=new T.BufferAttribute(new Float32Array(coords.count*3).fill(1),3);
  geom.setAttribute('color',c);
  geom.computeVertexNormals();
  const mesh=new T.InstancedMesh(geom,material,arches.length);
  mesh.name='wind-bridges';
  const dummy=new T.Object3D();
  const bridges=[];
  for(const [x,z,w,h] of arches){
    const y=heightAt(x,z)-8;
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,w);
    dummy.updateMatrix();
    mesh.setMatrixAt(bridges.length,dummy.matrix);
    mesh.setColorAt(bridges.length,new T.Color(.38,.129,.057));
    bridges.push({x,y,z,w,h});
  }
  mesh.castShadow=mesh.receiveShadow=true;
  root.add(mesh);
  return {mesh,bridges};
}
export function makeRocks(root,quality,map){
  const materials=sandstone(map);
  const {mesh,bridges}=belt(root,materials);
  const groups=[];
  const n=quality==='low'?3:6;
  const spread=quality==='low'?7:11;
  const stones=new Map();
  const dummy=new T.Object3D(),tint=new T.Color();
  for(let i=0;i<n*2;i++){
    const m=new T.InstancedMesh(sculpt(i%n,i>=n?'far':quality),materials,Math.ceil((spread*2+1)**2*8/n)+180);
    m.name='sandstone-'+i;
    m.castShadow=m.receiveShadow=i<n;
    m.count=0;
    root.add(m);groups.push(m);
  }
  let cx,cz;
  function place(l,dx,dz,w,h,variant,turn,saturation){
    if(safe(dx,dz,w*.7) || (Math.abs(dx-ravine(dz))<65+w*.6&&dz>-13700))return;
    const y=heightAt(dx,dz);
    if(y<1)return;
    const a=hash(Math.floor(dx),Math.floor(dz));
    const d=w*(.68+a*.58);
    l.push({x:dx,y:y-h*.095,z:dz,w,h,d,v:variant,turn,saturation});
  }
  function instance({x,y,z,w,h,d,v,turn,saturation}){
    const deep=Math.abs(x/stride-cx-.5)>1.85 || Math.abs(z/stride-cz-.5)>1.85;
    const m=groups[(deep?n:0)+v%n];
    if(m.count>=m.instanceMatrix.count)return;
    dummy.scale.set(w,h,d);dummy.rotation.y=turn;
    dummy.position.set(x,y,z);dummy.updateMatrix();
    tint.setRGB(.46+saturation,.145+saturation*.63,.062+saturation*.39);
    const k=m.count++;
    m.setMatrixAt(k,dummy.matrix);m.setColorAt(k,tint);
  }
  // Queryable ahead of the visible tiles so rings, traffic and warning probes agree with the scene.
  function cell(i,j){
    if(j*stride>-3520)return null;
    const id=i*65536+j;
    if(!stones.has(id)){
      const rnd=randomSeed(56273^(i*73153)^(j*199933));
      const list=[];
      const x=(i+rnd())*stride,z=(j+rnd())*stride;
      const amount=noise(x*.0009,z*.0009)*.68+.32*rnd();
      const big=amount>.48;
      if(big){
        const w=23+rnd()**2*118,h=w*(.55+rnd()**1.55*2.23);
        const v=Math.floor(rnd()*6);
        place(list,x,z,w,h,v,rnd()*6,rnd()*.16-.06);
        const satellites=Math.floor(2+rnd()*5);
        for(let k=0;k<satellites;k++){
          const a=rnd()*TAU,scale=.26+rnd()*.66;
          place(list,x+Math.sin(a)*w*1.17,z+Math.cos(a)*w*1.17,w*scale,h*scale*rnd()+13,k,rnd()*6,rnd()*.12-.02);
        }
      }
      for(let k=0;k<4;k++){
        const u=(i+rnd())*stride,v=(j+rnd())*stride;
        const s=1+rnd()**3*7.5;
        place(list,u,v,s,s*(.6+rnd()),k,rnd()*6,rnd()*.11);
      }
      stones.set(id,list);
    }
    return stones.get(id);
  }
  function rebuild(ix,iz){
    cx=ix;cz=iz;
    for(const id of stones.keys()){
      const x=Math.round(id/65536),z=id-x*65536;
      if(Math.abs(x-ix)>spread+2||Math.abs(z-iz)>spread+2)stones.delete(id);
    }
    for(const m of groups)m.count=0;
    for(let i=ix-spread;i<=ix+spread;i++)for(let j=iz-spread;j<=iz+spread;j++){
      const list=cell(i,j);
      if(!list)continue;
      const close=Math.abs(i-ix)<=2&&Math.abs(j-iz)<=2;
      for(const s of list)if(close||s.w>=9)instance(s);
    }
    for(const m of groups){
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
      m.computeBoundingSphere();
    }
  }
  return {
    update(x,z){
      const i=Math.floor(x/stride),j=Math.floor(z/stride);
      if(i!==cx||j!==cz) rebuild(i,j);
    },
    probe(x,y,z,r){
      if(z>-3200)return null;
      for(const b of bridges){
        if(Math.abs(z-b.z)>b.w*.9+r||y>b.y+b.h*1.28+r||y<b.y-b.h*.31-r)continue;
        const dy=(y-b.y)/b.h;
        const u=(x-b.x)/b.w+.154*clamp(dy);
        const v=Math.max(0,dy-.041*Math.cos(u*8)-.035*Math.sin(u*4));
        const dist=Math.hypot(u,v);
        if(dist<.35)continue;
        const a=u/dist,t=v/dist;
        const w=(1.3-.5*t+a*.18)*(1.01+.25*Math.sin(13*a));
        const cross=(z-b.z)/b.w-.28*a-.185*Math.sin(a*6.6);
        if(((dist-1)/(.155*w+r/b.w))**2+(cross/(.186+.086*w+r/b.w))**2<1)
          return {kind:'rock',top:b.y+b.h*1.22};
      }
      const ix=Math.floor(x/stride),iz=Math.floor(z/stride);
      for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
        const list=cell(i,j);
        if(!list)continue;
        for(const s of list) {
          if(s.h<3)continue;
          const level=(y-s.y-r)/s.h;
          if(level>1 || level<-.3)continue;
          const radius=s.w*mix(.94,s.v%3===0?.65:.38,clamp(level))+r;
          if((s.x-x)**2+(s.z-z)**2<radius**2)return {kind:'rock',top:s.y+s.h};
        }
      }
      return null;
    },
    dispose(){stones.clear();for(const m of [mesh,...groups]){m.dispose();m.geometry.dispose();}materials.dispose();}
  };
}
