const fs=require('fs'),{start}=require('../ew-audit-r10/browser.cjs');
(async()=>{
 const b=await start();
 try{
  const p=await b.newPage();
  const failures=[];p.on('pageerror',e=>failures.push(e.message));p.on('console',e=>{if(e.type()==='error') console.error(e.text())});
  await p.goto((process.env.BASE||'http://127.0.0.1:8079/03_endless_war')+'/review/ew-audit/motion/?scan=1&look=film');
  await p.evaluate(async()=>{
   const M=await import('./motion.js'),T=await import('three');
   const {lightHero}=await import('../../../js/combat/spirit-effects.js');
   const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});gl.setSize(512,640);
   window.record=async(i,detail,close)=>{
     history.replaceState(null,'',detail?'?look=film&battle=1':'?look=film');
     const def=M.heroes[i],o=await M.actor(def,'game',true);
     o.party.g.stage={id:'5-2'};o.hero.x=o.hero.z=0;
     lightHero(o.a,0xe7e7ff);
     const scene=new T.Scene(),sun=new T.DirectionalLight(0xffe4ce,2.15);
     scene.background=new T.Color(0x192b40);sun.position.set(2,5,3);scene.add(sun,new T.HemisphereLight(0xdaf4ff,0xffdbc0,1.87),o.mesh);
     const edge=new T.DirectionalLight(0x8beaff,2.7);edge.position.set(-3,2,-3);scene.add(edge);
     o.mesh.updateMatrixWorld(true);
     const meshes=[];o.mesh.traverse(m=>{if(m.isMesh&&m.material.map){const g=m.geometry;g.computeBoundingBox();meshes.push([m.name,g.index?.count/3,g.boundingBox.min.toArray(),g.boundingBox.max.toArray(),m.material.map.image.width,m.material.normalMap?.image.width,g.userData.ewTailoring?.id || null]);}});
     const cam=new T.OrthographicCamera(-1.15,1.15,1.44,-1.44,.05,25);
     cam.position.set(1,1.86,6);cam.lookAt(0,1.26,0);
     if(close){cam.zoom=1.94;cam.position.set(.9,2.07,6);cam.lookAt(0,1.78,0);cam.updateProjectionMatrix()}
     gl.render(scene,cam);return {id:def.id,meshes,calls:gl.info.render.calls,faces:gl.info.render.triangles,errors:gl.info.programs.filter(p=>p.diagnostics?.runnable===false).length,image:gl.domElement.toDataURL().split(',')[1]};
   }
  });

  const rows=[];
  for(let close=0;close<2;close++){
    const pairs=[];
    for(let i=0;i<6;i++)for(let trial=0;trial<=1;trial++){
      const {image,...meta}=await p.evaluate(a=>record(...a),[i,trial,close]);
      if(meta.errors || !!meta.meshes[0][6]!==!!trial)throw Error(meta.id+' preview');
      fs.writeFileSync(i+'-'+trial+'-'+close+'.png',Buffer.from(image,'base64'));
      pairs.push({image,...meta});rows.push({trial,close,...meta});
    }
    const sheet=await p.evaluate(async ({pairs,close})=>{
      const names=['衛焰','沈霆','白芷','月璃','海瀾','石破'];
      const board=document.createElement('canvas');board.width=2112;board.height=2264;
      const c=board.getContext('2d');
      c.fillStyle='#09121f';c.fillRect(0,0,2112,2264);
      function label(txt,x,y,size,color){
        c.fillStyle=color;c.font='700 '+size+'px "Noto Sans CJK TC", sans-serif';c.fillText(txt,x,y);
      }
      label(close?'六人近照    /    表面紋理與輪廓':'六人全身    /    服裝與裝備',24,56,36,'#f5faff');
      label('同鏡位、同受光    /    數字為本體三角形數，未含武器與輪廓',1090,56,27,'#b9d4e0');
      for(let j=0;j<pairs.length;j++){
        const pair=pairs[j],i=j>>1,trial=j%2;
        const x=24+1036*(i%2)+trial*514,y=156+720*Math.floor(i/2);
        const image=new Image();image.src='data:image/png;base64,'+pair.image;await image.decode();
        const ink=trial?'#70ffdb':'#b4c4ce';
        c.drawImage(image,x,y);c.fillStyle=ink;c.fillRect(x,y-4,512,4);
        label((trial?'精細試玩':'原模型')+'    '+pair.meshes[0][1].toLocaleString('en-US'),x+208,y-22,26,ink);
        if(!trial)label(names[i],x+7,y-22,31,'#fff');
      }
      return board.toDataURL('image/webp',.96).split(',')[1];
    },{pairs,close});
    fs.writeFileSync(close?'heroes-close.webp':'heroes-full.webp',Buffer.from(sheet,'base64'));
  }
  fs.writeFileSync('heroes.json',JSON.stringify(rows,null,2));
  if(failures.length)throw Error(failures.join(' '));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
