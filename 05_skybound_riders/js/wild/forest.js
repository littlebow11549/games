import * as T from '../../vendor/three/three.module.js';
import {lotSize} from './stands.js';
import {meadowStream,sprays} from './meadow.js';
import {heightAt} from './land.js';
import {clamp,randomSeed,TAU,disposeTree} from '../math.js';

function canopy(pine,close){
  const coords=[],uv=[],idx=[];
  function panel(angle,base,h,w,x,z,lean,v0=0,v1=1){
    const offset=coords.length/3,co=Math.cos(angle),si=Math.sin(angle);
    const cuts=close?2:1;
    for(let j=0;j<=cuts;j++){
      const k=j/cuts;
      for(let i=0;i<=cuts;i++){
        const t=i/cuts,px=(t-(pine?.5:.444))*w,pz=k*lean+Math.sin(t*Math.PI)*lean*.34;
        coords.push(x+px*co-pz*si,base+h*k,z+px*si+pz*co);
        uv.push(t,v0+(v1-v0)*k);
        if(i&&j){
          const b=offset+j*(cuts+1)+i;
          idx.push(b-1,b-cuts-2,b,b,b-cuts-2,b-cuts-1);
        }
      }
    }
  }
  for(let i=0;i<(close?3:2);i++)panel(i*Math.PI/(close?3:2),pine?-.048:-.1,pine?1.06:1.18,1,0,0,close?.057:0);
  if(close){
    // Branch clusters angled upward and outward so the crown has depth from above.
    for(let i=0;i<7;i++){
      const a=i*2.39996;
      const y=pine?.18+i*.097:.42+i*.039;
      const width=pine?(1-y)*.91:.58;
      const d=pine?.085:.142;
      panel(a,y,pine?.21:.19,width,-Math.sin(a)*d,Math.cos(a)*d,pine?width*.41:.33,.38,.955);
    }
  }
  const geom=new T.BufferGeometry();
  geom.setIndex(idx);
  geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return geom;
}

function leaves(map,time,kind,quality){
  const grass=kind==='meadow';
  const mat=new T.MeshBasicMaterial({map,alphaTest:grass?.35:.43,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>'leaves-'+kind;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.breeze=time;
    shader.vertexShader='uniform float breeze; varying float height;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 origin=instanceMatrix[3].xyz;
      float pulse=breeze+origin.x*.098+origin.z*.168;
      float oscillation=sin(pulse)+.28*sin(pulse*1.83+origin.x*.57);
      height=clamp(position.y,0.,1.);
      ${grass?`float visibility=1.-smoothstep(${quality==='low'?'19.,34.':quality==='high'?'43.,65.':'32.,56.'},length(origin-cameraPosition));
      transformed.y=transformed.y*visibility-.12*(1.-visibility);`:''}
      transformed.x+=height*height*oscillation*${grass?'.084':'.019'};
    `);
    shader.fragmentShader='varying float height;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #ifdef USE_INSTANCING_COLOR
      vec3 ink=vColor.rgb;
      ${kind==='maple'?`if(ink.b>1.4){
        float lum=dot(diffuseColor.rgb,vec3(.59,.26,.15));
        diffuseColor.rgb=vec3(.24,.438,.069)*lum;
        ink.b=1.;
      }`:''}
      diffuseColor.rgb*=ink;
      #endif
      diffuseColor.rgb*=${grass?'.25+.80*height':'.225+.72*height'};
      float haze=1.-exp(-vFogDepth*${grass?'.0004':'.00053'});
      diffuseColor.rgb+=vec3(.008,.006,.013);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.315,.264),haze*.64);
    `);
  };
  return mat;
}
const source=id=>new URL('../../assets/runtime/pic/world/skybound_riders_environment'+id+'.webp',import.meta.url).href;
export async function loadFoliage(){
  const loader=new T.TextureLoader();
  const results=await Promise.allSettled(['02_fir','03_maple','04_meadow'].map(async id=>{
    const t=await loader.loadAsync(source(id));
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;
    return t;
  }));
  if(results.some(r=>r.status==='rejected')){
    results.forEach(r=>r.value?.dispose());throw Error('Forest texture unavailable');
  }
  return results.map(r=>r.value);
}
function blades(){
  const p=[],uv=[],c=[],idx=[],rnd=randomSeed(452);
  for(let i=0;i<11;i++){
    const x=rnd()*2-1,z=rnd()*2-1,y=.38+rnd()*.55;
    const a=rnd()*TAU,dx=Math.cos(a)*.061,dz=Math.sin(a)*.061;
    p.push(x-dx,0,z-dz,x+dx,0,z+dz,x+dz*2,y,z-dx*2);
    c.push(.018,.033,.006,.034,.049,.013,.36,.39,.078);
    uv.push(0,0,1,0,.5,1);idx.push(3*i,3*i+1,3*i+2);
  }
  const g=new T.BufferGeometry();
  for(const [name,arr,n] of [['position',p,3],['color',c,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
  g.setIndex(idx);return g;
}

export function makeForest(surface,quality,[fir,autumn,meadow],stands){
  const root=new T.Group();
  surface.add(root);
  const low=quality==='low',high=quality==='high';
  const span=low?7:high?16:12;
  const time={value:0};
  const mats=[leaves(fir,time,'pine'),leaves(autumn,time,'maple'),leaves(meadow,time,'meadow',quality)];
  function mesh(name,g,m,n){
    const obj=new T.InstancedMesh(g,m,n);
    obj.name=name;
    obj.count=0;
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    obj.frustumCulled=false;root.add(obj);return obj;
  }
  const cap=(span*2+1)**2*29;
  const far=[0,1].map(i=>mesh('stands-'+i,canopy(!i,false),mats[i],cap));
  const close=[0,1].map(i=>mesh('branches-'+i,canopy(!i,true),mats[i],1700));
  const bark=new T.MeshLambertMaterial({color:0x513421});
  const trunk=mesh('bark',new T.CylinderGeometry(.012,.044,1,7).translate(0,.39,0),bark,2450);
  const shade=mesh('understory',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.ShaderMaterial({
      vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 tex;void main(){
        vec2 q=tex*2.-1.;float a=1.-smoothstep(.05,1.,dot(q,q));
        gl_FragColor=vec4(.014,.017,.031,.57*a);}`,
      transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),2450);
  const petals=mesh('lupine',sprays(),mats[2],low?1520:high?10600:5600);
  const green=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  green.onBeforeCompile=shader=>{
    shader.uniforms.wind=time;
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float range=length(instanceMatrix[3].xz-cameraPosition.xz);
      float fade=1.-smoothstep(${low?'17.,33.':high?'41.,65.':'31.,54.'},range);
      transformed.y=position.y*fade-.15*(1.-fade);
      transformed.x+=position.y*position.y*.31*sin(wind*1.73+instanceMatrix[3].x*.52+instanceMatrix[3].z*.44);
    `);
  };
  const grass=mesh('meadow-grasses',blades(),green,low?2200:high?15700:8400);
  const active=[...far,...close,trunk,shade];
  const dummy=new T.Object3D(),tint=new T.Color();
  function place(obj,x,y,z,w,h,d,yaw,color){
    if(obj.count>=obj.instanceMatrix.count)return;
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=yaw;
    dummy.updateMatrix();
    obj.setMatrixAt(obj.count,dummy.matrix);
    if(color)obj.setColorAt(obj.count,color);
    obj.count++;
  }
  function upload(obj){
    obj.instanceMatrix.needsUpdate=true;
    if(obj.instanceColor)obj.instanceColor.needsUpdate=true;
  }
  let cx,cz;
  function populate(x,z){
    const a=Math.floor(x/lotSize),b=Math.floor(z/lotSize);
    if(a===cx&&b===cz)return;
    cx=a;cz=b;
    stands.prune(x,z,span+2);
    for(const obj of active)obj.count=0;
    for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++){
      if(i*i+j*j>span*span)continue;
      const near=Math.abs(i)<=1&&Math.abs(j)<=1;
      for(const tree of stands.region(a+i,b+j)){
        const {x,y,z,w,h,rot,maple,green,shade:v}=tree;
        const obj=(near?close:far)[maple?1:0];
        const ease=clamp((i*i+j*j)/(span*span));
        const depth=near?0:Math.min(13,1.1+ease*22);
        const sat=.49+.65*v;
        if(green)tint.setRGB(sat,sat,2);
        else if(maple)tint.setRGB(sat*.86,.35+v**2*3.26,sat*.55);
        else tint.setRGB(sat*1.17,sat*1.32,sat*1.09);
        place(obj,x,y-depth,z,w,h,w,rot,tint);
        if(near){
          place(trunk,x,y,z,w,h*.64,w,rot);
          const sx=x+w*.23,sz=z+w*.53;
          const dX=(heightAt(sx+6,sz)-heightAt(sx-6,sz))/12;
          const dZ=(heightAt(sx,sz+6)-heightAt(sx,sz-6))/12;
          dummy.rotation.x=-Math.atan(dZ);dummy.rotation.z=Math.atan(dX);
          place(shade,sx,heightAt(sx,sz)+.38,sz,w*1.54,1,w*2.79,.38);
          dummy.rotation.x=dummy.rotation.z=0;
        }
      }
    }
    active.forEach(upload);
  }
  const field=meadowStream(grass,petals,quality);
  return {
    stands,
    update({x,y,z,time:t=0,reduced}){
      time.value=t*(reduced?.33:1.65);
      root.visible=z> -4880;
      if(root.visible){populate(x,z);field.update(x,y,z);}
    },
    dispose(){field.dispose();disposeTree(root);stands.lots.clear();}
  };
}
