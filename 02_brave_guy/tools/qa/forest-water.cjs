// Verify the animated in-game tile shader, not the still concept or a post effect.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    const url=new URL('/02_brave_guy/play.html?polish=1&dev=all&q=1',process.argv[2]||'http://127.0.0.1:8885');
    await page.goto(url.href);await page.waitForFunction(()=>window.__booted,null,{timeout:60000});
    await page.evaluate(()=>__dev.start('2-1'));
    await page.waitForFunction(()=>{if(__game.dialog)__dev.skipDialog();return __game.game.phase==='playing'&&!__game.dialog},{timeout:60000});
    await page.evaluate(async()=>{
      __dev.walkTest();
      const T=await import(new URL('vendor/three/three.module.min.js',location.href));
      const m=await (await fetch('assets/runtime/stage-art/routes/2-1/scene.json')).json(),t=m.tiles.find(t=>t.file.endsWith('31.webp'));
      const world=(x,y)=>new T.Vector3((t.x+(x+110-16)/1044*t.w-.5)*m.width,0,(t.y+(y+170-16)/979*t.h-.5)*m.depth);
      const deck=world(505,205);
      __dev.warp(deck.x,deck.z);
      const scene=__game.hero.visual.root.parent, group=scene.getObjectByName('Illustrated 2-1');
      if(!group.children.some(o=>o.material.map.image instanceof HTMLCanvasElement))throw Error('Bridge patch missing');
      const renderer=await new Promise(resolve=>{
        const previous=scene.onAfterRender;scene.onAfterRender=function(r){scene.onAfterRender=previous;resolve(r);};
      });
      const isolated=new T.Scene();
      for(const mesh of group.children)isolated.add(mesh.clone());
      // Clone the real game camera at the bridge, preserving projection and pose.
      const camera=__game.camera.clone();camera.updateMatrixWorld();
      const width=390,height=844,rt=new T.WebGLRenderTarget(width,height);
      const centers={water:[[462,115],[493,297],[450,291]],deck:[[505,205],[470,228]]};
      window.readBridge=()=>{
        const old=renderer.getRenderTarget();
        const result={water:[],deck:[]};
        try{
          renderer.setRenderTarget(rt);renderer.render(isolated,camera);
          Object.entries(centers).forEach(([name,points])=>points.forEach(([x,y])=>{
            const p=world(x,y).project(camera),w=24;
            const sx=Math.round((p.x*.5+.5)*width)-w/2, sy=Math.round((p.y*.5+.5)*height)-w/2;
            if(sx<0||sy<0||sx+w>width||sy+w>height)throw Error('Probe out of frame '+name);
            const a=new Uint8Array(w*w*4);renderer.readRenderTargetPixels(rt,sx,sy,w,w,a);result[name].push(a);
          }));
          return {water:result.water.flatMap(a=>Array.from(a)),deck:result.deck.flatMap(a=>Array.from(a))};
        }finally{renderer.setRenderTarget(old);}
      };
    });
    const collect=async()=>{
      const first=await page.evaluate(()=>readBridge());
      await page.waitForTimeout(900);
      const second=await page.evaluate(()=>readBridge());
      return Object.fromEntries(Object.entries(first).map(([name,a])=>[name,{n:a.length/4,changed:a.filter((v,i)=>i%4===0&&a.slice(i,i+3).some((q,j)=>q!==second[name][i+j])).length}]));
    };
    const standard=await collect();
    assert(standard.water.changed>10,'water visibly changes across frames');
    assert.equal(standard.deck.changed,0,'deck remains still');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForTimeout(150);
    const reduced=await collect();
    assert.equal(reduced.water.changed,0);
    assert.equal(reduced.deck.changed,0);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({standard,reduced,errors}));
  }finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
