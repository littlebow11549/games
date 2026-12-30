import {archStone} from './relief-arch.js?v=r55-flight';
import * as T from '../../vendor/three/three.module.js';
import {noise,hash,randomSeed,mix,clamp,TAU} from '../math.js?v=r54-world';
import {heightAt,ravine} from './land.js?v=r54-world';
import {outcropLight} from './outcrop-light.js?v=r55-flight';
import {strata,sediment} from './strata.js?v=r55-flight';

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
  if(quality==='low')mat.defines={COMPACT_STRATA:1};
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
    // Keep the chipped faces of the span distinct. The smaller pebbles
    // use a smoother normal near the ground to avoid high-frequency glints.
    vec3 facet=normalize(cross(dFdx(vRock),dFdy(vRock)));
    vec3 rockPlane=normalize(mix(vPlane,facet,.44*(1.-vBank)));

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
    diffuseColor.rgb=mix(diffuseColor.rgb,wall,.73+.27*vBank);
    float edgeDot=dot(rockPlane+relief*.61,stoneSun);
    float seam=.55*ledges.z+.48*ledges.g;
    float bevel=smoothstep(-.46,.53,edgeDot+seam*.24-.14);
    diffuseColor.rgb*=mix(vec3(.53,.64,.87),vec3(1.28,1.09,.91),bevel);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(mat3(viewMatrix)*(rockPlane+relief*.96));
    `).replace('#include <opaque_fragment>',`
      float rim=pow(1.-clamp(dot(rockPlane,-rayDir),0.,1.),3.);
      outgoingLight+=vec3(.57,.237,.084)*rim*sunHaze*(.11+.89*ledges.z);
      outgoingLight+=vec3(.25,.099,.033)*smoothstep(.44,.86,seam)*bevel*rim;
      outgoingLight*=mix(vec3(.78,.82,1.04),vec3(1.05,.98,.95),smoothstep(-.85,.07,dot(rockPlane,stoneSun)));
      outgoingLight+=diffuseColor.rgb*vec3(.35,.216,.171)*(.51+.43*vBank);
      outgoingLight*=.79+.19*seam;
      outgoingLight=mix(outgoingLight,vec3(.31,.143,.094)+vec3(.56,.343,.18)*sunHaze,sandFog*(.64-.19*vBank));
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
  const mesh=new T.InstancedMesh(archStone(false),material,arches.length);
  const distant=new T.InstancedMesh(archStone(true),material,arches.length);
  mesh.name='wind-bridges';distant.name='wind-bridges-horizon';
  const bridges=[];
  for(const [x,z,w,h] of arches){
    const y=heightAt(x,z)-8;
    bridges.push({x,y,z,w,h});
  }
  mesh.castShadow=mesh.receiveShadow=true;
  root.add(mesh,distant);
  return {mesh,distant,bridges};
}
export function makeRocks(root,quality,map){
  const shade=map?outcropLight(quality,map):null;
  const materials=sandstone(map,shade,quality);
  const {mesh,distant,bridges}=belt(root,materials);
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
    const bank=w>3&&Math.abs(dx-ravine(dz))<470;
    l.push({x:dx,y:y-h*.095,z:dz,w,h,d,v:variant,turn,saturation,bank,
      batch:0,footX:undefined,footZ:undefined,drop:undefined,support:y,revision:0});
  }
  // Never use view culling to decide what can be hit. Keep every nearby
  // stone in the collision index and in the low-sun projection. Only compact
  // the renderer's instance buffers, including reflected or shadowing stones.
  const candidates=[],batches=[mesh,distant,...groups];
  const frustum=new T.Frustum(),vp=new T.Matrix4();
  const light=shade?.light,level=light?Math.hypot(light.x,light.z):0;
  let playerX,playerZ;
  for(const m of batches){
    m.frustumCulled=false;
    // Bound the actual cross section rather than a sphere containing
    // the longest diagonal. Tall monuments no longer fill the portrait
    // draw list when their entire width is outside the frame.
    const p=m.geometry.attributes.position;
    let r2=0;
    for(let i=0;i<p.count;i++)r2=Math.max(r2,p.getX(i)**2+p.getZ(i)**2);
    m.userData.radius=Math.sqrt(r2);
    m.geometry.computeBoundingBox();
    m.userData.active=[];m.userData.elevation=[];
    m.userData.start=Infinity;m.userData.end=0;
    if(shade)m.geometry.setAttribute('foot',new T.InstancedBufferAttribute(
      new Float32Array(m.instanceMatrix.count*3),3).setUsage(T.DynamicDrawUsage));
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  function inShadow(x,y,z,r,h,floor){
    // Orthographic 226 m map in sky.js, centred 44 m ahead. Bound the
    // horizontal look-ahead over *all* headings so free look, reverse views
    // and the orbit camera cannot clip a shadow behind the player.
    if(!light||!Number.isFinite(floor?.eyeY))return true;
    const dx=x-playerX,dz=z-playerZ,dy=y-floor.eyeY;
    const wide=r*1.415,along=(dx*light.x+dz*light.z)/level;
    return Math.abs(dx*light.z-dz*light.x)<(159+wide)*level&&
      Math.abs(dy*level-along*light.y)<115+level*h+light.y*(44+wide)&&
      Math.abs(along*level+dy*light.y)<402+level*(44+wide)+light.y*h;
  }
  function withinView(s,m,camera,floor){
    if(!camera){
      if(floor)s.support=Math.min(s.y,floor(s.x,s.z)+s.h*.1);
      return true;
    }
    const {x,y,z,w,h,d=w}=s;
    const span=Math.max(w,d),profile=m.geometry.boundingBox;
    const arch=m===mesh||m===distant;
    const pull=s.drop??(s.bank?1.55:0);
    // Include the shader's maximum .82 * .74 * 1.15 horizontal offset
    // and the lowered foot on both sides of an eroded wall.
    const r=span*(m.userData.radius+(pull?.71:0))+1;
    if(!arch&&floor&&(s.revision!==floor.revision||!floor.revision)){
      // A move of the nearest grid cannot change a distant foothold.
      // Keep the exact sample if the previous call saw the last revision
      // and both old and new moving tiles are strictly inside this radius.
      const reuse=s.revision>0&&s.revision+1===floor.revision&&
        (Math.abs(x-playerX)>floor.radius||Math.abs(z-playerZ)>floor.radius);
      if(!reuse)s.support=Math.min(y,floor(x,z)+h*.1);
      s.revision=floor.revision;
    }
    const base=arch||!floor?y:s.support;
    const scale=h<3?h:h+y-base;
    const low=base+scale*(profile.min.y-1.27*pull)-1,high=base+scale*profile.max.y+1;
    const centre=(low+high)*.5,half=(high-low)*.5;
    let eye=true,mirror=quality!=='low'&&floor?.mirror!==false;
    for(let i=0;i<6;i++){
      const p=frustum.planes[i],n=p.normal;
      const reach=p.constant+n.x*x+n.z*z+r*(Math.abs(n.x)+Math.abs(n.z))+half*Math.abs(n.y);
      if(reach+centre*n.y<0)eye=false;
      if(reach-centre*n.y<0)mirror=false;
      if(!eye&&!mirror)return quality!=='low'&&m.castShadow&&inShadow(x,centre,z,r,half,floor);
    }
    return true;
  }
  function show(s,m,floor){
    if(m.count>=m.instanceMatrix.count)return;
    const k=m.count++;
    // Fill a potential gap below a buttress at a distant LOD. Its top,
    // collision proxy and the exact height function remain unchanged.
    const support=floor?s.support:s.y;
    if(m.userData.active[k]===s&&m.userData.elevation[k]===support)return;
    m.userData.active[k]=s;
    m.userData.elevation[k]=support;
    if(shade){
      // Tuck the underside of a projecting ledge back into its host wall.
      // Its navigable upper surface and its collision proxy stay in place.
      if(s.footX===undefined){
        s.footX=s.footZ=s.drop=0;
        if(s.bank){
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
    if(m===mesh||m===distant)tint.setRGB(.38,.129,.057);
    else tint.setRGB(.46+amount,.145+amount*.63,.062+amount*.39);
    m.setMatrixAt(k,dummy.matrix);
    m.setColorAt(k,tint);
    m.userData.start=Math.min(k,m.userData.start);
    m.userData.end=k+1;
  }
  // Keep pending writes when a hidden batch has not yet reached WebGL.
  // The first upload allocates capacity; subsequent ones only send live
  // slots from the first changed stone through the last changed stone.
  function upload(attr,first,end){
    let start=first*attr.itemSize,last=end*attr.itemSize;
    if(attr.updateRanges.length){
      const pending=attr.updateRanges[0];
      start=Math.min(start,pending.start);last=Math.max(last,pending.start+pending.count);
      attr.clearUpdateRanges();
    }
    attr.addUpdateRange(start,last-start);
    attr.needsUpdate=true;
  }
  function submit(camera,floor){
    if(camera)frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const m of batches)m.count=0;
    for(const b of bridges){
      const d=camera?(b.x-camera.position.x)**2+(b.z-camera.position.z)**2:0;
      if(d>11500**2)continue;
      const arch=d>(b.w*9.5)**2?distant:mesh;
      if(withinView(b,arch,camera,floor))show(b,arch);
    }
    for(const s of candidates){
      const m=groups[s.batch];
      if(withinView(s,m,camera,floor))show(s,m,floor);
    }
    for(const m of batches){
      m.visible=m.count>0;
      const {start,end}=m.userData;
      if(!end)continue;
      upload(m.instanceMatrix,start,end);
      upload(m.instanceColor,start,end);
      if(shade)upload(m.geometry.attributes.foot,start,end);
      m.userData.start=Infinity;m.userData.end=0;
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
      playerX=x;playerZ=z;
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
    dispose(){shade?.dispose();stones.clear();for(const m of batches){m.dispose();m.geometry.dispose();}materials.dispose();}
  };
}
