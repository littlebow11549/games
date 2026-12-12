import './register.mjs';
import { test } from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const T = await import('three');
const { GLTFLoader } = await import('../../vendor/three/loaders/GLTFLoader.js');
const { attachKaijuModel, SIGNATURE_MOVES } = await import('../../js/kaiju/model.js');

// Load the shipping GLBs. Only image decode & GPU drawing are stubbed; skin and pose evaluation are real.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width:1, height:1, close(){} });
const v=()=>new T.Vector3();
for(const [who,file] of [['p','model08.glb'],['c','beast01.glb']]) test('Signature choreography: '+file, async()=>{
 const b=fs.readFileSync(new URL('../../assets/runtime/models/'+file,import.meta.url)),g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const sl={clientWidth:375,clientHeight:315,dataset:{},appendChild(){},classList:new Set(),getBoundingClientRect(){return{left:0,top:0,width:375,height:315}}};sl.classList.remove=sl.classList.delete;sl.classList.contains=sl.classList.has;
 const model=attachKaijuModel('zhuyan',sl,false,{side:who==='p'?'player':'enemy',load:async()=>g,makeRenderer:()=>({setPixelRatio(){},setSize(){},domElement:{setAttribute(){},addEventListener(){},removeEventListener(){},remove(){}},render(){},dispose(){}})});
 assert.equal(await model.ready,true);
 const get=n=>g.scene.getObjectByName(n).getWorldPosition(v());
 for(const kind of ['big','small']){
  assert.ok(model.playSignature(kind));
  const p=who==='p', n=p?'bone_15':kind==='big'?'L_Foot':'R_Hand';const start=get(n);
  const check=SIGNATURE_MOVES[who][kind];
  const right=p?null:get('R_Foot');
  const prep=who==='c'&&kind==='big'?425:who==='c'?470:225;
  for(let i=0;i<prep;i+=5)model.tick(Math.min(5,prep-i));
  const peak=get(n);
  if(!p && kind==='big') {assert.ok(peak.y-start.y>.17,peak.y-start.y);assert.ok(get('R_Foot').distanceTo(right)<.002);}
  if(!p && kind==='small')assert.ok(peak.y-start.y>.15,peak.y-start.y);
  if(p)assert.ok(peak.distanceTo(start)>(kind==='big'?.07:.02),peak.distanceTo(start));
  for(let i=prep;i<check.cue;i+=5)model.tick(Math.min(5,check.cue-i));
  const cue=get(n);const anchor=model.screenAnchor(kind);
  assert.ok(Number.isFinite(anchor.x)&&Number.isFinite(anchor.y));
  if(p && kind==='small') assert.ok(cue.distanceTo(start)>.07,cue.distanceTo(start));
  if(!p && kind==='big') assert.ok(Math.abs(cue.y-start.y)<.005,cue.y-start.y);
  if(!p && kind==='small') assert.ok(cue.distanceTo(peak)>.16);
  model.tick(check.ms-check.cue+4);assert.equal(sl.dataset.signature,undefined);
 }
 model.dispose();
});
