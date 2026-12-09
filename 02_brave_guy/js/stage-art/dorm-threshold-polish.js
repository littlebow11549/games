import * as T from '../../vendor/three/three.module.min.js';

const tileName='brave_guy_scene01_1-0_hd-11.webp';
const asset=new URL('../../assets/runtime/stage-art/routes/1-0/brave_guy_scene01_1-0_doorstep-polish.webp?v=20261209threshold',import.meta.url);
// Native source-tile coordinates. The entire edit is within the non-bleed
// part of one original tile; no other textures or map dimensions are touched.
const crop={x:476,y:289,width:228,height:160,tileWidth:1184,tileHeight:752};
const smooth=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
let blend;
export function dormThresholdAlpha(x,y){
  // Crop's x=10..217 is between the two fixed posts in the original. The
  // perimeter blend stays off the rug and posts and fades far below the old riser.
  const extend=5*smooth(103,121,y);
  const horizontal=smooth(7-extend,10-extend,x)*(1-smooth(217+extend,220+extend,x));
  const vertical=smooth(5,24,y)*(1-smooth(111,154,y));
  return Math.round(255*horizontal*vertical);
}
export function loadDormThresholdCrop(){
  return new T.ImageLoader().loadAsync(asset.href);
}
export function applyDormThresholdCrop(images,meta,patch){
  const index=meta.tiles.findIndex(tile=>tile.file===tileName),image=images[index];
  if(!image||image.width!==crop.tileWidth||image.height!==crop.tileHeight||
      patch.width!==crop.width||patch.height!==crop.height)throw Error('1-0 threshold patch / tile dimensions');
  if(!blend){
    blend=document.createElement('canvas');blend.width=crop.width;blend.height=crop.height;
    const m=blend.getContext('2d'),mask=m.createImageData(crop.width,crop.height);
    for(let y=0;y<crop.height;y++)for(let x=0;x<crop.width;x++){
      mask.data[(x+y*crop.width)*4+3]=dormThresholdAlpha(x+.5,y+.5);
    }
    m.putImageData(mask,0,0);m.globalCompositeOperation='source-in';m.drawImage(patch,0,0);
  }
  const tile=document.createElement('canvas');tile.width=image.width;tile.height=image.height;
  const ctx=tile.getContext('2d');ctx.drawImage(image,0,0);ctx.drawImage(blend,crop.x,crop.y);
  images[index]=tile;
}
