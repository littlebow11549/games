import {groundSection,surfaceDepth} from './road-grade.js?v=r55-flight';
import {sightPlanes,clipRoads,roadBounds} from './corridors.js?v=r55-flight';
import * as T from '../../vendor/three/three.module.js';
import {globals,finish} from './materials.js?v=r54-world';
import {trafficFinish} from './urban-traffic.js?v=r55-flight';
import {junctions} from './road-junctions.js?v=r55-flight';
import {curbLights} from './curb-lights.js?v=r55-flight';
import {boxFaces} from './box-faces.js?v=r55-flight';

// All road paint, pools of light and traffic are measured in local metres.
// Decks and piers are solids. Ground streets sit just above the matching
// surface class and share terrain collision. See tools/taipei/DATA.md.
const vs=`
#include <fog_pars_vertex>
#include <clipping_planes_pars_vertex>
attribute vec4 startLen,section,grade;
varying vec3 world,axis;
varying vec2 axisRoad;
varying vec2 crossing;
varying vec4 road;
varying vec4 info;
void main(){
  mat2 R=mat2(section.x,section.y,-section.y,section.x);
  vec3 eye=cameraPosition-startLen.xyz;
  vec2 toEye=eye.xz*R;
  // Recover crossfall only on terrain. Decks retain their original
  // vertical thickness and pitch, and are level from side to side.
  float depth=grade.y>0.?section.w:${surfaceDepth};
  float crossRise=grade.y>0.?0.:section.w-sign(section.w)*depth;
  float facing=dot(normal.xz,toEye)
    +normal.y*(eye.y-toEye.x*grade.w/startLen.w-toEye.y*crossRise/section.z);
  float flip=facing<0.?-1.:1.;
  vec3 corner=position*(normal.y>.5?vec3(1.,flip,flip):vec3(flip,1.,flip));
  vec3 face=normal*flip;
  vec2 local=corner.xz*vec2(startLen.w,section.z);
  world=startLen.xyz;
  world.xz+=R*local;
  world.y+=corner.y*depth+corner.x*grade.w+corner.z*crossRise;
  axis=vec3((R*face.xz).x,face.y,(R*face.xz).y);
  // Keep vehicles and markings continuous across terrain subdivisions.
  // The stored type is an integer plus a small, signed along-road offset.
  float kind=floor(grade.x+.5);
  float distanceBias=(grade.x-kind)*65536.;
  road=vec4(local.x+distanceBias,local.y,section.z*.5,depth);
  axisRoad=section.xy;
  // Unused negative ground grades pack the two junction widths. Positive
  // grades are the original viaduct flag. Keep the 12-float instance.
  float code=max(0.,-grade.y);
  float traffic=floor(code/65536.);
  code-=traffic*65536.;
  vec2 ends=vec2(floor(code/256.),mod(code,256.));
  crossing=startLen.w*.5+vec2(local.x,-local.x)-.125*ends;
  crossing+=vec2(600.)*(1.-step(vec2(.5),ends));
  info=vec4(kind,max(0.,grade.y),grade.z,traffic);
  vec4 mvPosition=viewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
  #include <fog_vertex>
}`;
const fs=`
#include <fog_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec3 world,axis;
varying vec2 axisRoad;
varying vec2 crossing;
varying vec4 road;
varying vec4 info;
uniform sampler2D skyline;
${globals}
float ink(float x,float size,float footprint){
  return (1.-smoothstep(max(0.,size-footprint),size+footprint,x))*min(1.,(2.*size)/footprint);
}
void main(){
  #include <clipping_planes_fragment>
  float dist=length(cameraPosition-world);
  float type=info.x,rise=info.y,phase=info.z;
  float h=road.z,u=road.x+phase*183.,v=road.y;
  float dx=clamp(fwidth(road.x)*.72,.035,12.),dy=clamp(fwidth(road.y)*.72,.035,12.);
  float shoulder=abs(h-abs(v));
  vec3 col;
  if(type<.5||axis.y<.5){
    float shadow=type<.5?.46:.77;
    col=vec3(.275,.302,.333)*incident(normalize(axis))*shadow;
    if(type>.5&&axis.y>-.5)col+=vec3(.44,.195,.073)*(.18+.25*phase);
  }else{
    float salt=texture2D(panes,world.xz*.0092).a;
    col=vec3(.037,.044,.058)*(.7+.29*salt+.25*phase);
    float rim=ink(shoulder,.18,dy);
    float dash=smoothstep(.17,.24,abs(fract(u*.11)-.5));
    float split=ink(abs(v),.135,dy);
    float stripe=ink(abs(abs(v)-h*.51),.11,dy)*dash;
    float fine=1.-smoothstep(.42,3.,max(dx,dy));
    if(type>8.5){
      col+=vec3(.134,.144,.158)*ink(abs(abs(v)-1.13),.19,dy);
      col+=vec3(.396,.225,.123)*rim;
    }else if(type>6.5){
      float marks=ink(abs(v),.48,dy)*step(.44,fract(u/31.));
      float guide=ink(abs(shoulder-.705),.67,dy);
      col+=vec3(.37,.41,.46)*(guide+.64*marks)+vec3(.31,.64,.98)*rim;
    }else{
      float broad=smoothstep(2.,4.,type);
      float pool=pow(.5+.5*cos(u*.175+sign(v)*1.3),5.);
      float intensity=(.46+.62*phase)*(.62+.58*broad+.62*rise);
      vec3 sodium=vec3(1.,.506,.209);
      #ifdef TOKYO
        sodium=vec3(.34,.4,.46);
        intensity*=.21;
        col+=vec3(.072,.077,.08);
      #elif defined(SHANGHAI)
        sodium=mix(vec3(.23,.466,.997),vec3(1.,.376,.152),step(.41,phase));
      #endif
      vec3 head=mix(vec3(1.,.061,.016),vec3(.83,.965,1.),step(0.,v));
      float approach=min(crossing.x,crossing.y);
      float layoutCode=floor(info.w+.5);
      float rule=v<0.?floor(layoutCode/16.):mod(layoutCode,16.);
      float center=h*(rule<.5?(h>=4.3?.713:.508):(rule+1.)*.0625);
      float paintZone=smoothstep(.39,1.16,approach);
      float laneZone=smoothstep(5.22,6.54,approach)*fine;
      col+=vec3(.93,.69,.28)*split*laneZone;
      col+=vec3(.64,.663,.61)*(.38*rim*paintZone+stripe*step(4.3,h)*laneZone)*fine;
      col+=sodium*(.021+.19*pool)*intensity*(.28+.88*smoothstep(.08,.81,abs(v)/h));
      col+=sodium*(.16+.52*rise+.73*pool)*rim*intensity*paintZone;
      if(dist<478.){
        // Kerbs, water channels and intermittent storm drains. Lane
        // wear is tied to the asphalt rather than the moving vehicles.
        float gutter=ink(abs(shoulder-.37),.21,dy);
        float drain=ink(abs(mod(u+9.,18.)-9.),.45,dx);
        float tyre=ink(abs(abs(abs(v)-center)-.68),.19,dy+.19);
        col*=1.-(.17*tyre+.53*gutter*drain)*paintZone*fine;
        col+=vec3(.071,.08,.089)*gutter*paintZone*(1.-drain)*fine;
        float edgeDist=abs(mod(v+.56,1.12)-.56);
        float cross=ink(edgeDist,.293,dy)*ink(abs(approach-2.65),1.52,dx);
        float stop=ink(abs(approach-5.29),.19,dx);
        float incoming=step(0.,v*sign(crossing.x-crossing.y));
        #ifdef TOKYO
          incoming=1.-incoming;
        #endif
        col+=vec3(.625,.643,.613)*(cross+stop*incoming)*smoothstep(.46,.73,shoulder)*fine;
      }
      // Directional white arrows at the centre of the outer lanes.
      float a=mod(sign(v)*u,62.)-31.;
      #ifdef TOKYO
        a=-a;
      #endif
      float offset=abs(abs(v)-center);
      float arrow=max(ink(offset,.12,dy)*ink(abs(a+1.),1.5,dx),
        ink(abs(offset-(2.-a)*.37),.17,dy)*ink(abs(a-1.),1.,dx));
      col+=vec3(.44,.44,.42)*arrow*step(4.3,h)*laneZone*step(rule,13.5);
      // Paired lamps move opposite ways. Keep traffic still for reduced motion.
      if(rule<13.5){
        ${trafficFinish}
      }else{
        // Hatching at a narrow planted refuge where no car can fit.
        float line=abs(fract(.334*(u+.9*abs(v)))-.5);
        col+=vec3(.154,.118,.062)*ink(line,.064,.334*(dx+dy))*laneZone;
      }
    }
    if(rise<.5)col=mix(col,vec3(.082,.089,.11),smoothstep(1260.,2480.,dist)*.57);
  }
  float occlusion=smoothstep(world.y+1.,world.y+18.,texture2D(skyline,world.xz/SURVEY_SPAN+.5).r*510.);
  col*=1.-.32*occlusion;
  gl_FragColor=vec4(col,1.);
  ${finish}
}`;

const pitch=1184;
export async function roadways(ctx){
  const {field,root,mat,collision,quality,yieldIfBusy}=ctx;
  const {lines}=field;
  const {span:inSpan,grade,stats}=ctx.custom;
  const tiles=new Map(),shapes=boxFaces();
  const junction=await junctions(field,yieldIfBusy);
  const material=mat.shader('Survey · street markings and traffic',vs,fs,{clipping:true});
  // Far groups hold raised spans and broad corridors. The existing surface
  // atlas carries the residential street pattern outside vector range.
  function put(rank,x,y,z,len,c,s,width,depth,kind,raised,phase,delta){
    const i=Math.floor(x/pitch),j=Math.floor(z/pitch),index=i+64*j;
    let cell=tiles.get(index);
    if(!cell){
      cell={x:(i+.5)*pitch,z:(j+.5)*pitch,groups:[[],[],[]],radius:0};
      tiles.set(index,cell);
    }
    cell.radius=Math.max(cell.radius,Math.hypot(x-cell.x,z-cell.z,y-39)+Math.hypot(len,width,depth)*.5+4);
    cell.groups[rank].push(x,y,z,len,c,s,width,depth,kind,raised,phase,delta);
  }
  let surface=0,decks=0,piers=0;
  // Fit paint to the same triangular height field used by the rider.
  // Only split a line whose midpoint would sink into the ground or float
  // above it. A clipped mid-block road must not lose its continuation on
  // the far side of a hill. Decks and their physical boxes never come here.
  function ground(x,z,len,c,s,width,type,phase,bias,y0,y1,base,a,b){
    const curve=base-(y0+y1)*.5;
    const delta=y1-y0;
    if(len>52&&type<=5&&(curve>.241||curve<-.69||Math.abs(delta)>len*.24)){
      const k=len*.25,x0=x-c*k,z0=z-s*k,x1=x+c*k,z1=z+s*k;
      ground(x0,z0,len*.5,c,s,width,type,phase,bias-k,y0,base,field.ground(x0,z0),a,0);
      ground(x1,z1,len*.5,c,s,width,type,phase,bias+k,base,y1,field.ground(x1,z1),0,b);
      return;
    }
    if(!field.land(x,z)||Math.abs(curve)>.92||Math.abs(delta)>len*.24)return;
    const strip=groundSection(field.ground,x,z,len,c,s,width,type,phase,bias,y0,y1,base);
    put(type>=4&&type!==9?1:2,x,strip.y,z,len+.87,c,s,width,strip.span,strip.packed,-(a*256+b),phase,delta);
    surface++;
  }
  for(let i=0;i<field.routes;i++){
    if(!(i%2048))await yieldIfBusy();
    const k=i*10;
    const ax=lines.getInt16(k,true)*.5,az=lines.getInt16(k+2,true)*.5;
    const bx=lines.getInt16(k+4,true)*.5,bz=lines.getInt16(k+6,true)*.5;
    const flags=lines.getUint8(k+9),type=flags&15;
    const width=lines.getUint8(k+8)*.25,raised=!!(flags&16),layer=flags>>5;
    const total=Math.hypot(bx-ax,bz-az);
    if(total<1.5||width<1.55)continue;
    const c=(bx-ax)/total,s=(bz-az)/total,angle=-Math.atan2(s,c);
    const phase=(i*.61803398875)%1;
    const sections=Math.ceil(total/(raised?52:168)),len=total/sections;
    const mark=!raised&&type<=5&&total>=27;
    const a=mark?junction.widthCode(ax,az):0,b=mark?junction.widthCode(bx,bz):0;
    for(let j=0;j<sections;j++){
      const x=ax+c*len*(j+.5),z=az+s*len*(j+.5);
      const base=field.ground(x,z);
      const y0=field.ground(x-c*len*.5,z-s*len*.5),y1=field.ground(x+c*len*.5,z+s*len*.5);
      const delta=y1-y0;
      if((ctx.id==='taipei'&&Math.max(y0,y1,base)>102)||raised&&Math.abs(delta)>len*.65)continue;
      if(raised){
        if(inSpan(x,z,c,s,width)){stats.removedDecks++;continue;}
        const pavement=5+Math.max(1,layer)*6.7+(type===9?1.25:type>3?1.1:0)+Math.max(0,Math.max(y0,y1,base)-5);
        const depth=type>=5?2.05:1.42;
        const span=len+Math.min(width*.24,1.45);
        // Match the surveyed raised lane tangents to the custom bridge's
        // absolute deck. Keep every collider inside the same sloping slab.
        const rise0=grade(x-c*len*.5,z-s*len*.5,c,s,width,pavement);
        const rise1=grade(x+c*len*.5,z+s*len*.5,c,s,width,pavement);
        const top=(rise0+rise1)*.5,slope=rise1-rise0;
        put(0,x,top-depth*.5,z,span,c,s,width,depth,type,1,phase,slope);decks++;
        if(top!==pavement)stats.approaches++;
        const n=Math.max(1,Math.ceil(Math.abs(slope)/.91));
        for(let k=0;k<n;k++){
          const f=(k+.5)/n-.5,t=top+slope*f;
          collision.box(x+c*f*span,t-depth,z+s*f*span,span/n,width,t,angle);
        }
        const px=x-c*len*.44,pz=z-s*len*.44;
        const footTop=top-depth-slope*.44;
        const floor=field.heightAt(px,pz)-.4,clear=footTop-floor;
        if(clear>2&&len>=18&&!inSpan(px,pz,c,s,width)&&!collision.probe(px,footTop-1.65,pz,1.2)){
          const w=Math.min(4.5,width*.36);
          put(0,px,floor+clear*.5,pz,2.1,c,s,w,clear,0,1,phase,0);piers++;
          collision.box(px,floor,pz,2.1,w,footTop,angle);
        }
      }else{
        ground(x,z,len,c,s,width,type,phase,(j+.5)*len-total*.5,y0,y1,base,
          j===0?a:0,j===sections-1?b:0);
      }
    }
  }
  junction.dispose();
  const cells=[];
  let index=0;
  for(const cell of tiles.values()){
    if(!(index++%36))await yieldIfBusy();
    const counts=[],data=new Float32Array(cell.groups.reduce((n,g)=>n+g.length,0));
    let offset=0;
    for(const group of cell.groups){data.set(group,offset);offset+=group.length;counts.push(offset/12);}
    delete cell.groups;
    const g=new T.InstancedBufferGeometry();
    g.setIndex(shapes.index);
    for(const key of ['position','normal'])g.setAttribute(key,shapes.getAttribute(key));
    const buffer=new T.InstancedInterleavedBuffer(data,12);
    for(const [key,k] of [['startLen',0],['section',4],['grade',8]])g.setAttribute(key,new T.InterleavedBufferAttribute(buffer,4,k));
    g.boundingSphere=new T.Sphere(new T.Vector3(cell.x,39,cell.z),cell.radius);
    const mesh=new T.Mesh(g,material);
    mesh.name=ctx.id==='taipei'?'Taipei · traffic corridor':'Survey · traffic corridor';mesh.matrixAutoUpdate=false;mesh.visible=false;
    root.add(mesh);cells.push({...cell,mesh,counts,bounds:roadBounds(data,counts)});
  }
  tiles.clear();
  let lastX=Infinity,lastZ=Infinity;
  const scale=quality==='low'?.68:quality==='high'?1.26:1;
  const [near,mid,far]=[1250,2380,3240].map(r=>(r*scale+pitch*.707)**2);
  const active=[],planes=sightPlanes(quality==='low');
  const lamps=curbLights(ctx);
  let revision=-1;
  return {surface,decks,piers,update(x,z,camera,grove){
    const moved=(x-lastX)**2+(z-lastZ)**2>=72*72;
    if(moved){
      lastX=x;lastZ=z;active.length=0;
      for(const cell of cells){
        const d=(cell.x-x)**2+(cell.z-z)**2;
        const n=d<near?2:d<mid?1:d<far?0:-1;
        cell.limit=n<0?0:cell.counts[n];
        if(cell.limit){active.push(cell);cell.box=cell.bounds[n];}
        else cell.mesh.visible=false;
      }
    }
    // No road furniture can reach the camera above this cell interval.
    // Rebuild on descent even if the rider has not moved horizontally.
    let lightView=false;
    if(camera)for(const {box} of active){
      if(Math.abs(camera.position.y-box.y)<=lamps.range+box.ey+4){
        lightView=true;break;
      }
    }
    if(!lightView)revision=-1;
    else if(moved||revision!==grove?.revision){
      revision=grove?.revision;
      lamps.refresh(active,x,z,grove);
    }
    planes.set(camera);
    lamps.update(lightView?camera:null,planes.visible);
    for(const cell of active){
      const mask=planes.classify(cell.box);
      if(mask===-1){
        cell.mesh.visible=false;continue;
      }
      clipRoads(cell,planes.visible,mask);
    }
  },dispose(){lamps.dispose();shapes.dispose();active.length=cells.length=0;}};
}
