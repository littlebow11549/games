import * as T from '../../vendor/three/three.module.min.js';
import {campusLayout,mapPoint,mapScale,pitch} from './campus-route-layout.js';
import {stageProgress} from './mesh-batch.js?v=20261204campusmap';

const textureUrl=new URL('../../assets/runtime/stage-art/brave_guy_scene02_campus-route-detail.webp',import.meta.url);
export async function prepareCampusSlice() {
  const image=await new T.ImageLoader().loadAsync(textureUrl.href);
  return {meta:campusLayout(),dress:(scene,sun)=>dressCampus(scene,sun,image)};
}

function dressCampus(scene,sun,image) {
  const hidden=sun.parent.children.filter(o=>o.visible&&!o.isLight&&o!==sun.target);
  hidden.forEach(o=>o.visible=false);
  const bg=scene.background,fog=scene.fog;
  scene.background=new T.Color(0x69785c);scene.fog=null;
  const texture=new T.Texture(image);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;texture.needsUpdate=true;
  const geometry=new T.PlaneGeometry(image.width*mapScale,image.height*mapScale/pitch);
  geometry.rotateX(-Math.PI/2);
  const material=new T.MeshBasicMaterial({map:texture,toneMapped:false,fog:false});
  const floor=new T.Mesh(geometry,material);
  const centre=mapPoint(image.width/2,image.height/2);
  floor.name='1-1 | Illustrated teaching campus';floor.position.set(centre.x,-.015,centre.z);scene.add(floor);

  function room(x0,y0,x1,y1) {
    const a=mapPoint(x0,y0),b=mapPoint(x1,y1);return [a.x,a.z,b.x,b.z];
  }
  const progress=stageProgress({unitsPerPx:1,stretch:1,rooms:{
    bell:room(425,960,681,1140),specimen:room(392,554,731,743),clock:room(382,140,740,340)
  },waveRooms:['bell','specimen','specimen'],bossRoom:'clock'},0,[]);
  return {group:floor,progress,dispose(){
    floor.removeFromParent();geometry.dispose();material.dispose();texture.dispose();
    for(const o of hidden)o.visible=true;
    scene.background=bg;scene.fog=fog;
  }};
}
