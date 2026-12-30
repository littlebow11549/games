import { carvedScene, dressArchitecture } from './scene-carving.js';
import { prepareCityView } from './city-props.js';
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
  dressArchitecture(stage,group,keep);
  stage.g.scene.add(group);
  dressBattleCourts(stage);
  if (auditOn() || carvedScene()) stage.sceneAudit = installSceneAudit(stage,auditSource);
  return ()=>{
    if (stage.battleView) delete stage.battleView;
    stage.sceneAudit?.dispose();
    if(stage.pickupArt)stage.pickupArt.finishFallback=null;
    group.removeFromParent();
    for(const item of owned)item.dispose();
  };
}

// Battle preview. Each finish is compiled only for its own district. The
// existing albedo carries the stone, enamel or metal detail. Leave gameplay
// marks and translucent surfaces in their original, later drawing passes.
const courtLights = {
  '2-1': `
    // Long harbour lantern reflections, broken by the grain of the wet planks.
    float pier=abs(fract(p.x*.195+.17)*2.-1.);
    float stripe=1.-smoothstep(.025,.34,pier+.14*groove);
    float sun=max(0.,1.-abs(d.x-.53*d.y+.18));
    lit=body*vec3(.62,.84,1.01)*(.78+.64*sun);
    shine=vec3(.96,.47,.135)*(.19*stripe+.09*sun*sun)
         +vec3(.08,.68,.94)*.14*glint;
  `,
  '2-2': `
    // Broken shafts of light cross the turquoise stone between gold inlays.
    float shaft=abs(fract((p.x-.48*p.y)*.098+.05)*2.-1.);
    float column=1.-smoothstep(.05,.65,shaft);
    float well=1.-smoothstep(.28,1.25,length(d));
    lit=body*mix(vec3(.43,.76,.97),vec3(.79,1.23,1.12),column);
    shine=vec3(.05,.94,.88)*(.081*well+.14*glint+.08*column*column)
         +vec3(.58,.29,.055)*metal;
  `,
  '3-1': `
    // Blue overhead gaps and warm light through the storm-city lattice.
    float crossbar=abs(fract((p.y+p.x*.53)*.29)*2.-1.);
    float gaps=smoothstep(.024,.18,crossbar);
    float opening=1.-smoothstep(.01,.55,abs(d.x-.35*d.y+.14));
    lit=body*mix(vec3(.67,.69,1.),vec3(.94,1.19,1.38),gaps*opening);
    shine=vec3(.21,.42,1.)*(.13*opening*gaps+.27*glint)
         +vec3(1.,.48,.12)*(.28*metal+.13*edge);
  `,
  '3-2': `
    // Broad skylight over the drumhead with amber tacks around the rim.
    float dome=1.-smoothstep(.06,.88,length(d*vec2(.91,1.)));
    float band=1.-smoothstep(.04,.26,abs(abs(d.x)-.74));
    lit=body*vec3(.64,.83,1.08)*(.79+.73*dome);
    shine=vec3(.09,.79,1.)*(.13*dome+.26*glint)
         +vec3(1.,.58,.21)*(.1*band+.33*metal);
  `,
  '4-1': `
    // Alternating shadows from overhead joists across fractured slate.
    float rib=abs(fract((p.x-.52*p.y)*.23)*2.-1.);
    float opening=smoothstep(.07,.23,rib);
    float sun=1.-smoothstep(.1,.88,abs(d.y-.44*d.x-.12));
    lit=body*mix(vec3(.56,.68,.86),vec3(1.4,1.16,.82),sun*(.64+.36*opening));
    shine=vec3(1.,.57,.21)*(.13*opening*sun+.21*metal)
         +vec3(.35,.44,.91)*.066*glint;
  `,
  '4-2': `
    // Tempered steel picks up copper bounce near the furnace walls.
    float vent=1.-smoothstep(.03,.38,abs(abs(d.y)-.76));
    float hot=max(vent*.64,edge);
    float shaft=1.-smoothstep(.02,.61,abs(d.x+.35*d.y+.15));
    lit=body*mix(vec3(.68,.82,1.11),vec3(1.38,.91,.56),hot);
    shine=vec3(1.,.32,.052)*(.32*hot+.28*metal)
         +vec3(.15,.56,.92)*(.14*shaft+.11*glint);
  `,
  '5-1': `
    // Pearl glaze stays legible both under moonlight and the bright sun.
    float arch=1.-smoothstep(.035,.58,abs(d.x-.62*d.y+.16));
    lit=body*mix(vec3(.66,.78,.99),vec3(1.14,1.08,.88),arch);
    shine=vec3(.54,.84,1.)*(.081*arch+.24*glint)
         +vec3(1.,.58,.21)*(.24*metal+.07*edge);
  `,
  '5-2': `
    // Opposing dusk and dawn light along the rings, retaining the dark wells.
    float dawn=smoothstep(-.34,.57,d.x-.31*d.y);
    float arc=1.-smoothstep(.01,.24,abs(length(d)-.69));
    lit=body*mix(vec3(.66,.64,1.08),vec3(1.13,.85,.76),dawn);
    shine=mix(vec3(.42,.3,1.),vec3(1.,.52,.14),dawn)*(.155*arc+.18*glint)
         +vec3(1.,.7,.29)*metal*.18;
  `,
  '6-1': `
    // Cold reflected skyline, warmer gilded compass and a narrow split glint.
    float facet=abs(ray.x-.34*ray.y+.29+.025*groove);
    float split=1.-smoothstep(.006,.084,facet);
    lit=body*vec3(.58,.81,1.06);
    shine=vec3(.06,.69,1.)*.26*glint+vec3(.56,.4,1.)*.24*split
         +vec3(1.,.61,.25)*.44*metal;
  `,
};

function courtFinish(mat,id,whole) {
  const compile=mat.onBeforeCompile, cache=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>cache+'|court-'+id+'-'+whole;
  mat.onBeforeCompile=function(shader,renderer) {
    compile.call(this,shader,renderer);
    shader.vertexShader='varying vec4 ewCourt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 floorPoint=vec4(position,1.);
      #ifdef USE_INSTANCING
        floorPoint=instanceMatrix*floorPoint;
      #endif
      ewCourt=vec4((modelMatrix*floorPoint).xz,uv*2.-1.);
    `);
    shader.fragmentShader='varying vec4 ewCourt;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      {
        vec2 p=ewCourt.xy, d=${whole?'vec2(0.)':'ewCourt.zw'};
        vec2 ray=normalize(cameraPosition-vec3(p.x,0.,p.y)).xz;
        vec3 pigment=diffuseColor.rgb, body=max(outgoingLight,vec3(0.));
        float luma=dot(pigment,vec3(.26,.62,.12));
        float groove=clamp((dFdx(luma)+dFdy(luma))*2.,-.42,.45);
        float metal=smoothstep(.044,.34,pigment.r-pigment.b)*smoothstep(.09,.44,pigment.r);
        float edge=smoothstep(.61,1.,max(abs(d.x),abs(d.y)));
        float glint=1.-smoothstep(.01,.28,abs(ray.x+.13+(ray.y-.66)*.41+groove*.19));
        vec3 lit,shine;
        ${courtLights[id]}
        float reflectance=smoothstep(.012,.4,luma);
        float relief=clamp(.86+.35*reflectance+groove*.65,.56,1.36);
        vec3 enamel=lit*(1.-edge*.31)*relief;
        enamel+=shine*(.18+.83*reflectance)*relief;
        // Retain the albedo contrast and the existing shadow attenuation.
        float exposure=smoothstep(.0,.11,dot(body,vec3(.25,.6,.15)));
        outgoingLight=mix(body,enamel,.48+.42*exposure);
      }
      #include <opaque_fragment>
    `);
  };
}

// Always exclude clocks, actors, floating buoys, collapsing bridges and
// changing floor cells. Only these fixture lists have immutable transforms.
const fixedBatches={
  '3-1':/^Rails_/, '3-2':/^Rails_/,
  '4-1':/^(Causeways|CausewayTrim|Berms)$/,
  '4-2':/^(Gantries|GantryRails|Berms)$/,
  '5-1':/^(Walks|WalkRails|Parapets|ParapetCaps)$/,
  '5-2':/^(Walks|WalkRails|Parapets|ParapetCaps)$/,
};

// Deck materials are owned by the loaded district. Run after AR107 and the
// day/night treatments, before the first render. Shared harbour and mirror
// instances must be wrapped once, even if the first room starts invisible.
export function dressBattleCourts(stage) {
  if (!carvedScene()) return;
  const seen=new Set(), fixed=[];
  stage.g.scene.traverse(mesh=>{
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const mat=mesh.material;
    if (mesh.isInstancedMesh && !mesh.castShadow && mesh.count>=8 &&
        !mat.transparent && !mat.isShaderMaterial &&
        (mesh.userData.staticCityBatch || fixedBatches[stage.id]?.test(mesh.name))) fixed.push(mesh);
    if (!Object.hasOwn(courtLights,stage.id) || !mat.map || seen.has(mat) || !(mesh.name.startsWith('Deck_') || mat.userData.courtFinish)) return;
    seen.add(mat);
    courtFinish(mat,stage.id,mat.userData.courtFinish==='continuous');
  });
  // tower-art's lift travels up to 9 world units in either direction.
  if (fixed.length) stage.battleView=prepareCityView(stage.g.scene,fixed,stage.id==='3-2'?9:0);
}
