import * as T from '../../vendor/three/three.module.js';

// A rolling world-space canopy projection. Anchor both the ground and the
// plants to the same texels; no decals floating above cliffs or the water.
export function woodland(sun){
  const n=192,mask=new Uint8Array(n*n);
  const map=new T.DataTexture(mask,n,n,T.RedFormat);
  map.magFilter=map.minFilter=T.LinearFilter;
  const origin=new T.Vector2();
  const uniforms={understory:{value:map},shadeOrigin:{value:origin},woodSun:{value:sun}};
  const header=`
    uniform vec3 woodSun;
    uniform sampler2D understory;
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
      float steppe=smoothstep(.55,.9,upness)*meadowZone;
      float scarlet=steppe*band*smoothstep(16.,72.,eyeDistance)*
        (1.-smoothstep(150.,630.,eyeDistance))*smoothstep(.53,.8,grain.r);
      outgoingLight=mix(outgoingLight,vec3(.89,.021,.009)*(.59+grain.g),scarlet*.8);
      outgoingLight*=mix(vec3(1.),vec3(.19,.23,.36),detailCover);
    }
  `;
  const len=Math.hypot(sun.x,sun.z)||1,dx=-sun.x/len,dz=-sun.z/len;
  function reset(x,z){origin.set(x-192,z-192);mask.fill(0);}
  // Reuse a small set of tapered crown silhouettes. At 2 m per texel, a 128 m
  // neighbourhood change translates the mask by exactly 64 texels.
  const brushes=new Map();
  function silhouette(h,w,maple){
    const l=h*Math.min(3.2,.72/Math.max(.14,sun.y));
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
    const key=h*100+Math.round(w*5)+(tree.maple?50:0);
    let b=brushes.get(key);
    if(!b)brushes.set(key,b=silhouette(h,w,tree.maple));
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
  return {uniforms,header,glsl,reset,stamp,upload(){map.needsUpdate=true;},dispose(){brushes.clear();map.dispose();}};
}
