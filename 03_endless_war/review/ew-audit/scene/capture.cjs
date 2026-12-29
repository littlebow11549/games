// Run inside 03_endless_war with a static server rooted at the repository.
// URL=http://127.0.0.1:8052/03_endless_war/ node review/ew-audit/scene/capture.cjs /tmp/scene
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const out=process.argv[2], request=process.argv.slice(3);
const url=process.env.URL||'http://127.0.0.1:8052/03_endless_war/';
const stages=fs.readdirSync('levels').filter(f=>/^\d-\d\.dungeon\.json$/.test(f)).map(f=>f.slice(0,3));
fs.mkdirSync(out,{recursive:true});

async function capture(b,id){
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:693},deviceScaleFactor:1,serviceWorkers:'block'});
  const errors=[];
  try {
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1100));});
    p.on('response',r=>{if(r.status()>=400) errors.push([r.status(),r.url()]);});
    // Suppress speculative downloads only. Keep prepareArt/the regular stage loader.
    await p.route('**/data/asset-list.js*',r=>r.fulfill({contentType:'application/javascript',body:'globalThis.EW_ASSETS={};'}));
    await p.route('**/js/main.js*',async r=>{
      const res=await r.fetch();
      const src=(await res.text())
        .replace('if (review.bossBanner && directStage)', 'if (game.stage) {game.paused=true;game.phase="capture";} if (review.bossBanner && directStage)')
        .replace('if (directStage && levels[flags.autostart]) await prepareArt','if (directStage && flags.autostart==="6-1") await loadMaze("6-1"); if (directStage && levels[flags.autostart]) await prepareArt');
      await r.fulfill({response:res,body:src});
    });
    await p.addInitScript(()=>{let seed=483053;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);});
    await p.goto(url+'index.html?dev=all&stage='+id+'&lang=zh-Hant&handheld=1&auditScene=1',{waitUntil:'domcontentloaded'});
    const f=await (await p.waitForSelector('#ew-h5')).contentFrame();
    await f.waitForFunction(()=>window.__game?.stage?.id&&document.documentElement.dataset.ready,null,{timeout:60000});
    const info=await f.evaluate(()=>{
      const g=__game,s=g.stage,a=s.sceneAudit;
      if (!a?.entries.length || a.missing.length) throw Error('Missing audit or textures: '+a?.missing);
      const items=a.entries.map(({mesh,mat,role})=>{
        let name=mesh.name,root=mesh,actor=mesh.isSkinnedMesh;
        for(let obj=mesh;obj&&obj!==g.scene;obj=obj.parent){
          root=obj;
          name ||= obj.name;
          actor ||= /AR112|Hailan|AR052|MinerNPC|MinerBodies|MinerHeads|CoreGuard/.test(obj.name);
        }
        const size=mat.map?.image;
        const kind=actor?'actor':mat.transparent?'alpha':mat.isShaderMaterial?(role?'solid':'shader'):!mat.isMeshStandardMaterial?'unlit':'solid';
        return [name||mesh.geometry.type,mesh.geometry.type,mat.map?.name||mat.name||'',size?.width||0,size?.height||0,
          mesh.isInstancedMesh?mesh.count:1,kind,role||'',root.name,mesh.id,mat.id];
      });
      return {id:s.id,items,rooms:s.map.rooms.map(r=>({id:r.id,name:r.name}))};
    });
    if(info.id!==id)throw Error(info.id+' instead of '+id);
    info.title=JSON.parse(fs.readFileSync('levels/'+id+'.dungeon.json','utf8')).title;
    for(const room of info.rooms) {
      const data=await f.evaluate(k=>{
        const g=__game,s=g.stage,T=s.tides,a=s.sceneAudit;
        const r=s.map.byId[k],boss=r.type==='boss'||k==='boss',night=k==='shadowpath';
        const [x,z]=({'5-1core':[28,14.3],'5-1shadowpath':[32,106.6],'5-2boss':[104,83.2]})[s.id+k]||[r.cx,r.cz+Math.min(r.h*.28,boss?5:3.3)];
        g.paused=true;g.time=0;s.current=r;g.party.place(x,z);g.camRig.setBoss(boss);
        g.camRig.snap(x,(s.id==='5-2'&&boss)?z-8:z);
        g.party.active.mesh.position.set(x,0,z);
        if(s.id.startsWith('5-')){T.day=!night;T.night=night?1:0;T.left=15;}
        if(k==='train')s.keys.add('switch');
        if(T?.floorOf)T.floor=T.floorOf[k];
        s.scenery?.update?.(0);T?.art?.update?.(0);
        g.sun.position.set(x-8,16,z+6);g.sun.target.position.set(x,0,z);
        const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
        canvas.width=234;canvas.height=416;
        const result={x,z,shots:[],calls:[]};
        for(const val of [false,true]) {
          a.setEnabled(val);
          g.renderer.render(g.scene,g.camera);
          result.calls.push(g.renderer.info.render.calls);
          ctx.drawImage(g.renderer.domElement,0,0,canvas.width,canvas.height);
          result.shots.push(canvas.toDataURL('image/webp',.615).split(',')[1]);
        }
        const list=g.renderer.renderLists.get(g.scene,0);
        const seen=new Set([...list.opaque,...list.transparent,...list.transmissive].map(i=>i.object.id+':'+i.material.id));
        result.drawn=a.entries.flatMap(({mesh,mat},i)=>seen.has(mesh.id+':'+mat.id)?[i]:[]);
        return result;
      },room.id);
      if(!data.drawn.length||data.calls[0]!==data.calls[1])throw Error('Invalid draw count '+room.id);
      data.shots.forEach((buf,i)=>fs.writeFileSync(path.join(out,id+'-'+room.id+'-'+i+'.webp'),Buffer.from(buf,'base64')));
      delete data.shots; Object.assign(room,data);
    }
    if(errors.length)throw Error(JSON.stringify(errors.slice(0,4)));
    fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(info));
    console.log(id,info.rooms.length,info.items.length,info.items.filter(row=>row[7]).length);
  } finally { await p.close(); }
}

(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-accelerated-2d-canvas','--disable-gpu-rasterization','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
  try{
    for(const id of request.length?request:stages)await capture(b,id);
    const files=stages.map(id=>path.join(out,id+'.json'));
    if(files.every(f=>fs.existsSync(f)))fs.writeFileSync(path.join(out,'inventory.js'),'window.SCENES='+JSON.stringify(files.map(f=>JSON.parse(fs.readFileSync(f))))+';\n');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
