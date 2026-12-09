import * as T from '../../vendor/three/three.module.min.js';


import {loadPaintedDepth,applyPaintedDepth} from './painted-depth.js?v=20261208terrain';

import {paintedLightMap,lightPaintedTile,lightPaintedActors} from './painted-light.js?v=20261208terrain';

const base=new URL('../../assets/runtime/stage-art/routes/',import.meta.url);
const world=(p,m)=>({x:(p[0]/100-.5)*m.width,z:(p[1]/100-.5)*m.depth});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function navigation(m,field){
  const {width,depth,fieldSize:[w,h]}=m;
  function clearance(p){
    const x=(p.x/width+.5)*w-.5,y=(p.z/depth+.5)*h-.5;
    if(x<0||y<0||x>=w-1||y>=h-1)return 0;
    const i=Math.floor(x)+Math.floor(y)*w,u=x%1,v=y%1;
    return ((1-v)*(field[i]*(1-u)+field[i+1]*u)+v*(field[i+w]*(1-u)+field[i+w+1]*u))/32;
  }
  const boundary={
    blocked:(p,r=.2)=>clearance(p)<=r,
    lineClear(a,b,r=.2){
      const len=distance(a,b);
      for(let d=0;d<len;){
        const t=d/len,room=clearance({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})-r;
        if(room<=0)return false;
        d+=Math.max(.025,room*.8);
      }
      return clearance(b)>r;
    }
  };
  return {rows:m.rows,cell:m.cell,boundary};
}

export function encounters(m){
  const arenas=m.arenas.map(([x,y,rx,ry])=>({...world([x,y],m),rx:rx*m.width/100,rz:ry*m.depth/100}));
  const room=k=>arenas[Math.min(arenas.length-1,Math.floor(Math.max(0,k)*arenas.length/Math.max(1,m.waveCount)))];
  const inside=(p,a)=>((p.x-a.x)/a.rx)**2+((p.z-a.z)/a.rz)**2<=1.12;
  const progress={ready:(k,p)=>inside(p,room(k)),readyBoss:p=>inside(p,arenas.at(-1)),allows:()=>true,clamp(){},debug:()=>[],sync:()=>[]};
  const doors=m.doors.map(([from,to])=>[world(from,m),world(to,m)]);
  let serial=0;
  function spawnPoint(hero,maze,wave,r){
    const a=room(wave),s=serial++,door=doors[s%doors.length],dir={x:door[0].x-a.x,z:door[0].z-a.z};
    const length=Math.hypot(dir.x/a.rx,dir.z/a.rz)||1;
    const spread=((Math.floor(s/doors.length)%5)-2)*.34;
    const rim={x:a.x+dir.x/length+spread,z:a.z+dir.z/length};
    const candidates=[door[0],door[1],rim,{x:a.x-dir.x/length,z:a.z-dir.z/length}];
    for(const pt of candidates){
      const q=maze.nearestWalkable(new T.Vector3(pt.x+spread,0,pt.z+Math.sin(s*2.4)*.24),r+.08);
      if(distance(q,hero)>2.4&&distance(q,a)<Math.max(a.rx,a.rz)+4)return q;
    }
    const q=maze.walkCells.filter(p=>inside(p,a)&&!maze.blocked(p,r+.08)).sort((p,q)=>distance(q,hero)-distance(p,hero))[0]||a;
    return new T.Vector3(q.x,0,q.z);
  }
  function capacity(k){
    const a=room(k);
    return Math.max(4,Math.min(48,Math.floor(Math.PI*a.rx*a.rz/7)));
  }
  const roomLimits=new Map();
  function waveCapacity(k,maze){
    const a=room(k);
    if(!roomLimits.has(a)){
      // Chairs, islands and planting beds consume arena space too.
      const cells=maze.walkCells.filter(p=>inside(p,a)&&!maze.blocked(p,.65));
      roomLimits.set(a,Math.max(4,Math.floor(cells.length*maze.cell**2/5)));
    }
    return roomLimits.get(a);
  }
  let waveEntry=0;
  function waveSpawnPoint(hero,maze,k,r){
    const a=room(k),i=waveEntry++;
    // Keep a stream arriving from the authored entrances. The other squads
    // enter along open approaches to the player, inside the same encounter.
    if(!inside(hero,a)||i%4===3)return spawnPoint(hero,maze,k,r);
    const gate=doors[i%doors.length][0];
    const bearing=Math.atan2(gate.z-hero.z,gate.x-hero.x)+(i%3-1)*.28;
    const reach=4.6+(i%5)*.55;
    for(let n=0;n<9;n++){
      const angle=bearing+n*2.39996;
      const point=new T.Vector3(hero.x+Math.cos(angle)*reach,0,hero.z+Math.sin(angle)*reach);
      if(inside(point,a)&&!maze.blocked(point,r+.10)&&maze.lineClear(hero,point,r+.04))return point;
    }
    return spawnPoint(hero,maze,k,r);
  }
  return {progress,spawnPoint,capacity,waveCapacity,waveSpawnPoint,objective:k=>room(k)};
}

async function preparePolishArt(id) {
  if(id==='1-0'){
    const a=await import('./dorm-threshold-polish.js?v=20261209threshold');
    return {load:a.loadDormThresholdCrop,apply:a.applyDormThresholdCrop};
  }
  if(id==='1-2'){
    const a=await import('./court-passage-polish.js?v=20261209courtpassage');
    return {load:a.loadCourtPassageCrop,apply:a.applyCourtPassageCrop};
  }
  if(id==='2-1'){
    const a=await import('./forest-bridge-polish.js?v=20261209bridge');
    return {load:a.loadForestBridgeCrop,apply:a.applyForestBridgeCrop,navigate:a.fitForestBridgeNavigation};
  }
  if(id==='3-4'){
    const a=await import('./message-wall-floor-polish.js?v=20261209messagefloor');
    return {load:a.loadMessageWallFloorPolish,apply:a.applyMessageWallFloorPolish};
  }
  if(id==='3-5'){
    const a=await import('./rooftop-ramp-polish.js?v=20261209rooframp');
    return {load:a.loadRooftopRampPolish,apply:a.applyRooftopRampPolish};
  }
  return null;
}

function applyWalkPatch(id,m,bytes,patch){
  if(patch){
    if (patch.fieldSize.join()!==m.fieldSize.join() || bytes.length!==m.fieldSize[0]*m.fieldSize[1]) throw Error(id+' walk patch size');
    for(const [i,data] of patch.runs){
      const run=atob(data);
      if(!Number.isInteger(i)||i<0||i+run.length>bytes.length) throw Error(id+' walk patch offset');
      for(let j=0;j<run.length;j++) bytes[i+j]=run.charCodeAt(j);
    }
    for(const [i,row] of patch.rows){
      if(!Number.isInteger(i)||typeof row!=='string'||row.length!==m.rows[i]?.length) throw Error(id+' walk patch row');
      m.rows[i]=row;
    }
  }
}
export async function prepareRouteGameplay(id,{polish=false}={}){
 const dir=new URL(id+'/',base);
 const get=async name=>{const r=await fetch(new URL(name,dir));if(!r.ok)throw Error(id+' '+name+' '+r.status);return r;};
 const [m,field,patch]=await Promise.all([
   get('scene.json?v=20261208terrain').then(r=>r.json()),
   get('walk.bin?v=20261209maps').then(r=>r.arrayBuffer()),
   polish&&id==='1-2'?get('walk-polish.json?v=20261209walkroute').then(r=>r.json()):null
 ]);
 const bytes=new Uint8Array(field);
 applyWalkPatch(id,m,bytes,patch);
 return {meta:navigation(m,bytes),encounter:encounters(m),framing:m};
}

export async function prepareIllustration(id,{polish=false}={}){
  const dir=new URL(id+'/',base),loader=new T.ImageLoader();
  const get=async name=>{const res=await fetch(new URL(name,dir));if(!res.ok)throw Error(id+' '+name+' '+res.status);return res;};
  const m=await (await get('scene.json?v=20261208terrain')).json();
  const art=polish ? await preparePolishArt(id) : null;
  const [foreground,field,images,patch,paint]=await Promise.all([
    loadPaintedDepth(id),get('walk.bin?v=20261209maps').then(r=>r.arrayBuffer()),
    Promise.all(m.tiles.map(t=>loader.loadAsync(new URL(t.file,dir).href))),
    polish&&id==='1-2' ? get('walk-polish.json?v=20261209walkroute').then(r=>r.json()) : null,
    art?.load()
  ]);
  const bytes=new Uint8Array(field);
  applyWalkPatch(id,m,bytes,patch);
  if(art)art.apply(images,m,paint);
  let meta=navigation(m,bytes);
  if(art?.navigate)meta=art.navigate(meta,m);
  return {meta,dress:(scene,sun)=>dress(scene,sun,m,images,foreground)};
}

function dress(scene,sun,m,images,foreground){
  const hidden=sun.parent.children.filter(o=>o.visible&&!o.isLight&&o!==sun.target);
  hidden.forEach(o=>o.visible=false);
  const bg=scene.background,fog=scene.fog;
  lightPaintedActors(sun,m.id);
  const lightMap=paintedLightMap(m);
  scene.background=new T.Color(m.backdrop);scene.fog=null;
  const group=new T.Group();group.name='Illustrated '+m.id;
  const clock={value:0},reduced=matchMedia('(prefers-reduced-motion: reduce)');
  m.tiles.forEach(({x,y,w,h,g},i)=>{
    const image=images[i],tex=new T.Texture(image);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.offset.set(g/image.width,g/image.height);
    tex.repeat.set(1-2*g/image.width,1-2*g/image.height);tex.needsUpdate=true;
    const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false});
    if(m.water||m.wind){
      mat.onBeforeCompile=s=>{
        s.uniforms.routeTime=clock;
        s.vertexShader='varying vec2 routeUv;\n'+s.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
        vec4 wp=modelMatrix*vec4(transformed,1.0);routeUv=wp.xz/vec2(${m.width.toFixed(3)},${m.depth.toFixed(3)})+.5;`);
        const water=m.water?'smoothstep(.015,.11,raw.g-raw.r)*smoothstep(.015,.09,raw.b-raw.r)*float(routeUv.x<.46)':'0.';
        const foliage=m.wind?'smoothstep(.02,.12,raw.g-max(raw.r,raw.b))':'0.';
        s.fragmentShader='varying vec2 routeUv;uniform float routeTime;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec4 raw=texture2D(map,vMapUv);float water=${water};float leaf=${foliage};
        vec2 off=vec2(sin(routeUv.y*146.+routeTime*1.6),cos(routeUv.x*134.-routeTime*1.2))*water*.00038+vec2(sin(routeUv.y*36.+routeTime)*leaf*.00024,0.);
        diffuseColor*=texture2D(map,vMapUv+off*vec2(${(1/w).toFixed(4)},${(1/h).toFixed(4)}));`);
      };
      mat.customProgramCacheKey=()=>m.id+'-'+i;
    }
    lightPaintedTile(mat,m,lightMap);
    applyPaintedDepth(mat,foreground,m.width,m.depth);
    const mesh=new T.Mesh(new T.PlaneGeometry(w*m.width,h*m.depth).rotateX(-Math.PI/2),mat);
    mesh.renderOrder=-1;
    mesh.position.set((x+w/2-.5)*m.width,-.015,(y+h/2-.5)*m.depth);group.add(mesh);
  });
  scene.add(group);
  const flakes=new T.BufferGeometry(),count=m.wind?38:12,coords=new Float32Array(count*3),seeds=Array.from({length:count},()=>[Math.random(),Math.random(),Math.random()]);
  const attr=new T.BufferAttribute(coords,3);flakes.setAttribute('position',attr);
  const dust=new T.Points(flakes,new T.PointsMaterial({color:m.wind?0xffc5da:0xffe2bd,size:m.wind ? .14 : .048,opacity:m.wind ? .77 : .4,transparent:true,depthWrite:false}));
  dust.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
      vec2 leaf=gl_PointCoord-.5;
      leaf.x+=leaf.y*.36;
      float edge=dot(leaf*vec2(3.5,2.),leaf*vec2(3.5,2.));
      if(edge>1.)discard;
      diffuseColor.a*=1.-smoothstep(.55,1.,edge);
      #include <alphatest_fragment>`);
  };
  dust.frustumCulled=false;scene.add(dust);
  function update(dt){
    dust.visible=!reduced.matches;
    if(reduced.matches)return;
    clock.value+=dt;const t=clock.value;
    seeds.forEach(([x,y,z],i)=>{const phase=(y+t*.15)%1;attr.setXYZ(i,(x-.5)*m.width+phase*.8+Math.sin(t+z*17)*.12,(1-phase)*3+.1,(z-.5)*m.depth+phase*.3);});attr.needsUpdate=true;
  }
  update(0);
  return {...encounters(m),group,framing:m,update,dispose(){
    lightMap?.dispose();foreground.dispose();group.removeFromParent();dust.removeFromParent();flakes.dispose();dust.material.dispose();
    group.children.forEach(o=>{o.material.map.dispose();o.material.dispose();o.geometry.dispose();});
    hidden.forEach(o=>o.visible=true);scene.background=bg;scene.fog=fog;
  }};
}
