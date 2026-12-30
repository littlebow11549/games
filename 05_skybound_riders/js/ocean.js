import {horizonLight} from './cities/horizon-light.js?v=r55-flight';
import {cloudCoordinates} from './sky-projection.js?v=r55-flight';
import * as T from '../vendor/three/three.module.js';
import {SKY} from './config.js?v=r55-flight';
import {dryZone} from './wild/sea-view.js?v=r55-flight';

const vertex=`
varying vec3 vWorld;
varying vec4 vClip;
uniform mat4 reflectionVP;
void main(){
 vec4 wp=modelMatrix*vec4(position,1.);
 vWorld=wp.xyz;
 vClip=reflectionVP*wp;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`;
const fragment=`
${cloudCoordinates}
uniform sampler2D surface;
uniform sampler2D mirror;
uniform vec3 sun;
uniform vec3 water;
uniform vec3 sky;
uniform vec3 shine;
uniform float reflective;
uniform float clock;
uniform float haze;
#if defined(TAMSUI) || defined(PELAGIC) || defined(CITY_SURFACE)
uniform sampler2D sunset;
#endif
#ifdef PELAGIC
uniform sampler2D seabed;
#endif
uniform vec4 skim;
uniform vec4 wash;
#ifdef ESTUARY
uniform vec4 spans[2];
uniform vec2 bearings[2];
float bridge(vec4 deck,vec2 axes,vec2 p,float offset){
  vec2 delta=p-deck.xy;
  vec2 q=abs(mat2(axes.x,axes.y,-axes.y,axes.x)*delta-vec2(0.,offset))-deck.zw;
  return (1.-smoothstep(-7.,5.,q.x))*(1.-smoothstep(-1.8,2.6,q.y));
}
#endif
varying vec3 vWorld;
varying vec4 vClip;
#if defined(TAMSUI) || defined(CITY_SURFACE)
${horizonLight}
#endif
void main(){
 vec3 d=vWorld-cameraPosition;
 float dist=length(d);
 vec3 V=normalize(-d);
 vec2 p=vWorld.xz;
 vec2 w=texture2D(surface,p*vec2(.006,.023)+clock*vec2(.004,-.012)).gb-.5;
 vec2 s=texture2D(surface,p*vec2(.001,.003)-clock*.004).gb-.5;
 vec2 b=texture2D(surface,p*vec2(.00012,.00045)+clock*.0007).gb-.5;
 vec2 wave=mix(w,s,smoothstep(15.,112.,dist))*.86+b*.29;
 #ifdef ESTUARY
 // Oblique, short capillary waves cross the longer swell. Their footprint
 // stays in world metres as the camera dives from the tower to the bridge.
 vec2 riff=texture2D(surface,mat2(.018,.031,-.007,.105)*p+clock*vec2(-.006,.042)).gb-.5;
 vec2 curl=texture2D(surface,mat2(.067,-.024,.085,.054)*p+riff*.031-clock*.026).bg-.5;
 float detail=1.-smoothstep(28.,198.,dist);
 wave=wave*.91+(riff*.96+curl*.64)*detail;
 float lee=.0;
 float cover=.0;
 for(int i=0;i<2;i++){
   cover+=bridge(spans[i],bearings[i],p,0.);
   lee+=bridge(spans[i],bearings[i],p,14.);
 }
 #endif
 #ifdef CITY_SURFACE
 // Capillary ripples form fine scales near the camera and merge into
 // longer swells in the distance. Follow the bearing of the coastline.
 vec2 tangent=vec2(.706,.708);
 #ifdef SHANGHAI
   tangent=normalize(vec2(-.13+.8*cos(p.y*.00184),1.));
 #elif defined(TOKYO)
   tangent=vec2(.06,.9982);
 #endif
 vec2 bayUV=mat2(tangent.x,-tangent.y,tangent.y,tangent.x)*p;
 vec2 undulate=texture2D(surface,bayUV*vec2(.0043,.0013)+clock*vec2(.015,.007)).gb-.5;
 vec2 broken=texture2D(surface,bayUV*vec2(.112,.024)+undulate*.17+clock*vec2(.079,-.017)).bg-.5;
 vec2 froth=texture2D(surface,bayUV*vec2(.047,.087)-broken*.05+clock*vec2(.047,-.023)).gb-.5;
 float localMix=1.-smoothstep(60.,420.,dist);
 wave=wave*.74+undulate*.71+localMix*(broken*.76+froth*.51);
 #endif
 #ifdef TAMSUI
 // Wind ripples run obliquely across the ebb. Texture mip levels control
 // the distant roughness while two longer swells break up the horizon.
 vec2 axis=bearings[0];
 mat2 toBridge=mat2(axis.x,axis.y,-axis.y,axis.x);
 vec2 local=toBridge*(p-spans[0].xy);
 float reach=1.-smoothstep(110.,490.,dist);
 vec2 swell=texture2D(surface,local*vec2(.0019,.0068)+vec2(.002,-.012)*clock).gb-.5;
 vec2 chop=texture2D(surface,mat2(.012,-.015,.019,.062)*local+swell*.026+vec2(-.013,.04)*clock).bg-.5;
 vec2 capillary=texture2D(surface,local*vec2(.033,.169)+chop*.021-clock*.057).gb-.5;
 wave=wave*.56+swell*.37+reach*(chop*.65+capillary*.53);
 // Split current at the eight actual pier footprints. Omit the open channel.
 float span=spans[0].z*.2;
 float pierX=abs(mod(local.x+.5*span,span)-.5*span);
 vec2 pierEdge=vec2(pierX,abs(local.y))-vec2(3.5,5.);
 float pierDist=length(max(pierEdge,vec2(0.)));
 float byPiers=step(span*.5,abs(local.x))*step(abs(local.x),span*4.49);
 float eddy=(1.-smoothstep(.05,3.6,pierDist))*byPiers;
 float ring=.5+.5*sin(pierDist*5.3-clock*4.+swell.x*5.);
 wave+=eddy*vec2(ring-.5,.18-ring*.41);
 #endif
 #ifdef PELAGIC
 // Local flow follows the river south to the estuary. Longer offshore
 // swells, white crests and the contact line all use world coordinates.
 vec2 current=mix(vec2(.005,.006),vec2(.0,.014),smoothstep(3800.,7100.,p.y));
 vec2 breaker=texture2D(surface,p*mat2(.0019,.0071,-.0005,.0077)+b*.075+clock*current).gb-.5;
 vec2 foamNoise=texture2D(surface,mat2(.015,.055,-.044,.016)*p+breaker*.029+clock*current*2.7).gb-.5;
 wave=wave*.74+breaker*.87+foamNoise*.86*(1.-smoothstep(65.,520.,dist));
 vec2 soundings=(p+vec2(16384.,13104.))/32768.;
 float waterDepth=max(0.,texture2D(seabed,soundings).r*63.75-8.);
 float outside=max(abs(soundings.x-.5),abs(soundings.y-.5));
 waterDepth=mix(waterDepth,50.,smoothstep(.487,.5,outside));
 // The R8 chart is sampled every 16 m in quarter-metre increments.
 // Interpolate in metres here to avoid stepped foam on low precision
 // filtering hardware. Reuse the four depths for the onshore normal.
 float ebb=.0;
 float surf=.0;
 vec2 bubbles=vec2(.0);
 if(waterDepth<12. && dist<820. && outside<.488){
   vec2 at=soundings*2048.-.5;
   ivec2 cell=ivec2(floor(at));
   vec2 f=fract(at);
   vec4 h=vec4(texelFetch(seabed,cell,0).r,
     texelFetch(seabed,cell+ivec2(1,0),0).r,
     texelFetch(seabed,cell+ivec2(0,1),0).r,
     texelFetch(seabed,cell+ivec2(1),0).r)*63.75-8.;
   vec2 rows=mix(h.xz,h.yw,f.x);
   float weight=(1.-smoothstep(7.,12.,waterDepth))*(1.-smoothstep(419.,820.,dist));
   waterDepth=mix(waterDepth,max(0.,mix(rows.x,rows.y,f.y)),weight);
   vec2 gradient=vec2(mix(h.y-h.x,h.w-h.z,f.y),rows.y-rows.x);
   vec2 shore=-gradient*inversesqrt(max(.042,dot(gradient,gradient)));
   bubbles=texture2D(surface,mat2(.061,.043,-.027,.073)*p+foamNoise*.043-clock*.061).gb-.5;
   // Positive time moves the wave toward decreasing depth. Foam retreats
   // through the same small channels during the trough that follows.
   float phase=waterDepth*3.76+clock*2.48+breaker.x*.91+s.x*2.73;
   surf=(1.-smoothstep(.56,4.2,waterDepth))*weight;
   ebb=sin(phase+foamNoise.g*.7)*surf;
   wave+=shore*ebb*.84+bubbles*surf*.73;
 }
 #endif
 // The bow pushes two diverging wave trains out from the course. These
 // perturb both the reflection and the water normal, including low quality.
 float churn=0.;
 if(wash.x>.002 && dist<135.){
   vec2 offset=p-skim.xy;
   float age=wash.y-dot(offset,skim.zw);
   float u=clamp(age/wash.z,0.,1.);
   vec2 side=vec2(-skim.w,skim.z);
   float transverse=dot(offset,side)+wash.w*age*u*.17;
   float radius=.28+max(0.,age)*.205;
   float center=abs(transverse)-radius;
   float displacement=center+.53*w.y+.17*s.x;
   float envelope=wash.x*smoothstep(.0,2.8,age)*(1.-smoothstep(.18,1.,u));
   float band=1.-smoothstep(.04,1.4+u*1.35,abs(displacement));
   float swell=sin(4.7*displacement-.24*age-3.1*clock);
   vec2 crossWave=sign(transverse)*side-skim.zw*.253;
   wave+=envelope*(swell*band*crossWave*.77+w*.52);
   churn=clamp(envelope*(band*(.43+.32*swell+.44*w.g)+.145*(1.-smoothstep(.42,1.05,abs(transverse)/radius))),0.,1.);
 }
 vec3 N=normalize(vec3(wave.x*.225,1.,wave.y*.17));
 float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
 vec3 r=reflect(-V,N);
 float shimmer=max(0.,dot(r,sun));
 vec3 env=sky*(.64+.4*r.y);
 vec2 uv=.5+.5*vClip.xy/max(.01,vClip.w);
 uv+=wave*vec2(.029,.032);
 float alpha=smoothstep(0.,.04,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)))*reflective;
 vec3 reflected=texture2D(mirror,clamp(uv,0.,1.)).rgb;
 #ifdef ESTUARY
 // A low-cost horizon and sun path remain on devices without a mirror target.
 float edge=pow(max(0.,1.-abs(r.y)),4.);
 vec3 day=mix(vec3(.075,.174,.23),vec3(.54,.265,.192),edge*(.62+.36*r.x));
 env=mix(day,env,.37)+vec3(1.,.638,.31)*pow(max(0.,shimmer),12.)*.28;
 #endif
 #ifdef CITY_SURFACE
 // Match the skydome plate, rotation and lighting. The surface stays
 // animated even when a phone cannot afford a second city render.
 vec2 sunAz=normalize(sun.xz),viewAz=normalize(r.xz+vec2(.00001));
 float angleAlong=dot(sunAz,viewAz),angleSide=viewAz.x*sunAz.y-viewAz.y*sunAz.x;
 vec2 sampleUV=weatherUV(angleSide,angleAlong,abs(r.y),0.,clock);
 vec3 bank=readWeather(sunset,sampleUV,angleSide,angleAlong);
 float lum=dot(bank,vec3(.24,.66,.10));
 #ifdef TOKYO
   bank=vec3(.049,.177,.365)*(.94-.61*abs(r.y))+vec3(.97,.92,.935)*smoothstep(.21,.87,lum);
   bank+=vec3(.12,.071,.07)*exp(-abs(r.y)*8.);
 #elif defined(SHANGHAI)
   bank=vec3(.005,.009,.061)+vec3(.061,.022,.121)*lum;
   // Riverfront window colours scattered along the view ray. Bright
   // spines use actual city-space tower positions below.
   vec2 shore=p+viewAz*(182.+abs(p.y)*.036);
   float facing=dot(shore,normalize(vec2(.33,.94)));
   // Keep the far water quiet. Broken vertical strips, in bank-relative
   // metres, pick up the windows without painting pink islands on the river.
   vec2 cells=vec2(facing*.024+wave.x*.14+broken.y*.04,dot(shore,tangent)*.0025);
   vec2 panes=texture2D(surface,cells).bg;
   float band=smoothstep(.43,.77,panes.y)*smoothstep(.015,.11,r.y);
   float blur=1.-smoothstep(130.,1600.,dist);
   vec3 hue=mix(vec3(.042,.093,.24),vec3(.199,.068,.134),smoothstep(.45,.85,panes.x));
   bank+=hue*band*(.12+.38*blur+max(0.,undulate.x)*.63);
   bank+=vec3(.14,.057,.12)*smoothstep(.011,.1,r.y)*exp(-abs(r.y)*8.);
   if(reflective<.5){
     for(int i=0;i<4;i++){
       vec2 site=(i==0?vec2(406.,-764.):i==1?vec2(978.,-61.):i==2?vec2(1147.,-175.):vec2(-510.,-404.))-p;
       float along=dot(site,viewAz);
       float side=abs(dot(site,vec2(-viewAz.y,viewAz.x)));
       float maxHeight=i==0?468.:i==1?632.:i==2?492.:90.;
       float h=along*r.y/max(length(r.xz),.05);
       vec3 lights=i==0?vec3(1.21,.162,.59):i==1?vec3(.13,.39,1.16):
         i==2?vec3(.55,.71,.94):vec3(1.2,.51,.13);
       float trace=(1.-smoothstep(10.,66.+max(along,0.)*.095,side))*step(0.,along);
       float reach=(1.-smoothstep(maxHeight*.91,maxHeight*1.1,h))*smoothstep(.1,17.,h);
       bank+=lights*reach*trace*(.096+.82*pow(.5+.5*sin(h*.91),7.))*(.39+.94*froth.y);
     }
   }
 #else
   bank=mix(bank,bank*vec3(.77,.47,.39),smoothstep(.06,.76,abs(r.y)));
 #endif
 env=mix(sky*.72,bank,.44+.52*smoothstep(.002,.08,r.y));
 #endif
 #ifdef TAMSUI
 // Use the same cloud photograph and azimuth as the skydome. On low
 // quality this avoids rendering the city a second time for the mirror.
 vec2 azSun=normalize(sun.xz),azRay=normalize(r.xz+vec2(.000001));
 float a=dot(azSun,azRay),side=azRay.x*azSun.y-azRay.y*azSun.x;
 vec2 sampleUV=weatherUV(side,a,abs(r.y),0.,clock);
 float cloudV=sampleUV.y;
 vec3 clouds=readWeather(sunset,sampleUV,side,a);
 clouds*=mix(vec3(1.04,.5,.35),vec3(.24,.33,.71),smoothstep(.055,.43,cloudV));
 env=mix(env,clouds,.86*smoothstep(-.025,.084,r.y)*(1.-smoothstep(.72,1.,cloudV)));
 // Approximate the deck and pier reflection analytically when the planar
 // reflection is disabled. Ray hit tests use the existing crossing frame.
 if(reflective<.5 && abs(local.y)<890.){
   vec2 ray=toBridge*r.xz;
   float depth=max(.004,V.y+wave.y*.091);
   vec2 deckHit=local+ray*(21.6/depth);
   float deckEdge=abs(deckHit.y)-spans[0].w;
   float under=(1.-smoothstep(-2.,3.8,deckEdge))*(1.-smoothstep(461.,493.,abs(deckHit.x)));
   float toPier=-local.y/(abs(ray.y)<.001?.001:ray.y);
   float hitX=abs(local.x+ray.x*toPier);
   float post=abs(mod(hitX+.5*span,span)-.5*span);
   float inRow=step(0.,toPier)*step(span*.5,hitX)*step(hitX,span*4.49);
   float column=inRow*(1.-smoothstep(1.7,5.,post))*(1.-smoothstep(18.,22.,toPier*depth));
   env=mix(env,vec3(.038,.05,.068),max(under,column)*.93);
   float marker=1.-smoothstep(0.,3.5,abs(abs(deckHit.x)-38.));
   env+=vec3(1.,.51,.16)*under*(.32+.7*marker)*smoothstep(-9.,-.5,deckEdge);
 }
 #endif
 #ifdef PELAGIC
 vec2 azimuth=normalize(sun.xz),az=normalize(r.xz+vec2(.00001));
 float along=dot(azimuth,az),crossing=az.x*azimuth.y-az.y*azimuth.x;
 vec2 skyUV=weatherUV(crossing,along,abs(r.y),1.,clock);
 vec3 reflectedBank=readWeather(sunset,skyUV,crossing,along);
 env=mix(vec3(.034,.125,.199),reflectedBank,.44+.32*pow(shimmer,4.));
 env+=vec3(.145,.067,.022)*pow(shimmer,29.);
 #endif
 env=mix(env,reflected,alpha);
 vec3 tint=water*(.72+.88*abs(s.y)+.41*b.x)+vec3(.02,.12,.13)*max(0.,V.y);
 #ifdef SHANGHAI
   tint=tint*vec3(.4,.19,.47);
 #endif
 vec3 col=mix(tint,env,.28+.58*fres);
 #ifdef CITY_SURFACE
   float spray=localMix*smoothstep(.39,.89,undulate.y+broken.x*.68+froth.x*.47);
   col+=vec3(.19,.28,.30)*spray;
   col=mix(col,env,.25);
 #endif
 #ifdef PELAGIC
 float plunge=smoothstep(5600.,11900.,p.y);
 float slope=smoothstep(.4,10.,waterDepth);
 float blue=smoothstep(9.,42.,waterDepth);
 float clarity=clamp(.93+.41*s.x+.26*b.y+.23*breaker.x,.68,1.19);
 vec3 shoals=mix(vec3(.123,.641,.59),vec3(.008,.315,.313),slope);
 vec3 body=mix(shoals,vec3(.003,.044,.107),blue)*clarity;
 body=mix(body,body*vec3(.58,.5,.42),plunge*.86);
 float skyLight=.097+fres*.61;
 col=mix(body,env,skyLight);
 float depthEdge=1.-smoothstep(.62,3.7,waterDepth);
 float surge=.5+.5*cos(waterDepth*3.76+2.48*clock+s.x*2.73+breaker.x*.91+foamNoise.x*.78);
 float lace=smoothstep(.29,.91,surge*.78+foamNoise.y*.71+breaker.x*.58+bubbles.x*.71);
 float veil=1.-smoothstep(.12,.85,waterDepth+.27*foamNoise.x+.19*ebb);
 float contact=depthEdge*(.053+lace*.78)+veil*(.257+.49*bubbles.y);
 float caustic=pow(max(.0,1.-abs(.59*foamNoise.x+bubbles.x-.24*breaker.x)),19.);
 col+=surf*(vec3(.035,.112,.086)*caustic+vec3(.03,.055,.061)*ebb);
 float eddies=smoothstep(.37,.69,breaker.y+foamNoise.x)*.039;
 col=mix(col,vec3(.72,.88,.92),min(.83,contact+eddies));
 col+=vec3(.19,.24,.17)*pow(shimmer,30.)*smoothstep(.12,.53,foamNoise.y+breaker.y);
 col+=shine*(.058*pow(shimmer,17.)+.73*pow(shimmer,381.)+3.7*pow(shimmer,1209.));
 #else
 col+=shine*(.29*pow(shimmer,15.)+1.75*pow(shimmer,350.)+3.2*pow(shimmer,960.));
 #endif
 #ifdef ESTUARY
 float crest=smoothstep(.27,.61,(wave.x*.39+wave.y*.66+curl.g*.45))*detail;
 col=mix(col,col*vec3(.44,.57,.68),.28);
 col+=vec3(.23,.285,.28)*crest*(.29+.67*shimmer);
 float shadow=clamp(cover*.69+lee*.4,0.,.87);
 col=mix(col,vec3(.015,.04,.056)+col*.19,shadow);
 #endif
 #ifdef TAMSUI
 float white=clamp(.37+chop.x*.47+capillary.x*.53+ring*.43,0.,1.);
 col=mix(col,vec3(.64,.76,.77),white*min(.83,eddy*.68));
 // Break the sun path into elongated glints instead of an even bright band.
 float glint=pow(shimmer,164.)*smoothstep(.14,.46,chop.x+capillary.y*.66);
 col+=shine*glint*reach*(1.-shadow)*2.2;
 #endif
 col=mix(col,vec3(.75,.95,1.05),churn);
 col=mix(col,sky,1.-exp(-dist*dist*haze*haze*.82));
 #ifdef TAMSUI
 // Let the river mouth meet the same rose haze as the distant basin.
 if(dist>4100.){
   float az=dot(normalize(d.xz),sun.xz);
   float air=.147+.36*smoothstep(5400.,24700.,dist)+.13*smoothstep(4100.,16800.,dist);
   vec3 cool=mix(vec3(.070,.071,.146),vec3(.39,.265,.40),air);
   vec3 rose=mix(vec3(.117,.070,.119),vec3(.93,.32,.217),air);
   vec3 gold=vec3(.79,.458,.134)*(.08+.92*air*air);
   vec3 veil=mix(cool,rose,smoothstep(.31,1.,az))+gold*smoothstep(.89,1.,az);
   col=mix(col,veil,smoothstep(4100.,10200.,dist));
 }
 #endif
 #if defined(TAMSUI) || defined(CITY_SURFACE)
 if(dist>11200.)col=mix(col,cityHorizon(-V,sun,sky),smoothstep(11200.,20400.,dist));
 #endif
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
// Dry areas and deep water compress to a few runs. Decode once, never per frame.
export async function loadTides(){
  const url=new URL('../assets/runtime/models/skybound_riders_map02_tides.bin',import.meta.url);
  const response=await fetch(url);
  if(!response.ok)throw Error("Coastline "+response.status);
  const input=new Uint8Array(await response.arrayBuffer()),out=new Uint8Array(2048*2048);
  let p=0;
  for(let n=0;n<input.length;n+=3){
    const stop=p+input[n]+256*input[n+1];
    out.fill(input[n+2],p,stop);p=stop;
  }
  if(p!==out.length)throw Error('Invalid depth map');
  const texture=new T.DataTexture(out,2048,2048,T.RedFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
  return texture;
}
// Low tier retains analytic sun glitter. Medium/high update a clipped mirrored scene at reduced cadence.
export function makeOcean(scene,map,sky,quality,world,tides){
  const config=SKY[map];
  const size=quality==='high'?640:384;
  const rt=quality==='low'?null:new T.WebGLRenderTarget(size,Math.round(size*.62),{depthBuffer:true});
  const spans=world.crossings?.map(r=>new T.Vector4(r.x,r.z,r.length*.5,r.width*.5));
  const bearings=world.crossings?.map(r=>new T.Vector2(Math.cos(r.angle),Math.sin(r.angle)));
  if(spans?.length===1){spans.push(new T.Vector4(1e5,1e5,1,1));bearings.push(new T.Vector2(1,0));}
  const mapped=map==='taipei' && !!world.roads && spans?.length===2;
  const uniforms={
    seabed:{value:tides},
    sunset:sky.sky?.material?.uniforms?.cirrus??{value:sky.weather},
    skim:{value:new T.Vector4()},wash:{value:new T.Vector4()},
    spans:{value:spans},bearings:{value:bearings},
    surface:{value:sky.weather},sun:{value:sky.sun},water:{value:new T.Color(config.base)},
    sky:{value:new T.Color(config.fog)},shine:{value:new T.Color(config.warm).multiplyScalar(map==='tokyo'?.45:1)},
    clock:{value:0},haze:{value:config.density},reflective:{value:0},
    mirror:{value:rt?.texture??sky.weather},reflectionVP:{value:new T.Matrix4()}
  };
  // A pair of 58 km triangles loses enough depth precision when clipped at
  // a grazing angle to cover dry terrain. Subdivide without changing the
  // sea level, plane extent, river path, reflection pass or draw-call count.
  const plane=new T.Mesh(new T.PlaneGeometry(58000,58000,16,16),new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms,defines:tides?{PELAGIC:1}:mapped?{ESTUARY:1,TAMSUI:1}:{
      ...(spans?.length===2?{ESTUARY:1}:{}),...(world.roads?{CITY_SURFACE:1,[map.toUpperCase()]:1}:{})
    }
  }));
  // At 6 km distance one 24-bit depth unit can span several metres.
  // Keep the actual water level; only break ties with distant river banks.
  if(world.roads){
    plane.material.polygonOffset=true;
    plane.material.polygonOffsetUnits=5;
  }
  plane.rotation.x=-Math.PI/2;
  plane.name='water';
  // Fill opaque terrain depth first, including inland and hill flights.
  // Reject submerged fragments before evaluating the full water shader.
  plane.renderOrder=50;
  plane.frustumCulled=false;
  scene.add(plane);
  const mirror=new T.PerspectiveCamera();
  const view=new T.Vector3();
  const clip=new T.Plane(new T.Vector3(0,1,0),-.05);
  const mirrorPos=new T.Vector3();
  let last=-5;
  const lastEye=new T.Vector3(),lastAim=new T.Quaternion();
  return {
    update(t,pos,camera,renderer,spray){
      uniforms.clock.value=t;
      if(tides)uniforms.sky.value.copy(scene.fog.color);
      plane.position.set(pos.x,0,pos.z);
      const wash=uniforms.wash.value;
      wash.x=spray?.water&&spray.level===0?spray.strength:0;
      if(wash.x>.002){
        uniforms.skim.value.set(pos.x,pos.z,Math.sin(pos.track),-Math.cos(pos.track));
        wash.y=spray.bow;wash.z=25+Math.min(61,.186*spray.speed);wash.w=pos.turn;
      }
      const dry=map==='wild'&&dryZone(pos);
      if(!rt || dry || (world.nearWater && !world.nearWater(pos.x,pos.z,1500+pos.y*.65))) {uniforms.reflective.value=0;return;}
      // Re-entering a launch site can roll simulation time back. Never sample
      // the previous camera's reflection after a teleport, resize or quick look.
      if(t>last && t-last < (quality==='high'?.045:.091) && uniforms.reflective.value &&
          camera.aspect===mirror.aspect && lastEye.distanceToSquared(camera.position)<156 &&
          lastAim.angleTo(camera.quaternion)<.13)return;
      last=t;lastEye.copy(camera.position);lastAim.copy(camera.quaternion);
      mirror.copy(camera);
      mirror.position.y=-camera.position.y;
      camera.getWorldDirection(view);
      view.y*=-1;
      mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);
      mirror.up.y*=-1;
      mirror.lookAt(view.add(mirror.position));
      mirror.updateMatrixWorld(true);
      uniforms.reflectionVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const target=renderer.getRenderTarget(),planes=renderer.clippingPlanes;
      const auto=renderer.shadowMap.autoUpdate;
      mirrorPos.copy(sky.sky.position);
      sky.sky.position.copy(mirror.position);
      try{
        plane.visible=false;
        renderer.shadowMap.autoUpdate=false;
        renderer.clippingPlanes=[clip];
        renderer.setRenderTarget(rt);
        renderer.render(scene,mirror);
        uniforms.reflective.value=1;
      } finally {
        sky.sky.position.copy(mirrorPos);
        renderer.setRenderTarget(target);
        renderer.clippingPlanes=planes;
        renderer.shadowMap.autoUpdate=auto;
        plane.visible=true;
      }
    },
    dispose(){tides?.dispose();rt?.dispose();plane.geometry.dispose();plane.material.dispose();plane.removeFromParent();}
  };
}
