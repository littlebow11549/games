// Run from the proof directory containing old/js (r37) and anatomy/.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {start}=require('./browser.cjs');
(async()=>{
 fs.mkdirSync("anatomy",{recursive:true}); const b=await start(),all=[];
 try{
  for(const mode of ['base','new']){
   const p=await b.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.route('**/npc-view*',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js"}}</script><script>window.EW={VERSION:"proof"}</script>'}));
   if(mode==='base')await p.route('**/03_endless_war/js/**',r=>{
    const file=path.resolve('old/js',new URL(r.request().url()).pathname.split('/js/')[1]);
    if(file.startsWith(path.resolve('old/js')+'/')&&fs.existsSync(file))return r.fulfill({path:file,contentType:'application/javascript'});
    return r.continue();
   });
   await p.goto((process.env.BASE||'http://127.0.0.1:8079/03_endless_war')+'/npc-view?look=film&battle=1');
   const rows=await p.evaluate(async()=>{
    const T=await import('three'),cast=await import('./js/world/ar112.js');
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(640,512);renderer.setClearColor(0x182237);
    const scenes=[];
    for(const [stage,key] of [['4-1','miner'],['4-2','yanlie'],['5-1','guard']]){
     await cast.prepare(stage);
     const scene=new T.Scene(),subject=new T.Group();
     scene.add(subject,new T.HemisphereLight(0xfff6f1,0xbab6e2,1.55));
     const sun=(c,v,x,y,z)=>{const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);scene.add(l)};
     sun(0xffe0c1,2.05,5,10,6);sun(0xa3caff,2,-3,5,-5);sun(0xfce5d4,.5,-3,0,7);
     if(key==='miner'){
      const group=cast.miners([{x:0,z:0,alive:true}],subject,m=>m);
      for(let i=0;i<42;i++)group.draw(1/60,[0],{following:true},true);
     }else if(key==='yanlie'){
      const actor=cast.yanlie(subject);
      actor.root.visible=true;actor.draw(.15);
     }else{
      const f={mesh:subject,x:0,z:0,flash:0,stun:0,state:'windup',w:1,t:.44,open:()=>true,battleRig:true};
      const g=cast.guard(f,{});
      for(let i=0;i<15;i++)g.tick(1/60,false);
     }
     scene.updateMatrixWorld(true);
     let body;subject.traverse(m=>{if(m.isSkinnedMesh&&m.geometry.attributes.position.count>(body?.geometry.attributes.position.count??0))body=m});
     const g=body.geometry,p=g.attributes.position,w=g.attributes.skinWeight,j=g.attributes.skinIndex;
     const at=new T.Vector3(),totals=[],centres=[],images=[];
     let worst=0;
     for(let i=0;i<p.count;i++)worst=Math.max(worst,Math.abs(1-w.getX(i)-w.getY(i)-w.getZ(i)-w.getW(i)));
     for(const region of [/Head/,/RightHand/]){
      const box=new T.Box3();
      let count=0;
      for(let i=0;i<p.count;i++){
       if(!region.test(body.skeleton.bones[j.getX(i)].name))continue;
       count++;
       // Frame both views from the unchanged authored vertices only.
       if(i>=({miner:2284,guard:3000,yanlie:7694})[key])continue;
       body.applyBoneTransform(i,at.fromBufferAttribute(p,i)).applyMatrix4(body.matrixWorld);
       box.expandByPoint(at);
      }
      const ctr=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3());
      const half=Math.max(sz.x*.8,sz.y,sz.z)*(images.length&&key==='miner'? .62 : .75); if(images.length&&key==='miner')ctr.x-=.025;
      const camera=new T.OrthographicCamera(-half*1.25,half*1.25,half,-half,.001,half*18);
      camera.position.copy(ctr).addScaledVector(images.length&&key==='guard'?new T.Vector3(-5,1,-4.5):new T.Vector3(images.length?-4:-1.8,1,6),half);
      camera.lookAt(ctr);renderer.render(scene,camera);
      totals.push(count);centres.push([...ctr.toArray(),half]);
      images.push(renderer.domElement.toDataURL('image/webp',.97).split(',')[1]);
     }
     const mask=g.attributes.ewPortrait;
     const zones=[0,0];
     if(mask)for(let i=0;i<mask.count;i++){
      if(mask.getX(i)>.5)zones[0]++;
      if(mask.getY(i)>.5)zones[1]++;
     }
     const map=body.material.map.image,atlas=[map.width,map.height];
     const badShaders=renderer.info.programs.filter(pr=>pr.diagnostics?.runnable===false).length;
     scenes.push({stage,key,totals,centres,images,triangles:g.index.count/3,calls:renderer.info.render.calls,worst,zones,atlas,badShaders});
    }
    return scenes;
   });
   for(const row of rows){
    row.images.forEach((img,i)=>fs.writeFileSync('anatomy/'+row.key+'-'+mode+'-'+i+'.webp',Buffer.from(img,'base64')));
    delete row.images;
    all.push({mode,...row});console.log(mode,row.key,row.totals,row.triangles,row.calls,row.worst);
   }
   assert.deepEqual(errors,[]);await p.close();
  }
  fs.writeFileSync('anatomy/npc.json',JSON.stringify(all,null,2));
  for(let i=0;i<3;i++){
   const a=all[i],z=all[i+3];
   assert.deepEqual(a.centres,z.centres);assert.equal(a.calls,z.calls);
   assert.deepEqual(a.atlas,z.atlas);
   assert.equal(a.badShaders+z.badShaders,0);
   assert.ok(a.zones.every(n=>n===0)&&z.zones.every(n=>n>50),a.key+' portrait mask');
   assert.ok(z.triangles>a.triangles&&z.totals.every((n,x)=>n>a.totals[x])&&z.worst<.001,a.key);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
