import * as T from '../../vendor/three/three.module.js';

// Fixed sun direction. Rasterize each rotated footprint once, then sweep the
// highest sunward occluder across the basin in parallel rays. The result is an
// approximate height in flight metres, shared by streets, roofs and terrain.
// No depth camera or per-frame rendering pass is needed.
export function sunsetHorizon(extent,sun){
  const side=2048, step=extent*2/side, data=new Uint8Array(side*side);
  const texture=new T.DataTexture(data,side,side,T.RedFormat);
  texture.name='City · directional occlusion heights';
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;
  function footprint(x,z,w,d,c,s,top){
    const h=Math.min(255,Math.round(top*.5));
    const u=(x+extent)/step-.5,v=(z+extent)/step-.5;
    const rx=w*.5/step,rz=d*.5/step;
    const a=Math.abs(c)*rx+Math.abs(s)*rz,b=Math.abs(s)*rx+Math.abs(c)*rz;
    const l=Math.max(0,Math.ceil(u-a)),r=Math.min(side-1,Math.floor(u+a));
    const t=Math.max(0,Math.ceil(v-b)),end=Math.min(side-1,Math.floor(v+b));
    for(let j=t;j<=end;j++)for(let i=l;i<=r;i++){
      const dx=i-u,dz=j-v;
      if(Math.abs(c*dx+s*dz)>rx||Math.abs(c*dz-s*dx)>rz)continue;
      const k=j*side+i;
      if(h>data[k])data[k]=h;
    }
  }
  async function bake(yieldIfBusy){
    // Z grows south. One row of fractional heights avoids accumulating
    // quantization errors over long shadows from the tower.
    const previous=new Float32Array(side),fall=step*sun[1]/-sun[2]*.5;
    const slope=sun[0]/sun[2];
    for(let j=0;j<side;j++){
      if(j%256===0)await yieldIfBusy();
      const jump=Math.round(j*slope)-Math.round((j-1)*slope);
      // Sweep away from the sun, or a negative jump would read overwritten
      // neighbours and sample beyond the last column (Tokyo and Shanghai).
      const sign=jump<0?1:-1;
      for(let i=jump<0?0:side-1;i>=0&&i<side;i+=sign){
        const k=i+j*side;
        const occluder=i>=jump&&i-jump<side?previous[i-jump]-fall:0;
        previous[i]=Math.max(data[k],occluder);
        data[k]=Math.round(previous[i]);
      }
    }
    texture.needsUpdate=true;
  }
  return {texture,footprint,bake};
}
