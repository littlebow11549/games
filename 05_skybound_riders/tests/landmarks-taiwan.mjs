import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Group,MeshBasicMaterial,Vector3} from '../vendor/three/three.module.js';
import {geoField} from '../js/cities/geo-field.js';
import {colliders} from '../js/cities/colliders.js';
import {buildTaiwan} from '../js/cities/landmarks/taiwan.js';
import {taiwanSites,taiwanExtras} from '../js/cities/landmarks/taiwan-sites.js';
const field=await geoField(url=>Uint8Array.from(gunzipSync(readFileSync(url))).buffer);
const sites=[...taiwanSites,...taiwanExtras];
assert.equal(new Set(sites.map(s=>s.key)).size,12);
const lat=25.044*Math.PI/180,e=.00669437999014,d=1-e*Math.sin(lat)**2,r=6378137*Math.PI/180;
for(const {x,z,lon,lat:phi,label,key} of sites){
  assert.ok(Math.hypot(x-(lon-121.525)*r*Math.cos(lat)/Math.sqrt(d),z-(25.044-phi)*r*(1-e)/d**1.5)<.15,key);
  assert.ok(label.length===3&&label.every(Boolean));
}
for(const quality of ['low','medium','high']){
  const root=new Group(),collision=colliders(),lights=[];
  const system=await buildTaiwan({quality,field,root,collision,lights,mat:{shader:()=>new MeshBasicMaterial()}});
  assert.equal(root.children.length,sites.length);
  const count={};
  for(const mesh of root.children){
    const {geometry:g,userData:{landmark:key}}=mesh;
    const site=sites.find(s=>s.key===key);
    count[key]=g.index.count/3;
    assert.ok(count[key]>30&&Number.isFinite(g.boundingSphere.radius),key);
    const {position,normal}=g.attributes;
    assert.ok(position.array.every(Number.isFinite));
    for(let j=0;j<normal.count;j+=3)assert.ok(new Vector3().fromBufferAttribute(normal,j).lengthSq()>.95,key+' degenerate normal');
    const hit=(x,y,z)=>collision.probe(...mesh.localToWorld(new Vector3(x,y,z)).toArray(),1.6);
    assert.equal(collision.probe(site.x,site.y,site.z,1.6),null,key);
    if(key==='libertyGate'||key==='northGate'){
      const h=key==='northGate'?2.68:7.5;
      for(let v=-9;v<=9;v++)assert.equal(hit(0,h,v),null,key+' centre passage');
      assert.ok(hit(key==='northGate'?5:8.4,h,0),key+' pier');
      assert.ok(hit(0,key==='northGate'?7:18,0),key+' lintel');
    }else assert.ok(hit(0,7,0),key+' main volume');
    system.update(site);
    assert.ok(mesh.visible);
  }
  system.update({x:9200,z:8000});
  assert.ok(root.children.every(o=>!o.visible));
  assert.ok(lights.length>50);
  system.dispose();
  assert.equal(root.children.length,0);
  console.log(quality,Object.values(count).reduce((a,b)=>a+b,0),'triangles',lights.length,'lamps',count);
}
if(process.argv.includes('--city')){
  const {mappedTaipei}=await import('../js/cities/geo-city.js');
  const city=await mappedTaipei('low',45291,url=>Uint8Array.from(gunzipSync(readFileSync(url))).buffer);
  try{
    for(const key of ['libertyGate','northGate','songshanAir']){
      const mesh=city.root.children.find(o=>o.userData.landmark===key);
      const points=[];
      if(key==='songshanAir'){
        for(let i=-1280;i<=1280;i+=8)points.push(new Vector3(2775.86+i,8,-2835.71+i*.03894));
      }else{
        for(let i=-14;i<=(key==='libertyGate'?365:14);i++)points.push(mesh.localToWorld(new Vector3(0,key==='libertyGate'?7.5:2.68,i)));
      }
      for(const p of points){
        city.update({...p,reduced:true});
        const hit=city.probe(p.x,p.y,p.z,1.6);
        assert.equal(hit,null,key+' obstruction at '+p.toArray()+' '+JSON.stringify(hit));
      }
      console.log(key,points.length,'clear flight samples');
    }
  }finally{city.dispose();}
}
