import * as T from '../../vendor/three/three.module.js';
import {architecture} from './architecture.js?v=r54-world';
import {huangpu} from './profiles.js?v=r54-world';

function vessel(ctx,paint,index) {
  const a=architecture(ctx,'Huangpu · illuminated ferry '+(index+1));
  const white=0xffedce;
  const plan=(y,w,nose)=>[[-28,y,w],[19,y,w],[nose,y,0],[19,y,-w],[-28,y,-w]];
  a.shell(plan(.04,6.5,28),plan(4.3,8.6,34),0x413d70,.38);
  a.shell(plan(3.42,8.51,33),plan(4.11,8.71,34),paint,2.52);
  for(let j=0;j<3;j++){
    const y=5.4+j*3.26;
    const width=46-j*8;
    a.box(-3,y,0,width,2.94,13,0x2e4671,-1);
    a.box(-3,y+1.71,0,width+3,.78,15.1,j===1?white:paint,2.26);
    for(let i=-2;i<=2;i++){
      a.box(i*(width-2)*.25-3,y,0,.47,3.2,13.49,white,1.13);
    }
  }
  a.ring(-11,14.1,0,1.4,3.42,0xb0806d,.6,8);
  a.beam([4,13,0],[4,17,0],.27,white,.61);
  a.box(4,17,0,.64,.62,.7,0xff3d2d,2.87);
  const ship=a.finish();
  const wake=new T.BufferGeometry();
  wake.setAttribute('position',new T.Float32BufferAttribute([-23,.31,-7,-23,.31,7,-123,.31,-29,-123,.31,29],3));
  wake.setAttribute('uv',new T.Float32BufferAttribute([-1,0,1,0,-1,1,1,1],2));
  wake.setIndex([0,2,1,1,2,3]);
  const foam=new T.Mesh(wake,ctx.mat.shader('Huangpu wake',`
    varying vec2 coord;
    void main() {
      coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `,`
    varying vec2 coord;
    uniform vec3 streak;
    uniform sampler2D panes;
    uniform float clock;
    void main() {
      float grain=texture2D(panes,coord*.056-vec2(0.,clock*.006)).a;
      float f=abs(coord.x);
      float edge=smoothstep(.73,.91,f)*(1.-smoothstep(.963,.997,f));
      float current=1.-smoothstep(.0,.76,f);
      float a=(edge*.72+current*.41)*(1.-coord.y)*(.19+grain);
      gl_FragColor=vec4(streak+vec3(.12,.18,.31),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,{fog:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{streak:{value:new T.Color(paint)}}}));
  foam.name='Rolling stern wake';
  ship.add(foam);
  return ship;
}

// Closed channel loops ease into real turns. Ferries never jump between spawn
// points, so visual and collision positions remain continuous during a pass.
export function ferries(ctx) {
  const phases=[Math.PI-.216,-.244,Math.PI-.658,-.841];
  const colors=[0xff4189,0x41b9ff,0xffc075,0xae69ff];
  const ships=colors.map((color,i)=>vessel(ctx,color,i));
  function update(t) {
    for(let i=0;i<ships.length;i++){
      const phi=phases[i]+t*.0068;
      const x=1400*Math.sin(phi),dx=1400*Math.cos(phi);
      const z=huangpu(x)+151*Math.cos(phi);
      const dz=(huangpu(x+1)-huangpu(x-1))*.5*dx-151*Math.sin(phi);
      const ship=ships[i];
      ship.position.set(x,.034+.078*Math.sin(t*1.7+i*3.1),z);
      ship.rotation.y=Math.atan2(-dz,dx);
    }
  }
  function probe(x,y,z,r) {
    if(y-r>16 || y+r<0)return null;
    for(const ship of ships){
      const dx=x-ship.position.x,dz=z-ship.position.z;
      if(dx*dx+dz*dz>(35+r)**2)continue;
      const co=Math.cos(ship.rotation.y),si=Math.sin(ship.rotation.y);
      const along=dx*co-dz*si,side=dx*si+dz*co;
      const h=along>-24 && along<19 ? 13.7:4.6;
      if(Math.abs(side)<8.3+r && along>-28-r && along<33+r && y-r<h) return {kind:'building',top:h};
    }
    return null;
  }
  return {update,probe};
}
