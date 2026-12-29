// node tools/tests/beast-skin.cjs http://127.0.0.1:8638
// Samples actual runtime rigs on both sides of the auditMotion switch.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
  try{
    for(const far of [false,true]){
      const page=await browser.newPage();
      await page.route('**/beast.html*',r=>r.fulfill({contentType:'text/html',body:`
        <script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js"}}</script>
        <script>window.EW={VERSION:"test"}</script><body></body>`}));
      await page.goto(process.argv[2]+'/beast.html?auditMotion=1&ar112='+(far?'far':'near'));
      const result=await page.evaluate(async far=>{
        const T=await import('three'), beasts=await import('./js/world/tripo4.js'), dragons=await import('./js/world/ar112.js');
        await dragons.prepare('5-2');
        const check=(x,msg)=>{if(!x)throw Error(msg)};
        const metrics={};
        for(const candidate of [false,true]){
          const d=dragons.zhulong(candidate?undefined:false), eye=d.eyes[0];
          const eyePose=()=>[...eye.scale,...eye.position,...eye.quaternion];
          const f={mesh:new T.Group(),state:'free',x:0,z:0};
          const tick=(night)=>d.animate(f,1/60,0,night,true);
          tick(0);const initial=eyePose();
          for(let i=0;i<30;i++)tick(1);
          const closed=eyePose();
          for(let i=0;i<30;i++)tick(0);
          const opened=eyePose();
          const error=a=>Math.hypot(...a.map((n,i)=>n-initial[i]));
          metrics['dragon'+candidate]=[error(closed),error(opened)];
          if(candidate)check(d.eyes.every(b=>Math.abs(b.scale.y-eye.scale.y)<1e-5),'eyelid asymmetry');
          d.rig.free();
        }
        for(const key of ['pao','mini','kui','di']){
          await beasts.prepare(key,far);
          let original,originalWeight,originalIndex,jawWeights;
          for(const candidate of [false,true]){
            const rig=beasts.make(key,null,candidate?undefined:false);
            let mesh;rig.root.traverse(node=>{if(node.isSkinnedMesh)mesh=node});
            const geo=mesh.geometry,{position:p,skinIndex:j,skinWeight:w}=geo.attributes;
            const v=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i));
            const jaw=mesh.skeleton.bones.findIndex(b=>/jaw|mandible/i.test(b.name));
            const jawWeight=i=>[0,1,2,3].reduce((s,k)=>s+(j.getComponent(i,k)===jaw?w.getComponent(i,k):0),0);
            if(!candidate){
              original=geo;originalWeight=w.array.slice();originalIndex=j.array.slice();
              jawWeights=v.map((_,i)=>jawWeight(i));
            }else{
              check(originalWeight.every((n,i)=>n===original.attributes.skinWeight.array[i]),'source skin mutated');
              check(originalIndex.every((n,i)=>n===original.attributes.skinIndex.array[i]),'source joints mutated');
              check(jawWeights.every((n,i)=>n===jawWeight(i)),'jaw weights changed');
              const seams=new Map();
              v.forEach((point,i)=>{
                const id=point.toArray().join(',');
                let sum=0;const parts=[];
                for(let k=0;k<4;k++){
                  const value=w.getComponent(i,k);sum+=value;
                  if(value>0)parts.push(j.getComponent(i,k)+'='+value);
                  check(value>=0&&j.getComponent(i,k)<mesh.skeleton.bones.length,'bad weight');
                }
                check(Math.abs(sum-1)<1e-5,'weight sum');
                const signature=parts.sort().join(',');
                check(!seams.has(id)||signature===seams.get(id),'UV duplicate split');
                seams.set(id,signature);
              });
            }
            const lips=v.map((_,i)=>jawWeight(i)>.01);
            let max=0,heavy=0,edge;
            const edges=[];
            for(let i=0;i<geo.index.count;i++){
              const a=geo.index.getX(i),b=geo.index.getX(i%3===2?i-2:i+1);
              if(lips[a]||lips[b])continue;
              edges.push([a,b,v[a].distanceTo(v[b])]);
            }
            const params={hit:0,move:0,wind:0,hurt:0,down:0,dt:1/60,id:'skill'};
            function sample(){
              rig.animate(params);
              for(let i=0;i<p.count;i++)mesh.getVertexPosition(i,v[i]);
              for(const [a,b,len] of edges){
                const stretch=v[a].distanceTo(v[b])/len;
                if(stretch>max){max=stretch;edge=[a,b].map(i=>mesh.skeleton.bones[j.getX(i)].name)}
                if(stretch>2)heavy++;
              }
            }
            sample();
            for(let i=1;i<=24;i++){params.move=1;params.dt=1/24;sample()}
            params.move=0;
            for(let i=1;i<=12;i++){params.wind=i/12;sample()}
            params.wind=0;params.hit=1;sample();params.hit=0;
            for(let i=1;i<=20;i++)sample();
            for(let i=1;i<=24;i++){params.down=i/24;sample()}
            metrics[key+candidate]={max,heavy,edge};
          }
        }
        return metrics;
      },far);
      console.log(JSON.stringify({far,...result}));
      assert.ok(result.dragontrue[0]>.9&&result.dragontrue[1]<1e-5,'eye must reopen by day');
      for(const key of ['pao','mini']){
        assert.ok(result[key+'true'].max < result[key+'false'].max,key+' peak');
        assert.ok(result[key+'true'].heavy < result[key+'false'].heavy,key+' stretches');
      }
      assert.equal(result.kuitrue.heavy+result.ditrue.heavy,0);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
