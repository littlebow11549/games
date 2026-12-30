// Free camera review of the production map, not player-flight evidence.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const quality=process.env.SR_QUALITY||'medium';
const shots=[
  ['chiangHall',38,59,-138,25],['libertyGate',25,26,-80,15],
  ['grandHotel',60,47,139,38],['sunYatSen',78,44,125,14],['taipeiStation',112,64,148,11],
  ['redHouse',65,25,43,7,22],['northGate',10,8,-22,5],
  ['presidentHall',61,52,157,22],['songshanAir',185,94,-176,7],
  ['theaterHall',64,42,136,19],['concertHall',62,42,124,19],
  ['domesticAir',-62,46,-107,6],['libertyGate',-170,245,-185,0,0,206],
  ['songshanAir',-1038,108,-638,1,433,-612]
];
(async()=>{
 const b=await launch();
 try{
   const {page,errors}=await newPage(b,864,486);
   page.setDefaultTimeout(120000);
   page.on('pageerror',e=>console.error(e.stack));
   page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
   await page.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant&view=first');
   await page.locator('.title-stack').waitFor();
   await page.evaluate(async quality=>{
     srReview.freeze();srReview.state.settings.audio=false;
     await srReview.fly({map:'taipei',id:'blade',quality,reduced:false});
     const {rider,arms,world}=srReview.session;
     srReview.session.resize(864,486);
     rider.root.visible=arms.root.visible=false;
     if(!world.root.children.some(o=>o.userData.landmark==='chiangHall'))throw Error('Not a mapped Taipei session');
   },quality);
   for(let i=0;i<shots.length;i++){
     const [key]=shots[i];
     if(process.argv.length>2&&!process.argv.slice(2).includes(key))continue;
     const {data,gl,contact}=await page.evaluate(([key,u,h,v,ty,tx=0,tz=0])=>{
       const {camera,review:{renderer},scene,world,sky,f}=srReview.session;
       const mesh=world.root.children.find(o=>o.userData.landmark===key);
       const p=(x,y,z)=>mesh.localToWorld(mesh.position.clone().set(x,y,z));
       const eye=p(u,h,v);
       camera.position.copy(eye);camera.fov=47;camera.lookAt(p(tx,ty,tz));
       camera.updateProjectionMatrix();camera.updateMatrixWorld();
       Object.assign(f,{x:eye.x,y:eye.y,z:eye.z});
       world.update({time:0,...eye,camera,reduced:true});
       sky.update(f,0,camera);
       renderer.render(scene,camera);
       return {gl:renderer.getContext().getError(),data:renderer.domElement.toDataURL().split(',')[1],contact:world.probe(eye.x,eye.y,eye.z,1.6)};
     },shots[i]);
     const name=quality+'-'+key+'-'+i+'.png';
     assert.equal(gl,0,name);assert.equal(contact,null,name);assert.deepEqual(errors,[]);
     fs.writeFileSync(path.join(out,name),Buffer.from(data,'base64'));
     console.log(name,contact);
   }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
