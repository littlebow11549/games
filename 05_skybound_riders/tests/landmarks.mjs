// From the repository root, Node 22.12+
// node 05_skybound_riders/tests/landmarks.mjs
// Append --integrated to repeat the approach/clearance checks with the complete
// street, terrain and building layers. No Chromium, network or GPU required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from '../vendor/three/three.module.js';
import {geoField} from '../js/cities/geo-field.js';
import {colliders} from '../js/cities/colliders.js';
import {profiles} from '../js/cities/profiles.js';
import {cityMaterials} from '../js/cities/materials.js';
import {buildLandmarks} from '../js/cities/landmarks/index.js';
import {sites} from '../js/cities/landmarks/sites.js';

const read=url=>Uint8Array.from(gunzipSync(readFileSync(url))).buffer;
const origins={
  shanghai:[121.491,31.235,11760],
  tokyo:[139.766,35.673,11760],
  hollywood:[-118.369,34.049,13800]
};
const checkPoints={
  pearl:[0,91,0],lujiazui:[0,569,0],bund:[0,65,7.2],swfc:[0,488,0],
  jinMao:[0,350,0],yuyuan:[0,6,0],nanpu:[0,49,0],waibaidu:[19,7.2,0],
  heroes:[0,43,4],bundDome:[0,42,0],
  tokyoTower:[0,146,0],skytree:[0,345,0],rainbow:[0,65.5,0],
  kaminarimon:[0,4,0],sensoji:[0,8,0],palace:[0,6,0],station:[0,11,0],
  shinjuku:[30.68,214,0],shibuya:[0,190,0],tokyoDome:[0,41,0],
  sign:[-47.79,2.1,3.82],downtown:[0,267,0],freeway:[-.44,7,4],
  coast:[-43.35,21.24,36.73],observatory:[0,20,8.32],bowl:[30,2,-68],
  walk:[3,5,10.46],cinema:[0,7,0],wilshire:[28,236,-31],capitol:[-3,43,-4.55]
};
const projected=new Set();

function projection(id){
  const [lon,lat,range]=origins[id];
  const rad=Math.PI/180,e2=.00669437999014,a=6378137;
  const d=1-e2*Math.sin(lat*rad)**2;
  const east=a*rad*Math.cos(lat*rad)/Math.sqrt(d),north=a*rad*(1-e2)/d**1.5;
  const places=sites[id];
  assert.ok(places.length>=10,id+' missing sites');
  for(const p of places){
    const {key,x,y,z,height,label,footprint,osm}=p;
    assert(!projected.has(key),'Duplicate route key '+key);
    projected.add(key);
    assert.match(osm,/^[nwr]\d+$/);
    assert.equal(label.length,3,key);
    assert.ok(label.every(value=>typeof value==='string'&&value.trim().length>=2),key);
    assert.ok([x,y,z,height,...footprint].every(Number.isFinite),key);
    assert.equal(footprint.length,3);
    const error=Math.hypot((p.lon-lon)*east-x,(lat-p.lat)*north-z);
    assert.ok(error<.008,key+' WGS84 reprojection drift '+error+' m');
    assert.ok(Math.hypot(x,z)<range,key+' outside chart');
    if(p.kind!=='water'){
      assert.ok(height>0&&footprint[0]>0&&footprint[1]>0,key);
      assert.ok(Object.hasOwn(checkPoints,key),key+' needs collision witness');
    }
  }
}

// Validate each point in the local frame used by the artists, independently
// transformed here so an accidental change to the axis sign cannot pass.
function approaches(id,{probe,heightAt}){
  for(const s of sites[id]){
    const {x,y,z,key,footprint:[,,a]}=s;
    const grade=Math.max(0,heightAt(x,z));
    const point=(u,h,v)=>[x+u*Math.cos(a)+v*Math.sin(a),h+grade,z-u*Math.sin(a)+v*Math.cos(a)];
    const clear=(u,h,v,r=1.56)=>{
      assert.equal(probe(...point(u,h,v),r),null,key+' unexpected block at '+[u,h,v]);
    };
    const blocked=(u,h,v,r=.65)=>{
      const hit=probe(...point(u,h,v),r);
      assert.equal(hit?.kind,'building',key+' missing collider at '+[u,h,v]);
      assert.ok(Number.isFinite(hit.top),key);
    };
    assert.equal(probe(x,y,z,8),null,key+' navigation altitude obstructed');
    assert.ok(y-grade>s.height+36,key+' navigation height too low');
    if(s.kind==='water'){
      assert.ok(heightAt(x,z)<0,key+' is not water');
      continue;
    }
    blocked(...checkPoints[key]);
    if(s.kind==='bridge'){
      const u=key==='waibaidu'?21:0;
      assert(grade<.1,key+' centre pier duplicated on land');
      for(let v=-24;v<=24;v+=2)clear(u,key==='waibaidu'?3.34:15,v,1.24);
      for(const x of [-.37,0,.37])blocked(x*s.footprint[0],s.deck-.52,0);
      if(key==='rainbow'){
        blocked(0,56,0);
        blocked(-285,87,18.12);
        clear(0,46,0,5);
      }
    }
    if(key==='swfc'){
      for(let v=-28;v<=28;v+=2)clear(0,449,v,5);
      blocked(23,453,0);blocked(0,413,0);
    }
    if(key==='tokyoTower'){
      blocked(40,2.6,40);blocked(0,326,0);
      blocked(24,7,0);blocked(12.8,122,0);clear(0,6,31);
    }
    if(key==='shinjuku')clear(0,210,0,6);
    if(key==='freeway')clear(0,3.7,0);
    if(key==='cinema'){
      for(let v=29;v<=37;v+=2)clear(0,7,v,2);
      blocked(0,9,20.13);
    }
    if(key==='sign'){
      const x=4475.92,z=-9498.7;
      const hit=probe(x,heightAt(x,z)+90,z,1.1);
      assert.ok(hit,'Mount Lee mast missing');
    }
    if(key==='coast'){
      blocked(-107,7.76-grade,-26);
      clear(-107,3-grade,-25,1);
    }
  }
}

async function isolated(id,field,quality){
  const root=new THREE.Group(),collision=colliders(),lights=[],routes=[];
  const mat=await cityMaterials(id,profiles[id],quality,()=>{});
  const out=await buildLandmarks({THREE,id,root,field,quality,collision,lights,routes,mat});
  const places=sites[id].filter(p=>p.kind!=='water');
  assert.equal(root.children.length,places.length);
  assert.equal(routes.length,places.filter(s=>s.kind==='bridge').length);
  assert(lights.length>25&&lights.every(lamp=>lamp.every(Number.isFinite)));
  let calls=0,triangles=0,released=0,saved=0;
  for(const mesh of root.children){
    const p=places.find(site=>site.key===mesh.userData.landmark);
    assert.equal(mesh.rotation.y,p.footprint[2],p.key);
    assert.deepEqual(mesh.position.toArray(),[p.x,Math.max(0,field.heightAt(p.x,p.z)),p.z],p.key);
    out.update({...p,time:2.74});
    assert(mesh.visible,p.key);
    if(mesh.userData.far){
      const {index,drawRange}=mesh.geometry;
      assert.equal(drawRange.count,index.count,p.key+' missing close detail');
      out.update({x:p.x+2200,z:p.z,time:4});
      assert(mesh.visible,p.key);
      assert.equal(drawRange.count,mesh.userData.far,p.key);
      assert.equal(drawRange.count%3,0,p.key+' truncated triangle');
      assert(drawRange.count>0&&drawRange.count<index.count,p.key);
      saved+=(index.count-drawRange.count)/3;
      out.update({...p,time:2.74});
    }
    mesh.traverse(child=>{
      if(!child.isMesh)return;
      const geometry=child.geometry;
      assert(geometry.index.count>60,child.name);
      for(const attr of Object.values(geometry.attributes))assert(attr.array.every(Number.isFinite),child.name);
      assert(Number.isFinite(geometry.boundingSphere.radius)&&geometry.boundingSphere.radius>1,child.name);
      geometry.addEventListener('dispose',()=>released++);
      child.material.addEventListener('dispose',()=>released++);
      triangles+=geometry.index.count/3;
      calls++;
    });
    if(p.key==='lujiazui'){
      assert(!mesh.material.fragmentShader.includes('596.,46.'),'Shanghai Tower using old LED centre');
    }
    if(p.key==='coast'){
      const disc=mesh.getObjectByName('Pacific Wheel · rim');
      const cars=mesh.getObjectByName('Pacific Wheel · cabins').geometry.attributes.position;
      const before=cars.getX(0),angle=disc.rotation.z;
      out.update({...p,time:5});
      assert.notEqual(before,cars.getX(0));
      assert(disc.rotation.z>angle,'wheel did not turn');
      out.update({...p,time:8,reduced:true});
      assert.equal(disc.rotation.z,0,'reduced motion must freeze wheel');
    }
  }
  approaches(id,{probe:collision.probe,heightAt:field.heightAt});
  out.update({x:55000,z:45000});
  assert(root.children.every(m=>!m.visible),id+' distance culling');
  assert(calls<=places.length+2,'unbatched landmark');
  assert(saved>500,'trim inactive');
  assert(triangles<(quality==='low'?52000:94000),'landmark triangle budget');
  out.dispose();
  assert.equal(root.children.length,0);
  assert.equal(released,2*calls,'geometry/material leak');
  collision.clear();mat.atlas.dispose();
  console.log(id,quality,'visible mesh limit',calls,'triangles',triangles,'distant',triangles-saved,'lights',lights.length);
}

for(const id of Object.keys(origins)){
  projection(id);
  const field=await geoField(read,undefined,id);
  for(const quality of ['low','medium','high'])await isolated(id,field,quality);
  if(process.argv.includes('--integrated')){
    const {mappedCity}=await import('../js/cities/geo-city.js');
    const world=await mappedCity(id,'low',45291,read);
    try{
      approaches(id,world);
      assert.ok(world.replacements.replaced>0);
      for(const p of world.departures){
        assert.equal(world.probe(p.x,p.y,p.z,1.6),null,id+' launch obstructed');
      }
      console.log(id,'integrated',world.count,'urban shapes',world.replacements);
    }finally{
      world.dispose();
    }
  }
}
