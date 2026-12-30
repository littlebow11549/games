import * as T from '../../vendor/three/three.module.js';
import {hash} from './profiles.js';
import {globals,finish} from './materials.js';

// Windows follow the local street bearing. The same rotated footprints are
// registered with the collision system, independently of render distance.
const vertex=`
#include <fog_pars_vertex>
attribute vec4 site,span;
attribute vec2 style;
varying vec3 world,vNormal;
varying vec4 spec;
varying vec2 panel,spanMetres,side;
void main(){
  vec3 v=position.xzy*vec3(span.xy,site.w);
  mat2 rotation=mat2(span.z,span.w,-span.w,span.z);
  v.xy=rotation*v.xy;
  world=site.xyz+v.xzy;
  vec2 normalPlane=rotation*normal.xz;
  vNormal=vec3(normalPlane.x,normal.y,normalPlane.y);
  float m=abs(normal.x)>.1?span.y:span.x;
  spanMetres=span.xy;
  side=vec2(uv.x,m);
  panel=normal.y>.1?uv*span.xy:uv*max(vec2(1.),floor(vec2(m/2.89,site.w/3.43)));
  spec=vec4(style,position.y+.5,site.w);
  vec4 mvPosition=viewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  #ifdef USE_FOG
    vFogDepth=length(mvPosition.xyz)*1.03;
  #endif
}`;
const fragment=`
#include <fog_pars_fragment>
varying vec3 world,vNormal;
varying vec4 spec;
varying vec2 panel,spanMetres,side;
uniform sampler2D occlusion;
${globals}
// Antialiased folded metal, mullions and expansion joints in local metres.
float seam(float distanceM,float spacing,float thickness){
  float footprint=max(fwidth(distanceM),.01);
  float d=abs(fract(distanceM/spacing+.5)-.5)*spacing;
  return (1.-smoothstep(thickness,thickness+footprint,d))*thickness/(thickness+.45*footprint);
}
void main(){
  float kind=abs(spec.x),seed=spec.y,top=(1.-spec.z)*spec.w;
  vec3 toEye=cameraPosition-world;
  float d=length(toEye);
  vec3 n=normalize(vNormal);
  vec3 reflection=reflect(-normalize(toEye),n);
  float shadowHeight=texture2D(occlusion,(world.xz+n.xz*5.)/24576.+.5).r*510.;
  float light=1.-smoothstep(world.y+2.,world.y+17.,shadowHeight);
  float blush=max(0.,dot(n,sun))*light;
  vec3 col;
  if(kind>4.5){
    // Recessed vents on concrete plant rooms and blue glazed atrium ridges.
    vec2 section=n.y>.5 ? panel : panel*vec2(2.89,3.43);
    float rib=seam(section.x,2.1,.089);
    if(kind>6.5){
      float gilded=step(.47,seed);
      vec3 marble=mix(vec3(.633,.562,.432),vec3(.17,.11,.077),gilded);
      float lightStrip=1.-smoothstep(.08,.25+fwidth(side.x),abs(side.x-.5));
      col=marble*(vec3(.12,.135,.193)+keyLight*(.083+.68*blush));
      col+=mix(vec3(.626,.86,.957),vec3(1.,.467,.091),gilded)*lightStrip*(.22+.38*seed);
    }else if(kind>5.5){
      float bracing=max(rib,seam(section.y,4.2,.106));
      col=mix(vec3(.058,.134,.18),vec3(.226,.322,.366),n.y*.56+.28*seed);
      col*=.41+.36*blush;col+=keyLight*.03*light;
      col=mix(col,vec3(.023,.037,.057),bracing*.88);
      col+=vec3(.44,.231,.066)*(.44+.45*seed)*(1.-n.y);
    }else{
      col=vec3(.343,.356,.35)*incident(n)*(.36+.68*light);
      if(n.y>.5){
        vec2 fan=(fract(section/5.)-.5)*5.;
        float cover=1.-smoothstep(1.33,1.48+fwidth(section.x)*.4,length(fan));
        col*=1.-.71*cover;
      }else col*=.37+.36*rib;
    }
  }else if(n.y>.5){
    vec2 uv=panel/spanMetres;
    vec2 edge=min(panel,spanMetres-panel);
    float margin=min(edge.x,edge.y);
    float patches=texture2D(panes,world.xz*.00029).a;
    float grit=texture2D(panes,world.xz*.0021).a;
    // Weathered sheet metal covers some residential additions. Offices retain
    // pale gravel, concrete, or a darker bitumen waterproofing membrane.
    vec3 finishRoof=mix(vec3(.124,.15,.181),vec3(.45,.435,.394),seed);
    if(kind>1.5&&seed<.38){
      finishRoof=seed>.20?vec3(.078,.204,.27):vec3(.35,.135,.076);
      finishRoof*=1.-.44*seam(panel.x,.79,.062);
    }else{
      float joints=max(seam(panel.x,5.7,.058),seam(panel.y,7.3,.058));
      finishRoof*=1.-.51*joints;
    }
    float sunlit=light;
    if(spec.x<0.){
      // Mirror the footprint of the equipment room below for a contact shadow.
      vec2 box=abs(uv-vec2(.5+(seed-.5)*.44,.5))-vec2(.14+.09*seed,.18);
      sunlit*=smoothstep(.0,4.,length(max(box,0.)*spanMetres));
    }
    col=finishRoof*(vec3(.181,.216,.294)+keyLight*.36*sunlit);
    col*=.67+.42*patches+.25*grit;
    col*=.71+.29*smoothstep(.21,2.,margin);
    float lip=1.-smoothstep(.23,.45+fwidth(margin),margin);
    col+=vec3(.13,.108,.089)*lip*(.43+.7*light);
  }else{
    // Taipei cladding varies by parcel: terracotta or cream tile, anodised
    // bronze, petrol glass, or the pale stone ribs of office towers. The
    // near-vertical reflections carry the dusk horizon across several floors.
    float height=spec.z*spec.w;
    float crown=step(3.5,kind);
    float glazingType=fract(seed*13.289);
    vec2 grid=panel+floor(seed*vec2(43.,79.));
    vec4 office=texture2D(panes,grid*(1./32.));
    float direction=dot(n,vec3(.72,0.,.68));
    float azimuth=reflection.x*.82-reflection.z*.46;
    float warm=pow(max(0.,dot(reflection,sun)),9.);
    float skyView=smoothstep(.0,.78,spec.z);
    float reflectedCloud=texture2D(panes,reflection.xy*.009+reflection.zy*.011).a;
    float horizonLine=smoothstep(-.35,.064,reflection.y+.27*skyView-.17*reflectedCloud);
    float sheen=1.-abs(dot(n,normalize(toEye)));
    vec3 glassTint=mix(vec3(.037,.11,.127),vec3(.078,.088,.15),glazingType);
    if(glazingType>.72)glassTint=vec3(.18,.103,.074);
    if(seed<.2)glassTint=vec3(.089,.152,.207);
    vec3 skylineColor=mix(glassTint*.19,glassTint*(.48+.83*reflectedCloud),horizonLine);
    skylineColor+=keyLight*(warm*(.13+.59*light)+.13*blush);
    skylineColor+=vec3(.23,.076,.042)*horizonLine*max(.0,.54-abs(azimuth));
    vec3 glass=skylineColor*(.86+sheen*sheen*.69)*(.21+.86*office.b);
    float facing=.88+.19*direction;
    vec3 stone=mix(vec3(.284,.201,.162),vec3(.721,.637,.511),glazingType);
    if(seed<.24)stone=vec3(.647,.709,.73);
    if(seed>.82)stone=vec3(.29,.094,.061);
    vec3 facade=stone*(vec3(.119,.136,.182)+keyLight*(.036+.68*blush)) * facing;
    vec3 lamp=mix(vec3(1.,.483,.149),vec3(1.,.798,.563),glazingType);
    vec3 glow=office.r*lamp+office.g*vec3(.44,.72,1.);
    float led=fract(seed*21.47);
    float brightness=.17+1.29*led;
    vec2 halfCell=abs(fract(grid)-.5);
    vec2 aa=min(vec2(.44),max(vec2(.012),fwidth(grid)*.48));
    float slab=seam(grid.y,1.,.12);
    float blade=seam(grid.x,2.,.11);
    float facingEdge=min(side.x,1.-side.x)*side.y;
    float edge=1.-smoothstep(.23,.78+fwidth(facingEdge),facingEdge);
    if(kind<1.5||crown>.0){
      // Glazed offices. Some use continuous band windows, others have
      // vertical stone mullions, broad metal piers or bronze corner spines.
      float rib=seam(grid.x,glazingType<.29?3.:5.,.27);
      float spandrel=glazingType>.62?.88:.41;
      float trim=min(1.,slab*spandrel+blade*.51+rib*step(.41,glazingType)+.83*edge);
      vec3 metal=mix(facade*.31,facade*1.4,step(.35,led));
      col=mix(glass+glow*brightness,metal,trim);
      col*=1.-.35*seam(grid.y,6.,.31);
      float recessed=(1.-smoothstep(.12,.42+.3*aa.x,abs(side.x-.5)*side.y));
      col+=recessed*step(.71,led)*vec3(.25,.22,.147);
      if(crown>.5)col*=.61;
    }else{
      // Apartment tile and continuous balconies over shopfronts. Window
      // recesses cast a narrow shadow beneath each projecting sill.
      vec2 pane=1.-smoothstep(vec2(.32,.243)-aa,vec2(.41,.302)+aa,halfCell);
      float balcony=step(2.5,kind);
      float opening=pane.y*mix(pane.x,1.-blade*.48,balcony);
      col=mix(facade,glass*.76+glow*brightness*.98,opening);
      col*=1.-.48*blade;
      col*=1.-.46*seam(grid.y+.218,1.,.086);
      col=mix(col,facade*1.54,slab*balcony);
      col=mix(col,facade*.51,edge);
    }
    col*=mix(vec3(.52,.57,.72),vec3(1.),light*.56+.44*skyView);
    col*=.73+.27*smoothstep(0.,10.,height);
    vec3 accent=led<.25?vec3(.104,.673,.79):led<.48?vec3(.914,.241,.129):
                 led<.8?vec3(1.,.574,.215):vec3(.648,.772,.989);
    // Recessed shopping arcade, fascia above the doors and rooftop cornice.
    float stores=(1.-crown)*(1.-smoothstep(3.4,4.23,height));
    float awning=1.-smoothstep(.24,.53+fwidth(height)*.36,abs(height-4.5));
    col+=stores*lamp*(.098+office.b*.35+office.r*.77);
    col+=accent*awning*(.26+.59*glazingType)*(1.-blade);
    float border=1.-smoothstep(.66,1.24+fwidth(top)*.19,top);
    float high=smoothstep(29.,89.,spec.w);
    col+=accent*border*(.14+high*.94+1.23*crown);
    col+=accent*edge*high*step(.42,led)*.53;
  }
  col=mix(col,vec3(.193,.167,.187),smoothstep(510.,6090.,d)*.31);
  gl_FragColor=vec4(col,1.);
  ${finish}
}`;

// Distant blocks use the surveyed rotation and massing. Subpixel window
// detail collapses to filtered panes and a broad illuminated parapet band.
const distantFragment=`
#include <fog_pars_fragment>
varying vec3 world,vNormal;
varying vec4 spec;
varying vec2 panel;
${globals}
void main(){
  float seed=spec.y;
  float hue=fract(seed*13.289);
  float led=fract(seed*21.47);
  vec3 n=normalize(vNormal);
  float sunward=max(0.,dot(sun,n));
  float glass=1.-step(1.5,abs(spec.x));
  vec3 tint=mix(vec3(.074,.047,.042),vec3(.158,.15,.147),hue);
  tint=mix(tint,vec3(.042,.062,.084),glass);
  vec3 color=tint*(.54+.47*spec.z+.22*n.y)+sunward*keyLight*.22;
  if(n.y<.5){
    vec4 office=texture2D(panes,(panel+floor(seed*vec2(43.,79.)))/32.);
    vec3 glow=office.r*vec3(1.,.656,.29)+office.g*vec3(.57,.756,1.);
    color+=glow*(.29+1.03*led);
    float top=(1.-spec.z)*spec.w;
    float rim=(1.-smoothstep(.79,2.76,top))*smoothstep(28.,83.,spec.w);
    color+=mix(vec3(.91,.344,.103),vec3(.21,.617,.942),step(.67,led))*rim;
  }
  gl_FragColor=vec4(color,1.);
  ${finish}
}`;

const tileEdge=768;
export async function mappedBlocks(ctx){
  const {mat,field,quality,root,collision,yieldIfBusy}=ctx;
  const {records,count}=field;
  const tiles=new Map();
  const geometry=new T.BoxGeometry(1,1,1);
  // Every parcel is rooted below grade and each roof unit rests on a deck.
  // Do not send the hidden underside of each instance to the rasterizer.
  geometry.setIndex(new T.BufferAttribute(geometry.index.array.filter(
    i=>geometry.attributes.normal.getY(i)>-.5),1));
  const material=mat.shader('Street-fronts · Taipei',vertex,fragment,{
    uniforms:{occlusion:{value:ctx.horizon.texture}}});
  const distanceMaterial=mat.shader('Taipei · distant skyline',vertex,distantFragment);
  const low=quality==='low';
  const factor=low?.86:quality==='high'?1.13:1;
  // Keep the ranked layers continuous across block edges. Large offices
  // remain out to the foothills while small homes fill nearby street rows.
  const thresholds=[60,43,34,27,22,17,12,0];
  const ranges=[9750,7100,5300,3700,2850,1940,1250,640];
  function add(x,y,z,w,d,h,c,s,kind,phase,rank){
    const a=Math.floor(x/tileEdge),b=Math.floor(z/tileEdge),key=a+b*64;
    let tile=tiles.get(key);
    if(!tile){
      tile={x:(a+.5)*tileEdge,z:(b+.5)*tileEdge,min:y-h*.5,max:y+h*.5,groups:thresholds.map(()=>[])};
      tiles.set(key,tile);
    }
    tile.min=Math.min(tile.min,y-h*.5);
    tile.max=Math.max(tile.max,y+h*.5);
    const detail=thresholds.findIndex(v=>rank>=v);
    tile.groups[detail].push(x,y,z,h,w,d,c,s,kind,phase);
  }
  let num=0;
  for(let i=0;i<count;i++){
    if(i%3072===0)await yieldIfBusy();
    const p=i*14,x=records.getInt16(p,true)*.5,z=records.getInt16(p+2,true)*.5;
    const w=records.getUint16(p+4,true)*.25,d=records.getUint16(p+6,true)*.25;
    const a=records.getUint16(p+8,true)*Math.PI/65535,h=records.getUint16(p+10,true)*.25;
    const family=records.getUint8(p+12),flag=records.getUint8(p+13);
    const base=field.ground(x,z);
    if(base<1.4||!field.land(x,z))continue;
    const c=Math.cos(a),s=Math.sin(a);
    const v=hash(Math.round(x*2),Math.round(z*2),ctx.seed);
    const fractSeed=hash(i,37,ctx.seed);
    const kind=family===1||h>76?1:family===2?2:family>=3?3:1+Math.floor(fractSeed*2.99);
    const section=Math.min(base-.1,base>7?Math.min(w,d)*.20+2:.97);
    const rank=h*.82+Math.min(24,Math.sqrt(w*d)*.28)+v*7;
    ctx.horizon.footprint(x,z,w,d,c,s,base+h);
    const broad=w*d>2100&&Math.min(w,d)>22;
    const crown=!(flag&4)&&h>6&&Math.min(w,d)>9&&
      (broad||h>52||(w*d>(low?580:300)&&v>.42));
    // Reserve part of the measured volume for the penthouse. Plant and
    // clerestories are LOD instances, not new obstacles above the survey.
    const roof=crown?Math.min(5.7,h*.185,1.55+.034*h):0;
    const height=h+section-roof;
    // Inset tower shafts above a street-facing podium, with split crowns,
    // external stone spines and roof terraces. Every component is within
    // the source box, so turning by a tower never finds a new obstacle.
    const stepped=h>52&&Math.min(w,d)>16&&!(flag&4);
    let W=w,D=d;
    if(stepped){
      const podium=Math.min(24,Math.max(8,Math.floor(h*(.16+.12*v)/3.5)*3.5));
      const cap=Math.min(h*.17,7+v*21);
      const shaft=height-podium-cap;
      const sw=w*(.84+.123*v),sd=d*(.81+.152*fractSeed);
      const wall=base-section+podium;
      add(x,base-section+.5*podium,z,w,d,podium,c,s,3,fractSeed,rank);
      add(x,wall+shaft*.5,z,sw,sd,shaft,c,s,kind,v,rank);
      W=sw*(.74+.19*fractSeed);D=sd*(.65+.28*v);
      add(x,wall+shaft+cap*.5,z,W,D,cap,c,s,4,v,rank);
      if(h>95||w*d>1550){
        // Twin service cores flanking, or narrow projecting fins at each bay.
        const split=v>.47;
        const depth=(d-sd)*.46;
        const width=split?sw*.121:Math.min(2.74,sw*.065);
        const rise=split?shaft+.27*cap:shaft;
        for(const sign of [-1,1])for(const face of [-1,1]){
          const along=sign*sw*(split?.327:.404);
          const across=face*(sd*.5+depth*.5);
          add(x+c*along-s*across,wall+rise*.5,z+s*along+c*across,
            width,depth,rise,c,s,7,v,Math.min(rank,28));
        }
      }
    }else{
      add(x,base-section+.5*height,z,w,d,height,c,s,crown?-kind:kind,v,rank);
    }
    if(crown){
      const rooms=h>85||broad?Math.min(47,rank):1;
      const dx=(v-.5)*W*.44;
      add(x+c*dx,base+h-.5*roof,z+s*dx,W*(.28+.18*v),D*.36,roof,c,s,5,v,rooms);
      if(broad){
        // Rows of northlights on halls, twin service galleries on office towers.
        const hall=W*D>5500&&h<65;
        const bays=hall?3:1;
        const breadth=W*(hall?.209:.49);
        for(let j=0;j<bays;j++)for(const side of [-1,1]){
          const along=W*(j-(bays-1)*.5)*.264;
          const across=side*D*.331;
          const rise=roof*(hall?.81:.6);
          add(x+c*along-s*across,base+h-roof+.5*rise,z+s*along+c*across,
            breadth,D*(hall?.2:.133),rise,c,s,hall||v<.49?6:5,v,Math.min(29,rank));
        }
      }else if(!low&&w*d>750){
        const bank=W*(v<.5?.315:-.315);
        const rise=roof*.53;
        add(x+c*bank,base+h-roof+.5*rise,z+s*bank,W*.135,D*.56,rise,c,s,5,v,1);
      }
    }
    // An upper mechanical floor never exceeds the declared roof.
    collision.box(x,base-section,z,w,d,base+h,-a);
    num++;
  }
  let groupId=0;
  const active=[];
  for(const tile of tiles.values()){
    if(!(groupId++%46))await yieldIfBusy();
    const packed=new Float32Array(tile.groups.reduce((n,g)=>n+g.length,0));
    const counts=[];
    let offset=0;
    for(const group of tile.groups){
      packed.set(group,offset);
      offset+=group.length;
      counts.push(offset/10);
    }
    delete tile.groups;
    const g=new T.InstancedBufferGeometry();
    g.setIndex(geometry.index);
    for(const name of ['position','normal','uv'])g.setAttribute(name,geometry.getAttribute(name));
    const buffer=new T.InstancedInterleavedBuffer(packed,10);
    g.setAttribute('site',new T.InterleavedBufferAttribute(buffer,4,0));
    g.setAttribute('span',new T.InterleavedBufferAttribute(buffer,4,4));
    g.setAttribute('style',new T.InterleavedBufferAttribute(buffer,2,8));
    g.boundingSphere=new T.Sphere(new T.Vector3(tile.x,(tile.min+tile.max)*.5,tile.z),
      Math.hypot(tileEdge*.708+115,.52*(tile.max-tile.min)));
    const mesh=new T.Mesh(g,material);
    mesh.matrixAutoUpdate=false;mesh.visible=false;mesh.name='City · street block';
    root.add(mesh);
    active.push({...tile,mesh,counts});
  }
  let lastX=Infinity,lastZ=Infinity;
  return {num,update(x,z){
    if((x-lastX)**2+(z-lastZ)**2<70**2)return;
    lastX=x;lastZ=z;
    for(const tile of active){
      const {mesh,counts}=tile;
      const d=(Math.hypot(x-tile.x,z-tile.z)-tileEdge*.707)/factor;
      let level=ranges.length-1;
      while(level>=0 && d>=ranges[level])level--;
      const visible=level>=0?counts[level]:0;
      mesh.material=d>(low?1010:1460)?distanceMaterial:material;
      mesh.visible=visible>0;
      mesh.geometry.instanceCount=visible;
    }
  },dispose(){
    // A material not currently selected on any tile would otherwise escape
    // the city's final traversal. Detach these tiles and release both once.
    for(const tile of active){
      tile.mesh.removeFromParent();
      tile.mesh.geometry.dispose();
    }
    geometry.dispose();material.dispose();distanceMaterial.dispose();
    active.length=0;tiles.clear();
  }};
}
