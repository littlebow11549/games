// With repo served from its root, run: node audit.cjs http://127.0.0.1:8965
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..'),dir=path.join(root,'assets/runtime/models');
const catalog=[];
for(const file of fs.readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.glb')).sort()){
  const b=fs.readFileSync(path.join(dir,file)),d=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
  if(!d.skins)continue;
  catalog.push({file,bones:d.skins[0].joints.length,clips:(d.animations||[]).map(c=>({name:c.name,tracks:c.channels.length,
    sec:+Math.max(...c.samplers.map(s=>d.accessors[s.input].max[0])).toFixed(3)}))});
}
const enemies=require(path.join(root,'data/combat/enemies.json')).enemies;
const names=Object.fromEntries(enemies.map(e=>[e.id,e.nameZh]));
Object.assign(names,{beast01:'朱厭','beast01-maze':'朱厭・迷宮',beast02:'相柳',model08:'畢方',guard:'守衛',miner:'礦工',yanlie:'嚴烈',zhulong:'燭龍',jiuwei:'九尾',wenyao:'文鰩',xuangui:'旋龜',kui:'夔',pao:'狍鴞',di:'帝江',mini:'小型巨獸'});
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const result={catalog,profiles:[],others:[]};
  try{
    for(const candidate of [false,true]){
      const page=await browser.newPage();
      page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
      page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,125));});
      await page.goto((process.argv[2]||'http://127.0.0.1:8965')+'/03_endless_war/review/ew-audit/motion/?scan=1'+(candidate?'&auditMotion=1':''));
      await page.evaluate(async()=>{window.M=await import('./motion.js');});
      for(const profile of ['game','review','art']){
        const heroes=await page.evaluate(()=>M.heroes.map(({id,model,nameZh})=>({id,model,nameZh})));
        for(const h of heroes){
          const key=profile+'/'+h.id;
          console.log(candidate,key);
          const {scan,monitor}=await page.evaluate(async ({id,profile,candidate})=>{
            const d=M.heroes.find(h=>h.id===id);
            const ar=await M.actor(d,profile);
            if(ar.a.auditMotion!==candidate)throw Error('flag');
            return {scan:M.scan(ar),monitor:await M.monitor(d,profile)};
          },{...h,profile,candidate});
          if(!candidate) result.profiles.push({...h,key,profile,clips:scan,before:monitor});
          else{
            const row=result.profiles.find(h=>h.key===key);
            if(monitor.records.some((x,i)=>x.name!==row.before.records[i].name||x.sec!==row.before.records[i].sec))throw Error('changed timing or clip '+key);
            row.after=monitor;
            row.polished=scan.filter((c,i)=>JSON.stringify(c)!==JSON.stringify(row.clips[i]));
            if(scan.some(c=>c.name==='run'&&c.seam.degrees>.1))throw Error('open run seam '+key);
          }
        }
      }
      if(!candidate)for(const {file} of catalog){
        if(/^model0[1-6]/.test(file))continue;
        const id=path.basename(file,'.glb');
        console.log(file);
        const clips=await page.evaluate(async file=>M.scan(await M.other(file)),file);
        let polished;
        if(file==='ar114/xuangui.glb'){
          const extra=await page.evaluate(async path=>{
            const a=await M.other(path),b=await M.other(path,true);
            const rock=M.heroes.find(h=>h.id==='shipo');
            return {clips:M.scan(b),checks:[
              M.lockedKeys(a,b,'run',['hind_L_foot','hind_R_foot']),
              M.lockedKeys(a,b,'sweep',['hind_L_foot','hind_R_foot']),
              M.lockedKeys(await M.actor(rock,'game',false),await M.actor(rock,'game',true),'quake',['mixamorigRightHand'],11)
            ]};
          },file);
          polished=extra.clips;
          result.locks=extra.checks;
        }
        result.others.push({file,polished,nameZh:(names[id.replace(/-far$/,'')]||id)+(id.endsWith('-far')?'・遠景':''),clips});
      }
      await page.close();
    }
    fs.writeFileSync(path.join(__dirname,'motion.json'),JSON.stringify(result,null,1)+'\n');
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});
