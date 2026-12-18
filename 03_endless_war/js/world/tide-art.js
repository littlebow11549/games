import { reviewScenery } from './review-scenery.js';
import { shoreRelief } from './city-props.js';
import { clone } from '../../vendor/three/utils/SkeletonUtils.js';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { finishScenery } from './maze-surfaces.js';
import { district } from './district.js';
// Sunken district. The hulls, seams, shallow water and pressure plates use dungeon coordinates.
import * as THREE from 'three';
import { hailanMazeArt, mountHailanEscort, xiangliuArt } from './stage11-art.js';
import { createXiangliuMotion } from './xiangliu-motion.js';
import { contactShadows } from './contact-shadows.js';
import { installShutters } from './city-layer.js';
import { SCREEN } from '../combat/screen-light.js';

import { ruins } from './tide-ruins.js';
import { terrainMap } from './terrain-maps.js';
import { courtMaterial, makeCurrent, floorMaterial, medallion, water } from './tide-surface.js';

export function installTideArt(sys) {
  const stage=sys.s, {map,g}=stage, temple=!!sys.data.wells;
  if (temple) g.camRig.temple=stage;
  const root=new THREE.Group(), clock={value:0}, owned=new Set();
  const keep=o=>{owned.add(o);return o;};
  const plane=keep(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const cube=keep(new THREE.BoxGeometry());
  const ring=keep(new THREE.RingGeometry(.93,1,64).rotateX(-Math.PI/2));
  const solid=hex=>keep(new THREE.MeshStandardMaterial({color:hex,roughness:.73,metalness:.22}));
  const glow=hex=>keep(new THREE.MeshBasicMaterial({color:hex,...SCREEN}));
  const bronze=solid(0xd39e56), stone=solid(temple?0x184847:0x283b50), ink=solid(0x0f2532);
  const jade=glow(0x6ffff0), amber=glow(0xffb94f);
  const updateShutters=installShutters(stage,root,keep);
  const shadows=keep(contactShadows(stage,root));
  root.name='TidalDistrict'; g.scene.add(root);
  function mesh(geo,mat,x,y,z,w=1,h=1,d=1) {
    const o=new THREE.Mesh(geo,mat); o.scale.set(w,h,d); o.position.set(x,y,z);
    if ((geo===cube || geo.type==='CylinderGeometry') && mat===bronze) o.userData.finish='bronze';
    if (geo.type==='CylinderGeometry' && (mat===stone || mat===ink)) o.userData.finish='stone';
    root.add(o); return o;
  }
  const current=keep(makeCurrent());
  const waves=keep(terrainMap('_sea'));
  const ocean=keep(water(clock,current,waves,temple?0x073334:0x092749,1));
  const shallow=keep(water(clock,current,waves,0x098489,.43)), deep=keep(water(clock,current,waves,0x031427,.94));
  mesh(plane,ocean,55,-.8,80,220,1,280);
  const court=keep(terrainMap(temple?'22_tidal_court':'21_port'));
  const station=temple&&keep(terrainMap('22_station'));
  const slabs=[];
  const painted=new Set(temple?['start','tidehall','boss','eliteroom','drain']:['start','harbor','market','boathouse','lighthouse','vault']);
  const deck=floorMaterial(keep,clock,current,temple);
  // One floor batch, continuous UVs across corridor joins.
  const pos=[],uv=[],indices=[];
  for (const {x0,z0,x1,z1} of map.walk) {
    const i=pos.length/3;
    for (const [x,z] of [[x0,z0],[x0,z1],[x1,z1],[x1,z0]]) {pos.push(x,0,z);uv.push(x/9,z/9);}
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const geo=keep(new THREE.BufferGeometry());
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  mesh(geo,deck,0,0,0).receiveShadow=true;
  {
    const paint=courtMaterial(keep,clock,current,court);
    for (const r of map.rooms) if (painted.has(r.id)) {
      const slab=mesh(plane,paint,r.cx,.006,r.cz,r.w,1,r.h);
      slab.visible=false;
      slabs.push(slab);
    }
  }
  const batches=new Map();
  function part(mat,x,y,z,w,h,d,angle=0) {
    if (!batches.has(mat)) batches.set(mat,[]);
    batches.get(mat).push(new THREE.Matrix4().makeRotationY(angle).scale(new THREE.Vector3(w,h,d)).setPosition(x,y,z));
  }
  for(const w of map.walls) {
    const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2,a=w.x1-w.x0,b=w.z1-w.z0;
    part(stone,x,-.21,z,a,1.26,b);
    part(ink,x,.45,z,a,.12,b);
    for(const y of [.49,.74]) part(bronze,x,y,z,a>b?a:.11,.062,a>b?.11:b);
    const n=Math.max(1,Math.ceil(Math.max(a,b)/4.4));
    for(let i=0;i<n;i++){
      const k=(i+.5)/n-.5,u=x+(a>b?a*k:0),v=z+(a>b?0:b*k);
      const top=temple?1.03:.96;
      part(ink,u,top/2,v,.41,top,.41);part(bronze,u,top,v,.54,.11,.54);
      part(temple?jade:amber,u,top+.14,v,.25,.17,.25);
      if (temple) part(bronze,u,.83,v,.47,.09,.47);
    }
  }
  // district() trims only exposed edges so turns stay open.
  const brass=keep(new THREE.MeshBasicMaterial({map:keep(medallion(temple)),transparent:true,opacity:.87,depthWrite:false}));
  for (const r of map.rooms) {
    if(painted.has(r.id))continue;
    const size=Math.min(r.w,r.h)*(r.type==='boss'?.85:.8);
    mesh(plane,brass,r.cx,.018,r.cz,size,1,size).renderOrder=-5;
  }
  const pool=(a,mat,y)=>mesh(plane,mat,(a[0]+a[2])/2,y,(a[1]+a[3])/2,a[2]-a[0],1,a[3]-a[1]);
  // Keep a short trail of real contact positions; no new geometry or allocation per step.
  const wakes=shallow.uniforms.wakes.value;
  let lastSplash=0;
  function footsteps(){
    const h=g.party.active, t=clock.value, last=wakes[0];
    if(t-lastSplash<.18 || Math.hypot(h.x-last.x,h.z-last.y)<.36 || sys.speed(h)>=1)return;
    const pulse=wakes.pop();
    pulse.set(h.x,h.z,t);
    wakes.unshift(pulse);
    lastSplash=t;
  }
  const pools=sys.data.water.map(a=>pool(a,shallow,.029));
  const holes=sys.data.deep.map(a=>pool(a,deep,.039));
  for (const surface of [...pools,...holes]) surface.renderOrder=-4;
  // A physical float line makes the deep-water return boundary readable even when still.
  const buoys=[];
  const sphere=keep(new THREE.SphereGeometry(.176,12,8));
  const vermilion=solid(0xf9611c),ivory=glow(0xffe0a2);
  const stripe=keep(new THREE.CylinderGeometry(.18,.18,.079,12));
  const line=keep(new THREE.CylinderGeometry(.026,.026,1,6));
  for(const [x,z,u,v] of sys.data.deep){
    const group=new THREE.Group();root.add(group);buoys.push(group);
    const parts=new Map();
    const mark=(geo,mat,x,z)=>{
      if(!parts.has(geo))parts.set(geo,{mat,transforms:[]});
      const marker=new THREE.Object3D();
      marker.position.set(x,.127,z);
      parts.get(geo).transforms.push(marker);
      return marker;
    };
    for(const [a,b,w,d] of [[x,z,u-x,0],[u,z,0,v-z],[u,v,x-u,0],[x,v,0,z-v]]){
      const count=Math.ceil(Math.abs(w+d)/1.28);
      const rope=mark(line,bronze,a+w*.5,b+d*.5);
      rope.scale.y=Math.abs(w+d); if(w)rope.rotation.z=Math.PI/2;else rope.rotation.x=Math.PI/2;
      for(let i=0;i<count;i++)for(const [geo,mat] of [[sphere,vermilion],[stripe,ivory]])
        mark(geo,mat,a+w*i/count,b+d*i/count);
    }
    for(const [geo,{mat,transforms}] of parts) {
      const batch=keep(new THREE.InstancedMesh(geo,mat,transforms.length));
      transforms.forEach((item,i)=>{item.updateMatrix();batch.setMatrixAt(i,item.matrix);});
      group.add(batch);
    }
  }
  const controls=[];
  // Port cargo and temple buttresses are outside the playable hull and door gaps.
  for (const r of map.rooms) {
    for (const side of [-1,1]) {
      // The eastern boathouse frontage uses the new offshore hull, not repeated cargo.
      if(!temple && r.id==="boathouse" && side>0) continue;
      const x=side<0?r.x0-2:r.x1+2;
      for (let z=r.z0+1.5;z<r.z1-1;z+=5) {
        if (map.walk.some(q=>x>=q.x0-1.6 && x<=q.x1+1.6 && z>=q.z0-2.3 && z<=q.z1+2.3)) continue;
        const h=1.5+Math.abs(Math.sin(x+z))*2.4;
        if (!temple) {
          part(stone,x,h/2-1,z,2.5,h,4.4);
          for (let j=0;j<9;j++)part(ink,x,h-1,z-2+j*.5,2.34,.085,.19);
          for(const k of [-1,1])part(bronze,x+1.23*k,h-1,z,.085,.12,4.42);
        }
      }
    }
  }
  for(const [mat,arr] of batches) {
    const instance=keep(new THREE.InstancedMesh(cube,mat,arr.length));
    instance.userData.finish = mat===bronze ? 'bronze' : temple ? 'stone' : 'shell';
    arr.forEach((m,i)=>instance.setMatrixAt(i,m));root.add(instance);
  }
  const drum=keep(new THREE.CylinderGeometry(.58,.73,.36,12));
  for (const [id,c] of Object.entries(sys.data.controls)) {
    const {x,z}=c;
    const halo=mesh(ring,amber,x,.065,z,1.8,1,1.8);
    mesh(drum,bronze,x,.2,z);
    const cap=mesh(drum,ink,x,.45,z,.78,1,.78);
    if (c.action==='bell') {

      mesh(drum,jade,x,.93,z,1.16,.23,1.16);
      mesh(drum,ink,x,1.96,z,.86,.36,.86);
      mesh(drum,bronze,x,2.16,z,.42,.66,.42);
    } else {
      mesh(keep(new THREE.TorusGeometry(.62,.085,8,32).rotateX(Math.PI/2)),bronze,x,.84,z);
      for(let i=0;i<3;i++)mesh(cube,bronze,x,.84,z,1.24,.085,.082).rotation.y=Math.PI*i/3;
    }
    controls.push({id,c,halo,cap});
  }
  const updateDistrict=district(root,stage,keep,clock);
  shoreRelief(root,map,keep);
  const updateRuins=ruins(sys,{keep,mesh,root,clock,plane,art:temple&&court,station,waves});
  const finish=finishScenery(stage,root,keep);
  // Match the named sluice and drainage spaces; these planes have no relation to water collision or tide state.
  const reviewRoom=temple?'drain':'sluice', rr=map.rooms.find(r=>r.id===reviewRoom);
  const fall=reviewScenery(root,stage,rr?{key:'waterfall',room:reviewRoom,position:[rr.cx,1.28,rr.z0-.36],width:2.05,height:2.55,opacity:.56}:null);
  // Keep both finished variants. Returning to the raw jade/amber sources
  // every frame used to drop all surface detail on a completed seal.
  for(const c of controls) {
    c.inactive=c.cap.material; c.idleRing=c.halo.material;
    c.cap.material=c.halo.material=jade;
    c.cap.userData.finish='lens';
    finish(c.cap); finish(c.halo);
    c.active=c.cap.material; c.liveRing=c.halo.material;
    c.cap.material=c.inactive; c.halo.material=c.idleRing;
  }
  let mech;
  // Light hunter mech. Merge the shell, brass joints and lights once for
  // the whole district. Reuse their geometry across waves, within 3 draws.
  function hunter() {
    if(mech)return mech.clone();
    mech=new THREE.Group();
    const shell=[], joints=[], lamps=[];
    const plate=(list,x,y,z,w,h,d,tilt=0)=>list.push(cube.clone().scale(w,h,d).rotateZ(tilt).translate(x,y,z));
    plate(shell,0,1.06,0,1.04,.77,.78);
    plate(shell,0,1.57,.09,.73,.48,.68);
    plate(joints,0,1.74,.39,.8,.09,.25);
    plate(lamps,0,1.58,.443,.59,.13,.09);
    for(const sign of [-1,1]){
      plate(shell,.68*sign,1.27,0,.45,.44,.86,-sign*.27);
      plate(joints,.7*sign,.96,0,.26,.39,.38);
      plate(shell,.72*sign,.72,.12,.37,.44,.62,sign*.09);
      plate(joints,.31*sign,.52,0,.32,.54,.41,-sign*.14);
      plate(shell,.37*sign,.24,.07,.46,.4,.66);
      plate(lamps,.68*sign,1.34,.44,.27,.07,.06,-sign*.27);
    }
    for(const [plates,material,finishRole] of [[shell,stone,'shell'],[joints,bronze,'bronze'],[lamps,amber,'lens']]){
      const item=new THREE.Mesh(keep(mergeGeometries(plates)),material);
      item.userData.finish=finishRole;
      finish(item);
      mech.add(item);
    }
    return mech.clone();
  }
  let bossArt, xiangLoad, xiangDisposed=false;
  function loadXiangliu() {
    return xiangliuArt().then(data=>{
      if (!data || xiangDisposed) return null;
      // Share geometry and textures with the warm cache, never bones or tint.
      const model=clone(data.scene);
      const bounds=new THREE.Box3(), vertex=new THREE.Vector3();
      const materials=new Map(), skeletons=new Set();
      let skinned=false;
      // Rest-pose bounds must use updated bind/bone world transforms, not raw geometry bounds.
      model.updateMatrixWorld(true);
      model.traverse(o=>{
        if(!o.isMesh) return;
        const own=m=>{
          if(!materials.has(m)) materials.set(m,m.clone());
          return materials.get(m);
        };
        o.material=Array.isArray(o.material)?o.material.map(own):own(o.material);
        if(o.isSkinnedMesh) {
          skinned=true;
          o.skeleton.update();
          skeletons.add(o.skeleton);
          o.frustumCulled=false;
        }
        for(let i=0;i<o.geometry.attributes.position.count;i++){
          bounds.expandByPoint(o.getVertexPosition(i,vertex).applyMatrix4(o.matrixWorld));
        }
      });
      const size=bounds.getSize(new THREE.Vector3());
      const center=bounds.getCenter(new THREE.Vector3());
      const scale=4.35/size.y;
      const dispose=()=>{
        model.removeFromParent();
        for(const obj of [...materials.values(),...skeletons]) obj.dispose();
      };
      if(xiangDisposed || !skinned || !Number.isFinite(scale) || !Number.isFinite(size.x) || size.y<.01){
        dispose();
        return null;
      }
      model.name='MazeXiangliu3D';
      model.scale.setScalar(scale);
      model.position.set(-center.x*scale,.04-bounds.min.y*scale,-center.z*scale);
      model.visible=false;
      const motion=createXiangliuMotion(model);
      if(!motion){dispose();return null;}
      return {model,motion,dispose,tints:[...materials.values()].filter(m=>m.color).map(m=>[m,m.color.clone()])};
    });
  }
  if(temple) xiangLoad=loadXiangliu();
  const escort=sys.data.escort;
  let escortArt=null, disposed=false;
  if (escort) {
    const post=mesh(ring,jade,escort.x,.08,escort.z,2.6,1,2.6);
    const center=new THREE.Group();center.position.set(escort.x,0,escort.z);root.add(center);
    center.name='HailanEscortPoint';
    const meters=g.data.heroes.heroes.find(h=>h.id==='hailan')?.stats.height;
    void hailanMazeArt().then(data=>{
      if (disposed || g.stage!==stage) return;
      escortArt=mountHailanEscort(data,center,meters);
    });
    finish(post);
    post.name='EscortZone';
  }
  return {
    actor(f){
      if (f.id==='beast02') {
        f.bar.visible=false; // The dedicated HUD already tracks the boss.
        const art=bossArt={f,display:null,flashed:false,lastX:f.x,lastZ:f.z};
        if(stage.id==='2-2'){
          xiangLoad??=loadXiangliu();
          void xiangLoad.then(display=>{
            if(!display || xiangDisposed || bossArt!==art || f.dead || !f.mesh.parent) return;
            f.mesh.add(display.model);
            art.display=display;
          });
        }
      } else if(f.id==='enemy08'){
        f.mesh.add(hunter());
      }
    },
    update(dt){
      updateShutters();
      fall.update(dt);
      if(!g.reduceMotion) {clock.value+=dt; footsteps();}
      if(court?.image && slabs.length) {
        for(const slab of slabs)slab.visible=true;
        slabs.length=0;
      }
      escortArt?.mixer.update(g.reduceMotion ? dt*.45 : dt);
      shadows.update();
      updateRuins();
      updateDistrict();
      if(bossArt){
        const {f}=bossArt, h=g.party.active;
        const behind=Math.abs(f.x-h.x)<3.4 && h.z<f.z+.65 && h.z>f.z-7;
        const {display}=bossArt;
        if(display){
          const motion=Math.hypot(f.x-bossArt.lastX,f.z-bossArt.lastZ)/Math.max(.001,dt);
          bossArt.lastX=f.x;
          bossArt.lastZ=f.z;
          display.motion(f,dt,motion>.09+.002/Math.max(dt,.001),behind,g.reduceMotion);
          display.model.visible=!f.dead;
          const flashed=f.flash>0;
          if(bossArt.flashed!==flashed){
            bossArt.flashed=flashed;
            for(const [m,base] of display.tints) {
              m.color.copy(base);
              if(flashed) m.color.lerp(new THREE.Color(0xffc19f),.45);
            }
          }
        }
      }
      pools.forEach((p,i)=>{
        p.visible=sys.wet(i);
        if (temple && i===1) p.scale.z=sys.waterSpan(i);
      });
      holes.forEach(p=>p.visible=sys.wet(0));
      for(const group of buoys) {
        group.visible=sys.wet(0);
        group.position.y=.037*Math.sin(clock.value*3.42);
      }
      for(const {id,c,halo,cap,inactive,active,liveRing,idleRing} of controls) {
        if(!c) continue;
        const done=sys.steps[id]>=c.steps || stage.rooms[id].cleared;
        halo.material=done?liveRing:idleRing;
        cap.material=done?active:inactive;
        const r=done?1.1:1.76+.12*Math.cos(clock.value*3);
        halo.scale.set(r,1,r);
      }
    },
    dispose(){
      disposed=true;
      fall.dispose();
      escortArt?.dispose();
      xiangDisposed=true;
      if(xiangLoad) void xiangLoad.then(display=>display?.dispose());
      if (g.camRig.temple===stage) g.camRig.temple=null;
      root.removeFromParent();
      for(const obj of owned)obj.dispose();
    },
  };
}
