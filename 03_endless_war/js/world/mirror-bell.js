// One panel occupies 120 degrees. The front runs through the centre of a mask,
// not a join. Give each cast register its own height on the flared skirt.
import * as THREE from 'three';

const sections = [
  // radius, height, v on the upright relief
  [1.40,.30,0], [1.46,.35,.015], [1.46,.43,.026], [1.40,.49,.034],
  [1.20,.88,.205], [1.18,.93,.232], [1.14,.99,.251],
  [1.07,1.20,.347], [.965,1.98,.79], [.955,2.06,.833],
  [.934,2.29,.96], [.91,2.34,.985], [.85,2.42,1],
];
const segments = 72;

export function bellGeometry() {
  const points = sections.map(([r,y]) => new THREE.Vector2(r,y));
  const shell = new THREE.LatheGeometry(points, segments);
  const uv = shell.attributes.uv;
  for (let i=0;i<=segments;i++) {
    sections.forEach(([, ,v],j)=>uv.setXY(i*sections.length+j, .5+3*i/segments, v));
  }
  return shell;
}

export function bellCasting(keep, texture) {
  texture.name='MirrorBell_Taotie';
  texture.wrapS=THREE.RepeatWrapping;
  texture.anisotropy=4;
  // Use the linear red channel as relief. Verdigris is recessed, gilt raised.
  // Share the decoded source; TextureLoader completes asynchronously.
  const height=keep(texture.clone());
  height.colorSpace=THREE.NoColorSpace;
  height.name='MirrorBell_Relief';
  const face=keep(new THREE.MeshStandardMaterial({
    map:texture, bumpMap:height, bumpScale:.021, metalness:.27, roughness:.46,
    emissiveMap:texture, emissive:0xffddae, emissiveIntensity:.29,
  }));
  const lip=keep(texture.clone());
  lip.repeat.set(4,.012); lip.offset.y=.006;
  const gilt=keep(new THREE.MeshStandardMaterial({map:lip,metalness:.28,roughness:.36}));
  // Continue only the key-fret register over the sloping shoulder. The smaller
  // boss and bail use the narrow chased edge, never another stretched mask.
  const shoulder = [
    [.85,2.42,.835],[.80,2.47,.849],[.52,2.62,.966],[.45,2.65,.986],
    [.39,2.66,.998],[.39,2.73,.98],[.27,2.78,.991],[0,2.78,.991],
  ];
  const crown=keep(new THREE.LatheGeometry(shoulder.map(([r,y])=>new THREE.Vector2(r,y)),segments));
  for(let i=0;i<=segments;i++) {
    shoulder.forEach(([, ,v],j)=>crown.attributes.uv.setXY(i*shoulder.length+j,2*i/segments,v));
  }
  const bail=keep(new THREE.TorusGeometry(.34,.078,12,40));
  return { shell:keep(bellGeometry()), crown, face, gilt, bail };
}
