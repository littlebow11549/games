// 1-1 rebuilt for an eye-level camera. The walkable outline, rooms and encounters are the
// ones the original stage uses; only what stands around them is new.
import * as T from '../../vendor/three/three.module.min.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from '../../vendor/three/addons/utils/BufferGeometryUtils.js';
import {campusLayout,mapPoint,routeRings,bellBase} from '../stage-art/campus-route-layout.js?v=20261225nv';
import {makeCampusEncounters} from '../stage-art/campus-route-scene.js?v=20261225nv';
import {dressFx,fxSamples} from './campus-fx.js?v=20261225nv';
import {shared,resetShared,SUN,propMaterial,groundMaterial,waterMaterial,skyMaterial} from './campus-material.js?v=20261225nv';

const base=new URL('../../assets/runtime/stage-art/campus-view/',import.meta.url);
const url=f=>new URL(f,base).href;
const PI=Math.PI;
function rng(s){return()=>(s=(s*1664525+1013904223)>>>0)/4294967296;}

// ---- placement ------------------------------------------------------------
// [x, z, yaw, scale]; props face +z at yaw 0.
const WINGS=[[-17.7,-46.6,PI/2],[17.7,-46.6,-PI/2],[-16.4,-62.8,0],[16.4,-62.8,0],[-13.9,-28.4,0],[13.9,-28.4,0]];
const LOCKERS=[[13.2,-11.35,0],[15.4,-11.35,0],[24.6,-11.35,0],[-13.0,-23.4,0],[-15.2,-23.4,0],[-12.7,-40.6,PI/2],[12.7,-52.8,-PI/2]];
const LAMPS=[[-3.0,43.5],[3.0,36],[-3.0,34],[8.9,24.4],[-9.6,21.5],[-19.5,12.5],[17.0,9.5],[-12.4,-8.5],[11.6,-4.2],[-9.2,-20.5],[9.2,-20.5],[-12.1,-49.2],[12.1,-43.6]];
const CHERRIES=[[6.2,6.6,1.25],[-7.4,42.5,1.0],[8.2,45.2,1.1],[-9.5,33.5,.85],[11.5,31.5,1.05],[-24.5,20.5,1.0],[-23.8,2.0,.95],[17.2,19.6,.8],[-17.2,-16.5,.9],[19.0,-18.0,.95],[-27.5,-13,1.1],[29,30,1.2],[-29.5,37,1.15],[-13.0,52.5,1.0],[14,55,1.1]];
const GREENS=[[-33,8,1.2],[-34,24,1.1],[34,-2,1.15],[33.5,17,1.0],[26,41,1.25],[-22,46,1.2],[35,-20,1.2],[-34,-26,1.25],[-31,-42,1.1],[31,-42,1.15],[-9,3.2,.62],[28,-27,1.0],[-27,-60,1.1],[27,-61,1.15],[20,50,1.05],[-33,52,1.2],[-6,63,1.2],[6,62,1.1]];
const PLANTERS=[[-9.7,-37.1,0],[9.7,-37.1,0],[-13.3,-46.6,PI/2],[13.3,-46.6,-PI/2],[-6.9,-57.0,0],[6.9,-57.0,0]];
const BENCHES=[[-12.9,-12.2,PI/2],[16.9,3.5,-2.2],[-20.5,9.0,PI/2]];
const STREAM=[[355,540],[300,566],[243,600],[165,660],[125,730],[104,800],[118,880],[160,950],[196,1020],[212,1100],[196,1185],[150,1260],[110,1330],[90,1420]];
// Solid volumes the camera must not enter: [x0,z0,x1,z1,top].
const BLOCKS=WINGS.map(([x,z,r])=>r?[x-3.9,z-8.7,x+3.9,z+8.7,11]:[x-8.7,z-3.9,x+8.7,z+3.9,11]);
BLOCKS.push([21.2,1.0,29.2,16.8,7],[-6.9,-65,6.9,-58.7,25]);
const GREENHOUSE=[25.2,9.0,0];
const TOWER_Z=-61.6;
const PLAZAS=[new T.Vector4(-.2,24.2,7.3,1.0),new T.Vector4(-.1,-11.6,9.9,1.32)];

// ---- small geometry helpers -------------------------------------------------
const area=ring=>ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p.x*q.y-q.x*p.y;},0)/2;
const inRing=(x,z,ring)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.y>z)!==(b.y>z)&&x<(b.x-a.x)*(z-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;};
const edgeDistance=(x,z)=>{let best=1e9;for(const ring of routeRings)for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.y)*dy)/l));best=Math.min(best,Math.hypot(x-a.x-t*dx,z-a.y-t*dy));}return best;};
const onPath=(x,z)=>inRing(x,z,routeRings[0])&&!inRing(x,z,routeRings[1]);
const streamLine=STREAM.map(([x,y])=>{const p=mapPoint(x,y);return new T.Vector2(p.x,p.z);});
const streamDistance=(x,z)=>{let b=1e9;for(let i=1;i<streamLine.length;i++){const a=streamLine[i-1],q=streamLine[i],dx=q.x-a.x,dy=q.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.y)*dy)/(dx*dx+dy*dy)));b=Math.min(b,Math.hypot(x-a.x-t*dx,z-a.y-t*dy));}return b;};
// Outward from the walkable side, for either ring.
function normals(ring,away){
  const sign=(area(ring)>0?1:-1)*away,n=ring.length;
  return ring.map((p,i)=>{const a=ring[(i+n-1)%n],b=ring[(i+1)%n],e=new T.Vector2(p.y-a.y,a.x-p.x).normalize(),f=new T.Vector2(b.y-p.y,p.x-b.x).normalize(),m=e.add(f).normalize();const k=1/Math.max(.55,Math.abs(m.dot(f)));return m.multiplyScalar(sign*Math.min(1.5,k));});
}
function strip(ring,away,rows){
  // rows: [offset, height, v]; consecutive rows make one band along the ring
  const N=normals(ring,away),pos=[],nor=[],uv=[],idx=[];const flip=(area(ring)>0)===(away>0);
  for(let r=1;r<rows.length;r++){
    const [o0,h0,v0]=rows[r-1],[o1,h1,v1]=rows[r];let u=0;const start=pos.length/3;
    const slope=new T.Vector2(o1-o0,h1-h0).normalize();
    for(let i=0;i<=ring.length;i++){
      const p=ring[i%ring.length],n=N[i%ring.length];
      if(i)u+=p.distanceTo?p.distanceTo(ring[i-1]):Math.hypot(p.x-ring[i-1].x,p.y-ring[i-1].y);
      pos.push(p.x+n.x*o0,h0,p.y+n.y*o0,p.x+n.x*o1,h1,p.y+n.y*o1);uv.push(u/3.4,v0,u/3.4,v1);
      const nn=new T.Vector3(-n.x*slope.y,slope.x,-n.y*slope.y).normalize();for(let k=0;k<2;k++)nor.push(nn.x,nn.y,nn.z);
      if(i<ring.length){const a=start+i*2;flip?idx.push(a,a+2,a+1,a+1,a+2,a+3):idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
}
const dark=g=>{g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*4),4));return g;};
const shapeOf=(ring,holes=[])=>{const s=new T.Shape(ring.map(p=>new T.Vector2(p.x,-p.y)));s.holes=holes.map(h=>new T.Path(h.map(p=>new T.Vector2(p.x,-p.y))));const g=new T.ShapeGeometry(s);g.rotateX(-PI/2);return dark(g);};
function ribbon(line,width,y){
  const c=new T.CatmullRomCurve3(line.map(p=>new T.Vector3(p.x,y,p.y))),pts=c.getPoints(80),pos=[],uv=[],idx=[];let u=0;
  pts.forEach((p,i)=>{const t=c.getTangent(i/80),n=new T.Vector3(-t.z,0,t.x);if(i)u+=p.distanceTo(pts[i-1]);for(const s of[-1,1]){pos.push(p.x+n.x*width*s,y,p.z+n.z*width*s);uv.push(s*.5+.5,u/1.6);}if(i<80){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return dark(g);
}

// ---- foliage ----------------------------------------------------------------
const CELL={blossom:[0,0],leaf:[1,0],white:[2,0],pink:[0,1],grass:[1,1],wist:[2,1]};
function cards(list){
  // list: {at:Vector3, n:Vector3, size, cell, roll, sway, occ}
  const pos=[],nor=[],uv=[],corner=[],card=[],idx=[];
  for(const c of list){
    const [cx,cy]=CELL[c.cell],k=pos.length/3,co=Math.cos(c.roll||0),si=Math.sin(c.roll||0);
    for(const [x,y] of[[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(c.at.x,c.at.y,c.at.z);nor.push(c.n.x,c.n.y,c.n.z);corner.push(x*co-y*si,x*si+y*co);card.push(c.size,c.sway??.12,c.occ??1);
      uv.push((cx+(x*.5+.5)*.988+.006)/3,1-(cy+(.5-y*.5)*.988+.006)/2);
    }
    idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  const g=new T.BufferGeometry();
  for(const [n,a,s] of[['position',pos,3],['normal',nor,3],['uv',uv,2],['corner',corner,2],['card',card,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,s));
  g.setIndex(idx);return g;
}
function canopy(seed,cell,blobs,perBlob,size){
  const r=rng(seed),list=[];
  for(const [x,y,z,R] of blobs)for(let i=0;i<perBlob;i++){
    const t=(i+.5)/perBlob,ph=Math.acos(1-1.75*t),a=i*2.39996+r()*.5,n=new T.Vector3(Math.sin(ph)*Math.cos(a),Math.cos(ph),Math.sin(ph)*Math.sin(a));
    const at=new T.Vector3(x,y,z).addScaledVector(n,R*(.72+r()*.3)),out=at.clone().sub(new T.Vector3(0,blobs[0][1]-1.4,0)).normalize().lerp(n,.55).normalize();
    list.push({at,n:out,size:size*(.8+r()*.45),cell,roll:r()*6.28,sway:.10+r()*.10,occ:Math.max(.12,Math.min(1,.42+.62*n.y+r()*.12))});
  }
  return cards(list);
}
function trunk(limbs){
  // limbs: arrays of [x,y,z,r]
  const parts=limbs.map(l=>{
    const pos=[],uv=[],idx=[],S=7;let v=0;
    l.forEach(([x,y,z,r],i)=>{if(i)v+=Math.hypot(x-l[i-1][0],y-l[i-1][1],z-l[i-1][2]);for(let k=0;k<=S;k++){const a=k/S*2*PI,w=r*(1+.16*Math.sin(a*3+i*1.7));pos.push(x+Math.cos(a)*w,y,z+Math.sin(a)*w);uv.push(k/S,v*.35);}
      if(i<l.length-1)for(let k=0;k<S;k++){const q=i*(S+1)+k;idx.push(q,q+S+1,q+1,q+1,q+S+1,q+S+2);}});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return dark(g);
  });
  return mergeGeometries(parts);
}
function barkTexture(){
  const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d'),r=rng(77);
  g.fillStyle='#8a5a4a';g.fillRect(0,0,128,256);
  for(let i=0;i<260;i++){const x=r()*128,y=r()*256,h=14+r()*50;g.strokeStyle=['#6b4039','#a5705a','#543230','#bd8a6c'][i%4];g.globalAlpha=.55;g.lineWidth=1+r()*3;for(const dx of[-128,0,128]){g.beginPath();g.moveTo(x+dx,y);g.quadraticCurveTo(x+dx+r()*10-5,y+h/2,x+dx+r()*4-2,y+h);g.stroke();}}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}

// Contact shade and wear: R darkens, B is broad colour drift.
const AREA={x0:-40,z0:-72,w:80,d:134};
function soilTexture(){
  const W=640,H=1072,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:false}),k=W/AREA.w,X=x=>(x-AREA.x0)*k,Z=z=>(z-AREA.z0)*k,r=rng(5);
  g.fillStyle='#ffff80';g.fillRect(0,0,W,H);
  g.globalAlpha=.10;for(let i=0;i<420;i++){const x=r()*W,y=r()*H,R=10+r()*46,q=g.createRadialGradient(x,y,0,x,y,R);const v=i%2?'#ffffff':'#ffff00';q.addColorStop(0,v);q.addColorStop(1,v+'00');g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R);}
  g.globalCompositeOperation='multiply';g.lineJoin='round';
  for(const ring of routeRings)for(const [w,a] of[[1.9,.16],[1.1,.20],[.55,.30]]){g.globalAlpha=a;g.strokeStyle='#00ffff';g.lineWidth=w*k;g.beginPath();ring.forEach((p,i)=>g[i?'lineTo':'moveTo'](X(p.x),Z(p.y)));g.closePath();g.stroke();}
  const spot=(x,z,R,a)=>{const q=g.createRadialGradient(X(x),Z(z),0,X(x),Z(z),R*k);q.addColorStop(0,`rgba(0,255,255,${a})`);q.addColorStop(.55,`rgba(0,255,255,${a*.55})`);q.addColorStop(1,'rgba(0,255,255,0)');g.globalAlpha=1;g.fillStyle=q;g.fillRect(X(x-R),Z(z-R),2*R*k,2*R*k);};
  for(const [x,z] of LAMPS)spot(x,z,.9,.6);for(const [x,z,s] of CHERRIES)spot(x,z,2.6*s,.6);for(const [x,z,s] of GREENS)spot(x,z,2.4*s,.55);spot(bellBase.x,bellBase.z,1.6,.6);
  g.globalAlpha=.55;g.filter='blur(6px)';g.fillStyle='#00ffff';for(const [x0,z0,x1,z1] of BLOCKS)g.fillRect(X(x0),Z(z0),(x1-x0)*k,(z1-z0)*k);
  g.filter='blur(3px)';for(const [x,z] of LOCKERS)g.fillRect(X(x-1.2),Z(z-.6),2.4*k,1.2*k);g.filter='none';
  const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t;
}

export async function prepareCampusView({renderer,quality}){
  const tl=new T.TextureLoader(),gl=new GLTFLoader();
  const tex=async(f,rep=true)=>{const t=await tl.loadAsync(url(f));t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;};
  const [horizon,foliage,paver,checker,grass,tower,wing,green,kit]=await Promise.all([
    tex('horizon.webp'),tex('foliage.webp',false),tex('ground_paver.webp'),tex('ground_checker.webp'),tex('ground_grass.webp'),
    ...['campus_clock_tower.glb','campus_wing.glb','campus_greenhouse.glb','campus_kit.glb'].map(f=>gl.loadAsync(url(f)))]);
  let used=false;
  return {meta:campusLayout(),get available(){return !used;},dress(scene,sun,camera,hero,fx){used=true;return dress({scene,sun,camera,hero,fx,renderer,quality,horizon,foliage,paver,checker,grass,tower,wing,green,kit});}};
}

function dress({scene,sun,camera,hero,fx,renderer,quality,horizon,foliage,paver,checker,grass,tower,wing,green,kit}){
  resetShared();
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  shared.wind.value=calm?.25:1;
  const root=new T.Group();root.name='1-1 | Campus at eye level';
  const fixed=new T.Group();root.add(fixed);
  const own=[horizon,foliage,paver,checker,grass],keep=o=>(own.push(o),o);
  const hidden=sun.parent.children.filter(o=>o.visible&&!o.isLight&&o!==sun.target);hidden.forEach(o=>o.visible=false);
  const before={background:scene.background,fog:scene.fog,color:sun.color.clone(),intensity:sun.intensity};
  scene.background=null;scene.fog=null;

  // ---- models: one material per baked sheet, instanced placements
  const meshes=g=>{const o=[];g.scene.updateMatrixWorld(true);g.scene.traverse(m=>{if(m.isMesh)o.push(m);});return o;};
  const sheet=g=>{const m=meshes(g)[0].material,t=m.map;t.anisotropy=4;keep(t);m.dispose();return keep(propMaterial(t));};
  const geo=m=>{const g=m.geometry;g.applyMatrix4(m.matrixWorld);if(!g.attributes.color)dark(g);return keep(g);};
  const mats={tower:sheet(tower),wing:sheet(wing),green:sheet(green),kit:sheet(kit)};
  const pieces=Object.fromEntries(meshes(kit).map(m=>[m.name,geo(m)]));
  const d=new T.Object3D();
  function put(name,geometry,material,list,parent=fixed){
    const m=new T.InstancedMesh(geometry,material,list.length);m.name=name;
    list.forEach(([x,z,yaw=0,s=1,y=0,sx=1],i)=>{d.position.set(x,y,z);d.rotation.set(0,yaw,0);d.scale.set(s*sx,s,s);d.updateMatrix();m.setMatrixAt(i,d.matrix);});
    m.computeBoundingSphere();parent.add(m);own.push(m);return m;
  }
  // Head room for the guardian: a taller walkway, its lanterns hung over the side, not the middle.
  const tall=1.28;
  for(const name of['cloister','cloister_end']){
    const g=pieces[name],a=g.attributes.position;
    for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i);if(name==='cloister'&&Math.abs(x)<.33&&y>3.1&&y<4.36)a.setX(i,x+2.15);a.setY(i,y*tall);}
    a.needsUpdate=true;
  }
  const kitPut=(name,list)=>put('Campus '+name,pieces[name],mats.kit,list);
  put('Clock tower',geo(meshes(tower)[0]),mats.tower,[[0,TOWER_Z]]);
  put('School wings',geo(meshes(wing)[0]),mats.wing,WINGS);
  put('Greenhouse',geo(meshes(green)[0]),mats.green,[GREENHOUSE]);
  const bays=5,z0=-19.3,z1=-38.3;
  kitPut('cloister',Array.from({length:bays},(_,i)=>[-.17,z0-(i+.5)*(z0-z1)/bays]));
  kitPut('cloister_end',[[-.17,z0+.1],[-.17,z1-.1,PI]]);
  kitPut('lockers',LOCKERS);kitPut('lamp',LAMPS);kitPut('planter',PLANTERS);kitPut('bench',BENCHES);
  kitPut('board',[[19.6,-11.7]]);kitPut('bell',[[bellBase.x,bellBase.z,-.5,.95]]);
  kitPut('gatepost',[[-3.5,49.2],[3.2,49.2]]);
  kitPut('papers',[[11.9,-11.4,.3,.9],[22.6,-11.4,-.4,.8],[-11.2,-23.2,.5,.9],[-4.4,38.2,.4,.7],[8.3,28.9,-.5,.8],[-12.0,-3.4,1.2,.9],[12.5,-40.2,-1.2,1]]);
  const walls=[],posts=[];
  for(const s of[-1,1]){
    for(let i=0;i<3;i++)walls.push([s*(6.0+i*4)-.15,49.2]);
    for(let i=0;i<7;i++)walls.push([s*(18+i*4)-.15,49.2]);
    for(let i=0;i<29;i++)if(!(s<0&&i<2))walls.push([s*38,47-i*4,PI/2]);
    for(const z of[45,31,17,3,-11,-25,-39,-53])posts.push([s*38,z]);
    for(const x of[14,26,38])posts.push([s*(x+2)-.15,49.2]);
    for(let i=0;i<3;i++)walls.push([s*(26.5+i*4),-63.4]);
    walls.push([s*24,-22.6],[s*28,-22.6],[s*32,-22.6],[s*36,-22.6]);
  }
  kitPut('wall',walls);kitPut('pillar',posts);

  // ---- ground
  const soil=keep(soilTexture()),areaU=new T.Vector4(AREA.x0,AREA.z0,1/AREA.w,1/AREA.d);
  const paving=keep(groundMaterial(paver,{checker,soil,area:areaU,plazas:PLAZAS})),turf=keep(groundMaterial(grass,{grass:true,soil,area:areaU,plazas:PLAZAS}));
  const add=(g,m,name,parent=fixed)=>{const o=new T.Mesh(keep(g),m);o.name=name;parent.add(o);return o;};
  add(shapeOf(routeRings[0],[routeRings[1]]),paving,'Paving');
  const curb=keep(propMaterial(paver));
  add(dark(mergeGeometries([strip(routeRings[0],1,[[0,-.05,.18],[0,.20,.26],[.05,.24,.28],[.36,.24,.335],[.42,.12,.35]]),strip(routeRings[1],-1,[[0,-.05,.18],[0,.20,.26],[.05,.24,.28],[.36,.24,.335],[.42,.12,.35]])])),curb,'Kerb');
  add(dark(strip(routeRings[0],1,[[.3,.15,0],[3.2,.16,1]])),turf,'Verge');
  add(shapeOf(routeRings[1]).translate(0,.15,0),turf,'Garden');
  const terrain=new T.PlaneGeometry(2,2,68,94).rotateX(-PI/2),tp=terrain.attributes.position;
  // Dense where the hero walks, coarse on the hills beyond.
  const spread=(v,inner,outer)=>{const a=Math.abs(v),k=.78;return Math.sign(v)*(a<k?a/k*inner:inner+(a-k)/(1-k)*(outer-inner));};
  for(let i=0;i<tp.count;i++){const x=spread(tp.getX(i),40,85),z=spread(tp.getZ(i),60,100)-6;tp.setX(i,x);tp.setZ(i,z);}
  dark(terrain);
  const lift=(x,z)=>{const path=onPath(x,z)||inRing(x,z,routeRings[1])?0:edgeDistance(x,z);const st=streamDistance(x,z),near=T.MathUtils.smoothstep(path,.6,2.9),far=T.MathUtils.smoothstep(Math.max(Math.abs(x)-37,Math.abs(z+7)-59),0,32);
    let h=-.35+near*.49+far*5.5+.18*near*Math.sin(x*.31)*Math.cos(z*.27);if(path>1)h-=1.05*(1-T.MathUtils.smoothstep(st,1.5,3.0));return h;};
  for(let i=0;i<tp.count;i++)tp.setY(i,lift(tp.getX(i),tp.getZ(i)));terrain.computeVertexNormals();
  add(terrain,turf,'Lawn');
  add(ribbon(streamLine,2.5,-.32),keep(waterMaterial()),'Stream',root);

  // ---- trees, shrubs, grass
  const leafMat=keep(propMaterial(foliage,{card:true})),blade=keep(propMaterial(foliage,{card:true,upright:true})),bark=keep(barkTexture()),barkMat=keep(propMaterial(bark));
  const cherryLimbs=[[[0,-.2,0,.52],[.05,.9,.02,.34],[-.05,2.0,.1,.27],[.1,3.1,.05,.22]],[[.05,1.8,.05,.2],[1.2,3.2,.3,.14],[2.3,4.3,.5,.07]],[[-.02,2.1,.1,.2],[-1.2,3.3,-.3,.13],[-2.3,4.2,-.6,.06]],[[.1,3.0,.05,.19],[.2,4.4,-.8,.1],[.3,5.4,-1.4,.05]],[[.05,2.6,.05,.16],[-.3,3.7,1.2,.1],[-.5,4.6,1.9,.05]]];
  const greenLimbs=[[[0,-.2,0,.50],[0,1.0,0,.32],[.1,2.4,0,.26],[0,4.6,.1,.12]],[[.05,2.2,0,.18],[1.2,3.6,.4,.08]],[[.05,2.4,0,.18],[-1.2,3.8,-.4,.08]]];
  const cherryTop=canopy(3,'blossom',[[0,5.6,0,2.0],[2.4,4.7,.5,1.55],[-2.4,4.6,-.6,1.6],[.3,5.3,-2.0,1.5],[-.5,4.9,2.1,1.55],[1.5,6.4,1.0,1.3],[-1.3,6.3,.8,1.35]],15,1.12);
  const greenTop=canopy(9,'leaf',[[0,6.3,0,2.2],[1.8,4.9,.6,1.7],[-1.8,4.9,-.6,1.7],[.2,5.0,-1.8,1.6],[-.3,4.7,1.8,1.6],[0,8.0,.2,1.4]],15,1.15);
  const r=rng(41),turn=l=>l.map(([x,z,s])=>[x,z,r()*6.28,s,.05]);
  const ct=turn(CHERRIES),gt=turn(GREENS);
  put('Cherry trunks',keep(trunk(cherryLimbs)),barkMat,ct);put('Cherry blossom',keep(cherryTop),leafMat,ct);
  put('Tree trunks',keep(trunk(greenLimbs)),barkMat,gt);put('Tree leaves',keep(greenTop),leafMat,gt);
  const bush=(cell,seed)=>{const q=rng(seed),l=[];for(let i=0;i<7;i++){const a=i*2.4,R=i?.42:0;l.push({at:new T.Vector3(Math.cos(a)*R,.40+(i?0:.16)+q()*.1,Math.sin(a)*R),n:new T.Vector3(Math.cos(a)*(i?.6:0),1,Math.sin(a)*(i?.6:0)).normalize(),size:.50+q()*.14,cell,roll:(q()-.5)*.9,sway:.05,occ:.45+q()*.55});}return cards(l);};
  const beds={white:[],pink:[],leaf:[]},tufts=[];
  const free=(x,z)=>!onPath(x,z)&&!BLOCKS.some(([a,b,c,e])=>x>a-.5&&x<c+.5&&z>b-.5&&z<e+.5)&&streamDistance(x,z)>3.0;
  const clear=(x,z)=>free(x,z)&&!(Math.abs(x+.17)<4.1&&z<-18.6&&z>-39)&&!LOCKERS.some(([a,b])=>Math.hypot(a-x,b-z)<1.9)&&!(Math.abs(x-19.6)<3&&Math.abs(z+11.7)<1.2)&&!LAMPS.some(([a,b])=>Math.hypot(a-x,b-z)<.7)&&!PLANTERS.some(([a,b])=>Math.hypot(a-x,b-z)<1.4);
  routeRings.forEach((ring,k)=>{
    const N=normals(ring,k?-1:1);let left=0;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],n=N[i],l=Math.hypot(b.x-a.x,b.y-a.y);
      for(;left<l;left+=1.02+r()*.75){
        const t=left/l,o=.95+r()*.35,x=a.x+(b.x-a.x)*t+n.x*o,z=a.y+(b.y-a.y)*t+n.y*o;if(edgeDistance(x,z)<.8||!clear(x,z))continue;
        const run=Math.sin(x*.42+z*.31),kind=run>.35?'pink':run<-.3?'white':'leaf';beds[kind].push([x,z,r()*6.28,.78+r()*.40,.12]);
        if(r()<.45){const x2=x+n.x*1.1,z2=z+n.y*1.1;if(clear(x2,z2))beds[r()<.5?'leaf':kind].push([x2,z2,r()*6.28,1.0+r()*.45,.12]);}
      }
      left-=l;
    }
  });
  for(let i=0,q=0;i<9000&&q<(quality?.shadows===false?700:1500);i++){const x=-36+r()*72,z=-60+r()*108,e=edgeDistance(x,z);if(e<.5||r()>1.25-e*.11||!clear(x,z))continue;q++;tufts.push([x,z,0,.26+r()*.30,e<3?.12:lift(x,z)]);}
  for(const k of['white','pink','leaf'])if(beds[k].length)put('Shrubs '+k,keep(bush(k,k.length*7)),leafMat,beds[k]);
  const tuft=keep(cards([{at:new T.Vector3(),n:new T.Vector3(0,1,0),size:1,cell:'grass',sway:.16,occ:.9}]));
  put('Grass tufts',tuft,blade,tufts);
  // wisteria along the cloister eaves
  const hang=[];for(const s of[-1,1])for(let i=0;i<9;i++)hang.push({at:new T.Vector3(-.17+s*3.62,2.95*tall-(i%3)*.12,z0-1-i*2.1),n:new T.Vector3(s*.8,.5,.3).normalize(),size:.72+.1*(i%2),cell:'wist',sway:.05,occ:.95});
  hang.push({at:new T.Vector3(-2.6,3.2*tall,z0+.55),n:new T.Vector3(0,.4,1),size:.7,cell:'wist',sway:.05},{at:new T.Vector3(2.3,3.25*tall,z0+.55),n:new T.Vector3(0,.4,1),size:.62,cell:'wist',sway:.05});
  add(cards(hang),blade,'Wisteria');

  // ---- moving things
  const hands=new T.Group(),ink=keep(new T.MeshBasicMaterial({color:0x3a2436,toneMapped:false}));
  const hand=(w,l,tail)=>{const s=new T.Shape([[-w*.5,-tail],[w*.5,-tail],[w,l*.72],[0,l],[-w,l*.72]].map(p=>new T.Vector2(...p)));return keep(new T.ShapeGeometry(s));};
  const minute=new T.Mesh(hand(.13,1.55,.4),ink),hour=new T.Mesh(hand(.19,1.0,.3),ink);hands.add(hour,minute);hands.position.set(0,13.6,TOWER_Z+3.4+.24);minute.position.z=.03;root.add(hands);
  const alarms=[[-12.1,-15.2,.95,1.15],[-10.4,27.2,2.1,.95],[11.0,-54.4,-1.0,1.1]].map(([x,z,yaw,s])=>{const m=new T.Mesh(pieces.alarm,mats.kit);m.position.set(x,.12,z);m.rotation.y=yaw;m.scale.setScalar(s);m.userData.yaw=yaw;fixed.add(m);return m;});
  const petals=petalField(calm);root.add(petals.mesh);own.push(petals);
  const dome=new T.Mesh(keep(new T.SphereGeometry(60,48,24)),keep(skyMaterial(horizon)));dome.name='Horizon';dome.frustumCulled=false;dome.renderOrder=-10;root.add(dome);
  // Actors keep their own moving shadow on top of the static sun map.
  const catcher=new T.Mesh(keep(new T.CircleGeometry(17,40).rotateX(-PI/2)),keep(new T.ShadowMaterial({color:0x3c2146,opacity:.40,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1})));catcher.receiveShadow=true;catcher.name='Actor shadow catcher';root.add(catcher);
  scene.add(root);

  // ---- static sun map, drawn once
  const size=quality?.shadows===false?1024:2048;
  const target=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType),generateMipmaps:false});
  {
    const cam=new T.OrthographicCamera(-62,62,44,-44,1,220);cam.position.set(0,0,-7).addScaledVector(SUN,110);cam.lookAt(0,0,-7);cam.updateMatrixWorld();cam.updateProjectionMatrix();
    const old={t:renderer.getRenderTarget(),auto:renderer.shadowMap.autoUpdate},vis=scene.children.map(o=>o.visible);
    scene.children.forEach(o=>o.visible=o===root);for(const o of[dome,catcher,petals.mesh,hands])o.visible=false;
    renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(old.t);renderer.shadowMap.autoUpdate=old.auto;
    scene.children.forEach((o,i)=>o.visible=vis[i]);for(const o of[dome,catcher,petals.mesh,hands])o.visible=true;
    shared.sunMatrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);shared.sunMap.value=target.depthTexture;shared.sunReady.value=1;shared.seeThrough.value=1;
  }
  own.push(target,target.depthTexture);
  sun.color.set('#ffe0b0');sun.intensity=2.2;
  const undressFx=fx?dressFx(fx,{calm}):()=>{};
  // Kept for the whole stage: their programs stay compiled while the short-lived effects come and go.
  const samples=fxSamples();samples.position.set(0,-40,0);root.add(samples);renderer.compile(root,camera,scene);samples.visible=false;

  let clock=0,gone=false;
  function update(dt){
    clock+=dt;shared.time.value=clock;
    shared.heroAt.value.set(hero.pos.x,1.15,hero.pos.z);
    catcher.position.set(hero.pos.x,.03,hero.pos.z);
    // The deadline runs too fast: a minute every two seconds.
    minute.rotation.z=-clock*(calm?.1:.52);hour.rotation.z=-clock*(calm?.01:.0435)-2.1;
    if(!calm)alarms.forEach((m,i)=>{const p=(clock*.31+i*.37)%1,on=p<.16?1:0;m.rotation.z=on*Math.sin(clock*46)*.05;m.position.y=.12+on*Math.abs(Math.sin(clock*23))*.05;});
    petals.update(dt,camera,clock);
  }
  update(0);
  return {...makeCampusEncounters(),group:root,thirdPerson:{blocks:BLOCKS,cloister:[-4.1,z1-1.2,3.8,z0+1.2,3.45]},sunFrom:SUN,update,dispose(){
    if(gone)return;gone=true;undressFx();samples.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});root.removeFromParent();for(const o of own)o.dispose?.();resetShared();
    hidden.forEach(o=>o.visible=true);scene.background=before.background;scene.fog=before.fog;sun.color.copy(before.color);sun.intensity=before.intensity;
  }};
}

// Petals and loose homework drifting past the camera; a wrapped box of quads, moved on the GPU.
function petalField(calm){
  const n=calm?26:120,g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.attributes.position=q.attributes.position;g.attributes.uv=q.attributes.uv;
  const seed=new Float32Array(n*4),r=rng(19);for(let i=0;i<n;i++)seed.set([r(),r(),r(),i%15===7?1.9:r()*.9],i*4);g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));g.instanceCount=n;
  const m=new T.ShaderMaterial({name:'Petals',side:T.DoubleSide,toneMapped:false,uniforms:{time:{value:0},eye:{value:new T.Vector3()}},
    vertexShader:`attribute vec4 seed;uniform float time;uniform vec3 eye;varying vec2 u;varying float k,lit;
    void main(){u=uv*2.-1.;k=step(1.5,seed.w);vec3 box=vec3(26.,9.,26.);
     vec3 p=seed.xyz*box+vec3(time*(1.1+seed.x),-time*(.55+.5*seed.y),time*(.35+.4*seed.z));p.x+=sin(time*1.3+seed.y*40.)*.5;
     vec3 o=eye+vec3(0.,1.6,0.);p=mod(p-o+box*.5,box)-box*.5+o;
     float a=time*(1.4+seed.z*2.)+seed.x*30.,b=time*(1.+seed.y)+seed.z*20.;vec3 t=vec3(cos(a),sin(a)*.5,sin(a)),s=normalize(vec3(-sin(a)*sin(b),cos(b),cos(a)*sin(b)));
     vec2 size=k>.5?vec2(.17,.23):vec2(.055,.075);lit=.72+.28*abs(cos(a+b));p+=t*position.x*size.x*2.+s*position.y*size.y*2.;
     if(length(p-eye)<1.4||p.y<.02)p.y=-50.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 u;varying float k,lit;void main(){
     if(k<.5){float w=.62*sqrt(max(0.,1.-u.y*u.y))*(1.05-.25*u.y);if(abs(u.x)>w||(u.y>.72&&abs(u.x)<(u.y-.72)*.8))discard;}
     vec3 c=k>.5?mix(vec3(.93,.86,.70),vec3(.45,.40,.55),step(.62,fract(u.y*3.))*step(abs(u.x),.75)*.45):mix(vec3(.96,.40,.58),vec3(1.,.72,.80),u.y*.5+.5);
     gl_FragColor=vec4(c*lit,1.);
     #include <colorspace_fragment>
    }`});
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.name='Petals';
  return {mesh,update(dt,camera,t){m.uniforms.time.value=t;m.uniforms.eye.value.copy(camera.position);},dispose(){g.dispose();m.dispose();q.dispose();}};
}
