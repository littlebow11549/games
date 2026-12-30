// Contact sheet of the live AR-122 controller. Diagnostic only, no exports
// back into the game. Capture a complete flight response, not isolated poses.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
  const browser=await launch(),quality=process.env.SR_QUALITY||'low';
  try{
    const {page,errors}=await newPage(browser,420,800);
    await page.goto(origin+'05_skybound_riders/?dev=all');
    await page.locator('.title-stack').waitFor();
    const sheet=await page.evaluate(async quality=>{
      const T=await import('./vendor/three/three.module.js');
      const {createRider}=await import('./js/riders/index.js');
      const {clips,frame,durationOf}=await import('./js/riders/motions.js');
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      const n=204;
      renderer.setSize(n,n);
      renderer.toneMapping=T.ACESFilmicToneMapping;
      const sheet=document.createElement('canvas');
      sheet.width=n*10;sheet.height=(n+19)*5;
      const ctx=sheet.getContext('2d');
      ctx.fillStyle='#0d1725';ctx.fillRect(0,0,sheet.width,sheet.height);
      ctx.fillStyle='#eef7fc';ctx.font='12px monospace';ctx.textAlign='center';
      const camera=new T.PerspectiveCamera(29,1,.02,40);
      const scene=new T.Scene();
      scene.background=new T.Color(0x293746);
      const light=new T.DirectionalLight(0xffebd7,2.34),rim=new T.DirectionalLight(0xb5d3ff,1.7);
      light.position.set(-3,5,-4);rim.position.set(4,2,3);
      scene.add(light,rim,new T.HemisphereLight(0xe3edff,0xffc5ab,1.35));
      let row=0;
      for(const id of ['blade','angel','pilot','psy','armor']){
        const actor=createRider(id,quality,true);
        await actor.ready;
        scene.add(actor.root);
        let col=0;
        for(const name of [...clips,'Skill']){
          const skill=name==='Skill',clip=skill?'Glide':name;
          const duration=durationOf(clip);
          const count=skill?11:name==='Impact'?6:Math.round(duration*15);
          for(let i=0;i<=count;i++){
            const pose=frame(clip,i/30/duration,duration);
            pose.dt=1/30;
            if(skill&&i>=3)pose.skill=1;
            actor.update(pose);
            // Apply the same root orientation as Chase at zero yaw. At
            // constant speed the roll settles towards the bank target.
            const roll=-(.48+.64*T.MathUtils.smoothstep(pose.speed,0,200))*pose.turn;
            actor.root.rotation.set(pose.pitch,0,roll,'YXZ');
          }
          const rear=name.startsWith('Bank'),wide=id==='pilot'||id==='angel';
          const distance=wide?(id==='angel'?12:13.5):id==='blade'?10.8:5.6;
          camera.position.set(rear?.28:1.04,.25,rear?1:-1).normalize().multiplyScalar(distance);
          camera.lookAt(0,0,0);renderer.render(scene,camera);
          if(renderer.getContext().getError())throw Error(id+' '+name+' WebGL error');
          const x=col*n,y=row*(n+19);
          ctx.drawImage(renderer.domElement,x,y);
          ctx.fillText(id+' / '+name,x+n/2,y+n+14);
          col++;
        }
        actor.dispose();row++;
      }
      renderer.dispose();
      return sheet.toDataURL().split(',')[1];
    },quality);
    fs.writeFileSync(out+'/poses-'+quality+'.png',Buffer.from(sheet,'base64'));
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
