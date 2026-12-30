import * as T from '../vendor/three/three.module.js';
import {makePickups} from './pickups.js?v=r55-flight';
import {TAU,disposeTree} from './math.js?v=r54-world';
import {makeAirliner,makeFlock} from './aircraft.js?v=r55-flight';
import {birdCount} from './encounters.js?v=r55-flight';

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
  const pickups=makePickups(root),traffic=new Map();
  // Retain each type's high-water mark (at most five concurrent hazards).
  // None of these render slots generate a wave or advance the game's RNG.
  const spare={plane:[],flock:[],crows:[]};
  let firstJet;
  function allocate(kind){
    const obj=kind==='plane'?makeAirliner(firstJet):makeFlock(kind,birdCount(kind));
    if(kind==='plane')firstJet??=obj;
    obj.root.name='crossing-'+kind;
    obj.root.visible=false;
    root.add(obj.root);
    return obj;
  }
  for(const kind of Object.keys(spare))spare[kind].push(allocate(kind));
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
    pickups(encounters.cargo,camera,t,reduced);
    for(const [h,obj] of traffic){
      if(!encounters.traffic.includes(h)){
        obj.root.visible=false;
        spare[h.kind].push(obj);
        traffic.delete(h);
      }
    }
    for(const h of encounters.traffic){
      let o=traffic.get(h);
      if(!o){
        o=spare[h.kind].pop()||allocate(h.kind);
        o.place?.(h.birds);
        o.root.visible=true;
        traffic.set(h,o);
      }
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
  return {root,update,dispose(){disposeTree(root);traffic.clear();}};
}
