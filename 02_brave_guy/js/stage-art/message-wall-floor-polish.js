import * as T from '../../vendor/three/three.module.min.js';

const url=new URL('../../assets/runtime/stage-art/routes/3-4/brave_guy_scene12_3-4_message-floor-polish.webp?v=20261209messagefloor',import.meta.url);
const crop={x:485,y:605,w:1360,h:416};
const size=2240,tileExtent=1152,gutter=16;
// Coordinates relative to the native crop. The plate spans the original risers. Its lower
// edge fades gradually into the stone, while the cabinet and thin side trim remain protected.
const edge=[[82,126],[260,134],[640,146],[990,134],[1315,124],[1321,149],[1257,172],
  [1199,212],[1157,262],[1115,297],[1076,322],[253,337],[171,314],[111,273],[82,234]];
const margin=18;
function plateAlpha(x,y){
  if(x<81)return 0;  // the left cabinet is a separately authored occluder
  let inside=false,d2=Infinity;
  for(let i=0;i<edge.length;i++){
    const [a,b]=edge[i],[c,d]=edge[(i+1)%edge.length];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
    const u=c-a,v=d-b,k=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)));
    d2=Math.min(d2,(x-a-u*k)**2+(y-b-v*k)**2);
  }
  const intoFloor=Math.max(0,Math.min(1,(343-y)/65));
  const feather=inside?1:Math.max(0,1-Math.sqrt(d2)/margin);
  const a=feather*intoFloor;
  return Math.round(a*a*(3-2*a)*255);
}

function canvas(width,height){
  const out=document.createElement('canvas');out.width=width;out.height=height;return out;
}
export function loadMessageWallFloorPolish(){
  return new T.ImageLoader().loadAsync(url.href);
}
export function applyMessageWallFloorPolish(images,meta,patch){
  if(!patch||patch.width!==crop.w||patch.height!==crop.h)throw Error('3-4 floor plate dimensions');
  const plate=canvas(crop.w,crop.h),ctx=plate.getContext('2d');
  const mask=ctx.createImageData(crop.w,crop.h);
  for(let y=100;y<344;y++)for(let x=81;x<1340;x++)mask.data[(x+y*crop.w)*4+3]=plateAlpha(x+.5,y+.5);
  ctx.putImageData(mask,0,0);
  ctx.globalCompositeOperation='source-in';ctx.drawImage(patch,0,0);
  meta.tiles.forEach((tile,i)=>{
    const ox=Math.round(tile.x*size)-gutter,oy=Math.round(tile.y*size)-gutter;
    if(crop.x+crop.w<=ox||crop.x>=ox+tileExtent||crop.y+crop.h<=oy||crop.y>=oy+tileExtent)return;
    const image=images[i];
    if(tile.g!==gutter||tile.w!==.5||tile.h!==.5||image.width!==tileExtent||image.height!==tileExtent)
      throw Error('3-4 floor tile dimensions');
    const out=canvas(tileExtent,tileExtent),dst=out.getContext('2d');
    dst.drawImage(image,0,0);
    // Both adjacent tiles receive identical source pixels at the shared atlas positions,
    // including their 16px filtering gutters. Never crop the patch independently per tile.
    dst.drawImage(plate,crop.x-ox,crop.y-oy);
    images[i]=out;
  });
}
