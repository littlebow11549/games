import * as T from '../../vendor/three/three.module.js';
import {clamp,mix,randomSeed,smooth} from '../math.js?v=r54-world';

// A single transparent submission for the contact shadow, detached sheets
// of fine dust and heavier grains lifted out of the windrows on either side.
const vertex=`
attribute vec4 plume;
varying vec4 path;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  path=plume;
  path.w*=smoothstep(.62,2.9,-mv.z);
  gl_Position=projectionMatrix*mv;
}`;
const fragment=`
uniform sampler2D weather;
uniform float clock;
varying vec4 path;
void main(){
  float u=path.x,v=path.y,layer=abs(path.z);
  float alpha=path.w;
  vec3 color;
  if(layer>2.5){
    // Heavy ejecta. Cool grains are interspersed with sun-facing facets.
    color=mix(vec3(.23,.074,.032),vec3(2.05,1.26,.49),u);
    alpha*=1.-v;
  }else{
    float crosswind=path.z*.284;
    vec2 uv=vec2(u*.075-clock*.52,v*.133+crosswind);
    vec3 cloud=texture2D(weather,uv).rgb;
    vec3 dust=texture2D(weather,uv*vec2(1.56,2.73)+cloud.gb*.044+vec2(clock*.23,.21)).rgb;
    if(layer<.5){
      float d=abs(v*2.-1.+.062*(cloud.b-.5));
      alpha*=(1.-smoothstep(.15,1.,d))*(.63+.51*dust.g);
      color=vec3(.063,.021,.033);
    }else{
      float drift=cloud.g*.61+cloud.b*.12+dust.g*.37+dust.b*.09;
      float edge=v+.39*(.56-drift);
      float billow=(1.-smoothstep(.23,.89,edge))*smoothstep(0.,.17,v);
      float vapor=smoothstep(.18,.88,drift);
      float lip=1.-smoothstep(.025,.21,abs(edge-.17));
      alpha*=billow*(.22+.81*vapor);
      color=mix(vec3(.257,.061,.029),vec3(1.25,.469,.137),clamp(.41*vapor+.74*v+.24*lip,0.,1.));
      if(layer>1.5)color=mix(color,vec3(1.47,.697,.261),.29);
    }
  }
  gl_FragColor=vec4(color,clamp(alpha,0.,.91));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Samples at one metre intervals behind the rider. Shift by actual travel
// even if one frame crosses many intervals. Discontinuous seeks start clean.
function makeTrack(){
  const n=22;
  let px=0,pz=0,last=-1;
  const x=new Float64Array(n),z=new Float64Array(n);
  const ox=new Float64Array(n),oz=new Float64Array(n);
  return {
    reset(){last=-1;},
    trace(f,time,dx,dz){
      const distance=Math.hypot(f.x-px,f.z-pz),dt=time-last;
      const reset=last<0||dt<0||dt>.27||distance>Math.max(1.6,dt*f.speed*1.72)||distance>=n;
      if(reset){
        for(let i=0;i<n;i++){x[i]=f.x-dx*i;z[i]=f.z-dz*i;}
      }else if(distance>1e-6){
        ox.set(x);oz.set(z);
        for(let i=0;i<n;i++){
          if(i<=distance){
            x[i]=mix(f.x,px,i/distance);
            z[i]=mix(f.z,pz,i/distance);
          }else{
            const j=i-distance,k=Math.floor(j);
            x[i]=mix(ox[k],ox[k+1],j-k);
            z[i]=mix(oz[k],oz[k+1],j-k);
          }
        }
      }
      px=f.x;pz=f.z;last=time;
    },
    x,z
  };
}

export function makeSandWake(root,id,quality,world,weather){
  // Avoid allocating dust on city maps. In wilderness use the rendered
  // triangles for contact, including the coarser phone mesh at a dune lip.
  if(!(world.radius>30000))return ()=>{};
  const floor=world.root?.children.find(o=>o.userData?.sandFloor)?.userData.sandFloor||world.heightAt;
  const pilot=id==='pilot',low=quality==='low';
  const segments=low?14:23,grains=low?32:58;
  const band=(segments+1)*2,capacity=6*band+grains*3;
  const geometry=new T.BufferGeometry(),indices=[];
  function dynamic(name,n){
    const a=new T.BufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name,a);
    return a;
  }
  const pos=dynamic('position',3),plume=dynamic('plume',4);
  for(let i=0;i<6*band;i+=2){
    if(i%band)indices.push(i-2,i-1,i,i-1,i+1,i);
  }
  for(let i=6*band;i<capacity;i++)indices.push(i);
  geometry.setIndex(indices);
  const clock={value:0};
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{weather:{value:weather},clock},transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,vertexShader:vertex,fragmentShader:fragment
  }));
  mesh.name='slipstream';
  mesh.frustumCulled=false;
  mesh.visible=false;
  // Vertices are in world space. Keep transparent sorting below the craft
  // instead of using the bounding centre of the first frame forever.
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),32);
  root.add(mesh);
  const track=makeTrack(),rnd=randomSeed(7317);
  const seeds=Array.from({length:grains},()=>({a:rnd(),b:rnd(),c:rnd(),d:rnd()}));

  // Reuse this frame for every cross section. No per-point closures or
  // temporary vectors in the low pass over the dunes.
  let x,z,px,pz,d,mass;
  function write(index,radius,h,v,layer,opacity){
    const a=x+px*radius,b=z+pz*radius,y=floor(a,b);
    pos.setXYZ(index,a,y+h,b);
    plume.setXYZW(index,d,v,layer,y>0?mass*opacity:0);
  }
  return function update(f,t,reduced,view='third'){
    const strength=smooth(pilot?17:10,1.8,f.alt)*smooth(26,112,f.speed);
    mesh.visible=!reduced&&view==='third'&&f.z< -3600&&strength>.018&&world.heightAt(f.x,f.z)>0;
    if(!mesh.visible){track.reset();return;}
    const dx=Math.sin(f.track),dz=-Math.cos(f.track),power=smooth(60,275,f.speed);
    const size=pilot?1:id==='angel'?.88:.72;
    const wakeHeight=.22*clamp(f.alt-2.6,0,3.8);
    const lift=(.96+.23*power+.14*(f.boost||0)+wakeHeight)*size;
    const spread=size*(1+.13*power+.11*(f.boost||0));
    const bank=clamp(f.turn||0,-1,1),tip=pilot?1.28:.81;
    track.trace(f,t,dx,dz);
    geometry.boundingSphere.center.set(f.x,f.y-f.alt,f.z);
    clock.value=t;
    for(let i=0;i<=segments;i++){
      // Concentrate vertices at the head, directly below the engine sockets.
      const s=i/segments;
      d=-2.2+s*(9.1+12*s);
      const j=Math.max(0,Math.floor(d));
      x=d<0?f.x-d*dx:mix(track.x[j],track.x[j+1],d-j);
      z=d<0?f.z-d*dz:mix(track.z[j],track.z[j+1],d-j);
      const nx=track.z[j+1]-track.z[j],nz=track.x[j]-track.x[j+1];
      const age=Math.max(0,d+2.2),bloom=Math.sqrt(age);
      const tail=1-smooth(6,18.9,d);
      for(let sign=-1;sign<=1;sign+=2){
        const offset=sign===1?band:0,idx=i*2+offset;
        const bend=bank*sign;
        const rise=.87+.08*Math.sin(1.22*d-8*t+sign)+.09*Math.sin(d*.52-5*t+sign*2);
        px=nx*sign;pz=nz*sign;
        mass=tail*strength*(1+.29*bend);
        const inner=tip*.55+spread*(.12*age+.11*bloom);
        const outer=tip+spread*(.36*age+.28*bloom)*(1-.21*bend);
        const width=tip*(.67+.038*age);
        const drag=smooth(-2.2,.3,d)*.59;
        write(idx,inner-width,.046,0,0,drag);
        write(idx+1,inner+width,.046,1,0,drag);
        // The two layers detach and expand at different rates. The inner
        // saltation sheet hugs the sand; lighter grains roll up and out.
        const fan=smooth(-2.2,-.32,d),cloud=smooth(-1.75,1.2,d);
        write(idx+2*band,inner*.71,.049,0,sign,.87*fan);
        write(idx+2*band+1,outer+.54*bloom,.091+lift*rise*bloom*1.24,1,sign,.87*fan);
        write(idx+4*band,outer-.63*bloom,.052,0,2*sign,.76*cloud);
        write(idx+4*band+1,outer+1.07*bloom,.13+lift*rise*bloom*2.24,1,2*sign,.76*cloud);
      }
    }
    for(let i=0;i<grains;i++){
      const {a,b,c,d}=seeds[i],sign=i%2?1:-1;
      const age=(a+t*(1.68+.76*b))%1;
      const u=-1.27+age*(5.82+d*4.53),k=6*band+i*3;
      const r=sign*(tip*.6+(.7*c+age*(1.5+2.81*b))*spread);
      const x=f.x-u*dx-r*dz,z=f.z-u*dz+r*dx;
      const ground=floor(x,z);
      const y=ground+.12+(age*(1-age))*(1.6+8.8*c)*lift;
      const alpha=ground>0?strength*Math.sin(age*Math.PI)*.79:0;
      const w=.006+.014*b,l=.094+.154*c;
      pos.setXYZ(k,x+dz*w,y-w,z-dx*w);
      pos.setXYZ(k+1,x-dz*w,y+w,z+dx*w);
      pos.setXYZ(k+2,x-l*dx,y+l*(.4-age),z-l*dz);
      plume.setXYZW(k,d,0,3,alpha);
      plume.setXYZW(k+1,d,0,3,alpha);
      plume.setXYZW(k+2,d,1,3,alpha);
    }
    pos.needsUpdate=plume.needsUpdate=true;
  };
}
