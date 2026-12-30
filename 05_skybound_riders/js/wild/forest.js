import * as T from '../../vendor/three/three.module.js';
import {lotSize} from './stands.js?v=r52-ar122';
import {meadowStream,sprays,fieldStrip,grassTuft} from './meadow.js?v=r52-ar122';
import {clamp,randomSeed,TAU,disposeTree} from '../math.js?v=r52-ar122';

function canopy(pine,close){
  const coords=[],uv=[],idx=[];
  function panel(angle,base,h,w,x,z,lean,v0=0,v1=1){
    const offset=coords.length/3,co=Math.cos(angle),si=Math.sin(angle);
    const cuts=close&&base<0?2:1;
    for(let j=0;j<=cuts;j++){
      const k=j/cuts;
      for(let i=0;i<=cuts;i++){
        const t=i/cuts,px=(t-(pine?.5:.444))*w,pz=k*lean+Math.sin(t*Math.PI)*lean*.34;
        coords.push(x+px*co-pz*si,base+h*k,z+px*si+pz*co);
        uv.push(t,v0+(v1-v0)*k);
        if(i&&j){
          const b=offset+j*(cuts+1)+i;
          idx.push(b-1,b-cuts-2,b,b,b-cuts-2,b-cuts-1);
        }
      }
    }
  }
  for(let i=0;i<(close?3:2);i++)panel(i*Math.PI/(close?3:2),pine?-.048:-.1,pine?1.06:1.18,1,0,0,close?.057:0);
  if(close){
    // Branch clusters angled upward and outward so the crown has depth from above.
    for(let i=0;i<7;i++){
      const a=i*2.39996;
      const y=pine?.16+i*.098:.30+i*.068;
      const width=pine?(1-y)*.71:.46+Math.sin(i*1.2)*.11;
      const d=pine?.122:(.19+.05*Math.cos(i*2.12));
      panel(a,y,pine?.214:.26,width,-Math.sin(a)*d,Math.cos(a)*d,pine?width*.28:.14,pine?.48:.57,1);
    }
  }
  const geom=new T.BufferGeometry();
  geom.setIndex(idx);
  geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return geom;
}

function leaves(map,time,kind,quality,shade){
  const close=kind==='meadow',mid=kind==='drifts',field=close||mid;
  const lo=quality==='low',hi=quality==='high';
  const end=lo?'19.,34.':hi?'43.,65.':'32.,56.';
  const start=lo?'9.,23.':hi?'21.,45.':'16.,34.';
  const far=lo?'68.,101.':hi?'112.,155.':'93.,132.';
  const mat=new T.MeshBasicMaterial({map,alphaTest:field?.32:.43,side:T.DoubleSide});
  const trees=field?'':'varying float maritime;';
  mat.customProgramCacheKey=()=>'leaves-'+kind+quality;
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shade.uniforms);
    shader.uniforms.breeze=time;
    shader.vertexShader=trees+shade.header+'uniform float breeze; varying vec4 growth;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 origin=instanceMatrix[3].xyz;
      float pulse=breeze+origin.x*.098+origin.z*.168;
      float oscillation=sin(pulse)+.32*sin(pulse*1.86+origin.x*.57);
      float height=clamp(position.y,0.,1.);
      float sunward=max(0.,dot(normalize(origin-cameraPosition),woodSun));
      growth=vec4(height,sunward,0.,oscillation);
      ${field?`
        float range=length(origin-cameraPosition);
        float visibility=${mid?`smoothstep(${start},range)*(1.-smoothstep(${far},range))`:`1.-smoothstep(${end},range)`};
        transformed.y=transformed.y*visibility-.12*(1.-visibility);
        growth.z=crownOcclusion(origin.xz);
        transformed.x+=height*height*oscillation*${mid?'.035':'.113'};
      `:`
        // Root stays fixed. The branch and its subsidiary cards share a gust.
        transformed.x+=height*height*oscillation*.014;
        growth.z=.5+.5*dot((instanceMatrix*vec4(position.x,0.,position.z,0.)).xz,
          woodSun.xz)/max(length(instanceMatrix[0].xyz)*.5,.1);
        growth.w=smoothstep(720.,1030.,origin.y);
        maritime=(1.-smoothstep(5900.,8540.,origin.z))*(1.-smoothstep(570.,810.,origin.y));
      `}
    `);
    shader.fragmentShader=trees+'varying vec4 growth;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      float height=growth.x;
      float light=growth.y*growth.y;
      vec3 ink=vec3(1.);
      #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
        ink=vColor.rgb;
      #endif
      vec3 albedo=diffuseColor.rgb;
      ${field?`
        float petal=smoothstep(.003,.063,albedo.r-albedo.g*.93);
        float luma=max(albedo.r,albedo.b);
        vec3 blossom=vec3(.78,.012,.007)*(.12+.97*luma)*ink.r;
        vec3 foliage=albedo*vec3(.89,1.31,.59)*ink.g;
        ${mid?`diffuseColor.a*=1.-petal*(1.-smoothstep(.15,.54,ink.b));
        diffuseColor.a*=smoothstep(.006,.11,min(vMapUv.x,1.-vMapUv.x));`:''}
        diffuseColor.rgb=mix(foliage,blossom,petal);
        diffuseColor.rgb*=(.14+height*(.72+.34*light+.19*growth.w))*(1.-growth.z*.81);
      `:`
        ${kind==='maple'?`
          float lum=dot(albedo,vec3(.56,.31,.13));
          if(ink.b>1.4)albedo=mix(vec3(.31,.64,.087),vec3(.34,.73,.166),maritime)*lum;
          else albedo*=vec3(.88,.67,.71);
          ink.b=min(ink.b,1.);
        `:''}
        ${kind==='pine'?`
          // In sea haze, the cool inner needles dominate. Restrict warm
          // backlighting to the tips so the whole crown cannot turn yellow.
          float pineValue=dot(albedo,vec3(.29,.59,.12));
          float leaf=smoothstep(.018,.19,pineValue);
          vec3 spruce=vec3(.43,1.02,.33)*pineValue*1.12+vec3(.013,.019,.008);
          albedo=mix(albedo,spruce,maritime*(.78+.21*leaf));
        `:''}
        float sided=clamp(growth.z,0.,1.);
        float top=.16+.92*smoothstep(.07,1.,height);
        float canopy=(.55+.61*sided)*top;
        vec3 rim=vec3(1.52,.77,.32)*light*sided*height;
        rim*=1.-maritime*(1.-.45*smoothstep(.41,.87,sided));
        diffuseColor.rgb=albedo*ink*(vec3(canopy)+rim);
        // A light frost on exposed upper branches catches the same cool
        // skylight as the adjacent snow. The valley keeps its amber haze.
        float rime=growth.w*smoothstep(.24,.98,height)*smoothstep(.015,.205,albedo.g);
        diffuseColor.rgb+=vec3(.38,.48,.77)*rime*(.43+.68*sided);
      `}
      float haze=1.-exp(-vFogDepth*${field?'.00024':'.00073'});
      diffuseColor.rgb+=vec3(.006,.004,.009);
      vec3 mist=vec3(.54,.375,.283);
      ${field?'':'mist=mix(mist,vec3(.108,.167,.171),maritime);mist=mix(mist,vec3(.055,.102,.207),growth.w);'}
      diffuseColor.rgb=mix(diffuseColor.rgb,mist,haze*.74);
    `);
  };
  return mat;
}
const source=id=>new URL('../../assets/runtime/pic/world/skybound_riders_environment'+id+'.webp',import.meta.url).href;
export async function loadFoliage(){
  const loader=new T.TextureLoader();
  const results=await Promise.allSettled(['02_fir','03_maple','04_meadow'].map(async id=>{
    const t=await loader.loadAsync(source(id));
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;
    return t;
  }));
  if(results.some(r=>r.status==='rejected')){
    results.forEach(r=>r.value?.dispose());throw Error('Forest texture unavailable');
  }
  return results.map(r=>r.value);
}
function blades(){
  const p=[],uv=[],c=[],idx=[],rnd=randomSeed(452);
  for(let i=0;i<11;i++){
    const x=rnd()*2-1,z=rnd()*2-1,y=.38+rnd()*.55;
    const a=rnd()*TAU,t=.009+rnd()*.014,dx=Math.cos(a)*t,dz=Math.sin(a)*t;
    p.push(x-dx,0,z-dz,x+dx,0,z+dz,x+dz*7,y,z-dx*7);
    c.push(.018,.033,.006,.034,.049,.013,.27,.35,.036);
    uv.push(-1,0,-1,0,-1,1);idx.push(3*i,3*i+1,3*i+2);
  }
  for(let i=0;i<2;i++){
    const angle=i*1.47,x=Math.cos(angle),z=Math.sin(angle),base=p.length/3;
    for(let y=0;y<=1;y++)for(const side of [-1,1]){
      const w=side*(.96+y*.13);
      p.push(x*w+y*.092,y*.91,z*w-y*.06);
      uv.push(side===1?1:0,y);c.push(.81,.93,.82);
    }
    idx.push(base,base+1,base+2,base+2,base+1,base+3);
  }
  const g=new T.BufferGeometry();
  for(const [name,arr,n] of [['position',p,3],['color',c,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
  g.setIndex(idx);return g;
}

export function makeForest(surface,quality,[fir,autumn,meadow],stands,treeShade){
  const root=new T.Group();
  surface.add(root);
  const low=quality==='low',high=quality==='high';
  const span=low?7:high?16:12;
  const time={value:0};
  const mats=[fir,autumn,meadow,fieldStrip()].map((map,i)=>
    leaves(map,time,['pine','maple','meadow','drifts'][i],quality,treeShade));
  function mesh(name,g,m,n){
    const obj=new T.InstancedMesh(g,m,n);
    obj.name=name;
    obj.count=0;
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    obj.frustumCulled=false;root.add(obj);return obj;
  }
  const cap=(span*2+1)**2*29;
  const far=[0,1].map(i=>mesh('stands-'+i,canopy(!i,false),mats[i],cap));
  const close=[0,1].map(i=>mesh('branches-'+i,canopy(!i,true),mats[i],1700));
  const bark=new T.MeshLambertMaterial({color:0x513421});
  const trunk=mesh('bark',new T.CylinderGeometry(.012,.044,1,7).translate(0,.39,0),bark,2450);
  const strips=mesh('Poppy banks',sprays(),mats[3],low?1184:high?2752:2000);
  const petals=mesh('lupine',sprays(),mats[2],low?1520:high?10600:5600);
  const green=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,map:grassTuft(),alphaTest:.36});
  green.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,treeShade.uniforms);
    shader.uniforms.wind=time;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      if(vMapUv.x>=0.)diffuseColor*=texture2D(map,vMapUv);
    `);
    shader.vertexShader=treeShade.header+'uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float range=length(instanceMatrix[3].xz-cameraPosition.xz);
      float fade=1.-smoothstep(${low?'17.,33.':high?'41.,65.':'31.,54.'},range);
      transformed.y=position.y*fade-.15*(1.-fade);
      vec3 origin=instanceMatrix[3].xyz;
      float w=wind+origin.x*.098+origin.z*.168;
      float gust=sin(w)+.32*sin(w*1.86+origin.x*.57);
      float bending=position.y*position.y;
      vec2 axis=normalize(instanceMatrix[0].xz);
      vec2 windDir=vec2(.11+.15*gust,.054*cos(w));
      transformed.xz+=bending*vec2(dot(axis,windDir),dot(vec2(-axis.y,axis.x),windDir));
      vColor.rgb*=(1.-.82*crownOcclusion(origin.xz))*(1.+bending*(.57+.42*gust));
    `);
  };
  const grass=mesh('meadow-grasses',blades(),green,low?2200:high?15700:8400);
  const active=[...far,...close,trunk];
  const dummy=new T.Object3D(),tint=new T.Color();
  function place(obj,x,y,z,w,h,d,yaw,color){
    if(obj.count>=obj.instanceMatrix.count)return;
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=yaw;
    dummy.updateMatrix();
    obj.setMatrixAt(obj.count,dummy.matrix);
    if(color)obj.setColorAt(obj.count,color);
    obj.count++;
  }
  function upload(obj){
    // Above the snowline a species can have zero members. Never submit
    // that batch before setColorAt has allocated its instancing attribute.
    obj.visible=obj.count>0;
    if(!obj.visible)return;
    obj.instanceMatrix.needsUpdate=true;
    if(obj.instanceColor)obj.instanceColor.needsUpdate=true;
  }
  let cx,cz;
  function populate(x,z){
    const a=Math.floor(x/lotSize),b=Math.floor(z/lotSize);
    if(a===cx&&b===cz)return;
    cx=a;cz=b;
    stands.prune(x,z,span+2);
    treeShade.reset((a+.5)*lotSize,(b+.5)*lotSize);
    for(const obj of active)obj.count=0;
    for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++){
      if(i*i+j*j>span*span)continue;
      const near=Math.abs(i)<=1&&Math.abs(j)<=1;
      for(const tree of stands.region(a+i,b+j)){
        const {x,y,z,w,h,rot,maple,green,shade:v}=tree;
        const obj=(near?close:far)[maple?1:0];
        const ease=clamp((i*i+j*j)/(span*span));
        const depth=near?0:Math.min(13,1.1+ease*22);
        const sat=.49+.65*v;
        if(green||maple&&v<.18)tint.setRGB(sat,sat,2);
        else if(maple)tint.setRGB(sat*.84,.39+v**2*1.82,sat*.57);
        else tint.setRGB(sat*1.17,sat*1.32,sat*1.09);
        const shore=clamp((7800-z)/1800)*clamp((660-y)/190);
        const width=w*(1+shore*(maple?.11:.26));
        place(obj,x,y-depth,z,width,h,width,rot,tint);
        // Low branching, from the same trunk. No new tree or collision
        // volume, and no extra draw call. Cluster colours vary by stand.
        if(shore>.1&&!maple&&v>.39&&h>16&&i*i+j*j<18){
          const bough=(near?close:far)[1];
          tint.setRGB(.66*sat,.79*sat,2.1);
          const scale=shore*width*(.84+.66*v);
          place(bough,x,y-depth,z,scale,Math.min(h*.65,scale*1.29),scale,rot+1.35,tint);
        }
        if(Math.abs(i)<=2&&Math.abs(j)<=2)treeShade.stamp(tree);
        if(near){
          place(trunk,x,y,z,w,h*.64,w,rot);
        }
      }
    }
    treeShade.upload();
    active.forEach(upload);
  }
  const field=meadowStream(grass,petals,strips,quality);
  return {
    stands,
    update({x,y,z,time:t=0,reduced}){
      time.value=t*(reduced?.33:1.65);
      root.visible=z> -4880;
      if(root.visible){populate(x,z);field.update(x,y,z);}
    },
    dispose(){field.dispose();disposeTree(root);stands.lots.clear();}
  };
}
