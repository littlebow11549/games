// Isolated *production* sky and lights. For iteration only. Review the full
// flight after this pass. Positive azimuth looks right of the real sun.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {launch,newPage,origin,out}=require(path.resolve(process.env.SR_TREE||path.join(__dirname,'..'),'tests/browser.cjs'));
const width=+(process.env.SR_W||450),height=+(process.env.SR_H||272);
const cases={
  taipei:['taipei',0],tokyo:['tokyo',0],shanghai:['shanghai',0],hollywood:['hollywood',0],
  meadow:['wild',13840],sand:['wild',-9900],reef:['wild',1250]
};
const list=process.argv.length>2?process.argv.slice(2):Object.keys(cases);
const angles=(process.env.SR_ANGLE||'0,1.1,3.14159').split(',').map(Number);
const pitch=+(process.env.SR_PITCH||.36);
const span=+(process.env.SR_FOV||51);
(async()=>{
 const b=await launch();
 try{
   const {page,errors}=await newPage(b,width,height,true);
   page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-1120))});
   const start=origin+'05_skybound_riders/sky-grade.html';
   await page.route(start,r=>r.fulfill({contentType:'text/html',body:'<html><body><canvas></canvas></body></html>'}));
   await page.goto(start);
   const info=await page.evaluate(async({width,height,span})=>{
     const {createRenderer}=await import('./js/engine.js');
     const T=await import('./vendor/three/three.module.js');
     const {makeSky}=await import('./js/sky.js');
     const r=createRenderer(document.querySelector('canvas')),gl=r.getContext();
     r.setDrawingBufferSize(width,height,1);
     const camera=new T.PerspectiveCamera(span,width/height,.22,26700);
     const pixel=new Uint8Array(4);
     let scene,current,sky;
     window.render=async({map,z,angle,pitch,time,n,y})=>{
       if(map!==current){
         sky?.dispose();scene=new T.Scene();
         sky=await makeSky(scene,map,'low');
         current=map;
       }
       const yaw=Math.atan2(sky.sun.x,-sky.sun.z)+angle;
       camera.rotation.set(pitch,-yaw,0,'YXZ');
       camera.position.set(0,y,z);
       sky.update({x:0,y,z,yaw},time,camera);
       const sync=()=>gl.readPixels(2,2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
       const render=()=>{r.info.reset();r.render(scene,camera);};
       render();sync();
       const data=r.domElement.toDataURL('image/png').split(',')[1];
       const a=performance.now();
       for(let i=0;i<n;i++){sky.update({x:0,y,z,yaw},time+(i+1)/30,camera);render();}
       sync();
       return {data,elapsed:(performance.now()-a)/(n||1),tri:r.info.render.triangles,calls:r.info.render.calls,gl:gl.getError()};
     };
     return gl.getParameter(gl.RENDERER);
   },{width,height,span});
   const rows=[];
   for(const key of list)for(const [i,angle] of angles.entries()){
     const [map,z]=cases[key];
     const o={map,z,angle,pitch,time:4,y:Number(process.env.SR_HEIGHT||45),n:+(process.env.SR_TIME||0)};
     const {data,...row}=await page.evaluate(o=>render(o),o);
     const name=key+'-'+i;
     assert.equal(row.gl,0);assert(row.calls===1||row.calls===2);assert.deepEqual(errors,[]);
     fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
     rows.push({key,...o,...row});
   }
   fs.writeFileSync(path.join(out,'sky.json'),JSON.stringify({info,width,height,span,rows},null,2));
   console.log(rows.length,'background captures',rows[0].tri,'triangles, GL clean.');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
