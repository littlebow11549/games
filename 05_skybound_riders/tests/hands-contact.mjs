// node tests/hands-contact.mjs [low|medium|high]
// Signed contact at the visible mesh, in millimetres. Use a vertical ray
// from every boot vertex to the nearest step or blade surface below the
// boot's ankle. This catches a sunk or floating sole even with exact IK.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Ray,Texture,TextureLoader,Vector3} from '../vendor/three/three.module.js';
import {createRider} from '../js/riders/index.js';
import {grips} from '../js/riders/turbines.js';

globalThis.fetch=async url=>new Response(readFileSync(url));
TextureLoader.prototype.loadAsync=async()=>new Texture();
const quality=process.argv[2]||'low';
const local=new Matrix4(),ray=new Ray(new Vector3(),new Vector3(0,-1,0));
const point=new Vector3(),hit=new Vector3();
function dominant(mesh,i) {
  return mesh.skeleton.bones[mesh.geometry.attributes.skinIndex.getX(i)].name;
}
function supports(mesh,base,pilot) {
  const indices=mesh.geometry.index.array,deck=[];
  local.copy(base.matrixWorld).invert().multiply(mesh.matrixWorld);
  const sample=i=>mesh.getVertexPosition(i,new Vector3()).applyMatrix4(local);
  for(let j=0;j<indices.length;j+=3) {
    const name=dominant(mesh,indices[j]);
    if(name!==(pilot?'Windrider':'Jade sword'))continue;
    const a=sample(indices[j]),b=sample(indices[j+1]),c=sample(indices[j+2]);
    if(pilot){
      if(Math.min(a.y,b.y,c.y)>-.32)continue;
      if(Math.max(a.z,b.z,c.z)<.1||Math.min(a.z,b.z,c.z)>.48)continue;
      if(Math.max(Math.abs(a.x),Math.abs(b.x),Math.abs(c.x))<.18)continue;
    }
    deck.push({a,b,c});
  }
  assert(deck.length>0);
  return deck;
}
function readPads(actor,base,pilot,deck) {
  const mesh=actor.body;
  const feet=[Infinity,Infinity],hands=pilot?[Infinity,Infinity]:[];
  local.copy(base.matrixWorld).invert().multiply(mesh.matrixWorld);
  for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
    const name=dominant(mesh,i),side=name[0]==='L'?0:1;
    const foot=name.endsWith('.Foot');
    if(!foot&&(!pilot||!/[.](Hand|Fingers|Fingertips)$/.test(name)))continue;
    mesh.getVertexPosition(i,point).applyMatrix4(local);
    if(!foot) {
      const {x,y,z}=grips[side];
      if(Math.abs(point.x-x)>.064)continue;
      const gap=Math.hypot(point.y-y,point.z-z)-.026;
      hands[side]=Math.min(hands[side],gap*1000);
    }else{
      if(point.y>(pilot?-.35:-.932))continue;
      ray.origin.set(point.x,pilot?-.306:-.907,point.z);
      for(const {a,b,c} of deck)if(ray.intersectTriangle(a,b,c,false,hit)) {
        feet[side]=Math.min(feet[side],(point.y-hit.y)*1000);
      }
    }
  }
  return {feet,hands};
}

for(const id of ['blade','pilot']) {
  const pilot=id==='pilot',actor=createRider(id,quality,true);
  try {
    await actor.ready;
    assert.equal(actor.body.name,id+' • AR-122');
    const base=actor.root.getObjectByName(pilot?'Windrider':'Balance');
    let rest,deck,maxDrift=0;
    for(const [boost,turn,pitch,skill] of [[0,0,0,0],[1,0,0,0],[1,-.95,.86,1],[1,1,-.87,1]]) {
      actor.update({time:5,dt:0,speed:245,boost,turn,pitch,hit:0,skill,takeoff:1,reduced:false});
      actor.root.updateMatrixWorld(true);
      deck??=supports(actor.root.children[0],base,pilot);
      const pads=readPads(actor,base,pilot,deck);
      rest??=pads;
      for(const key of ['feet','hands'])for(const [i,d] of pads[key].entries()) {
        maxDrift=Math.max(maxDrift,Math.abs(d-rest[key][i]));
      }
    }
    assert(maxDrift<.1,'bodywork slipped relative to a hand or foot');
    assert(rest.feet.every(mm=>mm>(pilot?-1.5:-3.5)&&mm<1),'sole outside the contact surface');
    assert(rest.hands.every(mm=>Math.abs(mm)<2.35),'palm outside the handlebar');
    console.log(id,JSON.stringify({...rest,maxDrift},(k,v)=>typeof v==='number'?+v.toFixed(4):v));
  }finally{actor.dispose();}
}
