import * as T from '../../vendor/three/three.module.js';
import {noise,hash,randomSeed,mix,clamp,TAU} from '../math.js?v=r54-world';
import {heightAt,ravine} from './land.js?v=r54-world';
import {outcropLight} from './outcrop-light.js?v=r54-infinity';
import {strata,sediment} from './strata.js?v=r54-world';

function sculpt(seed,quality){
  // Subsample one profile at all LODs. A closed, tapered foot keeps a
  // cliff-side shelf embedded in the wall, even when seen from below.
  const far=quality==='far',small=quality==='low';
  const n=far?8:small?12:16;
  const steps=far?[-.32,0,.32,.64,.875,1]:small?[-.32,-.09,0,.19,.32,.5,.64,.82,.9,1]:
    [-.32,-.09,0,.15,.19,.28,.32,.45,.5,.61,.64,.78,.82,.86,.9,.97,1];
  const p=[],idx=[],colors=[];
  const style=seed%3;
  const shear=.19*Math.sin(2+seed*1.8);
  for(let j=0;j<steps.length;j++){
    const t=steps[j],h=clamp(t);
    const cap=style===0?.33:style===1?.53:.72;
    const slope=style===0?h:h*h;
    const base=(1.-cap*slope)*(t<-.29?.55:t<0?.94:1);
    for(let i=0;i<n;i++){
      const a=TAU*i/n;
      const u=Math.cos(a),v=Math.sin(a);
      const chip=noise(u*1.9+seed*7+h,v*2.3-h*4.6)-.5;
      const outline=.94+.125*Math.sin(3*a+seed)+.095*Math.sin(5*a+h*5.1);
      const radius=base*(outline+.29*chip+.077*Math.sin(t*35.+.6*u));
      const ledge=.025*chip+Math.sin(2*a+seed)*.044+.036*u;
      p.push(u*radius+h*shear,v*.038+t+ledge,v*radius+.073*h);
      const band=(.92+chip*.25+.084*Math.sin(t*23.))*(t<0?.61:1.);
      colors.push(band,band*(.85+h*.2),band*(.87+h*.21));
      if(j){
        const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
        idx.push(a,a+n,b,b,a+n,b+n);
      }
    }
  }
  const top=p.length/3;
  p.push(shear,1.012,.073,0,-.35,0);colors.push(1,1,1,.38,.3,.24);
  for(let i=0;i<n;i++)idx.push(top,top-n+(i+1)%n,top-n+i,top+1,i,(i+1)%n);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function sandstone(map,shade,quality){
  const mat=quality==='low'?new T.MeshLambertMaterial({vertexColors:true})
    :new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
  if(!shade)return mat;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.pattern={value:map};
    shader.uniforms.rockRelief=shade.uniforms.rockRelief;
    shader.uniforms.stoneSun={value:shade.light};
    shader.vertexShader='attribute vec3 foot; varying vec3 vRock,vPlane; varying float vBank;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      // Eroded flanks lean into the host wall. Pull the exposed underside
      // furthest inward; the cap and the full collision proxy stay put.
      float width=length(foot.xy);
      float projection=dot(position.xz,foot.xy)/max(.001,width);
      float exposed=clamp(-projection,0.,1.);
      float toe=1.-smoothstep(-.12,.71,position.y);
      // Recess the underside into the nearby wall. Short outcrops at the
      // foot of the canyon stay broad, with only a small horizontal shift.
      float pull=smoothstep(.27,1.23,foot.z);
      transformed.xz+=foot.xy*toe*(.21+.53*exposed)*(.49+.66*pull);
      transformed.y-=foot.z*(1.-smoothstep(-.09,.31,position.y))*(.76+.51*exposed);`)
      .replace('#include <worldpos_vertex>',
      `#include <worldpos_vertex>
      vRock=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      vPlane=inverseTransformDirection(transformedNormal,viewMatrix);
      vBank=smoothstep(.02,.53,length(foot.xy))*(1.-smoothstep(.26,.94,position.y));
      vec2 gradient=(instanceMatrix*vec4(foot.x,0.,foot.y,0.)).xz;
      vec3 wall=normalize(vec3(-gradient.x,max(.1,.37*length(gradient)),-gradient.y));
      vPlane=mix(vPlane,wall,.78*vBank);`);
    shader.fragmentShader=strata+sediment+'uniform sampler2D pattern; varying vec3 vRock,vPlane; varying float vBank; uniform vec3 stoneSun;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 viewRay=vRock-cameraPosition;
    float rockDist=length(viewRay);
    vec3 rayDir=viewRay/max(.0001,rockDist);
    vec3 rockPlane=normalize(vPlane);
    vec3 mottling=texture2D(pattern,vRock.xz*.00034).rgb;
    vec3 relief;
    vec3 ledges=escarpment(vRock,rockPlane,mottling,1.,relief);
    float sunHaze=pow(max(dot(rayDir,stoneSun),0.),7.);
    float sandFog=1.-exp(-rockDist*(.00046+sunHaze*.00051));
    float icing=smoothstep(.54,.98,rockPlane.y+.36*(mottling.g-.51));
    vec3 oxide=mix(vec3(.27,.21,.34),vec3(1.36,1.39,1.19),smoothstep(.18,.92,ledges.r));
    diffuseColor.rgb*=oxide*ledges.g;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.42,.147)*ledges.g,icing*.69);
    vec3 wall=weatheredSandstone(vRock,rockPlane,ledges,relief);
    diffuseColor.rgb=mix(diffuseColor.rgb,wall,.47+.53*vBank);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(mat3(viewMatrix)*(rockPlane+relief*.96));
    `).replace('#include <opaque_fragment>',`
      float rim=pow(1.-clamp(dot(rockPlane,-rayDir),0.,1.),3.);
      outgoingLight+=vec3(.64,.276,.065)*rim*sunHaze*(.18+.82*ledges.z);
      outgoingLight*=mix(vec3(.78,.82,1.04),vec3(1.05,.98,.95),smoothstep(-.85,.07,dot(rockPlane,stoneSun)));
      outgoingLight+=diffuseColor.rgb*vec3(.249,.182,.139)*(.53+.54*vBank);
      outgoingLight=mix(outgoingLight,vec3(.34,.163,.116)+vec3(.65,.375,.188)*sunHaze,sandFog*(.69-.17*vBank));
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
    const flute=noise(x*33+z*8,y*17-z*31)-.5;
    const f=.74+.51*noise(x*11,y*7+z*3)+flute*.31;
    const w=(1.3-.5*v+u*.18)*(1.01+.25*Math.sin(13*u));
    const width=(r-1)*w*f;
    const foot=1-v;
    coords.setXYZ(i,u*(1+width)-.154*v,
      v*(1+width)+.041*Math.cos(u*8)+.035*Math.sin(u*4)-.29*foot**5,
      z*(1.19+w*.55+flute*.35)+.28*u+.185*Math.sin(u*6.6)+flute*.06);
  }
  const c=new T.BufferAttribute(new Float32Array(coords.count*3).fill(1),3);
  geom.setAttribute('color',c);
  geom.computeVertexNormals();
  const mesh=new T.InstancedMesh(geom,material,arches.length);
  mesh.name='wind-bridges';
  const bridges=[];
  for(const [x,z,w,h] of arches){
    const y=heightAt(x,z)-8;
    bridges.push({x,y,z,w,h});
  }
  mesh.castShadow=mesh.receiveShadow=true;
  root.add(mesh);
  return {mesh,bridges};
}
export function makeRocks(root,quality,map){
  const shade=map?outcropLight(quality,map):null;
  const materials=sandstone(map,shade,quality);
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
  // Never use view culling to decide what can be hit. Keep every nearby
  // stone in the collision index and in the low-sun projection. Only compact
  // the renderer's instance buffers, including reflected or shadowing stones.
  const candidates=[],batches=[mesh,...groups];
  const frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere();
  for(const m of batches){
    m.frustumCulled=false;
    m.userData.active=[];m.userData.elevation=[];
    if(shade)m.geometry.setAttribute('foot',new T.InstancedBufferAttribute(
      new Float32Array(m.instanceMatrix.count*3),3).setUsage(T.DynamicDrawUsage));
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  function withinView(s,camera){
    if(!camera)return true;
    const {x,y,z,w,h,d=w}=s;
    const r=Math.max(w,d)*1.84+h*(.66+.38*(s.drop||0));
    if(quality!=='low'&&(x-camera.position.x)**2+(z-camera.position.z)**2<(r+440)**2)return true;
    bounds.center.set(x,y+h*.34,z);
    bounds.radius=r+4;
    if(frustum.intersectsSphere(bounds))return true;
    if(quality==='low')return false;
    bounds.center.y*=-1;
    return frustum.intersectsSphere(bounds);
  }
  function show(s,m,floor){
    if(m.count>=m.instanceMatrix.count)return;
    const k=m.count++;
    // Fill a potential gap below a buttress at a distant LOD. Its top,
    // collision proxy and the exact height function remain unchanged.
    const support=floor?Math.min(s.y,floor(s.x,s.z)+s.h*.1):s.y;
    if(m.userData.active[k]===s&&m.userData.elevation[k]===support)return;
    m.userData.active[k]=s;
    m.userData.elevation[k]=support;
    if(shade){
      // Tuck the underside of a projecting ledge back into its host wall.
      // Its navigable upper surface and its collision proxy stay in place.
      if(s.footX===undefined){
        s.footX=s.footZ=s.drop=0;
        if(m!==mesh&&s.w>3&&Math.abs(s.x-ravine(s.z))<470){
          // The gradient at the centre of a shelf misses an adjacent
          // escarpment. Measure the footprint once, then recess its foot
          // to the lower bank instead of ending it halfway up the wall.
          const r=s.w*.91;
          const west=heightAt(s.x-r,s.z),east=heightAt(s.x+r,s.z);
          const north=heightAt(s.x,s.z-r),south=heightAt(s.x,s.z+r);
          const dx=east-west,dz=south-north,len=Math.hypot(dx,dz);
          const grade=len/r;
          if(grade>.56){
            const u=Math.cos(s.turn),v=Math.sin(s.turn),pull=.82*clamp((grade-.5)/1.83)/len;
            s.footX=pull*(u*dx-v*dz);
            s.footZ=pull*(v*dx+u*dz);
            const lower=Math.min(west,east,north,south,heightAt(s.x-r*dx/len,s.z-r*dz/len));
            s.drop=clamp((s.y-lower+.21*s.h)/s.h,.14,1.55);
          }
        }
      }
      m.geometry.attributes.foot.setXYZ(k,s.footX,s.footZ,s.drop);
    }
    dummy.scale.set(s.w,s.h<3?s.h:s.h+s.y-support,s.d??s.w);
    dummy.rotation.y=s.turn||0;
    dummy.position.set(s.x,support,s.z);
    dummy.updateMatrix();
    const amount=s.saturation;
    if(m===mesh)tint.setRGB(.38,.129,.057);
    else tint.setRGB(.46+amount,.145+amount*.63,.062+amount*.39);
    m.setMatrixAt(k,dummy.matrix);
    m.setColorAt(k,tint);
    m.userData.changed=true;
  }
  function submit(camera,floor){
    if(camera)frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const m of batches)m.count=0;
    for(const b of bridges){
      if(camera&&(b.x-camera.position.x)**2+(b.z-camera.position.z)**2>11500**2)continue;
      if(withinView(b,camera))show(b,mesh);
    }
    for(const s of candidates)if(withinView(s,camera))show(s,groups[s.batch],floor);
    for(const m of batches){
      m.visible=m.count>0;
      if(!m.userData.changed)continue;
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
      if(shade)m.geometry.attributes.foot.needsUpdate=true;
      m.userData.changed=false;
    }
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
    candidates.length=0;
    const cast=shade&&iz*stride<-2150;
    if(cast){
      shade.reset((ix+.5)*stride,(iz+.5)*stride);
      for(const b of bridges)shade.span(b);
    }
    for(let i=ix-spread;i<=ix+spread;i++)for(let j=iz-spread;j<=iz+spread;j++){
      const list=cell(i,j);
      if(!list)continue;
      const close=Math.abs(i-ix)<=2&&Math.abs(j-iz)<=2;
      for(const s of list)if(close||s.w>=9){
        const deep=Math.abs(s.x/stride-cx-.5)>1.85||Math.abs(s.z/stride-cz-.5)>1.85;
        s.batch=(deep?n:0)+s.v%n;
        candidates.push(s);
        if(cast)shade.stamp(s);
      }
    }
    if(cast)shade.upload();

  }
  return {
    shade,
    update(x,z,camera,floor){
      const i=Math.floor(x/stride),j=Math.floor(z/stride);
      if(i!==cx||j!==cz)rebuild(i,j);
      submit(camera,floor);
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
    dispose(){shade?.dispose();stones.clear();for(const m of [mesh,...groups]){m.dispose();m.geometry.dispose();}materials.dispose();}
  };
}
