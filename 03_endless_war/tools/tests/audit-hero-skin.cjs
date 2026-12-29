// node tools/tests/audit-hero-skin.cjs http://127.0.0.1:8079 > skin.json
// Compare both weight fields at identical poses. Include UV-split vertices.
// Numbers are absolute edge growth in cm, not penetration or joint rotation.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath:process.env.CHROME || '/usr/bin/chromium', args:['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] + '/review/ew-audit/motion/?scan=1');
    const results = await page.evaluate(async () => {
      const M = await import('./motion.js'), T = await import('three');
      const v = new T.Vector3(), u = v.clone(), all = [];
      for(const def of M.heroes) {
        const old = await M.actor(def,'game',false), actor = await M.actor(def,'game',true);
        const body = a => a.a.model.getObjectByProperty('isSkinnedMesh',true);
        const mesh=body(actor), geometries=[body(old).geometry,mesh.geometry];
        const { position:pos, skinWeight:w, skinIndex:ix } = mesh.geometry.attributes;
        const tris=mesh.geometry.index.array, n=pos.count, xyz=new Float32Array(n*3);
        const edges=[], maps=geometries.map(()=>new Float32Array(tris.length));
        let changed=0, frames=0, error=0;
        for(let i=0;i<n;i++){
          const attrs=geometries[0].attributes;
          let sum=0, diff=false;
          for(let k=0;k<4;k++){
            sum+=w.getComponent(i,k);
            if(w.getComponent(i,k)!==attrs.skinWeight.getComponent(i,k) || ix.getComponent(i,k)!==attrs.skinIndex.getComponent(i,k))diff=true;
          }
          if(diff)changed++;
          error=Math.max(error,Math.abs(sum-1));
        }
        for(let j=0;j<tris.length;j++){
          const a=tris[j], b=tris[j%3===2?j-2:j+1];
          edges.push([a,b,v.fromBufferAttribute(pos,a).distanceTo(u.fromBufferAttribute(pos,b))]);
        }
        for(const route of M.routes(def)){
          M.cue(actor,route);
          for(let f=0;f<20;f++){
            M.tick(actor,.035);
            if(f%3)continue;
            actor.mesh.updateMatrixWorld(true);
            frames++;
            for(let mode=0;mode<2;mode++){
              mesh.geometry=geometries[mode];
              const scale=mesh.matrixWorld.getMaxScaleOnAxis();
              for(let i=0;i<n;i++)mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).toArray(xyz,3*i);
              for(let j=0;j<edges.length;j++){
                const [a,b,length]=edges[j];
                const growth=(v.fromArray(xyz,a*3).distanceTo(u.fromArray(xyz,b*3))-length*scale)*100;
                maps[mode][j]=Math.max(maps[mode][j],growth);
              }
            }
          }
        }
        const peak=maps.map(m=>m.reduce((best,x,j)=>x>m[best]?j:best,0));
        const round=x=>Math.round(100*x)/100;
        all.push({id:def.id,bones:mesh.skeleton.bones.length,vertices:n,changed,error,frames,
          before:round(maps[0][peak[0]]),after:round(maps[1][peak[1]]),
          originalEdge:edges[peak[0]].slice(0,2),sameEdgeAfter:round(maps[1][peak[0]])});
      }
      return all;
    });
    console.log(JSON.stringify(results,null,2));
    for(const row of results){
      assert.equal(row.bones,65);
      assert.ok(row.error<.00001,row.id);
      if(['shenting','baizhi'].includes(row.id))assert.equal(row.before,row.after);
      else assert.ok(row.after<row.before && row.changed>0,row.id);
    }
    assert.equal(results.length,6);
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e);process.exitCode=1; });
