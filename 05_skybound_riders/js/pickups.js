// Each relic is one solid, faceted mesh. A single additive pass is shared by
// all active relics. No image, font, texture upload or per-item lighting pass.
import * as T from '../vendor/three/three.module.js';
import {items} from './config.js?v=r55-flight';
import {artPreview} from './emblem-mode.js?v=r56-art';
import {celestialRelic,relicMaterial} from './relics.js?v=r56-art';

const capacity=8; // Encounters.placeItem
const vertex=/* glsl */`
#include <clipping_planes_pars_vertex>
attribute float polish;
varying vec3 alloy;
varying vec2 face;
varying float enamel;
void main(){
  vec3 N=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  vec3 key=vec3(-.488,.699,.522);
  float warm=max(0.,dot(key,N));
  float glint=max(0.,dot(N,vec3(-.303,.44,.843)));
  glint*=glint;glint*=glint;glint*=glint;glint*=glint;
  alloy=color*(.6+.63*warm+.15*max(N.z,0.));
  alloy+=(.018+.66*glint)*polish*vec3(.92,.98,1.);
  face=position.xy;
  enamel=polish;
  vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
}`;
const fragment=/* glsl */`
#include <clipping_planes_pars_fragment>
uniform float sweep;
varying vec3 alloy;
varying vec2 face;
varying float enamel;
void main(){
  #include <clipping_planes_fragment>
  float glint=1.-smoothstep(.0,.114,abs(face.x-.41*face.y-sweep));
  gl_FragColor=vec4(alloy+enamel*glint*vec3(.42,.53,.64),1.);
  #include <colorspace_fragment>
}`;
const haloVertex=/* glsl */`
#include <clipping_planes_pars_vertex>
varying vec2 coord;
varying vec3 tint;
void main(){
  tint=instanceColor;
  coord=uv*2.-1.;
  vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mvPosition;
  #ifdef CELESTIAL_RELIC
    // Put the glow behind the far shoulder of a tilted gem. Change depth
    // alone so the screen centre, footprint and mirror clip stay aligned.
    vec4 rear=mvPosition;
    rear.z-=.87*length(instanceMatrix[0].xyz);
    vec4 clipRear=projectionMatrix*rear;
    gl_Position.z=clipRear.z*(gl_Position.w/clipRear.w);
  #endif
  #include <clipping_planes_vertex>
}`;
const haloFragment=/* glsl */`
#include <clipping_planes_pars_fragment>
varying vec2 coord;
varying vec3 tint;
void main(){
  #include <clipping_planes_fragment>
  float q=max(0.,1.-dot(coord,coord));
  float flare=q*q*q;
  float ray=max(0.,1.-abs(coord.y+.07*coord.x)*26.);
  gl_FragColor=vec4(tint,flare*(.36+.28*ray*ray));
  #include <colorspace_fragment>
}`;

// The profiles below are closed contours in front view. Their nested rings
// determine the real shoulder, bright chamfer and inset luminous enamel.
function relic(key){
  const xyz=[],rgb=[],polish=[];
  const metal=new T.Color(items[key].color);
  const white=new T.Color(0xf3ffff),night=new T.Color(0x04132a);
  const dark=night.clone().lerp(metal,.017);
  const rim=metal.clone().lerp(white,.43);
  const tint=metal.clone().lerp(night,.71);
  const hue=hex=>new T.Color(hex);
  const point=(xy,z,c,p)=>[xy[0],xy[1],z,c,p];
  function tri(a,b,c){
    for(const v of [a,b,c]){
      xyz.push(v[0],v[1],v[2]);rgb.push(v[3].r,v[3].g,v[3].b);polish.push(v[4]);
    }
  }
  function cap(ring,flip=false){
    const corners=ring.map(v=>new T.Vector2(v[0],v[1]));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(corners,[])){
      if(flip)tri(ring[c],ring[b],ring[a]);else tri(ring[a],ring[b],ring[c]);
    }
  }
  function join(back,front){
    for(let i=0;i<back.length;i++){
      const j=(i+1)%back.length;
      tri(back[i],back[j],front[i]);tri(front[i],back[j],front[j]);
    }
  }
  // Closed back, deep gunmetal edge and a light-catching, coloured bevel.
  function cast(profile,depth,fill,edge=metal,raised=0){
    let old;
    for(const [d,z,c,p] of [
      [.21,-.191,dark,.08],[0,-.091,tint,.19],[0,.048,dark,.035],
      [.37,.092,dark,.025],[.56,.123,rim,.83],[1,.185,edge,.36]
    ]){
      const ring=profile(d*depth).map(xy=>point(xy,z+raised,c,p));
      if(old)join(old,ring);else cap(ring,true);
      old=ring;
    }
    fill(profile(depth),.185+raised);
  }
  function face(list,z,top,bottom,p=.16){
    let lo=1e3,hi=-1e3;
    for(const [,y] of list){lo=Math.min(y,lo);hi=Math.max(y,hi);}
    cap(list.map(xy=>point(xy,z,bottom.clone().lerp(top,(xy[1]-lo)/(hi-lo)),p)));
  }
  function inlay(points,c,z=.202,p=.46){cap(points.map(xy=>point(xy,z,c,p)));}
  if(key==='turbo'){
    // Two separate chevrons, each folded along its spine.
    for(const y of [.37,-.402]){
      cast(d=>[[-.889+d,y-.506+1.84*d],[0,y+.02+1.19*d],[.889-d,y-.506+1.84*d],
        [.844-d,y+.079-.52*d],[0,y+.637-1.2*d],[-.844+d,y+.079-.52*d]],.119,(path,z)=>{
        const c=[hue(0x009858),hue(0x41fa09),hue(0x007659),hue(0x1bdf48),hue(0xe8ff76),metal];
        const v=path.map((xy,i)=>point(xy,i===1||i===4?z+.102:z,c[i],.16));
        tri(v[0],v[1],v[5]);tri(v[1],v[4],v[5]);tri(v[1],v[2],v[4]);tri(v[2],v[3],v[4]);
      },hue(0x00c247));
    }
  }else if(key==='slow'){
    cast(d=>[[-.4+d,.474-d],[-.4+d,-.008-d],[-.91+2.22*d,-.008-d],[0,-.982+1.46*d],
      [.91-2.22*d,-.008-d],[.4-d,-.008-d],[.4-d,.474-d]],.108,
      (path,z)=>face(path,z,hue(0xd27aff),hue(0x6902b6)),hue(0x7403d8));
    for(const y of [.546,.8])cast(d=>[[-.347+d,y+d],[.347-d,y+d],[.513-1.9*d,y+.19-d],[-.513+1.9*d,y+.19-d]],.046,
      (path,z)=>face(path,z,rim,hue(0x9636ed)));
    inlay([[-.066,.362],[-.066,-.206],[-.211,-.206],[0,-.563],[.211,-.206],[.066,-.206],[.066,.362]],rim);
  }else if(key==='energy'){
    cast(d=>[[.087+.46*d,1.012-d],[-.884+1.99*d,-.211+d],[-.216+1.81*d,-.18+d],
      [-.682+2.55*d,-1.059+3.77*d],[.843-2.15*d,.264-d],[.157-1.91*d,.212-d],[.846-2.15*d,1.012-d]],.102,
      (path,z)=>face(path,z,hue(0x35eaff),hue(0x0046c3)),hue(0x016fef));
    inlay([[.226,.86],[-.392,-.023],[.032,.012],[-.25,-.52],[.297,.08],[-.175,.060],[.425,.86]],hue(0xaffbff));
  }else if(key==='shield'){
    const crest=[[0,1.014],[-.324,.851],[-.892,.716],[-.829,-.052],[-.685,-.455],[-.409,-.763],[0,-1.008],
      [.409,-.763],[.685,-.455],[.829,-.052],[.892,.716],[.324,.851]];
    const path=d=>crest.map(([x,y])=>[x*(1-d),y*(1-d)]);
    cast(path,.19,(pts,z)=>{
      const ring=pts.map(xy=>point(xy,z,hue(0xffe58c),.74));
      const edge=path(.267).map(xy=>point(xy,z-.037,hue(0x9b4215),.075));
      join(ring,edge);
      const top=point([0,.101],z+.136,hue(0xffaa03),.12);
      const inner=path(.267).map(([x,y])=>point([x,y],z-.037,
        hue(0x651606).lerp(hue(0xffc611),Math.min(1,Math.max(.055,.35+.71*y-.34*x))),.09));
      inner.forEach((v,i)=>tri(v,inner[(i+1)%inner.length],top));
    },hue(0xd87c16));
    const star=[[0,.593],[-.124,.186],[-.472,.086],[-.12,-.05],[0,-.584],[.12,-.05],[.472,.086],[.124,.186]];
    const jewel=point([0,.086],.457,white,.37);
    for(let i=0;i<8;i++){
      const c=i%2===0?white:metal;
      tri(point(star[i],.314,c,.25),point(star[(i+1)%8],.314,c,.25),jewel);
    }
  }else{
    // Horseshoe with a genuinely open centre and two separate silver poles.
    const shoe=d=>{
      const path=[[-.886+d,.469-d]];
      function arc(r,a){path.push([Math.cos(a)*r,-.086+Math.sin(a)*r]);}
      for(let i=0;i<=14;i++)arc(.886-d,Math.PI*(1+i/14));
      path.push([.886-d,.469-d],[.252+d,.469-d]);
      for(let i=14;i>=0;i--)arc(.252+d,Math.PI*(1+i/14));
      path.push([-.252-d,.469-d]);
      return path;
    };
    cast(shoe,.103,(pts,z)=>{
      const lip=pts.map(xy=>point(xy,z,hue(0xff372a),.23));
      const inside=shoe(.19).map(xy=>point(xy,z+.019,hue(0xbb0017),.09));
      join(lip,inside);
      face(shoe(.19),z+.019,hue(0xfe161e),hue(0xc8001b));
    },hue(0xff1324));
    for(const x of [-.569,.569]){
      cast(d=>[[x-.314+d,.345+d],[x+.314-d,.345+d],[x+.314-d,.83-d*.39],
        [x+.191-d*.39,.963-d],[x-.191+d*.39,.963-d],[x-.314+d,.83-d*.39]],.089,
        (pts,z)=>face(pts,z,white,hue(0x244062),.44),white,.054);
      inlay([[x-.204,.653],[x+.206,.76],[x+.206,.829],[x-.204,.734]],white,.248);
    }
    inlay([[-.741,.281],[-.728,-.211],[-.645,-.39],[-.667,.281]],hue(0xffc29b),.214);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geom.setAttribute('polish',new T.Float32BufferAttribute(polish,1));
  geom.computeVertexNormals();
  return geom;
}

// One batch per silhouette plus a shared aura. Buffer and GPU resources
// stay live through collection and respawn, and belong to the airspace root.
export function makePickups(root,preview=artPreview){
  const sweep={value:-2};
  const material=preview?relicMaterial(sweep):new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,vertexColors:true,
    uniforms:{sweep},clipping:true,toneMapped:false});
  const glowMaterial=new T.ShaderMaterial({vertexShader:haloVertex,fragmentShader:haloFragment,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,clipping:true,toneMapped:false});
  if(preview)glowMaterial.defines.CELESTIAL_RELIC=1;
  function batch(key,geometry,m){
    const mesh=new T.InstancedMesh(geometry,m,capacity);
    mesh.name='pickup-'+key;
    mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  }
  const groups={},colors={},batches=[];
  for(const key of Object.keys(items)){
    groups[key]=batch(key,preview?celestialRelic(key):relic(key),material);
    colors[key]=new T.Color(items[key].color);
    batches.push(groups[key]);
  }
  const glow=batch('halo',new T.PlaneGeometry(4.2,4.2),glowMaterial);
  glow.setColorAt(0,colors.energy);
  glow.instanceColor.setUsage(T.DynamicDrawUsage);
  glow.renderOrder=2;
  batches.push(glow);
  const pose=new T.Object3D(),tilt=new T.Quaternion(),angles=new T.Euler(),tint=new T.Color();
  return function pickups(cargo,camera,time,reduced){
    for(let i=0;i<batches.length;i++)batches[i].count=0;
    sweep.value=reduced?-.346:(time*.951)%4.44-1.675;
    const view=camera.matrixWorldInverse.elements,proj=camera.projectionMatrix.elements;
    const footprint=2/Math.max(proj[0],proj[5]);
    for(let i=0;i<cargo.length;i++){
      const c=cargo[i],{x,y,z}=c;
      const depth=-(x*view[2]+y*view[6]+z*view[10]+view[14]);
      if(depth<=camera.near)continue;
      // Bound the projected width in both orientations, even while boosting.
      // Distant relics remain identifiable; a close one cannot fill the road.
      const radius=Math.min(35,depth*footprint*(.033+(camera.aspect>1?.037:.06)/(1+(depth/118)**2)));
      if(Math.abs(x*view[0]+y*view[4]+z*view[8]+view[12])>depth/proj[0]+2*radius||
        Math.abs(x*view[1]+y*view[5]+z*view[9]+view[13])>depth/proj[5]+2*radius)continue;
      const object=groups[c.key];
      const phase=(c.phase||0)+time*1.937;
      const sine=reduced?0:Math.sin(phase),cosine=reduced?0:Math.cos(phase*.741);
      pose.position.set(x,y+sine*Math.min(.39,radius*.069),z);
      pose.scale.setScalar(radius);
      angles.set(-.117+.09*cosine,-.16+.204*sine,.065*cosine,'YXZ');
      pose.quaternion.copy(camera.quaternion).multiply(tilt.setFromEuler(angles));
      pose.updateMatrix();
      object.setMatrixAt(object.count++,pose.matrix);
      pose.quaternion.copy(camera.quaternion);pose.updateMatrix();
      glow.setColorAt(glow.count,tint.copy(colors[c.key]).multiplyScalar(.91+.09*cosine));
      glow.setMatrixAt(glow.count++,pose.matrix);
    }
    for(let i=0;i<batches.length;i++){
      const m=batches[i];
      m.visible=m.count>0;
      if(m.visible)m.instanceMatrix.needsUpdate=true;
    }
    if(glow.count)glow.instanceColor.needsUpdate=true;
  };
}
