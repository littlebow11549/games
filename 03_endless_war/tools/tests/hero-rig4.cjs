// node tools/tests/hero-rig4.cjs http://127.0.0.1:8079 > skin.json
// Compare both weight fields at identical poses. Include UV-split vertices.
// Numbers are absolute edge growth in cm, not penetration or joint rotation.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath:process.env.CHROME || '/usr/bin/chromium', args:['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] + '/review/ew-audit/motion/?scan=1');
    const results = await page.evaluate(async dense => {
      const M = await import('./motion.js'), T = await import('three');
      const v = new T.Vector3(), u = v.clone(), all = [];
      for(const def of M.heroes) {
        history.replaceState(null,'','?scan=1&rig4=0');
        const old=await M.actor(def,'game',true);
        history.replaceState(null,'','?scan=1');
        const actor=await M.actor(def,'game',true);
        history.replaceState(null,'','?scan=1&rig4=1');
        const enabled=await M.actor(def,'game',true);
        const body = a => a.a.model.getObjectByProperty('isSkinnedMesh',true);
        const mesh=body(actor), geometries=[body(old).geometry,mesh.geometry];
        const { position:pos, skinWeight:w, skinIndex:ix } = mesh.geometry.attributes;
        const tris=mesh.geometry.index.array, n=pos.count, xyz=new Float32Array(n*3);
        const edges=[], maps=geometries.map(()=>new Float32Array(tris.length));
        let changed=0, frames=0, error=0, newSeams=0;
        const seen=new Map(), edited=new Uint8Array(n), collapsed=[0,0], reversed=[0,0];
        const attrs=geometries[0].attributes;
        for(const key of ['position','skinIndex','skinWeight']){
          const ref=mesh.geometry.attributes[key].array, on=body(enabled).geometry.attributes[key].array;
          if(!ref.every((x,i)=>x===on[i]))throw Error('rig4=1 drift '+key);
        }
        const seam=(attrs,i,b)=>[attrs.skinWeight,attrs.skinIndex].some(a=>
          [0,1,2,3].some(k=>a.getComponent(i,k)!==a.getComponent(b,k)));
        for(let i=0;i<n;i++){
          const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].join(',');
          const twin=seen.get(key);
          if(twin===undefined)seen.set(key,i);
          else if(seam(mesh.geometry.attributes,i,twin)&&!seam(attrs,i,twin))newSeams++;
          let sum=0, diff=false;
          for(let k=0;k<4;k++){
            sum+=w.getComponent(i,k);
            if(w.getComponent(i,k)!==attrs.skinWeight.getComponent(i,k) || ix.getComponent(i,k)!==attrs.skinIndex.getComponent(i,k))diff=true;
          }
          if(diff){changed++;edited[i]=1;}
          error=Math.max(error,Math.abs(sum-1));
        }
        for(let j=0;j<tris.length;j++){
          const a=tris[j], b=tris[j%3===2?j-2:j+1];
          edges.push([a,b,v.fromBufferAttribute(pos,a).distanceTo(u.fromBufferAttribute(pos,b))]);
        }
        // Face normal vs. skin-transformed bind normal. Only changed faces
        // are relevant. A negative dot flags a possible fold, not a collision.
        const a=v.clone(),b=v.clone(),c=v.clone(),normal=v.clone(),tmp=v.clone();
        const faces=[];
        for(let j=0;j<tris.length;j+=3){
          const i=tris[j],l=tris[j+1],m=tris[j+2];
          if(!(edited[i]||edited[l]||edited[m]))continue;
          a.fromBufferAttribute(pos,i);
          b.fromBufferAttribute(pos,l).sub(a);
          c.fromBufferAttribute(pos,m).sub(a);
          const cross=b.cross(c).clone();
          if(cross.length()>1e-10)faces.push({verts:[i,l,m],cross});
        }
        const skin=mesh.skeleton;
        for(const route of M.routes(def)){
          M.cue(actor,route);
          for(let f=0;f<20;f++){
            M.tick(actor,.035);
            if(!dense&&f%3)continue;
            actor.mesh.updateMatrixWorld(true);
            frames++;
            const matrices=skin.bones.map((bone,k)=>new T.Matrix3().setFromMatrix4(
              mesh.matrixWorld.clone().multiply(mesh.bindMatrixInverse).multiply(bone.matrixWorld)
                .multiply(skin.boneInverses[k]).multiply(mesh.bindMatrix)));
            for(let mode=0;mode<2;mode++){
              mesh.geometry=geometries[mode];
              const scale=mesh.matrixWorld.getMaxScaleOnAxis();
              for(let i=0;i<n;i++)mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).toArray(xyz,3*i);
              const {skinWeight:weights,skinIndex:bones}=mesh.geometry.attributes;
              for(const {verts,cross} of faces){
                a.fromArray(xyz,3*verts[0]);
                b.fromArray(xyz,3*verts[1]).sub(a);
                c.fromArray(xyz,3*verts[2]).sub(a);
                b.cross(c);
                if(b.length()<.05*cross.length()*scale*scale)collapsed[mode]++;
                normal.set(0,0,0);
                for(const i of verts)for(let k=0;k<4;k++){
                  const wt=weights.getComponent(i,k);
                  if(wt)normal.addScaledVector(tmp.copy(cross).applyMatrix3(matrices[bones.getComponent(i,k)]),wt);
                }
                if(b.dot(normal)<0)reversed[mode]++;
              }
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
        all.push({id:def.id,bones:mesh.skeleton.bones.length,vertices:n,changed,error,frames,newSeams,faceSamples:faces.length*frames,collapsed,reversed,
          before:round(maps[0][peak[0]]),after:round(maps[1][peak[1]]),
          originalEdge:edges[peak[0]].slice(0,2),sameEdgeAfter:round(maps[1][peak[0]])});
      }
      return all;
    },!!process.env.DENSE);
    console.log(JSON.stringify(results,null,2));
    for(const row of results){
      assert.equal(row.bones,65);
      assert.equal(row.newSeams,0);
      assert.ok(row.error<.00001,row.id);
      assert.ok(row.after<row.before && row.changed>0,row.id);
    }
    assert.equal(results.length,6);
    for(const metric of ['reversed','collapsed']){
      const totals=[0,1].map(k=>results.reduce((sum,row)=>sum+row[metric][k],0));
      assert.ok(totals[1]<totals[0],metric);
    }
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e);process.exitCode=1; });
