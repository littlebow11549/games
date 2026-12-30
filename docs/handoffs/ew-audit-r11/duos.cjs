// Compare the actual gameplay mixers at 1/60 s in the game's rig viewer.
// Export every sample for half-speed playback at 30 fps. No in-between frames.
const fs=require('node:fs'),{start}=require('../ew-audit-r10/browser.cjs');
(async()=>{
 const b=await start();
 try{
  const p=await b.newPage();
  p.on('pageerror',e=>console.error(e));
  await p.goto((process.env.BASE||'http://127.0.0.1:8079/03_endless_war')+'/review/ew-audit/motion/?scan=1');
  await p.evaluate(async()=>{
   const M=await import('./motion.js'),T=await import('three');
   const {Party}=await import('../../../js/combat/party.js');
   const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   gl.setSize(388,330);
   const cam=new T.OrthographicCamera(-1.77,1.77,1.51,-1.51,.05,25);
   cam.position.set(2.4,2.42,5.3);cam.lookAt(0,1.24,0);
   const board=document.createElement('canvas');board.width=800;board.height=792;
   const c=board.getContext('2d');
   const line=(txt,x,y,size,color)=>{c.fillStyle=color;c.font='700 '+size+'px "Noto Sans CJK TC", sans-serif';c.fillText(txt,x,y)};
   window.makePair=async pair=>{
    const players=[];
    for(const def of M.heroes.slice(pair*2,pair*2+2))for(const side of [0,1]){
     history.replaceState(null,'',side?'?look=film&battle=1':'?look=film');
     const o=await M.actor(def,'game',true);
     o.party.g.stage={id:'5-2'};o.hero.x=o.hero.z=0;

     const scene=new T.Scene(),sun=new T.DirectionalLight(0xffe4ce,2.15);
     scene.background=new T.Color(0x192b40);
     sun.position.set(2,5,3);scene.add(sun,new T.HemisphereLight(0xdaf4ff,0xffdbc0,1.87),o.mesh);
     const edge=new T.DirectionalLight(0x8beaff,2.7);edge.position.set(-3,2,-3);scene.add(edge);
     const grid=new T.GridHelper(18,36,0x476489,0x263e55);grid.position.y=-.01;scene.add(grid);
     players.push({o,scene,r:M.routes(def),name:def.nameZh});
    }
    const cues=new Map([[0,[1,.52]],[23,[2,.08]],[42,[3,.06]],[60,[4,.22]],[83,[6,Math.PI]],[98,[8,-.45]],[129,[1,.2]],[144,[0,0]]]);
    window.draw=i=>{
     c.fillStyle='#09121f';c.fillRect(0,0,800,792);
     line('精細版本   /   0.5×',16,35,22,'#f5f9ff');
     line('原版',294,35,21,'#bbcce0');line('細節試玩版',675,35,21,'#72f6de');
     players.forEach(({o,r,scene,name},j)=>{
      if(cues.has(i)){const [key,angle]=cues.get(i);M.cue(o,r[key]);o.hero.face={x:Math.sin(angle),z:Math.cos(angle)}}
      Party.prototype.syncMesh.call({active:o.hero},1/60);M.tick(o,1/60);if(!!o.a.battle!==!!(j%2))throw Error('wrong branch');gl.render(scene,cam);
      const x=j%2?404:8,y=j<2?53:422;
      c.fillStyle=j%2?'#69ffde':'#7991a9';c.fillRect(x,y-3,388,3);
      c.drawImage(gl.domElement,x,y);
      if(j%2===0)line(name,x+10,y+29,19,'#f5faff');
     });
     line('遊戲骨架近照    /    跑步　→　連擊　→　反向閃避　→　技能',18,780,16,'#abd0eb');
     return board.toDataURL('image/png').split(',')[1];
    };
   };
  });
  fs.mkdirSync('duos',{recursive:true});
  for(let pair=0;pair<3;pair++){
   await p.evaluate(x=>makePair(x),pair);
   for(let i=0;i<156;i++){
    const data=await p.evaluate(n=>draw(n),i);
    fs.writeFileSync('duos/'+String(156*pair+i).padStart(3,'0')+'.png',Buffer.from(data,'base64'));
    if(i%50===0)console.log(pair,i);
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
