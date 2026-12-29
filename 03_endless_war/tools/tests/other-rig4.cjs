// Serve 03_endless_war over HTTP. Run once per variant:
// node tools/tests/other-rig4.cjs 0 http://127.0.0.1:8069 >before.json
// node tools/tests/other-rig4.cjs 1 http://127.0.0.1:8069 >after.json
// 'worst' = max edge extension / the individual primitive's rest bounding
// diagonal. 'bad' = samples >2x rest and extension >0.2% diagonal.
// Compare like primitives. Small moving facial inserts are not body seams.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
 const p=await b.newPage();
 p.on('console',m=>console.error(m.text()));
 await p.route('**/test.html*',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js"}}</script>'}));
 await p.goto(process.argv[3]+'/test.html?rig4='+process.argv[2]);
 const stats=await p.evaluate(async filter=>{
 const T=await import('three');
 const {other}=await import('./review/ew-audit/motion/motion.js');
 const entries=(await(await fetch('./review/ew-audit/motion/rig.json')).json()).rows.filter(r=>!/^tripo4|model0[1-6]/.test(r.file));
 const result=[];
 const active=location.search.includes('rig4=1');
 const {enableEnemy,tickEnemy}=await import('./js/world/stage11-art.js');
 const {BeastForm}=await import('./js/combat/beast-form.js');
 const g={stage:{id:'1-2'},scene:new T.Scene()};
 function check(obj,key){
   const mesh=obj.getObjectByProperty('isSkinnedMesh',true);
   if(!mesh||mesh.geometry.userData.rig4!==(active?key:undefined))throw Error('Runtime binding '+key);
 }
 for(const key of ['enemy03','enemy05','enemy07','enemy09','beast01']){
   const foe={id:key,g,mesh:new T.Group(),bar:new T.Group(),def:{model:key,height:1.85},state:'idle',x:0,z:0};
   g.scene.add(foe.mesh);
   await enableEnemy(foe);
   foe.state='windup';foe.w=.6;foe.t=.25;foe.atk={id:key+'_slash'};
   tickEnemy(foe,1/30);
   check(foe.mesh,key==='beast01'?'beast01-maze':key);
 }
 const form=new BeastForm(g);
 form.warm('shipo');
 const shell=form.bodies.get('shipo');
 for(let n=0;n<200&&!shell.ready;n++)await new Promise(r=>setTimeout(r,50));
 check(shell.root,'ar114/xuangui');
 if(form.candidate!==active)throw Error('Unexpected turtle IK');

 for (const r of entries){
  if(filter&&!new RegExp(filter).test(r.file))continue;
  const fixed=location.search.includes('rig4=1');
  const rig=await other(r.file,fixed);
  const root=rig.mesh, mixer=rig.a.mixer, meshes=[];
  (await import("./js/world/rig4-weights.js")).refineSkin(root,r.file);
  root.updateMatrixWorld(true);
  root.traverse(m=>{if(!m.isSkinnedMesh)return;
    const g=m.geometry, pos=g.attributes.position,idx=g.index?.array;
    if(g.userData.rig4)for(let i=0;i<pos.count;i++){
      let sum=0;
      for(let k=0;k<4;k++){
        const v=g.attributes.skinWeight.getComponent(i,k);
        if(!(v>=0&&v<=1)||!m.skeleton.bones[g.attributes.skinIndex.getComponent(i,k)])throw Error('Invalid skin '+r.file);
        sum+=v;
      }
      if(Math.abs(sum-1)>1e-5)throw Error('Unnormalized skin '+r.file);
    }
    const bound=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));
    const v=bound.map(p=>p.clone()),edges=[],h=new T.Box3().setFromPoints(bound).getSize(new T.Vector3()).length();
    const map=new Set();
    for(let j=0;j<(idx?.length||pos.count);j+=3)for(let k=0;k<3;k++){
      const a=j+k,b=j+(k+1)%3,i=idx?idx[a]:a,l=idx?idx[b]:b;
      const key=Math.min(i,l)*pos.count+Math.max(i,l);
      if(map.has(key))continue;map.add(key);
      let d=bound[i].distanceTo(bound[l]);if(d<h*.0001)continue;
      edges.push({i,l,d});
    }
    const bones=i=>[0,1,2,3].map(k=>[m.skeleton.bones[g.attributes.skinIndex.getComponent(i,k)]?.name,+g.attributes.skinWeight.getComponent(i,k).toFixed(3)]).filter(t=>t[1]);
    meshes.push({m,bound,v,edges,h,bones});
  });
  // Nonadjacent triangles only; exclude edge/point contacts and coplanar cases.
  function intersections(){
    const triangles=[],ray=new T.Ray(),hit=new T.Vector3();
    for(const {m,bound,v,h} of meshes){
      const idx=m.geometry.index.array;
      for(let i=0;i<idx.length;i+=3){
        const a=v[idx[i]],b=v[idx[i+1]],c=v[idx[i+2]];
        triangles.push({x:Math.min(a.x,b.x,c.x),X:Math.max(a.x,b.x,c.x),
          y:Math.min(a.y,b.y,c.y),Y:Math.max(a.y,b.y,c.y),z:Math.min(a.z,b.z,c.z),Z:Math.max(a.z,b.z,c.z),
          a,b,c,qa:bound[idx[i]],qb:bound[idx[i+1]],qc:bound[idx[i+2]]});
      }
    }
    function share(v,u){return v.equals(u.qa)||v.equals(u.qb)||v.equals(u.qc);}
    function crosses(a,b,t){
      ray.origin.copy(a);ray.direction.subVectors(b,a);
      if(!ray.intersectTriangle(t.a,t.b,t.c,false,hit))return false;
      const p=hit.distanceToSquared(a)/a.distanceToSquared(b);
      return p>1e-8&&p<.9998;
    }
    function touch(u,v){return crosses(u.a,u.b,v)||crosses(u.b,u.c,v)||crosses(u.c,u.a,v);}
    triangles.sort((u,v)=>u.x-v.x);
    let count=0;
    for(let i=0;i<triangles.length;i++){
      const u=triangles[i];
      for(let j=i+1;j<triangles.length;j++){
        const v=triangles[j];if(v.x>u.X)break;
        if(v.Y<u.y||v.y>u.Y||v.Z<u.z||v.z>u.Z)continue;
        if(share(u.qa,v)||share(u.qb,v)||share(u.qc,v))continue;
        if(touch(u,v)||touch(v,u))count++;
      }
    }
    return count;
  }
  const rows=[];
  for(const c of rig.a.clips.values()){
    const a=mixer.clipAction(c).reset().setLoop(T.LoopOnce,1).play();a.clampWhenFinished=true;
    const crossing={};let collapsed=0,worst=0,count=0,bad=0,top=0,max={},worstRatio={};
    for(let j=0;j<=15;j++){
      const t=c.duration*j/15;a.paused=false;mixer.setTime(t);root.updateMatrixWorld(true);
      for(const {m,bound,v,edges,h,bones} of meshes){
        for(let i=0;i<v.length;i++)m.getVertexPosition(i,v[i]);
        for(const {i,l,d} of edges){
          const now=v[i].distanceTo(v[l]),delta=(now-d)/h;
          if(delta>worst){worst=delta;max={vertices:bound.length,i,l,d,now,h,t,b:[bones(i),bones(l)]}}
          if(now<.5*d&&d>.004*h)collapsed++;
          if(now>2*d&&delta>.002)bad++;
          if(now>top*d&&delta>.002){top=now/d;worstRatio={i,l,d,now,h,t,b:[bones(i),bones(l)]}}
          count++;
        }
      }
      if(r.file.startsWith('beast01')&&(c.name==='slash'||c.name==='roar')&&[3,6,8,10,12].includes(j))crossing[j]=intersections();
    }
    rows.push({crossing,collapsed,clip:c.name,worst,top,bad,count,max,worstRatio});
    mixer.stopAllAction();
  }
  rows.sort((x,y)=>y.worst-x.worst);
  result.push({file:r.file,rows});
  console.log([r.file,rows[0]?.clip,rows[0]?.worst.toFixed(4),rows[0]?.bad,rows[0]?.top.toFixed(1),JSON.stringify(rows[0]?.max.b)].join(' '));
 }
 return result;
 },process.argv[4]);
 console.log(JSON.stringify(stats,null,1));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
