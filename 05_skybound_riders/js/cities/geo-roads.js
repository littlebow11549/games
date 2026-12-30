import {sightPlanes,clipRoads} from './corridors.js?v=r54-world';
import * as T from '../../vendor/three/three.module.js';
import {globals,finish} from './materials.js?v=r54-world';

// All road paint, pools of light and traffic are measured in local metres.
// Decks and piers are solids. Ground streets sit just above the matching
// surface class and share terrain collision. See tools/taipei/DATA.md.
const vs=`
#include <fog_pars_vertex>
#include <clipping_planes_pars_vertex>
attribute vec4 startLen,section,grade;
varying vec3 world,axis;
varying vec4 road;
varying vec3 info;
void main(){
  mat2 R=mat2(section.x,section.y,-section.y,section.x);
  vec2 local=position.xz*vec2(startLen.w,section.z);
  world=startLen.xyz;
  world.xz+=R*local;
  world.y+=position.y*section.w+position.x*grade.w;
  axis=vec3((R*normal.xz).x,normal.y,(R*normal.xz).y);
  road=vec4(local,section.z*.5,section.w);
  info=grade.xyz;
  vec4 mvPosition=viewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
  #include <fog_vertex>
}`;
const fs=`
#include <fog_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec3 world,axis;
varying vec4 road;
varying vec3 info;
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
      col+=vec3(.93,.69,.28)*split*fine;
      col+=vec3(.64,.663,.61)*(.38*rim+stripe*step(4.3,h))*fine;
      col+=sodium*(.021+.19*pool)*intensity*(.28+.88*smoothstep(.08,.81,abs(v)/h));
      col+=sodium*(.16+.52*rise+.73*pool)*rim*intensity;
      // Directional white arrows at the centre of the outer lanes.
      float a=mod(sign(v)*u,62.)-31.;
      float offset=abs(abs(v)-h*.73);
      float arrow=max(ink(offset,.12,dy)*ink(abs(a+1.),1.5,dx),
        ink(abs(offset-(2.-a)*.37),.17,dy)*ink(abs(a-1.),1.,dx));
      col+=vec3(.44,.44,.42)*arrow*step(4.3,h)*fine;
      // Paired lamps move opposite ways. Keep traffic still for reduced motion.
      float period=25.+36.*phase;
      float travel=(u-sign(v)*clock*(7.+type*2.1))/period;
      float x=abs(fract(travel)-.5)*period;
      float lane=abs(abs(v)-h*.53);
      float lamps=ink(abs(lane-min(.64,h*.21)),.21,dy)*ink(x,1.12,dx);
      float glow=exp(-.13*x*x-.47*lane*lane);
      float fade=1.-smoothstep(4.,13.,max(dx,dy));
      float car=ink(lane,.89,dy)*ink(abs(x-2.),2.,dx);
      vec3 paint=mix(vec3(.126,.152,.188),vec3(.54,.52,.46),step(.42,phase));
      paint=mix(paint,vec3(.91,.47,.035),step(.82,phase));
      col=mix(col,paint,car*fine);
      col+=head*(lamps*2.2+glow*.52)*fade*(.56+intensity);
      col+=head*.043*intensity*(1.-fine);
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
  const tiles=new Map(),shapes=new T.BoxGeometry(1,1,1);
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
    for(let j=0;j<sections;j++){
      const x=ax+c*len*(j+.5),z=az+s*len*(j+.5);
      const base=field.ground(x,z);
      const y0=field.ground(x-c*len*.5,z-s*len*.5),y1=field.ground(x+c*len*.5,z+s*len*.5);
      const delta=y1-y0;
      if((ctx.id==='taipei'&&Math.max(y0,y1,base)>102)||Math.abs(delta)>len*(raised?.65:.24))continue;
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
        if(!field.land(x,z)||Math.abs(base-(y0+y1)*.5)>.92)continue;
        // Only unobtrusive paint is raised. Ground collision stays on the DEM.
        put(type>=4&&type!==9?1:2,x,(y0+y1)*.5+.021+phase*.032,z,len+.87,c,s,width,.175,type,0,phase,delta);
        surface++;
      }
    }
  }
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
    root.add(mesh);cells.push({...cell,mesh,counts});
  }
  tiles.clear();
  let lastX=Infinity,lastZ=Infinity;
  const scale=quality==='low'?.68:quality==='high'?1.26:1;
  const active=[],planes=sightPlanes(quality==='low');
  return {surface,decks,piers,update(x,z,camera){
    if((x-lastX)**2+(z-lastZ)**2>=72*72){
      lastX=x;lastZ=z;active.length=0;
      for(const cell of cells){
        const d=(Math.hypot(cell.x-x,cell.z-z)-pitch*.707)/scale;
        const n=d<1250?2:d<2380?1:d<3240?0:-1;
        cell.limit=n<0?0:cell.counts[n];
        if(cell.limit)active.push(cell);
        else cell.mesh.visible=false;
      }
    }
    planes.set(camera);
    for(const cell of active){
      if(!planes.visible(cell.x,39,cell.z,cell.radius,cell.radius,cell.radius)){
        cell.mesh.visible=false;continue;
      }
      clipRoads(cell,planes.visible);
    }
  },dispose(){shapes.dispose();active.length=cells.length=0;}};
}
