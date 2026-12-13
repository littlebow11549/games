import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const {bridgeSpans,bridgeEdges,districtKey}=await import('../../js/world/district.js');
const {buildMap}=await import('../../js/world/dungeon.js');

for (const [i,id] of ['1-1','1-2','2-1','2-2'].entries()){
  test(id+' 的橋面接到兩端門檻，外欄不橫斷路口',()=>{
    const map=buildMap(readJson('levels/'+id+'.dungeon.json'));
    assert.equal(districtKey(id),'_district_'+i);
    const before=JSON.stringify(map);
    const spans=bridgeSpans(map), edges=bridgeEdges(map);
    for (const l of map.links){
      const path=spans.filter(e=>e.link===l.i);
      assert.deepEqual(path[0].a,l.pa);
      assert.deepEqual(path.at(-1).b,l.pb);
      for(const [n,seg] of path.entries()){
        assert.ok(seg.length>0 && (seg.a.x===seg.b.x || seg.a.z===seg.b.z));
        if(n)assert.deepEqual(path[n-1].b,seg.a);
      }
    }
    assert.ok(edges.length);
    for (const {x,z,sign,ux,uz} of edges){
      const a=x+.05*sign*uz,b=z-.05*sign*ux;
      assert.ok(!map.walk.some(r=>a>r.x0&&a<r.x1&&b>r.z0&&b<r.z1));
    }
    assert.equal(JSON.stringify(map),before);
  });
}
