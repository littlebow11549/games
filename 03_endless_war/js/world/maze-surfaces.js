// Optional finishing pass over the existing scenery. GLB materials are shared
// with future stages, so all replacements belong to the current scenery owner.
import * as THREE from 'three';

const lights = { '1-1': '#75efff', '1-2': '#ffae55', '2-1': '#ffe2a1', '2-2': '#85ffe1' };
const scale = { shell: 2.4, stone: 1.85, bronze: 1.06, lens: .49 };

// Vertex projection also works on the four merged city meshes without TEXCOORD_0.
// Use local axes so the pattern travels with rotated bridge runs. Read scale
// from the active instance, including when the visible range gets compacted.
function project(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
    #include <uv_vertex>
    mat3 basis = mat3(modelMatrix);
    #ifdef USE_INSTANCING
      basis *= mat3(instanceMatrix);
    #endif
    vec3 p = position * vec3(length(basis[0]), length(basis[1]), length(basis[2]));
    vec3 n = abs(normal);
    vec2 face = n.y >= max(n.x,n.z) ? p.xz : (n.x > n.z ? p.zy : p.xy);
    vMapUv = (mapTransform * vec3(face, 1.0)).xy + .5;
    #ifdef USE_EMISSIVEMAP
      vEmissiveMapUv = vMapUv;
    #endif
  `);
}

function paint(zone, role) {
  const canvas = document.createElement('canvas');
  const size = role === 'lens' ? 128 : role === 'bronze' ? 256 : 512;
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  c.scale(size / 256, size / 256);
  const light = lights[zone], port = zone === '2-1', temple = zone === '2-2';
  const dark = '#12222d', gilt = '#ffd291';
  let seed = 311;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function rect(color,x,y,w,h) {
    c.fillStyle = color;
    c.fillRect(x,y,w,h);
  }
  function path(color,width,...points) {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = width;
    for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.stroke();
  }
  function bolt(x,y,r) {
    for (const [s,color] of [[1,dark],[.71,'#c69963'],[.38,'#684c38']]) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x,y,r*s,0,Math.PI*2);
      c.fill();
    }
    rect('#fff3ce',x-r*.45,y-r*.65,r*.8,r*.28);
  }
  rect(dark,0,0,256,256);
  if (role === 'shell') {
    // Railway service hatches, heat exchangers and ribbed harbour freight.
    for (let i=0;i<2;i++) {
      c.save();
      c.translate(0,i*128);
      rect('#485667',3,3,250,122);
      rect('#aec2c2',4,4,246,111);
      rect(port?'#426471':'#516777',9,10,238,103);
      rect('#243e4a',16,18,224,88);
      for (const x of [27,229]) {
        rect('#977959',x-6,0,12,128);
        rect(gilt,x-6,0,2,128);
        for (const y of [20,106]) bolt(x,y,9);
      }
      const vent = zone === '1-2';
      if (vent || port) {
        for(let x=45;x<209;x+=18) {
          rect('#102431',x,25,16,73);
          rect(vent?'#995344':'#5d8592',x+2,25,11,71);
          rect(vent?light:'#a6c3c5',x+2,25,3,71);
        }
      } else {
        for (let y=30;y<90;y+=15) {
          rect('#071624',48,y,161,12);
          rect('#96b8c1',48,y,161,3);
        }
        path(dark,24,45,61,81,61,96,46,160,46,175,61,211,61);
        path(light,6,45,61,81,61,96,46,160,46,175,61,211,61);
      }
      if (port || !i) {
        path(dark,18,68,94,188,94);
        for(let x=78;x<184;x+=18) path(gilt,8,x,101,x+9,87);
      }
      c.restore();
    }
  } else if (role === 'stone') {
    // Offset courses, chipped edges, lime streaks and inset bronze ties.
    for (let row=0;row<4;row++) for(let j=-(row%2);j<2;j++) {
      const x=j*128+(row%2)*64, y=row*64;
      rect(temple?'#377971':'#637480',x+2,y+2,124,60);
      rect(temple?'#98d2c0':'#b7c7ca',x+3,y+3,122,48);
      rect(temple?'#4b9585':'#8195a2',x+8,y+9,116,46);
      rect('#16344138',x+8,y+9,116,rand()*36);
      if ((row+j)%3===0) {
        path('#243845',3,x+34,y+3,x+56,y+16,x+49,y+22,x+69,y+44);
        path('#b9cbc6',2,x+53,y+20,x+66,y+17,x+79,y+23);
      }
      if (j===0 && row%2===0) {
        path(dark,17,x+114,y+32,x+128,y+32);
        bolt(x+112,y+32,10);
      }
    }
  } else if (role === 'bronze') {
    // Four interlocking thunder scrolls, legible along either axis of a coping.
    rect('#bd8a51',4,4,248,248);
    for(let i=0;i<4;i++) {
      const line=[0,16,110,16,110,106,34,106,34,46,80,46,80,78,62,78];
      path('#412e29',26,...line);
      path('#eca966',14,...line);
      path('#fff0b2',5,...line);
      rect('#2b786e',47,59,13,32);
      bolt(17,17,14);
      c.translate(256,0);
      c.rotate(Math.PI/2);
    }
    bolt(128,128,24);
  } else {
    rect('#ffffff',0,0,256,256);
    for (let i=0;i<4;i++) {
      rect('#6496a2',0,0,256,10);
      rect('#b3e7ea',0,10,256,10);
      path('#bfdad9',10,12,12,49,49);
      c.translate(256,0);
      c.rotate(Math.PI/2);
    }
  }
  if (role !== 'lens') {
    for (let i=0;i<1400;i++) rect(i%2?'#0e253333':'#fff3cd30',rand()*256,rand()*256,rand()*5+.6,rand()*2+.5);
    for (let i=0;i<48;i++) rect('#0d273322',rand()*256,rand()*245,rand()*5,rand()*30);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = 'maze-'+zone+'-'+role;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(1/scale[role]);
  return texture;
}

function roleFor(mesh, material) {
  if (material.map || material.isShaderMaterial) return;
  const name = material.name;
  if (/Canal/.test(name)) return; // moving water layers
  // Stable node IDs shared by both station exports. Material labels are localized.
  if (mesh.name==='EW_Bronze_Wall_Caps' || /bronze route|brass floor/.test(name)) return 'bronze';
  if (/stone|rock/.test(name)) return 'stone';
  if (mesh.name==='EW_Keyline_Material_Strips' || /pipe window|practical|guide-light|Amber core/.test(name)) return 'lens';
  if (/^EW_(Visible_Slab_Fascia|BuildMap_Wall_Panels)$/.test(mesh.name) || /Deep edge/.test(name)) return 'shell';
  if (mesh.userData.finish) return mesh.userData.finish;
  if (mesh.geometry.type !== 'BoxGeometry') return;
  if (material.isMeshBasicMaterial) return 'lens';
  return mesh.name === 'BridgeRail' ? 'bronze' : 'shell';
}

export function finishScenery(stage, root, keep) {
  if (!stage.g.flags?.artReview || !Object.hasOwn(lights,stage.id)) return;
  const textures = new Map(), replacements = new Map();
  // A compacted batch can start hidden and become visible in another room.
  function finish(mesh) {
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const source = mesh.material, role = roleFor(mesh, source);
    if (!role) return;
    if (!textures.has(role)) textures.set(role, keep(paint(stage.id,role)));
    const turned = ['LatheGeometry','CylinderGeometry'].includes(mesh.geometry.type);
    const key = source.id + role + turned;
    if (!replacements.has(key)) {
      const mat = keep(source.clone());
      mat.map = textures.get(role);
      // Lathed columns retain their cylindrical UVs.
      if (!turned) mat.onBeforeCompile = project;
      if (role === 'lens') {
        if (mat.emissive) mat.emissiveMap = mat.map;
      } else {
        mat.color.setScalar(mesh.instanceColor || turned ? 1.7 : role === 'bronze' ? 1.16 : .99);
        mat.metalness = role === 'bronze' ? .27 : role === 'stone' ? .08 : .19;
        mat.roughness = role === 'stone' ? .81 : .52;
      }
      replacements.set(key,mat);
    }
    mesh.material = replacements.get(key);
  }
  root.traverse(finish);
  return finish; // Also finish reinforcement units spawned after the room loads.
}
