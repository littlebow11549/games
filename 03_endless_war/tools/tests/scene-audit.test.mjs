import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const T=await import('three');
const { auditOn,auditTiles,detailMaterial,installSceneAudit,surfaceRole }=await import('../../js/world/scene-audit.js');
const { texturePath }=await import('../../js/world/terrain-art.js');

test('Audit is opt-in. All eleven dungeons preload district-specific AR118 textures.',()=>{
  const old=globalThis.location;
  try {
    for (const [search,enabled] of [['',false],['?terrain=new',false],['?auditScene=0',false],['?auditScene=1',true]]) {
      globalThis.location={search};
      assert.equal(auditOn(),enabled);
    }
  } finally {if(old)globalThis.location=old;else delete globalThis.location;}
  const base=new URL('../../',import.meta.url);
  const files=readdirSync(new URL('levels/',base)).filter(f=>f.endsWith('.dungeon.json'));
  assert.equal(files.length,11);
  for(const file of files)for(const name of auditTiles(file.slice(0,3))){
    const path=texturePath(name);
    assert.ok(statSync(new URL(path,base)).size>0);
    assert.equal(path,'review/ew-audit/materials/'+name+'.webp');
    const webp=readFileSync(new URL(path,base));
    assert.equal(webp.toString('ascii',12,16),'VP8 ');
    assert.deepEqual([webp.readUInt16LE(26),webp.readUInt16LE(28)],[1024,1024]);
  }
});

test('Preserve PBR decks, actors and transparent effects',()=>{
  const mat=new T.MeshStandardMaterial(), mesh=new T.Mesh(new T.BoxGeometry(),mat);
  mesh.name='Pipe_pipeA';
  assert.equal(surfaceRole('4-2',mesh,mat),'steel');
  mesh.name='MinerHeads';
  assert.equal(surfaceRole('4-1',mesh,mat),undefined);
  mesh.name='Deck_pit';
  mat.customProgramCacheKey=()=> 'AR107-v2-pbr-mine-deck';
  assert.equal(surfaceRole('4-1',mesh,mat),undefined);
  mat.customProgramCacheKey=()=> 'base';
  mat.transparent=true;
  assert.equal(surfaceRole('4-1',mesh,mat),undefined);
  mesh.geometry.dispose();mat.dispose();
});

test('No UVs required. Isolate shared materials, retain AR107, restore and free on exit.',()=>{
  const scene=new T.Scene(), group=new T.Group();
  group.name='CoreFurnace';scene.add(group);
  const geo=new T.BoxGeometry(),mat=new T.MeshStandardMaterial();
  geo.deleteAttribute('uv');
  const pipe=new T.InstancedMesh(geo,mat,4),actor=new T.Mesh(geo,mat);
  pipe.name='Pipe_pipeB';
  mat.onBeforeCompile=s=>{s.uniforms.ar107Mix={value:0};};
  group.add(pipe);scene.add(actor);
  const stage={id:'4-2',g:{scene}};
  const stub={width:1,height:1,getContext:()=>({getImageData:()=>({data:[122,135,123,255]})})};
  const audit=installSceneAudit(stage,()=>stub);
  assert.deepEqual(audit.missing,[]);
  assert.equal(audit.entries.length,1);
  assert.notEqual(pipe.material,mat);
  assert.equal(actor.material,mat);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <lights_physical_fragment>'};
  pipe.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/instanceMatrix/);
  assert.match(shader.fragmentShader,/1\.-ar107Mix/);
  assert.match(shader.fragmentShader,/texture2D\(ewDetail/);
  mat.emissiveIntensity=.04;
  pipe.material.onBeforeRender();
  assert.equal(pipe.material.emissiveIntensity,.04);
  let freed=0;
  shader.uniforms.ewDetail.value.addEventListener('dispose',()=>freed++);
  audit.setEnabled(false);
  assert.equal(shader.uniforms.ewAmount.value,0);
  audit.setEnabled(true);
  assert.ok(shader.uniforms.ewAmount.value>0);
  audit.dispose();
  assert.equal(pipe.material,mat);
  assert.equal(freed,1);
  const fallback=installSceneAudit(stage,()=>undefined);
  assert.deepEqual(fallback.missing,auditTiles('4-2'));
  assert.equal(pipe.material,mat);
  fallback.dispose();
  geo.dispose();mat.dispose();
});

test('District facade detail precedes authored seams and gloss. PRISM remains independent.',()=>{
  const src=readFileSync(new URL('../../js/world/master-district.js',import.meta.url),'utf8');
  const fragmentShader=src.match(/const fragmentShader=`([\s\S]*?)`;/)[1];
  const scene=new T.Scene(), group=new T.Group();
  group.name='TidalDistrict';scene.add(group);
  const geo=new T.BufferGeometry();
  geo.setAttribute('pigment',new T.Float32BufferAttribute([1,1,1,1],4));
  const mat=new T.ShaderMaterial({fragmentShader});
  const wall=new T.Mesh(geo,mat), other=new T.Mesh(geo,mat);
  wall.name='Facade_canal';other.name='Overhang_canal';
  group.add(wall,other);
  const stub={width:1,height:1,getContext:()=>({getImageData:()=>({data:[122,135,123,255]})})};
  const audit=installSceneAudit({id:'2-1',g:{scene}},()=>stub);
  assert.equal(audit.entries[0].role,'wood');
  assert.equal(other.material,mat);
  const shader=wall.material.fragmentShader;
  assert.ok(shader.includes('texture2D(ewDetail'));
  assert.ok(shader.indexOf('ewAmount*ewHeight')<shader.indexOf('gloss*.63'));
  assert.ok(shader.includes('fissure') && shader.includes('scratch') && shader.includes('if(tint.a>.5)'));
  assert.equal(surfaceRole('6-1',wall,mat),undefined);
  mat.defines.PRISM=1;
  assert.equal(surfaceRole('2-1',wall,mat),undefined);
  audit.dispose();
  assert.equal(wall.material,mat);
  geo.dispose();mat.dispose();
});

const stubImage={width:1,height:1,getContext:()=>({getImageData:()=>({data:[122,135,123,255]})})};

test('AR118 queues only five district sheets and allows retry without affecting default terrain',async t=>{
  const old={location:globalThis.location,document:globalThis.document,Image:globalThis.Image,EW:globalThis.EW};
  const {prepareSurfaces,auditSource}=await import('../../js/world/terrain-art.js');
  const requested=[];let active=0,limit=0,fail=true;
  t.mock.method(console,'warn',()=>{});
  try{
    globalThis.location={search:'?auditScene=1'};
    globalThis.EW={VERSION:'test'};
    globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}})})};
    globalThis.Image=class {
      async decode(){
        requested.push(this.src);active++;limit=Math.max(active,limit);
        await Promise.resolve();active--;
        if(fail&&this.src.includes('jade.webp')) throw Error('offline');
      }
    };
    await prepareSurfaces('5-1');
    assert.equal(requested.length,5);
    assert.equal(limit,2);
    assert.ok(requested.every(src=>src.startsWith('review/ew-audit/materials/')));
    assert.equal(auditSource('jade'),undefined);
    fail=false;await prepareSurfaces('5-2');
    assert.equal(requested.length,6);
    assert.equal(auditSource('jade').width,1024);
    location.search='';
    await prepareSurfaces('5-1');
    assert.equal(auditSource('jade'),undefined);
  }finally{Object.assign(globalThis,old);}
});

test('Late train, statue and harbour GLB retain native normal maps and release listeners',()=>{
  for (const id of ['2-1','3-1']) {
    const scene=new T.Scene(), root=new T.Group(), host=new T.Group();
    root.name=id==='2-1'?'TidalDistrict':'StormCity';
    host.name='prop_stormtrain_car';root.add(host);scene.add(root);
    const audit=installSceneAudit({id,g:{scene}},()=>stubImage);
    const geo=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({normalMap:new T.Texture()});
    const incoming=()=>{
      const group=new T.Group();
      group.name='BoathouseFishingBoat';group.add(new T.Mesh(geo,mat));
      (id==='2-1'?root:host).add(group);
    };
    incoming();
    assert.equal(audit.entries.length,1);
    assert.equal(audit.entries[0].late,true);
    assert.equal(audit.entries[0].type,'native');
    assert.equal(audit.entries[0].mat,mat);
    audit.dispose();
    incoming();
    assert.equal(audit.entries.length,0);
    geo.dispose();mat.normalMap.dispose();mat.dispose();
  }
});

test('Dynamic opacity remains simulation-driven. Warning colours are not treated as glass.',()=>{
  const scene=new T.Scene(),root=new T.Group();
  root.name='KunlunCore';scene.add(root);
  const geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial({transparent:true,opacity:.4});
  const pane=new T.Mesh(geo,mat), cue=new T.Mesh(geo,mat);
  pane.name='DayGlass';cue.name='ReadSpots';root.add(pane,cue);
  const audit=installSceneAudit({id:'5-1',g:{scene}},()=>stubImage);
  assert.equal(audit.entries[0].role,'jade');
  assert.notEqual(pane.material,mat);
  assert.equal(cue.material,mat);
  mat.opacity=.15;pane.material.onBeforeRender();
  assert.equal(pane.material.opacity,.15);
  const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <alphamap_fragment>',uniforms:{}};
  pane.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/diffuseColor.rgb/);
  assert.doesNotMatch(shader.fragmentShader,/roughnessFactor/);
  audit.dispose();geo.dispose();mat.dispose();
});

test('Standalone detail owner reuses the full source albedo and frees only its own texture',()=>{
  const map=new T.Texture(), source=new T.MeshStandardMaterial({map});
  const material=detailMaterial(source,'basalt',stubImage,.23);
  assert.equal(material.map,map);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <lights_physical_fragment>'};
  material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/ewGradient/);
  assert.match(shader.fragmentShader,/roughnessFactor/);
  assert.equal(shader.uniforms.ewAmount.value,.23);
  let releases=0, shared=0;
  shader.uniforms.ewDetail.value.addEventListener('dispose',()=>releases++);
  map.addEventListener('dispose',()=>shared++);
  material.dispose();
  assert.equal(releases,1);
  assert.equal(shared,0);
  source.dispose();map.dispose();
});
