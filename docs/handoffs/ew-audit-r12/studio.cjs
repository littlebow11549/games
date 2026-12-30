// Side-by-side rendering comes from independent sessions of the checked-in game viewer.
const fs=require('node:fs'),path=require('node:path'),{start}=require('./browser.cjs');
(async()=>{
const b=await start();
try{
 for (const side of ['base','new']){
  const p=await b.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  if(side==='base')await p.route('**/03_endless_war/js/**',r=>{
   const file=path.resolve('old/js',new URL(r.request().url()).pathname.split('/js/')[1]);
   if(!file.startsWith(path.resolve('old/js')+'/')||!fs.existsSync(file))throw Error(file);
   return r.fulfill({path:file,contentType:'application/javascript'});
  });
  await p.goto((process.env.BASE||'http://127.0.0.1:8079/03_endless_war')+'/review/ew-audit/motion/?scan=1&look=film&battle=1');
  await p.evaluate(async()=>{
   const M=await import('./motion.js'),T=await import('three');
   const {Party}=await import('../../../js/combat/party.js');
   const {lightHero,spiritInk}=await import("../../../js/combat/spirit-effects.js");
   const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   gl.setSize(560,560);
   window.init=async i=>{
     const def=M.heroes[i],o=await M.actor(def,'game',true);
     o.party.g.stage={id:'5-2'};o.hero.x=o.hero.z=0;
     lightHero(o.a,spiritInk[def.id]);
     const scene=new T.Scene(),sun=new T.DirectionalLight(0xffe4ce,2.15);
     scene.background=new T.Color(0x192b40);sun.position.set(2,5,3);scene.add(sun,new T.HemisphereLight(0xdaf4ff,0xffdbc0,1.87),o.mesh);
     const edge=new T.DirectionalLight(0x8beaff,2.7);edge.position.set(-3,2,-3);scene.add(edge);
     o.mesh.updateMatrixWorld(true);
     let body;o.mesh.traverse(m=>{if(m.isSkinnedMesh && m.geometry.userData.ewTailoring?.id===def.id)body=m});
     if(!body)throw Error('tailoring disabled for '+def.id);
     const bone=n=>body.skeleton.bones[n].getWorldPosition(new T.Vector3());
     const cam=new T.OrthographicCamera(-.5,.5,.5,-.5,.05,25),v=new T.Vector3();
     const r=M.routes(def);
     window.frame=(n)=>{
       let center=bone(39),size=.84,angle=.17;
       if(n===-3){size=def.id==="shipo"?.87:.74;center.y+=.085}
       else if(n<0){
         const wrist=bone(n===-2?17:44);
         center=wrist.lerp(bone(n===-2?22:49),.54);size=.46;angle=n===-2?.68:-.68;
       }else{
         for(let k=0;k<2;k++){
           const j=n*2+k;
           if(j===0||j===34||j===69||j===87)M.cue(o,r[j===0?0:j===34?1:j===69?2:3]);
           o.hero.face={x:0,z:1};
           Party.prototype.syncMesh.call({active:o.hero},1/60);M.tick(o,1/60);
         }
         size=1.12+.77*Math.min(1,n/26);
         center.set(0,bone(39).y*.42+(def.id==="shipo"?2.16:1.83)*.58-.34*Math.min(1,n/25),0);
         angle=-.40+.93*n/54;
       }
       cam.position.copy(center).add(v.set(Math.sin(angle)*6,n===-3?.18:1.17,Math.cos(angle)*6));
       cam.lookAt(center);cam.zoom=1/size;cam.updateProjectionMatrix();
       gl.render(scene,cam);
       if(gl.info.programs.some(p=>p.diagnostics?.runnable===false))throw Error('shader');
       return gl.domElement.toDataURL('image/webp',.975).split(',')[1];
     };
     return {id:def.id,faces:body.geometry.index.count/3,portrait:!!body.geometry.attributes.ewPortrait,bones:[17,22,39,44,49].map(k=>[body.skeleton.bones[k].name,...bone(k).toArray()])}
   };
  });
  const folder='portrait-'+side;
  fs.mkdirSync(folder,{recursive:true});
  const meta=[];
  for(let i=0;i<6;i++){
    const o=await p.evaluate(i=>init(i),i);console.log(side,o.id,o.faces,o.portrait,o.bones[2]);meta.push(o);
    if(o.portrait!==(side==='new'))throw Error('mix');
    for(let j=-3;j<(process.env.STILLS?0:54);j++){
      const data=await p.evaluate(j=>frame(j),j);
      fs.writeFileSync(folder+'/'+(j<0?o.id+['-face','-left','-right'][j+3]:String(i*54+j).padStart(3,'0'))+'.webp',Buffer.from(data,'base64'));
    }
  }
  fs.writeFileSync(folder+'/meta.json',JSON.stringify(meta,null,2));
  if(errors.length)throw Error(errors.join(','));
  await p.close();
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
