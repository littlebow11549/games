import {relaxBand,freeGloves} from './skin-seams.js?v=20261230attack3';
// On these four bind poses the hands rest against clothing. Some vertices have
// weights from both surfaces. Separate the two sleeves below the elbows before
// normalizing their weights. Never edit the GLB or the geometry used by an NPC.
const corrected = new WeakMap();
const roles = new Set(['student', 'worker', 'nightmare', 'angel_playable']);

function skinCopy(T, geometry) {
  const copy = new T.BufferGeometry();
  copy.setIndex(geometry.index);
  copy.groups = geometry.groups;
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    copy.setAttribute(name, name === 'skinWeight' || name === 'skinIndex' ? attribute.clone() : attribute);
  }
  return copy;
}

// A height band separates touching surfaces while keeping UV seam duplicates
// together. Use the bind pose so the result is independent of the first frame.
function regions(T, mesh, box, top, bottom=.36) {
  const {position, skinIndex, skinWeight} = mesh.geometry.attributes;
  const height = box.max.y-box.min.y;
  const parent = new Int32Array(position.count).fill(-1);
  const point = new T.Vector3(), seams = new Map();
  const root = i => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  function join(a, b) {
    if (parent[a] !== -1 && parent[b] !== -1) parent[root(a)] = root(b);
  }
  for (let i = 0; i < position.count; ++i) {
    point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    const level = (point.y - box.min.y) / height;
    if (level < bottom || level >= top) continue;
    // A numeric seam key avoids thousands of allocations per character.
    point.multiplyScalar(1e5 / height).round();
    const key = (point.x * 131072 + point.y) * 131072 + point.z;
    parent[i] = seams.get(key) ?? i;
    seams.set(key, i);
  }
  const indices = mesh.geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i+1], c = indices[i+2];
    join(a, b);
    join(b, c);
    join(c, a);
  }

  const side = mesh.skeleton.bones.map(({name}) => {
    if (!/Arm|Hand/i.test(name)) return 0;
    return /Left|^L_/.test(name) ? 1 : -1;
  });
  const groups = new Map();
  for (let i = 0; i < parent.length; ++i) {
    if (parent[i] === -1) continue;
    const id = root(i);
    if (!groups.has(id)) groups.set(id, {vertices: [], weight: 0});
    const group = groups.get(id);
    group.vertices.push(i);
    for (let k = 0; k < 4; ++k) {
      group.weight += side[skinIndex.getComponent(i, k)] * skinWeight.getComponent(i, k);
    }
  }
  return {large:[...groups.values()].filter(g => g.vertices.length > 300), side};
}

function separateSleeves(T, mesh, box, kind) {
  const geometry = mesh.geometry;
  const {position, skinIndex, skinWeight} = geometry.attributes;
  if (!geometry.index || !skinIndex || !skinWeight) return geometry;

  const height = box.max.y - box.min.y;
  const elbowCut = kind === 'nightmare' ? .635 : .603;
  const point = new T.Vector3();
  const {large, side} = regions(T, mesh, box, elbowCut);
  const arms = large.filter(g => Math.abs(g.weight) > .12 * g.vertices.length);
  if (arms.length !== 2 || arms[0].weight * arms[1].weight >= 0) return geometry;
  const hands = mesh.skeleton.bones.map(b => /Hand$/.test(b.name));
  // Share static attributes and omit the old run's corrective morphs. Those
  // were sculpted for different poses and would pull the hands back again.
  const copy = skinCopy(T, geometry);
  const weights = copy.attributes.skinWeight, bones = copy.attributes.skinIndex;
  for (const group of large) {
    const arm = arms.includes(group) ? Math.sign(group.weight) : 0;
    const wrist = hands.findIndex((hand, k) => hand && side[k] === arm);
    if (arm && wrist < 0) return geometry;
    const forearm = mesh.skeleton.bones.findIndex((b, k) => /ForeArm$/i.test(b.name) && side[k] === arm);
    const upper = mesh.skeleton.bones.findIndex((b, k) => /(?:Left|Right|_)Arm$/.test(b.name) && side[k] === arm);
    // Both of Nightmare's sleeves need the same falloff. Keep the existing
    // fallback for rigs with patches of missing arm weights.
    const rebuild = arm && forearm >= 0 && upper >= 0 && (kind === 'nightmare' ||
      group.vertices.some(i => [0,1,2,3].every(k =>
        !skinWeight.getComponent(i,k) || side[skinIndex.getComponent(i,k)] !== arm)));
    const wristY = rebuild && mesh.skeleton.bones[wrist].getWorldPosition(point).y;
    const elbowY = rebuild && mesh.skeleton.bones[forearm].getWorldPosition(point).y;
    for (const i of group.vertices) {
      if (rebuild) {
        const y = point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).y;
        const palm = 1 - T.MathUtils.smoothstep(y, wristY - .015*height, wristY + .025*height);
        const sleeve = T.MathUtils.smoothstep(y, elbowY - .032*height, elbowY + .032*height);
        bones.setXYZW(i, wrist, forearm, upper, 0);
        weights.setXYZW(i, palm, 1-palm-sleeve, sleeve, 0);
        continue;
      }
      let sum = 0;
      for (let k = 0; k < 4; ++k) {
        if (side[bones.getComponent(i, k)] === arm) sum += skinWeight.getComponent(i, k);
      }
      if (sum === 0) continue;
      for (let k = 0; k < 4; ++k) {
        weights.setComponent(i, k, side[bones.getComponent(i, k)] === arm ? skinWeight.getComponent(i, k) / sum : 0);
      }
    }
  }
  if (kind === 'nightmare') fitElbows(T, mesh, copy, box);
  if (kind === 'angel_playable') smoothHem(T, mesh, copy, box);
  if(kind==='angel_playable') {
    // In the quarter-turned bind pose the long locks hang behind the arms.
    const head=mesh.skeleton.bones.findIndex(b=>b.name==='mixamorigHead');
    for(let i=0;head>=0 && i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      const y=(point.y-box.min.y)/height;
      if(y>.64 && y<.84 && point.x/height>.035 && Math.abs(point.z)/height>.09){
        bones.setXYZW(i,head,0,0,0);
        weights.setXYZW(i,1,0,0,0);
      }
    }
    relaxBand(T,mesh,copy,box,.23,.80,6);
  } else if(kind==='nightmare') relaxBand(T,mesh,copy,box,.55,.79,7);
  else relaxBand(T,mesh,copy,box,.54,.74,12);
  return copy;
}

// Above the armpit the sleeve and torso are one surface. Continue both
// upper-arm weights across the seam, then taper into the shoulder cap.
function fitElbows(T, mesh, copy, box) {
  const {position, skinIndex, skinWeight} = copy.attributes;
  const joints = ['Spine','Chest','LeftArm','RightArm','LeftForeArm','RightForeArm']
    .map(name => mesh.skeleton.bones.findIndex(b => b.name === 'mixamorig'+name));
  if (joints.includes(-1)) return;
  const [spine,chest,left,right,foreL,foreR] = joints;
  const height = box.max.y-box.min.y, point = new T.Vector3();
  const smooth = T.MathUtils.smoothstep;
  for (let i=0; i<position.count; ++i) {
    point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
    const y = (point.y-box.min.y)/height;
    if (y < .595 || y > .725 || point.z < 0) continue;
    // The left and right sleeves on this mesh are offset from the rig centre.
    const x = point.x/height+.032;
    if (y>.68 && mesh.skeleton.bones[skinIndex.getX(i)].name.endsWith("Scarf")) continue;
    const arm = x>0 ? left : right, fore = x>0 ? foreL : foreR;
    const along = smooth(y,.595,.635);
    const reach = smooth(Math.abs(x),.039,.085)*(1-smooth(y,.68,.725));
    let start = 0;
    for (let k=0; k<4; ++k) {
      const joint = skinIndex.getComponent(i,k);
      if (joint===arm || joint===fore) start+=skinWeight.getComponent(i,k);
    }
    const sleeve = y<.635 ? T.MathUtils.lerp(Math.min(1, start), reach, along) : reach;
    const elbow = 1-smooth(y,.561,.625);
    const body = smooth(y,.565,.66);
    skinIndex.setXYZW(i,arm,fore,chest,spine);
    skinWeight.setXYZW(i,sleeve*(1-elbow),sleeve*elbow,(1-sleeve)*body,(1-sleeve)*(1-body));
  }
}

// Angel's adjacent hem vertices jump from 100% hips to 100% thigh. Blend
// only these bones, leaving hair, ribbons and the rest of the costume alone.
function smoothHem(T, mesh, copy, box) {
  const {position, skinIndex, skinWeight} = copy.attributes;
  const joints = ['Hips', 'LeftUpLeg', 'RightUpLeg'].map(name =>
    mesh.skeleton.bones.findIndex(b => b.name === 'mixamorig'+name));
  if (joints.includes(-1)) return;
  const [hips, left, right] = joints;
  const height = box.max.y - box.min.y;
  const point = new T.Vector3();
  // The hem is a separate ring just below the waistband. The other large
  // components here extend down into the legs or belong to the hair / arms.
  const skirt = new Set();
  for (const group of regions(T, mesh, box, .49).large) {
    const above = group.vertices.every(i =>
      point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).y > box.min.y+.435*height);
    if (above) for (const i of group.vertices) skirt.add(i);
  }
  const hip = mesh.skeleton.bones[hips].getWorldPosition(new T.Vector3());
  const axis = mesh.skeleton.bones[left].getWorldPosition(new T.Vector3())
    .sub(mesh.skeleton.bones[right].getWorldPosition(point)).normalize();
  for (let i = 0; i < position.count; ++i) {
    point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    const y = (point.y - box.min.y) / height;
    if (y < .325 || y > .52) continue;
    let mask = 0;
    for (let k = 0; k < 4; ++k) {
      if (joints.includes(skinIndex.getComponent(i,k))) mask += skinWeight.getComponent(i,k);
    }
    if (mask < .85) continue;
    const cloth = skirt.has(i);
    const thigh = cloth ? .30*(1-T.MathUtils.smoothstep(y,.447,.495)) :
      1 - T.MathUtils.smoothstep(y,.325,.506);
    const width = cloth ? .053 : .033;
    const side = T.MathUtils.smoothstep(point.sub(hip).dot(axis)/height, -width, width);
    skinIndex.setXYZW(i, hips, left, right, 0);
    skinWeight.setXYZW(i, 1-thigh, thigh*side, thigh*(1-side), 0);
  }
}

// While a punch interrupts a stride, neither endpoint skin fits the blended
// pose. Interpolate only the changed vertices over the short transition.
function makeBlend(T, original, stride) {
  const a = original.attributes, b = stride.attributes;
  const changed = [];
  for (let i=0; i<a.skinWeight.count; ++i) {
    for (let k=0; k<4; ++k) {
      if (Math.abs(a.skinWeight.getComponent(i,k)-b.skinWeight.getComponent(i,k)) > 1e-6 ||
          a.skinIndex.getComponent(i,k) !== b.skinIndex.getComponent(i,k)) {
        changed.push(i);
        break;
      }
    }
  }
  const mixed = skinCopy(T, original);
  // Keep corrective channels bound until the outgoing pose has faded.
  mixed.morphAttributes = original.morphAttributes;
  mixed.morphTargetsRelative = original.morphTargetsRelative;
  const {skinIndex, skinWeight} = mixed.attributes;
  const weights = new Float32Array(8), bones = new Uint16Array(8);
  // More than four distinct influences cannot be passed to the shader.
  // Fade each endpoint down to its two strongest joints before crossing
  // between them. Sorting the four largest every frame makes ties jump.
  const bridges = new Map();
  function reduce(attr, i) {
    const [p,q] = [0,1,2,3].sort((j,k) =>
      attr.skinWeight.getComponent(i,k) - attr.skinWeight.getComponent(i,j));
    const wp = attr.skinWeight.getComponent(i,p), wq = attr.skinWeight.getComponent(i,q);
    return {p,q,w:wp/(wp+wq)};
  }
  function onEndpoint(attr,i,pair,t) {
    for (let k=0;k<4;k++) {
      const w = k===pair.p ? pair.w : k===pair.q ? 1-pair.w : 0;
      skinIndex.setComponent(i,k,attr.skinIndex.getComponent(i,k));
      skinWeight.setComponent(i,k,T.MathUtils.lerp(attr.skinWeight.getComponent(i,k),w,t));
    }
  }
  function bridge(i, t) {
    if (!bridges.has(i)) bridges.set(i,[reduce(a,i),reduce(b,i)]);
    const [from,to] = bridges.get(i);
    if (t<.2) return onEndpoint(a,i,from,t*5);
    if (t>.8) return onEndpoint(b,i,to,(1-t)*5);
    const u = Math.min(1, (t-.2)/.6);
    skinIndex.setXYZW(i, a.skinIndex.getComponent(i,from.p),a.skinIndex.getComponent(i,from.q),
      b.skinIndex.getComponent(i,to.p),b.skinIndex.getComponent(i,to.q));
    skinWeight.setXYZW(i,(1-u)*from.w,(1-u)*(1-from.w),u*to.w,u*(1-to.w));
  }
  function blend(amount) {
    for (const i of changed) {
      let count = 0;
      for (let k=0; k<8; ++k) {
        const attr = k<4 ? a : b;
        const weight = attr.skinWeight.getComponent(i,k%4) * (k<4 ? 1-amount : amount);
        if (!weight) continue;
        const bone = attr.skinIndex.getComponent(i,k%4);
        let j = 0;
        while (j<count && bones[j]!==bone) ++j;
        if (j===count) {
          bones[j] = bone;
          weights[j] = 0;
          count++;
        }
        weights[j] += weight;
      }
      if (count>4) {
        bridge(i,amount);
        continue;
      }
      let total = 0;
      for (let k=0; k<count; ++k) total += weights[k];
      for (let k=0; k<4; ++k) {
        skinIndex.setComponent(i,k,k<count ? bones[k] : 0);
        skinWeight.setComponent(i,k,k<count ? weights[k]/total : 0);
      }
    }
    skinIndex.needsUpdate = skinWeight.needsUpdate = true;
    return mixed;
  }
  blend.dispose = () => mixed.dispose();
  return blend;
}

export function prepareStrideSkin(T, model, kind, box) {
  if (!roles.has(kind)) return;
  const swaps = [];
  model.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    const original = mesh.geometry;
    if (!corrected.has(original)) corrected.set(original, separateSleeves(T, mesh, box, kind));
    const stride = corrected.get(original);
    if (stride !== original) swaps.push({mesh, original, stride});
  });
  const apply = amount => {
    for (const swap of swaps) {
      const {mesh, original, stride} = swap;
      if (amount <= 0) mesh.geometry = original;
      else if (amount >= 1) mesh.geometry = stride;
      else {
        swap.blend ??= makeBlend(T, original, stride);
        mesh.geometry = swap.blend(amount);
      }
    }
  };
  apply.dispose = () => {
    for (const {blend} of swaps) blend?.dispose();
  };
  return apply;
}

// Height ranges in these bind poses cover the glove/thigh junction,
// wing roots and forepaws respectively. Boss variants share this cache.
// A distributed stretch across dozens of small faces can evade a peak-edge
// test. Remove thigh influences from physically separate gloves (and vice
// versa) even for characters whose animation does not exceed the threshold.
const cuffs={incubus_final:.59,incubus:.60,hell:.59,
  lan_manager:.58,lan_school:.52,qian_manager:.53};
function cleanCuffs(T,mesh,copy,box,kind) {
  const {large,side}=regions(T,{geometry:copy,skeleton:mesh.skeleton,matrixWorld:mesh.matrixWorld},box,cuffs[kind],kind==='incubus_final'?.05:.28);
  const {skinIndex:j,skinWeight:w}=copy.attributes;
  const hips=mesh.skeleton.bones.findIndex(b=>b.name==='Hips');
  const scarf=kind==='incubus_final' ? mesh.skeleton.bones.findIndex(b=>b.name==='Scarf') : -1;
  const point=new T.Vector3();
  for(const group of large){
    // Two loose tails sit behind the armour and run almost to the boots.
    // Keep their full length on the scarf joint instead of the moving thigh.
    if(scarf>=0 && group.vertices.every(i=>
      point.fromBufferAttribute(copy.attributes.position,i).applyMatrix4(mesh.matrixWorld).z<0)){
      for(const i of group.vertices){j.setXYZW(i,scarf,0,0,0);w.setXYZW(i,1,0,0,0);}
      continue;
    }
    const ratio=group.weight/group.vertices.length;
    const arm=Math.abs(ratio)>.45?Math.sign(ratio):0;
    const fallback=arm?mesh.skeleton.bones.findIndex((b,k)=>side[k]===arm && /Hand$/.test(b.name)):hips;
    if(fallback<0)continue;
    for(const i of group.vertices){
      let total=0;
      for(let k=0;k<4;k++) {
        if(side[j.getComponent(i,k)]!==arm)w.setComponent(i,k,0);
        total+=w.getComponent(i,k);
      }
      if(total>0)for(let k=0;k<4;k++)w.setComponent(i,k,w.getComponent(i,k)/total);
      else {j.setXYZW(i,fallback,0,0,0);w.setXYZW(i,1,0,0,0);}
    }
  }
}
const bands={
  incubus_final:[.32,.69,13],qian_manager:[.32,.65,6],incubus:[.35,.68,6],
  jiasen:[.30,.67,12], jiamang:[.30,.67,12], kaban:[.29,.64,6], kabanKing:[.29,.64,12],
  folaidi:[.29,.63,9], angel:[.30,.90,9],
  student_spirit:[.35,.87,5], brave_spirit:[.35,.87,5],
  ganqiaoFull:[-.02,1.01,18],
  lan_school:[.21,.74,12],lan_manager:[.30,.70,14],
  hell:[.30,.68,15],
};
const fitted=new WeakMap();
export function fitCostume(T,model,kind,box) {
  if(!bands[kind])return;
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh || !mesh.geometry.index)return;
    const original=mesh.geometry;
    if(!fitted.has(original)){
      const copy=skinCopy(T,original);
      const split=(kind==='jiasen'||kind==='jiamang'||kind==='qian_manager'||kind==='kaban'||kind==='kabanKing') && freeGloves(T,mesh,copy,box,kind);
      if(cuffs[kind] && (kind!=='qian_manager'||split))cleanCuffs(T,mesh,copy,box,kind);
      else if(!split){
        copy.morphAttributes=original.morphAttributes;
        copy.morphTargetsRelative=original.morphTargetsRelative;
      }
      relaxBand(T,mesh,copy,box,...bands[kind]);
      fitted.set(original,copy);
    }
    mesh.geometry=fitted.get(original);
  });
}
