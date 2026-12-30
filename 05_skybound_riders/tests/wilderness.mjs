// Numerical checks for the wild map. Run with node tests/wilderness.mjs.
// Full WebGL passes, camera rotations and screenshots are in wilderness.cjs.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {makeWeather} from '../js/sky.js';
import {SKY} from '../js/config.js';
import {buildSurface} from '../js/wild/tiles.js';
import {canopyView} from '../js/wild/canopy-view.js';
import {makeRocks} from '../js/wild/rocks.js';
import {makeFalls} from '../js/wild/waterfall.js';
import {headwater} from '../js/wild/headwater.js';
import {waterField} from '../js/wild/spring.js';
import {heightAt,falls,wildSpawn,wildSpawns} from '../js/wild/land.js';
import {ranges,highRange} from '../js/wild/high-range.js';

const weather=makeWeather(),sun=new T.Vector3(...SKY.wild.sun).normalize();
const cam=new T.PerspectiveCamera(78,390/844,.22,26700);
function setView(x,y,z,yaw=0,pitch=0,roll=0){
  cam.position.set(x,y,z);
  cam.rotation.set(pitch,-yaw,roll,'YXZ');
  cam.updateMatrixWorld();
}

// Confirm that conservative culling never drops a visible tree after
// turning, changing aspect, then returning to the exact original pose.
{
  const group=canopyView();
  const objects=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),4096);
  const data=[],color=new T.Color(),matrix=new T.Matrix4();
  for(let i=0;i<objects.count;i++){
    const x=(i%64-32)*7,z=((i>>6)-32)*7,y=Math.sin(x*.51+z*.14)*14;
    matrix.makeScale(2,8,2);matrix.setPosition(x,y,z);
    objects.setMatrixAt(i,matrix);objects.setColorAt(i,color.setRGB(i/4096,.5,.8));
    data.push(new T.Vector3(x,y+4,z));
  }
  group.record([objects]);
  const wanted=new T.Frustum(),vp=new T.Matrix4(),shown=new Set();
  let views=0;
  for(let i=0;i<=128;i++){
    cam.aspect=i>=52&&i<83?844/390:390/844;
    cam.fov=78+Math.sin(i*.35)*4;cam.updateProjectionMatrix();
    setView(5*Math.sin(i*.1),13,6*Math.cos(i*.14),i*Math.PI/64,-.14,Math.sin(i*.091)*.47);
    wanted.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    group.submit(cam);
    shown.clear();
    for(let k=0;k<objects.count;k++)shown.add(Math.round(objects.instanceColor.getX(k)*4096));
    assert(shown.size>90&&shown.size<3700);
    for(let j=0;j<data.length;j++)if(wanted.containsPoint(data[j])){
      assert(shown.has(j),'visible tree omitted');
    }
    views++;
  }
  group.dispose();objects.geometry.dispose();objects.material.dispose();objects.dispose();
  console.log('Canopy, 4096 trees /',views,'banked and rotated views, no missing centres');
}

// All range sections face up. Their outer apron and approach sink below
// the true contact surface. Validate indices as well as geometry values.
let mountainTriangles=0;
for(const range of ranges){
  const rows=highRange(range);
  let row;do{row=rows.next();}while(!row.done);
  const {position:p,indices,normal,shade}=row.value;
  assert.equal(p.length,normal.length);assert.equal(shade.length*3,p.length);
  assert(indices.length>60);mountainTriangles+=indices.length/3;
  for(let k=0;k<p.length;k+=3){
    const y=heightAt(p[k],p[k+2]);
    assert(p[k+1]-675<y,'approach surface protrusion');
    assert(Math.abs(Math.hypot(normal[k],normal[k+1],normal[k+2])-1)<1e-5);
  }
  for(let k=0;k<indices.length;k+=3){
    const a=3*indices[k],b=3*indices[k+1],c=3*indices[k+2];
    const area=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]);
    assert(area>0,'inverted mountain face');
  }
}
console.log('Ridges,',ranges.length,'patches /',mountainTriangles,'triangles checked');

for(const quality of ['low','medium','high']){
  const root=new T.Group(),rocks=makeRocks(root,quality,weather);
  const terrain=buildSurface(quality,weather,sun,null,rocks.shade);
  root.add(terrain.root);
  const flow=makeFalls(root,quality,weather,{weather,sun},terrain.floor);
  const contact=waterField(root,heightAt);
  const surface=root.getObjectByName('waterfall');
  let rooted=0;
  const ridge={cascade:'alpine-ridges-4',frost:'alpine-ridges-0',
    isles:'basalt-ridges-0',shore:'basalt-ridges-0'};
  for(const name of Object.keys(wildSpawns)){
    const spawn=wildSpawn(name),{x,y,z,yaw}=spawn;
    terrain.update(x,z,spawn);
    if(ridge[name])assert(terrain.root.getObjectByName(ridge[name])?.visible,'departure ridge '+name);
    setView(x,y,z,yaw,-.09);
    const pose={x,y,z,time:5,camera:cam};
    terrain.update(x,z,pose);rocks.update(x,z,cam,terrain.floor);flow.update(pose);
    assert.equal(contact.heightAt(x,z),heightAt(x,z),name+' contact level');
    assert.equal(contact.waterAt(x,z),heightAt(x,z)<0?0:null,name+' water');
    assert.equal(surface.parent.visible,Math.hypot(x-falls.x,z-falls.z)<6200);
    assert(Math.abs(terrain.floor(x,z)-heightAt(x,z))<4,'near grid tracking');
    terrain.update(x,z,{...pose,reduced:true});
    assert.equal(root.getObjectByName('drifting-sand-and-snow').visible,false);
    root.traverseVisible(m=>{
      if(!m.isInstancedMesh)return;
      assert(m.count<=m.instanceMatrix.count);
      if(m.name==='shore-shale'){
        assert(m.count<=(quality==='low'?168:312),'foreground chip budget');
        const a=m.instanceMatrix.array;
        for(let k=0;k<16*m.count;k+=16){
          const under=terrain.floor(a[k+12],a[k+14])-a[k+13];
          const height=a[k+5];
          assert(height>0&&height<.791,'chip crown exceeds clearance');
          assert(under>=0&&Math.abs(under-height*.07)<.003,'floating chip');
          rooted++;
        }
      }
      for(const a of [m.instanceMatrix,m.geometry.attributes.foot])if(a){
        const data=a.array.subarray(0,m.count*a.itemSize);
        assert(data.every(Number.isFinite),'non-finite instance attributes');
      }
    });
  }
  assert(rooted>0,'no foreground chips');
  console.log(quality,rooted,'terrain-aligned chips within the draw budget');
  const {position,uv,streamDepth}=surface.geometry.attributes;
  // Crossing into this valley should use the real banks, not the much
  // coarser triangles under a camera that's still kilometres away.
  const bank=surface.geometry.clone(),survey=headwater(bank,{weather,sun});
  const map=survey.uniforms.skyline.value;
  const coarse=()=>assert.fail('distant camera LOD used for bank profile');
  let slices=0;
  while(!map.version&&slices++<230)survey.sample(coarse,false);
  assert.equal(map.version,1,'cross-district bank survey');
  const verify=headwater(bank,{weather,sun});
  verify.sample(heightAt,true);
  assert.deepEqual(map.image.data,verify.uniforms.skyline.value.image.data);
  survey.sample(coarse,true);
  assert.equal(map.version,1,'repeat upload during final approach');
  console.log(quality,'streaming reflection matches exact height profile in',slices,'slices');
  survey.dispose();verify.dispose();bank.dispose();
  const stones=root.getObjectByName('plunge-gravel').geometry.attributes.position;
  for(let i=0;i<stones.count;i++){
    const h=heightAt(falls.x+stones.getX(i),falls.z+stones.getZ(i));
    assert(stones.getY(i)<Math.max(0,h)+1.201,'outcrop exceeds clearance');
  }
  let upstream=0;
  for(let i=0;i<position.count&&uv.getY(i)<.445;i++){
    const y=heightAt(position.getX(i)+falls.x,position.getZ(i)+falls.z);
    assert(Math.abs(streamDepth.getX(i)+y-position.getY(i))<.002);
    upstream++;
  }
  const t=root.getObjectByName('flying-rills').geometry.attributes.position;
  // Each falling tongue starts at the same lip as the main waterfall.
  // It reaches the river in sqrt(2*119/g) seconds with a forward velocity.
  for(let i=0;i<t.count;i+=84){
    const dy=t.getY(i)-t.getY(i+80),dz=t.getZ(i)-t.getZ(i+80);
    assert(Math.abs(dy-4.905*4.93**2)<2);
    assert(dz>48&&dz<144);
  }
  const spring={x:falls.x,z:16042,track:.2,turn:.8};
  const spray={water:true,level:contact.waterAt(spring.x,spring.z),bow:8,speed:124,strength:.84};
  const uniforms=surface.material.uniforms;
  assert(spray.level>114);
  for(const reduced of [false,true]){
    flow.update({...spring,camera:cam,reduced});flow.upperWake(spring,spray);
    const wash=uniforms.wash.value;
    assert.equal(wash.x,.84*(reduced?.33:1));assert.equal(wash.w,spring.turn);
    flow.upperWake(spring,{...spray,level:0});assert.equal(wash.x,0);
    flow.upperWake(spring,{...spray,water:false});assert.equal(wash.x,0);
  }
  let releases=0;
  uniforms.skyline.value.addEventListener('dispose',()=>releases++);
  flow.dispose();rocks.dispose();terrain.dispose();
  assert.equal(releases,1);
  console.log(quality,'7 start levels, 4 launch skylines,',stones.count,'wet rocks vertices,',
    upstream,'upper vertices,',t.count/84,'tongues, wake and disposal passed');
}
weather.dispose();
