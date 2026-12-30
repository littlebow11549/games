import * as T from '../../vendor/three/three.module.js';
import { heightAt, terrainColor } from './land.js';

// Directional shadows fade before the orthographic map cuts off across the sand.
const lightChunk=T.ShaderChunk.lights_fragment_begin.replace(
  'directionalLightShadow.shadowIntensity,',
  'directionalLightShadow.shadowIntensity*(1.-smoothstep(.36,.493,max(abs(vDirectionalShadowCoord[ i ].x-.5),abs(vDirectionalShadowCoord[ i ].y-.5)))),'
);

export function buildSurface(quality,noiseMap,sun) {
  const root=new T.Group();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.windMap={value:noiseMap};
    shader.uniforms.sunDir={value:sun};
    shader.vertexShader='varying vec3 vLand; varying float upness;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vLand=position;upness=normal.y;');
    shader.fragmentShader='varying vec3 vLand; varying float upness; uniform sampler2D windMap; uniform vec3 sunDir;\n'+shader.fragmentShader
    .replace('#include <lights_fragment_begin>',lightChunk)
    .replace('#include <opaque_fragment>',`
      float backlight=pow(toSun,8.)*dune;
      float veil=(1.-exp(-eyeDistance*.00091))*dune;
      outgoingLight=mix(outgoingLight,vec3(.58,.314,.196)+vec3(.74,.47,.26)*backlight,veil*.68);
      outgoingLight+=vec3(.26,.17,.103)*backlight*smoothstep(1.,40.,eyeDistance);
      #include <opaque_fragment>
    `)
    .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 tc=vLand.xz;
    vec3 weather=texture2D(windMap,tc*.00034).rgb;
    vec3 ground=texture2D(windMap,tc*.0114).rgb;
    vec3 grain=texture2D(windMap,tc*.137+weather.bg*.08).rgb;
    float eyeDistance=length(vLand-cameraPosition);
    float dune=1.-smoothstep(-4750.,-2800.,vLand.z);
    float wind=dot(tc,vec2(.662,.295))*10.+weather.g*13.+ground.b*1.9+sin(tc.x*.47)*1.3;
    float ripple=(sin(wind)*.57+sin(wind*.474+.4)*.43)*(1.-smoothstep(.27,2.6,fwidth(wind)));
    float micro=(grain.r-.5)*.29+(ground.b-.5)*.31+dune*ripple*.25;
    float detail=mix(micro,(ground.g-.5)*.32,smoothstep(11.,130.,eyeDistance));
    float layer=vLand.y*.68+weather.g*3.1+ground.r*.54;
    float erosion=abs(sin(layer));
    float seam=smoothstep(.77,.99,erosion)*smoothstep(135.,273.,vLand.y)*(1.-smoothstep(.1,1.52,fwidth(layer)));
    float shelf=smoothstep(.11,.52,1.-upness+(weather.g-.5)*.37);
    vec3 shale=texture2D(windMap,vec2(tc.x*.0027+tc.y*.0031,vLand.y*.009)+weather.bg*.13).rgb;
    vec3 slate=mix(vec3(.052,.047,.059),vec3(.34,.274,.208),shale.g*.63+weather.g*.49);
    float beds=sin(vLand.y*.078+shale.g*2.4+weather.g*4.);
    vec3 rust=mix(vec3(.079,.021,.029),vec3(.51,.193,.068),
      smoothstep(.22,.77,shale.g+.17*beds+.08*(ground.g-.5)));
    float outcrop=clamp(shelf*1.44+.6*smoothstep(.24,.93,shale.g)*shelf,0.,1.);
    float alpine=smoothstep(1190.,1970.,vLand.y+weather.g*320.);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(slate,rust,dune),outcrop*(1.-alpine*.45));
    float grass=(1.-dune)*smoothstep(2.,10.,vLand.y)*(1.-smoothstep(680.,1190.,vLand.y))*(1.-shelf);
    vec3 meadow=mix(vec3(.29,.42,.23),vec3(1.38,1.22,.64),clamp(.58*ground.g+.34*weather.g+grain.g*.18,0.,1.));
    diffuseColor.rgb*=mix(vec3(1.),meadow,grass);
    diffuseColor.rgb*=1.+detail+.23*(weather.r-.5)+.36*(weather.g-.5)-seam*.26+(shale.b-.5)*.35*shelf;
    float toSun=max(0.,dot(normalize(vLand-cameraPosition),sunDir));
    diffuseColor.rgb+=vec3(.142,.071,.023)*pow(toSun,6.)*smoothstep(15.,500.,eyeDistance);
    `);
  };
  const N=quality==='high'?72:quality==='low'?36:52;
  const levels=quality==='low'?8:quality==='high'?9:8;
  const grids=[];
  const stride=N+1,size=stride*stride;
  for(let i=0;i<levels;i++){
    const step=(quality==='low'?10:quality==='high'?3:5)*2**i;
    const geom=new T.BufferGeometry();
    const attribute=name=>{
      const attr=new T.BufferAttribute(new Float32Array(size*3),3);
      geom.setAttribute(name,attr.setUsage(T.DynamicDrawUsage));
      return attr;
    };
    const pos=attribute('position'),color=attribute('color'),normal=attribute('normal');
    const mesh=new T.Mesh(geom,mat);
    mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    mesh.name='land-'+i;
    root.add(mesh);
    const indices=new T.BufferAttribute(new Uint16Array(6*N*N),1).setUsage(T.DynamicDrawUsage);
    geom.setIndex(indices);
    grids.push({i,mesh,geom,pos,color,normal,step,indices,ox:NaN,oz:NaN,cache:new Float32Array(size*4)});
  }

  function refresh(grid,x,z,inner){
    const {geom,pos,color,step,normal,indices,cache}=grid;
    const ox=Math.round(x/(step*2))*2-N/2,oz=Math.round(z/(step*2))*2-N/2;
    const dx=ox-grid.ox,dz=oz-grid.oz;
    const moved=dx!==0||dz!==0;
    if(!grid.indexed || (inner&&(inner.ox!==grid.ix||inner.oz!==grid.iz||moved))){
      const left=inner?inner.ox/2-ox:0,top=inner?inner.oz/2-oz:0;
      const right=left+N/2,bottom=top+N/2;
      const idx=indices.array;
      let k=0;
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){
        if(inner&&i>=left&&i<right&&j>=top&&j<bottom) continue;
        const a=j*stride+i,b=a+stride;
        idx[k++]=a;idx[k++]=b;idx[k++]=a+1;
        idx[k++]=a+1;idx[k++]=b;idx[k++]=b+1;
      }
      geom.setDrawRange(0,k);
      indices.needsUpdate=true;
      grid.indexed=true;grid.ix=inner?.ox;grid.iz=inner?.oz;
    }
    if(!moved)return;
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
  }
  return {
    root,
    update(x,z){for(const g of grids)refresh(g,x,z,grids[g.i-1]);},
    dispose(){grids.forEach(g=>g.geom.dispose());mat.dispose();}
  };
}
