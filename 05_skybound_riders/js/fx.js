import * as T from '../vendor/three/three.module.js';
import {makeWake} from './wake.js?v=r54-world';
import {makeSpray} from './spray.js?v=r54-world';
import {craft} from './config.js?v=r55-flight';
import {clamp, mix, smooth, randomSeed, disposeTree,TAU} from './math.js?v=r54-world';

export function radial(size=128,core=.02){
  const c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d'),r=size/2;
  const g=ctx.createRadialGradient(r,r,0,r,r,r);
  for(const [stop,a] of [[0,1],[core,.97],[.21,.53],[.49,.145],[.78,.036],[1,0]])g.addColorStop(stop,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,size,size);
  return new T.CanvasTexture(c);
}
const jetVertex=`
varying vec2 v;
uniform float phase;
uniform float lengthScale;
uniform float lean;
uniform float wing;
uniform float wave;
void main(){
  v=uv;
  vec3 p=position;
  float t=v.y;
  float twist=sin(t*7.+phase*9.)*wave;
  p.x+=t*t*(lean+twist*.46);
  p.y+=t*(twist+wing*t);
  p.z=t*lengthScale;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const jetFragment=`
varying vec2 v;
uniform vec3 tint;
uniform float phase;
uniform float intensity;
void main(){
 float a=pow(1.-v.y,1.08);
 float pulse=sin(v.y*34.-phase*42.+v.x*6.28);
 vec3 color=mix(tint,vec3(.87,.97,1.),pow(a,4.)*.83);
 gl_FragColor=vec4(color,(.82+pulse*.145)*a*intensity);
 #include <colorspace_fragment>
}`;
function nozzle(size){
  const pts=[];
  for(let i=0;i<=18;i++){
    const t=i/18;
    pts.push(new T.Vector2(size*(1.-t**.62)*(.93+.12*Math.sin(t*24)),t));
  }
  const g=new T.LatheGeometry(pts,12);
  g.rotateX(Math.PI/2);
  return g;
}
// Visual trails are anchored to the animated skeleton, including the palm jets and articulated wingtips.
export function createFx(scene,rider,id,quality,world,weather){
  const root=new T.Group();
  scene.add(root);
  const tint=new T.Color(craft[id].color),glow=radial();
  const jet=id==='pilot'||id==='armor';
  const ring=new T.Mesh(new T.TorusGeometry(1,.024,6,72),new T.MeshBasicMaterial({
    color:0x8bf4ff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending
  }));
  const shield=new T.Mesh(new T.IcosahedronGeometry(1,2),new T.ShaderMaterial({
    uniforms:{alpha:{value:0},color:{value:new T.Color(0xffbd2d)}},
    vertexShader:`varying vec3 n,v; void main(){
      n=normalMatrix*normal;
      vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;
    }`,
    fragmentShader:`varying vec3 n,v; uniform float alpha; uniform vec3 color;
    void main(){gl_FragColor=vec4(color,alpha*(.055+pow(1.-max(dot(normalize(n),normalize(v)),0.),3.)));}
    `,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }));
  root.add(ring,shield);
  const lists=[];
  for(const [i,socket] of rider.sockets.entries()){
    const tiny=id==='blade'&&i<2;
    const size=id==='angel'?.046:id==='pilot'?.25:id==='armor'?(i<2?.067:i<4?.033:.046):tiny?.048:.105;
    const layer=new T.Group();
    const color=id==='armor'&&i%2?new T.Color(0x4955ff):tint;
    const uniforms={
      phase:{value:0},lengthScale:{value:0},tint:{value:color},intensity:{value:1},
      lean:{value:0},wing:{value:id==='angel'?-.34:.075},wave:{value:jet?.024:.092}
    };
    const jetMat=new T.ShaderMaterial({vertexShader:jetVertex,fragmentShader:jetFragment,
      uniforms,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
    const cone=new T.Mesh(nozzle(size),jetMat);
    cone.frustumCulled=false;
    const orb=new T.Sprite(new T.SpriteMaterial({color,map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    orb.position.z=.115;
    const halo=new T.Sprite(new T.SpriteMaterial({color,map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    halo.position.z=.04;
    layer.add(cone,orb,halo);
    if(id==='angel') {cone.visible=false;halo.visible=false;}
    root.add(layer);
    lists.push({socket,layer,uniforms,orb,halo,size});
  }
  const count=quality==='low'?44:106;
  const random=randomSeed(222);
  const particles=new T.BufferGeometry();
  const coords=new T.BufferAttribute(new Float32Array(count*3),3);
  const seeds=Array.from({length:count},()=>[random(),random(),random(),random()]);
  particles.setAttribute('position',coords);
  const sparks=new T.Points(particles,new T.PointsMaterial({
    size:.114,color:tint,depthWrite:false,blending:T.AdditiveBlending,transparent:true,map:glow
  }));
  sparks.frustumCulled=false;
  root.add(sparks);
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glow,color:0x16091b,
    transparent:true,opacity:.68,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
  shadow.rotation.x=-Math.PI/2;
  root.add(shadow);
  const updateWake=makeWake(root,id,quality,world,weather);
  const spray=makeSpray(root,id,quality,world,weather);
  const groundDir=new T.Vector3();
  const forward=new T.Vector3(0,0,1);
  return {
    root,spray:spray.state,
    update(f,t,reduced,view){
      const power=clamp(f.speed/180),boost=f.boost;
      const intensity=.45+power*.38+boost*.31;
      rider.root.updateMatrixWorld(true);
      for(const {socket,layer,uniforms,orb,halo,size} of lists){
        layer.visible=view!=='first'&&(view!=='head'||!jet);
        if(!layer.visible)continue;
        socket.getWorldPosition(layer.position);
        layer.quaternion.copy(rider.root.quaternion);
        uniforms.phase.value=t;
        uniforms.lengthScale.value=(id==='pilot'?1.83:.58)+power*1.68+boost*1.76;
        uniforms.lean.value=f.turn*(jet?.31:.65);
        uniforms.intensity.value=intensity;
        orb.scale.setScalar(size*(6.8+power*3.4+boost*3));
        orb.material.opacity=id==='angel'?.24+.21*boost:.61+.24*intensity;
        halo.scale.set(size*(11+boost*6),size*.83,1);
        halo.material.opacity=.64+.22*power;
      }
      // Reuse the existing wave mesh for an expanding armor pulse and an
      // inward psychic current. No extra translucent pass in first person.
      const active=f.skillTime>0&&view==='third';
      const cycle=active&&(id==='armor'||id==='psy')?f.skillTime%1:0;
      const pulse=Math.max(f.boom,cycle);
      ring.visible=pulse>0&&!reduced;
      if(ring.visible){
        ring.position.copy(rider.root.position);
        ring.quaternion.copy(rider.root.quaternion);
        ring.scale.setScalar(1.2+(cycle?(id==='psy'?cycle:1-cycle)*4:7*(1-pulse)));
        ring.material.opacity=cycle?.46*Math.sin(cycle*Math.PI):pulse*.67;
      }
      shield.visible=!!((id==='angel' && f.skillTime>0) || f.effects.shield || f.shieldHit);
      if(shield.visible){
        shield.position.copy(rider.root.position);
        shield.scale.setScalar((id==='pilot'?3:id==='angel'?3.3:id==='blade'?2.4:1.62)*(1+.23*f.shieldHit));
        shield.material.uniforms.alpha.value=.31+.12*Math.cos(4*t)+f.shieldHit*.59;
      }
      const radius=id==='angel'?2.12:id==='pilot'?1.14:.66;
      sparks.position.copy(rider.root.position);
      sparks.quaternion.copy(rider.root.quaternion);
      sparks.visible=view!=='first'&&!reduced&&(id!=='pilot'||boost>.18);
      if(sparks.visible){
        const psychic=id==='psy';
        for(let i=0;i<count;i++){
          const [a,b,c,d]=seeds[i];
          const dt=(a+t*(.39+d*.34+power*.32))%1;
          const angle=b*TAU+t*(psychic?2:.7);
          const spread=(.63+.83*c)*radius;
          coords.setXYZ(i,Math.sin(angle)*spread,Math.cos(angle)*spread*(psychic?1:.51),-1.1+dt*(psychic?3.3:5.6));
        }
        coords.needsUpdate=true;
        sparks.material.size=psychic?.16:id==='angel'?.144:.086;
        sparks.material.opacity=.61+.33*boost;
      }
      updateWake(f,t,reduced,rider,view);
      spray.update(f,reduced,rider);
      const groundY=world.heightAt(f.x,f.z);
      shadow.visible=!spray.state.water&&groundY>0&&f.alt<39;
      if(shadow.visible){
        const size=id==='pilot'?9:6;
        shadow.scale.set(size+f.alt*.56,size*.68+f.alt*.49,1);
        shadow.position.set(f.x,groundY+.22,f.z);
        groundDir.set(world.heightAt(f.x-2,f.z)-world.heightAt(f.x+2,f.z),4,
          world.heightAt(f.x,f.z-2)-world.heightAt(f.x,f.z+2)).normalize();
        shadow.quaternion.setFromUnitVectors(forward,groundDir);
        shadow.material.opacity=.82*smooth(39,0,f.alt);
      }
    },
    dispose(){disposeTree(root);}
  };
}
