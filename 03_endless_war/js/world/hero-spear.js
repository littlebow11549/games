// Shen Ting's detached thunder spear follows the approved character sheet:
// dark segmented shaft, violet conductor, split blue-white spearhead.
// Grip at local origin, positive Y goes from grip to blade.
import * as THREE from 'three';

const PAL = [
  [0x25253b, 0x000000, 0],
  [0x697397, 0x000000, 0],
  [0x46316d, 0x210050, .4],
  [0xaa85ff, 0x6740e8, 1.2],
  [0xc8edff, 0x7fd9ff, 1.4],
];
const ranges = [
  [-.74,-.68,.012,.026,1],[-.68,-.59,.026,.022,2],[-.59,-.12,.016,.017,0],
  [-.53,-.49,.022,.023,1],[-.32,-.27,.022,.023,1],
  [-.12,.15,.020,.020,2],[.15,.63,.017,.022,0],
  [.22,.27,.025,.026,1],[.49,.54,.027,.030,1],[.63,.72,.027,.037,1],
];
function blade(pts, mat, thickness, parent) {
  const shape = new THREE.Shape();
  pts.forEach(([x,y], i) => i ? shape.lineTo(x,y) : shape.moveTo(x,y));
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,steps:1});
  g.translate(0,0,-thickness/2);
  parent.add(new THREE.Mesh(g,mat));
}
// Longitudinal fluting and fine silver collars. Do not paint over the
// violet energy tint. UVs stay in the local coordinates of the assembled prop.
let fluting;
function fittings() {
  if (fluting) return fluting;
  const data=new Uint8Array(64*256*4);
  for(let y=0;y<256;y++)for(let x=0;x<64;x++){
    const i=(64*y+x)*4,v=(y%64<3)?255:194+25*Math.cos(x*Math.PI/8)+19*Math.sin((x+y)*Math.PI/16);
    data.set([v,v,v,255],i);
  }
  fluting=new THREE.DataTexture(data,64,256);
  fluting.wrapT=fluting.wrapS=THREE.RepeatWrapping;
  fluting.generateMipmaps=true;
  fluting.minFilter=THREE.LinearMipmapLinearFilter;
  fluting.needsUpdate=true;
  return fluting;
}
function buildSpear(detailed) {
  const g = new THREE.Group();
  g.name = 'Shenting_ThunderSpear';
  const mats = PAL.map(([color,emissive,emissiveIntensity]) =>
    new THREE.MeshStandardMaterial({map:fittings(),color,emissive,emissiveIntensity,roughness:.53,metalness:.22}));
  for (const [a,b,r0,r1,m] of ranges) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,b-a,detailed?16:6,1),mats[m]);
    o.position.y = (a+b)/2; g.add(o);
  }
  if(detailed){
    // Raised grip and machined collars follow the existing tapered profile.
    for(const [y,r] of [[-.66,.026],[-.6,.023],[-.11,.022],[.136,.022],[.65,.03],[.706,.037]]){
      const collar=new THREE.Mesh(new THREE.TorusGeometry(r,.0035,5,16),mats[1]);
      collar.rotation.x=Math.PI/2;collar.position.y=y;g.add(collar);
    }
    for(let i=0;i<9;i++){
      const grip=new THREE.Mesh(new THREE.TorusGeometry(.021,.002,4,12),mats[0]);
      grip.rotation.x=Math.PI/2-.23;grip.position.y=-.086+.024*i;g.add(grip);
    }
  }
  for (const side of [-1,1]) {
    const mirror = points => points.map(([x,y])=>[x*side,y]);
    blade(mirror([[0,.66],[.068,.75],[.106,.87],[.065,1.015],[.083,.84],[.038,.78],[.022,.70]]),mats[2],.034,g);
    blade(mirror([[.036,.76],[.078,.85],[.063,.985],[.096,.858],[.067,.81]]),mats[3],.039,g);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(.004,.34,.005),mats[3]);strip.position.set(.014*side,.402,.011);g.add(strip);
  }
  blade([[0,.70],[.037,.8],[0,1.13],[-.037,.8]],mats[4],.016,g);
  blade([[0,-.78],[.018,-.717],[0,-.61],[-.018,-.717]],mats[3],.012,g);
  // Merge the small accent pieces so we issue at most one draw per material.
  const group = new THREE.Group();group.name = g.name;
  for (const mat of mats) {
    const positions = [],normals = [];
    for (const o of g.children) if (o.material === mat) {
      o.updateMatrix();
      const bi = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(o.matrix);
      const v = new THREE.Vector3(),n = new THREE.Vector3();
      for(let i=0;i<bi.attributes.position.count;i++){
        v.fromBufferAttribute(bi.attributes.position,i).applyMatrix4(o.matrix);
        n.fromBufferAttribute(bi.attributes.normal,i).applyNormalMatrix(normalMatrix);
        positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);
      }
      if(bi!==o.geometry)bi.dispose();
      o.geometry.dispose();
    }
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geom.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    const uv=[];
    for(let i=0;i<positions.length;i+=3) uv.push(positions[i]*8+.5,positions[i+1]*2);
    geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const o = new THREE.Mesh(geom,mat); o.castShadow=true; group.add(o);
  }
  return group;
}
export function equipThunderSpear(model, heroId, detailed = false) {
  if (heroId !== 'shenting') return null;
  let hand = null;
  model.traverse(o => { if (o.isBone && /lefthand$/i.test(o.name)) hand = o; });
  if (!hand) return null;
  const weapon = buildSpear(detailed);
  // Reference is left-handed. Centre the shaft between the Mixamo palm and fingers.
  weapon.position.set(.004,.046,-.014);
  hand.add(weapon);
  weapon.scale.setScalar(1 / hand.getWorldScale(new THREE.Vector3()).y);
  return {weapon,hand, initialized:false, worldQ:new THREE.Quaternion(),
    handQ:new THREE.Quaternion(), aim:new THREE.Vector3(), grip:new THREE.Vector3(), target:new THREE.Quaternion()};
}
const up=new THREE.Vector3(0,1,0);
export function updateThunderSpear(state, mesh, mode, dt, heading) {
  if(!state)return;
  const {weapon,hand,worldQ,handQ,aim,grip,target}=state;
  const yaw=heading??mesh.rotation.y, aggressive=['attack','skill','ult','tag'].includes(mode);
  const run = mode==='run'||mode==='dodge';
  const f=aggressive?.93:run?.72:.23, side=aggressive?.18:.26;
  hand.getWorldQuaternion(handQ);
  weapon.getWorldPosition(grip);
  const y=Math.min(aggressive?.27:run?.42:.96,Math.max(.04,(grip.y-.10)/.78*f));
  aim.set(Math.sin(yaw)*f+Math.cos(yaw)*side,y,Math.cos(yaw)*f-Math.sin(yaw)*side).normalize();
  target.setFromUnitVectors(up,aim);
  if (!state.initialized) {worldQ.copy(target);state.initialized=true;}
  else worldQ.slerp(target,1-Math.exp(-27*Math.max(dt,0)));
  // Crossfading must not briefly sink the butt through the floor on low dodge poses.
  aim.copy(up).applyQuaternion(worldQ);
  const yLimit=Math.max(.04,(grip.y-.07)/.78);
  if(aim.y>yLimit&&yLimit<1){
    const xz=Math.hypot(aim.x,aim.z);
    if(xz>.001){ const k=Math.sqrt(1-yLimit*yLimit)/xz;aim.set(aim.x*k,yLimit,aim.z*k);worldQ.setFromUnitVectors(up,aim); }
  }
  weapon.quaternion.copy(handQ.invert()).multiply(worldQ);
}
