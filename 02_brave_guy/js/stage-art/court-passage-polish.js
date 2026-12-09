import * as T from '../../vendor/three/three.module.min.js';

const asset=new URL('../../assets/runtime/stage-art/routes/1-2/brave_guy_scene03_1-2_court-passage-polish.webp?v=20261209courtpassage',import.meta.url);
// The edit is registered against atlas pixels, not the player camera. Both
// sides of each tile seam receive the same native-pixel edit, including gutters.
const crop={x:1008,y:961,width:320,height:480,atlasWidth:2304,atlasHeight:2879};
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
let blend;
export function loadCourtPassageCrop(){
  return new T.ImageLoader().loadAsync(asset.href);
}
export function applyCourtPassageCrop(images,meta,patch){
  const [width,height]=meta.atlas;
  if(width!==crop.atlasWidth||height!==crop.atlasHeight||patch.width!==crop.width||patch.height!==crop.height){
    throw Error('1-2 passage patch / atlas dimensions');
  }
  if(!blend){
    blend=document.createElement('canvas');
    blend.width=crop.width;blend.height=crop.height;
    const m=blend.getContext('2d'),mask=m.createImageData(crop.width,crop.height);
    // Preserve the rail silhouettes. At both ends feather only between stone
    // surfaces, never into the asphalt, flowers, or bleacher foundations.
    for(let y=18;y<477;y++){
      const left=50-.048*y,right=264+.065*y;
      for(let x=Math.floor(left);x<=Math.ceil(right);x++){
        const amount=Math.min((x+.5-left)/4,(right-x-.5)/4,(y+.5-18)/8,(477-y-.5)/23);
        mask.data[(x+y*crop.width)*4+3]=Math.round(255*ease(amount));
      }
    }
    m.putImageData(mask,0,0);
    m.globalCompositeOperation='source-in';m.drawImage(patch,0,0);
  }
  for(const [i,{x,y,w,h,g}] of meta.tiles.entries()){
    const x0=Math.round(x*width),y0=Math.round(y*height);
    const tileWidth=Math.round((x+w)*width)-x0+2*g,tileHeight=Math.round((y+h)*height)-y0+2*g;
    const originX=x0-g,originY=y0-g;
    if(crop.x>=originX+tileWidth||crop.y>=originY+tileHeight||
       crop.x+crop.width<=originX||crop.y+crop.height<=originY)continue;
    const image=images[i];
    if(image.width!==tileWidth||image.height!==tileHeight)throw Error('1-2 passage patch / tile dimensions');
    const tile=document.createElement('canvas');
    tile.width=tileWidth;tile.height=tileHeight;
    const ctx=tile.getContext('2d');
    ctx.drawImage(image,0,0);
    ctx.drawImage(blend,crop.x-originX,crop.y-originY);
    images[i]=tile;
  }
}
