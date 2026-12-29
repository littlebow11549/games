import { auditOn, installSceneAudit } from './scene-audit.js';
import { auditSource } from './terrain-art.js';
// Material finishing pass over the existing scenery. GLB materials are shared
// with future stages, so all replacements belong to the current scenery owner.
import * as THREE from 'three';

const lights = { '6-1': '#9fdeff', '1-1': '#75efff', '1-2': '#ffae55', '2-1': '#ffe2a1', '2-2': '#85ffe1', '3-1': '#b9a5ff', '3-2': '#8ff2ff', '4-1': '#ffc46b', '4-2': '#ff9a5c', '5-1': '#ffe0a0', '5-2': '#d9b8ff' };
const scale = { timber:2.3, mirror:2.4, crystal:1.2, iron:1.45, shell: 2.4, stone: 1.85, bronze: 1.06, lens: .49 };

// Vertex projection also works on the four merged city meshes without TEXCOORD_0.
// Use local axes so the pattern travels with rotated bridge runs. Read scale
// from the active instance, including when the visible range gets compacted.
export function project(shader) {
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
  const size = role === 'lens' ? 256 : 512;
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  c.scale(size / 256, size / 256);
  const light = lights[zone]??'#9fdeff', port = zone === '2-1', temple = zone === '2-2';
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
  if (role === 'timber') {
    // Eight wet cedar strakes with broken growth rings, pitch and countersunk nails.
    for(let j=0;j<8;j++) {
      const y=j*32;
      rect(['#865842','#89644a','#745749','#9e7554'][j%4],0,y+1,256,30);
      rect('#c49768',0,y+1,256,1.25);
      for(let k=0;k<28;k++) {
        const x=rand()*256,h=y+4+rand()*24;
        path(k%3?'#2f211c44':'#ffdfad55',.7,x,h,x+22,h+1,x+56,h-1,x+87,h);
      }
      const x=(j*93+21)%256;
      rect('#221f26',x,y,2,32);
      bolt(x+7,y+8,2.3);bolt(x+7,y+24,2.3);
    }
  } else if (role==='iron' || role==='mirror') {
    const enamel=role==='mirror';
    rect(enamel?'#52647d':'#626f79',0,0,256,256);
    for(let j=0;j<8;j++) {
      const x=j*32;
      rect(enamel?'#233953':'#222f3c',x,0,2,256);
      rect('#b5bfc1',x+2,0,1,256);
      if(enamel) {
        path('#b68c50',2,x+16,0,x+30,64,x+16,128,x+2,64,x+16,0);
        path('#75cad4',2,x+16,38,x+20,64,x+16,90,x+12,64,x+16,38);
        path('#d3b575',1,x+16,128,x+16,256);
      } else for(const y of [24,232])bolt(x+16,y,4);
    }
    for(const y of [6,249]) {
      rect(dark,0,y,256,5);rect(gilt,0,y,256,1.5);
    }
  } else if (role==='frost') {
    // The tube's longitudinal UV keeps the ice crystals on the jacket as it
    // turns. Hairline fractures branch away from the two exposed steel seams.
    rect('#87b5c7',0,0,256,256);
    for(let i=0;i<1800;i++){
      const x=rand()*256,y=rand()*256;
      rect(i%3?'#ddfaff4a':'#43859f61',x,y,rand()*20+1,rand()*6+1);
    }
    for(let i=0;i<48;i++){
      const x=rand()*256,y=rand()*256,s=rand()>.5?1:-1;
      path('#4b839c94',2,x-6,y+18,x+1,y+10,x,y,x+s*13,y-9);
      path('#f7ffffc9',1.6,x-5,y+18,x+2,y+10,x+1,y,x+s*13,y-9);
      path('#e2ffffc7',1,x+1,y+10,x+10,y+16,x+17,y+15);
    }
    for(const y of [23,151]){
      rect('#215573',0,y,256,8);
      rect('#dfffff',0,y+1,256,3);
      for(let x=16;x<256;x+=64)bolt(x,y+4,6);
    }
  } else if (role==='crystal') {
    rect('#e3f4fc',0,0,256,256);
    for(let j=0;j<8;j++){
      const x=j*32;
      path('#92b3ce',4,x,0,x+32,128,x,256);
      path('#ffffff',5,x+3,0,x+35,128,x+3,256);
      path('#fbc681',2,x+16,92,x+24,128,x+16,164,x+8,128,x+16,92);
    }
  } else if (role === 'shell') {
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
  if (!['lens','crystal'].includes(role)) {
    for (let i=0;i<1400;i++) rect(i%2?'#0e253333':'#fff3cd30',rand()*256,rand()*256,rand()*5+.6,rand()*2+.5);
    for (let i=0;i<48;i++) rect('#0d273322',rand()*256,rand()*245,rand()*5,rand()*30);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = 'maze-'+zone+'-'+role;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  if(role==='frost')texture.repeat.set(8,1);
  else texture.repeat.setScalar(1/scale[role]);
  return texture;
}

function roleFor(mesh, material, zone) {
  if (material.map || material.isShaderMaterial) return;
  const name = material.name;
  if (/Canal/.test(name)) return 'crystal';
  if (mesh.name.startsWith('Exterior_Substrate_')) return mesh.userData.finish || 'iron';
  // Stable node IDs shared by both station exports. Material labels are localized.
  if (mesh.name==='EW_Bronze_Wall_Caps' || /bronze route|brass floor/.test(name)) return 'bronze';
  if (/stone|rock/.test(name)) return 'stone';
  if (mesh.name==='EW_Keyline_Material_Strips' || /pipe window|practical|guide-light|Amber core/.test(name)) return 'lens';
  if (/^EW_(Visible_Slab_Fascia|BuildMap_Wall_Panels)$/.test(mesh.name) || /Deep edge/.test(name)) return 'shell';
  if (mesh.userData.finish) return mesh.userData.finish;
  const type=mesh.geometry.type;
  if (!material.color || material.isSpriteMaterial || mesh.isSkinnedMesh) return;
  if (material.isMeshBasicMaterial) return /Octa|Icosa/.test(type)?'crystal':'lens';
  if (/Sphere|Cone|Octa|Icosa/.test(type)) return 'crystal';
  if (/Cylinder|Lathe|Torus/.test(type)) return 'bronze';
  if (zone==='6-1') return 'mirror';
  if (zone==='2-1') return 'timber';
  return mesh.name === 'BridgeRail' ? 'bronze' : 'shell';
}

export function finishScenery(stage, root, keep) {
  if (typeof document==='undefined' || !/^[1-6]-[12]$/.test(stage.id)) return;
  const textures = new Map(), replacements = new Map();
  // A compacted batch can start hidden and become visible in another room.
  function finish(mesh) {
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const source = mesh.material, role = roleFor(mesh, source, stage.id);
    if (!role) return;
    if (!textures.has(role)) textures.set(role, keep(paint(stage.id,role)));
    const turned = !!mesh.geometry.attributes.uv && (role==='frost' || /Lathe|Cylinder|Torus|Sphere/.test(mesh.geometry.type));
    const key = source.id + role + turned;
    if (!replacements.has(key)) {
      const mat = keep(source.clone());
      mat.map = textures.get(role);
      // Lathed columns retain their cylindrical UVs.
      if (!turned) mat.onBeforeCompile = project;
      if (role === 'lens' || role === 'crystal') {
        if (mat.emissive) mat.emissiveMap = mat.map;
      } else {
        if (role==='mirror' || role==='iron' || role==='timber' || turned) {
          // Keep authored tints on fittings, brass shafts and the mirror rails.
          mat.color.lerp(new THREE.Color(0xffffff),mesh.instanceColor?.85:.33);
        } else mat.color.setScalar(mesh.instanceColor ? 1.7 : role === 'bronze' ? 1.16 : .99);
        mat.metalness = role === 'bronze' ? .27 : role === 'stone' ? .08 : .19;
        mat.roughness = role === 'stone' ? .81 : role==='frost' ? .67 : .52;
      }
      replacements.set(key,mat);
    }
    mesh.material = replacements.get(key);
  }
  root.traverse(finish);
  stage.sceneAudit?.add(root);
  return finish; // Also finish reinforcement units spawned after the room loads.
}

// Recessed ledges follow the exact arcs and broken planes used by collision.
// Combine by finish, not by room. Each district adds only two draw calls.
export function installRims(stage) {
  const group=new THREE.Group(), owned=[];
  group.name='DistrictRims';
  const keep=o=>{owned.push(o);return o;};
  const body=[],trim=[];
  function tri(list,a,b,c){ list.push(...a,...b,...c); }
  function quad(list,a,b,c,d){tri(list,a,b,c);tri(list,c,d,a);}
  for(const room of stage.map.rooms) for(const {x,z,points,sz} of room.rim) {
    const h=sz>0?.54:.29;
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[c,d]=points[i];
      const p=(u,v,y,k=1)=>[x+(u-x)*k,y,z+(v-z)*k];
      const l=(y,k)=>p(a,b,y,k),r=(y,k)=>p(c,d,y,k);
      tri(body,[x,h,z],l(h,.92),r(h,.92));
      quad(trim,l(h,.92),r(h,.92),r(h-.05,.97),l(h-.05,.97));
      quad(body,l(h-.05,.97),r(h-.05,.97),r(-.1),l(-.1));
      quad(trim,l(.08),r(.08),r(.145),l(.145));
    }
  }
  const roles={'1-1':'shell','1-2':'iron','2-1':'timber','2-2':'stone','3-1':'iron','3-2':'stone','4-1':'stone','4-2':'iron','5-1':'shell','5-2':'shell','6-1':'mirror'};
  for(const list of [body,trim]) {
    if(!list.length)continue;
    const geometry=keep(new THREE.BufferGeometry());
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(list,3));
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,keep(new THREE.MeshStandardMaterial({side:THREE.DoubleSide})));
    mesh.userData.finish=list===trim?'bronze':roles[stage.id]??'stone';
    mesh.receiveShadow=true;
    group.add(mesh);
  }
  const finish=finishScenery(stage,group,keep);
  if(finish) {
    stage.box.group.traverse(finish);
    // Only finish the original gem. Imported pickup materials belong to the GLB.
    if(stage.pickupArt){
      stage.pickupArt.finishFallback=finish;
      for(const p of stage.pickups){
        const gem=p.m.getObjectByName('PickupFallback');
        if(gem)finish(gem);
      }
    }
  }
  stage.g.scene.add(group);
  if (auditOn()) stage.sceneAudit = installSceneAudit(stage,auditSource);
  return ()=>{
    stage.sceneAudit?.dispose();
    if(stage.pickupArt)stage.pickupArt.finishFallback=null;
    group.removeFromParent();
    for(const item of owned)item.dispose();
  };
}
