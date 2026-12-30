import {crossGrade,refugeLift} from './road-grade.js?v=r55-flight';
import {selectLane,blockedLanes} from './traffic-lanes.js?v=r55-flight';
import * as T from '../../vendor/three/three.module.js';

// Street furniture is decorative, like moving traffic. Anchor every foot
// to the terrain, outside the lane. Never add a post to bridge approaches,
// custom sites, a building, the river, or a steeply mismatched road.
const vertex=/* glsl */`
#include <fog_pars_vertex>
attribute vec4 support,aim;
varying vec2 q;
varying vec3 detail;
uniform float range;
void main(){
  vec3 world=support.xyz;
  q=uv;
  float kind=position.z;
  world.xz+=aim.xy*position.x;
  world.y+=support.w*position.y;
  vec3 eye=cameraPosition-support.xyz;
  vec2 side=normalize(vec2(eye.z,-eye.x)+vec2(.001));
  float distanceM=length(eye);
  float fade=1.-smoothstep(.62*range,range,distanceM);
  // Maintain subpixel coverage without a far-distance sparkle.
  float weight=1.+smoothstep(52.,195.,distanceM)*1.06;
  if(support.w<0.){
    // The first quad in the same batch outlines a small planted refuge
    // around an existing trunk. Project it onto the actual road slope.
    vec2 p=kind<.5?q*vec2(2.17,-support.w):vec2(0.);
    world=support.xyz;
    world.xz+=mat2(aim.x,aim.y,-aim.y,aim.x)*p;
    world.y+=p.x*aim.z+p.y*aim.w;
    kind=4.;
  }else if(kind<.5)world.xz+=side*q.x*(.069-.024*q.y)*weight;
  else if(kind<1.5){
    world.y+=q.y*.043*weight;
    world.xz+=side*q.y*.021;
  }else if(kind<2.5){
    float show=step(.54,aim.w);
    world.xz+=aim.xy*(q.x*.31*show);
    world.y+=q.y*.439*show;
  }
  vec4 mvPosition=viewMatrix*vec4(world,1.);
  if(kind>2.5&&kind<3.5)mvPosition.xy+=q*vec2(1.79,1.23);
  detail=vec3(kind,aim.z,fade);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
const fragment=/* glsl */`
#include <fog_pars_fragment>
uniform float night;
varying vec2 q;
varying vec3 detail;
void main(){
  float phase=detail.y,a=detail.z;
  vec3 light=vec3(1.,.52,.217);
  #ifdef TOKYO
    light=vec3(.36,.427,.49);
  #elif defined(SHANGHAI)
    light=mix(vec3(.231,.468,.99),vec3(1.,.376,.152),step(.41,phase));
  #endif
  vec3 colour=vec3(.013,.018,.026);
  if(detail.x<1.5){
    colour+=vec3(.118,.131,.152)*(.48+.55*q.x);
    colour+=light*night*.26*smoothstep(.46,1.,q.y);
    if(detail.x<.5){
      colour*=.43+.57*smoothstep(-.91,-.69,q.y);
      colour+=light*.36*(1.-smoothstep(.02,.029,abs(q.y+.67)));
    }
  }else if(detail.x<2.5){
    vec2 u=abs(q);
    float edge=smoothstep(.76,.87,max(u.x,u.y));
    float mark=1.-smoothstep(.09,.18,abs(.41-u.x-q.y));
    mark+=step(u.x,.13)*step(q.y,.34)*step(-.58,q.y);
    colour=mix(vec3(.014,.168,.12),vec3(.029,.107,.31),step(.36,phase));
    colour=mix(colour,vec3(.32,.407,.551),clamp(mark+edge,0.,1.));
  }else if(detail.x>3.5){
    float r=length(vec2(max(0.,abs(q.x)*2.2-1.21),q.y));
    float border=smoothstep(.51,.66,r);
    float edge=1.-smoothstep(.88,1.,r);
    colour=mix(vec3(.014,.042,.027),vec3(.205,.206,.182),border);
    colour*=.53+.47*edge;
    a*=1.-smoothstep(.93,1.,r);
  }else{
    vec2 r=abs(q);
    float flame=1.-smoothstep(.82,1.,max(r.x*4.47,r.y*8.9));
    float halo=max(0.,1.-dot(q,q));halo*=halo;
    float hot=halo*halo;
    a*=max(flame,hot*night*.44);
    colour=mix(vec3(.19,.21,.27),light*(.83+3.43*flame)+.19*flame,night);
  }
  gl_FragColor=vec4(colour,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
function postGeometry(){
  const g=new T.InstancedBufferGeometry();
  const xyz=[],uv=[],idx=[];
  function strip(x0,y0,x1,y1,type){
    const i=xyz.length/3;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const useEnd=type===1?u>0:v>0;
      xyz.push(useEnd?x1:x0,useEnd?y1:y0,type);uv.push(u,v);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  strip(0,-.04,0,.929,0);
  strip(0,.926,1.24,1.,1);
  strip(.338,.554,.338,.554,2);
  strip(1.27,1.,1.27,1.,3);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  return g;
}

export function curbLights(ctx){
  const {field,custom,collision,root,quality,mat}=ctx;
  const distance=quality==='low'?241:quality==='medium'?289:344;
  const reach=distance+79,limit=quality==='low'?480:872;
  const geometry=postGeometry();
  const buffer=new T.InstancedInterleavedBuffer(new Float32Array(limit*8),8).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('support',new T.InterleavedBufferAttribute(buffer,4,0));
  geometry.setAttribute('aim',new T.InterleavedBufferAttribute(buffer,4,4));
  const m=mat.shader('Survey · curbside luminaires',vertex,fragment,{transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,uniforms:{range:{value:distance}}});
  const mesh=new T.Mesh(geometry,m);
  mesh.name='Survey · light poles';mesh.matrixAutoUpdate=false;
  mesh.frustumCulled=mesh.visible=false;
  root.add(mesh);
  const rows=[];
  let prev=new Map(),now=new Map();
  function site(key,x,z,c,s,phase,width,h){
    if(prev.has(key))return prev.get(key);
    const y=field.heightAt(x,z);
    if(y<1||Math.abs(y-h)>1.14||!field.land(x,z)||custom.paved(x,z,1.68))return null;
    const rise=4.62+Math.min(13,width)*.124+phase*1.39;
    if(collision.probe(x,y+1.5,z,.62)||collision.probe(x,y+rise,z,.91))return null;
    const style=Math.abs(x*.7643+z*.3164)%1;
    const pole={x,y,z,c,s,phase,rise,style,blocked:false};
    // A parallel or intersecting street can also occupy this shoulder.
    // Test new posts against all nearby ground ways, then cache the result.
    group(pole);
    return pole;
  }
  // A small wrapping grid buckets the active neighbourhood only. Its
  // period exceeds twice the longest radius plus the road half-length.
  const bins=new Array(1024),used=[],marked=new Set(),near=[],offsets=[];
  const keyAt=(i,j)=>(i&31)+((j&31)<<5);
  function group(p){
    const key=keyAt(Math.floor(p.x/48),Math.floor(p.z/48));
    const bin=bins[key]??=[];
    if(bin.length===0)used.push(bin);
    bin.push(p);
  }
  function safetyIslands(cell,k){
    const a=cell.original||cell.mesh.geometry.attributes.startLen.data.array;
    const x=a[k],z=a[k+2],y=a[k+1],grade=a[k+11]/a[k+3];
    const half=a[k+3]*.5,c=a[k+4],s=a[k+5],h=a[k+6]*.5;
    const pitch=crossGrade(a[k+7],a[k+6]);
    const rx=Math.abs(c)*half+h+1,rz=Math.abs(s)*half+h+1;
    const right=Math.floor((x+rx)/48),south=Math.floor((z+rz)/48);
    let left=0,rightTurn=0;
    for(let b=Math.floor((z-rz)/48);b<=south;b++)for(let i=Math.floor((x-rx)/48);i<=right;i++){
      const bin=bins[keyAt(i,b)];
      if(!bin)continue;
      for(let n=0;n<bin.length;n++){
        const p=bin[n];
        const along=(p.x-x)*c+(p.z-z)*s;
        if(Math.abs(along)>half+1)continue;
        const side=(p.z-z)*c-(p.x-x)*s;
        const gap=h-Math.abs(side);
        const level=y+along*grade+side*pitch+refugeLift;
        if(p.rise>0){
          if(gap>-.54&&Math.abs(level-p.y)<1.78)p.blocked=true;
          continue;
        }
        if(gap<-.33||Math.abs(level-p.y)>.85)continue;
        const r=Math.max(.43,Math.min(.966,gap));
        left|=blockedLanes(h,-side,r);rightTurn|=blockedLanes(h,side,r);
        if(gap<.51||Math.abs(along)>half-2.17||marked.has(p))continue;
        marked.add(p);
        rows.push({x:p.x,z:p.z,y:level,rise:-r,c,s,phase:grade,style:pitch});
      }
    }
    // Leave the two low junction bytes intact. The whole integer fits
    // exactly in the 24-bit significand of a highp Float32 attribute.
    const lanes=(selectLane(h,left)<<4)|selectLane(h,rightTurn);
    const value=-((-a[k+9]&65535)+lanes*65536);
    if(value!==a[k+9]){a[k+9]=value;cell.oldLimit=-1;}
  }
  function refresh(cells,x,z,grove){
    rows.length=0;
    // The categorical land raster is coarser than a trunk. Where the
    // vector lane also covers a planted tree, retain its exact physics
    // and give the trunk a visible planted island along the lane axis.
    for(const bin of used)bin.length=0;
    marked.clear();near.length=offsets.length=used.length=0;grove?.nearTrunks(group);
    for(const cell of cells){
      if(Math.abs(cell.x-x)>reach+691||Math.abs(cell.z-z)>reach+691)continue;
      const a=cell.original||cell.mesh.geometry.attributes.startLen.data.array;
      for(let k=cell.counts[0]*12;k<cell.limit*12;k+=12){
        const half=a[k+3]*.5;
        const type=Math.round(a[k+8]);
        if(type<1||type>5)continue;
        const dx=x-a[k],dz=z-a[k+2];
        if(dx*dx+dz*dz>(reach+half+26)**2)continue;
        const c=a[k+4],s=a[k+5],width=a[k+6],phase=a[k+10];
        near.push(cell);offsets.push(k);
        if(half<14||type<2)continue;
        const side=width*.5+1.04;
        // Anchor the fixture to the actual maximum of the light pool in
        // geo-roads.js. Keep a clear zone at both ends of the road segment.
        const period=2*Math.PI/.175;
        for(let sign=-1;sign<=1;sign+=2){
          const offset=phase*183+sign*1.3/.175+(a[k+8]-type)*65536;
          let t=Math.ceil((offset-half+11)/period)*period-offset;
          for(;t<=half-11;t+=period){
            const px=a[k]+t*c-sign*side*s,pz=a[k+2]+t*s+sign*side*c;
            if((px-x)**2+(pz-z)**2>reach*reach)continue;
            const key=(Math.round(px*2)<<16)|(Math.round(pz*2)&65535);
            if(now.has(key))continue;
            const h=a[k+1]+a[k+11]*t/a[k+3]+sign*side*crossGrade(a[k+7],width)+refugeLift;
            const light=site(key,px,pz,sign*s,-sign*c,phase,width,h);
            now.set(key,light);
            if(light&&!light.blocked)rows.push(light);
          }
        }
      }
    }
    for(let i=0;i<near.length;i++)safetyIslands(near[i],offsets[i]);
    prev.clear();const swap=prev;prev=now;now=swap;
  }
  function update(camera,visible){
    let end=0;
    if(camera){
      const eye=camera.position,a=buffer.array;
      for(const row of rows){
        if(row.blocked)continue;
        const {x,y,z,rise,c,s,phase,style}=row;
        if((x-eye.x)**2+(z-eye.z)**2+(y-eye.y)**2>distance**2||
          !visible(x,y+rise*.5,z,3.53,rise*.5+2.31,3.53))continue;
        a[end++]=x;a[end++]=y;a[end++]=z;a[end++]=rise;
        a[end++]=c;a[end++]=s;a[end++]=phase;a[end++]=style;
        if(end===a.length)break;
      }
    }
    geometry.instanceCount=end/8;
    mesh.visible=end>0;
    if(end){
      buffer.clearUpdateRanges();buffer.addUpdateRange(0,end);buffer.needsUpdate=true;
    }
  }
  return {refresh,update,range:distance,dispose(){rows.length=used.length=bins.length=near.length=offsets.length=0;prev.clear();now.clear();marked.clear();}};
}
