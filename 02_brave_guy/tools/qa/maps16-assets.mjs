import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {STAGES} from '../../js/story.js';
import {validateStageRelease} from '../../js/stage-art/cinematic-scene-pack.js';
const game=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const all=path.join(game,'assets/runtime/stage-art'),base=path.join(all,'cinematic');
const models=new Set();let placements=0;
const exists=p=>assert(fs.statSync(p).size>0,p);
function mesh(file){
 if(models.has(file))return;
 const b=fs.readFileSync(file);
 assert.equal(b.toString('ascii',0,4),'glTF',file);
 assert.equal(b.readUInt32LE(8),b.length,file);assert.equal(b.readUInt32LE(16),0x4e4f534a,file);
 const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 assert(j.meshes?.some(m=>m.primitives.some(p=>p.attributes.POSITION!==undefined)),file);
 assert(j.images?.length&&j.textures?.length&&j.materials?.some(m=>m.pbrMetallicRoughness?.baseColorTexture),file);
 models.add(file);
}
assert.equal(STAGES.length,16);
for(const {id} of STAGES){
 if(id!=='1-1'){exists(path.join(all,'routes',id,'walk.bin'));exists(path.join(all,'routes',id,'scene.json'));}
 if(id==='2-1'){
  for(const m of ['arch','tree','bridge','rock'])mesh(path.join(all,'night-tripo',m+'.glb'));
  for(const n of ['ground','bark','rock','leaves','canopy','herbs','riverstone','soil','walk-paint','moon-slate'])exists(path.join(all,'forest-volume',n+'.webp'));
  console.log(id,'four textured forest models and native route');
 }else{
  const m=validateStageRelease(JSON.parse(fs.readFileSync(path.join(base,id,'scene.json'))),id);
  exists(path.join(base,m.floor.map));if(m.perimeter)exists(path.join(base,m.perimeter.map));
  for(const p of m.props){mesh(path.join(base,p.glb));placements++;}
  console.log(id,m.props.length,'world placements',new Set(m.props.map(p=>p.glb)).size,'distinct textured models');
 }
}
const html=fs.readFileSync(path.join(game,'index.html'),'utf8'), js=fs.readFileSync(path.join(game,'js/main.js'),'utf8');
assert(js.includes("get('scene') || 'cinematic-v1'"));assert(!html.includes('unlock=all'));
for(const dir of ['pic/ui/brave_guy_ui16_主角頭像.webp','pic/concept/brave_guy_charactor02_小天使_正面.webp','pic/concept/brave_guy_charactor03_小幹譙_正面.webp'])exists(path.join(game,'assets/runtime/lossless',dir));
assert(!fs.readFileSync(path.join(game,'js/opening.js'),'utf8').includes('class="route-prologue"'));
assert.deepEqual(STAGES.find(s=>s.id==='3-1').mid.grant.split('+'),['transform','skill1']);
console.log('Verified:', placements,'regular placements,',models.size,'distinct textured GLBs including forest');
