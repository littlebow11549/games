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

function separateSleeves(T, mesh, box, kind) {
  const geometry = mesh.geometry;
  const {position, skinIndex, skinWeight} = geometry.attributes;
  if (!geometry.index || !skinIndex || !skinWeight) return geometry;

  // Only join vertices below the elbows, including duplicates at UV seams.
  const height = box.max.y - box.min.y;
  const elbowCut = kind === 'nightmare' ? .62 : .603;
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
    if (level < .36 || level >= elbowCut) continue;
    // A numeric seam key avoids thousands of allocations per character.
    point.multiplyScalar(1e5 / height).round();
    const key = (point.x * 131072 + point.y) * 131072 + point.z;
    parent[i] = seams.get(key) ?? i;
    seams.set(key, i);
  }
  const indices = geometry.index.array;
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
  const large = [...groups.values()].filter(g => g.vertices.length > 300);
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
    // The left glove of Nightmare has large patches with no arm weights.
    // Blend from the relaxed wrist to the elbow using the bind pose heights.
    const rebuild = arm && forearm >= 0 && upper >= 0 && group.vertices.some(i =>
      [0,1,2,3].every(k => !skinWeight.getComponent(i,k) || side[skinIndex.getComponent(i,k)] !== arm));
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
  if (kind === 'angel_playable') smoothHem(T, mesh, copy, box);
  return copy;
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
  const hip = mesh.skeleton.bones[hips].getWorldPosition(new T.Vector3());
  const axis = mesh.skeleton.bones[left].getWorldPosition(new T.Vector3())
    .sub(mesh.skeleton.bones[right].getWorldPosition(point)).normalize();
  for (let i = 0; i < position.count; ++i) {
    point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    const y = (point.y - box.min.y) / height;
    if (y < .375 || y > .5) continue;
    let mask = 0;
    for (let k = 0; k < 4; ++k) {
      if (joints.includes(skinIndex.getComponent(i,k))) mask += skinWeight.getComponent(i,k);
    }
    if (mask < .99) continue;
    const thigh = 1 - T.MathUtils.smoothstep(y, .39, .49);
    const side = T.MathUtils.smoothstep(point.sub(hip).dot(axis)/height, -.04, .04);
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
  const {skinIndex, skinWeight} = mixed.attributes;
  const weights = new Float32Array(8), bones = new Uint16Array(8);
  return amount => {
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
      // Merge duplicates before retaining the four strongest joints per vertex.
      while (count>4) {
        let min = 0;
        for (let k=1; k<count; ++k) if (weights[k]<weights[min]) min=k;
        --count;
        bones[min]=bones[count];
        weights[min]=weights[count];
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
  };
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
  return amount => {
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
}
