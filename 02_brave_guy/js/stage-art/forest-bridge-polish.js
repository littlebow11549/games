import * as T from '../../vendor/three/three.module.min.js';

const tileName='brave_guy_scene06_2-1_hd-31.webp';
const asset=new URL('../../assets/runtime/stage-art/routes/2-1/brave_guy_scene06_2-1_west-bridge-polish.webp?v=20261209bridge',import.meta.url);
// Native source-tile pixels, including its unchanged 16-pixel texture gutter.
const crop={x:110,y:170,width:780,height:420,tileWidth:1076,tileHeight:1011};
// A tight feather around the new bridge, old stone edges, and two bank contacts.
// The rest of the high-detail source tile and its neighbours are byte-for-byte unchanged.
const outline=[[202,215],[249,193],[557,112],[624,101],[653,104],[678,128],[719,174],[726,205],[677,242],[365,323],[320,326],[287,312],[267,285],[215,260]];
const margin=14;
let blend;
function alphaAt(x,y) {
  let inside=false,squared=Infinity;
  for(let i=0;i<outline.length;i++){
    const [ax,ay]=outline[i],[bx,by]=outline[(i+1)%outline.length];
    if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
    const vx=bx-ax,vy=by-ay;
    const t=Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy)));
    squared=Math.min(squared,(x-ax-t*vx)**2+(y-ay-t*vy)**2);
  }
  if(inside)return 255;
  const d=1-Math.sqrt(squared)/margin;
  return d<=0 ? 0 : Math.round(255*d*d*(3-2*d));
}
export function loadForestBridgeCrop(){
  return new T.ImageLoader().loadAsync(asset.href);
}
export function applyForestBridgeCrop(images,meta,patch){
  const index=meta.tiles.findIndex(tile=>tile.file===tileName), image=images[index];
  if(!image||image.width!==crop.tileWidth||image.height!==crop.tileHeight||
     patch.width!==crop.width||patch.height!==crop.height)throw Error('2-1 bridge patch / tile dimensions');
  if (!blend) {
    blend=document.createElement('canvas');blend.width=crop.width;blend.height=crop.height;
    const m=blend.getContext('2d'),mask=m.createImageData(crop.width,crop.height);
    for(let y=80;y<341;y++)for(let x=180;x<745;x++){
      mask.data[(x+y*crop.width)*4+3]=alphaAt(x+.5,y+.5);
    }
    m.putImageData(mask,0,0);
    m.globalCompositeOperation='source-in';m.drawImage(patch,0,0);
  }
  const tile=document.createElement('canvas');tile.width=image.width;tile.height=image.height;
  const ctx=tile.getContext('2d');ctx.drawImage(image,0,0);ctx.drawImage(blend,crop.x,crop.y);
  images[index]=tile;
}

// Deck corner measurements in the registered crop. Convert into true world
// units so the same edge works with all actor radii, not just screen pixels.
const strip=[291,657,103,324];
const north={x:219,y:239,slope:-.241},south={x:286,y:293,slope:-.244};
function clipsInside(a,b,planes){
  let lo=0,hi=1;
  for(const [x,y,c] of planes){
    const da=x*a.x+y*a.y+c,db=x*b.x+y*b.y+c;
    if(da<0&&db<0)return false;
    if(da>=0&&db>=0)continue;
    const at=da/(da-db);
    if(da<0)lo=Math.max(lo,at);else hi=Math.min(hi,at);
    if(lo>hi)return false;
  }
  return true;
}
export function fitForestBridgeNavigation(nav,meta){
  const tile=meta.tiles.find(t=>t.file===tileName);
  if(!tile)throw Error('2-1 bridge navigation tile');
  const wx=meta.width*tile.w/(crop.tileWidth-2*tile.g);
  const wz=meta.depth*tile.h/(crop.tileHeight-2*tile.g);
  const originX=(tile.x-.5)*meta.width+(crop.x-tile.g)*wx;
  const originZ=(tile.y-.5)*meta.depth+(crop.y-tile.g)*wz;
  const pos=({x,z})=>({x:(x-originX)/wx,y:(z-originZ)/wz});
  const shared=[[1,0,-strip[0]],[-1,0,strip[1]],[0,1,-strip[2]],[0,-1,strip[3]]];
  const planes=new Map();
  function edges(radius){
    if(!planes.has(radius)){
      const inset=edge=>radius*Math.hypot(edge.slope/wx,1/wz);
      planes.set(radius,[
        [...shared,[north.slope,-1,north.y-north.slope*north.x+inset(north)]],
        [...shared,[-south.slope,1,-south.y+south.slope*south.x+inset(south)]]
      ]);
    }
    return planes.get(radius);
  }
  const baseline=nav.boundary;
  const blocked=(p,r=.2)=>{
    if(baseline.blocked(p,r))return true;
    const q=pos(p);
    if(q.x<strip[0]||q.x>strip[1]||q.y<strip[2]||q.y>strip[3])return false;
    return edges(r).some(poly=>poly.every(([x,y,c])=>x*q.x+y*q.y+c>=0));
  };
  const lineClear=(a,b,r=.2)=>{
    if(!baseline.lineClear(a,b,r))return false;
    const p=pos(a),q=pos(b);
    if(Math.max(p.x,q.x)<strip[0]||Math.min(p.x,q.x)>strip[1]||
       Math.max(p.y,q.y)<strip[2]||Math.min(p.y,q.y)>strip[3])return true;
    return !edges(r).some(poly=>clipsInside(p,q,poly));
  };
  return {...nav,boundary:{blocked,lineClear}};
}
