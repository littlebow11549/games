import * as T from '../vendor/three/three.module.js';
import {pathFor} from './icons.js?v=r52-ar122';
import {items} from './config.js?v=r52-ar122';
import {clamp,TAU,disposeTree} from './math.js?v=r52-ar122';
import {makeAirliner,makeFlock} from './aircraft.js?v=r52-ar122';
import {radial} from './fx.js?v=r52-ar122';

function mark(key){
  const img=document.createElement('canvas');
  const size=192;
  img.width=img.height=size;
  const c=img.getContext('2d');
  c.translate(size/2,size/2);
  c.rotate(Math.PI/4);
  c.fillStyle='#020821cb';c.lineWidth=5;c.strokeStyle=items[key].color;
  c.shadowColor=items[key].color;c.shadowBlur=22;
  c.beginPath();c.roundRect(-61,-61,122,122,22);c.fill();c.stroke();
  c.strokeStyle='white';c.lineWidth=1.6;c.shadowBlur=0;c.stroke();
  c.rotate(-Math.PI/4);c.scale(3.7,3.7);c.translate(-12,-12);
  c.lineJoin='round';c.lineCap='round';c.lineWidth=2.3;
  c.shadowBlur=10;c.strokeStyle=items[key].color;c.stroke(new Path2D(pathFor(key)));
  const texture=new T.CanvasTexture(img);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
function gemstone(key){
  const color=items[key].color,root=new T.Group();
  const glow=new T.Sprite(new T.SpriteMaterial({map:radial(),color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  const sign=new T.Sprite(new T.SpriteMaterial({map:mark(key),transparent:true,depthWrite:false,toneMapped:false}));
  const diamond=new T.Mesh(new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial({color,
    transparent:true,opacity:.83,wireframe:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  diamond.scale.set(6.3,8.9,6.3);
  glow.scale.setScalar(42);sign.scale.setScalar(14);
  glow.renderOrder=2;sign.renderOrder=3;
  root.add(glow,diamond,sign);
  return {root,glow,sign,diamond};
}
function hoop(){
  const root=new T.Group();
  function loop(radius,width,color,opacity=1){
    const mesh=new T.Mesh(new T.TorusGeometry(radius,width,6,84),
      new T.MeshBasicMaterial({color,toneMapped:false,transparent:opacity<1,opacity,depthWrite:opacity>=1}));
    root.add(mesh);
    return mesh;
  }
  loop(1,.039,0x352111);loop(.978,.026,0xffd65d);
  loop(.978,.072,0xffa623,.23);loop(.935,.009,0xffffda);
  const g=new T.BufferGeometry(),verts=[];
  for(let i=0;i<18;i++){
    const a=i*TAU/18;
    for(let [r,angle] of [[1.145,a-.064],[1.145,a+.064],[1.04,a]]){
      verts.push(Math.cos(angle)*r,Math.sin(angle)*r,0);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  const fins=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffed91,toneMapped:false}));
  root.add(fins);
  return root;
}

export function makeAirspace(scene,encounters,goals){
  const root=new T.Group();scene.add(root);
  const gems=new Map(),traffic=new Map();
  const hoops=goals.gates.length?[hoop(),hoop()]:[];
  hoops.forEach((obj,i)=>{
    root.add(obj);
    if(i) obj.traverse(o=>{
      if(!o.material)return;
      o.material.color.setHex(0x7beeef);
      o.material.transparent=true;o.material.opacity*=.36;
    });
  });
  const ping=new T.Mesh(new T.RingGeometry(.79,1,4),new T.MeshBasicMaterial({color:0xffec9c,toneMapped:false,side:T.DoubleSide}));
  root.add(ping);
  function update(f,camera,reduced){
    const t=f.time;
    for(const [c,obj] of gems){
      if(!encounters.cargo.includes(c)){disposeTree(obj.root);gems.delete(c);}
    }
    for(const c of encounters.cargo){
      if(!gems.has(c)){
        const obj=gemstone(c.key);
        root.add(obj.root);gems.set(c,obj);
      }
      const {root:p,glow,sign,diamond}=gems.get(c);
      const phase=(reduced?.48:2.22)*t+c.phase;
      p.position.set(c.x,c.y+Math.sin(phase)*(reduced?.15:1.25),c.z);
      const dist=p.position.distanceTo(camera.position);
      diamond.rotation.y=phase;
      diamond.rotation.z=.19*Math.sin(phase*1.2);
      // Make the pickup legible at speed without masking the next arch or
      // the skyline. A visible 3D crystal remains at the actual contact point.
      const near=clamp(dist/29);
      const extent=2*dist*Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect);
      sign.scale.setScalar(Math.min(clamp(.065*dist,7,45),extent*.124));
      sign.material.opacity=.38+near*.59;
      diamond.material.opacity=.2+.39*near;
      diamond.scale.set(6.3,8.9,6.3).multiplyScalar(Math.min(1,.0076*extent));
      glow.scale.setScalar(Math.min(clamp(.13*dist,17,96),extent*.27));
      glow.material.opacity=near*(.46+.12*Math.sin(phase*2));
    }
    for(const [h,obj] of traffic){
      if(!encounters.traffic.includes(h)){disposeTree(obj.root);traffic.delete(h);}
    }
    for(const h of encounters.traffic){
      if(!traffic.has(h)){
        const obj=h.kind==='plane'?makeAirliner():makeFlock(h);
        root.add(obj.root);traffic.set(h,obj);
      }
      const o=traffic.get(h);
      o.root.position.set(h.x,h.y,h.z);o.root.rotation.y=-h.heading;
      o.update(t);
    }
    for(const [i,mesh] of hoops.entries()){
      const p=goals.gates[goals.index+i];
      mesh.visible=!!p;
      if(!p)continue;
      mesh.position.set(p.x,p.y,p.z);
      mesh.scale.setScalar(p.r);mesh.rotation.set(0,-p.yaw,reduced?0:t*.19,'YXZ');
    }
    const p=goals.waypoint;
    ping.visible=!!p;
    if(p){
      ping.position.set(p.x,p.y,p.z);
      ping.quaternion.copy(camera.quaternion);
      ping.scale.setScalar(Math.max(12,ping.position.distanceTo(camera.position)*.022));
    }
  }
  return {update,dispose(){disposeTree(root);gems.clear();traffic.clear();}};
}
