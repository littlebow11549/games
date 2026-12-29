import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const T=await import('three');
const { prepareCityView, serviceTier, shoreRelief }=await import('../../js/world/city-props.js');
const { buildMap }=await import('../../js/world/dungeon.js');
import {readJson} from './helpers.mjs';

for(const [stage,room] of [['1-1','plaza'],['1-2','boss']]) {
  test(stage+' static detail bounds retain all visible instances and colours across camera moves',()=>{
    const map=buildMap(readJson('levels/'+stage+'.dungeon.json'));
    const group=new T.Group();
    serviceTier(group,map,stage==='1-2',[],null);
    shoreRelief(group,map,o=>o);
    const batches=group.children.filter(m=>m.userData.staticCityBatch);
    assert.ok(batches.length>=4);
    const items=batches.map(mesh=>{
      mesh.geometry.computeBoundingBox();
      return Array.from({length:mesh.count},(_,i)=>{
        const m=new T.Matrix4(), c=new T.Color();
        mesh.getMatrixAt(i,m);
        if(mesh.instanceColor)mesh.getColorAt(i,c);
        return {m,c,box:mesh.geometry.boundingBox.clone().applyMatrix4(m)};
      });
    });
    const update=prepareCityView(group);
    const focus=map.byId[room];
    const camera=new T.PerspectiveCamera(55,390/844,.1,150);
    for(const [x,z,aspect] of [[focus.cx,focus.cz,.46],[0,-300,2],[focus.cx+9,focus.cz+7,2],[focus.cx,focus.cz,.46]]){
      camera.aspect=aspect;camera.updateProjectionMatrix();
      camera.position.set(x,20,z+14);camera.lookAt(x,0,z);
      update(camera);
      const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      let total=0,drawn=0;
      for(const [j,mesh] of batches.entries()){
        const version=mesh.instanceMatrix.version;
        update(camera);
        assert.equal(mesh.instanceMatrix.version,version);
        const visible=items[j].filter(item=>frustum.intersectsBox(item.box.clone().expandByScalar(.15)));
        assert.equal(mesh.count,visible.length);
        total+=items[j].length;drawn+=mesh.count;
        for(const [i,{m,c}] of visible.entries()){
          const actual=new T.Matrix4();mesh.getMatrixAt(i,actual);
          assert.ok(m.equals(actual));
          if(mesh.instanceColor){
            const colour=new T.Color();mesh.getColorAt(i,colour);
            assert.ok(colour.equals(c));
          }
        }
      }
      assert.ok(drawn<total);
      if(z===-300)assert.equal(drawn,0);
      else assert.ok(drawn>0);
    }
  });
}
