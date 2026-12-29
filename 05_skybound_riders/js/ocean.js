import * as T from '../vendor/three/three.module.js';
import {SKY} from './config.js';

const vertex=`
varying vec3 vWorld;
varying vec4 vClip;
uniform mat4 reflectionVP;
void main(){
 vec4 wp=modelMatrix*vec4(position,1.);
 vWorld=wp.xyz;
 vClip=reflectionVP*wp;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`;
const fragment=`
uniform sampler2D surface;
uniform sampler2D mirror;
uniform vec3 sun;
uniform vec3 water;
uniform vec3 sky;
uniform vec3 shine;
uniform float reflective;
uniform float clock;
uniform float haze;
#ifdef ESTUARY
uniform vec4 spans[2];
uniform vec2 bearings[2];
float bridge(vec4 deck,vec2 axes,vec2 p,float offset){
  vec2 delta=p-deck.xy;
  vec2 q=abs(mat2(axes.x,axes.y,-axes.y,axes.x)*delta-vec2(0.,offset))-deck.zw;
  return (1.-smoothstep(-7.,5.,q.x))*(1.-smoothstep(-1.8,2.6,q.y));
}
#endif
varying vec3 vWorld;
varying vec4 vClip;
void main(){
 vec3 d=vWorld-cameraPosition;
 float dist=length(d);
 vec3 V=normalize(-d);
 vec2 p=vWorld.xz;
 vec2 w=texture2D(surface,p*vec2(.006,.023)+clock*vec2(.004,-.012)).gb-.5;
 vec2 s=texture2D(surface,p*vec2(.001,.003)-clock*.004).gb-.5;
 vec2 b=texture2D(surface,p*vec2(.00012,.00045)+clock*.0007).gb-.5;
 vec2 wave=mix(w,s,smoothstep(15.,112.,dist))*.86+b*.29;
 #ifdef ESTUARY
 // Oblique, short capillary waves cross the longer swell. Their footprint
 // stays in world metres as the camera dives from the tower to the bridge.
 vec2 riff=texture2D(surface,mat2(.018,.031,-.007,.105)*p+clock*vec2(-.006,.042)).gb-.5;
 vec2 curl=texture2D(surface,mat2(.067,-.024,.085,.054)*p+riff*.031-clock*.026).bg-.5;
 float detail=1.-smoothstep(28.,198.,dist);
 wave=wave*.91+(riff*.96+curl*.64)*detail;
 float lee=.0;
 float cover=.0;
 for(int i=0;i<2;i++){
   cover+=bridge(spans[i],bearings[i],p,0.);
   lee+=bridge(spans[i],bearings[i],p,14.);
 }
 #endif
 vec3 N=normalize(vec3(wave.x*.225,1.,wave.y*.17));
 float fres=pow(1.-max(0.,dot(N,V)),3.);
 vec3 r=reflect(-V,N);
 float shimmer=max(0.,dot(r,sun));
 vec3 env=sky*(.64+.4*r.y);
 vec2 uv=.5+.5*vClip.xy/max(.01,vClip.w);
 uv+=wave*vec2(.029,.032);
 float alpha=smoothstep(0.,.04,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)))*reflective;
 vec3 reflected=texture2D(mirror,clamp(uv,0.,1.)).rgb;
 #ifdef ESTUARY
 // A low-cost horizon and sun path remain on devices without a mirror target.
 float edge=pow(max(0.,1.-abs(r.y)),4.);
 vec3 day=mix(vec3(.075,.174,.23),vec3(.54,.265,.192),edge*(.62+.36*r.x));
 env=mix(day,env,.37)+vec3(1.,.638,.31)*pow(max(0.,shimmer),12.)*.28;
 #endif
 env=mix(env,reflected,alpha);
 vec3 tint=water*(.72+.88*abs(s.y)+.41*b.x)+vec3(.02,.12,.13)*max(0.,V.y);
 vec3 col=mix(tint,env,.28+.58*fres);
 col+=shine*(.29*pow(shimmer,15.)+1.75*pow(shimmer,350.)+3.2*pow(shimmer,960.));
 #ifdef ESTUARY
 float crest=smoothstep(.27,.61,(wave.x*.39+wave.y*.66+curl.g*.45))*detail;
 col=mix(col,col*vec3(.44,.57,.68),.28);
 col+=vec3(.23,.285,.28)*crest*(.29+.67*shimmer);
 float shadow=clamp(cover*.69+lee*.4,0.,.87);
 col=mix(col,vec3(.015,.04,.056)+col*.19,shadow);
 #endif
 col=mix(col,sky,1.-exp(-dist*dist*haze*haze*.82));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
// Low tier retains analytic sun glitter. Medium/high update a clipped mirrored scene at reduced cadence.
export function makeOcean(scene,map,sky,quality,world){
  const config=SKY[map];
  const size=quality==='high'?640:384;
  const rt=quality==='low'?null:new T.WebGLRenderTarget(size,Math.round(size*.62),{depthBuffer:true});
  const spans=world.crossings?.map(r=>new T.Vector4(r.x,r.z,r.length*.5,r.width*.5));
  const bearings=world.crossings?.map(r=>new T.Vector2(Math.cos(r.angle),Math.sin(r.angle)));
  if(spans?.length===1){spans.push(new T.Vector4(1e5,1e5,1,1));bearings.push(new T.Vector2(1,0));}
  const uniforms={
    spans:{value:spans},bearings:{value:bearings},
    surface:{value:sky.weather},sun:{value:sky.sun},water:{value:new T.Color(config.base)},
    sky:{value:new T.Color(config.fog)},shine:{value:new T.Color(config.warm).multiplyScalar(map==='tokyo'?.45:1)},
    clock:{value:0},haze:{value:config.density},reflective:{value:0},
    mirror:{value:rt?.texture??sky.weather},reflectionVP:{value:new T.Matrix4()}
  };
  // A pair of 58 km triangles loses enough depth precision when clipped at
  // a grazing angle to cover dry terrain. Subdivide without changing the
  // sea level, plane extent, river path, reflection pass or draw-call count.
  const plane=new T.Mesh(new T.PlaneGeometry(58000,58000,16,16),new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms,defines:spans?.length===2?{ESTUARY:1}:{}
  }));
  plane.rotation.x=-Math.PI/2;
  plane.name='water';
  plane.frustumCulled=false;
  scene.add(plane);
  const mirror=new T.PerspectiveCamera();
  const view=new T.Vector3();
  const clip=new T.Plane(new T.Vector3(0,1,0),-.05);
  const mirrorPos=new T.Vector3();
  let last=-5;
  const lastEye=new T.Vector3(),lastAim=new T.Quaternion();
  return {
    update(t,pos,camera,renderer){
      uniforms.clock.value=t;
      plane.position.set(pos.x,0,pos.z);
      const dry=map==='wild' && (pos.z< -6150||pos.z>16300) && pos.y<1200;
      if(!rt || dry || (world.nearWater && !world.nearWater(pos.x,pos.z,1500+pos.y*.65))) {uniforms.reflective.value=0;return;}
      // Re-entering a launch site can roll simulation time back. Never sample
      // the previous camera's reflection after a teleport, resize or quick look.
      if(t>last && t-last < (quality==='high'?.045:.091) && uniforms.reflective.value &&
          camera.aspect===mirror.aspect && lastEye.distanceToSquared(camera.position)<156 &&
          lastAim.angleTo(camera.quaternion)<.13)return;
      last=t;lastEye.copy(camera.position);lastAim.copy(camera.quaternion);
      mirror.copy(camera);
      mirror.position.y=-camera.position.y;
      camera.getWorldDirection(view);
      view.y*=-1;
      mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);
      mirror.up.y*=-1;
      mirror.lookAt(view.add(mirror.position));
      mirror.updateMatrixWorld(true);
      uniforms.reflectionVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const target=renderer.getRenderTarget(),planes=renderer.clippingPlanes;
      const auto=renderer.shadowMap.autoUpdate;
      mirrorPos.copy(sky.sky.position);
      sky.sky.position.copy(mirror.position);
      try{
        plane.visible=false;
        renderer.shadowMap.autoUpdate=false;
        renderer.clippingPlanes=[clip];
        renderer.setRenderTarget(rt);
        renderer.render(scene,mirror);
        uniforms.reflective.value=1;
      } finally {
        sky.sky.position.copy(mirrorPos);
        renderer.setRenderTarget(target);
        renderer.clippingPlanes=planes;
        renderer.shadowMap.autoUpdate=auto;
        plane.visible=true;
      }
    },
    dispose(){rt?.dispose();plane.geometry.dispose();plane.material.dispose();plane.removeFromParent();}
  };
}
