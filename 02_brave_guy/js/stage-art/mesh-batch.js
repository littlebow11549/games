import {expandStage} from './expansion.js?v=20261204landmark1';

const base = new URL('../../assets/runtime/stage-art/mesh-batch/', import.meta.url);
const sceneNumbers = {
  '1-0': '01', '1-1': '02', '1-2': '03', '1-3': '04',
  '1-4': '05', '2-1': '06', '2-2': '07', '3-0': '08',
  '3-1': '09', '3-2': '10', '3-3': '11', '3-4': '12',
  '3-5': '13', '3-6': '14', '3-7': '15', '4-1': '16',
};
const textureFiles = {
  'campus-wall': 'brave_guy_material01_campus-wall.webp',
  'final-crystal': 'brave_guy_material02_final-crystal.webp',
  'final-metal': 'brave_guy_material03_final-metal.webp',
  'final-wall': 'brave_guy_material04_final-wall.webp',
  'floor-1-0': 'brave_guy_scene01_1-0_floor.webp',
  'floor-1-1': 'brave_guy_scene02_1-1_floor.webp',
  'floor-1-2': 'brave_guy_scene03_1-2_floor.webp',
  'floor-1-3': 'brave_guy_scene04_1-3_floor.webp',
  'floor-1-4': 'brave_guy_scene05_1-4_floor.webp',
  'floor-2-1': 'brave_guy_scene06_2-1_floor.webp',
  'floor-2-2': 'brave_guy_scene07_2-2_floor.webp',
  'floor-3-0': 'brave_guy_scene08_3-0_floor.webp',
  'floor-3-1': 'brave_guy_scene09_3-1_floor.webp',
  'floor-3-2': 'brave_guy_material08_glass.webp',
  'floor-3-3': 'brave_guy_scene11_3-3_floor.webp',
  'floor-3-4': 'brave_guy_scene12_3-4_floor.webp',
  'floor-3-5': 'brave_guy_scene13_3-5_floor.webp',
  'floor-3-6': 'brave_guy_scene14_3-6_floor.webp',
  'floor-3-7': 'brave_guy_scene15_3-7_floor.webp',
  'floor-4-1': 'brave_guy_scene16_4-1_floor.webp',
  'forest-bark': 'brave_guy_material05_forest-bark.webp',
  'forest-ground': 'brave_guy_scene06_2-1_floor.webp',
  'forest-leaves': 'brave_guy_material06_forest-leaves.webp',
  'forest-rock': 'brave_guy_material07_forest-rock.webp',
  'glass': 'brave_guy_material08_glass.webp',
  'office-wall': 'brave_guy_material01_campus-wall.webp',
  'paint-brass': 'brave_guy_material09_paint-brass.webp',
  'paint-fabric': 'brave_guy_material10_paint-fabric.webp',
  'paint-moss': 'brave_guy_material11_paint-moss.webp',
  'paint-shingle': 'brave_guy_material12_paint-shingle.webp',
  'paint-stone': 'brave_guy_material13_paint-stone.webp',
  'paint-wood': 'brave_guy_material14_paint-wood.webp',
  'village-stone': 'brave_guy_scene07_2-2_floor.webp',
  'village-wall': 'brave_guy_material15_village-wall.webp',
  'water': 'brave_guy_material16_water.webp',
};
const ready = new Map(), pending = new Map();

function loadTexture(key) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve([key, image]);
    image.onerror = () => reject(new Error('場景貼圖載入失敗：' + key));
    image.src = new URL(textureFiles[key], base).href;
  });
}

async function loadStage(id) {
  const file = 'brave_guy_scene' + sceneNumbers[id] + '_' + id + '_mesh.stagebin';
  const response = await fetch(new URL(file, base));
  if (!response.ok) throw new Error('場景 ' + id + ' 讀取失敗：' + response.status);
  const stream = (await response.blob()).stream().pipeThrough(new DecompressionStream('gzip'));
  const {meta, spec} = await new Response(stream).json();
  const images = Object.fromEntries(await Promise.all(spec.textures.map(loadTexture)));
  const data = {id, ...expandStage(id, meta, spec), images};
  ready.set(id, data);
  while (ready.size > 2) ready.delete(ready.keys().next().value);
  return data;
}

export function preparedBatch(id) {
  return ready.get(id) ?? null;
}

export function prepareBatch(id) {
  if (ready.has(id)) return Promise.resolve(ready.get(id));
  if (!pending.has(id)) {
    pending.set(id, loadStage(id).finally(() => pending.delete(id)));
  }
  return pending.get(id);
}

export function stageProgress(meta,off,gates){
 const u=meta.unitsPerPx, s=meta.stretch;
 const toPx=p=>({x:(p.x+off)/u,y:(p.z+off)/(u*s)}), rooms=meta.rooms;
 const roomOf=p=>{const q=toPx(p);for(const [k,[x0,y0,x1,y1]] of Object.entries(rooms))if(q.x>=x0&&q.x<x1&&q.y>=y0&&q.y<y1)return k;return null};
 const deepIn=(p,k,inset=3)=>{const r=rooms[k];if(!r)return false;const q=toPx(p),i=inset/u,j=inset/(u*s);return q.x>=r[0]+i&&q.x<r[2]-i&&q.y>=r[1]+j&&q.y<r[3]-j;};
 const waveRoom=k=>meta.waveRooms?.[Math.max(0,Math.min(k,meta.waveRooms.length-1))]??null;
 return {
  roomOf,waveRoom,bossRoom:meta.bossRoom,
  debug:()=>gates.map(g=>({axis:g.axis,at:g.at,lo:g.lo,hi:g.hi,open:g.open})),
  ready(k,p){const r=waveRoom(k);return !r||k===0||deepIn(p,r)},readyBoss(p){return !meta.bossRoom||deepIn(p,meta.bossRoom)},
  allows(p,k){const r=waveRoom(k);return !r||roomOf(p)===r;},
  clamp(p,r){for(const g of gates){if(g.open)continue;const a=g.axis==='z'?p.x:p.z,b=g.axis==='z'?p.z:p.x;if(a<g.lo-r||a>g.hi+r)continue;const min=g.at+r+.05;if(b<min&&b>g.at-2.6){if(g.axis==='z')p.z=min;else p.x=min}}},
  sync({wave,cleared}){const opened=[];for(const g of gates){const open=wave>g.after||(wave===g.after&&cleared);if(open&&!g.open)opened.push(g.g.position);g.open=open;}return opened},
 };
}

const grades={dorm:['#232840','#57516e',.012],school:['#52696d','#6b8290',.009],court:['#616978','#848b9a',.007],duty:['#474b62','#6d6e85',.013],gate:['#4c4055','#806176',.014],forest:['#293f40','#536c72',.015],late:['#323349','#5e5973',.015],lobby:['#4a5a63','#788689',.010],open:['#495958','#738485',.010],meet:['#343752','#5a6686',.014],support:['#46545a','#728086',.010],finance:['#394b4b','#617779',.011],cross:['#3f3955','#665b7d',.014],boss:['#44374a','#746180',.014],final:['#3d3450','#716080',.017]};
export function dressBatch(THREE,scene,{maze,sun,data}){
 const {meta:META,spec:SPEC,images}=data;const village=images["floor-2-2"]!=null; const originalFog=scene.fog,originalBackground=scene.background, hidden=[];
 for(const o of sun?.parent?.children||[]){if(!o.isLight&&o!==sun.target){hidden.push([o,o.visible]);o.visible=false}}
 const [bg,fog,thickness]=village?["#293140","#3a4459",.014]:grades[SPEC.theme];scene.background=new THREE.Color(bg);scene.fog=new THREE.FogExp2(fog,thickness);
 const root=new THREE.Group;root.name='Stage | '+data.id;scene.add(root);
 const group=new THREE.Group;root.add(group); const origin=SPEC.origin,cell=META.cell,center=Math.floor(maze.n/2),off=(center+.5)*cell;
 group.position.set((origin[0]-center)*cell,0,(origin[1]-center)*cell);group.scale.setScalar(cell);
 const owned=new Set(),keep=o=>(owned.add(o),o);
 const rgba={};const texture=(k)=>{if(!images[k])return null;if(!rgba[k]){const t=keep(new THREE.Texture(images[k]));t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=4;t.needsUpdate=true;rgba[k]=t;}return rgba[k]};
 const timer={value:0}; const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const flowIntensity={value:reduce?.4:1};
 const p=SPEC.paint;
 const floor=new THREE.BufferGeometry, pos=[],uv=[];
 for(const [x,z] of SPEC.floor){
  const t=[[x-.5002,z-.5002],[x+.5002,z-.5002],[x+.5002,z+.5002],[x-.5002,z+.5002]];
  for(const i of [0,2,1,0,3,2]){pos.push(t[i][0],0,t[i][1]);uv.push(t[i][0]/4.3,1-t[i][1]/4.3)}
 }
 floor.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));floor.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));floor.computeVertexNormals();
 let floorTexture=texture(p.floor.tex);
 if(p.floor.trail&&typeof document!=='undefined'){
  // Preserve the ground-brush grain; give connected walking tiles a warm earth value
  // distinct from the cooler, darker off-route vegetation, including Canvas fallback.
  const texImage=images[p.floor.tex];const c=document.createElement('canvas');
  c.width=Math.min(768,texImage.width);c.height=Math.min(768,texImage.height);
  const g=c.getContext('2d');g.drawImage(texImage,0,0,c.width,c.height);
  g.globalCompositeOperation='screen';g.fillStyle='#745326';g.globalAlpha=.59;g.fillRect(0,0,c.width,c.height);
  g.globalCompositeOperation='source-over';g.fillStyle='#b89963';g.globalAlpha=.19;g.fillRect(0,0,c.width,c.height);
  floorTexture=keep(new THREE.CanvasTexture(c));floorTexture.colorSpace=THREE.SRGBColorSpace;
  floorTexture.wrapS=floorTexture.wrapT=THREE.MirroredRepeatWrapping;floorTexture.anisotropy=4;
 }
 // Keep the trail's painted detail readable under the dark forest lighting.
 const trailLight=p.floor.trail?{color:0xf1e6cd,emissive:0xc5af83,emissiveMap:floorTexture,emissiveIntensity:.22}:{color:0xd2c5c2};
 const floorM=new THREE.Mesh(keep(floor),keep(new THREE.MeshStandardMaterial({map:floorTexture,...trailLight,roughness:.87,side:THREE.DoubleSide})));floorM.name="Village Floor";floorM.receiveShadow=true;group.add(floorM);
 const terrainBase=texture(p.ground.tex);const terrainTex=terrainBase?keep(terrainBase.clone()):null;if(terrainTex){terrainTex.repeat.set(16,18);terrainTex.needsUpdate=true;}
 const ground=new THREE.Mesh(keep(new THREE.PlaneGeometry(108,118,45,48).rotateX(-Math.PI/2)),keep(new THREE.MeshStandardMaterial({color:village?0x7b8591:p.ground.c,map:terrainTex,roughness:1})));ground.name="Village Ground";ground.position.set(SPEC.dimensions[0]*.5,-.5,SPEC.dimensions[1]*.5);ground.receiveShadow=true;group.add(ground);
 const buckets=new Map;
 for(const [key,motion,polygon,uv0] of SPEC.faces){
  let slot=buckets.get(key+'|'+motion);
  if(!slot){slot={key,motion,p:[],uv:[]};buckets.set(key+'|'+motion,slot);}
  for(let i=1;i+1<polygon.length;i++)for(const j of [i+1,i,0]){slot.p.push(...polygon[j]);const v=uv0?.[j]||[.5,.5];slot.uv.push(v[0],1-v[1]);}
 }
 let hasWater=false;
 for(const q of buckets.values()){
  const pm=p[q.key],geo=new THREE.BufferGeometry(),t=texture(pm.tex);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(q.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(q.uv,2));geo.computeVertexNormals();
  const tint=new THREE.Color(pm.c), white=new THREE.Color(0xffffff);if(t)tint.lerp(white,.49);
  const m=keep(new THREE.MeshStandardMaterial({color:tint,map:t,roughness:q.motion==='water'?.37:.91,side:THREE.DoubleSide,...(pm.emit?{emissive:new THREE.Color(pm.c),emissiveIntensity:pm.emit}:{}),...(q.motion==='wind'&&t?{alphaTest:.48}:{} )}));
  if(q.motion){
   m.onBeforeCompile=shader=>{
    shader.uniforms.villageTime=timer;shader.uniforms.villageMotion=flowIntensity;
    shader.vertexShader='uniform float villageTime;uniform float villageMotion;varying vec2 vVillageXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vVillageXZ=position.xz;'+(q.motion==='water'?'transformed.y+=.017*villageMotion*sin(position.z*7.-villageTime*3.);':'transformed.x+=.030*villageMotion*sin(villageTime*1.6+position.z*4.7);'));
    if(q.motion==='water')shader.fragmentShader='uniform float villageTime;uniform float villageMotion;varying vec2 vVillageXZ;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float streak=pow(max(0.,sin(vVillageXZ.y*30.-villageTime*4.2+sin(vVillageXZ.x*7.))),11.); diffuseColor.rgb+=vec3(.13,.23,.21)*streak*villageMotion;');
   };m.customProgramCacheKey=()=>q.motion;
  }
  const o=new THREE.Mesh(keep(geo),m);o.name='Village | '+q.key+' '+q.motion;o.castShadow=q.motion!=='water';o.receiveShadow=true;group.add(o);if(q.motion==='water')hasWater=true;
 }
 const localLights=SPEC.lights.filter(k=>k.y>.1).slice(0,8).map(k=>{const light=new THREE.PointLight(k.c,3.2,7.4,2);light.position.set(k.x,k.y+.26,k.z);group.add(light);return light;});
 const coord=(n,axis)=>n*META.unitsPerPx*(axis==='z'?META.stretch:1)-off;
 const gates=(META.gates||[]).map(gm=>{
  const onX=gm.axis==='z', go=(p)=>coord(p,onX?'x':'z'),lo=go(gm.from),hi=go(gm.to),at=coord(gm.at,gm.axis),g=new THREE.Group(),mid=(lo+hi)*.5;
  g.position.set(onX?mid:at,0,onX?at:mid);if(!onX)g.rotation.y=Math.PI/2;root.add(g);
  const m=keep(new THREE.MeshBasicMaterial({color:0xffd9ae,transparent:true,opacity:.62,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  const q=new THREE.Mesh(keep(new THREE.PlaneGeometry(hi-lo,2.1)),m);q.position.y=1.05;g.add(q);
  const rim=keep(new THREE.MeshStandardMaterial({color:0x8e755f,roughness:.71}));
  for(const dx of [-.5,.5]){const post=new THREE.Mesh(keep(new THREE.BoxGeometry(.17,1.15,.22)),rim);post.position.set(dx*(hi-lo),.575,0);g.add(post);}
  return {...gm,g,at,lo,hi,m,open:false,fade:1};
 });
 const progress=stageProgress({...META,rooms:META.rooms||{}},off,gates);
 const well=SPEC.water[0];let wellPoint=null,wellDist=Infinity;
 if(well){const wx=group.position.x+well.x*cell,wz=group.position.z+well.z*cell;
   for(const c of maze.walkCells){if(maze.blocked(c,.5))continue;const d=Math.hypot(c.x-wx,c.z-wz);if(d<wellDist){wellDist=d;wellPoint={x:c.x,z:c.z};}}
 }
 root.userData.stageQA={villageMesh:true,hasWater,textures:SPEC.textures.length,models:SPEC.models?.length??0,paintedBackground:false,faces:SPEC.faces.length};
 const update=(dt)=>{if(!dt)return;timer.value+=dt;for(const g of gates){g.fade=Math.max(0,Math.min(1,g.fade+dt*(g.open?-1.5:2.2)));g.g.visible=g.fade>.01;g.m.opacity=g.fade*(.53+.08*Math.sin(timer.value*8.0));}for(let i=0;i<localLights.length;i++)localLights[i].intensity=3.1+.22*Math.sin(timer.value*1.9+i);};
 const wings=data.report?.wings.map(w=>({name:w.name,x:group.position.x+w.x*cell,z:group.position.z+w.z*cell,entry:{x:group.position.x+w.walk[0]*cell,z:group.position.z+w.walk[1]*cell}}));
 return {group:root,progress,wellPoint,wings,update,dispose(){root.removeFromParent();for(const a of owned)a.dispose?.();for(const [o,v] of hidden)o.visible=v;scene.fog=originalFog;scene.background=originalBackground;}};
}
