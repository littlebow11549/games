import * as T from '../../vendor/three/three.module.js';
import { heightAt, terrainColor, falls } from './land.js?v=r52-ar122';
import {islandRibs} from './island-ribs.js?v=r52-ar122';
import { outcropHeader } from './outcrop-light.js?v=r52-ar122';
import {makeStone,strata} from './strata.js?v=r52-ar122';
import {makeDrifts} from './wind-sand.js?v=r52-ar122';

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

// Each outer ring is an octant strip. Its indices can wrap once around the
// hole, so a turn only changes the draw range. No reallocations, no extra
// draw calls, and the reflected camera remains covered.
function ringIndices(grid,inner){
  const {N,stride,indices,regions,pos}=grid,idx=indices.array,xyz=pos.array;
  let end=0;
  function block(x0,z0,x1,z1,region){
    region.start=end;
    let minY=Infinity,maxY=-Infinity;
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const a=j*stride+i,b=a+stride,y=xyz[a*3+1];
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      if(i===x1||j===z1)continue;
      idx[end++]=a;idx[end++]=b;idx[end++]=a+1;
      idx[end++]=a+1;idx[end++]=b;idx[end++]=b+1;
    }
    region.box.min.set((x0+grid.ox)*grid.step,minY-1,(z0+grid.oz)*grid.step);
    region.box.max.set((x1+grid.ox)*grid.step,maxY+1,(z1+grid.oz)*grid.step);
    region.end=end;
  }
  if(inner){
    const l=inner.ox/2-grid.ox,t=inner.oz/2-grid.oz;
    const r=l+inner.N/2,b=t+inner.N/2;
    block(0,0,l,t,regions[0]);block(l,0,r,t,regions[1]);block(r,0,N,t,regions[2]);
    block(r,t,N,b,regions[3]);block(r,b,N,N,regions[4]);block(l,b,r,N,regions[5]);
    block(0,b,l,N,regions[6]);block(0,t,l,b,regions[7]);
    idx.copyWithin(end,0,end);
    grid.ix=inner.ox;grid.iz=inner.oz;
  }else block(0,0,N,N,regions[0]);
  grid.count=end;
  indices.needsUpdate=true;
}

function selectArc(grid,frustum,mirror){
  const {mesh,geom,regions,count}=grid;
  mesh.visible=true;
  if(!frustum||!grid.i){
    geom.setDrawRange(0,count);
    return;
  }
  let mask=0;
  for(let i=0;i<8;i++){
    const box=regions[i].box;
    if(frustum.intersectsBox(box)||mirror?.intersectsBox(box))mask|=1<<i;
  }
  if(!mask){mesh.visible=false;return;}
  let gap=0,hidden=0,first=0;
  for(let i=0;i<16;i++){
    gap=(mask&(1<<(i&7)))?0:gap+1;
    if(gap>hidden){hidden=gap;first=(i+1)&7;}
  }
  const last=first+7-hidden;
  const start=regions[first].start;
  geom.setDrawRange(start,regions[last&7].end+(last>7?count:0)-start);
}

export function buildSurface(quality,noiseMap,sun,treeShade,rockShade) {
  const root=new T.Group(),windClock={value:0};
  const mat=quality==='low'?new T.MeshLambertMaterial({vertexColors:true})
    :new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  if(quality==='low')mat.defines={COMPACT_STRATA:1};
  const relief=rockShade?rockShade.uniforms.rockRelief.value:makeStone(noiseMap);
  mat.onBeforeCompile=shader=>{
    shader.uniforms.windMap={value:noiseMap};
    shader.uniforms.windClock=windClock;
    shader.uniforms.plunge={value:new T.Vector2(falls.x,falls.z)};
    shader.uniforms.sunDir={value:sun};
    shader.uniforms.rockRelief={value:relief};
    Object.assign(shader.uniforms,treeShade?.uniforms,rockShade?.uniforms);
    shader.vertexShader='varying vec3 vLand,vFacing; attribute float shelter,crag; varying float vShade;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      if(crag>0.){
        float dist=length(position.xz-cameraPosition.xz);
        float show=smoothstep(128.,810.,dist)*(1.-smoothstep(5020.,7100.,dist));
        transformed.y-=crag*(1.-show);
      }
      vLand=transformed;vFacing=normal;vShade=shelter;`);
    shader.fragmentShader=strata+(rockShade?outcropHeader:'')+(treeShade?.header||'')+
      'varying vec3 vLand,vFacing; varying float vShade; uniform sampler2D windMap; uniform vec3 sunDir; uniform float windClock; uniform vec2 plunge;\n'+shader.fragmentShader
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
    }
    float alpine=smoothstep(610.,1070.,vLand.y)*(1.-dune);
    float exposure=max(shelf,alpine);
    float sand=dune*(1.-shelf);
    float sparkle=0.,snow=0.;
    vec3 relief=vec3(0.);
    if(sand>.001){
      // Wind-sculpted dunes. The lee face is steeper than the sunlit
      // slope. Vary the amplitude and reject subpixel corrugations.
      vec2 axis=vec2(dot(tc,vec2(.83,.56)),dot(tc,vec2(-.56,.83)));
      float phase=axis.x*9.32+weather.g*17.8+ground.g*4.1+ground.b*1.62;
      float coarse=phase*.504+ground.g*1.58;
      float wind=(sin(phase)+.34*cos(2.*phase))*(1.-smoothstep(.38,2.34,fwidth(phase)));
      float ripples=wind*.63+sin(coarse)*.55*(1.-smoothstep(.54,2.23,fwidth(coarse)));
      ripples*=.28+smoothstep(.34,.73,ground.g+.19*grain.g);
      vec3 scud=texture2D(windMap,axis*vec2(.004,.024)+weather.bg*.032-vec2(windClock*.041,0.)).rgb;
      float slip=smoothstep(.43,.86,scud.g+.19*(scud.b-.5))*(1.-smoothstep(110.,390.,eyeDistance));
      float grainLight=.92+.27*(grain.r-.5)+.34*(ground.g-.5)+.16*(ground.b-.5)+.32*(weather.g-.5);
      float lee=smoothstep(-.04,.2,lit);
      vec3 ochre=mix(vec3(.51,.51,.72),vec3(1.43,1.11,.89),lee)*grainLight;
      diffuseColor.rgb*=mix(vec3(1.),ochre*(1.+ripples*.14+slip*.32),sand);
      relief+=vec3(-.83,0.,-.56)*ripples*.074*sand;
      sparkle=sand*(.035*slip+.14*smoothstep(.84,.999,grain.r))*lee;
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
    }
    if(exposure>.001){
      vec3 stoneNormal;
      vec3 detail=escarpment(vLand,face,weather,dune,stoneNormal);
      vec3 slate=mix(vec3(.024,.027,.052),vec3(.38,.282,.205),detail.r);
      vec3 rust=mix(vec3(.095,.021,.017),vec3(.58,.175,.051),smoothstep(.2,.87,detail.r));
      vec3 stone=mix(slate,rust,dune)*detail.g;
      if(littoral>.001){
        vec2 cliffUV=vec2(tc.x-.44*tc.y,vLand.y*.42+.29*tc.y)*.0024+weather.bg*.064;
        vec4 fissure=texture2D(rockRelief,cliffUV);
        float cut=smoothstep(.35,.86,.65*fissure.b+.4*detail.r);
        vec3 basalt=mix(vec3(.019,.025,.043),vec3(.355,.306,.285),cut);
        vec3 lichen=vec3(.057,.086,.024)*(.48+ground.g);
        float moss=smoothstep(.47,.78,upness*.42+fissure.b*.29+weather.g*.48-.12);
        stone=mix(stone,mix(basalt,lichen,moss)*detail.g*(.39+.72*fissure.a),littoral);
        stoneNormal+=vec3(fissure.r-.5,fissure.g-.5,.5-fissure.r)*littoral;
      }
      vec2 bank=tc-plunge;
      if(abs(bank.x)<590.&&abs(bank.y)<580.){
        float foam=1.-smoothstep(118.,489.,length(bank));
        vec3 fault=texture2D(rockRelief,vec2((bank.x+bank.y*.39)*.0134,vLand.y*.0043)+weather.bg*.052).rgb;
        float moss=smoothstep(.43,.74,fault.b+ground.g*.26+upness*.31-.19);
        vec3 wall=mix(vec3(.086,.066,.057),vec3(.048,.079,.032),moss);
        stone=mix(stone,wall*(.41+1.85*fault.b)*detail.g*(.67+.59*detail.r),foam);
        stoneNormal+=vec3(fault.r-.5,fault.g-.5,.0)*foam*1.6;
      }
      // Snow gathers on shelves. Cooler exposed rock shows through the
      // steep ribs of a ridge instead of coating all the peaks in gray.
      if(alpine>.001&&littoral<.999){
        vec4 ribs=texture2D(rockRelief,tc*.000574+vec2(vLand.y*.00014,-vLand.y*.000072)+weather.gb*.017);
        vec4 vein=texture2D(rockRelief,vec2(.8*tc.x+.6*tc.y,.6*tc.x-.8*tc.y)*vec2(.00191,.00098)+vLand.y*.000135);
        float flake=ribs.b*.73+vein.b*.62-.16+(.12*detail.r-.06);
        vec3 reliefAxis=vec3(ribs.r+vein.r-1.,.0,ribs.g+vein.g-1.);
        stoneNormal+=reliefAxis*.74;
        float line=vLand.y+(upness-.64)*890.+(weather.g-.5)*590.+(flake-.52)*670.;
        snow=alpine*smoothstep(1110.,1370.,line)*smoothstep(.18,.4,flake+upness*.085);
        vec3 ice=mix(vec3(.63,.73,.94),vec3(.99,1.,1.08),smoothstep(-.32,.16,lit));
        stone*=.37+.99*flake;
        stone=mix(stone,ice*(.71+.19*detail.g+.39*flake+.17*(ground.g-.5)),snow);
      }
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
        ${rockShade?'outgoingLight*=mix(vec3(1.),vec3(.29,.39,.64),dune*stoneShade(vLand,eyeDistance));':''}
        float veil=(1.-exp(-eyeDistance*.00112))*dune;
        outgoingLight=mix(outgoingLight,vec3(.59,.273,.138)+vec3(.88,.59,.29)*backlight,veil*.67);
        outgoingLight+=vec3(.26,.14,.051)*backlight*smoothstep(8.,74.,eyeDistance)*dune;
      }
      if(dune<.999){
        ${treeShade?.glsl||''}
        if(littoral>.001){
          float rim=smoothstep(.46,1.,1.-max(0.,dot(-direction,face)));
          float glint=.24+.76*pow(toSun,8.);
          vec3 stoneGlow=vec3(1.,.687,.35)*(.018+.091*rim)*glint;
          outgoingLight+=littoral*shelf*(diffuseColor.rgb*vec3(.22,.19,.26)+stoneGlow*rim);
          float mist=(1.-smoothstep(8.,379.,vLand.y+135.*(weather.g-.5)))*smoothstep(245.,2310.,eyeDistance);
          vec3 spray=mix(vec3(.042,.123,.18),vec3(.43,.311,.275),glint*.71);
          outgoingLight=mix(outgoingLight,spray,mist*littoral*.43);
        }
        float haze=1.-exp(-eyeDistance*.00021);
        vec3 distanceTint=mix(vec3(.087,.139,.258),vec3(.51,.39,.37),pow(toSun,5.));
        outgoingLight=mix(outgoingLight,distanceTint,(1.-dune)*haze*.47);
      }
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
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vapor,mist*(.95-.16*belt));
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
    geom.setAttribute('crag',new T.BufferAttribute(new Uint8Array(size),1));
    const mesh=new T.Mesh(geom,mat);
    mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    mesh.name='land-'+i;
    root.add(mesh);
    const regions=Array.from({length:i?8:1},()=>({box:new T.Box3()}));
    const indices=new T.BufferAttribute(new Uint16Array((i?12:6)*N*N),1).setUsage(T.DynamicDrawUsage);
    geom.setIndex(indices);
    grids.push({i,N,stride,mesh,geom,pos,color,normal,step,indices,regions,shade,ox:NaN,oz:NaN,
      skyline:new Float32Array(size),cache:new Float32Array(size*4)});
  }

  function refresh(grid,x,z){
    const {N,stride,pos,color,step,normal,cache}=grid;
    const ox=Math.round(x/(step*2))*2-N/2,oz=Math.round(z/(step*2))*2-N/2;
    const dx=ox-grid.ox,dz=oz-grid.oz;
    const moved=dx!==0||dz!==0;
    if(!moved)return false;
    grid.ox=ox;grid.oz=oz;
    // A toroidal cache stores exact heights and colours, never stitched edge values.
    // Shifting by one strip resamples only the new area. Teleports replace the full cache.
    const col=[];
    const px=pos.array,cl=color.array,nm=normal.array;
    const sx=(ox%stride+stride)%stride,sz=(oz%stride+stride)%stride;
    for(let j=0,v=0;j<=N;j++){
      const wz=(oz+j)*step,row=((sz+j)%stride)*stride;
      const reuseRow=j+dz>=0&&j+dz<=N;
      for(let i=0;i<=N;i++,v+=3){
        const wx=(ox+i)*step;
        const slot=(row+(sx+i)%stride)*4;
        if(!reuseRow||i+dx<0||i+dx>N){
          const y=heightAt(wx,wz);
          col.length=0;
          terrainColor(wx,y,wz,col);
          cache[slot]=y;cache[slot+1]=col[0];cache[slot+2]=col[1];cache[slot+3]=col[2];
        }
        px[v]=wx;px[v+1]=cache[slot];px[v+2]=wz;
        cl[v]=cache[slot+1];cl[v+1]=cache[slot+2];cl[v+2]=cache[slot+3];
      }
    }
    // Coarse and fine levels meet at the even samples. No gap in the triangles or colours.
    function edge(index,b){
      const k=3*index;
      px[k+1]=(px[k+1-b]+px[k+1+b])*.5;
      for(let c=k;c<k+3;c++)cl[c]=(cl[c-b]+cl[c+b])*.5;
    }
    for(let k=1;k<N;k+=2){
      edge(k,3);edge(N*stride+k,3);
      edge(k*stride,3*stride);edge(k*stride+N,3*stride);
    }
    // Central differences also cover masked inner vertices as the cut-out moves.
    for(let j=0,v=0;j<=N;j++)for(let i=0;i<=N;i++,v+=3){
      const h=v+1;
      const a=(px[i?h-3:h]-px[i<N?h+3:h])*(i&&i<N?1:2);
      const b=(px[j?h-3*stride:h]-px[j<N?h+3*stride:h])*(j&&j<N?1:2);
      const c=step*2,inv=1/Math.sqrt(a*a+c*c+b*b);
      nm[v]=a*inv;nm[v+1]=c*inv;nm[v+2]=b*inv;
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
  const drifts=makeDrifts(root,noiseMap,floor),isles=islandRibs(root,mat);
  return {
    root,floor,
    update(x,z,state){
      windClock.value=state?.reduced?0:state?.time||0;
      let changed=-1;
      const camera=state?.camera;
      const reflection=quality!=='low'&&camera;
      if(camera){
        view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        frustum.setFromProjectionMatrix(view);
        if(reflection)mirror.setFromProjectionMatrix(view.multiply(flip));
      }
      for(const g of grids){
        const inner=grids[g.i-1];
        const moved=refresh(g,x,z);
        if(moved)changed=g.i;
        if(!g.count||inner&&(moved||inner.ox!==g.ix||inner.oz!==g.iz))ringIndices(g,inner);
        selectArc(g,camera?frustum:null,reflection?mirror:null);
      }
      for(let i=changed;i>=0;i--)horizon(grids[i],grids[i+1],sun);
      if(state)drifts.update(state);
      if(camera)isles.update(x,z,frustum,reflection?mirror:null);
    },
    dispose(){drifts.dispose();isles.dispose();grids.forEach(g=>g.geom.dispose());mat.dispose();if(!rockShade)relief.dispose();}
  };
}
