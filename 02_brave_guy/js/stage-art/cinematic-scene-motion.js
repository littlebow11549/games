import * as T from '../../vendor/three/three.module.min.js';
const V=T.Vector3;
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function verifyMotion(motion,ids){
 const water=motion?.water??[], wind=motion?.wind??[];
 const inBounds=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
 if(!Array.isArray(water)||water.length>5||!Array.isArray(wind)||wind.length>30)throw Error('Invalid motion budget');
 for(const w of water)if(!Array.isArray(w.path)||w.path.length<2||w.path.length>30||!w.path.every(vec)||
     !inBounds(w.width,.13,9)||!inBounds(w.speed,.025,3)||!/^#[a-f\d]{6}$/i.test(w.color))
   throw Error('Invalid authored stream');
 for(const w of wind)if(!ids.has(w.id)||!inBounds(w.angle,0.005,.12)||!inBounds(w.period,.45,8))
    throw Error('Invalid wind anchor: '+w.id);
 return {water,wind};
}
function stream(def){
 const spline=new T.CatmullRomCurve3(def.path.map(a=>new V(...a)),false,'centripetal');
 const len=spline.getLength(),n=Math.min(192,Math.max(20,Math.ceil(len*4))),xyz=[],uv=[],idx=[];
 for(let i=0;i<=n;i++){
  const u=i/n,p=spline.getPointAt(u),k=spline.getTangentAt(u);const d=(Math.hypot(k.x,k.z)||1);
  for(const v of [0,1]){
   const s=(v-.5)*def.width/d;xyz.push(p.x-k.z*s,p.y,p.z+k.x*s);uv.push(v,u*len);
  }
  if(i<n){const k=i*2;idx.push(k,k+2,k+3,k,k+3,k+1);}
 }
 const mesh=new T.BufferGeometry;
 mesh.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.setIndex(idx);mesh.computeVertexNormals();
 const material=new T.ShaderMaterial({
   uniforms:{seconds:{value:0},hue:{value:new T.Color(def.color)},speed:{value:def.speed}},
   vertexShader:`varying vec2 routeUV; void main(){routeUV=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float seconds,speed;uniform vec3 hue;varying vec2 routeUV;
   void main(){
     float edge=min(routeUV.x,1.-routeUV.x);
     float q=routeUV.y-seconds*speed;
     float scatter=sin(q*13.7+sin(routeUV.x*61.2+q*6.3)*.7);
     float line=pow(.5+.5*sin(q*5.1+routeUV.x*34.1),9.);
     float curl=pow(.5+.5*sin(q*19.1+cos(routeUV.x*38.1)*.9),10.);
     vec3 base=hue*(.62+scatter*.12);
     vec3 color=mix(base,vec3(.66,.87,.95),line*.24+curl*.15+pow(1.-2.*edge,13.)*.48);
     gl_FragColor=vec4(color, .96);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,side:T.DoubleSide
 });
 const obj=new T.Mesh(mesh,material);obj.name='Authored animated stream';
 return {obj,step:t=>material.uniforms.seconds.value=t,dispose(){mesh.dispose();material.dispose();obj.removeFromParent();}};
}
export function mountCinematicMotion(group,placements,motion){
 const models=new Map(placements.children.map(model=>[model.name.slice('Textured GLB / '.length),model]));
 const verified=verifyMotion(motion,new Set(models.keys()));
 const streams=verified.water.map(stream);
 for(const s of streams)group.add(s.obj);
 const wind=verified.wind.map(({id,...w})=>({...w,obj:models.get(id),rest:models.get(id).rotation.z}));
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');let time=0;
 return {update(dt){
   if(reduced?.matches){for(const w of wind)w.obj.rotation.z=w.rest;return;}
   time+=Math.max(0,Math.min(.1,dt));
   for(const a of streams)a.step(time);
   for(const [i,w] of wind.entries())w.obj.rotation.z=w.rest+w.angle*Math.sin(time*Math.PI*2/w.period+i*2.1);
 },dispose(){for(const s of streams)s.dispose();}};
}
