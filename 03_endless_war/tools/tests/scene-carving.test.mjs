import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const T=await import('three');
const { buildMap }=await import('../../js/world/dungeon.js');
const { Kit }=await import('../../js/world/storm-props.js');
const { bracketSites, carvedScene, casing, dressArchitecture }=await import('../../js/world/scene-carving.js');
const { dressBattleCourts }=await import('../../js/world/maze-surfaces.js');
const { auditTiles, surfaceRole }=await import('../../js/world/scene-audit.js');
function preview(search,fn){
  const original=globalThis.location;
  try {globalThis.location={search};return fn();}
  finally {if(original)globalThis.location=original;else delete globalThis.location;}
}
const flags='?look=film&battle=1';

test('Only the dual flag mills rigid large set pieces, preserving actors and luminous planes',()=>{
  for(const q of ['','?battle=1','?look=film',flags]){
    preview(q,()=>{
      assert.equal(carvedScene(),q===flags);
      for(const decor of [false,true])for(const role of ['steel','glow']){
        const kit=new Kit(decor);
        kit.box(role,0xffffff,0,0,0,1,1,1);
        assert.equal(kit.parts[role][0].attributes.position.count/3,
          q===flags&&decor&&role==='steel'?44:12);
      }
    });
  }
});

test('Chamfers keep the original box extents, outward normals and finite UVs',()=>{
  const g=casing(.88,.42,1.31);
  g.computeBoundingBox();
  assert.ok(g.boundingBox.getSize(new T.Vector3()).distanceTo(new T.Vector3(.88,.42,1.31))<1e-6);
  const p=new T.Vector3(),n=p.clone();
  for(let i=0;i<g.attributes.normal.count;i++){
    n.fromBufferAttribute(g.attributes.normal,i);
    p.fromBufferAttribute(g.attributes.position,i);
    assert.ok(n.dot(p)>0);
    assert.ok(Math.abs(n.length()-1)<1e-6);
  }
  assert.ok(g.attributes.uv.array.every(Number.isFinite));
});

const rooms={'1-1':'plaza','1-2':'boss','2-1':'harbor','2-2':'boss','3-1':'mill','3-2':'drumhall','4-1':'conveyor','4-2':'boss','5-1':'observatory','5-2':'boss','6-1':'frag1'};
for(const [id,roomId] of Object.entries(rooms))test(id+' brackets use closed edges and the correct shared surface without changing room data',()=>preview(flags,()=>{
  const d=readJson('levels/'+id+'.dungeon.json'),map=buildMap(d);
  const scene=new T.Scene(),group=new T.Group(),floorOf={};
  const stage={id,map,g:{scene},tides:{floorOf}};
  for(const r of d.rooms)floorOf[r.id]=r.floor;
  if(id==='3-2')for(let i=1;i<=4;i++){
    const floor=new T.Group();floor.name='Floor'+i;scene.add(floor);
  }
  const before=JSON.stringify(map.walls),sites=bracketSites(map);
  assert.ok(sites.length>0);
  for(const {x,z} of sites){
    assert.ok(map.walls.some(w=>x>=w.x0&&x<=w.x1&&z>=w.z0&&z<=w.z1));
    for(const door of map.doors)assert.ok(Math.hypot(x-door.x,z-door.z)>1.5);
  }
  const owned=[];
  dressArchitecture(stage,group,o=>{owned.push(o);return o;});
  scene.add(group);
  assert.equal(JSON.stringify(map.walls),before);
  const batches=[];scene.traverse(o=>{if(o.isInstancedMesh)batches.push(o);});
  assert.equal(batches.length,id==='3-2'?4:1);
  assert.equal(batches.reduce((n,b)=>n+b.count,0),sites.length);
  assert.equal(new Set(batches.map(b=>b.geometry)).size,1);
  assert.ok(auditTiles(id).includes(surfaceRole(id,batches[0],batches[0].material)));
  const faces=batches[0].geometry.attributes.position.count/3;
  assert.ok(faces>200&&faces<500);
  dressBattleCourts(stage);
  const r=map.byId[roomId],cam=new T.PerspectiveCamera(55,390/844,.1,150);
  cam.position.set(r.cx,16,r.z0+14);cam.lookAt(r.cx,0,r.z0);
  stage.battleView(cam);
  const visible=batches.reduce((n,b)=>n+b.count,0);
  assert.ok(visible>0&&visible<sites.length);
  console.log(id,roomId,{sites:sites.length,faces,visible});
  owned.forEach(o=>o.dispose());
  assert.ok(batches.every(o=>!o.parent));
}));
