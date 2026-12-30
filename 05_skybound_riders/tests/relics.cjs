// Offline WebGL material board. Use the actual two sets of pooled meshes,
// shaders and draw paths. This deliberately enlarges geometry for inspection.
// tests/pickups.cjs covers the normal projected size with in-game scenery.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
  const browser=await launch();
  try{
    const {page,errors}=await newPage(browser,1280,640);
    const home=origin+'05_skybound_riders/';
    await page.route(home+'relics.html*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Relics</title>'}));
    const boards=[];
    for(const preview of [false,true]){
      await page.goto(home+'relics.html'+(preview?'?art=celestial':''));
      const {image,...board}=await page.evaluate(async()=>{
        const T=await import('./vendor/three/three.module.js');
        const {makePickups}=await import('./js/pickups.js');
        const {artPreview}=await import('./js/emblem-mode.js?v=r56-art');
        const {items}=await import('./js/config.js');
        const keys=Object.keys(items),width=1280,height=640;
        const renderer=new T.WebGLRenderer({antialias:true});
        renderer.setSize(width,height,false);
        renderer.setClearColor(0x263957);
        renderer.outputColorSpace=T.SRGBColorSpace;
        const scene=new T.Scene(),camera=new T.PerspectiveCamera(17,width/height,16,6000);
        camera.position.z=height*.5/Math.tan(camera.fov*Math.PI/360);
        camera.updateMatrixWorld();
        const matrix=new T.Matrix4(),q=new T.Quaternion();
        const rows=[];
        function row(y,size,rig=false){
          const root=new T.Group();scene.add(root);
          const draw=makePickups(root);
          const cargo=keys.map((key,i)=>({x:(i-2)*256,y,z:0,key,phase:0}));
          draw(cargo,camera,2.456,true);
          const bodies=keys.map(k=>root.getObjectByName('pickup-'+k));
          for(const mesh of root.children){
            for(let i=0;i<mesh.count;i++){
              mesh.getMatrixAt(i,matrix);
              if(rig&&mesh.name!=='pickup-halo'){
                const center=new T.Vector3().setFromMatrixPosition(matrix);
                q.setFromEuler(new T.Euler(-.27,.53,.045,'YXZ'));
                matrix.makeRotationFromQuaternion(q).setPosition(center);
              }
              const k=size/matrix.getMaxScaleOnAxis();
              matrix.scale(new T.Vector3(k,k,k));mesh.setMatrixAt(i,matrix);
            }
          }
          const facets=bodies.map(b=>(b.geometry.index?.count||b.geometry.attributes.position.count)/3);
          rows.push({size,facets});
        }
        const field=new T.Mesh(new T.PlaneGeometry(width+12,150),new T.MeshBasicMaterial({color:0xd3ecfa}));
        field.position.set(0,-249,-12);scene.add(field);
        row(193,106);row(-51,106,true);row(-219,30);row(-288,13);
        renderer.render(scene,camera);
        const image=artPreview?renderer.domElement.toDataURL('image/png').split(',')[1]:null;
        const gl=renderer.getContext(),capture={...renderer.info.render};
        const errors=gl.getError();
        renderer.dispose();
        return {artPreview,rows,capture,errors,image};
      });
      assert.equal(board.artPreview,preview);
      assert.equal(board.capture.calls,25);
      assert.equal(board.errors,0);
      assert.deepEqual(board.rows[0].facets,board.rows[2].facets);
      assert.deepEqual(board.rows[0].facets,board.rows[1].facets);
      boards.push(board.rows[0].facets);
      assert(board.rows[0].facets.reduce((a,b)=>a+b)<1500);
      if(preview)fs.writeFileSync(path.join(out,'materials.png'),Buffer.from(image,'base64'));
      console.log(JSON.stringify(board));
      assert.deepEqual(errors,[]);
    }
    assert.notDeepEqual(boards[0],boards[1]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
