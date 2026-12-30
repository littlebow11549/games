import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const T=await import('three');
const { dressBattleCourts }=await import('../../js/world/maze-surfaces.js');

function district(id,search) {
  const scene=new T.Scene(),geo=new T.PlaneGeometry(),map=new T.Texture();
  const mat=new T.MeshStandardMaterial({map}),untouched=new T.MeshStandardMaterial({map});
  mat.customProgramCacheKey=()=> 'native';
  mat.onBeforeCompile=s=>{s.fragmentShader='// native pass\n'+s.fragmentShader;};
  const old=mat.onBeforeCompile;
  const a=new T.Mesh(geo,mat),b=a.clone(),prop=new T.Mesh(geo,untouched);
  a.visible=false;
  if(id[0]==='2'||id[0]==='6') mat.userData.courtFinish='continuous';
  else a.name=b.name='Deck_start';
  scene.add(a,b,prop);
  const prev=globalThis.location;
  try {
    globalThis.location={search};
    dressBattleCourts({id,g:{scene}});
  } finally {
    if(prev===undefined)delete globalThis.location;
    else globalThis.location=prev;
  }
  assert.equal(untouched.onBeforeCompile,T.Material.prototype.onBeforeCompile);
  assert.equal(a.material,b.material);
  assert.equal(mat.map,map);
  assert.equal(scene.children.length,3);
  return {mat,old};
}

test('Playable floor effects require both preview flags and preserve the station pair',()=>{
  for(const q of ['', '?battle=1','?look=film','?battle=0&look=film']){
    const {mat,old}=district('2-1',q);
    assert.equal(mat.onBeforeCompile,old);
  }
  for(const id of ['1-1','1-2']){
    const {mat,old}=district(id,'?battle=1&look=film');
    assert.equal(mat.onBeforeCompile,old);
  }
});

test('Each later district adds one lighting response after the native pass on shared decks',()=>{
  const fragments=new Set();
  for(const id of ['2-1','2-2','3-1','3-2','4-1','4-2','5-1','5-2','6-1']){
    const {mat}=district(id,'?battle=1&look=film');
    const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
    mat.onBeforeCompile(shader);
    assert.ok(mat.customProgramCacheKey().startsWith('native|court-'+id));
    assert.match(shader.vertexShader,/floorPoint=instanceMatrix/);
    assert.equal(shader.fragmentShader.match(/vec3 lit,shine;/g)?.length,1);
    assert.match(shader.fragmentShader,/native pass/);
    assert.match(shader.fragmentShader,/#include <opaque_fragment>/);
    assert.doesNotMatch(shader.fragmentShader,/texture2D|sampler2D/);
    fragments.add(shader.fragmentShader);
  }
  assert.equal(fragments.size,9);
});

const fixtures={
  '2-1':'','2-2':'','3-1':'Rails_steel','3-2':'Rails_wood',
  '4-1':'Berms','4-2':'Gantries','5-1':'Walks','5-2':'Parapets','6-1':''
};
for (const [id,name] of Object.entries(fixtures)) test(id+' compacts only static fixtures and restores colour and transform on return',()=>{
  const scene=new T.Scene(),group=new T.Group();
  group.position.set(20,0,0);scene.add(group);
  const stage={id,g:{scene}};
  const geometry=new T.BoxGeometry(),material=new T.MeshStandardMaterial();
  const rail=new T.InstancedMesh(geometry,material,10);
  rail.name=name;
  if(!name) rail.userData.staticCityBatch=true;
  const matrices=[],colours=[];
  for (let i=0;i<10;i++){
    const matrix=new T.Matrix4().makeTranslation(-5+i,0,0),colour=new T.Color(i/10,.3,.7);
    rail.setMatrixAt(i,matrix);rail.setColorAt(i,colour);
    matrices.push(matrix);colours.push(new T.Color().fromArray(rail.instanceColor.array,3*i));
  }
  const caster=rail.clone(),moving=rail.clone(),glass=rail.clone();
  caster.castShadow=true;
  moving.name='LightFloors';moving.userData.staticCityBatch=false;
  glass.material=material.clone();glass.material.transparent=true;
  rail.visible=false;
  group.add(rail,caster,moving,glass);
  const prev=globalThis.location;
  try {
    globalThis.location={search:'?battle=1&look=film'};
    dressBattleCourts(stage);
  } finally {
    if(prev===undefined)delete globalThis.location;
    else globalThis.location=prev;
  }
  rail.visible=true;
  const camera=new T.OrthographicCamera(-.85,.85,.85,-.85,.01,30);
  for (const i of [8,-200,1,8]) {
    const lift=id==='3-2'?(i===1?-9:9):0;
    group.position.y=lift;
    camera.position.set(15+i,lift,8);
    stage.battleView(camera);
    for (const skip of [caster,moving,glass]) assert.equal(skip.count,10);
    if (i<0) {assert.equal(rail.count,0);continue;}
    assert.equal(rail.count,3);
    for(let j=0;j<3;j++){
      const matrix=new T.Matrix4(),colour=new T.Color();
      rail.getMatrixAt(j,matrix);rail.getColorAt(j,colour);
      assert.ok(matrix.equals(matrices[i-1+j]));
      assert.ok(colour.equals(colours[i-1+j]));
    }
    const version=rail.instanceMatrix.version;
    stage.battleView(camera);
    assert.equal(rail.instanceMatrix.version,version);
  }
});
