import * as T from '../../vendor/three/three.module.js';
import {architecture} from './architecture.js?v=r54-world';
import {finish} from './materials.js?v=r54-world';

// Arclength, rather than the road's z coordinate, sets the speed of the
// headlight streaks. The two carriageways move in opposite directions.
const vert = /* glsl */`
#include <fog_pars_vertex>
varying vec2 route;
void main(){
  route=uv;
  vec4 mvPosition = modelViewMatrix*vec4(position,1.);
  gl_Position = projectionMatrix*mvPosition;
  #include <fog_vertex>
}
`;
const frag = /* glsl */`
#include <fog_pars_fragment>
varying vec2 route;
uniform float clock;
void main(){
  float side = sign(route.x);
  float u = abs(route.x);
  float moving = route.y + clock * 32. * side;
  vec3 lights = mix(vec3(1.,.58,.23),vec3(1.,.032,.003),step(0.,side));
  float lane = u*3.;
  float queue = fract((moving + 91.*floor(lane))*.009);
  float trail = smoothstep(.02,.13,queue)*(1.-smoothstep(.69,.98,queue));
  float paired = abs(abs(fract(lane)-.5)-.14);
  float aa = min(.33,fwidth(lane)*.45);
  float strip = 1.-smoothstep(.017,.056+aa,paired);
  vec3 col=vec3(.041,.038,.066);
  col+=vec3(1.,.43,.08)*(.02+.52*smoothstep(.87,.99,u));
  col+=lights*(.083+trail*1.01)*(.13+1.16*strip);
  col+=vec3(.97,.72,.41)*(1.-smoothstep(.015,.074+aa*.2,u));
  #ifdef TOKYO
    float centre=1.-smoothstep(.025,.051+aa*.21,u);
    float edge=smoothstep(.915,.985,u);
    float mark=1.-smoothstep(.021,.043+aa,abs(fract(lane+.5)-.5));
    float dash=step(.56,fract(route.y*.064));
    vec3 tarmac=mix(vec3(.061,.087,.127),vec3(.19,.22,.26),.36+.3*cos(route.y*.023));
    col=tarmac+vec3(.39,.49,.62)*max(edge,mark*dash*.64);
    col+=lights*trail*strip*.063+vec3(.89,.44,.054)*centre;
  #endif
  gl_FragColor=vec4(col,1.);
  ${finish}
}
`;

export function lightway(ctx,name,curve,from,to,height,halfWidth,across=false){
  const {field,collision:c,root,mat}=ctx;
  const pos=[],uv=[],idx=[];
  const day=ctx.id==='tokyo', lowDetail=ctx.quality==='low';
  const a=architecture(ctx,name+' · girders');
  const count=Math.ceil((to-from)/22);
  let distance=0,prev=null;
  function point(i){
    const s=from+(to-from)*i/count;
    const x=across?s:curve(s),z=across?curve(s):s;
    const ramp=Math.min(1,Math.min(i,count-i)/9);
    const land=Math.max(5,field.heightAt(x,z));
    return [x,land+.18+(height-land)*ramp,z];
  }
  for(let i=0;i<=count;i++){
    const [x,y,z]=point(i);
    const s=across?x:z;
    const slope=(curve(s+1)-curve(s-1))*.5;
    const phi=across?Math.atan2(1,slope):Math.atan(slope);
    const offset=halfWidth*Math.cos(phi),dz=-halfWidth*Math.sin(phi);
    const left=[x-offset,y,z-dz],right=[x+offset,y,z+dz];
    if(prev){
      const dx=x-prev.x,dz0=z-prev.z;
      const span=Math.hypot(dx,dz0);
      distance+=span;
      const j=pos.length/3;
      idx.push(j-2,j,j+1,j-2,j+1,j-1);
      const low=p=>[p[0],p[1]-2.94,p[2]];
      a.quad(left,prev.left,low(prev.left),low(left),0x505669);
      a.quad(prev.right,right,low(right),low(prev.right),0x505669);
      a.quad(low(left),low(prev.left),low(prev.right),low(right),0x303444);
      for(const [p,q] of [[prev.left,left],[prev.right,right]]){
        if(lowDetail){
          a.quad(p,q,[q[0],q[1]+.88,q[2]],[p[0],p[1]+.88,p[2]],day?0x9eb0ca:0xea903a,day ? .21:1.06);
        }else a.beam(p,q,.71,day?0x9eb0ca:0xea903a,day ? .21:1.06);
        if(i%4===0){
          const top=[p[0],p[1]+7.35,p[2]];
          a.beam(p,top,.24,0xbf9c72,.32);
          if(!lowDetail)a.orb(...top,.68,0xff8d1a,2.27,6);
          if(!day)a.light(...top,9.7,0xff7d17);
        }
      }
      c.box((x+prev.x)*.5,Math.min(prev.y,y)-3,z-dz0*.5,
        halfWidth*2,span+.38,Math.max(y,prev.y)+.88,Math.atan2(dx,dz0));
    }
    pos.push(...left,...right);
    uv.push(-1,distance,1,distance);
    if(i%3===1){
      a.box(x,y*.5-1,z,halfWidth*.49,y-2,4.67,0x565766,.1,phi);
      a.box(x,y-3,z,halfWidth*1.62,2.72,5.64,0x6d6b73,.12,phi);
      c.box(x,0,z,halfWidth*.49,4.67,y-2,phi);
    }
    prev={left,right,x,y,z};
  }
  a.finish();
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat.shader(name,vert,frag));
  mesh.name=name;
  root.add(mesh);
}
