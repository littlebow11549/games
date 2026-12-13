// Playable blockout. The hulls, seams, shallow water and pressure plates use dungeon coordinates.
// Portrait tokens represent missing models until the four new rigs arrive.
import * as THREE from 'three';
import { t } from '../core/i18n.js';
import { contactShadows } from './contact-shadows.js';
import { shutter } from './city-layer.js';
import { SCREEN } from '../combat/screen-light.js';

function water(clock,color,depth) {
  return new THREE.ShaderMaterial({
    uniforms:{time:clock,tint:{value:new THREE.Color(color)},depth:{value:depth}},
    transparent:depth<1, depthWrite:depth===1,
    vertexShader:`varying vec2 uvWorld;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      uvWorld=p.xz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader:`varying vec2 uvWorld;
    uniform float time,depth; uniform vec3 tint;
    void main(){
      vec2 p=uvWorld*vec2(1.8,4.1);
      float t=time*.65;
      for(int i=1;i<5;++i){
        float j=float(i);
        p+=vec2(sin(p.y*.9+t)/j,cos(p.x-t)/j);
      }
      float ripple=sin(p.x*.8-t)+cos(p.y+t)+sin((p.x+p.y)*.61);
      float foam=pow(clamp(1.-abs(ripple)*.84,0.,1.),7.);
      vec3 c=tint*(.94+.21*ripple)+vec3(.31,.75,.78)*foam*(1.03-depth*.83);
      gl_FragColor=vec4(c,depth);
      #include <colorspace_fragment>
    }`,
  });
}

function paving(temple) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  let seed=63;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  ctx.fillStyle='#081b25'; ctx.fillRect(0,0,512,512);
  const w=temple?128:256,h=temple?128:64;
  for(let y=0;y<512;y+=h) for(let x=0;x<512;x+=w) {
    ctx.fillStyle=temple?'#356461':'#425465'; ctx.fillRect(x+1,y+1,w-2,h-2);
    ctx.fillStyle='rgba(5,17,28,'+rand()*.32+')'; ctx.fillRect(x,y,w,h);
    ctx.strokeStyle='#a0d5d553'; ctx.strokeRect(x+2,y+2,w-7,h-7);
    for (let i=0;i<4;i++) {
      ctx.fillStyle=temple?'#bb995a':'#1e2935';
      ctx.fillRect(x+(i%2?w-12:7),y+(i<2?7:h-12),5,5);
    }
    if (temple) {
      ctx.save(); ctx.translate(x+64,y+64); ctx.rotate(Math.PI/4);
      ctx.strokeStyle='#b5b78645'; ctx.strokeRect(-33,-33,66,66);ctx.strokeRect(-26,-26,52,52);ctx.restore();
    } else {
      ctx.fillStyle='#b7c7cd36';
      for (let i=0;i<10;i++) ctx.fillRect(x+86+i*9,y+26,4,12);
    }
  }
  for(let i=0;i<19000;i++) {
    ctx.fillStyle=rand()>.5?'#04131624':'#dfefef12';ctx.fillRect(rand()*512,rand()*512,rand()*7,rand()*4);
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace; tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  return tex;
}

export function installTideArt(sys) {
  const stage=sys.s, {map,g}=stage, temple=!!sys.data.wells;
  const root=new THREE.Group(), clock={value:0}, owned=new Set(), tokens=[];
  const keep=o=>{owned.add(o);return o;};
  const label=document.createElement('div');
  label.className='sea-preview'; label.textContent=t('sea.preview');
  if (g.evaluating) g.root.querySelector('#party').append(label);
  const plane=keep(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const cube=keep(new THREE.BoxGeometry());
  const ring=keep(new THREE.RingGeometry(.93,1,64).rotateX(-Math.PI/2));
  const solid=hex=>keep(new THREE.MeshStandardMaterial({color:hex,roughness:.73,metalness:.22}));
  const glow=hex=>keep(new THREE.MeshBasicMaterial({color:hex,...SCREEN}));
  const bronze=solid(0xd39e56), stone=solid(temple?0x184847:0x283b50), ink=solid(0x0f2532);
  const jade=glow(0x6ffff0), amber=glow(0xffb94f);
  for (const l of stage.activeLocks) keep(shutter(stage.box.locks.get(l.i),['N','S'].includes(l.sideA)));
  const shadows=keep(contactShadows(stage,root));
  root.name='TidePreview'; g.scene.add(root);
  function mesh(geo,mat,x,y,z,w=1,h=1,d=1) {
    const o=new THREE.Mesh(geo,mat); o.scale.set(w,h,d); o.position.set(x,y,z);
    root.add(o); return o;
  }
  const ocean=keep(water(clock,temple?0x073334:0x092749,1));
  const shallow=keep(water(clock,0x0a979f,.58)), deep=keep(water(clock,0x08142e,.96));
  mesh(plane,ocean,55,-.8,80,220,1,280);
  const deck=keep(new THREE.MeshStandardMaterial({map:keep(paving(temple)),roughness:.63}));
  // One floor batch, continuous UVs across corridor joins.
  const pos=[],uv=[],indices=[];
  for (const {x0,z0,x1,z1} of map.walk) {
    const i=pos.length/3;
    for (const [x,z] of [[x0,z0],[x0,z1],[x1,z1],[x1,z0]]) {pos.push(x,0,z);uv.push(x/7,z/7);}
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const geo=keep(new THREE.BufferGeometry());
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  mesh(geo,deck,0,0,0).receiveShadow=true;
  const batches=new Map();
  function part(mat,x,y,z,w,h,d,angle=0) {
    if (!batches.has(mat)) batches.set(mat,[]);
    batches.get(mat).push(new THREE.Matrix4().makeRotationY(angle).scale(new THREE.Vector3(w,h,d)).setPosition(x,y,z));
  }
  for(const w of map.walls) {
    const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2,a=w.x1-w.x0,b=w.z1-w.z0;
    part(stone,x,-.12,z,a,1.4,b);part(bronze,x,.6,z,a,.065,b);
    const n=Math.max(1,Math.ceil(Math.max(a,b)/4.4));
    for(let i=0;i<n;i++){
      const k=(i+.5)/n-.5,u=x+(a>b?a*k:0),v=z+(a>b?0:b*k);
      const top=temple?1.86:1.1;
      part(ink,u,top/2,v,.6,top,.6);part(bronze,u,top,v,.74,.13,.74);
      part(temple?jade:amber,u,top+.19,v,.38,.25,.38);
      if (temple) part(bronze,u,.83,v,.66,.14,.66);
    }
  }
  for (const l of map.links) for (const seg of l.segs) {
    const x=(seg.x0+seg.x1)/2,z=(seg.z0+seg.z1)/2,w=seg.x1-seg.x0,d=seg.z1-seg.z0;
    for(const side of [-1,1]){
      const u=x+(w>d?0:side*(w/2-.14)),v=z+(w>d?side*(d/2-.14):0);
      part(bronze,u,.008,v,w>d?w:.19,.014,w>d?.19:d);
      part(jade,u,.02,v,w>d?w*.64:.05,.01,w>d?.05:d*.64);
    }
  }
  for (const r of map.rooms) {
    const size=Math.min(r.w,r.h)*.26;
    mesh(ring,bronze,r.cx,.018,r.cz,size,1,size);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      part(i%6?bronze:jade,r.cx+Math.sin(a)*size,.035,r.cz+Math.cos(a)*size,.08,.03,i%6?.33:.82,a);
    }
  }
  const pool=(a,mat,y)=>mesh(plane,mat,(a[0]+a[2])/2,y,(a[1]+a[3])/2,a[2]-a[0],1,a[3]-a[1]);
  const pools=sys.data.water.map(a=>pool(a,shallow,.029));
  const holes=sys.data.deep.map(a=>pool(a,deep,.039));
  const controls=[];
  // Port cargo and temple buttresses are outside the playable hull and door gaps.
  for (const r of map.rooms) {
    for (const side of [-1,1]) {
      const x=side<0?r.x0-2:r.x1+2;
      for (let z=r.z0+1.5;z<r.z1-1;z+=5) {
        if (map.walk.some(q=>x>=q.x0-1.6 && x<=q.x1+1.6 && z>=q.z0-2.3 && z<=q.z1+2.3)) continue;
        const h=1.5+Math.abs(Math.sin(x+z))*2.4;
        if (temple) {
          part(stone,x,h/2-1,z,1.2,h+2,1.2,.785);
          for(const y of [.1,h-.6,h])part(bronze,x,y,z,1.6,.14,1.6,.785);
          part(jade,x,h+.25,z,.5,.5,.5,.785);
        } else {
          part(stone,x,h/2-1,z,2.5,h,4.4);
          for (let j=0;j<9;j++)part(ink,x,h-1,z-2+j*.5,2.34,.085,.19);
          for(const k of [-1,1])part(bronze,x+1.23*k,h-1,z,.085,.12,4.42);
        }
      }
    }
  }
  for(const [mat,arr] of batches) {
    const instance=keep(new THREE.InstancedMesh(cube,mat,arr.length));
    arr.forEach((m,i)=>instance.setMatrixAt(i,m));root.add(instance);
  }
  const drum=keep(new THREE.CylinderGeometry(.58,.73,.36,12));
  for (const [id,c] of Object.entries(sys.data.controls)) {
    const {x,z}=c;
    const halo=mesh(ring,amber,x,.065,z,1.8,1,1.8);
    mesh(drum,bronze,x,.2,z);
    const cap=mesh(drum,ink,x,.45,z,.78,1,.78);
    if (c.action==='bell') {
      mesh(keep(new THREE.CylinderGeometry(.48,.84,1.3,16)),bronze,x,1.35,z);
      mesh(drum,jade,x,.93,z,1.16,.23,1.16);
      mesh(drum,ink,x,1.96,z,.86,.36,.86);
      mesh(drum,bronze,x,2.16,z,.42,.66,.42);
    } else {
      mesh(keep(new THREE.TorusGeometry(.62,.085,8,32).rotateX(Math.PI/2)),bronze,x,.84,z);
      for(let i=0;i<3;i++)mesh(cube,bronze,x,.84,z,1.24,.085,.082).rotation.y=Math.PI*i/3;
    }
    controls.push({id,c,halo,cap});
  }
  for(const p of sys.wells){
    mesh(drum,ink,p.x,-.12,p.z,2,1,2);mesh(ring,jade,p.x,.08,p.z,1.14,1,1.14);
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
    if (file.includes('xiangliu')) spr.material.opacity=.82;
  }
  for (const h of g.party.heroes) if (['yueli','hailan'].includes(h.id))
    token(h.mesh,'portraits/avatar_'+h.id+'.webp',1.85,1.18);
  const escort=sys.data.escort;
  if (escort) {
    const post=mesh(ring,jade,escort.x,.08,escort.z,2.6,1,2.6);
    const center=new THREE.Group();center.position.set(escort.x,0,escort.z);root.add(center);
    token(center,'portraits/avatar_hailan.webp',1.65,1.1);
    post.name='EscortZone';
  }
  return {
    actor(f){
      if (f.id==='beast02') {
        token(f.mesh,'icons/icon_soul_xiangliu.png',3.1,2.75);
        f.bar.position.y=4.8;
      } else if(f.id==='enemy08'){
        const head=new THREE.Mesh(cube,stone); head.scale.set(1.2,1.35,.93);head.position.y=1;
        const eye=new THREE.Mesh(cube,amber);eye.scale.set(.75,.2,.2);eye.position.set(0,1.32,.49);
        f.mesh.add(head,eye);
      }
    },
    update(dt){
      if(!g.reduceMotion)clock.value+=dt;
      shadows.update();
      pools.forEach((p,i)=>{
        p.visible=sys.wet(i);
        if (temple && i===1) p.scale.z=(sys.data.water[i][3]-sys.data.water[i][1])*(1-(sys.steps.tidehall??0)/3);
      });
      holes.forEach(p=>p.visible=sys.wet(0));
      for(const {id,c,halo,cap} of controls) {
        if(!c) continue;
        const done=sys.steps[id]>=c.steps || stage.rooms[id].cleared;
        halo.material=done?jade:amber;
        cap.material=done?jade:ink;
        const r=done?1.1:1.76+.12*Math.cos(clock.value*3);
        halo.scale.set(r,1,r);
      }
    },
    dispose(){
      label.remove();
      for(const spr of tokens) spr.removeFromParent();
      root.removeFromParent();
      for(const obj of owned)obj.dispose();
    },
  };
}
