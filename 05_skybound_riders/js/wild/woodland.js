import * as T from '../../vendor/three/three.module.js';
import {fieldHeader,flowerBank,meadowMap,turfMap,prepareMeadow} from './meadow-bloom.js?v=r55-flight';

// A rolling world-space canopy projection. Anchor both the ground and the
// plants to the same texels; no decals floating above cliffs or the water.
export function woodland(sun){
  const n=192,mask=new Uint8Array(n*n);
  const map=new T.DataTexture(mask,n,n,T.RedFormat);
  map.magFilter=map.minFilter=T.LinearFilter;
  const origin=new T.Vector2();
  const uniforms={understory:{value:map},shadeOrigin:{value:origin},woodSun:{value:sun},
    blooms:{value:null},turf:{value:null},passage:{value:new T.Vector4(0,0,0,-1)},slipstream:{value:new T.Vector4(0,0,18,1)}};
  function prepare(x,z){
    if(uniforms.turf.value)return;
    const distance=Math.max(Math.abs(x-384),Math.abs(z-13872));
    if(distance>4660||!prepareMeadow(distance<1460))return;
    uniforms.blooms.value=meadowMap();
    uniforms.turf.value=turfMap();
  }
  const header=fieldHeader+`
    uniform vec3 woodSun;
    uniform sampler2D understory;
    uniform sampler2D turf;
    uniform vec2 shadeOrigin;
    float crownOcclusion(vec2 p) {
      vec2 uv=(p-shadeOrigin)/384.;
      float edge=max(abs(uv.x-.5),abs(uv.y-.5));
      return texture2D(understory,uv).r*(1.-smoothstep(.34,.495,edge));
    }
  `;
  const glsl=`
    if(vLand.z>-3200. && vLand.y>1. && vLand.y<1450.) {
      float cover=crownOcclusion(vLand.xz);
      float detailCover=cover*(.82+.31*grain.g);
      float band=smoothstep(.41,.69,ground.g+.08*grain.r);
      float meadowZone=smoothstep(4.,15.,vLand.y)*(1.-smoothstep(550.,940.,vLand.y));
      float steppe=smoothstep(.55,.9,upness)*meadowZone*(1.-smoothstep(.24,.97,shelf));
      float valley=smoothstep(7350.,9400.,vLand.z)*(1.-smoothstep(14970.,15500.,vLand.z));
      // Rust and amber flecks remain on the floor after the nearest stems
      // disappear. The low-frequency patches align to world coordinates.
      float awn=ground.g*.56+ground.b*.363+grain.g*.27;
      float drift=smoothstep(.215,.87,awn);
      vec3 glaze=mix(vec3(.041,.097,.018),vec3(.336,.39,.079),drift);
      float coverAge=smoothstep(12.,47.,eyeDistance)*(1.-smoothstep(270.,710.,eyeDistance));
      outgoingLight=mix(outgoingLight,glaze,.36*steppe*coverAge*(.64+.36*valley));
      float scarlet=valley*steppe*band*smoothstep(16.,55.,eyeDistance)*
        (1.-smoothstep(150.,630.,eyeDistance))*smoothstep(.46,.81,.78*grain.r+.27*grain.b);
      outgoingLight=mix(outgoingLight,vec3(.72,.042,.016)*(.52+grain.g),scarlet*.84);
      // Aerial views see a continuous field rather than crosses where the
      // short, upright flowers are seen end-on. Use the same sun and colony
      // map as the stems, including the cooler side of each shallow swale.
      float flowerSlope=flowerBank(vLand.xz)*steppe;
      if(flowerSlope>.001&&eyeDistance<900.){
        vec4 dye=texture2D(blooms,petalUv(vLand.xz));
        float glancing=toSun*toSun;
        vec4 petals=texture2D(turf,mat2(.047,.03,-.033,.052)*vLand.xz+ground.gb*.018+dye.gb*.147);
        float blush=clamp(dye.r+.67*(ground.b-.49)+.35*(ground.g-.48)+.37*(petals.g-.52),0.,1.);
        float down=smoothstep(.21,.61,-direction.y);
        float reach=smoothstep(6.,mix(50.,23.,down),eyeDistance);
        float fade=1.-smoothstep(465.,897.,eyeDistance);
        float shafts=reedLight(dye);
        float dapple=clamp(.68*shafts+.25*dye.b+.19*ground.g+.17*(grain.g-.5),0.,1.);
        float bristle=.68*grain.r+.38*grain.g+.29*(grain.b-.5);
        float shimmer=smoothstep(.63,.88,bristle);
        float seed=smoothstep(.24,.82,dye.g+.32*(ground.r-.4));
        float holes=smoothstep(.24,.8,bristle+.12*dye.r);
        // Distinct broad colour bands survive minification. The small
        // flower flecks soften into those bands in the upper view.
        float group=smoothstep(.278,.776,blush);
        float carpet=group*(.108*holes+smoothstep(.103,.923,petals.b)*.872);
        vec3 hay=mix(vec3(.018,.032,.022),vec3(.141,.191,.059),dapple);
        hay*=.293+1.03*petals.g;
        hay+=vec3(.121,.173,.043)*seed*shimmer;
        vec3 poppy=mix(vec3(.182,.014,.028),vec3(.893,.044,.037),dapple);
        vec3 straw=mix(vec3(.298,.169,.082),vec3(.933,.736,.486),dapple);
        vec3 lupine=mix(vec3(.126,.043,.092),vec3(.712,.243,.32),dapple);
        float pale=smoothstep(.535,.792,seed)*smoothstep(.384,.675,dye.b+.225*(petals.g-.5));
        vec3 flower=mix(mix(lupine,poppy,smoothstep(.178,.606,dye.r+.22*(petals.g-.5))),straw,pale);
        vec3 bank=mix(hay,flower,min(.938,carpet*reach));
        bank+=vec3(.685,.571,.307)*petals.a*reach*(.32+.79*seed);
        // Carry the fine strands past the last clumps, curving along
        // the swale. The stems are rooted on world coordinates.
        if(eyeDistance<106.){
          vec2 bladeUv=mat2(.101,-.073,.067,.103)*vLand.xz+ground.gb*.043+dye.gb;
          float blade=texture2D(turf,bladeUv).r;
          float cut=1.-smoothstep(13.,64.,eyeDistance);
          vec3 basal=mix(vec3(.006,.011,.008),vec3(.045,.068,.012),dapple*.60+petals.g*.24);
          vec3 gleam=mix(vec3(.077,.154,.058),vec3(.367,.523,.114),dapple);
          basal+=gleam*blade*(.56+.53*glancing);
          basal*=.409+.913*petals.g;
          bank=mix(bank,basal,cut*.913);
          // A travelling sheen follows the swaying stalks. The roots
          // and flowers remain anchored when a gust changes direction.
          vec2 p=vLand.xz-vec2(400.,13900.);
          float gust=sin(dot(p,vec2(-.371,-.19))+slipstream.x*2.47+.8*ground.g);
          float air=(gust*slipstream.w*.5+.5)*(1.-smoothstep(65.,106.,eyeDistance));
          float awns=smoothstep(.099,.723,blade+.153*grain.g);
          bank+=vec3(.109,.146,.034)*awns*(.56+dapple)*air*(1.-.8*carpet);
          bank*=.956+.128*air;
        }
        bank+=vec3(.32,.203,.093)*shimmer*reach*(.32+.68*glancing)*(.28+.66*dye.g);
        bank*=mix(vec3(.529,.67,.905),vec3(1.16,1.054,.878),smoothstep(.012,.238,lit));
        bank+=vec3(.177,.104,.059)*glancing*glancing*smoothstep(16.,315.,eyeDistance);
        outgoingLight=mix(outgoingLight,bank,flowerSlope*fade*(.825+.13*reach));
      }
      outgoingLight*=mix(vec3(1.),vec3(.19,.23,.36),detailCover);
    }
  `;
  const len=Math.hypot(sun.x,sun.z)||1,dx=-sun.x/len,dz=-sun.z/len;
  function reset(x,z){origin.set(x-192,z-192);mask.fill(0);}
  // Reuse a small set of tapered crown silhouettes. At 2 m per texel, a 128 m
  // neighbourhood change translates the mask by exactly 64 texels.
  const brushes=new Map();
  function silhouette(h,w,maple,bank){
    const l=h*(bank?Math.min(6.31,.94/Math.max(.14,sun.y)):Math.min(3.2,.72/Math.max(.14,sun.y)));
    const outer=w+3,tip=l*1.08;
    const left=Math.floor(Math.min(0,dx*tip)-outer),top=Math.floor(Math.min(0,dz*tip)-outer);
    const width=Math.ceil(Math.abs(dx*tip)+outer*2)+2;
    const height=Math.ceil(Math.abs(dz*tip)+outer*2)+2;
    const values=new Uint8Array(width*height);
    const start=new Uint8Array(height).fill(width),stop=new Uint8Array(height);
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      const x=i+left,z=j+top;
      const across=(x*dz-z*dx)/w,along=(x*dx+z*dz)/l;
      const trunk=1-(across*w/(.78+w*.09))**2-((along-.26)/.29)**2;
      const lower=1-across*across-((along-.39)/.31)**2;
      const middle=1-((across-.22)/.91)**2-((along-.66)/.31)**2;
      const upper=1-((across+.21)/(maple?.67:.38))**2-((along-.84)/.23)**2;
      values[j*width+i]=Math.max(0,Math.min(212,trunk*490),Math.min(214,lower*500),
        Math.min(222,middle*520),Math.min(162,upper*380));
      if(values[j*width+i]){
        if(i<start[j])start[j]=i;
        stop[j]=i+1;
      }
    }
    return {left,top,width,height,values,start,stop};
  }
  function stamp(tree){
    const x=Math.floor((tree.x-origin.x)*.5),z=Math.floor((tree.z-origin.y)*.5);
    const h=Math.max(1,Math.round(tree.h*.2))*2.5;
    const w=Math.max(1,Math.round(tree.w*.19))*1.4;
    const bank=flowerBank(tree.x,tree.z)>.45;
    const key=h*100+Math.round(w*5)+(tree.maple?50:0)+(bank?10000:0);
    let b=brushes.get(key);
    if(!b)brushes.set(key,b=silhouette(h,w,tree.maple,bank));
    const x0=x+b.left,z0=z+b.top;
    const stopX=Math.min(b.width,n-x0),startX=Math.max(0,-x0);
    if(stopX<=startX)return;
    const stopZ=Math.min(b.height,n-z0);
    for(let j=Math.max(0,-z0);j<stopZ;j++){
      const lo=Math.max(startX,b.start[j]),hi=Math.min(stopX,b.stop[j]);
      let k=(j+z0)*n+x0+lo,u=j*b.width+lo;
      for(let i=lo;i<hi;i++,k++,u++)mask[k]=Math.max(mask[k],b.values[u]);
    }
  }
  map.needsUpdate=true;
  return {uniforms,header,glsl,reset,prepare,stamp,upload(){map.needsUpdate=true;},
    dispose(){brushes.clear();map.dispose();uniforms.blooms.value?.dispose();uniforms.turf.value?.dispose();}};
}
