import { carvedScene } from './scene-carving.js';
// EW-AUDIT.5. Only the candidate installs the pass. No new draw calls or
// collision meshes. Material variants, textures and listeners belong to a stage.
import * as THREE from 'three';

export const auditOn = () => typeof location !== 'undefined' &&
  new URLSearchParams(location.search).get('auditScene') === '1';

const profiles = {
  // Local repeat in metres, relief height, roughness modulation, chromatic share.
  steel:   [2.55,.021,.096,.17],
  bronze:  [1.65,.018,.116,.15],
  basalt:  [3.60,.048,.120,.15],
  jade:    [3.45,.013,.068,.14],
  wood:    [2.70,.029,.095,.13],
  ceramic: [2.90,.017,.078,.09],
};
export const isAuditTile = name => Object.hasOwn(profiles,name);
export const auditTiles = id => ['steel','bronze','basalt','ceramic',
  id==='2-1'||/^[34]-/.test(id) ? 'wood' : 'jade'];

const roots = new Set(['stage-gates','DistrictRims','Stage11TripoArt','Stage12TripoArt',
  'TidalDistrict','StormCity','ThunderTower','WastelandMine','CoreFurnace',
  'KunlunCore','TurningRings','MirrorDepths','MaterialReview']);
const cast = /^(MinerBodies|MinerHeads|HailanEscort|AR112|AR052|CoreGuard)/;
const stormProp = /^prop_storm(train_head|train_car|guardian)$/;
const shiftDeck = mat => mat.isShaderMaterial && mat.uniforms.soon &&
  mat.fragmentShader.includes('gl_FragColor=vec4(mix(light,pit,');
const landmark = /^(SuspendedHull|ReverseEngine|InvertedOreSkip|RisingOre)$/;
const screen = /^(DayGlass|LightSpans)$/;

function actor(mesh,mat) {
  if (mesh.isSkinnedMesh || /^(AR112_|AR052-)/i.test(mat.map?.name || '')) return true;
  for(let node=mesh;node;node=node.parent) if(cast.test(node.name)) return true;
  return false;
}

// Explicit opt-in for translucent solids. Preserve day/night alpha, countdown
// tints, warning flashes and additive markers even when they use the same shape.
function pane(id,mesh,mat) {
  return id[0]==='5' && mat.isMeshBasicMaterial && mat.transparent &&
    mat.blending===THREE.NormalBlending && mesh.geometry.type==='BoxGeometry' &&
    (screen.test(mesh.name) || (!mesh.name && [0x3a5bd8,0xffdf9a].includes(mat.color.getHex())));
}

export function surfaceRole(id, mesh, mat) {
  if (actor(mesh,mat)) return;
  if (mat.isMeshStandardMaterial && isAuditTile(mesh.userData.auditRole)) return mesh.userData.auditRole;
  if (mat.isShaderMaterial) {
    if (mesh.name.startsWith('Facade_') && !mat.defines?.PRISM &&
        mesh.geometry.attributes.pigment && mat.fragmentShader.includes('vec3 c=tint.rgb*'))
      return {'1-1':'ceramic','1-2':'steel','2-1':'wood','2-2':'jade'}[id];
    if (id[0]==='5' && shiftDeck(mat)) return 'jade';
    return;
  }
  const geo=mesh.geometry, map=mat.map?.name || '';
  if (pane(id,mesh,mat)) return 'jade';
  if (mesh.name==='BridgeTreads' && mat.isMeshBasicMaterial)
    return id==='2-1' ? 'wood' : id==='2-2' ? 'jade' : 'steel';
  if (!mat.isMeshStandardMaterial || !geo.attributes.normal) return;
  if (mat.transparent && !(id==='6-1' && landmark.test(mesh.name))) return;
  // Native PBR and the nine dedicated physical decks already have relief.
  if (mat.normalMap || mat.bumpMap || /AR107-v2-pbr-.*-deck/.test(mat.customProgramCacheKey())) return;
  if (/^MirrorBell/.test(map)) return 'bronze';
  for (let node=mesh;node;node=node.parent) if(node.name==='BoathouseFishingBoat')return 'wood';
  if (/^Mirror_etched/.test(map)) return mesh.name==='RisingOre'?'basalt':'steel';
  if (/-lens$/.test(map)) return;
  if (/-crystal$/.test(map)) {
    if (id==='2-1' && geo.type==='SphereGeometry') return 'ceramic'; // painted buoys
    return;
  }
  const key=[map, mesh.name, mesh.userData.finish].join(' ');
  if (/^(Deck_|EW_Walkable_Union)/.test(mesh.name)) {
    if (id[0]==='5') return /shadow|night|mid[WS]/.test(mesh.name)?'ceramic':'jade';
    if (id==='4-1') return 'basalt';
    if (id==='3-2') return 'ceramic';
    return /1-1|market|island/i.test(key)?'ceramic':'steel';
  }
  if (/broken_bank|berm|_rock|_slate|basalt|stone|rubble/i.test(key)) return 'basalt';
  if (/brass|bronze|gold|gilt|cap|rim|inlay|bp_trim/i.test(key)) return 'bronze';
  if (/wood|timber|cedar|drumskin|cloth|cargo/i.test(key) && (id==='2-1'||/^[34]-/.test(id))) return 'wood';
  if (/_ceramic|porcelain|station_dome|neon_arch/i.test(key)) return 'ceramic';
  if (/jasper|marble|_ice|_skin|parapets|mirror|jade|crystal|turquoise/i.test(key) && /^[156]-|^2-2$/.test(id)) return 'jade';
  if (/steel|iron|pipe|rail|belt|metal|shell|trim|tank|tower|reactor|monorail|valve|gantry|condensers|greenhouse|canopy/i.test(key)) return 'steel';
  if (id==='2-2' && geo.type==='LatheGeometry') return 'bronze';
  if (mat.metalness>.23) return 'steel';
  if (id==='4-1'||id==='4-2') return 'basalt';
  if (id[0]==='5'||id[0]==='6'||id==='2-2') return 'jade';
  return id==='2-1'?'wood':'ceramic';
}

// Classification is part of the review record. Keep light cues and authored
// atlases visible in that ledger instead of silently dropping them.
function treatment(id,mesh,mat,role) {
  if (actor(mesh,mat)) return 'actor';
  if (role) {
    if (mat.transparent) return 'translucent';
    if (mesh.name.startsWith('Facade_')) return 'facade';
    if (mat.isMeshBasicMaterial) return 'treads';
    return 'pbr';
  }
  if (mat.normalMap || mat.bumpMap || /AR107-v2-pbr-.*-deck/.test(mat.customProgramCacheKey())) return 'native';
  if (/^(Overhang_|Facade_|CourtBackdrop_|Memory_)/.test(mesh.name) ||
      (mat.transparent && mat.map?.image?.width>=768)) return 'authored';
  if (mat.isShaderMaterial) return 'atmosphere';
  if (mat.transparent) return 'effect';
  if (mat.map && !/-lens$/.test(mat.map.name)) return 'preserved';
  return 'indicator';
}

// Compute unwrapped coordinates in scaled local metres. Translation never
// scrolls the finish on trains or gears. Vary instance phase by stable size,
// not position, frame time or index (the city culling pass compacts batches).
const vertex = `
  #include <begin_vertex>
  mat3 ewBasis=mat3(modelMatrix);
  #ifdef USE_INSTANCING
    ewBasis *= mat3(instanceMatrix);
  #endif
  vec3 ewSize=vec3(length(ewBasis[0]),length(ewBasis[1]),length(ewBasis[2]));
  ewDetailPos=position*ewSize;
  #ifdef USE_INSTANCING
    ewDetailPos+=floor(ewSize*3.)*vec3(.313,.527,.659);
  #endif
`;

const shared = `
  uniform sampler2D ewDetail;
  uniform float ewAmount, ewMean, ewContrast;
  uniform vec4 ewProfile;
  uniform vec3 ewPhase;
  float ewValue(vec3 s){return dot(s,vec3(.2126,.7152,.0722));}
  vec3 ewSample(vec3 p,vec3 n) {
    vec3 w=abs(n);
    w*=w; w*=w;
    w/=max(.00001,w.x+w.y+w.z);
    // Mirrored edge sampling avoids discontinuities at the tile boundary.
    vec3 q=p/ewProfile.x+ewPhase;
    return texture2D(ewDetail,q.zy).rgb*w.x
      +texture2D(ewDetail,q.xz).rgb*w.y
      +texture2D(ewDetail,q.xy).rgb*w.z;
  }
  float ewLevel(vec3 s) {
    float h=(ewValue(s)-ewMean)*ewContrast;
    return h*inversesqrt(1.+h*h);
  }
`;
const sample = `
  vec3 ewCross=cross(dFdx(ewDetailPos),dFdy(ewDetailPos));
  vec3 ewN=ewCross*inversesqrt(max(1e-18,dot(ewCross,ewCross)));
  vec3 ewTex=ewSample(ewDetailPos,ewN);
  float ewHeight=ewLevel(ewTex);
`;
const physical = `
  vec3 ewChroma=clamp(ewTex/max(ewValue(ewTex),.04),vec3(.53),vec3(1.55));
  diffuseColor.rgb*=mix(vec3(1.),ewChroma,ewProfile.w*ewMask)*(1.+ewGain*ewHeight);
  roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor-ewProfile.z*.62*ewHeight,.09,.99),ewMask);
  // Height gradients in view space perturb the true surface, including assets
  // with no UVs or tangents. Limit distant glancing-angle shimmer.
  vec3 ewU=dFdx(-vViewPosition),ewV=dFdy(-vViewPosition);
  vec3 ewR=cross(ewV,normal),ewS=cross(normal,ewU);
  float ewDet=dot(ewU,ewR);
  vec3 ewGradient=dFdx(ewHeight)*ewR+dFdy(ewHeight)*ewS;
  float ewAmp=ewMask*ewProfile.y*.074*sign(ewDet)/max(1e-7,abs(ewDet));
  normal=normalize(normal-clamp(ewGradient*ewAmp,vec3(-.09),vec3(.09)));
  #include <lights_physical_fragment>
`;

// Reuse one 1024² data texture for colour variation, roughness and relief.
// Only a few rows are read and only once per decoded image.
const stats=new WeakMap();
function tileUniforms(image,role) {
  let levels=stats.get(image);
  if (!levels) {
    const ctx=image.getContext('2d');
    let n=0,sum=0,sq=0;
    for (const t of [.12,.37,.63,.86]) {
      const data=ctx.getImageData(0,Math.floor(t*image.height),image.width,1).data;
      for (let i=0;i<data.length;i+=4) {
        const v=(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])/255;
        n++;sum+=v;sq+=v*v;
      }
    }
    const mean=sum/n;
    levels=[mean,.93/Math.sqrt(Math.max(.00075,sq/n-mean*mean))];
    stats.set(image,levels);
  }
  const texture=new THREE.CanvasTexture(image);
  texture.name='EW-detail-'+role;
  texture.wrapS=texture.wrapT=THREE.MirroredRepeatWrapping;
  texture.anisotropy=4;
  return {ewDetail:{value:texture},ewMean:{value:levels[0]},ewContrast:{value:levels[1]},
    ewProfile:{value:new THREE.Vector4(...profiles[role])}};
}

function phase(mesh,mat) {
  let f=0;
  for(const c of mesh.name+'|'+mat.name+'|'+(mat.map?.name||''))f=(f*31+c.charCodeAt(0))>>>0;
  return new THREE.Vector3((f%103)/53,(f%199)/107,(f%331)/173);
}

function decorate(mesh,mat,uniforms) {
  const copy=mat.clone();
  if(mat.isShaderMaterial) {
    // ShaderMaterial.clone duplicates uniforms, including the live day/night
    // clock and noise sampler. Reference the owner's original uniforms instead.
    copy.uniforms={...mat.uniforms,...uniforms};
    if (shiftDeck(mat)) {
      copy.fragmentShader=shared+mat.fragmentShader.replace('gl_FragColor=vec4(mix(light,pit,',`
        float ewHeight=ewLevel(texture2D(ewDetail,at.xz/ewProfile.x).rgb);
        light*=1.+ewAmount*ewHeight*(1.-soon);
        gl_FragColor=vec4(mix(light,pit,`);
    } else {
      copy.fragmentShader=shared+mat.fragmentShader.replace('vec3 c=tint.rgb*',`
        vec3 ewTex=ewSample(p,N);
        float ewHeight=ewLevel(ewTex);
        vec3 c=tint.rgb*(1.+ewAmount*ewHeight)*
      `);
    }
    return copy;
  }
  copy.color=mat.color;
  if(mat.emissive)copy.emissive=mat.emissive;
  // References in the zone simulation continue driving opacity and valve light.
  copy.onBeforeRender=function(...args) {
    mat.onBeforeRender.call(this,...args);
    this.opacity=mat.opacity;
    if(mat.emissive)this.emissiveIntensity=mat.emissiveIntensity;
  };
  const base=mat.customProgramCacheKey();
  copy.customProgramCacheKey=()=>base+'|EW-relief-2';
  copy.onBeforeCompile=function(shader,renderer) {
    mat.onBeforeCompile.call(this,shader,renderer);
    const protectedZone=shader.uniforms.ar107Mix;
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec3 ewDetailPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',vertex);
    const patch=mat.isMeshBasicMaterial?
      sample+'diffuseColor.rgb*=1.+ewAmount*ewHeight;\n#include <alphamap_fragment>':
      sample+`float ewMask=step(.0001,ewAmount)${protectedZone?'*(1.-ar107Mix)':''}; float ewGain=ewAmount*ewMask;\n`+physical;
    const anchor=mat.isMeshBasicMaterial?'#include <alphamap_fragment>':'#include <lights_physical_fragment>';
    shader.fragmentShader='varying vec3 ewDetailPos;\n'+shared+shader.fragmentShader.replace(anchor,patch);
  };
  return copy;
}

// Standalone variant for a single owner (the core or the arena). Dispose the
// returned material once after removing its meshes. The source stays untouched.
export function detailMaterial(source,role,canvas,strength=.22) {
  if(!source?.isMeshStandardMaterial || !isAuditTile(role) || !canvas) throw new TypeError('Invalid scene detail input');
  const uniforms=tileUniforms(canvas,role);
  const copy=decorate({name:role},source,{...uniforms,
    ewAmount:{value:strength},ewPhase:{value:new THREE.Vector3(.42,.35,.66)}});
  copy.addEventListener('dispose',()=>uniforms.ewDetail.value.dispose());
  return copy;
}

export function installSceneAudit(stage,read) {
  const tiles=new Map(), originals=new Map(), variants=new Map(), entries=[], events=[];
  const expected=auditTiles(stage.id);
  const battle=carvedScene()&&!auditOn();
  function visit(mesh,late=false) {
    if (!mesh.isMesh || originals.has(mesh)) return;
    if (battle) {
      // These separate GLB owners install their own maps. Never clone live
      // action and pickup materials into the scenery pass.
      for(let p=mesh;p;p=p.parent)if(stormProp.test(p.name)||/^(prop_echostele|BoathouseFishingBoat|Pickup)/.test(p.name))return;
    }
    const source=mesh.material;
    const materials=[].concat(source).map(mat=>{
      const role=surfaceRole(stage.id,mesh,mat), type=treatment(stage.id,mesh,mat,role);
      const key=mat.id+':'+role;
      if(role && !variants.has(key)) {
        const image=read(role);
        if(image) {
          if(!tiles.has(role))tiles.set(role,tileUniforms(image,role));
          const strength=mat.transparent?.17:mat.map?.image?.width>=1024?.135:
            stage.id[0]==='5'?.17:mat.map?.24:.36;
          const amount={value:strength};
          const copy=decorate(mesh,mat,{...tiles.get(role),ewAmount:amount,ewPhase:{value:phase(mesh,mat)}});
          variants.set(key,{copy,strength,amount});
        }
      }
      const actual=variants.get(key)?.copy||mat;
      entries.push({mesh,mat:actual,role:actual===mat?'':role,type,late});
      return actual;
    });
    if (battle && materials.every((m,i)=>m===(Array.isArray(source)?source[i]:source)))return;
    originals.set(mesh,source);
    mesh.material=Array.isArray(source)?materials:materials[0];
  }
  function add(root) {
    if (!roots.has(root.name))return;
    if (stage.id==='2-1' && root.name==='TidalDistrict') {
      const boat=e=>{if(e.child.name==='BoathouseFishingBoat')e.child.traverse(o=>visit(o,true));};
      root.addEventListener('childadded',boat);
      events.push(()=>root.removeEventListener('childadded',boat));
    }
    root.traverse(obj=>{
      visit(obj);
      // Stage 3-1 replaces temporary train and statue meshes after GLB decode.
      // Only listen at designated prop hosts, never at character or FX roots.
      if (stage.id==='3-1' && stormProp.test(obj.name)) {
        const loaded=e=>e.child.traverse(o=>visit(o,true));
        obj.addEventListener('childadded',loaded);
        events.push(()=>obj.removeEventListener('childadded',loaded));
      }
    });
  }
  stage.g.scene.children.forEach(add);
  return {
    entries,add,missing:expected.filter(key=>!read(key)),
    setEnabled(on){for(const item of variants.values())item.amount.value=on?item.strength:0;},
    dispose(){
      for(const unsubscribe of events)unsubscribe();
      for(const [mesh,source] of originals)mesh.material=source;
      for(const {copy} of variants.values())copy.dispose();
      for(const uniforms of tiles.values())uniforms.ewDetail.value.dispose();
      entries.length=0;events.length=0; originals.clear();variants.clear();tiles.clear();
    }
  };
}
