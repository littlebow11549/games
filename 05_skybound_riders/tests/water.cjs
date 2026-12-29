// SR-06.1a. Isolate depth using the real vertex transforms and production meshes.
// Compare water fragments against the playable height field at the ray's sea-level
// intersection. Avoid distant LOD transitions and ambiguous shoreline samples.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try {
   const {page,errors}=await newPage(b,768,432);
   page.setDefaultTimeout(180000);
   await page.goto(origin+'05_skybound_riders/flight/?dev=all&from=high&lang=zh-Hant&view=first&quality=medium');
   await page.waitForFunction(()=>window.srAir?.phase==='ready');
   const rows=await page.evaluate(()=>{
     srAir.freeze();srAir.settings.audio=false;
     srAir.session.options.reduced=false;srAir.settings.reduced=false;srAir.start();
     const {scene,review,world,f,chase,camera}=srAir.session;
     const {renderer:r,THREE:T}=review,gl=r.getContext();
     srAir.paint(0);
     const pair=new T.Scene(),plane=scene.getObjectByName('water'),land=scene.getObjectByName('Shore, roads and mountain relief');
     for(const [item,rgb] of [[plane,'0.,0.,1.'],[land,'0.,1.,0.']]){
       // Reuse render order, clipping and depth state. Replace only the fragment colour.
       item.material.fragmentShader='void main(){gl_FragColor=vec4('+rgb+',1.);}';
       item.material.needsUpdate=true;
       pair.add(item);
     }
     const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,buffer=new Uint8Array(w*h*4);
     const result=[],p=camera.position,a=new T.Vector3();
     f.roll=0;f.turn=0;chase.bank=0;chase.pitch=f.pitch;
     for(let i=0;i<6;i++)world.update({time:f.time,x:f.x,y:f.y,z:f.z,camera,dt:0,reduced:false});
     // Retain the high launch, real head joint and view transform for the entire sweep.
     for(let j=0;j<8;j++){
       f.yaw=f.track=chase.heading=j*Math.PI/4;
       chase.reset=true;
       srAir.session.draw(0);
       plane.position.set(f.x,0,f.z);
       r.render(pair,camera);
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buffer);
       let river=0,dry=0,wet=0,empty=0,shore=0;
       for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
         const index=4*(x+w*y);
         a.set((x+.5)*2/w-1,(y+.5)*2/h-1,.1).unproject(camera).sub(p).normalize();
         if(a.y>=0)continue;
         const d=-p.y/a.y;
         if(d>6000)continue;
         const level=world.heightAt(p.x+d*a.x,p.z+d*a.z);
         if(level>4.9)dry++;
         if(buffer[index+2]>=175){
           if(level>4.9)wet++;
           else if(level<0)river++;
           else shore++;
         }
         if(!buffer[index+1]&&!buffer[index+2])empty++;
       }
       result.push({view:'K0'+(j+1),yaw:j*45,wet,dry,river,shore,empty,
         bits:gl.getParameter(gl.DEPTH_BITS),error:gl.getError()});
     }
     return result;
   });
   fs.writeFileSync(path.join(out,'water.json'),JSON.stringify(rows,null,2)+'\n');
   for(const row of rows)console.log(row.view,JSON.stringify(row));
   assert.deepEqual(errors,[]);
   const k6=rows[5];
   assert(k6.dry>20000&&k6.river>5000,'Both the basin and river must be visible');
   for(const row of rows){
     assert.equal(row.error,0);
     assert.equal(row.empty,0);
     assert(row.wet<=.002*row.dry,'Water fragments on dry land at '+row.view);
   }
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
