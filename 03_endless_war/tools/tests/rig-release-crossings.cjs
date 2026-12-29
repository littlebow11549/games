// Run from 03_endless_war. Serve the working tree over HTTP. The before
// switch uses just the previously reviewed code from Git with identical GLBs.
// Counts nonadjacent face pairs on a single skinned surface. Deliberate
// layering and items hidden inside clothing may also contribute.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const before=process.argv.includes('--before');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
  const p=await b.newPage();
  if(before)await p.route(/\/js\/world\/(hero-pose|hero-bind4|tripo4|tripo4-weights|rig4-weights)\.js(\?|$)/,r=>{
   const file=new URL(r.request().url()).pathname.split('/').pop();
   return r.fulfill({contentType:'application/javascript',body:execFileSync('git',['show','d8e160b8:03_endless_war/js/world/'+file])});
  });
  await p.goto((process.argv[2]||'http://127.0.0.1:8069')+'/review/ew-audit/motion/?scan=1'+(before?'&rig4=1':''));
  const output=await p.evaluate(async()=>{
    const T=await import('three'),M=await import('./motion.js'),results=[];
    const hit=new T.Vector3(),ray=new T.Ray(),tri=new T.Triangle(),bary=new T.Vector3();
    function segment(a,b,t){
      ray.origin.copy(a);ray.direction.subVectors(b,a);
      if(!ray.intersectTriangle(t.a,t.b,t.c,false,hit))return false;
      const ratio=hit.distanceToSquared(a)/ray.direction.lengthSq();
      if(!(ratio>1e-8&&ratio<.9998))return false;
      tri.set(t.a,t.b,t.c).getBarycoord(hit,bary);
      return Math.min(bary.x,bary.y,bary.z)>1e-5;
    }
    function crosses(t,u){
      return segment(t.a,t.b,u)||segment(t.b,t.c,u)||segment(t.c,t.a,u);
    }
    function sampler(m){
      const g=m.geometry,idx=g.index.array,p=g.attributes.position;
      const bind=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i));
      const v=bind.map(a=>a.clone()),faces=[];
      const same=(t,x)=>x.equals(t.A)||x.equals(t.B)||x.equals(t.C);
      for(let j=0;j<idx.length;j+=3){
        const [i,k,l]=[idx[j],idx[j+1],idx[j+2]];
        faces.push({a:v[i],b:v[k],c:v[l],A:bind[i],B:bind[k],C:bind[l]});
      }
      return ()=>{
        for(let i=0;i<v.length;i++)m.getVertexPosition(i,v[i]);
        for(const t of faces){
          const {a,b,c}=t;
          t.x=Math.min(a.x,b.x,c.x);t.X=Math.max(a.x,b.x,c.x);
          t.y=Math.min(a.y,b.y,c.y);t.Y=Math.max(a.y,b.y,c.y);
          t.z=Math.min(a.z,b.z,c.z);t.Z=Math.max(a.z,b.z,c.z);
        }
        faces.sort((a,b)=>a.y-b.y);
        let n=0;
        for(let i=0;i<faces.length;i++){
          const t=faces[i];
          for(let j=i+1;j<faces.length;j++){
            const u=faces[j];if(u.y>t.Y)break;
            if(u.x>t.X||u.X<t.x||u.z>t.Z||u.Z<t.z)continue;
            if(same(t,u.A)||same(t,u.B)||same(t,u.C))continue;
            if(crosses(t,u)||crosses(u,t))n++;
          }
        }
        return n;
      };
    }
    for(const def of M.heroes){
      const actor=await M.actor(def,'game'),sample=sampler(actor.a.model.getObjectByProperty('isSkinnedMesh',true));
      for(const route of M.routes(def)){
        M.cue(actor,route);
        const counts=[];
        for(let i=1;i<=20;i++){
          M.tick(actor,.035);
          if(![4,7,12].includes(i))continue;
          actor.mesh.updateMatrixWorld(true);counts.push(sample());
        }
        results.push({id:def.id,motion:route.label,counts});
      }
    }
    return results;
  });
  console.log(JSON.stringify(output,null,1));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
