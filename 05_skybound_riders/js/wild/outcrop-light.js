import * as T from '../../vendor/three/three.module.js';
import { SKY } from '../config.js?v=r54-infinity';
import { makeStone } from './strata.js?v=r54-world';

// The mobile preset has no renderer shadow pass. Store the nearest sandstone
// silhouette in sunlight coordinates instead of painting decals onto the
// camera plane. Dune elevation then bends the shadow on both sides of a crest.
// One channel, rebuilt with the rock cells only, even during a high-speed dive.
export function outcropLight(quality,weather){
  const w=quality==='low'?576:864, h=quality==='low'?352:528;
  const texels=new Uint8Array(w*h);
  const depth=new T.DataTexture(texels,w,h,T.RedFormat);
  depth.magFilter=depth.minFilter=T.NearestFilter;
  depth.needsUpdate=true;
  const light=new T.Vector3(...SKY.wild.sun).normalize();
  const length=Math.hypot(light.x,light.z);
  const sx=light.x/length,sz=light.z/length,rise=light.y/length;
  const origin=new T.Vector3();
  const px=w/2304,py=h/1056;
  const rockMap=makeStone(weather);
  const uniforms={
    rockRelief:{value:rockMap},
    outcropDepth:{value:depth},
    outcropOrigin:{value:origin},
    outcropLight:{value:new T.Vector3(sx,sz,rise)}
  };
  function reset(x,z){
    const u=x*sz-z*sx,t=x*sx+z*sz;
    origin.set(Math.round(u*px)/px-1152,Math.round((190-t*rise)*py)/py-528,Math.round(t/16)*16-2048);
    texels.fill(0);
  }
  // A section through a buttress or a pier of the arch. Project its actual
  // altitude, not a fixed length. The projection grid is world-locked.
  function section(x,y,z,r,bottom,top,cap){
    const along=x*sx+z*sz;
    const width=Math.max(1,r*px),u=(x*sz-z*sx-origin.x)*px;
    const base=(y-rise*along-origin.y)*py;
    const low=base+bottom*py,high=base+top*py;
    if(high<0||low>h||u+width<=0||u-width>=w)return;
    const d=along-origin.z;
    if(d<=0||d>=4000)return;
    const start=Math.max(0,Math.floor(low)),end=Math.min(h,Math.ceil(high));
    const startDepth=Math.round((d+.28*r)*255/4096);
    const inv=1/Math.max(.1,high-low);
    for(let j=start;j<end;j++){
      const t=(j+.5-low)*inv;
      const half=width*(1-(1-cap)*t)*(1-.64*Math.max(0,t-.88));
      const a=Math.max(0,Math.round(u-half)),b=Math.min(w,Math.round(u+half));
      for(let k=j*w+a,to=j*w+b;k<to;k++)if(texels[k]<startDepth)texels[k]=startDepth;
    }
  }
  function stamp({x,y,z,w,h,d,v}){
    if(w<4)return;
    section(x,y,z,(w+d)*.46,-.28*h-.14*w,h,v%3===0?.72:v%3===1?.42:.24);
  }
  function span({x,y,z,w,h}){
    for(let k=0;k<=32;k++){
      const a=k*Math.PI/32,v=Math.sin(a),u=Math.cos(a);
      const r=(1.3-.5*v+.18*u)*(1.01+.25*Math.sin(13*u));
      const q=.154*r+.025;
      const middle=v+.041*Math.cos(8*u)+.035*Math.sin(4*u);
      section(x+w*(u-.154*v),y+h*middle,z+w*(u*.28+.185*Math.sin(u*6.6)),
        w*(q+.06),-h*(q+.29*(1-v)**5),h*q,.8);
    }
  }
  return {uniforms,light,reset,stamp,span,upload(){depth.needsUpdate=true;},dispose(){depth.dispose();rockMap.dispose();}};
}

export const outcropHeader=`
  uniform sampler2D outcropDepth;
  uniform vec3 outcropOrigin;
  uniform vec3 outcropLight;
  float stoneShade(vec3 p,float eyeDist){
    vec2 axis=outcropLight.xy;
    float t=dot(p.xz,axis);
    vec2 uv=(vec2(dot(p.xz,vec2(axis.y,-axis.x)),p.y-t*outcropLight.z)-outcropOrigin.xy)/vec2(2304.,1056.);
    float edge=2.*max(abs(uv.x-.5),abs(uv.y-.5));
    if(edge>.98||eyeDist>990.)return 0.;
    // Filter comparisons instead of interpolating depths; a distant mesa
    // must not produce a dark seam along the edge of a nearby stone.
    vec2 pixel=uv*vec2(textureSize(outcropDepth,0))-.5;
    ivec2 cell=ivec2(pixel);
    vec2 f=fract(pixel);
    vec4 nearZ=vec4(texelFetch(outcropDepth,cell,0).r,
      texelFetch(outcropDepth,cell+ivec2(1,0),0).r,
      texelFetch(outcropDepth,cell+ivec2(0,1),0).r,
      texelFetch(outcropDepth,cell+ivec2(1),0).r);
    vec4 d=nearZ*4096.-(t-outcropOrigin.z);
    vec4 shade=smoothstep(vec4(-5.),vec4(28.),d)*(1.-smoothstep(vec4(90.),vec4(1290.),d)*.86);
    float influence=mix(mix(shade.x,shade.y,f.x),mix(shade.z,shade.w,f.x),f.y);
    return influence*(1.-smoothstep(.80,.98,edge))*(1.-smoothstep(490.,990.,eyeDist));
  }
`;
