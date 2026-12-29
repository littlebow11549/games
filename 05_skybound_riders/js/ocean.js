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
 vec3 N=normalize(vec3(wave.x*.225,1.,wave.y*.17));
 float fres=pow(1.-max(0.,dot(N,V)),3.);
 vec3 r=reflect(-V,N);
 float shimmer=max(0.,dot(r,sun));
 vec3 env=sky*(.64+.4*r.y);
 vec2 uv=.5+.5*vClip.xy/max(.01,vClip.w);
 uv+=wave*vec2(.029,.032);
 float alpha=smoothstep(0.,.04,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)))*reflective;
 vec3 reflected=texture2D(mirror,clamp(uv,0.,1.)).rgb;
 env=mix(env,reflected,alpha);
 vec3 tint=water*(.72+.88*abs(s.y)+.41*b.x)+vec3(.02,.12,.13)*max(0.,V.y);
 vec3 col=mix(tint,env,.28+.58*fres);
 col+=shine*(.29*pow(shimmer,15.)+1.75*pow(shimmer,350.)+3.2*pow(shimmer,960.));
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
  const uniforms={
    surface:{value:sky.weather},sun:{value:sky.sun},water:{value:new T.Color(config.base)},
    sky:{value:new T.Color(config.fog)},shine:{value:new T.Color(config.warm).multiplyScalar(map==='tokyo'?.45:1)},
    clock:{value:0},haze:{value:config.density},reflective:{value:0},
    mirror:{value:rt?.texture??sky.weather},reflectionVP:{value:new T.Matrix4()}
  };
  const plane=new T.Mesh(new T.PlaneGeometry(58000,58000),new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms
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
  return {
    update(t,pos,camera,renderer){
      uniforms.clock.value=t;
      plane.position.set(pos.x,0,pos.z);
      const dry=map==='wild' && (pos.z< -6150||pos.z>16300) && pos.y<1200;
      if(!rt || dry || (world.nearWater && !world.nearWater(pos.x,pos.z,1500+pos.y*.65))) {uniforms.reflective.value=0;return;}
      if(t-last < (quality==='high'?.045:.091))return;
      last=t;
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
