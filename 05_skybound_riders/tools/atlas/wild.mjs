// SR-15.2. Offline source for wild-chart.py. No game data is generated at runtime.
// Examples: node tools/atlas/wild.mjs --check
//           python3 tools/atlas/wild-chart.py
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {endianness} from 'node:os';
import {wild} from '../../js/atlas/wild.js';
import {noise} from '../../js/math.js';
import {RADIUS,wildSpawn,wildSpawns,heightAt,falls,ravine} from '../../js/wild/land.js';
import {Stands,lotSize,stand} from '../../js/wild/stands.js';
import {makeWilderness} from '../../js/wild/index.js';
import {makeFalls} from '../../js/wild/waterfall.js';
import {islandRibs} from '../../js/wild/island-ribs.js';
import {Goals} from '../../js/goals.js';
import {Flight} from '../../js/flight.js';
import {Matrix4,Group} from '../../vendor/three/three.module.js';

const names=Object.keys(wild.zones);
const [output,...only]=process.argv.slice(2);
const zoneInfo=zone=>zone==='wild'?wild.base:wild.zones[zone].detail;
function validate(){
  assert.equal(wild.base.span,2*RADIUS);
  assert.equal(wild.base.x,0);assert.equal(wild.base.z,0);
  assert.deepEqual(names,Object.keys(wildSpawns));
  const keys=new Set(names);
  for(const zone of names){
    const {start,detail,places}=wild.zones[zone];
    assert.deepEqual(start,wildSpawn(zone));
    assert(places.length>=3);
    const world=makeWilderness('high',zone,null);
    const f=new Flight('pilot',world,start,()=>{});
    const {gates}=new Goals(f,world,{map:'wild',zone,mode:'race'},()=>{});
    assert.equal(gates.length,8);
    let pad=1;
    for(const p of [start,...gates,...places]){
      const dx=Math.abs(p.x-detail.x),dz=Math.abs(p.z-detail.z);
      pad=Math.min(pad,.5-(Math.max(dx,dz)+(p.r||0))/detail.span);
      assert(Math.max(Math.abs(p.x),Math.abs(p.z))<RADIUS);
    }
    assert(pad>.075,zone+' edge clearance');
    for(const p of places){
      assert(p.label.length===3&&p.label.every(s=>typeof s==='string'&&s.length));
      assert(!keys.has(p.key));keys.add(p.key);
      assert(Math.hypot(p.x-start.x,p.z-start.z)>500);
      assert(p.y>=Math.max(0,heightAt(p.x,p.z))+60,p.key);
      world.update(p);
      for(let i=0;i<13;i++){
        const a=(i%12)*Math.PI/6,r=i===12?0:60;
        const x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a);
        assert(p.y>Math.max(0,heightAt(x,z))+35,p.key);
        assert.equal(world.probe(x,p.y,z,8),null,p.key);
      }
    }
    world.dispose();
    console.log(zone,places.length+' landmarks',gates.length+' gates','min edge '+(pad*100).toFixed(1)+'%');
  }
}

// Orthographic +X right / +Z down. Interpolate projected triangles at pixel
// centres. Use the real outcrop, arch and spillway profiles, not map icons.
function project(geom,matrix,map,wet=false){
  const {n,step,left,top,level,relief,pool}=map;
  const xyz=geom.attributes.position.array,indices=geom.index.array;
  const v=new Float32Array(xyz.length),m=matrix.elements;
  for(let i=0;i<v.length;i+=3){
    const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
    v[i]=(m[0]*x+m[4]*y+m[8]*z+m[12]-left)/step-.5;
    v[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
    v[i+2]=(m[2]*x+m[6]*y+m[10]*z+m[14]-top)/step-.5;
  }
  let pixels=0;
  for(let k=0;k<indices.length;k+=3){
    const a=3*indices[k],b=3*indices[k+1],c=3*indices[k+2];
    const x0=v[a],z0=v[a+2];
    const u=v[b]-x0,w=v[b+2]-z0,p=v[c]-x0,q=v[c+2]-z0;
    const det=u*q-p*w;
    if(Math.abs(det)<1e-7)continue;
    const x1=Math.max(0,Math.ceil(Math.min(x0,v[b],v[c]))),x2=Math.min(n-1,Math.floor(Math.max(x0,v[b],v[c])));
    const z1=Math.max(0,Math.ceil(Math.min(z0,v[b+2],v[c+2]))),z2=Math.min(n-1,Math.floor(Math.max(z0,v[b+2],v[c+2])));
    for(let j=z1;j<=z2;j++)for(let i=x1;i<=x2;i++){
      const s=((i-x0)*q-(j-z0)*p)/det,t=((j-z0)*u-(i-x0)*w)/det;
      if(s<0||t<0||s+t>1)continue;
      const h=v[a+1]*(1-s-t)+v[b+1]*s+v[c+1]*t,at=j*n+i;
      if(wet){
        if(h>level[at])pool[at]=Math.max(pool[at],h-level[at]);
      }else if(level[at]>0&&h>relief[at])relief[at]=h;
      pixels++;
    }
  }
  return pixels;
}
function rocks(map){
  const {n,step,left,top,overview}=map;
  const right=left+n*step,bottom=top+n*step;
  if(top>-3000)return 0;
  const world=makeWilderness('high','dunes',null);
  const seen=new Set(),matrix=new Matrix4();
  // Overlap neighbouring lots to catch all large silhouettes. Local maps
  // sample the near models. Only the broadest summits resolve at 1:71 km.
  const stride=overview?5300:990;
  const nx=Math.ceil((right-left)/stride),nz=Math.ceil((bottom-top)/stride);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=left+(i+.5)*n*step/nx,z=top+(j+.5)*n*step/nz;
    if(z>0)continue;
    world.update({x,z});
    for(const mesh of world.root.children){
      const arch=mesh.name==='wind-bridges';
      if(!arch&&!mesh.name.startsWith('sandstone-'))continue;
      if(!overview&&!mesh.castShadow)continue;
      for(let k=0;k<mesh.count;k++){
        const s=mesh.userData.active[k];
        if(!s||s.w<step*.87||s.x+2*s.w<left||s.x-2*s.w>right||s.z+2*s.w<top||s.z-2*s.w>bottom)continue;
        const id=s.x+':'+s.z;
        if(seen.has(id))continue;
        seen.add(id);
        mesh.getMatrixAt(k,matrix);
        project(mesh.geometry,matrix,map);
      }
    }
  }
  world.dispose();return seen.size;
}
function shores(map){
  const {n,step,left,top}=map;
  const root=new Group();
  if(top<4400&&top+n*step>-3600){
    const ridges=islandRibs(root,null);
    const matrix=new Matrix4();
    const x=left+n*step*.5,z=top+n*step*.5;
    // Scripted camera-independent samples. Finish every incremental strip
    // before reading the mesh, including outer islands in the overview.
    for(const dx of map.overview?[0,-10000,8900]:[0]){
      for(let k=0;k<450;k++)ridges.update(x+dx,z);
    }
    for(const mesh of root.children)project(mesh.geometry,matrix,map);
    ridges.dispose();
  }
  if(top<falls.z+800&&top+n*step>falls.z-80&&left<falls.x+210&&left+n*step>falls.x-210){
    const spill=makeFalls(root,'high',null);
    root.updateMatrixWorld(true);
    const curtain=root.getObjectByName('waterfall');
    project(curtain.geometry,curtain.matrixWorld,map,true);
    spill.dispose();
  }
}
// Individual canopy samples preserve the authored clearing and the actual
// distribution of scarlet maples. The overview uses stand density at scale.
function wood(map){
  const {n,step,left,top,overview,crown}=map;
  if(overview||top+n*step<-3100)return 0;
  const stands=new Stands();
  let trees=0;
  for(let iy=Math.floor((top-25)/lotSize);iy*lotSize<top+n*step+25;iy++){
    for(let ix=Math.floor((left-25)/lotSize);ix*lotSize<left+n*step+25;ix++){
      for(const tree of stands.region(ix,iy)){
        const x=(tree.x-left)/step-.5,z=(tree.z-top)/step-.5;
        const r=Math.max(.7,(tree.maple?.51:.41)*tree.w/step);
        if(x<-r||x>n+r||z<-r||z>n+r)continue;
        const scarlet=tree.maple&&!tree.green;
        const h=tree.h*(scarlet?-1:1);
        for(let j=Math.max(0,Math.ceil(z-r));j<=Math.min(n-1,Math.floor(z+r));j++){
          for(let i=Math.max(0,Math.ceil(x-r));i<=Math.min(n-1,Math.floor(x+r));i++){
            const f=1-((x-i)**2+(z-j)**2)/(r*r);
            if(f<=0)continue;
            const v=h*(.33+f*.67),k=j*n+i;
            if(Math.abs(v)>Math.abs(crown[k]))crown[k]=v;
          }
        }
        trees++;
      }
    }
    stands.lots.clear();
  }
  return trees;
}
function field(zone){
  const spec=zoneInfo(zone);
  const overview=zone==='wild',n=overview?1792:1152;
  const left=spec.x-spec.span/2,top=spec.z-spec.span/2,step=spec.span/n;
  const layers=['level','relief','pool','stock','crown','mottling','fold'];
  const map={n,step,overview,left,top};
  for(const key of layers)map[key]=new Float32Array(n*n);
  const {level,relief,stock,mottling,fold}=map;
  for(let j=0,k=0;j<n;j++){
    const z=top+(j+.5)*step,wall=ravine(z);
    for(let i=0;i<n;i++,k++){
      const x=left+(i+.5)*step;
      const h=heightAt(x,z);level[k]=relief[k]=h;
      if(z>-3040&&h>6.5&&h<1340)stock[k]=stand(x,z);
      mottling[k]=.59*noise(x*.0017+49,z*.0025-11)+.29*noise(x*.0048+16,z*.008)+.12*noise(x*.014,z*.019);
      if(z<-3040)fold[k]=Math.abs(x-wall);
      else fold[k]=noise(x*.00291,z*.00267);
    }
  }
  const outcrops=rocks(map);shores(map);
  const trees=wood(map);
  for(const key of layers)writeFileSync(join(output,zone+'-'+key+'.f32'),new Uint8Array(map[key].buffer));
  const summary={zone,...spec,n,step,left,top,layers,outcrops,trees};
  writeFileSync(join(output,zone+'.json'),JSON.stringify(summary,null,2)+'\n');
  console.log(zone,n+'px',(step).toFixed(3)+' m/px',outcrops+' rocks',trees+' trees');
}
validate();
if(output!=='--check'){
  assert(output,'Provide a working directory or --check');
  assert.equal(endianness(),'LE');
  mkdirSync(output,{recursive:true});
  for(const name of only.length?only:['wild',...names])field(name);
}
