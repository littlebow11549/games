import * as T from '../../vendor/three/three.module.js';
import {headwater,streamShader,makeVeils} from './headwater.js?v=r55-flight';
import {wornRock} from './geology.js?v=r55-flight';
import {falls,heightAt} from './land.js?v=r54-world';
import {noise,randomSeed,disposeTree} from '../math.js?v=r54-world';

const sprayVertex=`
attribute vec3 drift;
varying vec3 tint;
varying vec2 seed;
varying float alpha;
uniform float elapsed;
uniform float scale;
uniform vec3 sunlight;
varying vec3 bow;
void main(){
  float f=fract(elapsed*drift.y+drift.x);
  float plume=step(.28,drift.z);
  vec3 p=position;
  float life=1./drift.y;
  p.y+=mix(4.905*f*(1.-f)*life*life,f*(64.-f*49.)*(.65+drift.z),plume);
  p.x+=(12.+sin(drift.x*6.28)*27.)*f;
  p.z-=f*(19.+drift.z*24.);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  seed=vec2(drift.x+f*.09,drift.z-f*.2);
  // Primary rainbow appears only in suspended spray, about 42 degrees
  // off the antisolar direction. Move or turn and the coloured band moves.
  float arc=dot(normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz),sunlight);
  vec3 wavelength=clamp(1.-abs(vec3(.736,.748,.761)-arc)*47.,0.,1.);
  bow=wavelength*wavelength*plume;
  alpha=sin(f*3.14159)*mix(.82,.204,plume)*smoothstep(1.,31.,-mv.z);
  tint=mix(vec3(.79,.95,1.16),vec3(1.45,1.12,.78),drift.x);
  gl_PointSize=clamp(mix(.34,(.37+f)*27.,plume)*scale/max(1.,-mv.z),1.,96.);
  gl_Position=projectionMatrix*mv;
}`;
const sprayFragment=`
varying float alpha;
varying vec3 tint;
varying vec2 seed;
varying vec3 bow;
uniform sampler2D noiseMap;
void main(){
 vec2 r=gl_PointCoord*2.-1.;
 float a=1.-smoothstep(.0,1.,dot(r,r));
 float swirl=texture2D(noiseMap,gl_PointCoord*.43+seed).g;
 gl_FragColor=vec4(tint+bow*.84,alpha*a*(.38+swirl*1.43));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const waterVertex=`
#ifndef PLUNGE_POOL
attribute float streamDepth;
varying vec3 river;
varying float bed;
#endif
uniform float elapsed;
varying vec2 flow;
varying float fog;
void main(){
 flow=uv;
 vec3 p=position;
 #ifndef PLUNGE_POOL
 float curtain=smoothstep(.45,.58,uv.y);
 p.z+=.82*sin(position.x*.43-uv.y*19.+elapsed*4.)*curtain;
 river=p;
 bed=streamDepth;
 #endif
 vec4 q=modelViewMatrix*vec4(p,1.);
 fog=1.-exp(-length(q.xyz)*.00032);
 gl_Position=projectionMatrix*q;
}`;
const waterFragment=`
varying vec2 flow;
varying float fog;
uniform float elapsed;
uniform sampler2D noiseMap;
${streamShader}
void main(){
 float fringe=abs(flow.x-.5)*2.;
 float lip=smoothstep(.352,.504,flow.y);
 float fall=smoothstep(.427,.535,flow.y);
 float edge=1.-smoothstep(.966,1.,fringe);
 vec3 water=vec3(.0);
 if(fall<1.)water=stream(lip);
 float alpha=edge;
 if(fall>.0){
   // The mesh encodes the parabola of the stream. A 119 m fall takes
   // 4.93 seconds, row 16 of 36 is the start of the drop.
   float age=(flow.y-.4444444)*1.8;
   float travel=age-elapsed*.203;
   vec2 phase=vec2(flow.x,travel);
   vec2 tongue=texture2D(noiseMap,vec2(flow.x*1.43,.34)).gb;
   vec2 lane=texture2D(noiseMap,vec2(flow.x*3.16,.67)).gb;
   vec3 wave=texture2D(noiseMap,phase*vec2(2.75,.618)).rgb;
   vec2 shear=vec2(wave.g*.021+wave.b*.013,.057*tongue.x);
   vec3 spray=texture2D(noiseMap,phase*vec2(6.41,.86)+shear).rgb;
   vec3 bubbles=texture2D(noiseMap,phase*vec2(2.17,1.93)+spray.bg*.032).rgb;
   float weave=.47*tongue.x+.31*lane.y+.22*lane.x;
   float flux=.79*weave+.24*wave.g+.31*spray.g-.24*fringe;
   float boil=smoothstep(.4,.99,age);
   float broken=smoothstep(.245,.842,flux+boil*.229+.097*bubbles.g);
   vec3 under=mix(vec3(.006,.054,.098),vec3(.165,.482,.557),wave.g);
   vec3 ivory=mix(vec3(.101,.371,.412),vec3(.943,1.021,1.033),smoothstep(.36,.882,flux));
   float broad=.263+.58*spray.g+.47*wave.g+.18*lane.x;
   vec3 film=mix(under,ivory,broken)*broad;
   film*=mix(vec3(.31,.51,.65),vec3(1.03),smoothstep(.17,.62,weave+.19*bubbles.g));
   float seam=smoothstep(.23,.79,spray.g*.72+wave.g*.49-.19*tongue.y+.13*bubbles.b);
   film+=vec3(.28,.376,.421)*boil*(bubbles.g*.69+spray.b*.51);
   film*=mix(vec3(.287,.451,.484),vec3(1.06),seam);
   film+=vec3(.61,.47,.26)*pow(wave.b,4.);
   water=mix(water,film,fall);
   edge=1.-smoothstep(mix(.965,.71,fall),1.,fringe+.13*(wave.g-.5)*fall);
   float foot=smoothstep(-1.,8.,river.y+5.4*(spray.g-.5)+3.6*(bubbles.g-.5));
   alpha=edge*mix(1.,smoothstep(.134,.383,flux),fall)*(1.-.21*fall*(1.-broken))*foot;
 }
 if(alpha<.018)discard;
 gl_FragColor=vec4(mix(water,vec3(.47,.389,.373),fog),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// The plunge pool uses the same clock and reaches the lower river at y=0.
// Keep the disturbed-water footprint on the water, below the airborne veil.
const poolFragment=`
uniform sampler2D noiseMap;
uniform float elapsed;
varying vec2 flow;
varying float fog;
void main(){
 vec2 p=vec2(flow.x*2.-1.,(flow.y-.305)*3.28);
 float front=sqrt(p.y*p.y+max(0.,abs(p.x)-.39)*max(0.,abs(p.x)-.39)*1.9);
 vec2 a=vec2(p.x*.93,p.y*1.17-elapsed*.078);
 vec3 waves=texture2D(noiseMap,a).rgb;
 vec3 fizz=texture2D(noiseMap,a*2.7+waves.gb*.047+vec2(.0,elapsed*.051)).rgb;
 float swell=sin(front*49.-elapsed*4.8+waves.g*8.1+fizz.g*4.7);
 float edge=1.-smoothstep(.19,.99,front);
 float wave=front+(waves.g-.5)*.28+(fizz.b-.5)*.075;
 float wake=(1.-smoothstep(.07,.49,wave))+.58*smoothstep(.49,.86,waves.g+.19*swell);
 float bank=abs(p.x)+.065*(fizz.g-.5)+.13*(waves.b-.5);
 float surge=smoothstep(.48,.748,bank)*smoothstep(.12,.48,p.y)*(1.-smoothstep(1.55,2.2,p.y));
 surge*=smoothstep(.32,.81,waves.g*.39+fizz.g*.55+.23*swell);
 wake+=surge*1.21;
 vec3 eddy=mix(vec3(.009,.184,.211),vec3(.049,.435,.497),waves.g);
 vec3 water=mix(eddy,vec3(.83,.973,1.05),min(1.,wake)*(.66+.67*fizz.g));
 float opacity=edge*(.36+.37*waves.g+.25*wake)+surge*.87;
 gl_FragColor=vec4(mix(water,vec3(.47,.389,.373),fog),min(.91,opacity));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// Gravel fans at the foot of the walls. Each crown stays within 1.2 m
// of the real bank or waterline, below the minimum flying clearance.
function* wetShingle(relief){
  const p=[],c=[],idx=[],rnd=randomSeed(9432);
  const rings=[[-2.15,.88],[.13,1],[.73,.71],[1,.31]],n=7;
  for(const side of [-1,1])for(let i=0;i<31;i++){
    const z=-39-i*8.5+(rnd()-.5)*7;
    const x=side*(93.1+2.9*Math.sin(z*.072)+rnd()*6);
    const w=1.9+rnd()**2*8.8,d=2.4+rnd()*7.3,h=.31+rnd()*.86;
    const shade=.53+rnd()*.7,first=p.length/3;
    for(let j=0;j<rings.length;j++)for(let k=0;k<n;k++){
      const a=2*Math.PI*k/n+.2*Math.sin(z);
      const r=rings[j][1]*(.79+rnd()*.34);
      const sx=x+Math.cos(a)*r*w,sz=z+Math.sin(a)*r*d;
      const floor=heightAt(falls.x+sx,falls.z+sz);
      const level=Math.max(0,floor)+h*rings[j][0]-.12*rnd();
      p.push(sx,level,sz);
      const v=shade*(.28+j*.27)*(.91+.21*rnd());
      c.push(.203*v,.221*v,.185*v);
      if(j){
        const q=first+(j-1)*n+k,b=first+(j-1)*n+(k+1)%n;
        idx.push(q,q+n,b,b,q+n,b+n);
      }
    }
    const top=first+3*n;
    for(let k=2;k<n;k++)idx.push(top,top+k,top+k-1);
    yield;
  }
  // Irregular slate outcrops on both sides of the upper stream. The
  // channel narrows upstream so measure the actual hillside at each fan.
  // The four metre skirt remains buried on the steepest banks.
  for(const side of [-1,1])for(let i=0;i<63;i++){
    const z=32+8.47*i+11.6*(rnd()-.5);
    const cluster=noise(z*.036,side*7.68);
    if(cluster<.31)continue;
    let a=11,b=137;
    for(let pass=0;pass<6;pass++){
      const d=.5*(a+b);
      if(heightAt(falls.x+side*d,falls.z+z)<115.4)a=d;
      else b=d;
    }
    const x=side*(b-3.4+rnd()**2*15);
    const w=1+4.48*rnd()**2,d=1.08+6.17*rnd()**2;
    const h=.48+.66*rnd(),tint=.42+.63*rnd(),first=p.length/3;
    for(let j=0;j<3;j++)for(let k=0;k<n;k++){
      const angle=(k+.13*j)*Math.PI*2/n+.61*z;
      const radius=(.74+.51*rnd())*(j===2?.64:1);
      const sx=x+Math.cos(angle)*radius*w,sz=z+Math.sin(angle)*radius*d;
      const floor=heightAt(falls.x+sx,falls.z+sz);
      const level=floor+(j===2?h:j===1?.44*h:-4.1)-.15*rnd();
      p.push(sx,level,sz);
      const v=tint*(j===2?1:j===1?.43:.19)*(.74+.52*rnd());
      c.push(.198*v,.197*v,.189*v);
      if(j){
        const q=first+(j-1)*n+k,b=first+(j-1)*n+(k+1)%n;
        idx.push(q,q+n,b,b,q+n,b+n);
      }
    }
    const top=first+2*n;
    for(let k=2;k<n;k++)idx.push(top,top+k,top+k-1);
    yield;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(idx);g.computeVertexNormals();
  const material=new T.MeshLambertMaterial({vertexColors:true});
  material.onBeforeCompile=shader=>wornRock(shader,relief,false);
  const mesh=new T.Mesh(g,material);
  mesh.name='plunge-gravel';
  return mesh;
}

export function makeFalls(surface,quality,map,sky,floor=heightAt,relief){
  const root=new T.Group();
  root.position.set(falls.x,0,falls.z);
  surface.add(root);
  const elapsed={value:0},scale={value:1},uniforms={elapsed,scale,noiseMap:{value:map}};
  const geometry=new T.BufferGeometry(),p=[],uv=[],index=[];
  const m=quality==='low'?56:88,n=36;
  for(let j=0;j<=n;j++){
    const f=j/n,below=Math.max(0,(j-16)/20);
    const z=j<16?18+((16-j)/16)**1.75*695:18-below*68;
    for(let k=0;k<=m;k++){
      const u=k/m,a=u-.5;
      const turbulence=noise(u*34,f*2.46),rock=noise(u*10,.9);
      const width=falls.width*(1.29+.53*below)+Math.min(240,Math.max(z-115,0)*.49);
      const x=a*width+(rock-.5)*12*below;
      const y=falls.height+.55-(falls.height+5)*below*below+turbulence*1.7;
      const lip=(rock-.52)*(13+below*24)+(turbulence-.5)*(4.7+below*6.2);
      p.push(x,y,z+lip);
      uv.push(u,f);
      if(k&&j){const b=j*(m+1)+k;index.push(b-m-2,b-m-1,b,b-m-2,b,b-1);}
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(index);
  const upper=headwater(geometry,sky);
  Object.assign(uniforms,upper.uniforms);
  const curtain=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,vertexShader:waterVertex,fragmentShader:waterFragment,
    side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true
  }));
  curtain.renderOrder=1;curtain.name='waterfall';
  const pool=new T.Mesh(new T.PlaneGeometry(254,420),new T.ShaderMaterial({
    uniforms,defines:{PLUNGE_POOL:1},vertexShader:waterVertex,fragmentShader:poolFragment,transparent:true,depthWrite:false
  }));
  pool.rotation.x=-Math.PI*.5;
  pool.position.set(0,.16,-133);
  pool.name='plunge-pool';
  const rnd=randomSeed(83),points=[],drift=[];
  const count=quality==='low'?212:464;
  for(let i=0;i<count;i++){
    const u=rnd(),channel=noise(u*10,.9);
    points.push((u-.5)*181,rnd()*4,-50+(channel-.5)*24+(rnd()-.5)*16);
    drift.push(rnd(),.21+rnd()*.46,rnd());
  }
  const mist=new T.BufferGeometry();
  mist.setAttribute('position',new T.Float32BufferAttribute(points,3));
  mist.setAttribute('drift',new T.Float32BufferAttribute(drift,3));
  mist.computeBoundingSphere();mist.boundingSphere.radius+=58;
  const cloud=new T.Points(mist,new T.ShaderMaterial({uniforms,vertexShader:sprayVertex,
    fragmentShader:sprayFragment,transparent:true,depthWrite:false}));
  cloud.renderOrder=3;cloud.name='mist';
  root.add(pool,curtain,cloud);
  let shingle,veils,gravel;
  return {upperWake:upper.wake,update({x,z,time=0,reduced,camera}){
    const d2=(x-falls.x)**2+(z-falls.z)**2;
    root.visible=d2<6200**2;
    upper.uniforms.response.value=reduced?.33:1.;
    if(!root.visible)return;
    // Start surveying the banks well before they occupy a pixel. Crossing
    // into the valley must not synchronously sample thousands of heights.
    if(!shingle&&d2<4680**2){
      gravel??=wetShingle(relief);
      const deadline=performance.now()+.34,immediate=d2<1240**2;
      do{
        const section=gravel.next();
        if(section.done){
          root.add(shingle=section.value);
          gravel=null;
          break;
        }
      }while(immediate||performance.now()<deadline);
    }
    if(shingle)shingle.visible=d2<2410**2;
    if(shingle&&d2<4300**2)upper.sample(floor,d2<1240**2);
    if(d2<1560**2&&!veils)root.add(veils=makeVeils(geometry,m,uniforms));
    if(veils)veils.visible=d2<1540**2;
    elapsed.value=time*(reduced?.43:1);
    scale.value=(typeof innerHeight==='number'?innerHeight:540)*(camera?.projectionMatrix.elements[5]??1)*.5;
  },dispose(){gravel=null;upper.dispose();disposeTree(root);}};
}
