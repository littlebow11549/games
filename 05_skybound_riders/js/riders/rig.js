// All parts are built at authoring scale (metres) and bound once. A material
// channel per vertex keeps enamel, cloth and luminous inlays in one draw.
import * as T from '../../vendor/three/three.module.js';

import { riderLight, surfaceGLSL } from './surfaces.js?v=r54-infinity';

const { abs, sin, cos, PI, sign, pow } = Math;
export const TAU = 2 * PI;
export const sides = [-1, 1];
export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const smooth = x => x * x * (3 - 2 * x);

export function paint(hex, roughness = .5, metal = 0, glow = 0) {
  const { r, g, b } = new T.Color(hex);
  return [r, g, b, roughness, metal, glow];
}

const accents = {
  blade: 0x48ffe3, angel: 0xffbf86, pilot: 0x64dbff, psy: 0xbf73ff, armor: 0x5fabff
};

function surface(charge, lighting) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  material.name = 'rider • woven, lacquer and metal';
  material.onBeforeCompile = shader => {
    shader.uniforms.riderCharge = charge;
    shader.uniforms.riderAtlas = lighting.faces;
    shader.uniforms.riderFabrics = lighting.fabrics;
    // Atelier.vertex binds at most two joints. Reuse the normal's skin
    // matrix for position, halving the number of bone texture fetches.
    shader.vertexShader = 'attribute vec3 finish; varying vec3 vFinish; attribute vec4 weave; varying vec4 vWeave;\n' + shader.vertexShader
      .replace('#include <skinbase_vertex>', `
        mat4 riderSkin = bindMatrixInverse * (
          skinWeight.x * getBoneMatrix(skinIndex.x) +
          skinWeight.y * getBoneMatrix(skinIndex.y)) * bindMatrix;
      `)
      .replace('#include <skinnormal_vertex>', 'objectNormal = mat3(riderSkin) * objectNormal;')
      .replace('#include <skinning_vertex>', 'transformed = (riderSkin * vec4(transformed, 1.)).xyz;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n vFinish = finish; vWeave = weave;');
    shader.fragmentShader = surfaceGLSL+'\nuniform vec4 riderCharge; varying vec3 vFinish;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = riderAlbedo(diffuseColor.rgb);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;')
      .replace('#include <emissivemap_fragment>', `
        // Soft sky/horizon reflection for polished surfaces. The world has no
        // environment map. Keep directional lighting and ACES in linear space.
        vec3 eye = normalize(vViewPosition);
        vec3 reflected = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
        float horizon = 1.0 - smoothstep(.0,.25 + roughnessFactor * .6,abs(reflected.y - .1));
        vec3 sky = mix(vec3(.18,.115,.083),vec3(.34,.52,.84),smoothstep(-.07,.4,reflected.y));
        // A tight warm glint inside the broad horizon separates polished
        // trim from satin, even when the rider is in the sun's shadow.
        float polish = 1.0 - roughnessFactor;
        float glint = horizon * horizon * polish * polish;
        sky += vec3(1.6, 1.25, .86) * glint * glint;
        sky += horizon * vec3(.99,.78,.57) * (1.05 - roughnessFactor);
        // A dark ground band, a cool softbox and a thin warm line on polished edges.
        float glancing = 1.0 - smoothstep(.0,.027+.10*roughnessFactor,abs(reflected.y-.107));
        sky += metalnessFactor * (vec3(1.5,.88,.42)*glancing
          + vec3(.66,.96,1.35)*smoothstep(.58,.665,reflected.x));
        sky *= .35 + .65*vWeave.w;
        if(vWeave.z<0.) {
          float lift=.31+.055*max(reflected.y,0.);
          totalEmissiveRadiance+=diffuseColor.rgb*lift;
        }
        if(vWeave.z>.5 && vWeave.z<1.5){
          float highlight=pow(.5+.5*sin(vWeave.y*14.+reflected.y*3.),6.);
          totalEmissiveRadiance += (vec3(.022,.023,.036)+.085*diffuseColor.rgb)
            *highlight*max(.0,normal.z)*vWeave.w;
        }
        float grazing = pow(1.0 - clamp(dot(normal,eye), 0.0, 1.0), 3.);
        vec3 coat = mix(vec3(.04),diffuseColor.rgb,metalnessFactor);
        vec3 accent = riderCharge.rgb * riderCharge.w;
        diffuseColor.rgb *= mix(vec3(.94), vec3(.76,.83,.93), grazing * roughnessFactor);
        totalEmissiveRadiance += diffuseColor.rgb * vFinish.z * (1.0 + .89 * riderCharge.w);
        totalEmissiveRadiance += accent * (.24 * min(vFinish.z,1.) + .82 * grazing);
        totalEmissiveRadiance += grazing * vec3(.095,.14,.23) * (.42+.58*vWeave.w)*roughnessFactor;
        totalEmissiveRadiance += (coat + grazing * (.095 + .15 * metalnessFactor))
          * sky * (1.0 - .79 * roughnessFactor);
      `);
  };
  return material;
}

// The rows have predictable topology. Generate weld normals directly from
// the same indices and omit degenerate triangles at closed tips.
function geometryNormals(pos,indices,translucent) {
  const normals = new Float32Array(pos.length);
  let count = 0, split = -1;
  for (let i=0;i<indices.length;i+=3) {
    if (i===translucent) split=count;
    const a = indices[i]*3, b = indices[i+1]*3, c = indices[i+2]*3;
    const ux = pos[b]-pos[a], uy = pos[b+1]-pos[a+1], uz = pos[b+2]-pos[a+2];
    const vx = pos[c]-pos[a], vy = pos[c+1]-pos[a+1], vz = pos[c+2]-pos[a+2];
    const x = uy*vz - uz*vy, y = uz*vx - ux*vz, z = ux*vy - uy*vx;
    if (x*x+y*y+z*z < 1e-21) continue;
    indices[count++] = a/3;
    indices[count++] = b/3;
    indices[count++] = c/3;
    normals[a] += x; normals[a+1] += y; normals[a+2] += z;
    normals[b] += x; normals[b+1] += y; normals[b+2] += z;
    normals[c] += x; normals[c+1] += y; normals[c+2] += z;
  }
  for (let i=0;i<normals.length;i+=3) {
    const x = normals[i], y = normals[i+1], z = normals[i+2];
    const inv = 1 / (Math.sqrt(x*x+y*y+z*z) || 1);
    normals[i] *= inv; normals[i+1] *= inv; normals[i+2] *= inv;
  }
  return {normals, count, split};
}

function round(x, power) {
  return abs(x) < 1e-8 ? 0 : power === 1 ? x : sign(x) * pow(abs(x), power);
}

// Reserve enough capacity per quality tier to avoid reallocations during
// loading. The dynamic builder can grow these as the models evolve.
const vertexBudgets = {
  viewArms: [7104,11904,18304], pilot: [12288,18944,24064], blade: [8704,15104,21248],
  angel: [10496,21760,30976], psy: [10240,18176,24064], armor: [10240,14336,18176]
};

// Primitive builders accept local coordinates in their owner's bone space.
// A sample's fourth value shades its base paint. The optional final pair
// specifies a neighbouring bone and weight, e.g. cloth between two joints.
export class Atelier {
  constructor(name, quality) {
    this.quality = quality;
    this.high = quality === 'high';
    this.low = quality === 'low';
    this.n = this.low ? 8 : this.high ? 16 : 12;
    this.root = new T.Group();
    this.root.name = name;
    this.bones = [];
    this.base = this.bone(null, 'Origin');
    this.sockets = [];
    this.sections = new Map();
    this.size = vertexBudgets[name][this.low ? 0 : this.high ? 2 : 1];
    this.vertices = this.indices = 0;
    this.coords = new Float32Array(this.size * 3);
    this.color = new Float32Array(this.size * 3);
    this.finish = new Float32Array(this.size * 3);
    this.weave = new Float32Array(this.size * 4);
    this.weights = new Float32Array(this.size * 4);
    this.joints = new Uint8Array(this.size * 4);
    this.faces = new Uint16Array(this.size * 6);
  }
  bone(parent, name, x = 0, y = 0, z = 0) {
    const node = new T.Bone();
    node.name = name;
    node.position.set(x, y, z);
    node.bindPoint = node.position.clone();
    if (this.bones.length >= 256) throw new RangeError('Rider exceeds 8-bit joint budget');
    node.boneIndex = this.bones.length;
    this.bones.push(node);
    if (parent) {
      parent.add(node);
      node.bindPoint.add(parent.bindPoint);
    }
    return node;
  }
  socket(bone, x, y, z, name = 'trail') {
    const anchor = new T.Object3D();
    anchor.name = name;
    anchor.position.set(x,y,z);
    bone.add(anchor);
    this.sockets.push(anchor);
    return anchor;
  }
  expand() {
    this.size *= 2;
    for (const key of ['coords','color','finish','weave','weights','joints','faces']) {
      const source = this[key];
      this[key] = new source.constructor(source.length * 2);
      this[key].set(source);
    }
  }
  vertex(bone, mat, x, y, z, shade = 1, second, influence = 0, first = bone) {
    const origin = bone.bindPoint;
    const a = this.vertices * 3, b = this.vertices * 4;
    this.vertices++;
    this.coords[a] = origin.x+x; this.coords[a+1] = origin.y+y; this.coords[a+2] = origin.z+z;
    this.color[a] = mat[0]*shade; this.color[a+1] = mat[1]*shade; this.color[a+2] = mat[2]*shade;
    this.finish[a] = mat[3]; this.finish[a+1] = mat[4]; this.finish[a+2] = mat[5];
    this.weave[b+3]=1;
    this.weights[b] = 1-influence; this.weights[b+1] = influence;
    this.joints[b] = first.boneIndex; this.joints[b+1] = second?.boneIndex ?? 0;
  }
  grid(cols, rows, reverse, wrap) {
    const stride = cols + (wrap ? 0 : 1);
    const end = this.vertices + stride * (rows+1);
    if (end > 65535) throw new RangeError('Rider exceeds 16-bit vertex budget');
    while (end > this.size) this.expand();
    let i = this.vertices;
    for (let v = 0; v < rows; ++v) {
      for (let u = 0; u < cols; ++u) {
        const a = i + u;
        const b = i + (u + 1) % stride;
        const c = a + stride;
        const d = b + stride;
        const j = this.indices;
        this.faces[j] = a; this.faces[j+1] = reverse?c:b; this.faces[j+2] = reverse?b:c;
        this.faces[j+3] = b; this.faces[j+4] = reverse?c:d; this.faces[j+5] = reverse?d:c;
        this.indices += 6;
      }
      i += stride;
    }
  }
  patch(bone, mat, cols, rows, sample, reverse = false, kind = mat.weave || 0) {
    this.grid(cols, rows, reverse, false);
    for (let v = 0; v <= rows; ++v) {
      for (let u = 0; u <= cols; ++u) {
        const p=sample(u / cols, v / rows, u, v);
        this.vertex(bone, mat, ...p);
        if(kind){
          const k=4*(this.vertices-1);
          this.weave[k]=p[7]??u/cols; this.weave[k+1]=p[8]??v/rows;
          this.weave[k+2]=p[9]??kind;
        }
      }
    }
  }

  // Reuse the superellipse cross sections for every row of a sweep.
  section(n, power) {
    const key = n + ':' + power;
    if (!this.sections.has(key)) {
      const points = new Float64Array(n*2);
      for (let i=0;i<n;i++) {
        const a = i * TAU / n;
        points[i*2] = round(cos(a),power);
        points[i*2+1] = round(sin(a),power);
      }
      this.sections.set(key,points);
    }
    return this.sections.get(key);
  }
  // Loft along Y, Z or X. Rows go from low to high, each shaped as
  // [axis, radiusA, radiusB, centreA, centreB, shade, secondBone, weight].
  // Y uses X/Z cross sections, Z uses X/Y, X uses Y/Z.
  loft(bone, mat, rows, axis = 'y', power = 1, n = this.n) {
    const vertical = axis === 'y', lateral = axis === 'x';
    const reverse = vertical !== (rows[0][0] > rows.at(-1)[0]);
    const section = this.section(n,power);
    this.grid(n, rows.length - 1, reverse, true);
    let row=0;
    for (const [h, rx, ry = rx, cx = 0, cy = 0, shade = 1, secondary, mix, first] of rows) {
      for (let i = 0; i < n; ++i) {
        const u = cx + rx * section[i*2];
        const v = cy + ry * section[i*2+1];
        if (vertical) this.vertex(bone, mat, u,h,v,shade,secondary,mix,first);
        else if (lateral) this.vertex(bone, mat, h,u,v,shade,secondary,mix,first);
        else this.vertex(bone, mat, u,v,h,shade,secondary,mix,first);
        if(mat.weave){
          const k=4*(this.vertices-1);
          this.weave[k]=.5+.5*section[i*2];this.weave[k+1]=row/(rows.length-1);this.weave[k+2]=mat.weave;
        }
      }
      row++;
    }
  }
  form(bone, mat, x,y,z, w,h,d, power = 1, n = this.n, steps = Math.ceil(n * .48)) {
    const rows = [];
    for (let i = 0; i <= steps; ++i) {
      const a = PI * (i / steps - .5);
      const r = round(cos(a),power);
      rows.push([y + h * round(sin(a),power),w * r,d * r,x,z,.78 + .22 * i / steps]);
    }
    this.loft(bone, mat, rows, 'y', power, n);
  }

  // Sweep through 3D control sections. The first radius follows the projected
  // guide vector. A non-circular stroke makes a strap, feather or sculpted lock.
  stroke(bone, mat, path, guide = [1,0,0], n = this.low ? 4 : 6, power = 1) {
    if(mat.weave===1 && path.length>3 && path.length<12 && path[0].length<7 && path.some(p=>p[3]>.006)) {
      // Rounded hair silhouettes, including the mobile mesh. Preserve taper
      // and all authored knot positions without interpolating any joints.
      const knots=[];
      for(let j=0;j<path.length-1;j++){
        const a=path[Math.max(0,j-1)],b=path[j],c=path[j+1],d=path[Math.min(path.length-1,j+2)];
        const q=b.map((f,k)=>k<3?(9*(f+c[k])-a[k]-d[k])/16:(f+(c[k]??(k===4?c[3]:1)))*.5);
        knots.push(b,q);
      }
      path=[...knots,path.at(-1)];
    }
    const tangent = new T.Vector3(), u = new T.Vector3(...guide);
    const v = new T.Vector3(), temp = new T.Vector3();
    const section = this.section(n,power);
    this.grid(n, path.length - 1, false, true);
    for (let j = 0; j < path.length; ++j) {
      const [x,y,z,w,h = w,shade = 1,other,mix,first] = path[j];
      tangent.fromArray(path[Math.min(path.length - 1,j + 1)])
        .sub(temp.fromArray(path[Math.max(0,j - 1)])).normalize();
      if (abs(u.dot(tangent)) > .995) {
        if (abs(tangent.y) < .9) u.set(0,1,0);
        else u.set(0,0,1);
      }
      v.crossVectors(tangent,u).normalize();
      u.crossVectors(v,tangent).normalize();
      for (let i = 0; i < n; ++i) {
        const p = w * section[i*2], q = h * section[i*2+1];
        this.vertex(bone,mat, x + u.x * p + v.x * q, y + u.y * p + v.y * q,
          z + u.z * p + v.z * q, shade,other,mix,first);
        if(mat.weave){
          const k=4*(this.vertices-1);
          this.weave[k]=section[i*2];this.weave[k+1]=j/(path.length-1);this.weave[k+2]=mat.weave;
        }
      }
    }
  }
  // Convex armour panel with a narrow edge break. Corners are supplied in 3D.
  panel(bone, mat, vertices, extrusion, bevel = .09) {
    const center = new T.Vector3(), temp = new T.Vector3();
    for (const p of vertices) center.add(temp.fromArray(p));
    center.multiplyScalar(1 / vertices.length);
    const [a,b,c] = vertices;
    const normal = new T.Vector3(...b).sub(temp.fromArray(a))
      .cross(new T.Vector3(...c).sub(temp.fromArray(a)));
    const dir = new T.Vector3(...extrusion);
    const backwards = normal.dot(dir) < 0;
    const w=mat.weave&&new T.Box3().setFromPoints(vertices.map(v=>new T.Vector3(...v)));
    let i=0,j=1;
    if(w){
      const size=w.getSize(new T.Vector3());
      if(size.x<Math.min(size.y,size.z))i=2;
      else if(size.y<size.z)j=2;
    }
    const n = vertices.length;
    this.grid(n,4,backwards,true);
    for (const [width, offset, shade] of [[0,-.5,.4],[1,-.5,.65],[1,.24,.88],[1-bevel,.5,1.15],[0,.5,.94]]) {
      for (const [x,y,z] of vertices) {
        temp.set(x,y,z).lerp(center,1-width).addScaledVector(dir,offset);
        this.vertex(bone,mat,temp.x,temp.y,temp.z,shade);
        if(w){
          const k=4*(this.vertices-1);
          const get=a=>clamp((temp.getComponent(a)-w.min.getComponent(a))/Math.max(.0001,w.max.getComponent(a)-w.min.getComponent(a)));
          this.weave[k]=get(i);this.weave[k+1]=get(j);this.weave[k+2]=mat.weave;
        }
      }
    }
  }
  startVeil() {
    this.translucent = this.indices;
  }
  build(animate) {
    const geom = new T.BufferGeometry();
    const attr = (arr,n) => new T.BufferAttribute(arr.subarray(0,this.vertices*n),n);
    const pos = attr(this.coords,3);
    const { normals, count, split } = geometryNormals(pos.array,this.faces.subarray(0,this.indices),this.translucent);
    geom.setIndex(new T.BufferAttribute(this.faces.subarray(0,count),1));
    geom.setAttribute('position',pos);
    geom.setAttribute('normal',new T.BufferAttribute(normals,3));
    geom.setAttribute('weave',attr(this.weave,4));
    geom.setAttribute('color',attr(this.color,3));
    geom.setAttribute('finish',attr(this.finish,3));
    geom.setAttribute('skinIndex',attr(this.joints,4));
    geom.setAttribute('skinWeight',attr(this.weights,4));
    // Let the construction buffers be collected even when a closure keeps
    // the atelier alive. Only the packed GPU buffers are needed in flight.
    this.faces = this.coords = this.color = this.finish = this.weave = this.joints = this.weights = null;
    this.sections.clear();
    const tint = new T.Color(accents[this.root.name] ?? 0xffffff);
    const charge = { value: new T.Vector4(tint.r,tint.g,tint.b,0) };
    const lights = riderLight(this.root.name,this.quality,geom,this.fitted);
    const materials = [surface(charge,lights)];
    if (split >= 0) {
      const veil = surface(charge,lights);
      veil.name = 'chiffon';
      veil.transparent = true;
      veil.opacity = .42;
      veil.depthWrite = false;
      veil.forceSinglePass = true;
      materials.push(veil);
      geom.addGroup(0,split,0);
      geom.addGroup(split,count-split,1);
    }
    const mesh = new T.SkinnedMesh(geom, materials.length>1?materials:materials[0]);
    mesh.name = this.root.name + ' • body';
    mesh.add(this.base);
    this.root.add(mesh);
    this.root.updateMatrixWorld(true);
    const skeleton = new T.Skeleton(this.bones);
    mesh.bind(skeleton);
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), 4.6);
    mesh.frustumCulled = false;
    const root = this.root;
    const socketList = this.sockets;
    return {
      root, sockets: socketList, ready:lights.ready,
      update(input) {
        charge.value.w = clamp(input.skill ?? 0);
        animate(input, charge.value.w * (input.reduced ? .3 : 1));
      },
      dispose() {
        root.removeFromParent();
        root.traverse(node => {
          if (node.isMesh && node !== mesh) {
            node.geometry.dispose();
            node.material.dispose();
          }
        });
        lights.dispose();
        skeleton.dispose();
        geom.dispose();
        for (const material of materials) material.dispose();
        root.clear();
      }
    };
  }
}
