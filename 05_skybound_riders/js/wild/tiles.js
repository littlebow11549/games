import {dryZone} from './sea-view.js?v=r55-flight';
import {ringParts,boundRing,selectRing} from './relief-grid.js?v=r55-flight';
import * as T from '../../vendor/three/three.module.js';
import { heightAt, terrainColor, falls } from './land.js?v=r54-world';
import {islandRibs} from './island-ribs.js?v=r55-flight';
import { outcropHeader } from './outcrop-light.js?v=r55-flight';
import {makeStone,strata,sediment} from './strata.js?v=r55-flight';
import {talus} from './talus.js?v=r55-flight';
import {bankMaterial,strand,cascadeRock,wetGlint,snowfield,seaCliff} from './geology.js?v=r55-flight';
import {makeDrifts} from './wind-sand.js?v=r54-world';

// Directional shadows fade before the orthographic map cuts off across the sand.
const lightChunk=T.ShaderChunk.lights_fragment_begin.replace(
  'directionalLightShadow.shadowIntensity,',
  'directionalLightShadow.shadowIntensity*(1.-smoothstep(.36,.493,max(abs(vDirectionalShadowCoord[ i ].x-.5),abs(vDirectionalShadowCoord[ i ].y-.5)))),'
);

// Sweep the sunlight horizon down each already sampled height grid, passing
// the incoming horizon from the outer ring. No extra terrain samples, no
// full-scene shadow pass, and no stationary shadows that slide with the camera.
function horizon(grid,parent,light){
  const {N,stride,step,pos,skyline,shade}=grid;
  const alongZ=Math.abs(light.z)>=Math.abs(light.x);
  const major=alongZ?light.z:light.x,minor=alongZ?light.x:light.z;
  const a=major>0?-1:1,b=minor>0?-1:1;
  const dz=alongZ?a*stride:a,dx=alongZ?b:b*stride;
  const start=(a>0?0:-N*dz)+(b>0?0:-N*dx);
  const steep=Math.max(.01,Math.abs(major));
  const rise=step*(Math.max(0,light.y)/steep+.024),ratio=Math.abs(minor)/steep;
  const heights=pos.array,shadows=shade.array;
  for(let j=0,row=start;j<=N;j++,row+=dz)for(let i=0,k=row;i<=N;i++,k+=dx){
    const y=heights[k*3+1];
    let top=y;
    if(j&&i){
      top=skyline[k-dz]*(1-ratio)+skyline[k-dz-dx]*ratio-rise;
    }else if(parent){
      const x=heights[k*3]/parent.step-parent.ox,z=heights[k*3+2]/parent.step-parent.oz;
      const ix=Math.floor(x),iz=Math.floor(z),l=ix+iz*parent.stride;
      const src=parent.skyline;
      top=.5*(src[l]+src[l+(x>ix?1:0)+(z>iz?parent.stride:0)]);
    }
    skyline[k]=Math.max(y,top);
    shadows[k]=Math.min(255,Math.max(0,(top-y)*255/(3.5+step*.63)));
  }
  if(parent){
    // The edge is lit by both grids. Match their shading just as we match
    // their heights, including half-way samples on the finer strip.
    const nm=grid.normal.array,outer=parent.normal.array,coarse=parent.shade.array;
    function join(k){
      const x=heights[k*3]/parent.step-parent.ox,z=heights[k*3+2]/parent.step-parent.oz;
      const i=Math.floor(x),j=Math.floor(z),lo=i+j*parent.stride;
      const hi=lo+(x>i?1:0)+(z>j?parent.stride:0);
      shadows[k]=.5*(coarse[lo]+coarse[hi]);
      for(let c=0;c<3;c++)nm[k*3+c]=.5*(outer[lo*3+c]+outer[hi*3+c]);
    }
    for(let k=0;k<=N;k++){
      join(k);join(N*stride+k);join(k*stride);join(k*stride+N);
    }
    grid.normal.needsUpdate=true;
  }
  shade.needsUpdate=true;
}

export function buildSurface(quality,noiseMap,sun,treeShade,rockShade,skyHorizon) {
  const root=new T.Group(),windClock={value:0},focus={value:new T.Vector2()};
  const mat=quality==='low'?new T.MeshLambertMaterial({vertexColors:true})
    :new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  if(quality==='low')mat.defines={COMPACT_STRATA:1};
  const relief=rockShade?rockShade.uniforms.rockRelief.value:makeStone(noiseMap);
  mat.onBeforeCompile=shader=>{
    shader.uniforms.windMap={value:noiseMap};
    shader.uniforms.windClock=windClock;
    shader.uniforms.gridFocus=focus;
    shader.uniforms.skyHorizon=skyHorizon||{value:new T.Color(0xd49c79)};
    shader.uniforms.plunge={value:new T.Vector2(falls.x,falls.z)};
    shader.uniforms.sunDir={value:sun};
    shader.uniforms.rockRelief={value:relief};
    Object.assign(shader.uniforms,treeShade?.uniforms,rockShade?.uniforms);
    shader.vertexShader='varying vec3 vLand,vFacing; attribute float shelter; attribute vec2 crag; uniform vec2 gridFocus; varying float vShade;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      if(crag.x<0.){
        // Match the exact diagonal of the outer triangle before a strip
        // is recycled, even when looking back or using the water camera.
        vec2 delta=abs(position.xz-gridFocus);
        transformed.y+=crag.y*smoothstep(-.78*crag.x,-crag.x,max(delta.x,delta.y));
      }else if(crag.x>0.){
        float dist=length(position.xz-cameraPosition.xz);
        bool alpine=crag.x<4.;
        float show=alpine?smoothstep(205.,1010.,dist)*(1.-smoothstep(7240.,9530.,dist))
                         :smoothstep(128.,810.,dist)*(1.-smoothstep(5020.,7100.,dist));
        if(crag.x==2.){
          // Valley spurs recede below the underlying bank on approach.
          // High overhead views and reflections use the same world fade.
          show=smoothstep(620.,1940.,dist)*(1.-smoothstep(7410.,9470.,dist));
          show*=1.-smoothstep(790.,1810.,abs(cameraPosition.y));
        }
        if(crag.x==3.)show=smoothstep(1380.,3380.,dist)*(1.-smoothstep(21490.,25000.,dist));
        transformed.y-=(alpine?675.:crag.x)*(1.-show);
      }
      vLand=transformed;vFacing=normal;vShade=shelter;`);
    shader.fragmentShader=strata+sediment+(rockShade?outcropHeader:'')+(treeShade?.header||'')+
      'varying vec3 vLand,vFacing; varying float vShade; uniform sampler2D windMap; uniform vec3 sunDir,skyHorizon; uniform float windClock; uniform vec2 plunge;\n'+shader.fragmentShader
    .replace('#include <lights_fragment_begin>',lightChunk)
    .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 tc=vLand.xz;
    vec3 weather=texture2D(windMap,tc*.00034).rgb;
    vec3 ground=texture2D(windMap,tc*.0114).rgb;
    vec3 grain=texture2D(windMap,tc*.137+weather.bg*.08).rgb;
    float eyeDistance=length(vLand-cameraPosition);
    vec3 direction=(vLand-cameraPosition)/max(.001,eyeDistance);
    float toSun=max(0.,dot(direction,sunDir));
    vec3 face=normalize(vFacing);
    float upness=face.y,lit=dot(face,sunDir);
    float dune=1.-smoothstep(-4750.,-2800.,vLand.z);
    float littoral=smoothstep(-2700.,-1460.,vLand.z)*(1.-smoothstep(3420.,5370.,vLand.z));
    float shelf=smoothstep(.032,.275,1.-upness+.162*(weather.g-.5));
    if(littoral>.001){
      float bevel=(1.-upness)*1.87+.17*(weather.g-.49)+.17*(ground.b-.47);
      shelf=max(shelf,littoral*smoothstep(5.,36.,vLand.y)*smoothstep(.041,.248,bevel));
      float gorge=smoothstep(.37,.77,.59*weather.g+.34*ground.g+.29*ground.b);
      float ravine=smoothstep(.17,.69,.39*ground.b+.62*weather.g+.27*(1.-upness)-.12);
      shelf=max(shelf,littoral*.92*smoothstep(26.,132.,vLand.y)*gorge*ravine);
    }
    ${bankMaterial}
    float alpine=smoothstep(610.,1070.,vLand.y)*(1.-dune);
    float exposure=max(shelf,alpine);
    float sand=dune*(1.-shelf);
    float sparkle=0.,snow=0.,sandSheen=0.;
    vec3 relief=vec3(0.);
    if(sand>.001){
      // Wind sorts the surface into fine ripples crossing longer beds. A
      // meandering crest splits as it passes a pocket of coarser material.
      vec2 axis=vec2(dot(tc,vec2(.71,.704)),dot(tc,vec2(-.704,.71)));
      float sweep=sin(.163*axis.y+.087*axis.x+weather.g*8.33);
      float bed=axis.x*7.68+weather.g*36.2+ground.g*6.8+ground.b*1.2+sweep*6.1;
      float bend=sin(axis.y*.46+ground.g*3.72+bed*.071);
      float phase=bed*2.41+bend*2.89+ground.b*1.81+.53*(grain.b-.5);
      float tread=axis.x*2.18+bend*1.86+ground.g*3.23+sweep*1.59;
      // Use the pixel footprint of both frequencies. The finer harmonic
      // dies out first and leaves a broader crest beyond the flight path.
      float width=fwidth(phase);
      float comb=sin(phase)+.36*cos(2.*phase)*(1.-smoothstep(.44,1.42,width));
      float crest=comb*(1.-smoothstep(.54,2.57,width));
      float secondary=sin(bed+bend*1.07)*(1.-smoothstep(.71,2.69,fwidth(bed)));
      float ridgelet=sin(tread)*(1.-smoothstep(.38,2.62,fwidth(tread)));
      float crust=smoothstep(.28,.76,ground.g+.17*ground.b);
      // Crust and fine, moving sand catch different parts of the low sun.
      // Project long wind streaks across the ripples in world metres. They
      // stay below the rider as the camera banks or reverses.
      vec2 wind=vec2(.358,.934);
      vec2 bedUV=vec2(dot(tc,wind),dot(tc,vec2(wind.y,-wind.x)));
      vec3 streak=texture2D(windMap,bedUV*vec2(.00235,.0289)+weather.gb*.041+ground.gb*.027).rgb;
      float dustMask=smoothstep(.39,.81,.66*streak.g+.54*ground.g+.14*grain.b-.07);
      float skid=.98+.21*(streak.b-.5)+.48*(dustMask-.48)+.38*(grain.r-.49);
      float leeBed=smoothstep(.15,.84,streak.g*.74+ground.g*.46+.17*grain.g-.15);
      vec3 satin=normalize(face+vec3(.934,.1,-.358)*(.33*(streak.g-.5)+.19*(dustMask-.49))+
        vec3(.358,.0,.934)*(.093*ridgelet+.22*(grain.b-.5)));
      float highlight=max(0.,dot(reflect(direction,satin),sunDir));
      highlight*=highlight;highlight*=highlight;highlight*=highlight;
      float film=highlight*highlight;
      sandSheen=film*(.44+leeBed*.46)*sand*(1.-smoothstep(360.,1360.,eyeDistance));
      float ripples=(.54+.26*crust)*crest+(.26+.19*(1.-crust))*secondary+.37*ridgelet;
      vec3 scud=texture2D(windMap,axis*vec2(.004,.024)+weather.bg*.032-vec2(windClock*.041,0.)).rgb;
      float slip=smoothstep(.48,.93,scud.g+.23*(scud.b-.5))*(1.-smoothstep(110.,390.,eyeDistance));
      float grainLight=.97+.32*(grain.r-.5)+.28*(ground.g-.5)+.13*(ground.b-.5)+.31*(weather.g-.5);
      float lee=smoothstep(-.045,.234,lit);
      vec3 ochre=mix(vec3(.408,.47,1.),vec3(1.18,1.015,1.05),lee)*grainLight*skid;
      diffuseColor.rgb*=mix(vec3(1.),ochre*(1.+ripples*.183+slip*.263),sand);
      relief+=vec3(-.71,0.,-.704)*(ripples*.082+.056*(dustMask-.48))*sand;
      sparkle=sand*(.045*slip+.19*smoothstep(.842,.999,grain.r))*lee;
      // Hardened fragments settle in the gullies where loose sand would
      // otherwise read as a single flat slab between the canyon walls.
      if(tc.x>2860.&&tc.x<7600.&&eyeDistance<537.){
        vec4 flagstone=texture2D(rockRelief,tc*.037+ground.bg*.047);
        float crustEdge=smoothstep(.31,.83,.54*flagstone.b+.36*grain.g+.29*ground.b-.02);
        float loose=smoothstep(.21,.73,.68*ground.g+.29*weather.b);
        float gravel=smoothstep(2860.,3380.,tc.x)*(1.-smoothstep(7040.,7600.,tc.x));
        gravel*=sand*(1.-smoothstep(183.,537.,eyeDistance))*(.43+.51*loose);
        float broken=(.57+.66*flagstone.a)*(.57+.52*crustEdge+.53*(grain.g-.5));
        diffuseColor.rgb*=mix(1.,broken,gravel);
        relief+=vec3(flagstone.r-.5,0.,flagstone.g-.5)*gravel*.71;
      }
    }
    if(dune<.999&&exposure<.999){
      // Grass, dry sand and damp tidal bands follow height rather than
      // polygon boundaries; individual islands share the same coastline.
      float beach=1.-smoothstep(4.,22.,vLand.y+6.*(weather.g-.5)+3.*(ground.g-.5));
      float grass=(1.-beach)*(1.-shelf)*(1.-alpine);
      vec3 meadow=mix(vec3(.22,.44,.26),vec3(1.5,1.31,.64),clamp(.66*ground.g+.45*weather.g+grain.g*.17-.14,0.,1.));
      diffuseColor.rgb*=mix(vec3(1.),meadow*(.82+.31*ground.g+.24*(grain.r-.5)),grass);
      vec3 bank=mix(vec3(.29,.153,.081),vec3(.95,.72,.41),smoothstep(.28,3.3,vLand.y+.74*ground.g));
      diffuseColor.rgb=mix(diffuseColor.rgb,bank*(.55+.83*ground.g+.24*(grain.r-.5)),beach);
      ${strand}
    }
    if(exposure>.001){
      vec3 stoneNormal;
      vec3 detail=escarpment(vLand,face,weather,dune,stoneNormal);
      vec3 slate=mix(vec3(.024,.027,.052),vec3(.38,.282,.205),detail.r);
      vec3 stone=slate*detail.g;
      if(dune>.001)stone=mix(stone,weatheredSandstone(vLand,face,detail,stoneNormal),dune);
      ${seaCliff}
      ${cascadeRock}
      ${snowfield}
      diffuseColor.rgb=mix(diffuseColor.rgb,stone,exposure);
      relief+=stoneNormal*exposure*(1.-snow*.75)*.94;
    }
    `)
    .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*relief);
    `)
    .replace('#include <opaque_fragment>',`
      float sheltered=vShade*(.56+.31*max(sand,alpine));
      outgoingLight*=mix(vec3(1.),mix(vec3(.29,.4,.64),vec3(.42,.39,.53),dune),sheltered);
      if(dune>.001){
        float backlight=pow(toSun,8.);
        outgoingLight+=vec3(1.,.724,.41)*sparkle*(1.+backlight);
        outgoingLight+=vec3(1.12,.61,.24)*sandSheen*sandSheen*(1.-sheltered);
        ${rockShade?'outgoingLight*=mix(vec3(1.),vec3(.29,.39,.64),dune*stoneShade(vLand,eyeDistance));':''}
        float rim=pow(1.-clamp(dot(-direction,face),0.,1.),3.);
        outgoingLight+=shelf*dune*(diffuseColor.rgb*vec3(.267,.193,.141)+vec3(.066,.023,.011)*rim);
        // Forward scattering picks up along the grazing sun line. Keep
        // nearby lee faces cool and let distant dunes merge into the haze.
        float forward=backlight*backlight;
        float air=1.-exp(-eyeDistance*(.00147-.00091*shelf));
        float haze=air*dune*(.609-.21*shelf);
        vec3 dust=mix(vec3(.627,.298,.163),vec3(.37,.167,.134),shelf);
        outgoingLight=mix(outgoingLight,dust+vec3(.93,.65,.379)*backlight,haze);
        float grazing=forward*smoothstep(3.,41.,eyeDistance)*(1.-.86*shelf);
        outgoingLight+=vec3(.237,.116,.073)*grazing*dune;
      }
      if(dune<.999){
        outgoingLight+=vec3(1.,.877,.687)*sparkle*snow;
        ${treeShade?.glsl||''}
        ${wetGlint}
        if(littoral>.001){
          float rim=smoothstep(.46,1.,1.-max(0.,dot(-direction,face)));
          float glint=.24+.76*pow(toSun,8.);
          vec3 stoneGlow=vec3(1.,.687,.35)*(.018+.091*rim)*glint;
          outgoingLight+=littoral*shelf*(diffuseColor.rgb*vec3(.28,.27,.29)+stoneGlow*rim);
          float mist=(1.-smoothstep(8.,379.,vLand.y+135.*(weather.g-.5)))*smoothstep(245.,2310.,eyeDistance);
          vec3 spray=mix(vec3(.042,.123,.18),vec3(.43,.311,.275),glint*.71);
          outgoingLight=mix(outgoingLight,spray,mist*littoral*.36);
          outgoingLight*=mix(vec3(1.),vec3(.68,.81,.96),littoral*(1.-shelf)*smoothstep(66.,220.,vLand.y));
        }
        if(alpine>.001){
          // Blue in the gullies, golden rim light on the sun-facing crest.
          float sunEdge=smoothstep(-.11,.31,lit)*pow(toSun,7.);
          float summit=smoothstep(790.,1460.,vLand.y)*alpine;
          float fogBank=smoothstep(581.,3040.,eyeDistance)*(1.-smoothstep(924.,1820.,vLand.y+177.*weather.g));
          outgoingLight+=vec3(.61,.21,.068)*summit*sunEdge*(.43+.57*snow)*(1.-sheltered);
          outgoingLight=mix(outgoingLight,vec3(.192,.293,.51),alpine*fogBank*.36);
        }
        // Tree groups beyond the individual trunk range. Pack the
        // canopy's sun-facing crests and cool hollows into a single
        // world projection, including the low riverbanks behind the sea.
        if(eyeDistance>520.&&vLand.y<1260.&&vLand.y>6.5){
          vec4 crowns=texture2D(rockRelief,tc*.00377+weather.bg*.057);
          float stand=smoothstep(.29,.72,.51*crowns.b+.47*weather.g+.38*ground.b-.142);
          float crown=smoothstep(.28,.78,crowns.b+.21*(crowns.a-.51)*lit);
          vec3 leaf=mix(vec3(.005,.017,.009),vec3(.098,.164,.037),crown);
          leaf*=.52+.67*crowns.a+.49*(crowns.g-.47);
          float fill=smoothstep(520.,1140.,eyeDistance)*smoothstep(6.5,33.,vLand.y);
          fill*=(1.-smoothstep(830.,1260.,vLand.y))*(1.-.91*shelf);
          outgoingLight=mix(outgoingLight,leaf*vec3(.78,.96,1.15),fill*(.19+.59*stand));
        }
        float haze=1.-exp(-eyeDistance*.00021);
        vec3 distanceTint=mix(vec3(.087,.139,.258),vec3(.51,.39,.37),pow(toSun,5.));
        outgoingLight=mix(outgoingLight,distanceTint,(1.-dune)*haze*.47);
        // Moist valley air between successive shoulders, cool in shadow
        // and gold towards the sun. Keep the low, near ridge distinct.
        float valley=smoothstep(4150.,7930.,tc.y)*(1.-smoothstep(16020.,18830.,tc.y));
        valley*=1.-smoothstep(2300.,5480.,abs(tc.x-370.));
        float rimAir=smoothstep(720.,7100.,eyeDistance);
        float groundMist=(1.-smoothstep(88.,482.,vLand.y+123.*(weather.g-.47)))*smoothstep(495.,2560.,eyeDistance);
        vec3 air=mix(vec3(.19,.277,.373),skyHorizon*vec3(1.56,1.44,1.6),pow(toSun,9.));
        float tintFactor=smoothstep(-.28,.45,lit+.17*(weather.g-.53));
        vec3 drift=mix(vec3(.51,.62,.87),vec3(1.,.97,.95),tintFactor);
        float valleyEdge=smoothstep(175.,610.,eyeDistance)*(1.-smoothstep(870.,2030.,eyeDistance));
        float thicket=smoothstep(.42,.71,.54*weather.g+.43*grain.g+.29*ground.b);
        outgoingLight*=1.+valley*valleyEdge*((thicket-.49)*.42+.36*(ground.g-.48));
        outgoingLight=mix(outgoingLight,air*mix(drift,vec3(1.),rimAir),valley*(rimAir*.59+groundMist*.39));

      }
      // Snowline views expose tiny, distant strips of sea between the
      // ridges. Put both in the same camera-dependent air before tone
      // mapping. Reduce the local, cliff-specific haze over that interval.
      float basin=smoothstep(6200.,10800.,eyeDistance);
      float distantPeak=smoothstep(1240.,2280.,vLand.y);
      float horizonFade=basin*(1.-exp(-eyeDistance*eyeDistance*.00000000725));
      horizonFade*=1.-.24*distantPeak*(1.-smoothstep(15100.,20900.,eyeDistance));
      // When ice and sky meet at the far rim, retain a little mineral
      // blue and avoid a uniform, bright cutout in front of cloud banks.
      vec3 skyEdge=skyHorizon*mix(vec3(1.),vec3(.76,.82,.95),
        distantPeak*smoothstep(13500.,20000.,eyeDistance)*(1.-smoothstep(24400.,26700.,eyeDistance)));
      outgoingLight=mix(outgoingLight,skyEdge,horizonFade);
      #include <opaque_fragment>
    `)
    .replace('#include <fog_fragment>',`
      #if defined(USE_FOG) && defined(FOG_EXP2)
        // Sunward haze is amber, opposite ridges merge into the cooler
        // sky. Keep a little exposed rock even in the farthest silhouette.
        float horizon=1.-exp(-fogDensity*eyeDistance);
        float mist=horizon*horizon;
        float tint=smoothstep(.10,.99,toSun);
        vec3 highAir=mix(vec3(.517,.523,.63),vec3(.61,.412,.37),dune);
        vec3 sunlit=mix(vec3(.923,.757,.646),vec3(.99,.766,.563),dune);
        vec3 vapor=mix(highAir,sunlit,tint);
        float belt=smoothstep(220.,1780.,vLand.y);
        vapor=mix(fogColor,vapor,.56+.35*belt);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vapor,mist*(.95-.16*belt)*(1.-.85*basin));
      #else
        #include <fog_fragment>
      #endif
    `);
  };
  // Keep the far edge and exact collision samples. Most vertices sit in
  // the 500–5000 m stretch where waterfalls and snow ridges break the skyline.
  const widths=quality==='low'?[28,32,40,52,60,64,72,60,36]:
    quality==='high'?Array(9).fill(72):[52,52,52,56,64,68,72,56];
  const grids=[],frustum=new T.Frustum(),mirror=new T.Frustum();
  const view=new T.Matrix4(),flip=new T.Matrix4().makeScale(1,-1,1);
  for(let i=0;i<widths.length;i++){
    const N=widths[i],stride=N+1,size=stride*stride;
    const step=(quality==='high'?3:5)*2**i;
    const geom=new T.BufferGeometry();
    const attribute=name=>{
      const attr=new T.BufferAttribute(new Float32Array(size*3),3);
      geom.setAttribute(name,attr.setUsage(T.DynamicDrawUsage));
      return attr;
    };
    const pos=attribute('position'),color=attribute('color'),normal=attribute('normal');
    const shade=new T.BufferAttribute(new Uint8Array(size),1,true).setUsage(T.DynamicDrawUsage);
    geom.setAttribute('shelter',shade);
    const blend=i<widths.length-1&&(N*.5-2)*step>=1000?(N*.5-2)*step:0;
    const morph=new T.BufferAttribute(blend?new Float32Array(size*2):new Uint8Array(size*2),2);
    if(blend)morph.setUsage(T.DynamicDrawUsage);
    geom.setAttribute('crag',morph);
    const mesh=new T.Mesh(geom,mat);
    mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    mesh.name='land-'+i;
    root.add(mesh);
    const regions=ringParts(i);
    const indices=new T.BufferAttribute(new Uint16Array(6*N*N),1).setUsage(T.DynamicDrawUsage);
    geom.setIndex(indices);
    grids.push({i,N,stride,mesh,geom,pos,color,normal,step,indices,regions,shade,blend,morph,ox:NaN,oz:NaN,
      skyline:new Float32Array(size),seam:new Float32Array(N*8)});
  }

  const col=[];
  function refresh(grid,x,z){
    const {N,stride,pos,color,step,normal,seam}=grid;
    const ox=Math.round(x/(step*2))*2-N/2,oz=Math.round(z/(step*2))*2-N/2;
    const dx=ox-grid.ox,dz=oz-grid.oz;
    if(dx===0&&dz===0)return false;
    grid.ox=ox;grid.oz=oz;
    const px=pos.array,cl=color.array,nm=normal.array;
    // Shift overlapping rows in one typed-array move. Refill only the new
    // strips. Undo the previous seam before the move: interpolated samples
    // must never escape the perimeter and propagate into the next tile.
    const reuse=Math.abs(dx)<N&&Math.abs(dz)<N;
    const x0=reuse?Math.max(0,-dx):stride,x1=reuse?Math.min(stride,stride-dx):0;
    const z0=reuse?Math.max(0,-dz):stride,z1=reuse?Math.min(stride,stride-dz):0;
    let cursor=0;
    function restore(i){
      const k=3*i;
      px[k+1]=seam[cursor++];
      cl[k]=seam[cursor++];cl[k+1]=seam[cursor++];cl[k+2]=seam[cursor++];
    }
    if(reuse){
      for(let k=1;k<N;k+=2){
        restore(k);restore(N*stride+k);restore(k*stride);restore(k*stride+N);
      }
      const offset=3*(dx+dz*stride);
      const to=Math.max(0,-offset),from=Math.max(0,offset);
      px.copyWithin(to,from);cl.copyWithin(to,from);nm.copyWithin(to,from);
    }
    for(let j=0;j<=N;j++){
      const wz=(oz+j)*step;
      const start=j>=z0&&j<z1?x0:stride;
      for(let i=0;i<=N;i++){
        if(i===start){i=x1;if(i>N)break;}
        const wx=(ox+i)*step,v=3*(j*stride+i);
        const y=heightAt(wx,wz);
        col.length=0;
        terrainColor(wx,y,wz,col);
        px[v]=wx;px[v+1]=y;px[v+2]=wz;
        cl[v]=col[0];cl[v+1]=col[1];cl[v+2]=col[2];
      }
    }
    // Coarse and fine levels meet at the even samples. No gap in the triangles or colours.
    cursor=0;
    function edge(index,b){
      const k=3*index;
      seam[cursor++]=px[k+1];seam[cursor++]=cl[k];seam[cursor++]=cl[k+1];seam[cursor++]=cl[k+2];
      px[k+1]=(px[k+1-b]+px[k+1+b])*.5;
      for(let c=k;c<k+3;c++)cl[c]=(cl[c-b]+cl[c+b])*.5;
    }
    for(let k=1;k<N;k+=2){
      edge(k,3);edge(N*stride+k,3);
      edge(k*stride,3*stride);edge(k*stride+N,3*stride);
    }
    // A central difference only changes near the new and old edges.
    // Preserve the two-cell margin for the stitched samples and neighbours.
    const c=step*2;
    for(let j=0;j<=N;j++){
      const start=j>=z0+2&&j<z1-2&&x1-x0>4?x0+2:stride;
      for(let i=0;i<=N;i++){
        if(i===start)i=x1-2;
        const v=3*(j*stride+i),h=v+1;
        const a=(px[i?h-3:h]-px[i<N?h+3:h])*(i&&i<N?1:2);
        const b=(px[j?h-3*stride:h]-px[j<N?h+3*stride:h])*(j&&j<N?1:2);
        const inv=1/Math.sqrt(a*a+c*c+b*b);
        nm[v]=a*inv;nm[v+1]=c*inv;nm[v+2]=b*inv;
      }
    }
    if(grid.blend){
      // Every other sample is already an exact parent vertex. The other
      // three cases are horizontal, vertical, and anti-diagonal midpoints.
      // No new height queries, and the flight/planting mesh is untouched.
      const data=grid.morph.array;
      for(let j=0,k=0;j<=N;j++)for(let i=0;i<=N;i++,k++){
        const offset=3*((i&1)-stride*(j&1));
        const mid=k*3+1;
        data[2*k]=-grid.blend;
        data[2*k+1]=i&&j&&i<N&&j<N?.5*(px[mid-offset]+px[mid+offset])-px[mid]:0;
      }
      grid.morph.needsUpdate=true;
    }
    color.needsUpdate=pos.needsUpdate=normal.needsUpdate=true;
    return true;
  }
  // Match decorative details to the actual drawn triangles, including the
  // coarser rings at long range. Physics and navigation still use heightAt.
  function floor(x,z){
    for(const g of grids){
      const u=x/g.step-g.ox,v=z/g.step-g.oz;
      if(u<0||v<0||u>=g.N||v>=g.N)continue;
      const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
      const data=g.pos.array,k=(i+j*g.stride)*3+1,r=g.stride*3;
      return a+b<=1?data[k]*(1-a-b)+data[k+3]*a+data[k+r]*b
        :data[k+r+3]*(a+b-1)+data[k+r]*(1-a)+data[k+3]*(1-b);
    }
    return heightAt(x,z);
  }
  // Dust contacts the triangles actually visible at the selected detail level.
  root.userData.sandFloor=floor;
  const chips=talus(root,quality,floor,relief);
  const drifts=makeDrifts(root,noiseMap,floor),isles=islandRibs(root,mat);
  return {
    root,floor,
    update(x,z,state){
      windClock.value=state?.reduced?0:state?.time||0;
      focus.value.set(x,z);
      let changed=-1;
      const camera=state?.camera;
      const reflection=quality!=='low'&&camera&&!dryZone(state);
      floor.mirror=reflection;
      floor.eyeY=state?.y;
      if(camera){
        view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        frustum.setFromProjectionMatrix(view);
        if(reflection)mirror.setFromProjectionMatrix(view.multiply(flip));
      }
      for(const g of grids){
        const inner=grids[g.i-1];
        const moved=refresh(g,x,z);
        if(moved)changed=g.i;
        if(moved||inner&&(inner.ox!==g.ix||inner.oz!==g.iz))boundRing(g,inner);
        selectRing(g,camera?frustum:null,reflection?mirror:null);
      }
      if(changed>=0){
        floor.revision=(floor.revision||0)+1;
        const outer=grids[changed];
        // Both footprints, allowing for the centre snapped to 2*step.
        const travel=Math.max(Math.abs(x-floor.focusX),Math.abs(z-floor.focusZ));
        floor.radius=(outer.N*.5+1)*outer.step+(travel||0);
        floor.focusX=x;floor.focusZ=z;
      }
      for(let i=changed;i>=0;i--)horizon(grids[i],grids[i+1],sun);
      if(state){
        drifts.update(state);
        chips.update(state,frustum,reflection?mirror:null,changed>=0);
      }
      if(camera)isles.update(x,z,frustum,reflection?mirror:null);
      else if(Number.isFinite(state?.yaw))isles.update(x,z,null,null,state.yaw);
    },
    dispose(){chips.dispose();drifts.dispose();isles.dispose();grids.forEach(g=>g.geom.dispose());mat.dispose();if(!rockShade)relief.dispose();}
  };
}
