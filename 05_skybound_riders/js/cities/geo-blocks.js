import * as T from '../../vendor/three/three.module.js';
import {hash} from './profiles.js?v=r54-world';
import {globals,finish} from './materials.js?v=r54-world';
import {boxFaces} from './box-faces.js?v=r55-flight';
import {pitchRoof,roofEquipment,plantWall,lowDeck} from './roof-elements.js?v=r55-flight';
import {streetBays,bayFinish} from './urban-bays.js?v=r55-flight';

// Windows follow the local street bearing. The same rotated footprints are
// registered with the collision system, independently of render distance.
const fogScale=1.03;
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
  // The roof always faces up, including the reflection pass. Undersides
  // are embedded in the ground or in the floor directly below them.
  float flip=dot(cameraPosition.xz-site.xz,rotation*normal.xz)<0.?-1.:1.;
  v.xy=rotation*(v.xy*flip);
  world=site.xyz+v.xzy;
  vec2 normalPlane=rotation*(normal.xz*flip);
  vNormal=vec3(normalPlane.x,normal.y,normalPlane.y);
  ${pitchRoof}
  float m=abs(normal.x)>.1?span.y:span.x;
  spanMetres=span.xy;
  side=vec2(uv.x,m);
  panel=normal.y>.1?uv*span.xy:uv*max(vec2(1.),floor(vec2(m/2.89,site.w/3.43)));
  spec=vec4(style,position.y+.5,site.w);
  vec4 mvPosition=viewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  #ifdef USE_FOG
    vFogDepth=length(mvPosition.xyz)*${fogScale};
  #endif
}`;
// Use the same air column in both distance bands. The mirrored water
// camera supplies its own eye, so the sun path stays aligned in reflections.
const sunset=`
float sunLobe(float alignment){
  float h=max(0.,alignment);
  h*=h; h*=h;
  return h*h;
}
vec3 basinAir(vec3 radiance,float metres,float forwardSun){
  // Amber stays in the light shafts. A violet toe in deep shade keeps
  // separate rows of buildings readable through the backlit air.
  float scatter=smoothstep(590.,5430.,metres);
  vec3 air=mix(vec3(.119,.101,.191),vec3(.66,.252,.123),forwardSun);
  #ifdef SHANGHAI
    air=mix(vec3(.023,.027,.077),vec3(.082,.035,.127),forwardSun);
    return mix(radiance,air,scatter*(.53+.18*forwardSun));
  #elif defined(TOKYO)
    air=mix(vec3(.258,.37,.54),vec3(.68,.58,.466),forwardSun);
    return mix(radiance,air,scatter*(.39+.18*forwardSun));
  #else
    return mix(radiance,air,scatter*(.22+.218*forwardSun));
  #endif
}
`;
const fragment=`
#include <fog_pars_fragment>
varying vec3 world,vNormal;
varying vec4 spec;
varying vec2 panel,spanMetres,side;
uniform sampler2D occlusion,bays;
${globals}
${sunset}
// Antialiased folded metal, mullions and expansion joints in local metres.
float seam(float distanceM,float spacing,float thickness){
  float footprint=max(fwidth(distanceM),.01);
  float d=abs(fract(distanceM/spacing+.5)-.5)*spacing;
  return (1.-smoothstep(thickness,thickness+footprint,d))*thickness/(thickness+.45*footprint);
}
void main(){
  float kind=abs(spec.x),seed=spec.y,top=(1.-spec.z)*spec.w;
  // Box normals are unit length and constant across each rotated face.
  vec3 n=vNormal;
  vec3 ray=world-cameraPosition;
  float d=length(ray);
  ray/=max(.001,d);
  float forwardSun=sunLobe(dot(ray,sun));
  vec3 reflection=reflect(ray,n);
  float glint=sunLobe(dot(reflection,sun));
  float shadowHeight=texture2D(occlusion,(world.xz+n.xz*5.)/SURVEY_SPAN+.5).r*510.;
  float light=1.-smoothstep(world.y+2.,world.y+17.,shadowHeight);
  float blush=max(0.,dot(n,sun))*light;
  vec3 col;
  if(kind>4.5){
    // Recessed vents on concrete plant rooms and blue glazed atrium ridges.
    if(kind>6.5){
      float gilded=step(.47,seed);
      vec3 marble=mix(vec3(.633,.562,.432),vec3(.17,.11,.077),gilded);
      float lightStrip=1.-smoothstep(.08,.25+fwidth(side.x),abs(side.x-.5));
      col=marble*(vec3(.12,.135,.193)+keyLight*(.083+.68*blush));
      col+=mix(vec3(.626,.86,.957),vec3(1.,.467,.091),gilded)*lightStrip*(.22+.38*seed);
    }else if(n.y>.5){
      ${roofEquipment}
    }else{
      ${plantWall}
    }
  }else if(n.y>.5){
    vec2 uv=panel/spanMetres;
    vec2 edge=min(panel,spanMetres-panel);
    float margin=min(edge.x,edge.y);
    float patches=texture2D(panes,world.xz*.00029).a;
    float grit=texture2D(panes,world.xz*.0021).a;
    // Weathered sheet metal covers some residential additions. Offices retain
    // pale gravel, concrete, or a darker bitumen waterproofing membrane.
    vec3 finishRoof=mix(vec3(.092,.139,.181),vec3(.427,.398,.35),seed);
    if(seed>.61&&kind>1.5)finishRoof*=vec3(.61,.83,1.02);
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
    // Low sun catches the metal ridge caps, broken by the existing
    // weather mask. Roof equipment still cuts its own contact shadow.
    col=finishRoof*(vec3(.126,.16,.217)+vec3(.46,.246,.101)*sunlit);
    col+=vec3(1.,.498,.165)*glint*sunlit*(.026+.21*seed*seed);
    // Inset service courts or glazed solar racks subdivide broad decks.
    // Their drainage grooves, shared shadow and frame resolve before the
    // panes do. The rack stays clear of the central mechanical penthouse.
    vec2 bay=abs(uv-vec2(.48,.215))*spanMetres;
    vec2 ext=spanMetres*vec2(.313,.097);
    float court=1.-smoothstep(-.2,.42+fwidth(margin),max(bay.x-ext.x,bay.y-ext.y));
    court*=step(19.,min(spanMetres.x,spanMetres.y))*step(.31,fract(seed*41.2));
    float racks=max(seam(panel.x,2.24,.074),seam(panel.y,4.19,.123));
    vec3 collector=mix(vec3(.027,.052,.096),vec3(.149,.191,.256),racks);
    col=mix(col,collector*(.37+sunlit*(.72+glint)),court);
    col*=.54+.62*patches+.3*grit;
    col*=.71+.29*smoothstep(.21,2.,margin);
    float lip=1.-smoothstep(.23,.45+fwidth(margin),margin);
    col+=vec3(.27,.139,.065)*lip*(.095+sunlit*(.52+glint));
    ${lowDeck}
  }else{
    // Taipei cladding varies by parcel: terracotta or cream tile, anodised
    // bronze, petrol glass, or the pale stone ribs of office towers. The
    // near-vertical reflections carry the dusk horizon across several floors.
    float height=spec.z*spec.w;
    float crown=step(3.5,kind);
    float glazingType=fract(seed*13.289);
    vec2 grid=panel+floor(seed*vec2(43.,79.));
    // A window's metalwork stays on the registered facade. Its interior
    // lies behind the pane, with a larger offset on recessed balconies.
    vec2 bayDx=dFdx(grid),bayDy=dFdy(grid);
    vec2 along=vec2(dot(ray.xz,vec2(n.z,-n.x)),ray.y);
    float reveal=mix(.092,.234,step(1.5,kind))*(1.-smoothstep(112.,510.,d));
    vec2 room=grid+along*(reveal/max(.29,-dot(ray,n)));
    vec4 office=texture2D(panes,room*(1./32.));
    float direction=dot(n,vec3(.72,0.,.68));
    float skyView=smoothstep(.0,.78,spec.z);
    float reflectedCloud=texture2D(panes,reflection.xy*.009+reflection.zy*.011).a;
    float horizonLine=smoothstep(-.35,.064,reflection.y+.27*skyView-.17*reflectedCloud);
    float sheen=1.-abs(dot(n,ray));
    vec3 glassTint=mix(vec3(.015,.108,.139),vec3(.054,.073,.186),glazingType);
    if(glazingType>.72)glassTint=vec3(.218,.081,.046);
    if(seed<.2)glassTint=vec3(.054,.162,.246);
    vec3 skylineColor=mix(glassTint*.19,glassTint*(.48+.83*reflectedCloud),horizonLine);
    // Amber grazing reflections and a tighter solar glint. The pane
    // atlas below supplies blinds and shutters without extra samples.
    skylineColor+=vec3(1.,.404,.109)*(glint*(.16+light*(.65+1.56*glint))+.19*blush);
    skylineColor+=vec3(.244,.087,.052)*horizonLine*forwardSun*sheen;
    vec3 glass=skylineColor*(.86+sheen*sheen*.69)*(.21+.86*office.b);
    #ifdef SHANGHAI
      glass=glass*vec3(.58,.63,1.14)+vec3(.002,.003,.022)*skyView;
      glass+=vec3(.018,.037,.12)*glint*skyView*reflectedCloud;
    #elif defined(TOKYO)
      glass=glass*vec3(.98,1.37,1.7)+vec3(.112,.152,.215)*skyView*(.3+.6*reflectedCloud);
    #endif
    float facing=.88+.19*direction;
    vec3 stone=mix(vec3(.326,.176,.125),vec3(.759,.597,.428),glazingType);
    if(seed<.24)stone=vec3(.498,.63,.762);
    if(seed>.82)stone=vec3(.381,.093,.049);
    vec3 facade=stone*(vec3(.106,.124,.205)+vec3(1.,.469,.172)*(.025+.94*blush))*facing;
    vec3 lamp=mix(vec3(1.,.324,.066),vec3(1.,.642,.276),glazingType);
    vec3 glow=office.r*lamp+office.g*vec3(.254,.657,1.);
    float led=fract(seed*21.47);
    float brightness=.14+1.76*led*led;
    #ifdef SHANGHAI
      // Contrasting offices and cool riverfront façades, using the same
      // window atlas so the thermal budget is independent of city time.
      facade*=vec3(.22,.31,.69);
      lamp=mix(vec3(.171,.428,1.12),vec3(1.,.54,.164),step(.57,glazingType));
      glow=office.r*lamp+office.g*vec3(.42,.69,1.13);
      brightness*=1.24;
    #elif defined(TOKYO)
      float porcelain=.54+.27*seed;
      vec3 ceramic=mix(vec3(.41,.379,.348),vec3(.679,.702,.721),glazingType);
      facade=mix(facade,ceramic*(.267+.474*blush+.12*light),porcelain);
      glow*=.12;
    #endif
    float facingEdge=min(side.x,1.-side.x)*side.y;
    float edge=1.-smoothstep(.23,.78+fwidth(facingEdge),facingEdge);
    vec3 accent=led<.25?vec3(.104,.673,.79):led<.48?vec3(.914,.241,.129):
                 led<.8?vec3(1.,.574,.215):vec3(.648,.772,.989);
    // Evaluate the architectural atlas alone in the near field; the
    // middle-distance finish is only needed during a filtered hand-off.
    float edgeDetail=1.-smoothstep(.27,.75,max(abs(bayDx.x),abs(bayDy.y)));
    float bayRange=(1.-smoothstep(112.,490.,d))*edgeDetail;
    col=vec3(0.);
    if(bayRange<1.){
      vec2 halfCell=abs(fract(grid)-.5);
      vec2 aa=min(vec2(.44),max(vec2(.012),fwidth(grid)*.48));
      float slab=seam(grid.y,1.,.12);
      float blade=seam(grid.x,2.,.11);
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
      col*=mix(vec3(.42,.52,.76),vec3(1.),light*.56+.44*skyView);
      col*=.73+.27*smoothstep(0.,10.,height);
      // Recessed shopping arcade, fascia above the doors and rooftop cornice.
      float stores=(1.-crown)*(1.-smoothstep(3.4,4.23,height));
      float awning=1.-smoothstep(.24,.53+fwidth(height)*.36,abs(height-4.5));
      col+=stores*lamp*(.098+office.b*.35+office.r*.77);
      col+=accent*awning*(.26+.59*glazingType)*(1.-blade);
    }
    ${bayFinish}
    float border=1.-smoothstep(.66,1.24+fwidth(top)*.19,top);
    float high=smoothstep(29.,89.,spec.w);
    col+=accent*border*(.024+high*.46+.42*crown)*(.35+.65*led);
    col+=vec3(1.,.395,.086)*border*light*(.09+.56*forwardSun)*skyView;
    col+=accent*edge*high*step(.55,led)*.29;
    #ifdef SHANGHAI
      col*=mix(vec3(.46,.591,.93),vec3(.81,.88,1.),smoothstep(34.,145.,spec.w));
      col+=accent*edge*high*step(.69,led)*.32;
    #endif
  }
  #ifdef TOKYO
    if(n.y>.5)col=col*vec3(1.29,1.51,1.68)+vec3(.108,.121,.137)*light;
  #elif defined(SHANGHAI)
    if(n.y>.5)col=col*vec3(.13,.22,.58)+vec3(.007,.018,.072)*seed;
  #endif
  gl_FragColor=vec4(basinAir(col,d,forwardSun),1.);
  ${finish}
}`;

// Distant blocks use the surveyed rotation and massing. Subpixel window
// detail collapses to filtered panes and a broad illuminated parapet band.
const distantFragment=`
#include <fog_pars_fragment>
varying vec3 world,vNormal;
varying vec4 spec;
varying vec2 panel;
uniform sampler2D occlusion;
${globals}
${sunset}
void main(){
  float seed=spec.y;
  float hue=fract(seed*13.289);
  float led=fract(seed*21.47);
  vec3 n=vNormal;
  vec3 ray=world-cameraPosition;
  // At this distance the interpolated radial fog depth is sufficient.
  // Reuse it instead of taking a second length per fragment.
  #ifdef USE_FOG
    float d=vFogDepth*(1./${fogScale});
  #else
    float d=length(ray);
  #endif
  float forwardSun=sunLobe(dot(ray,sun)/max(.001,d));
  float sunward=max(0.,dot(sun,n));
  float glass=1.-step(1.5,abs(spec.x));
  vec3 tint=mix(vec3(.082,.036,.028),vec3(.147,.124,.137),hue);
  tint=mix(tint,vec3(.023,.058,.107),glass);
  // Reuse the rooftop horizon for the skyline. At several km the windows
  // are smaller than a pixel but lit ridgelines and long shadows still read.
  float horizonHeight=texture2D(occlusion,(world.xz+n.xz*7.)/SURVEY_SPAN+.5).r*510.;
  float sunlit=1.-smoothstep(world.y+2.,world.y+14.,horizonHeight);
  float upper=smoothstep(12.,112.,world.y);
  float edgeLight=max(0.,dot(n,vec3(.823,0.,-.568)));
  vec3 color=tint*(.19+.29*spec.z+.26*upper+.23*edgeLight);
  color*=vec3(.7,.83,1.17);
  color+=vec3(1.,.45,.143)*sunlit*(sunward*(.093+.31*spec.z)+n.y*(.044+.28*forwardSun*seed));
  color+=vec3(.024,.033,.059)*upper*glass;
  if(n.y<.5){
    vec4 office=texture2D(panes,(panel+floor(seed*vec2(43.,79.)))/32.);
    vec3 glow=office.r*vec3(1.,.449,.136)+office.g*vec3(.286,.647,1.);
    color+=glow*(.058+1.28*led*led)*(.49+.51*upper);
    // Keep large-scale spandrel rhythm and daylight on folded glass
    // into the skyline. Stop resolving narrow strips before they alias.
    float group=abs(fract(panel.y*.2+.5)-.5);
    float detail=1.-smoothstep(.6,2.81,fwidth(panel.y));
    float band=(1.-smoothstep(.024,.115,group))*detail;
    color*=1.-band*.31;
    color+=vec3(.031,.053,.089)*glass*spec.z*spec.z*office.b;
    float top=(1.-spec.z)*spec.w;
    float rim=(1.-smoothstep(.79,2.76,top))*smoothstep(28.,83.,spec.w);
    color+=mix(vec3(.91,.344,.103),vec3(.21,.617,.942),step(.67,led))*rim;
  }
  #ifdef TOKYO
    vec3 pearl=mix(vec3(.224,.282,.337),vec3(.413,.399,.372),hue);
    pearl*=.48+.53*sunward+.16*seed+.21*spec.z;
    color=mix(color,pearl,.31+.28*sunlit);
    color+=vec3(.11,.057,.028)*sunward*sunlit*spec.z;
  #elif defined(SHANGHAI)
    color*=mix(vec3(.48,.71,1.25),vec3(.202,.282,.708),n.y);
  #endif
  gl_FragColor=vec4(basinAir(color,d,forwardSun),1.);
  ${finish}
  #if defined(USE_FOG) && defined(TAIPEI)
    // Distant towers sit in the same sunset as the basin. Blend along
    // horizontal distance, so a straight dive retains the roof contrast.
    if(d>3650.){
      float path2=dot(ray.xz,ray.xz);
      float az=dot(ray.xz,sun.xz)*inversesqrt(max(1.,path2));
      float rayLight=smoothstep(.31,1.,az);
      float haze=smoothstep(3650.*3650.,8300.*8300.,path2);
      vec3 basin=fogColor*mix(vec3(.904,.909,1.03),vec3(1.71,1.468,1.202),rayLight);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,basin,haze*(.84-.08*spec.z));
    }
  #elif defined(USE_FOG) && defined(SHANGHAI)
    // Tie the farthest tower bases to the night haze instead of a
    // uniform bright square against the dim alluvial plain.
    float haze=smoothstep(3680.,7910.,d);
    vec3 basin=fogColor*vec3(.69,.65,.81);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,basin,haze*(.93-.12*spec.z));
  #endif
}`;

const tileEdge=768;
// A street tile is 768 m wide. In the tile directly below the player,
// far walls often fill pixels that a nearby apartment will cover. Submit
// the closest blocks first. Stable 16 m bands keep adjoining parts in
// survey order. Reuse one staging array, only on the 70 m LOD transition.
function streetOrder(){
  const counts=new Uint32Array(Math.ceil(tileEdge*Math.SQRT2/16)+1);
  let keys=new Uint8Array(0),data=new Float32Array(0),view=null;
  function near(a,x,z){
    if(a.length>data.length){
      const n=Math.ceil(a.length/2560)*256;
      data=new Float32Array(n*10);keys=new Uint8Array(n);
    }
    if(view?.length!==a.length)view=data.subarray(0,a.length);
    counts.fill(0);
    for(let i=0,k=0;i<a.length;i+=10,k++){
      const dx=a[i]-x,dz=a[i+2]-z;
      const r=Math.floor(Math.sqrt(dx*dx+dz*dz)/16);
      keys[k]=r;counts[r]+=10;
    }
    for(let k=0,j=0;k<counts.length;k++){
      const n=counts[k];counts[k]=j;j+=n;
    }
    for(let i=0,k=0;i<a.length;i+=10,k++){
      const r=keys[k],start=counts[r];
      data[start]=a[i];data[start+1]=a[i+1];data[start+2]=a[i+2];
      data[start+3]=a[i+3];data[start+4]=a[i+4];data[start+5]=a[i+5];
      data[start+6]=a[i+6];data[start+7]=a[i+7];data[start+8]=a[i+8];data[start+9]=a[i+9];
      counts[r]=start+10;
    }
    return view;
  }
  return {near,clear(){view=data=keys=null;}};
}

export async function mappedBlocks(ctx){
  const {mat,field,quality,root,collision,yieldIfBusy}=ctx;
  const {records,count}=field;
  const tiles=new Map();
  const geometry=boxFaces();
  const bays=await streetBays(yieldIfBusy);
  const material=mat.shader('Survey · street-fronts',vertex,fragment,{
    uniforms:{occlusion:{value:ctx.horizon.texture},bays:{value:bays}}});
  const distanceMaterial=mat.shader('Survey · distant skyline',vertex,distantFragment,{
    uniforms:{occlusion:{value:ctx.horizon.texture}}});
  const low=quality==='low';
  const factor=low?.86:quality==='high'?1.13:1;
  // Keep the ranked layers continuous across block edges. Large offices
  // remain out to the foothills while small homes fill nearby street rows.
  // A single stable counting pass groups instances by tile and detail.
  // Staging pages never grow or re-box doubles. Record order is preserved
  // inside each tier, including rooftop additions emitted by a single parcel.
  const register=collision.surveyBoxes?.(count);
  const order=streetOrder();
  let firstTile=null;
  const active=[],pages=[],pageSize=8192,tiers=8;
  let page;
  const ranges=[9750,7100,5300,3700,2850,1940,1250,640];
  const reach=ranges.map(r=>(r*factor+tileEdge*.707)**2);
  const detailed=((low?1010:1460)*factor+tileEdge*.707)**2;
  function add(x,y,z,w,d,h,c,s,kind,phase,rank){
    const a=Math.floor(x/tileEdge),b=Math.floor(z/tileEdge),key=a+b*64;
    let tile=tiles.get(key);
    if(!tile){
      tile={x:(a+.5)*tileEdge,z:(b+.5)*tileEdge,min:y-h*.5,max:y+h*.5,
        index:active.length,counts:new Uint32Array(tiers),rx:0,rz:0,y:0,ry:0,packed:null,records:null};
      tiles.set(key,tile);
      active.push(tile);
    }
    tile.min=Math.min(tile.min,y-h*.5);
    tile.max=Math.max(tile.max,y+h*.5);
    const detail=rank>=27?(rank>=43?(rank>=60?0:1):(rank>=34?2:3)):
      (rank>=17?(rank>=22?4:5):(rank>=12?6:7));
    tile.counts[detail]++;
    if(!page||page.used===pageSize){
      page={data:new Float32Array(pageSize*10),groups:new Uint32Array(pageSize),used:0};
      pages.push(page);
    }
    const j=page.used++,offset=10*j,p=page.data;
    page.groups[j]=tile.index*tiers+detail;
    p[offset]=x;p[offset+1]=y;p[offset+2]=z;p[offset+3]=h;
    p[offset+4]=w;p[offset+5]=d;p[offset+6]=c;p[offset+7]=s;
    p[offset+8]=kind;p[offset+9]=phase;
    // Compute bounds on the actual GPU float values, including roof overhang.
    const ac=Math.abs(p[offset+6]),as=Math.abs(p[offset+7]);
    tile.rx=Math.max(tile.rx,Math.abs(p[offset]-tile.x)+.5*(ac*p[offset+4]+as*p[offset+5]));
    tile.rz=Math.max(tile.rz,Math.abs(p[offset+2]-tile.z)+.5*(as*p[offset+4]+ac*p[offset+5]));
  }
  let num=0;
  for(let i=0;i<count;i++){
    if(i%1536===0)await yieldIfBusy();
    const p=i*14,x=records.getInt16(p,true)*.5,z=records.getInt16(p+2,true)*.5;
    const w=records.getUint16(p+4,true)*.25,d=records.getUint16(p+6,true)*.25;
    const a=records.getUint16(p+8,true)*Math.PI/65535,h=records.getUint16(p+10,true)*.25;
    const family=records.getUint8(p+12),flag=records.getUint8(p+13);
    const base=field.ground(x,z);
    if(base<(ctx.id==='taipei'?1.4:.28)||!field.land(x,z)||ctx.custom?.replaces(x,z,w,d,a,h))continue;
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
    if(register)register(x,base-section,z,w,d,base+h,c,-s);
    else collision.box(x,base-section,z,w,d,base+h,-a);
    num++;
  }
  tiles.clear();
  const offsets=new Uint32Array(active.length*tiers);
  for(const t of active){
    let n=0;
    for(let k=0;k<tiers;k++){
      offsets[t.index*tiers+k]=n*10;
      n+=t.counts[k];
      t.counts[k]=n;
    }
    t.packed=new Float32Array(n*10);
    t.y=(t.min+t.max)*.5;t.ry=(t.max-t.min)*.5;
  }
  for(const {data,groups,used} of pages){
    await yieldIfBusy();
    for(let i=0,j=0;i<used;i++,j+=10){
      const group=groups[i],dst=active[group>>>3].packed,start=offsets[group];
      for(let k=0;k<10;k++)dst[start+k]=data[j+k];
      offsets[group]=start+10;
    }
  }
  pages.length=0;page=null;

  // Keep the original per-tile LOD and material decisions. Stream only the
  // visible records to one reusable draw per shader, never one draw per tile.
  function batch(shader){
    const mesh=new T.Mesh(new T.InstancedBufferGeometry(),shader);
    mesh.matrixAutoUpdate=false;mesh.visible=false;mesh.name='City · street block';
    mesh.frustumCulled=false;
    root.add(mesh);
    return {mesh,capacity:0,tiles:[],size:0};
  }
  const near=batch(material),far=batch(distanceMaterial),batches=[near,far];
  function reserve(b){
    if(b.capacity>=b.size)return;
    b.capacity=2**Math.ceil(Math.log2(Math.max(1024,b.size)));
    const g=new T.InstancedBufferGeometry();
    g.setIndex(geometry.index);
    for(const name of ['position','normal','uv'])g.setAttribute(name,geometry.getAttribute(name));
    const buffer=new T.InstancedInterleavedBuffer(new Float32Array(10*b.capacity),10);
    buffer.setUsage(T.DynamicDrawUsage);
    g.setAttribute('site',new T.InterleavedBufferAttribute(buffer,4,0));
    g.setAttribute('span',new T.InterleavedBufferAttribute(buffer,4,4));
    g.setAttribute('style',new T.InterleavedBufferAttribute(buffer,2,8));
    b.mesh.geometry.dispose();
    b.mesh.geometry=g;
    b.buffer=buffer;
  }
  const frustum=new T.Frustum(),vp=new T.Matrix4(),previous=new T.Matrix4();
  // The water camera reflects the eye, aim and up about y=0. Keeping the
  // more generous half-space per plane admits the entire reflected view too.
  function planeDistance(p,x,y,z){
    const n=p.normal,dy=n.y*y;
    return n.x*x+n.z*z+(low?dy:Math.abs(dy))+p.constant;
  }
  function compact(b,cull){
    reserve(b);
    let end=0;
    const dest=b.buffer?.array;
    const planes=frustum.planes;
    tilesLoop:for(const t of b.tiles){
      let mask=0,first=0,margin=Infinity;
      if(cull)for(let j=0;j<6;j++){
        const p=planes[j],n=p.normal;
        const d=planeDistance(p,t.x,t.y,t.z);
        const extent=Math.abs(n.x)*t.rx+Math.abs(n.z)*t.rz+Math.abs(n.y)*t.ry+1;
        if(d < -extent)continue tilesLoop;
        if(d < extent){
          mask|=1<<j;
          if(d<margin){margin=d;first=j;}
        }
      }
      if(!mask){
        dest.set(t.records,end);end+=t.records.length;
        continue;
      }
      // Only boundary tiles need individual oriented-box/plane tests.
      const a=t.records;
      records:for(let i=0;i<a.length;i+=10){
        const x=a[i],y=a[i+1],z=a[i+2];
        // Start with the plane that cuts furthest into the tile.
        let bits=mask,j=first;
        while(bits){
          const p=planes[j],n=p.normal;
          bits&=~(1<<j);
          j=31-Math.clz32(bits&-bits);
          const dy=n.y*y;
          const d=n.x*x+n.z*z+(low?dy:Math.abs(dy))+p.constant;
          // A centre inside the plane cannot be rejected. The three full
          // side lengths bound any projected half-extent, so a distant
          // outside centre cannot survive. Keep the exact OBB test at the rim.
          if(d>=-1)continue;
          if(d< -a[i+3]-a[i+4]-a[i+5]-1)continue records;
          const c=a[i+6],s=a[i+7];
          const extent=Math.abs(n.x*c+n.z*s)*a[i+4]+Math.abs(n.z*c-n.x*s)*a[i+5]+Math.abs(n.y)*a[i+3];
          if(d < -.5*extent-1)continue records;
        }
        dest[end]=x;dest[end+1]=y;dest[end+2]=z;
        dest[end+3]=a[i+3];dest[end+4]=a[i+4];dest[end+5]=a[i+5];
        dest[end+6]=a[i+6];dest[end+7]=a[i+7];dest[end+8]=a[i+8];dest[end+9]=a[i+9];
        end+=10;
      }
    }
    b.mesh.visible=end>0;
    b.mesh.geometry.instanceCount=end/10;
    if(end){
      b.buffer.clearUpdateRanges();
      b.buffer.addUpdateRange(0,end);
      b.buffer.needsUpdate=true;
    }
  }
  let lastX=Infinity,lastZ=Infinity,hadCamera=false;
  return {num,update(x,z,camera){
    const moved=(x-lastX)**2+(z-lastZ)**2>=70**2;
    if(moved){
      lastX=x;lastZ=z;
      // Release the previous sorted view before reusing its buffer.
      if(firstTile)firstTile.records=firstTile.packed;
      firstTile=null;
      const tx=(Math.floor(x/tileEdge)+.5)*tileEdge,tz=(Math.floor(z/tileEdge)+.5)*tileEdge;
      for(const b of batches){b.tiles.length=0;b.size=0;}
      for(const t of active){
        const d=(x-t.x)**2+(z-t.z)**2;
        // Reject remote tiles first. The eight reach thresholds are
        // descending, so the remaining tier takes three comparisons.
        if(d>=reach[0])continue;
        let level=d<reach[4]?4:0;
        if(d<reach[level+2])level+=2;
        if(d<reach[level+1])level++;
        const count=t.counts[level];
        if(!count)continue;
        const b=d>detailed?far:near;
        if(t.x===tx&&t.z===tz&&count*10===t.packed.length){
          firstTile=t;
          t.records=order.near(t.packed,x,z);
          b.tiles.unshift(t);
        }else{
          if(t.records?.length!==count*10)t.records=t.packed.subarray(0,count*10);
          b.tiles.push(t);
        }
        b.size+=count;
      }
    }
    if(camera){
      camera.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if(!moved&&hadCamera&&previous.equals(vp))return;
      previous.copy(vp);
      frustum.setFromProjectionMatrix(vp);
    }else if(!moved&&!hadCamera)return;
    hadCamera=!!camera;
    for(const b of batches)compact(b,hadCamera);
  },dispose(){
    for(const b of batches){
      b.mesh.removeFromParent();
      b.mesh.geometry.dispose();
      b.tiles.length=0;
    }
    geometry.dispose();material.dispose();distanceMaterial.dispose();bays.dispose();
    firstTile=null;order.clear();active.length=0;
  }};
}
