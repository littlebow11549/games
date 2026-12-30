// From 03_endless_war run node tools/tests/far-detail.cjs URL OUT.
// Fixed camera on the game's real actors. Only the old take serves JS from Git.
const {chromium}=require('playwright'),{execFileSync}=require('node:child_process');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.argv[2]||'http://127.0.0.1:8079/03_endless_war';
const dir=process.argv[3]||'/tmp/ew-far';
const rev='70aa6664ac5f530e31f46a936bc1cff9d439c939';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const rows={},errors=[];
  try{
    for(const take of ['base','new']){
      const p=await browser.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      if(take==='base')await p.route('**/js/world/*.js',route=>{
        const file=new URL(route.request().url()).pathname.split('/').pop();
        const body=execFileSync('git',['show',rev+':03_endless_war/js/world/'+file],{maxBuffer:5000000});
        return route.fulfill({contentType:'text/javascript',body});
      });
      await p.route('**/test-far*',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js"}}</script><script>window.EW={VERSION:"proof"}</script>'}));
      await p.goto(base+'/test-far?look=film&battle=1&quickpass=1&beasts=tripo-far&ar112=far');
      for(const key of ['mini','kui','pao','di','zhulong']){
        rows[key]??={};
        const {image,...data}=await p.evaluate(async({key,frame})=>{
          const T=await import('three'),four=await import('./js/world/tripo4.js'),ar=await import('./js/world/ar112.js');
          const s=new T.Scene(),renderer=window.renderer??=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
          renderer.setSize(880,880);renderer.setClearColor(0x182237);
          s.add(new T.HemisphereLight(0xfff6f1,0xbab6e2,1.55));
          const sun=(c,v,x,y,z)=>{const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);s.add(l)};
          sun(0xffe0c1,2.05,5,10,6);sun(0xa3caff,2,-3,5,-5);sun(0xfce5d4,.5,-3,0,7);
          const dragon=key==='zhulong';
          if(dragon)await ar.prepare('5-2');else await four.prepare(key,true);
          const rig=dragon?ar.zhulong(true):four.make(key,null,true),model=rig.root;
          if(dragon)rig.animate({mesh:model,flash:0,state:'idle',x:0,z:0},.05,.05,0,false);
          else rig.animate({hit:0,move:0,wind:0,hurt:0,down:0,dt:.05,id:'',still:false});
          model.rotation.y=dragon?.31:.42;model.updateMatrixWorld(true);s.add(model);
          if(!frame){
            const box=new T.Box3().setFromObject(model,true),sz=box.getSize(new T.Vector3());
            frame={center:box.getCenter(new T.Vector3()).toArray(),half:Math.max(sz.x,sz.y+.15*sz.z)*.56};
          }
          const h=frame.half,center=new T.Vector3(...frame.center),cam=new T.OrthographicCamera(-h,h,h,-h,.001,h*10);
          cam.position.copy(center);cam.position.z+=h*5;cam.position.y+=h*.82;cam.lookAt(center);
          renderer.render(s,cam);
          let maxWeightError=0,projected=false,color=0;
          model.traverse(o=>{
            if(!o.isMesh)return;
            const g=o.geometry,a=g.attributes.skinWeight;
            projected||=!!g.userData.beastCut?.projected;
            color=Math.max(color,o.material.map?.image?.width||0);
            if(a)for(let j=0;j<a.count;j++)maxWeightError=Math.max(maxWeightError,Math.abs(1-a.getX(j)-a.getY(j)-a.getZ(j)-a.getW(j)));
            if(!g.attributes.position.array.every(Number.isFinite))throw Error(key+' invalid vertex');
          });
          return {frame,color,projected,maxWeightError,tris:renderer.info.render.triangles,calls:renderer.info.render.calls,image:renderer.domElement.toDataURL()};
        },{key,frame:rows[key].base?.frame});
        rows[key][take]=data;console.log(key,take,JSON.stringify(data));
        fs.writeFileSync(dir+'/'+key+'-'+take+'.png',Buffer.from(image.split(',')[1],'base64'));
        assert.deepEqual(errors,[]);
      }
      await p.close();
    }
    fs.writeFileSync(dir+'/far.json',JSON.stringify({rev,rows,errors},null,2)+'\n');
    for(const [key,{base:a,new:b}] of Object.entries(rows)){
      assert.equal(b.calls,a.calls,key);assert.equal(b.projected,true,key);
      assert.equal(b.color,key==='zhulong'?2048:1536,key);
      assert.ok(b.maxWeightError<.001,key);
      assert.deepEqual(b.frame,a.frame);
      execFileSync('convert',[dir+'/'+key+'-base.png',dir+'/'+key+'-new.png','+append','-quality','94',dir+'/'+key+'-pair.webp']);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
