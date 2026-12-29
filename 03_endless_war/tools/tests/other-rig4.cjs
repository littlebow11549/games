// Serve 03_endless_war over HTTP. Run once per variant:
// Modes: 0 = r31, 4 = R4, 1 = R5, default = production without flags.
// EW_POSE_DUMP=/tmp/ew-r4 node tools/tests/other-rig4.cjs 4 http://127.0.0.1:8069 >before.json
// node tools/tests/other-rig4.cjs default http://127.0.0.1:8069 >after.json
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
 const variant=process.argv[2],dump=process.env.EW_POSE_DUMP;
 if(dump){
   if(variant!=='4')throw Error('Use R4 for the pressure-fit input');
   const fs=require('node:fs'),path=require('node:path');
   fs.mkdirSync(dump,{recursive:true});
   await p.exposeFunction('dumpPose',(f,data)=>fs.writeFileSync(path.join(dump,f.replaceAll('/','_')+'.json'),JSON.stringify(data)));
 }
 await p.goto(process.argv[3]+'/test.html'+(variant==='default'?'':'?rig4='+(variant==='0'?'0':'1')));
 const stats=await p.evaluate(async ({filter,variant})=>{
 const T=await import('three');
 const {other}=await import('./review/ew-audit/motion/motion.js');
 const entries=(await(await fetch('./review/ew-audit/motion/rig.json')).json()).rows.filter(r=>!/^tripo4|model0[1-6]/.test(r.file));
 const result=[];
 const active=variant!=='0';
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
  const fixed=active;
  const rig=await other(r.file,fixed);
  const root=rig.mesh, mixer=rig.a.mixer, meshes=[];
  const {refineR4,refineSkin}=await import('./js/world/rig4-weights.js');
  (variant==='4'?refineR4:refineSkin)(root,r.file);
  root.updateMatrixWorld(true);
  root.traverse(m=>{if(!m.isSkinnedMesh)return;
    const g=m.geometry, pos=g.attributes.position,idx=g.index?.array;
    if(g.userData.rig4||g.userData.pressureFit)for(let i=0;i<pos.count;i++){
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
    // Bone space can be uniformly scaled even at rest (e.g. 0.303 for enemy06).
    // Use the median transformed unit volume at bind, fixed for the whole take.
    // Keep unscaled R4 diagnostic counts as well.
    const scales=m.skeleton.bones.map((b,k)=>{
      const a=m.bindMatrixInverse.clone().multiply(b.matrixWorld).multiply(m.skeleton.boneInverses[k]).multiply(m.bindMatrix);
      return Math.cbrt(Math.abs(a.determinant()));
    }).sort((a,b)=>a-b);
    const unit=scales[scales.length>>1];
    meshes.push({m,bound,v,edges,h,bones,unit});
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
  const dumps=window.dumpPose&&meshes.map(({m})=>{
    const g=m.geometry;
    const attr=name=>Array.from(g.attributes[name].array);
    return {pos:attr('position'),w:attr('skinWeight'),j:attr('skinIndex'),ix:Array.from(g.index.array),names:m.skeleton.bones.map(b=>b.name),mats:[]};
  });

  for(const c of rig.a.clips.values()){
    const a=mixer.clipAction(c).reset().setLoop(T.LoopOnce,1).play();a.clampWhenFinished=true;
    const crossing={};let rawCollapsed=0,rawBad=0,collapsed=0,worst=0,count=0,bad=0,top=0,max={},worstRatio={};
    for(let j=0;j<=15;j++){
      const t=c.duration*j/15;a.paused=false;mixer.setTime(t);root.updateMatrixWorld(true);
      if(dumps)meshes.forEach(({m},i)=>dumps[i].mats.push(m.skeleton.bones.map((b,k)=>new T.Matrix4().copy(m.bindMatrixInverse).multiply(b.matrixWorld).multiply(m.skeleton.boneInverses[k]).multiply(m.bindMatrix).elements)));
      for(const {m,bound,v,edges,h,bones,unit} of meshes){
        for(let i=0;i<v.length;i++)m.getVertexPosition(i,v[i]);
        for(const {i,l,d} of edges){
          const raw=v[i].distanceTo(v[l]),now=raw/unit,delta=(now-d)/h;
          if(raw<.5*d&&d>.004*h)rawCollapsed++;
          if(raw>2*d&&raw-d>.002*h)rawBad++;
          if(delta>worst){worst=delta;max={vertices:bound.length,i,l,d,now,h,t,b:[bones(i),bones(l)]}}
          if(now<.5*d&&d>.004*h)collapsed++;
          if(now>2*d&&delta>.002)bad++;
          if(now>top*d&&delta>.002){top=now/d;worstRatio={i,l,d,now,h,t,b:[bones(i),bones(l)]}}
          count++;
        }
      }
      if((r.file.startsWith('beast01')&&(c.name==='slash'||c.name==='roar')?[3,6,8,10,12]:[4,8,12]).includes(j))crossing[j]=intersections();
    }
    rows.push({crossing,rawCollapsed,rawBad,collapsed,clip:c.name,worst,top,bad,count,max,worstRatio});
    mixer.stopAllAction();
  }
  rows.sort((x,y)=>y.worst-x.worst);
  if(dumps)await window.dumpPose(r.file,dumps);
  result.push({file:r.file,units:meshes.map(m=>m.unit),rows});
  console.log([r.file,rows[0]?.clip,rows[0]?.worst.toFixed(4),rows[0]?.bad,rows[0]?.top.toFixed(1),JSON.stringify(rows[0]?.max.b)].join(' '));
 }
 return result;
 },{filter:process.argv[4],variant});
 console.log(JSON.stringify(stats,null,1));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
