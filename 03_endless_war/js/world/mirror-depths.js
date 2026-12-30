import { atelierDistrict } from './atelier-district.js';
import { masterDistrict, refractMemory } from './master-district.js';
import { mirrorGlaze } from './studio-light.js';
import { artOn, masterOn } from '../core/config.js';
import { silverDial } from './terrace-detail.js';
import { grain, surface } from './terrain-art.js';
import { installFragments } from './mirror-fragments.js';
import { bellCasting } from './mirror-bell.js';
import { shoreRelief } from './city-props.js';
import { finishScenery } from './maze-surfaces.js';
import { contactShadows } from './contact-shadows.js';
// 鏡淵的橋面、金邊與鏡門取自同一張可走區，裝飾不參與碰撞。
import * as THREE from 'three';
import { t } from '../core/i18n.js';
const TAU = Math.PI * 2;
const jade = 0x69f7ff, ink = 0x112740;

export function mirrorObjective(keys, stage) {
  const room = stage.current?.id;
  const step = keys.has('bell') ? 'depths' : !keys.has('lens') ? 'study'
    : room === 'study' ? 'return' : room === 'belltower' ? 'bell' : 'tower';
  return t(`obj.61.${step}`);
}

// The clock's seal fights before the reveal. Reserve the true name, form and
// scripted rewind for the duel. Only use shapes the dungeon can telegraph.
export function mirrorSentinel(def) {
  def.nameKey = 'mirror.sentinel';
  def.titleZh = def.nameZh = t(def.nameKey);
  def.height = 5.4;
  def.hp = Math.round(def.hp * .1);
  const moves = ['dijiang_bell','dijiang_trample','dijiang_wings'];
  def.phases = [
    { hpFrom:1, hpTo:.5, moves, attackGap:[.85,1.25] },
    { hpFrom:.5, hpTo:0, moves:[...moves,'dijiang_chaos'], attackGap:[.5,.9] },
  ];
}

// The one-way study door skips the 190 m service loop around the map.
export function returnThroughMirror(stage, hero) {
  if (stage.sealed || !stage.keys.has('lens')) return false;
  const gate=stage.map.links.find(l=>l.oneWay && l.a==='study');
  if(!gate || Math.hypot(hero.x-gate.pa.x,hero.z-gate.pa.z)>1.25) return false;
  const {g}=stage;
  g.party.place(gate.pb.x,gate.pb.z+2);
  g.camRig.snap(gate.pb.x,gate.pb.z+2);
  g.input.reset();
  g.fx.ring(hero.x,hero.z,3,jade,.6);
  g.audio?.play('sfx_door_open');
  return true;
}

// Enamel tiles with an inlaid astronomical dial, generated once per scene.
function enamel(dial) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = dial ? 1024 : surface('lake-enamel') ? 512 : 256;
  const c = canvas.getContext('2d'), n = canvas.width;
  c.translate(n/2,n/2);
  const fill = c.createLinearGradient(-n/2,-n/2,n/2,n/2);
  ['#102339','#284760','#172940','#31516b','#112032'].forEach((s,i)=>fill.addColorStop(i/4,s));
  c.fillStyle = fill;
  c.fillRect(-n/2,-n/2,n,n);
  c.save(); c.translate(-n/2,-n/2);
  grain(c,'lake-enamel',n,n,n,.85);
  c.restore();
  const grid = dial ? 8 : 2;
  if(!dial) c.scale(n/256,n/256);
  for(let i=0;i<grid;i++) for(let j=0;j<grid;j++) {
    const x=i*128-grid*64, y=j*128-grid*64;
    c.fillStyle=(i+j)%2?'#030d1e24':'#66eaff08';
    c.fillRect(x,y,128,128);
    c.strokeStyle='#06162b'; c.lineWidth=3; c.strokeRect(x,y,128,128);
    c.strokeStyle='#84d0ec52'; c.lineWidth=1; c.strokeRect(x+3,y+3,122,122);
    c.strokeStyle='#e4b97080'; c.strokeRect(x+10,y+10,108,108);
    c.fillStyle='#dfae65'; c.fillRect(x-3,y-3,6,6);
  }
  if(!dial) c.scale(256/n,256/n);
  if (dial) {
    function line(radius, thickness, color) {
      c.strokeStyle=color; c.lineWidth=thickness; c.beginPath(); c.arc(0,0,radius,0,TAU); c.stroke();
    }
    for (const r of [126,303,414,454]) {
      line(r,22,'#0b233d'); line(r-10,2,'#9a7147'); line(r+10,3,'#e3bf7c');
      line(r,1.6,'#74effa');
    }
    for (let i=0;i<120;i++) {
      c.rotate(TAU/120); c.fillStyle=i%5?'#93ccda':'#ffe7af';
      c.fillRect(-1.5,425,3,i%5?8:19);
      if (i%10) continue;
      c.beginPath(); c.moveTo(0,385); c.lineTo(-13,350); c.lineTo(0,318);
      c.lineTo(13,350); c.closePath(); c.fillStyle='#54cfde99'; c.fill();
      c.strokeStyle='#f0c888'; c.lineWidth=3; c.stroke();
      c.beginPath(); c.moveTo(0,144); c.quadraticCurveTo(18,222,0,290);
      c.lineTo(-20,205); c.closePath(); c.fillStyle='#ebc78f4a'; c.fill();
    }
    for(let i=0;i<4;i++) {
      c.rotate(TAU/4); c.strokeStyle='#c9924f'; c.lineWidth=5;
      c.beginPath(); c.moveTo(478,185); c.lineTo(478,478); c.lineTo(185,478); c.stroke();
      c.strokeRect(376,376,79,79); c.strokeRect(395,395,41,41);
    }
  }
  if(dial && artOn())silverDial(c);
  // Flecks in the enamel and a worn highlight along each brushed tile.
  let seed=689;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<n*11;i++){
    c.fillStyle=i%4?'#030d2066':'#b6dfff38';
    c.fillRect((rand()-.5)*n,(rand()-.5)*n,1+rand()**5*13,rand()*2);
  }
  const gleam=c.createLinearGradient(-n*.5,0,n*.5,n*.25);
  ['#03071688','#467da111','#9ecdf633','#050a1b44','#01061888'].forEach((v,i)=>gleam.addColorStop(i/4,v));
  c.fillStyle=gleam;c.fillRect(-n/2,-n/2,n,n);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace; tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  return tex;
}

// Even in the deep parallax layer the towers behind the bell should read as
// fragments of the city. One shared night facade keeps the distant lights dim.
function reflectedTower() {
  const canvas=document.createElement('canvas');
  canvas.width=256; canvas.height=512;
  const ctx=canvas.getContext('2d');
  const metal=ctx.createLinearGradient(0,0,256,0);
  for(const [x,c] of [[0,'#1c4462'],[.22,'#132a46'],[.8,'#0b1527'],[1,'#325675']]) metal.addColorStop(x,c);
  ctx.fillStyle=metal; ctx.fillRect(0,0,256,512);
  for(let row=0;row<14;row++) {
    const y=16+row*35;
    for(let col=0;col<6;col++) {
      const x=24+col*36, light=(row*13+col*7+row*col*3)%17;
      ctx.fillStyle='#050e1d'; ctx.fillRect(x,y,26,26);
      ctx.fillStyle=light<2?'#76cddd':light===5?'#de9e55':'#1c3850';
      ctx.fillRect(x+3,y+3,20,20);
    }
    if(row%4===0) {
      ctx.fillStyle='#53778a'; ctx.fillRect(0,y-7,256,4);
      ctx.fillStyle='#091427'; ctx.fillRect(0,y-3,256,3);
    }
  }
  for(const x of [5,244]) {
    ctx.fillStyle='#9b7645'; ctx.fillRect(x,0,7,512);
    ctx.fillStyle='#e3b977'; ctx.fillRect(x,0,2,512);
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.name='MirrorRuins_Facade'; tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}

// Decode the mirror images before entering the maze, even on a cold cache.
// Hand the decoded images to the next scene; its own disposer owns the textures.
const prepared=new Map();
const memoryPath=index=>'runtime/pic/bg/keyart_'+index+'-1.webp';
const imageUrl=path=>'assets/'+path+'?v='+globalThis.EW.VERSION;
export async function prepareMirrorArt() {
  if(typeof Image==='undefined') return;
  const abyss='runtime/pic/mirror/abyss.png';
  const decode=async path=>{
    const image=new Image();
    image.src=imageUrl(path);
    await image.decode();
    return image;
  };
  const fallback=decode(abyss);
  const paths=['runtime/pic/mirror/bell-taotie.png',abyss];
  if(masterOn()) for(let i=1;i<=5;i++)paths.push(memoryPath(i));
  const images=await Promise.all(paths.map((path,i)=>{
    if(path===abyss)return fallback;
    return i<2 ? decode(path) : decode(path).catch(()=>fallback);
  }));
  paths.forEach((path,i)=>prepared.set(path,images[i]));
}

export function installDepths(stage) {
  const {map, g} = stage, group = new THREE.Group();
  map.byId.boss.name = t('mirror.depths');
  group.name = 'MirrorDepths';
  g.scene.add(group);
  const resources = new Set();
  const keep = obj => { resources.add(obj); return obj; };
  const shadows=keep(contactShadows(stage,group));
  shoreRelief(group,map,keep);
  const metal = color => keep(new THREE.MeshStandardMaterial({color, metalness:.32, roughness:.36}));
  const light = color => keep(new THREE.MeshBasicMaterial({color}));
  const bronze = metal(0xb87733), rim = metal(0xffca78), body = metal(0x145968);
  const bright = light(jade), amber = light(0xffdc90), obsidian = metal(ink);
  const box = keep(new THREE.BoxGeometry()), gem = keep(new THREE.OctahedronGeometry(.5));
  const hoop = keep(new THREE.TorusGeometry(1,.022,6,48));
  const parts = new Map();
  const stamp = new THREE.Object3D();
  function add(geo, mat, x,y,z, w,h,d, angle=0) {
    const key=geo.uuid+mat.uuid;
    if(!parts.has(key)) parts.set(key,{geo,mat,list:[]});
    stamp.position.set(x,y,z); stamp.rotation.set(0,angle,0); stamp.scale.set(w,h,d);
    stamp.updateMatrix(); parts.get(key).list.push(stamp.matrix.clone());
  }
  function mesh(parent, geo, mat, x,y,z, size=1) {
    const m = new THREE.Mesh(geo,mat);
    parent.add(m); m.position.set(x,y,z); m.scale.setScalar(size); return m;
  }
  const loader = new THREE.TextureLoader();
  const picture = path => {
    const image=prepared.get(path);
    const tex=keep(image ? new THREE.Texture(image) : loader.load(imageUrl(path)));
    if(image) { prepared.delete(path); tex.needsUpdate=true; }
    tex.colorSpace=THREE.SRGBColorSpace;
    return tex;
  };
  const abyss = picture('runtime/pic/mirror/abyss.png');
  const reflection = keep(new THREE.PlaneGeometry());
  const dial = keep(enamel(true)), tile = keep(enamel(false));
  const floor = keep(new THREE.MeshStandardMaterial({map:dial,roughness:.46,metalness:.17}));
  const bridge = keep(new THREE.MeshStandardMaterial({map:tile,roughness:.42}));
  floor.userData.courtFinish='panel';
  bridge.userData.courtFinish='continuous';
  mirrorGlaze(floor,abyss); mirrorGlaze(bridge,abyss);
  const rail = (x,z,w,d) => {
    if(w<=.5 && d<=.5)return;
    add(box,obsidian,x,.14,z,w,.38,d);
    add(box,rim,x,.35,z,w,.055,d);
    add(box,bright,x,.39,z,w>.5?w:.045,.015,d>.5?d:.045);
  };
  // Stagger corridor and room surfaces to keep the joints free of z-fighting.
  for(const s of map.walk) {
    const w=s.x1-s.x0, d=s.z1-s.z0, x=s.x0+w/2,z=s.z0+d/2;
    if(s.room) {
      // Keep the compass square in world units. The end platforms reuse the
      // bridge enamel and the same metal batches as the outer railings.
      const span=Math.min(w,d), apron=(Math.max(w,d)-span)*.5;
      add(box,floor,x,-.47,z,span,.94,span);
      if(apron>0) for(const side of [-1,1]){
        const panel=(mat,along,across,width,length,y,h)=>{
          const u=side*(span*.5+along);
          add(box,mat,x+(w>d?u:across),y,z+(w>d?across:u),w>d?length:width,h,w>d?width:length);
        };
        const cols=Math.ceil(span/3),rows=Math.ceil(apron/3);
        for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
          panel(bridge,apron*(j+.5)/rows,span*((i+.5)/cols-.5),span/cols,apron/rows,-.47,.94);
        }
        if(apron<2)continue;
        for(let a=.42;a<apron;a+=.85)panel(obsidian,a,0,3.04,.25,.01,.02);
        for(const railX of [-1.1,1.1]){
          panel(bronze,apron*.5,railX,.22,apron,.027,.032);
          panel(rim,apron*.5,railX,.106,apron,.05,.016);
          panel(bright,apron*.5,railX,.036,apron,.062,.01);
        }
      }
      add(box,bronze,x,-.73,z,w+.12,.08,d+.12);
      add(box,obsidian,x,-1.9,z,w-.28,2.4,d-.28);
      for(const dx of [-1,1]) for(const dz of [-1,1]) {
        const a=x+dx*(w/2-.42),b=z+dz*(d/2-.42);
        for(const [y,size,height,m] of [[.3,.85,.6,bronze],[1,.63,1.1,body],[1.6,.76,.14,rim],[1.75,.62,.1,bright]]) {
          add(box,m,a,y,b,size,height,size);
        }
        add(gem,bright,a,2.25,b,.36,.84,.36);
      }
    } else {
      const count=Math.ceil(Math.max(w,d)/3);
      for(let i=0;i<count;i++){
        const f=(i+.5)/count-.5;
        add(box,bridge,x+(w>d?w*f:0),-.32-(w>d ? .01 : .02),z+(w>d?0:d*f),w>d?w/count:w,.64,w>d?d:d/count);
      }
      for(const side of [-1,1]){
        const a=x+(w>d?0:side*(w/2-.08)),b=z+(w>d?side*(d/2-.08):0);
        add(box,bronze,a,-.18,b,w>d?w:.18,.31,w>d?.18:d);
        add(box,bright,a,-.008,b,w>d?w:.048,.012,w>d?.048:d);
      }
    }
  }
  for (const r of map.walls) rail((r.x0+r.x1)/2,(r.z0+r.z1)/2,Math.max(.18,r.x1-r.x0),Math.max(.18,r.z1-r.z0));
  // The floor catches fragments of the five places the party has already visited.
  const zones = [0xfbc775,0x7af4fd,0xb088ff,0xff9a5f,0x85baff];
  const memory = new Map();
  function reflect(r) {
    const index = r.id.startsWith('frag') ? Number(r.id.slice(4)) : 0;
    if(!memory.has(index)){
      const map=index ? picture(memoryPath(index)) : abyss;
      memory.set(index,keep(new THREE.MeshBasicMaterial({
        map, color:zones[index-1] || 0x98cbff, transparent:true, opacity:index ? .28 : .15,
        blending:THREE.AdditiveBlending, depthWrite:false,
      })));
    }
    refractMemory(memory.get(index));
    const m=mesh(group,reflection,memory.get(index),r.cx,.012,r.cz);
    m.scale.set(r.w,r.h,1); m.rotation.x=-Math.PI/2;
    if(index) m.rotation.z=Math.PI;
  }
  map.rooms.forEach(reflect);
  masterDistrict(group,stage,keep,memory);
  const atelierClock={value:0};
  atelierDistrict(group,stage,keep,atelierClock,abyss,memory);
  const updateFragments=installFragments(stage,group,keep);
  const archGeo=keep(new THREE.TorusGeometry(1,.065,8,40,Math.PI));
  const portals=[];
  for(const l of map.links) {
    if (!l.lock && !l.gate) continue;
    const {x,z}=l.pa, arch=new THREE.Group();
    arch.position.set(x,0,z);
    if (l.sideA==='E'||l.sideA==='W') arch.rotation.y=Math.PI/2;
    group.add(arch);
    for(const side of [-1,1]){
      mesh(arch,box,body,side*1.55,1,0).scale.set(.25,2,.25);
      for(const y of [.12,1.75,2]) mesh(arch,box,rim,side*1.55,y,0).scale.set(.4,.13,.4);
    }
    mesh(arch,archGeo,rim,0,2,0,1.55);
    const lightRing=mesh(arch,archGeo,bright,0,2,0,1.43);
    const seal=mesh(arch,gem,amber,0,3.5,0); seal.scale.set(.51,.94,.51);
    const veil=mesh(arch,reflection,keep(new THREE.MeshBasicMaterial({
      map:abyss,color:0x50aef5,side:THREE.DoubleSide,transparent:true,opacity:.84,
    })),0,1.27,0);
    veil.scale.set(3,2.54,1);
    portals.push({l,veil,lightRing,seal});
  }
  // Keep collision from the level data, replace generic blocks with arches.
  stage.box.group.visible=false;
  // A trail of gilt chevrons points to open exits, following the actual corridor bends.
  const trails=[];
  for(const l of map.links){
    if(l.gate) continue;
    const path=l.path;
    const marks=new THREE.Group(); group.add(marks);
    for(let i=1;i<path.length;i++){
      const a=path[i-1], b=path[i],dx=b.x-a.x,dz=b.z-a.z;
      const n=Math.floor(Math.hypot(dx,dz)/2.6);
      for(let j=0;j<n;j++){
        const f=(j+.5)/n;
        const arrow=new THREE.Group(); marks.add(arrow);
        arrow.position.set(a.x+dx*f,.035,a.z+dz*f); arrow.rotation.y=Math.atan2(dx,dz);
        for(const sign of [-1,1]){
          const wing=mesh(arrow,box,amber,sign*.16,0,0);
          wing.scale.set(.40,.018,.072); wing.rotation.y=sign*.56;
        }
      }
    }
    trails.push({l,marks});
  }
  // At the study and tower, place the landmarks beyond the collision walls.
  const study=map.byId.study;
  for(let i=-8;i<=8;i++){
    const x=study.cx+i*1.1, z=study.z0-.5;
    add(box,body,x,2,z,1.08,4,.75);
    for(let row=0;row<4;row++){
      add(box,rim,x,1+row,z+.1,1.1,.08,.85);
      for(let j=-2;j<=2;j++) add(box,(j+row)%2?bronze:obsidian,x+j*.19,.52+row,z+.5,.16,.68,.25);
    }
  }
  for(const r of map.rooms){
    const torch=r.id==='study'?amber:bright;
    for(const sign of [-1,1]) {
      add(box,bronze,r.cx+sign*2.2,1.2,r.z0, .21,2.4,.21);
      add(gem,torch,r.cx+sign*2.2,2.45,r.z0,.36,1.2,.36);
    }
  }
  // Suspended reflected ruins give parallax below the open edges of each bridge.
  const facade=keep(new THREE.MeshBasicMaterial({map:keep(reflectedTower()),color:0x6c8097,fog:false}));
  for(let i=0;i<280;i++){
    const x=Math.sin(i*317)*68+58,z=Math.cos(i*73)*93+85, h=3+i%9;
    add(box,facade,x,-10-h/2,z,2,h,2,.37*i);
    add(box,body,x,-10,z,2.16,.5,2.16,.37*i);
    add(box,i%3?bright:amber,x,-9.74,z,1.9,.08,.1,.37*i);
    add(gem,i%4?body:rim,x,-5-i%7,z,.65,1.5+i%3,.35,i);
  }
  const voidPlane=keep(new THREE.PlaneGeometry(260,310));
  const depth=mesh(group,voidPlane,keep(new THREE.MeshBasicMaterial({
    map:abyss,color:0x3f5278,fog:false,
  })),56,-19,80);
  depth.rotation.x=-Math.PI/2;
  abyss.wrapS=abyss.wrapT=THREE.MirroredRepeatWrapping;
  const uv=voidPlane.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*6,uv.getY(i)*5);
  for(const {geo,mat,list} of parts.values()){
    const batch=keep(new THREE.InstancedMesh(geo,mat,list.length));
    batch.userData.staticCityBatch=true;
    list.forEach((m,i)=>batch.setMatrixAt(i,m)); batch.receiveShadow=true; group.add(batch);
  }
  const casting=bellCasting(keep,picture('runtime/pic/mirror/bell-taotie.png'));
  function makeBell(parent) {
    const bell=new THREE.Group(); parent.add(bell);
    bell.name='MirrorBell';
    mesh(bell,casting.shell,casting.face,0,0,0).name='MirrorBell_Relief';
    mesh(bell,casting.crown,casting.face,0,0,0);
    for (const [y,r,m] of [[.32,1.44,casting.gilt],[.43,1.46,casting.gilt],[.935,1.185,casting.gilt],
      [2.06,.962,casting.gilt],[2.38,.897,bright],[2.44,.846,casting.gilt],[2.66,.4,casting.gilt]]) {
      mesh(bell,hoop,m,0,y,0,r).rotation.x=Math.PI/2;
    }
    mesh(bell,casting.bail,casting.gilt,0,2.93,0);
    mesh(bell,gem,amber,0,.22,0,.62);
    return bell;
  }
  const tower=map.byId.belltower;
  const bell=makeBell(group); bell.position.set(tower.cx,.65,tower.z0-1.4); bell.scale.setScalar(2);
  const guards=new Map();
  function attachGuard(f){
    if(!['enemy08','enemy10','beast06'].includes(f.id))return;
    const root=new THREE.Group(); f.mesh.add(root);
    if(f.def.isBoss){
      makeBell(root).scale.setScalar(1.42);
      for(const sign of [-1,1]) mesh(root,hoop,sign>0?rim:bright,0,2,0,2.42).rotation.set(.9,sign*.68,0);
    } else {
      const heavy=f.id==='enemy08';
      const part=(m,x,y,z,w,h,d)=>mesh(root,box,m,x,y,z).scale.set(w,h,d);
      part(obsidian,0,1,0,.84,.91,.52); part(body,0,1.45,0,1,.31,.65);
      part(bronze,0,1.73,0,.53,.4,.5); part(amber,0,1.75,.26,.45,.09,.04);
      mesh(root,gem,bright,0,1.34,.36,.34);
      for(const side of [-1,1]){
        part(body,side*.27,.39,0,.34,.76,.37);
        part(rim,side*.27,.48,.2,.34,.1,.05);
        part(obsidian,side*.27,.09,.07,.42,.17,.58);
        part(bronze,side*.63,1.39,0,.43,.46,.69);
        part(body,side*.63,.98,.16,.39,.52,.42);
        if(heavy) part(obsidian,side*.63,1.24,.46,.26,.26,.59);
        else mesh(root,gem,rim,side*.65,1,.53).scale.set(.68,1.68,.27);
      }
      root.scale.setScalar(heavy?1.25:1);
    }
    root.traverse(finish);
    guards.set(f,root);
    f.mesh.addEventListener('removed',()=>{ root.removeFromParent(); guards.delete(f); });
  }
  const finish=finishScenery(stage,group,keep);
  for(const portal of portals){
    portal.closed=portal.seal.material;
    portal.seal.material=bright;
    finish(portal.seal);
    portal.opened=portal.seal.material;
    portal.seal.material=portal.closed;
  }
  return {
    attachGuard,
    update(){
      returnThroughMirror(stage, g.party.active);
      shadows.update();
      const time=g.reduceMotion?0:stage.time;
      updateFragments(time);
      atelierClock.value=time;
      const lens=stage.keys.has('lens');
      for(const {l,veil,lightRing,seal,opened,closed} of portals){
        const open=l.lock?stage.openLocks.has(l.i):lens;
        veil.visible=!open; lightRing.visible=open;
        seal.material=open?opened:closed;
      }
      for(const {l,marks} of trails){
        marks.visible=!stage.sealed && (lens ? ['belltower','rest'].includes(l.a) || l.b==='belltower'
          : ['frag1','frag2','frag3','frag4','study'].includes(l.b) && !l.gate);
      }
      bell.rotation.z=stage.keys.has('bell')?0:Math.sin(time*1.5)*.07;
      for(const [f,art] of guards){
        if(f.dead) { guards.delete(f); continue; }
        art.position.y=f.def.isBoss ? .63+Math.sin(time*2)*.13 : Math.abs(Math.sin(time*7))*.055;
        if(f.battleRig && !g.reduceMotion){
          const charge = f.state==='windup' ? THREE.MathUtils.smoothstep(1-f.t/Math.max(.01,f.w),0,.75) : 0;
          const returnTime = f.atk?.recover??.5;
          const follow = f.state==='recover' ? 1-THREE.MathUtils.smoothstep(returnTime-f.t,0,.32) : 0;
          const release = charge*THREE.MathUtils.smoothstep(.14-f.t,0,.14);
          art.rotation.x=-.18*(charge-release)+.11*(release+follow);
        } else art.rotation.x=f.state==='windup'?-.18:0;
        if(f.def.isBoss) art.rotation.y=-time*.36;
      }
    },
    dispose(){ group.removeFromParent(); for(const item of resources)item.dispose(); guards.clear(); },
  };
}
