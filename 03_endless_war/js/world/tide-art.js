import { GLTFLoader as XiangliuLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { finishScenery } from './maze-surfaces.js';
import { district } from './district.js';
// Sunken district. The hulls, seams, shallow water and pressure plates use dungeon coordinates.
// Portrait tokens represent missing models until the four new rigs arrive.
import * as THREE from 'three';
import { t } from '../core/i18n.js';
import { hailanMazeArt, mountHailanEscort } from './stage11-art.js';
import { createXiangliuMotion } from './xiangliu-motion.js';
import { contactShadows } from './contact-shadows.js';
import { shutter } from './city-layer.js';
import { SCREEN } from '../combat/screen-light.js';

import { ruins } from './tide-ruins.js';
import { terrainMap } from './terrain-maps.js';
import { courtMaterial, makeCurrent, floorMaterial, medallion, water } from './tide-surface.js';

export function installTideArt(sys) {
  const stage=sys.s, {map,g}=stage, temple=!!sys.data.wells;
  if (temple) g.camRig.temple=stage;
  const root=new THREE.Group(), clock={value:0}, owned=new Set(), tokens=[];
  const keep=o=>{owned.add(o);return o;};
  const label=document.createElement('div');
  label.className='sea-preview'; label.textContent=t('sea.preview');
  g.root.querySelector('#party').append(label);
  const plane=keep(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const cube=keep(new THREE.BoxGeometry());
  const ring=keep(new THREE.RingGeometry(.93,1,64).rotateX(-Math.PI/2));
  const solid=hex=>keep(new THREE.MeshStandardMaterial({color:hex,roughness:.73,metalness:.22}));
  const glow=hex=>keep(new THREE.MeshBasicMaterial({color:hex,...SCREEN}));
  const bronze=solid(0xd39e56), stone=solid(temple?0x184847:0x283b50), ink=solid(0x0f2532);
  const jade=glow(0x6ffff0), amber=glow(0xffb94f);
  for (const l of stage.activeLocks) keep(shutter(stage.box.locks.get(l.i),['N','S'].includes(l.sideA)));
  const shadows=keep(contactShadows(stage,root));
  root.name='TidalDistrict'; g.scene.add(root);
  function mesh(geo,mat,x,y,z,w=1,h=1,d=1) {
    const o=new THREE.Mesh(geo,mat); o.scale.set(w,h,d); o.position.set(x,y,z);
    if (g.flags?.artReview && (geo===cube || geo.type==='CylinderGeometry') && mat===bronze) o.userData.finish='bronze';
    if (g.flags?.artReview && geo.type==='CylinderGeometry' && (mat===stone || mat===ink)) o.userData.finish='stone';
    root.add(o); return o;
  }
  const current=keep(makeCurrent());
  const waves=keep(terrainMap('_sea'));
  const ocean=keep(water(clock,current,waves,temple?0x073334:0x092749,1));
  const shallow=keep(water(clock,current,waves,0x098489,.43)), deep=keep(water(clock,current,waves,0x031427,.94));
  mesh(plane,ocean,55,-.8,80,220,1,280);
  const court=keep(terrainMap(temple?'22_tidal_court':'21_port'));
  const hydra=temple&&keep(terrainMap('22_xiangliu'));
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
    if (g.flags?.artReview) instance.userData.finish = mat===bronze ? 'bronze' : temple ? 'stone' : 'shell';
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
  const updateRuins=ruins(sys,{keep,mesh,root,clock,plane,art:temple&&court,station,waves});
  const finish=finishScenery(stage,root,keep);
  for(const control of controls) control.inactive=control.cap.material;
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
  function xiangMotion(model) {
    const bind=name=>{
      const bone=model.getObjectByName(name);
      return bone?.isBone ? [bone,bone.quaternion.clone()] : null;
    };
    const body=bind('body'), coil=bind('tail_coil');
    const heads=Array.from({length:9},(_,i)=>{
      const n=String(i+1).padStart(2,'0');
      return [bind('neck_'+n+'_02'),bind('neck_'+n+'_03'),bind('head_'+n)];
    });
    if(!body || !coil || heads.some(chain=>chain.some(b=>!b))) return null;
    const q=new THREE.Quaternion(), e=new THREE.Euler();
    const rotate=([b,rest],x,y,z)=>b.quaternion.copy(rest).multiply(q.setFromEuler(e.set(x,y,z)));
    const clamp=THREE.MathUtils.clamp, rad=THREE.MathUtils.degToRad;
    const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
    // The simulation supplies attack clocks. These angles just pose the verified rig.
    const apply=(f,clock,speed,reduced)=>{
      const attack=f.state==='chase'?null:f.atk?.id;
      const progress=f.state==='windup'?clamp(1-f.t/Math.max(.01,f.w),0,1):0;
      const recover=f.state==='recover'?1-clamp(f.t/(f.atk?.recover??.5),0,1):0;
      let drive=0,biteIndex=-1;
      const moving=attack?0:clamp(speed/2,0,1);
      const base=clock;
      if(attack==='xiangliu_headstrike' || attack==='xiangliu_wail' || attack==='xiangliu_bites'){
        if(f.state==='windup') drive=-.65*smooth(progress/.92);
        if(f.state==='recover') drive=(1-smooth(recover))*(attack==='xiangliu_wail'?.82:1);
        if(f.state==='multi'){
          const t=Math.max(0,-f.t), count=f.targets?.length??1;
          const elapsed=Math.max(1,count-(f.pending?.length??count));
          const impact=f.targets?.[elapsed-1]?.at??0;
          drive=(1-smooth((t-impact)/.22))*.9;
          if(attack==='xiangliu_bites') biteIndex=elapsed-1;
        }
      }
      const amplitude=reduced?.55:1;
      const wave=reduced?0:Math.sin(base);
      rotate(body,rad((.9+moving*1.3)*wave-2.1*drive)*amplitude,0,rad(moving*2.5*wave)*amplitude);
      rotate(coil,0,0,moving*.055*wave*amplitude);
      heads.forEach((chain,i)=>{
        const side=i===0?0:i<5?-1:1;
        const ripple=reduced?0:Math.sin(base-i*.54);
        let power=drive;
        if(attack==='xiangliu_headstrike') power*=i===0?1:i===1||i===5?.5:.2;
        if(attack==='xiangliu_bites' && biteIndex>=0){
          const active=[0,1,5,2,6][biteIndex%5];
          power*=i===active?1:i===0?.45:.17;
        }
        power*=amplitude;
        rotate(chain[0],rad(4.5*power+1.2*ripple),0,rad(side*(moving*1.1*ripple+2*power)));
        rotate(chain[1],rad(7*power+1.5*ripple),0,rad(side*(1.6*power)));
        rotate(chain[2],rad(10*power+1.8*ripple),rad(side*2.5*power),0);
      });
    };
    return {apply};
  }
  function loadXiangliu() {
    const url=new URL('../../assets/runtime/models/beast02.glb',import.meta.url);
    url.search=new URL(import.meta.url).search;
    return new XiangliuLoader().loadAsync(url.href).then(({scene:model})=>{
      const bounds=new THREE.Box3(), vertex=new THREE.Vector3();
      const materials=new Set(), textures=new Set(), geometries=new Set(), skeletons=new Set();
      let skinned=false;
      // Rest-pose bounds must use updated bind/bone world transforms, not raw geometry bounds.
      model.updateMatrixWorld(true);
      model.traverse(o=>{
        if(!o.isMesh) return;
        geometries.add(o.geometry);
        for(const m of [o.material].flat()){
          materials.add(m);
          for(const item of Object.values(m)) if(item?.isTexture) textures.add(item);
        }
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
        for(const obj of [...materials,...textures,...geometries,...skeletons]) obj.dispose();
      };
      if(xiangDisposed || !skinned || !Number.isFinite(scale) || !Number.isFinite(size.x) || size.y<.01){
        dispose();
        return null;
      }
      model.name='MazeXiangliu3D';
      model.scale.setScalar(scale);
      model.position.set(-center.x*scale,.04-bounds.min.y*scale,-center.z*scale);
      model.visible=false;
      const motion=g.flags?.artReview ? createXiangliuMotion(model) : xiangMotion(model);
      if(!motion){dispose();return null;}
      return {model,motion,dispose,tints:[...materials].filter(m=>m.color).map(m=>[m,m.color.clone()])};
    }).catch(()=>null); // Optional visual: the original sprite remains on an unavailable GLB.
  }
  const sprites=new Map();
  function token(obj,file,size,height) {
    if(!sprites.has(file)){
      const tex=keep(new THREE.TextureLoader().load('assets/runtime/'+file+'?v='+globalThis.EW.VERSION));
      tex.colorSpace=THREE.SRGBColorSpace;
      sprites.set(file,keep(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false})));
    }
    const spr=new THREE.Sprite(sprites.get(file));
    spr.scale.set(size,size,1);spr.position.y=height;
    obj.add(spr);tokens.push(spr);
    return spr;
  }
  const placeholders=[];
  for (const h of g.party.heroes) if (['yueli','hailan'].includes(h.id)) {
    // Preserve the 2:3 silhouette if the skeletal model hasn't arrived.
    const portrait=g.flags?.artReview
      ? token(h.mesh,'portraits/portrait_'+h.id+'_neutral.webp',2.88,1.39)
      : token(h.mesh,'portraits/avatar_'+h.id+'.webp',1.85,1.18);
    if (g.flags?.artReview) {
      portrait.scale.x*=2/3;
      // Fade the open lower edge into a small projected light at the feet.
      portrait.material.onBeforeCompile=shader=>{
        shader.uniforms.sigil={value:new THREE.Color(h.id==='yueli'?0xffdd87:0x54eeff)};
        shader.fragmentShader='uniform vec3 sigil;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          float d = length((vMapUv - vec2(.5,.096))*vec2(1.,5.6));
          float halo = (1.-smoothstep(.0,.052,abs(d-.41))) + .26*(1.-smoothstep(.2,.49,d));
          diffuseColor.a *= smoothstep(.025,.21,vMapUv.y);
          diffuseColor.rgb = mix(diffuseColor.rgb,sigil,clamp(halo+.5*(1.-smoothstep(.09,.20,vMapUv.y)),0.,1.));
          diffuseColor.a=max(diffuseColor.a,halo);
        `);
      };
    }
    placeholders.push({hero:h,portrait});
  }
  const escort=sys.data.escort;
  let escortArt=null, disposed=false;
  if (escort) {
    const post=mesh(ring,jade,escort.x,.08,escort.z,2.6,1,2.6);
    const center=new THREE.Group();center.position.set(escort.x,0,escort.z);root.add(center);
    center.name='HailanEscortPoint';
    const escortIcon=token(center,'portraits/avatar_hailan.webp',1.65,1.1);
    const meters=g.data.heroes.heroes.find(h=>h.id==='hailan')?.stats.height;
    void hailanMazeArt().then(data=>{
      if (disposed || g.stage!==stage) return;
      escortArt=mountHailanEscort(data,center,meters,g.flags?.artReview);
      escortIcon.visible=!escortArt;
    });
    post.name='EscortZone';
  }
  return {
    actor(f){
      if (f.id==='beast02') {
        const image=new THREE.Sprite(keep(new THREE.SpriteMaterial({map:hydra,transparent:true,depthWrite:false,alphaTest:.02})));
        image.center.set(.5,.18);
        image.scale.setScalar(6.5);
        image.position.y=1.33;
        f.mesh.add(image); tokens.push(image);
        f.bar.visible=false; // The dedicated HUD already tracks the boss.
        const art=bossArt={f,image,display:null,quiet:0,flashed:false,lastX:f.x,lastZ:f.z,motionTime:0,velocity:0};
        if(stage.id==='2-2'){
          xiangLoad??=loadXiangliu();
          void xiangLoad.then(display=>{
            if(!display || xiangDisposed || bossArt!==art || f.dead || !f.mesh.parent) return;
            f.mesh.add(display.model);
            art.display=display;
          });
        }
      } else if(f.id==='enemy08'){
        if(finish){f.mesh.add(hunter());return;}
        const head=new THREE.Mesh(cube,stone); head.scale.set(1.2,1.35,.93);head.position.y=1;
        const eye=new THREE.Mesh(cube,amber);eye.scale.set(.75,.2,.2);eye.position.set(0,1.32,.49);
        f.mesh.add(head,eye);
      }
    },
    update(dt){
      if(!g.reduceMotion) {clock.value+=dt; footsteps();}
      if(court?.image && slabs.length) {
        for(const slab of slabs)slab.visible=true;
        slabs.length=0;
      }
      // Never draw a portrait on top of a loaded character, including on retry.
      for(const {hero,portrait} of placeholders) portrait.visible=!hero.mesh.userData.artHero?.model.visible;
      escortArt?.mixer.update(g.flags?.artReview && g.reduceMotion ? dt*.45 : dt);
      shadows.update();
      updateRuins();
      updateDistrict();
      if(bossArt){
        const {f,image}=bossArt, h=g.party.active;
        const behind=Math.abs(f.x-h.x)<3.4 && h.z<f.z+.65 && h.z>f.z-7;
        const {display}=bossArt;
        if(display){
          const motion=Math.hypot(f.x-bossArt.lastX,f.z-bossArt.lastZ)/Math.max(.001,dt);
          bossArt.lastX=f.x;
          bossArt.lastZ=f.z;
          if(g.flags?.artReview){
            display.motion(f,dt,motion>.09+.002/Math.max(dt,.001),behind,g.reduceMotion);
            display.model.visible=!f.dead;
          }else{
            bossArt.velocity=THREE.MathUtils.lerp(bossArt.velocity,Math.min(3,motion),1-Math.exp(-11*dt));
            // The nine-crown rig does not represent the earlier appearance, or obstructed/unknown states.
            // Tail still uses the original illustration: its live cone does not follow the authored rear-facing flag.
            const supported=['xiangliu_headstrike','xiangliu_bites','xiangliu_wail'].includes(f.atk?.id);
            const fighting=['windup','multi','recover'].includes(f.state)&&supported;
            const safe=f.phase===2 && (f.state==='chase'||fighting) && !f.down && !f.dead && !behind;
            bossArt.quiet=safe?bossArt.quiet+dt:0;
            display.model.visible=bossArt.quiet>=.24;
            if(display.model.visible){
              const cadence=f.state==='chase'?THREE.MathUtils.clamp(bossArt.velocity/2,0,1):0;
              bossArt.motionTime=(bossArt.motionTime+dt*(2.05+3.25*cadence))%(Math.PI*2);
              display.motion.apply(f,bossArt.motionTime,bossArt.velocity,g.reduceMotion);
            }
          }
          image.visible=!display.model.visible;
          const flashed=f.flash>0;
          if(bossArt.flashed!==flashed){
            bossArt.flashed=flashed;
            for(const [m,base] of display.tints) {
              m.color.copy(base);
              if(flashed) m.color.lerp(new THREE.Color(0xffc19f),.45);
            }
          }
        }
        image.material.opacity=behind?.38:1;
        image.material.color.setHex(f.flash>0?0xffc19f:0xffffff);
        image.material.rotation=f.down?-.24:0;
        image.scale.setScalar(f.down?4.2:6.5);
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
      for(const {id,c,halo,cap,inactive} of controls) {
        if(!c) continue;
        const done=sys.steps[id]>=c.steps || stage.rooms[id].cleared;
        halo.material=done?jade:amber;
        cap.material=done?jade:inactive;
        const r=done?1.1:1.76+.12*Math.cos(clock.value*3);
        halo.scale.set(r,1,r);
      }
    },
    dispose(){
      disposed=true;
      escortArt?.dispose();
      xiangDisposed=true;
      if(xiangLoad) void xiangLoad.then(display=>display?.dispose());
      if (g.camRig.temple===stage) g.camRig.temple=null;
      label.remove();
      for(const spr of tokens) spr.removeFromParent();
      root.removeFromParent();
      for(const obj of owned)obj.dispose();
    },
  };
}
