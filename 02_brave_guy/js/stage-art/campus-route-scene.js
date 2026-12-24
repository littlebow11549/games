import * as T from '../../vendor/three/three.module.min.js';
import {campusLayout,mapPoint,mapScale,pitch} from './campus-route-layout.js?v=20261224assets';
import {campusAmbient} from './campus-route-ambient.js';
import {stageProgress} from './mesh-batch.js?v=20261224assets';

// Positions remain in the coordinate system of the approved 1122 × 1402 route painting.
import {loadPaintedDepth,applyPaintedDepth} from './painted-depth.js?v=20261224assets';

const tileWidth=561, tileHeight=701, gutter=16;
const tiles=[['nw',0,0],['ne',1,0],['sw',0,1],['se',1,1]];
const artDirectory=new URL('../../assets/runtime/stage-art/',import.meta.url);

export async function prepareCampusSlice() {
  const loader=new T.ImageLoader();
  const load=name=>loader.loadAsync(new URL(name,artDirectory).href);
  const [foreground,images,mask,petals]=await Promise.all([loadPaintedDepth('1-1'),
    Promise.all(tiles.map(([name])=>load('brave_guy_scene02_campus-hd-'+name+'.webp'))),
    load('brave_guy_scene02_campus-motion.png'),load('painted_1-1_fx.webp')
  ]);
  return {meta:campusLayout(),dress:(scene,sun)=>dressCampus(scene,sun,images,mask,petals,foreground)};
}

function dressCampus(scene,sun,images,mask,petals,foreground) {
  const hidden=sun.parent.children.filter(o=>o.visible&&!o.isLight&&o!==sun.target);
  hidden.forEach(o=>o.visible=false);
  const bg=scene.background,fog=scene.fog;
  scene.background=new T.Color(0x69785c);scene.fog=null;
  const floor=new T.Group();
  floor.name='1-1 | Illustrated teaching campus';
  const geometry=new T.PlaneGeometry(tileWidth*mapScale,tileHeight*mapScale/pitch);
  geometry.rotateX(-Math.PI/2);
  const ambient=campusAmbient(scene,mask,petals);
  tiles.forEach(([name,col,row],i)=>{
    const image=images[i],texture=new T.Texture(image);
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    // Sample the content rectangle. The surrounding texels come from the neighboring painting.
    texture.offset.set(gutter/image.width,gutter/image.height);
    texture.repeat.set(1-2*texture.offset.x,1-2*texture.offset.y);
    texture.needsUpdate=true;
    const tile=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,toneMapped:false,fog:false}));
    ambient.shade(tile.material,tileWidth,tileHeight);
    applyPaintedDepth(tile.material,foreground,1122*mapScale,1402*mapScale/pitch,770/1402);
    const centre=mapPoint((col+.5)*tileWidth,(row+.5)*tileHeight);
    tile.renderOrder=-1;
    tile.position.set(centre.x,-.015,centre.z);tile.name='Campus '+name;floor.add(tile);
  });
  scene.add(floor);

  return {group:floor,...makeCampusEncounters(),update:ambient.update,dispose(){
    foreground.dispose();ambient.dispose();
    floor.removeFromParent();geometry.dispose();
    for(const tile of floor.children){tile.material.map.dispose();tile.material.dispose();}
    for(const o of hidden)o.visible=true;
    scene.background=bg;scene.fog=fog;
  }};
}

export function makeCampusEncounters(){
  function room(x0,y0,x1,y1) {
    const a=mapPoint(x0,y0),b=mapPoint(x1,y1);return [a.x,a.z,b.x,b.z];
  }
  const progress=stageProgress({unitsPerPx:1,stretch:1,rooms:{
    bell:room(425,960,681,1140),specimen:room(392,554,731,743),clock:room(382,140,740,340)
  },waveRooms:['bell','specimen','specimen'],bossRoom:'clock'},0,[]);
  const originalReady=progress.ready;
  progress.ready=(k,p)=>k===0 ? progress.roomOf(p)==='bell' : originalReady(k,p);
  const entrances=[[[434,1035],[682,1021]],[[415,683],[712,686]]];
  let entry=0;
  function spawnPoint(hero,maze,k,r){
    const pair=entrances[k<1?0:1];
    const points=pair.map(([x,y])=>mapPoint(x,y));
    let p=points[entry++%2];
    if(Math.hypot(p.x-hero.x,p.z-hero.z)<3)p=points[entry%2];
    return maze.nearestWalkable(new T.Vector3(p.x,0,p.z+Math.sin(entry*2.4)*.5),r);
  }
  const objective=k=>mapPoint(561,k<1?1045:k<3?648:235);
  const capacity=k=>k<1?14:24;
  return {progress,spawnPoint,objective,capacity,waveCapacity:capacity,waveSpawnPoint:spawnPoint};
}
