import * as THREE from 'three';
import { SCREEN } from '../combat/screen-light.js';

// Passive review visuals: one textured plane in the relevant room, no colliders or gameplay calls.
const here=new URL('../../assets/runtime/pic/fx/review/',import.meta.url);
let manifest;
const metadata=()=>manifest??=(fetch(new URL('manifest.json',here)).then(r=>r.ok?r.json():null).catch(()=>null));
export function reviewScenery(root,stage,layout){
  if(!layout)return {update(){},dispose(){}};
  const {key,room,position,width,height,angle=0,opacity}=layout;
  const geo=new THREE.PlaneGeometry(width,height);
  const mat=new THREE.MeshBasicMaterial({...SCREEN,side:THREE.DoubleSide,opacity,toneMapped:false});
  const o=new THREE.Mesh(geo,mat);
  o.name='ReviewScenery:'+key;
  o.position.set(...position);o.rotation.y=angle;o.visible=false;
  root.add(o);
  let dead=false,started=false,tex,meta,t=0,total=0,ends=[],index=-1,reducedFrame=0;
  function load(){
    started=true;
    metadata().then(json=>{
      if(dead)return;
      meta=json?.effects?.[key];
      if(!meta)return;
      for(const d of meta.durations){total+=d;ends.push(total);}
      reducedFrame=0;
      new THREE.TextureLoader().load(new URL(meta.file,here).href,map=>{
        if(dead){map.dispose();return;}
        tex=map;tex.colorSpace=THREE.SRGBColorSpace;
        tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;
        tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
        tex.repeat.set((meta.width-1)/(meta.cols*meta.width),(meta.height-1)/(meta.rows*meta.height));
        mat.map=tex;mat.needsUpdate=true;frame(reducedFrame);
      },undefined,()=>{});
    });
  }
  function frame(i){
    if(i===index||!tex||!meta)return;
    index=i;
    tex.offset.set(((i%meta.cols)*meta.width+.5)/(meta.cols*meta.width),((meta.rows-1-Math.floor(i/meta.cols))*meta.height+.5)/(meta.rows*meta.height));
  }
  return {
    update(dt){
      const h=stage.g.party?.active;
      const authored=stage.map.rooms.find(r=>r.id===room);
      const close=!!h&&!!authored&&Math.abs(h.x-authored.cx)<=authored.w/2+1.5&&Math.abs(h.z-authored.cz)<=authored.h/2+1.5;
      if(close&&!started)load();
      o.visible=close&&!!tex;
      if(o.visible&&total>0) {
        if(stage.g.reduceMotion)frame(reducedFrame);
        else {t=(t+Math.max(0,dt)*1000)%total;const i=ends.findIndex(x=>x>t);frame(i<0?ends.length-1:i);}
      }
    },
    dispose(){dead=true;o.removeFromParent();tex?.dispose();mat.dispose();geo.dispose();},
  };
}
