// Standalone browser rig regression. Use a server rooted at 03_endless_war.
// The same authored impact must survive a simultaneous flash in both LODs.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const p=await b.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.route('**/test-foes*',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js"}}</script><script>window.EW={VERSION:"proof"}</script>'}));
    await p.goto((process.argv[2]||'http://127.0.0.1:8079/03_endless_war')+'/test-foes?look=film&battle=1');
    const report=await p.evaluate(async()=>{
      const T=await import('three'),beasts=await import('./js/world/tripo4.js');
      const {hunterMech}=await import('./js/world/hunter-mech.js');
      const rows=[];
      for(const key of ['mini','pao','kui','di'])for(const far of [false,true]){
        await beasts.prepare(key,far);
        const run=(preview,hurt)=>{
          history.replaceState(null,'',preview?'?look=film&battle=1':'?look=film');
          const rig=beasts.make(key,null,true),bones=[];
          rig.root.traverse(o=>{if(o.isBone)bones.push(o)});
          const a={hit:0,hurt:0,dt:1/60,wind:0,move:0,down:0,id:'skill',still:false};
          for(let i=0;i<30;i++){a.wind=i/30;rig.animate(a);}
          a.wind=0;a.hit=1;a.hurt=hurt;rig.animate(a);
          return {contact:bones.map(o=>o.quaternion.clone().normalize())};
        };
        const ref=run(true,0),old=run(false,1),battle=run(true,1);
        const deviation=take=>+(Math.max(...take.contact.map((q,i)=>q.angleTo(ref.contact[i])))*180/Math.PI).toFixed(4);
        rows.push({key,far,bones:ref.contact.length,oldErrorDeg:deviation(old),battleErrorDeg:deviation(battle)});
      }
      const r=new T.WebGLRenderer();r.setSize(160,160);
      const scene=new T.Scene(),c=new T.PerspectiveCamera(60,1,.01,100);
      c.position.set(0,1.3,3);
      const mat=new T.MeshStandardMaterial();
      const mech=hunterMech(x=>x,new T.BoxGeometry(),{shell:mat,joints:mat,lamps:mat},()=>{})();
      scene.add(mech,new T.HemisphereLight());
      const actor={x:0,z:0,g:{},state:'chase'};
      for(let i=0;i<8;i++){actor.z+=.04;mech.userData.stepMech(actor,1/60);r.render(scene,c);}
      const calls=r.info.render.calls,error=r.getContext().getError();
      r.dispose();
      return {rows,calls,error};
    });
    console.log(JSON.stringify({report,errors},null,2));
    assert.deepEqual(errors,[]);
    assert.equal(report.calls,3);assert.equal(report.error,0);
    for(const r of report.rows)assert.ok(r.bones>0 && r.battleErrorDeg<.2 && r.oldErrorDeg>r.battleErrorDeg);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
