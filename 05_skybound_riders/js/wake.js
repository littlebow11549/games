import * as T from '../vendor/three/three.module.js';
import {clamp,randomSeed,smooth,TAU} from './math.js?v=r52-ar122';

function quill(){
  const pts=[],hues=[],idx=[];
  const push=(x,y,z,r,g,b)=>{pts.push(x,y,z);hues.push(r,g,b);};
  for(let k=0;k<=18;k++){
    const a=k/18,flex=.17*a*a;
    const w=.13*Math.pow(Math.sin(a*Math.PI),.65)*(k===6||k===13?.6:1);
    const c=.82+.18*a;
    push(flex-w,a-.5,.035*a,c,c*.84,c*.55);
    push(flex,a-.495,.015,1.6,1.51,1.27);
    push(flex+w*.78,a-.5,.044*a,c*1.25,c*1.19,c*1.1);
    if(k)for(let j=0;j<2;j++){
      const n=(k-1)*3+j;
      idx.push(n,n+1,n+3,n+3,n+1,n+4);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setAttribute('color',new T.Float32BufferAttribute(hues,3));
  g.setIndex(idx);
  return g;
}
export function makeWake(root,id,quality,world,weather){
  const low=quality==='low',angel=id==='angel',psychic=id==='psy';
  const tmp=new T.Object3D(),rnd=randomSeed(1373);
  const n=angel?(low?12:24):psychic?7:0;
  let orbits;
  const seeds=Array.from({length:n},()=>[rnd(),rnd(),rnd(),rnd()]);
  if(n){
    const geo=angel?quill():new T.DodecahedronGeometry(.113,0);
    const mat=angel?new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,
      forceSinglePass:true,opacity:.81,toneMapped:false}):new T.MeshStandardMaterial({color:0x482873,roughness:.42,
        metalness:.46,emissive:0x5315a3,emissiveIntensity:.69,flatShading:true});
    orbits=new T.InstancedMesh(geo,mat,n);
    orbits.name=angel?'gold-feathers':'mind-stones';
    orbits.frustumCulled=false;
    orbits.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(orbits);
  }
  // A pair of expanding vortices over sand or open water. View-space particles
  // stay attached to the ground instead of banking with the engines.
  const count=low?24:51;
  const slots=new T.BufferGeometry();
  const clouds=new T.BufferAttribute(new Float32Array(count*3),3);
  const samples=Array.from({length:count},()=>[rnd(),rnd(),rnd(),rnd()]);
  slots.setAttribute('position',clouds);
  const scale=new T.BufferAttribute(new Float32Array(count*2),2);
  slots.setAttribute('sizeAndOpacity',scale);
  const uniforms={weather:{value:weather},size:{value:0},sand:{value:0},time:{value:0}};
  const dust=new T.Points(slots,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float size;
      attribute vec2 sizeAndOpacity;
      varying float alpha;
      varying float seed;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        seed=position.x*.47;
        alpha=sizeAndOpacity.y*smoothstep(.5,2.5,-p.z);
        gl_PointSize=clamp(size*sizeAndOpacity.x/max(.25,-p.z),1.,200.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D weather;
      uniform float time;
      uniform float sand;
      varying float alpha;
      varying float seed;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        vec2 drift=vec2(seed*.16-time*.025,seed*.077+time*.14);
        vec3 f=texture2D(weather,uv*.28+drift).rgb;
        float density=(1.-smoothstep(.035,.247,dot(uv,uv)+.081*(f.g-.5)));
        vec3 tint=mix(vec3(.8,.96,1.),vec3(1.,.783,.515),sand);
        gl_FragColor=vec4(tint,density*alpha*(.27+.91*f.g+.19*f.b));
      }`
  }));
  dust.frustumCulled=false;dust.name='slipstream';
  root.add(dust);
  return function wake(f,t,reduced,rider,view){
    const power=clamp(f.speed/211);
    if(orbits){
      orbits.position.copy(rider.root.position);orbits.quaternion.copy(rider.root.quaternion);
      orbits.visible=view!=='first'&&(!reduced||psychic);
      if(orbits.visible){
        for(let k=0;k<n;k++){
          const [start,a,b,c]=seeds[k];
          const handed=k%2?1:-1;
          if(angel){
            const age=(start+t*(.53+.21*b+power*.45))%1;
            const flow=age*(4.8+power*1.37);
            const spin=flow*(.76+c)+a*TAU;
            const width=(.52+1.83*b)*(1-.21*f.boost);
            tmp.position.set(handed*(width+.37*Math.cos(spin)+.35*age)-f.turn*age*age,
              (.94+a*.48)*(.74-f.boost*.28)-age*(.76+c*1.34)+Math.sin(spin)*.24,.29+flow);
            tmp.rotation.set(.49+spin*.31,Math.sin(spin),handed*(.85+spin));
            tmp.scale.setScalar((.093+.25*a)*Math.sin(age*Math.PI));
          }else{
            const angle=t*(1.39+c*.35)+k*TAU/n;
            const radius=.84+.49*a+.19*f.boost;
            tmp.position.set(radius*Math.cos(angle),.04+radius*Math.sin(angle)*.85,.28+.65*Math.sin(angle*2.7+b));
            tmp.rotation.set(angle*3,c+angle*1.93,angle);
            tmp.scale.setScalar(.32+.49*b+.14*f.boost);
          }
          tmp.updateMatrix();orbits.setMatrixAt(k,tmp.matrix);
        }
        orbits.instanceMatrix.needsUpdate=true;
      }
    }
    const surface=world.heightAt(f.x,f.z);
    const sand=world.radius>30000&&f.z< -3600&&surface>0;
    const water=surface<0;
    const height=water?8:id==='pilot'?17:10;
    const strength=smooth(height,1.8,f.alt)*smooth(26,118,f.speed);
    dust.visible=(sand||water)&&!reduced&&strength>.035;
    if(!dust.visible)return;
    uniforms.time.value=t;uniforms.sand.value=sand?1:0;uniforms.size.value=Math.min(innerHeight,1080)*.68;
    dust.position.set(f.x,surface>0?surface:0,f.z);
    dust.rotation.y=-f.track;
    for(let k=0;k<count;k++){
      const [a,b,c,d]=samples[k];
      const age=(a+t*(1.43+.46*b+power*.89))%1;
      const curl=3.6*age+1.7*c;
      const side=k%2?1:-1;
      const span=(.58+.56*d+age*(1.35+1.33*b))*(id==='pilot'?1:.73);
      clouds.setXYZ(k,side*(span+.34*Math.sin(curl)),.18+age*(.24+f.alt*.19+b)+.23*Math.cos(curl),
        .72+age*7.23+.49*d);
      scale.setXY(k,1.04+age*3.19+c*.67,(.125+.22*c)*strength*Math.sin(age*Math.PI));
    }
    clouds.needsUpdate=scale.needsUpdate=true;
  };
}
