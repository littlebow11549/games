// node tools/tests/beast-r4-skin.cjs http://127.0.0.1:8638
// Samples actual runtime rigs on both sides of the rig4 switch.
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
      await page.goto(process.argv[2]+'/beast.html?ar112='+(far?'far':'near'));
      const result=await page.evaluate(async far=>{
        const T=await import('three'), beasts=await import('./js/world/tripo4.js');
        const check=(x,msg)=>{if(!x)throw Error(msg)};
        const metrics={};
        for(const key of ['pao','mini','kui','di']){
          await beasts.prepare(key,far);
          let original,originalWeight,originalIndex,jawWeights;
          for(const candidate of [false,true]){
            history.replaceState(null,'','?rig4='+(candidate?1:0));
            const rig=beasts.make(key,null,true);
            let mesh;rig.root.traverse(node=>{if(node.isSkinnedMesh)mesh=node});
            const geo=mesh.geometry,{position:p,skinIndex:j,skinWeight:w}=geo.attributes;
            const v=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i));
            const jaw=mesh.skeleton.bones.findIndex(b=>/jaw|mandible/i.test(b.name));
            const jawWeight=i=>[0,1,2,3].reduce((s,k)=>s+(j.getComponent(i,k)===jaw?w.getComponent(i,k):0),0);
            if(!candidate){
              original=geo;originalWeight=w.array.slice();originalIndex=j.array.slice();
              jawWeights=v.map((_,i)=>jawWeight(i));
            }else{
              history.replaceState(null,'',location.pathname);
              const released=beasts.make(key,null);
              let live;
              released.root.traverse(node=>{if(node.isSkinnedMesh)live=node.geometry});
              check(live===geo,'default geometry differs from rig4=1');
              check(originalWeight.every((n,i)=>n===original.attributes.skinWeight.array[i]),'source skin mutated');
              check(originalIndex.every((n,i)=>n===j.array[i]),'joints changed');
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
            let max=0,heavy=0,compressed=0,edge;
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
                if(stretch<.3)compressed++;
              }
            }
            sample();
            for(let i=1;i<=24;i++){params.move=1;params.dt=1/24;sample()}
            params.move=0;
            for(let i=1;i<=12;i++){params.wind=i/12;sample()}
            params.wind=0;params.hit=1;sample();params.hit=0;
            for(let i=1;i<=20;i++)sample();
            for(let i=1;i<=24;i++){params.down=i/24;sample()}
            metrics[key+candidate]={max,heavy,compressed,edge};
          }
        }
        return metrics;
      },far);
      console.log(JSON.stringify({far,...result}));
      for(const key of ['pao','mini','kui']){
        const before=result[key+'false'].max,after=result[key+'true'].max;
        assert.ok(key==='kui'?after<=before:after<before,key+' peak');
        assert.equal(result[key+'true'].heavy,0,key+' stretches');
        assert.equal(result[key+'true'].compressed,0,key+' compression');
      }
      assert.equal(result.kuitrue.heavy+result.ditrue.heavy,0);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
