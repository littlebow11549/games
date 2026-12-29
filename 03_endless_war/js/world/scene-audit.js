// Opt-in EW-AUDIT.5. Reuse decoded district surfaces. No screen overlay, geometry,
// lights, simulation, transforms or UV channels are replaced by this pass.
import * as THREE from 'three';

export const auditOn = () => typeof location !== 'undefined' &&
  new URLSearchParams(location.search).get('auditScene') === '1';

const metal = 'ar107-iron', slate = 'ar107-indigo', stone = 'ar107-schist';
export function auditTiles(id) {
  const tiles = [metal, id[0] === '4' ? stone : slate];
  if (id === '2-1' || id[0] === '3') tiles.push('cedar');
  if (id[0] === '5' || id[0] === '6' || id === '2-2') tiles.push('lake-enamel');
  return tiles;
}

const roots = new Set(['stage-gates','DistrictRims','Stage11TripoArt','Stage12TripoArt',
  'TidalDistrict','StormCity','ThunderTower','WastelandMine','CoreFurnace',
  'KunlunCore','TurningRings','MirrorDepths']);

export function surfaceRole(id, mesh, mat) {
  if (mat.transparent || mat.opacity < 1) return;
  if (mat.isShaderMaterial && mesh.name.startsWith('Facade_') && !mat.defines?.PRISM &&
      mesh.geometry.attributes.pigment && mat.fragmentShader.includes('vec3 c=tint.rgb*')) {
    return {'1-1':slate,'1-2':metal,'2-1':'cedar','2-2':'lake-enamel'}[id];
  }
  if (!mat.isMeshStandardMaterial) return;
  if (mesh.isSkinnedMesh || !mesh.geometry.attributes.normal) return;
  for (let node=mesh; node; node=node.parent) {
    if (/^(MinerBodies|MinerHeads|HailanEscort|AR112|AR052|CoreGuard)/.test(node.name)) return;
  }
  const map = mat.map?.name || '';
  if (/AR112_|AR052-|^tripo/i.test(map)) return;
  // Leave authored normal relief, high resolution atlases, translucent and
  // emissive inserts, and the dedicated nine-room AR107 shader stack intact.
  if (mat.normalMap || mat.bumpMap || /AR107-v2-pbr-.*-deck/.test(mat.customProgramCacheKey())) return;
  if (/-(lens|crystal)$|^MirrorBell|^Mirror_etched/.test(map)) return;
  const hint = [map, mesh.name, mesh.userData.finish].join(' ');
  if (mat.map?.image?.width >= 1024 && !/^(Deck_|EW_Walkable_Union)/.test(mesh.name)) return;
  if (/wood|timber|cedar|drumskin|cloth/i.test(hint) && (id === '2-1' || id[0] === '3')) return 'cedar';
  if (/steel|iron|brass|bronze|gold|gilt|pipe|rail|cap|belt|metal|shell|trim/i.test(hint) || mat.metalness > .23) return metal;
  if (id[0] === '4') return stone;
  if (id[0] === '5' || id[0] === '6' || id === '2-2') return 'lake-enamel';
  return slate;
}

// Derive projection weights from the actual face direction, including non-uniform
// instance scale. Local axes stay attached to moving platforms, gears and doors.
const vertex = `
  #include <begin_vertex>
  mat3 ewBasis=mat3(modelMatrix);
  #ifdef USE_INSTANCING
    ewBasis *= mat3(instanceMatrix);
  #endif
  ewDetailPos=position*vec3(length(ewBasis[0]),length(ewBasis[1]),length(ewBasis[2]));
`;
const fragment = `
  vec3 ewP=ewDetailPos*ewDetailScale;
  vec3 ewA=dFdx(ewP), ewB=dFdy(ewP);
  vec3 ewW=abs(cross(ewA,ewB));
  ewW/=max(max(ewW.x,ewW.y),max(.0000001,ewW.z));
  ewW=pow(ewW,vec3(4.));
  ewW/=max(.0001,ewW.x+ewW.y+ewW.z);
  vec3 ewTex=texture2D(ewDetail,ewP.zy).rgb*ewW.x
    +texture2D(ewDetail,ewP.xz).rgb*ewW.y+texture2D(ewDetail,ewP.xy).rgb*ewW.z;
  float ewHeight=clamp((dot(ewTex,vec3(.2126,.7152,.0722))-ewMean)*ewContrast,-1.,1.);
  float ewGain=ewAmount*ewHeight;
  diffuseColor.rgb*=1.+ewGain;
  roughnessFactor=clamp(roughnessFactor-ewGain*.48,.04,1.);
  vec3 ewU=dFdx(-vViewPosition),ewV=dFdy(-vViewPosition);
  vec3 ewR=cross(ewV,normal),ewS=cross(normal,ewU);
  float ewDet=dot(ewU,ewR);
  vec3 ewGradient=dFdx(ewGain)*ewR+dFdy(ewGain)*ewS;
  normal=normalize(normal-.028*sign(ewDet)*ewGradient/max(.000001,abs(ewDet)));
  #include <lights_physical_fragment>
`;

function tileUniforms(image, role) {
  const texture = new THREE.CanvasTexture(image);
  texture.name = 'EW-detail-' + role;
  // Linear data texture: raw channel values are used as relief, not display colour.
  texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping;
  texture.anisotropy = 4;
  const data = image.getContext('2d').getImageData(0,0,image.width,image.height).data;
  let n = 0, sum = 0, squares = 0;
  for (let i = 0; i < data.length; i += 4 * 31) {
    const l = (.2126*data[i] + .7152*data[i+1] + .0722*data[i+2])/255;
    n++; sum += l; squares += l*l;
  }
  const mean = sum/n;
  return {
    ewDetail:{value:texture}, ewMean:{value:mean},
    ewContrast:{value:.68/Math.sqrt(Math.max(.0009,squares/n-mean*mean))},
    ewDetailScale:{value: role === metal ? .48 : role === 'cedar' ? .39 : .28}
  };
}

// The district facade shader has its own pigment, seams, glass, lamps and
// specular response. Alter the base pigment only, ahead of those operations.
function facadeDetail(material,uniforms,amount) {
  const copy=material.clone();
  Object.assign(copy.uniforms,uniforms,{ewAmount:amount});
  copy.fragmentShader=`
    uniform sampler2D ewDetail;
    uniform float ewMean, ewContrast, ewAmount, ewDetailScale;
  ` + copy.fragmentShader.replace('vec3 c=tint.rgb*',`
    vec3 ewW=pow(abs(N),vec3(4.));
    ewW/=max(.0001,ewW.x+ewW.y+ewW.z);
    vec3 ewP=p*ewDetailScale;
    vec3 ewTex=texture2D(ewDetail,ewP.zy).rgb*ewW.x
      +texture2D(ewDetail,ewP.xz).rgb*ewW.y+texture2D(ewDetail,ewP.xy).rgb*ewW.z;
    float ewHeight=clamp((dot(ewTex,vec3(.2126,.7152,.0722))-ewMean)*ewContrast,-1.,1.);
    vec3 c=tint.rgb*(1.+ewAmount*ewHeight)*
  `);
  return copy;
}

export function installSceneAudit(stage, read) {
  const tiles = new Map(), originals = new Map(), variants = new Map(), entries = [];
  const expected = auditTiles(stage.id);
  function visit(mesh) {
    if (!mesh.isMesh || originals.has(mesh)) return;
    const source = mesh.material;
    const materials = [].concat(source).map(mat => {
      const chosen = surfaceRole(stage.id,mesh,mat);
      const cache = mat.id + ":" + chosen;
      if (chosen && !variants.has(cache)) {
        const image = read(chosen);
        if (image) {
          if (!tiles.has(chosen)) tiles.set(chosen,tileUniforms(image,chosen));
          if (mat.isShaderMaterial) {
            const strength=.34, amount={value:strength};
            const copy=facadeDetail(mat,tiles.get(chosen),amount);
            variants.set(cache,{copy,chosen,strength,amount});
            entries.push({mesh,mat:copy,role:chosen});
            return copy;
          }
          const compile = mat.onBeforeCompile, cacheKey = mat.customProgramCacheKey;
          const base = cacheKey.call(mat);
          const strength = stage.id[0] === '5' ? (mat.map ? .11 : .26) : (mat.map ? .29 : .46);
          // A room may share geometry finishes with enemies spawned later.
          // Isolate the shader while retaining live animated colour references.
          const copy = mat.clone();
          copy.color = mat.color;
          copy.emissive = mat.emissive;
          // Furnace pipes still respond to unlocking their respective valves.
          if (mesh.name.startsWith('Pipe_')) copy.onBeforeRender = () => {
            copy.emissiveIntensity = mat.emissiveIntensity;
          };
          const amount = {value:strength};
          variants.set(cache,{copy,chosen,strength,amount});
          copy.customProgramCacheKey = () => base + '|EW-relief-1';
          copy.onBeforeCompile = function(shader,renderer) {
            compile.call(this,shader,renderer);
            Object.assign(shader.uniforms,tiles.get(chosen),{ewAmount:amount});
            shader.vertexShader = 'varying vec3 ewDetailPos;\n' +
              shader.vertexShader.replace('#include <begin_vertex>',vertex);
            // Shared AR107 finishes are active only inside authored rooms.
            // Let that shader own their relief there, fill in everywhere else.
            const finish = shader.uniforms.ar107Mix ?
              fragment.replace('ewAmount*ewHeight','ewAmount*ewHeight*(1.-ar107Mix)') : fragment;
            shader.fragmentShader = 'varying vec3 ewDetailPos; uniform sampler2D ewDetail; uniform float ewAmount, ewDetailScale, ewMean, ewContrast;\n' +
              shader.fragmentShader.replace('#include <lights_physical_fragment>',finish);
          };
        }
      }
      const actual = variants.get(cache)?.copy || mat;
      entries.push({mesh,mat:actual,role:actual === mat ? '' : chosen});
      return actual;
    });
    originals.set(mesh,source);
    mesh.material = Array.isArray(source) ? materials : materials[0];
  }
  function add(root) {
    if (roots.has(root.name)) root.traverse(visit);
  }
  stage.g.scene.children.forEach(add);
  return {
    entries, add,
    missing: expected.filter(key=>!read(key)),
    setEnabled(on) { for (const item of variants.values()) item.amount.value = on ? item.strength : 0; },
    dispose() {
      for (const [mesh,source] of originals) mesh.material = source;
      for (const {copy} of variants.values()) copy.dispose();
      variants.clear();
      for (const uniforms of tiles.values()) uniforms.ewDetail.value.dispose();
      entries.length = 0; originals.clear(); tiles.clear();
    }
  };
}
