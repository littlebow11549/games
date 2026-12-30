import * as T from '../../vendor/three/three.module.js';
import {globals,glazing,finish} from './materials.js?v=r54-world';

const vert = /* glsl */`
#include <fog_pars_vertex>
attribute vec4 tint;
varying vec4 vTint;
varying vec3 world, vNormal;
varying vec2 panel;
void main(){
  world = (modelMatrix*vec4(position,1.)).xyz;
  vTint = tint;
  vNormal = mat3(modelMatrix)*normal;
  panel = uv;
  vec4 mvPosition = modelViewMatrix*vec4(position,1.);
  gl_Position = projectionMatrix*mvPosition;
  #include <fog_vertex>
}
`;
const frag = /* glsl */`
#include <fog_pars_fragment>
varying vec4 vTint;
varying vec3 world, vNormal;
varying vec2 panel;
${globals}
${glazing}
void main(){
  vec3 n = normalize(vNormal);
  vec3 p = world;
  float mode = vTint.w;
  vec3 col = vTint.rgb;
  if (mode<0.) {
    col = facade(p,n,panel,col,-mode,.873);
    col += .08*pow(max(0.,dot(reflect(normalize(p-cameraPosition),n),sun)),12.)*keyLight;
  } else if (mode>4.5) {
    float cells=length(fract(panel*1.6)-.5);
    float pin=1.-smoothstep(.043,.208+min(.16,fwidth(cells)),cells);
    float glow=smoothstep(.61,.94,abs(n.y));
    col=mix(vec3(.102,.006,.091),vec3(.97,.098,.54),glow);
    col+=pin*vec3(1.7,.52,1.72)*(.74+.26*sin(world.y*.13+clock));
    col+=vec3(1.,.26,.87)*.3*max(0.,dot(n,sun));
  } else {
    vec3 light = incident(n);
    float highlight = pow(max(0.,dot(reflect(normalize(p-cameraPosition),n),sun)),26.);
    col *= light + mode*(.36+.97*night);
    col += keyLight * highlight * (.18+.05*mode);
    col *= .73+.27*smoothstep(0.,32.,p.y);
    #ifdef TOKYO
      // A lacquered steel truss is warm at the sun-facing flange, cooler
      // in the shade of a cross member. Keep the luminous mast lamps clear.
      float truss=step(.36,vTint.r)*step(vTint.g,.165)*step(mode,.8);
      float reflectedSky=smoothstep(-.38,.28,reflect(normalize(p-cameraPosition),n).y);
      float facing=max(0.,dot(n,sun));
      col*=1.-truss*(.4-.31*facing);
      col+=vec3(.092,.061,.05)*truss*reflectedSky;
    #endif
    #ifdef TAMSUI_DECK
      // Coordinates in the axes of the Zhongxiao beams. Vertical streaks
      // darken the concrete joints and the waterline, while reflected light
      // washes the lower flanges between transverse members.
      vec2 span=mat2(.85356,-.52103,.52103,.85356)*(p.xz+vec2(2493.,910.));
      vec2 uv=mix(vec2(span.x+span.y*.32,p.y),span*vec2(1.91,6.74),abs(n.y));
      float stain=texture2D(panes,uv*vec2(.007,.0016)).a;
      float joints=abs(fract(span.x/13.94+.5)-.5);
      float grime=1.-smoothstep(.001,.014+fwidth(joints),joints);
      float wet=1.-smoothstep(1.2,3.85,p.y+stain*.78);
      float soffit=1.-smoothstep(19.75,20.68,p.y);
      float wash=1.-smoothstep(.4,4.9,abs(abs(span.y)-9.9));
      float pool=1.-smoothstep(.08,.45,abs(fract(span.x/27.89)-.5));
      col*=1.-(.43*wet+.29*grime+.29*(.5-stain))*step(mode,.74);
      col+=vec3(.031,.048,.077)*soffit*(.36+.43*stain);
      col+=mix(vec3(.93,.33,.085),vec3(.29,.58,.81),step(0.,span.y))*wash*pool*soffit*.24;
      col+=vec3(.34,.136,.044)*smoothstep(28.,36.,p.y)*(.58+.42*stain);
    #endif
  }
  gl_FragColor = vec4(col,1.);
  ${finish}
}
`;

const TWO_PI = Math.PI*2;
const {sin,cos,hypot} = Math;
const cache = new Map();
function rgb(hex) {
  if(!cache.has(hex)) cache.set(hex,new T.Color(hex));
  return cache.get(hex);
}
function normal(a,b,c) {
  const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
  const dx=c[0]-a[0], dy=c[1]-a[1], dz=c[2]-a[2];
  const u=y*dz-z*dy, v=z*dx-x*dz, w=x*dy-y*dx;
  const s=1/(hypot(u,v,w)||1);
  return [u*s,v*s,w*s];
}
const distance = (a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

// One indexed mesh per complex. Intensity < 0 selects a glazed office facade.
// All facade UVs measure actual panels and floors to preserve architectural scale.
export function architecture({root,mat,lights}, name) {
  const pos=[], norms=[], uvs=[], tint=[], idx=[];
  function vertex(p,n,c,mode,u,v){
    pos.push(p[0],p[1],p[2]);
    norms.push(n[0],n[1],n[2]);
    tint.push(c.r,c.g,c.b,mode);
    uvs.push(u,v);
  }
  function quad(a,b,c,d,paint,mode=0,u=0,v=0) {
    const n=normal(a,b,c), q=rgb(paint);
    const w=mode<0 ? (u || Math.max(1,Math.round(distance(a,b)/3.1))) : 0;
    const h=mode<0 ? (v || Math.max(1,Math.round(distance(a,d)/3.8))) : 0;
    const k=pos.length/3;
    vertex(a,n,q,mode,0,0); vertex(b,n,q,mode,w,0);
    vertex(c,n,q,mode,w,h); vertex(d,n,q,mode,0,h);
    idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  function tri(a,b,c,paint,mode=0) {
    const k=pos.length/3,n=normal(a,b,c),q=rgb(paint);
    vertex(a,n,q,mode,0,0); vertex(b,n,q,mode,1,0); vertex(c,n,q,mode,.5,1);
    idx.push(k,k+1,k+2);
  }
  function shell(bottom,top,paint,mode=0,caps=true) {
    const count = bottom.length;
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      quad(bottom[i],bottom[j],top[j],top[i],paint,mode);
    }
    if(!caps) return;
    for(let i=2;i<count;i++) {
      tri(top[0],top[i-1],top[i],paint,Math.max(0,mode));
      tri(bottom[0],bottom[i],bottom[i-1],paint,Math.max(0,mode));
    }
  }
  function corners(x,y,z,w,d,angle=0) {
    const c=cos(angle),s=sin(angle);
    return [[-w,d],[w,d],[w,-d],[-w,-d]].map(([a,b])=>[x+(a*c+b*s)*.5,y,z+(b*c-a*s)*.5]);
  }
  function box(x,y,z,w,h,d,paint,mode=0,angle=0) {
    shell(corners(x,y-h*.5,z,w,d,angle),corners(x,y+h*.5,z,w,d,angle),paint,mode);
  }
  function wheel(x,y,z,r,n=12,angle=0,depth=r) {
    return Array.from({length:n},(_,i)=>[x+r*sin(angle+i*TWO_PI/n),y,z+depth*cos(angle+i*TWO_PI/n)]);
  }
  function ring(x,y,z,r,h,paint,mode=0,n=12,r2=r,caps=true) {
    shell(wheel(x,y-h*.5,z,r,n),wheel(x,y+h*.5,z,r2,n),paint,mode,caps);
  }
  function beam(a,b,r,paint,mode=0,n=4,r2=r) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const up = end.clone().sub(start);
    if(up.lengthSq()<.000001) return;
    up.normalize();
    const east = (Math.abs(up.y) > .96 ? new T.Vector3(1,0,0) : new T.Vector3(0,1,0)).cross(up).normalize();
    const north = east.clone().cross(up);
    const bottom=[],top=[];
    for(let i=0;i<n;i++){
      const phi=TWO_PI*(i+.5)/n;
      const unit=east.clone().multiplyScalar(sin(phi)).addScaledVector(north,cos(phi));
      bottom.push(start.clone().addScaledVector(unit,r).toArray());
      top.push(end.clone().addScaledVector(unit,r2).toArray());
    }
    shell(bottom,top,paint,mode,false);
  }
  function orb(x,y,z,r,paint,mode=0,n=16,ry=r) {
    if(mode>1.4 && r<4)lights.push([x,y,z,r*5.7,paint,1]);
    const rings=Math.ceil(n*.5);
    const k = pos.length/3, color=rgb(paint);
    for(let j=0;j<=rings;j++) {
      const a=j*Math.PI/rings;
      for(let i=0;i<=n;i++) {
        const phi=i*TWO_PI/n;
        const u=sin(a)*sin(phi), v=-cos(a), w=sin(a)*cos(phi);
        vertex([x+r*u,y+ry*v,z+r*w],[u,v,w],color,mode,i,j);
        const q=k+i+j*(n+1);
        if(i<n && j<rings) idx.push(q,q+1,q+n+2,q,q+n+2,q+n+1);
      }
    }
  }
  function light(x,y,z,size,paint) {
    lights.push([x,y,z,size,paint,0]);
  }
  function finishMesh(options) {
    if(!idx.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(norms,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.setAttribute('tint',new T.Float32BufferAttribute(tint,4));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    const mesh = new T.Mesh(geo,mat.shader(name,vert,frag,options));
    mesh.name = name;
    root.add(mesh);
    return mesh;
  }
  return {box,beam,corners,shell,tri,quad,ring,wheel,orb,light,finish:finishMesh};
}


export function beacons({root,mat,lights}) {
  const pos=[],color=[],size=[];
  for(const [x,y,z,r,paint,pulse] of lights){
    pos.push(x,y,z);
    const c=rgb(paint);
    color.push(c.r,c.g,c.b);
    size.push(r,pulse);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('signal',new T.Float32BufferAttribute(color,3));
  g.setAttribute('optic',new T.Float32BufferAttribute(size,2));
  const m=mat.shader('Landmark air lights',`
    attribute vec3 signal;
    attribute vec2 optic;
    uniform float clock,night;
    varying vec3 lamp;
    varying float alpha;
    void main(){
      vec4 mvPosition=viewMatrix*vec4(position,1.);
      float d=max(1.,-mvPosition.z);
      mvPosition.z+=optic.x*.24;
      gl_Position=projectionMatrix*mvPosition;
      gl_PointSize=clamp(1520.*optic.x/d,2.,86.);
      lamp=signal;
      float pulse=1.-.63*optic.y*(.5+.5*sin(clock*4.1+position.x*.11));
      alpha=(1.-smoothstep(1720.,4200.,d))*pulse*(.44+night*.56);
    }
  `,`
    varying vec3 lamp;
    varying float alpha;
    void main(){
      vec2 q=gl_PointCoord-.5;
      float d=dot(q,q);
      gl_FragColor=vec4(lamp*1.9,alpha*(.64*exp(-92.*d)+.28*exp(-15.*d)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,{transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
  const markers=new T.Points(g,m);
  markers.name='Obstruction lights and cornice glow';
  root.add(markers);
}
