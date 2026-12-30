import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const T=await import('three');
const { InkArts }=await import('../../js/combat/ink-arts.js');
const { INK }=await import('../../js/combat/ink-fx.js');

const face = {x:0,z:-1};
function cast(fx,id){
  const h={id,x:0,z:0,face,combo:2}, foe={x:0,z:-2,def:{height:1.5}};
  if(id==='baizhi'||id==='hailan'){
    const shot={team:'hero',hero:h,x:0,z:0,vx:0,vz:-14,r:.25};
    fx.shot(shot);
    for(let k=0;k<7;k++){shot.z-=14/60;fx.update(1/60);}
    shot.gone=true;
  }else if(id==='yueli')fx.daylight(h,{heavy:true},4);
  else fx.sweep(h,{heavy:true,hitbox:id==='shenting'?{shape:'rect',len:4,w:1}:{shape:'cone',r:2,arc:108}});
  fx.hit(id,foe,face,true);
}
for(const id of ['weiyan','shenting','baizhi','yueli','hailan','shipo']){
  test(id+' battle effects use finite attributes, retire and respect low motion',()=>{
    for(const reduce of [false,true]){
      const fx=new InkArts(new T.Scene(),()=>reduce);
      fx.battleStage=()=> '5-2';
      cast(fx,id);
      const geo=fx.mesh.geometry;
      fx.update(1/60);
      assert.equal(geo.instanceCount>0,!reduce);
      for(let i=0;i<90;i++){
        for(const a of Object.values(fx.attr))assert.ok(a.array.subarray(0,4*geo.instanceCount).every(Number.isFinite));
        fx.update(1/60);
      }
      assert.equal(geo.instanceCount,0);
      assert.equal(fx.fields.length,0);
    }
  });
}
test('rock finisher marks original radius, projectile contact does not change a hostile shot',()=>{
  const fx=new InkArts(new T.Scene());
  fx.battleStage=()=> '4-2';
  fx.sweep({id:'shipo',x:0,z:0,combo:2,face},{heavy:true,hitbox:{shape:'circle',r:2.4}});
  assert.equal(fx.items.find(o=>o.type===INK.RING).w*.9,2.4);
  const projectile={team:'foe',x:0,z:1,r:.25,vx:0,vz:-2};
  const a=new InkArts(new T.Scene()),b=new InkArts(new T.Scene());
  b.battleStage=fx.battleStage;
  a.shot(projectile);b.shot(projectile);assert.deepEqual(b.items,a.items);
});
