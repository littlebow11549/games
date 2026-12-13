// Detailed elements of the maintenance tier below the walkable deck.
// Coordinates follow each room boundary. No colliders, no change to the nav mesh.
import * as THREE from 'three';
export function serviceTier(group,map,reactor,owned) {
  const box=new THREE.BoxGeometry();
  const tube=new THREE.CylinderGeometry(1,1,1,18).rotateZ(Math.PI/2);
  const enamel=new THREE.MeshStandardMaterial({roughness:.51,metalness:.24});
  const glass=new THREE.MeshBasicMaterial();
  const batches=new Map();
  owned.push(box,tube,enamel,glass);
  function add(geo,mat,hex,x,y,z,w,h,d,roll=0) {
    const key=geo.id+'-'+mat.id;
    if(!batches.has(key))batches.set(key,{geo,mat,items:[]});
    const m=new THREE.Matrix4().makeRotationX(roll);
    m.scale(new THREE.Vector3(w,h,d)); m.setPosition(x,y,z);
    batches.get(key).items.push([m,hex]);
  }
  const brass=0xb88949,steel=0x223442,roof=0x8b958c;
  for(const r of map.rooms){
    const x=r.cx,z=r.z0-3.8;
    const width=Math.min(18,r.w+2);
    if(reactor) {
      // Jacketed return and feed lines with inspection collars and hot seams.
      for(const j of [-1,0,1]) {
        const v=z+j*1.19, y=-1.5-(j? .45:0), radius=j?.39:.69;
        add(tube,enamel,j?steel:0x873f25,x,y,v,width,radius,radius);
        for(let i=-width*.45;i<width*.5;i+=2.6) {
          add(tube,enamel,brass,x+i,y,v,.33,radius+.08,radius+.08);
          add(tube,glass,j?0x46bfce:0xff8734,x+i,y,v,.106,radius+.093,radius+.093);
          add(box,enamel,steel,x+i,-3,v,.36,1.8,.58);
        }
      }
    } else {
      // A stalled train beneath the skywalk, with independently glazed clerestory and carriage windows.
      for(const k of [-1,1])add(box,enamel,brass,x,-3.68,z+k*.78,width+4,.22,.12);
      add(box,enamel,steel,x,-2.46,z,width,2.28,2.57);
      add(box,enamel,0x125c64,x,-2.91,z,width,1.13,2.65);
      add(box,enamel,brass,x,-2.36,z,width,.105,2.72);
      add(tube,enamel,roof,x,-1.41,z,width,.55,1.38);
      for(let u=-width*.5+.7;u<width*.5;u+=1.44) {
        add(tube,enamel,steel,x+u,-1.41,z,.073,.58,1.41);
        for(const k of [-1,1]){
          add(box,glass,Math.sin(x+u)>.1?0xffca76:0x6dacc0,x+u-.42,-1.88,z+k*1.302,.81,.55,.048);
          add(box,enamel,steel,x+u-.42,-1.84,z+k*1.342,.049,.6,.056);
          add(box,enamel,steel,x+u-.42,-.943,z+k*.61,.84,.074,.53,-k*.25);
          add(box,glass,0x7eb6bf,x+u-.42,-.91,z+k*.61,.75,.067,.38,-k*.25);
        }
      }
      for(let k=-4;k<=4;k++)add(box,enamel,steel,x,-.813,z+k*.052,width-.22,.09,.03);
    }
  }
  for(const {geo,mat,items} of batches.values()){
    const mesh=new THREE.InstancedMesh(geo,mat,items.length);
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new THREE.Color(c));});
    group.add(mesh);owned.push(mesh);
  }
}
