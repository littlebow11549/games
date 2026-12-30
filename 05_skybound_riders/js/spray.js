import * as T from '../vendor/three/three.module.js';
import {clamp,randomSeed,smooth} from './math.js?v=r54-world';
import {sprayFlow,rise} from './spray-flow.js?v=r54-world';

// Surface foam and a pair of water sheets thrown outwards by the pressure
// front. Coordinates are in the world, including under the bridge and on
// the elevated spring. No depth buffer reads or extra render targets.
const sheetVertex=/* glsl */`
#include <clipping_planes_pars_vertex>
attribute vec3 flow;
varying vec3 path;
void main(){
  path=flow;
  vec4 mvPosition=modelViewMatrix*vec4(position,1.);
  path.z*=smoothstep(.45,1.75,-mvPosition.z);
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
}`;
const sheetFragment=/* glsl */`
#include <clipping_planes_pars_fragment>
uniform sampler2D weather;
uniform float clock;
varying vec3 path;
void main(){
  #include <clipping_planes_fragment>
  float span=abs(path.y);
  vec2 p=vec2(path.x*1.73-.57*clock,path.y*.51-clock*.19);
  vec3 a=texture2D(weather,p).rgb;
  vec3 b=texture2D(weather,p*vec2(3.4,2.6)+a.bg*.093).rgb;
  vec3 c=texture2D(weather,p*vec2(7.9,5.8)+b.gr*.067).rgb;
  float filaments=.41*a.g+.62*b.g+.39*c.b+.19*c.g;
  float white=smoothstep(.62,1.08,filaments);
  float head=1.-smoothstep(.01,.44,abs(span-.66-.13*(b.r-.5)));
  float lace=smoothstep(.46,.94,filaments-.16*head);
  float holes=smoothstep(.23,.79,a.b*.47+b.b*.37+c.g*.26-.13*head);
  float foam=path.z*lace*holes*(.19+.82*white+.51*head);
  vec3 tint=mix(vec3(.09,.33,.445),vec3(.89,1.,1.16),.26+.54*white+.21*head);
  gl_FragColor=vec4(tint,clamp(foam,0.,.93));
  #include <colorspace_fragment>
}`;
const dropVertex=/* glsl */`
#include <clipping_planes_pars_vertex>
attribute vec3 velocity;
attribute vec4 bead;
uniform float viewport;
varying vec4 shape;
varying vec2 axis;
void main(){
  vec4 mvPosition=modelViewMatrix*vec4(position,1.);
  vec3 v=mat3(modelViewMatrix)*velocity;
  vec2 projected=v.xy-mvPosition.xy*(v.z/min(-.2,mvPosition.z));
  axis=vec2(projected.x,-projected.y);
  axis*=inversesqrt(max(dot(axis,axis),.0001));
  shape=bead;
  shape.y*=smoothstep(.52,2.04,-mvPosition.z);
  float d=.5*viewport*projectionMatrix[1][1]*bead.x/max(.21,-mvPosition.z);
  gl_PointSize=clamp(d,1.,98.);
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
}`;
const dropFragment=/* glsl */`
#include <clipping_planes_pars_fragment>
uniform sampler2D weather;
varying vec2 axis;
varying vec4 shape;
void main(){
  #include <clipping_planes_fragment>
  vec2 q=gl_PointCoord*2.-1.;
  vec3 tint;
  float opacity=shape.y;
  if(shape.z<0.){
    vec3 cloud=texture2D(weather,q*.11+shape.ww).rgb;
    float veil=max(0.,1.-dot(q,q)+.38*(cloud.g-.5));
    opacity*=veil*veil*(.32+.67*cloud.g+.39*cloud.b);
    tint=vec3(.75,.93,1.);
  }else{
    vec2 uv=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x))*shape.z);
    float d=dot(uv,uv);
    opacity*=1.-smoothstep(.34,1.,d);
    float fleck=smoothstep(.28,.93,dot(q,vec2(-.5,-.72))+.65);
    tint=mix(vec3(.32,.71,.88),vec3(1.3,1.4,1.41),.44+.56*fleck);
  }
  gl_FragColor=vec4(tint,opacity);
  #include <colorspace_fragment>
}`;

function attribute(g,key,n,size){
  const a=new T.BufferAttribute(new Float32Array(n*size),size).setUsage(T.DynamicDrawUsage);
  g.setAttribute(key,a);return a;
}
function material(vertexShader,fragmentShader,uniforms){
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,
    clipping:true,side:T.DoubleSide,forceSinglePass:true,toneMapped:false});
}

export function makeSpray(root,id,quality,world,weather){
  const sim=sprayFlow(id,world),{state,past}=sim;
  const levelAt=world.sprayAt||sim.levelAt;
  const low=quality==='low',steps=low?24:34,count=low?284:440;
  const random=randomSeed(4126);
  const path={},uniforms={weather:{value:weather},clock:{value:0},viewport:{value:720}};
  const surface=new T.BufferGeometry(),cells=[];
  const width=[.05,.49,.8,1.05,1.24,1.58,2.23];
  const crest=[0,.039,.32,.87,1,.24,0];
  const alpha=[0,.55,.82,.62,.085,.47,0];
  const n=width.length,limit=2*(steps+1)*n;
  const positions=attribute(surface,'position',limit,3);
  const flow=attribute(surface,'flow',limit,3);
  for(let s=0;s<2;s++)for(let i=0;i<steps;i++){
    for(let j=0;j<n-1;j++){
      const a=n*(i+s*(steps+1))+j;
      cells.push(a,a+n,a+1,a+1,a+n,a+n+1);
    }
  }
  surface.setIndex(cells);
  const sheets=new T.Mesh(surface,material(sheetVertex,sheetFragment,uniforms));
  sheets.name='hydro-wake';sheets.renderOrder=3;sheets.userData.state=state;
  const points=new T.BufferGeometry();
  const coords=attribute(points,'position',count,3),velocity=attribute(points,'velocity',count,3);
  const bead=attribute(points,'bead',count,4);
  const drops=new T.Points(points,material(dropVertex,dropFragment,uniforms));
  drops.name='airborne-spray';drops.renderOrder=4;
  const rect=new T.Vector4();
  drops.onBeforeRender=renderer=>{uniforms.viewport.value=renderer.getCurrentViewport(rect).w;};
  const seeds=Array.from({length:count},(_,i)=>{
    const cloud=i%5===1,slow=i%12===8;
    const life=slow?.42+random()*.21:.108+random()*(cloud?.186:.122);
    return {cloud,slow,life,side:i%2?1:-1,phase:random(),a:random(),b:random(),c:random(),d:random()};
  });
  sheets.visible=drops.visible=false;sheets.frustumCulled=drops.frustumCulled=false;
  root.add(sheets,drops);
  function sheet(t,reduced){
    const run=14+Math.min(28,.114*state.speed)+state.bow;
    for(let i=0;i<=steps;i++){
      const u=i/steps;
      const lag=run*u;
      const age=lag/(11+.72*state.speed);
      past(age,path);
      const {sx,cz,strength,speed,bow,impact}=path;
      const dist=bow+(.28*speed-11)*age;
      const fade=smooth(0,.117,u)*smooth(1,.54,u);
      const power=strength*fade;
      for(let j=0;j<2;j++){
        const side=j?1:-1;
        const outside=1-side*.36*path.turn;
        const billow=reduced?1:1+.24*Math.sin(t*9.2+u*23+side*1.7)+.19*Math.cos(u*119-t*18+side*2);
        const lift=rise(6.8+.063*Math.min(252,speed)+17*impact,age);
        const high=Math.min(4.7,Math.max(.02,lift))*outside*power*billow*(reduced?.45:1);
        const radius=.29+.073*path.gap+lag*(.103+.041*strength)*outside;
        const x=path.x+sx*dist,z=path.z-cz*dist;
        const at=n*(i+j*(steps+1));
        for(let k=0;k<n;k++){
          const span=side*radius*width[k];
          const px=x+cz*span,pz=z+sx*span;
          const level=levelAt(px,pz),wet=level!=null&&Math.abs(level-path.level)<2;
          const y=(wet?level:path.level)+.051+high*crest[k];
          positions.setXYZ(at+k,px,y,pz);
          flow.setXYZ(at+k,u,side*k/(n-1),wet?power*alpha[k]*(reduced?.79:1):0);
        }
      }
    }
    positions.needsUpdate=flow.needsUpdate=true;
  }
  function particles(t){
    let live=0;
    for(let i=0;i<count;i++){
      const {cloud,slow,life,side,phase,a,b,c,d}=seeds[i];
      const q=(phase+t/life)%1,age=q*life;
      past(age,path);
      const {sx,cz,strength:pressure,speed,impact}=path;
      if(pressure<.02)continue;
      const outer=1-.38*side*path.turn;
      const ahead=path.bow*(.55+.73*b);
      const lane=side*(.39+.39*a+.086*path.gap);
      const x=path.x+sx*ahead+cz*lane,z=path.z-cz*ahead+sx*lane;
      const initial=levelAt(x,z);
      if(initial==null||Math.abs(initial-path.level)>2)continue;
      // Horizontal drift loses speed to air drag. Vertical launch speed and
      // gravity stay in SI units, including after a hard vertical entry.
      const lateral=side*(2.2+pressure*(2.6+18*c)+impact*9)*outer;
      const push=speed*(.12+.47*a);
      const vx=sx*push+cz*lateral,vz=-cz*push+sx*lateral;
      const drift=age/(1+age*(cloud?3.8:1.7));
      const px=x+vx*drift,pz=z+vz*drift;
      const base=levelAt(px,pz);
      if(base==null||Math.abs(base-initial)>2)continue;
      const up=slow?(1.34+1.47*d):(4.9+(27+Math.min(18,speed*.06))*d*pressure+impact*18)*outer;
      const py=initial+.051+rise(up,age);
      if(py<=base)continue;
      const fade=smooth(0,.081,q)*smooth(1,.51,q)*pressure;
      const diameter=cloud?(.57+2.31*q+.88*c):(.059+.236*a*a+.084*q)*(slow?.63:1);
      coords.setXYZ(live,px,py,pz);
      velocity.setXYZ(live,vx-sx*speed,up-9.81*age,vz+cz*speed);
      bead.setXYZW(live,diameter,fade*(cloud?.252:.88+.22*d),cloud?-1:1.39+a*2.3,b);
      live++;
    }
    points.setDrawRange(0,live);
    coords.needsUpdate=velocity.needsUpdate=bead.needsUpdate=true;
    drops.visible=live>0;
  }
  return {state,update(f,reduced,rider){
    sim.update(f,rider);
    sheets.visible=drops.visible=false;
    if(!state.active)return;
    uniforms.clock.value=reduced?0:f.time;
    sheets.visible=true;sheet(f.time,reduced);
    if(!reduced)particles(f.time);
  }};
}
