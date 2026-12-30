// World-space invariants for the valley and its 95 m grass transition.
// Run directly in Node. Includes the low-tier camera padding on turns.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {heightAt} from '../js/wild/land.js';
import {flowerBank} from '../js/wild/meadow-bloom.js';
import {canopyView,plantBox} from '../js/wild/canopy-view.js';
import {meadowStream,placePlant} from '../js/wild/meadow.js';
import {randomSeed} from '../js/math.js';

function plant(capacity){
  return {visible:true,count:0,instanceMatrix:new T.InstancedBufferAttribute(new Float32Array(capacity*16),16)};
}
const limits={low:[2200,1520,1184,29**2],medium:[8400,5600,2000,37**2],high:[15700,10600,2752,45**2]};
for(const [tier,caps] of Object.entries(limits)){
  const [plain,petals,drifts,cups]=caps.map(plant),bent=plant(caps[0]);
  let builds=0;
  const field=meadowStream(plain,petals,drifts,tier,cups,heightAt,null,()=>{builds++;return bent;});
  function local(x,z,px=x,pz=z){
    const roots=new Map();
    for(const [name,mesh] of [['plain',plain],['bank',bent],['head',cups]]){
      const m=mesh.instanceMatrix.array;
      for(let j=0;j<mesh.count*16;j+=16){
        const u=m[j+12],v=m[j+14];
        if((u-x)**2+(v-z)**2>14.6**2||(u-px)**2+(v-pz)**2>14.6**2)continue;
        assert(Math.abs(m[j+13]+.126-heightAt(u,v))<.001,'detached stem');
        const key=u+','+v+(name==='head'?',cup':'');
        assert(!roots.has(key),'duplicate root '+key);
        roots.set(key,name);
      }
    }
    return roots;
  }
  const path=[];
  for(let i=0;i<=240;i++){
    const x=646+Math.sin(i*.025)*6,z=14255+i;
    path.push([x,z]);
  }
  path.push(...path.slice(0,-1).reverse());
  let touched=0,changes=0,mixed=0,peak=0,edge=0;
  let cell,px,pz;
  const rootBook=new Map();
  for(const [x,z] of path){
    const id=Math.floor(x/12)+','+Math.floor(z/12);
    // Compare roots visible at both positions. A plant newly entering
    // the 14.6 m range during a one-metre step is an expected change.
    const previousX=px,previousZ=pz;
    const before=cell&&cell!==id?local(x,z,previousX,previousZ):null;
    px=x;pz=z;
    const changed=field.update(x,heightAt(x,z)+3,z);
    if(!changed){assert.equal(cell,id);continue;}
    peak=Math.max(peak,cups.count);
    if(bent.visible&&plain.visible)mixed++;
    if(flowerBank(x,z)>0&&flowerBank(x,z)<1)edge++;
    const after=local(x,z);
    if(before){
      assert.deepEqual(local(x,z,previousX,previousZ),before,tier+' family or head changed at '+id);
      touched+=before.size;changes++;
    }
    if(rootBook.has(id))assert.deepEqual(local(...rootBook.get(id).position),rootBook.get(id).roots);
    else rootBook.set(id,{position:[x,z],roots:after});
    assert(cups.count<caps[3],'flower allocation truncated the row');
    cell=id;
  }
  assert(changes>35&&touched>9000&&edge>8&&mixed>=edge);
  assert.equal(builds,1,'bank batch reallocated on return');
  const [x,z]=path.at(-1),y=heightAt(x,z);
  const beforeClimb=local(x,z);
  field.update(x,y+110,z);
  assert(!bent.visible&&!plain.visible&&!petals.visible&&!cups.visible);
  field.update(x,y+3,z);
  assert(bent.visible&&cups.visible&&petals.visible);
  assert.deepEqual(local(x,z),beforeClimb);
  assert(beforeClimb.size>0);
  field.dispose();
  console.log(tier,{changes,touched,mixed,peak,visibleChanges:0});
}

const eye=new T.PerspectiveCamera(78,390/844,.16,26700);
const frustum=new T.Frustum(),vp=new T.Matrix4();
const view=canopyView(false,true),sea=canopyView(true,true),groups=[];
const random=randomSeed(4958);
for(const range of [33,34,101,14.6]){
  const total=1481,mesh=plant(total),roots=[];
  const m=new Float32Array(total*16),c=new Float32Array(total*3);
  mesh.instanceColor=new T.InstancedBufferAttribute(c.slice(),3);
  let cx,cz;
  for(let i=0;i<total;i++){
    if(i%17===0){
      const a=random()*2*Math.PI,r=random()*range*1.54;
      cx=Math.cos(a)*r;cz=Math.sin(a)*r;
    }
    const x=cx+11*(random()-.5),z=cz+11*(random()-.5),y=.8+1.14*Math.sin(x*.33),w=1+random()*2,h=.8+random();
    placePlant(m,16*i,x,y,z,w,h,w,random()*Math.PI*2,.122,.087);
    c[i*3]=i;
    roots.push(new T.Sphere(new T.Vector3(x,y+h/2,z),Math.hypot(w*.6,h*.55)));
  }
  const rows=view.tiles(mesh,range,range===33,range===14.6);
  const other=range===14.6?plant(total):null;
  if(other)other.instanceColor=new T.InstancedBufferAttribute(c.slice(),3);
  const reflected=other&&sea.tiles(other,range,false,true);
  for(let i=0;i<total;i+=17){
    const ids=Uint8Array.from({length:Math.min(17,total-i)},(_,j)=>j);
    const matrices=m.subarray(i*16,(i+17)*16),colors=c.subarray(i*3,(i+17)*3);
    const box=plantBox(new Float64Array(7),0,matrices);
    rows.push(matrices,colors,box,ids);
    reflected?.push(matrices,colors,box,ids);
  }
  groups.push({range,total,mesh,roots,m,shown:new Uint8Array(total),other,union:new Uint8Array(total)});
}
let shouldSee=0,submitted=0,available=0,mirrorOnly=0;
for(let i=0;i<210;i++){
  // Odd poses intentionally stay inside the cached visibility envelope.
  const j=i>>1,t=i%2;
  eye.aspect=[390/844,844/390,320/568,1,932/428][Math.floor(j/21)];
  eye.fov=75+11*Math.sin(j*.118)+1.93*t;
  eye.position.set(8*Math.sin(j*.3)+t*5.61,4.42+3.98*Math.sin(j*.28),9*Math.cos(j*.32));
  eye.rotation.set(-.15+.35*Math.cos(j*.17),.355*j+.07*t,.49*Math.sin(j*.22),'YXZ');
  eye.updateProjectionMatrix();eye.updateMatrixWorld();
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
  if(i===60)for(const group of groups)group.mesh.visible=false;
  if(i===61)for(const group of groups)group.mesh.visible=true;
  view.submit(eye,true);sea.submit(eye,true);
  for(const {range,total,mesh,roots,m,shown,other,union} of groups){
    if(!mesh.visible){assert.equal(mesh.count,0);continue;}
    shown.fill(0);available+=total;submitted+=mesh.count;
    for(let a=0,last=-1;a<mesh.count;a++){
      const index=mesh.instanceColor.getX(a);
      assert(index>last&&index<total,'instance order changed');
      assert.equal(mesh.instanceMatrix.array[a*16+12],m[index*16+12]);
      last=index;shown[index]=1;
    }
    if(other){
      union.fill(0);
      for(let j=0;j<other.count;j++)union[other.instanceColor.getX(j)]=1;
    }
    for(let a=0;a<total;a++){
      const dx=eye.position.x-m[a*16+12],dy=range===33?0:eye.position.y-m[a*16+13],dz=eye.position.z-m[a*16+14];
      const main=dx*dx+dy*dy+dz*dz<=range*range&&frustum.intersectsSphere(roots[a]);
      if(other){
        const sphere=roots[a];
        sphere.center.y*=-1;
        const wet=dx*dx+(eye.position.y+m[a*16+13])**2+dz*dz<=range*range&&frustum.intersectsSphere(sphere);
        sphere.center.y*=-1;
        if(wet&&!main)mirrorOnly++;
        if(wet||main)assert(union[a],'missing flower in water reflection');
      }
      if(!main)continue;
      shouldSee++;
      assert(shown[a],'missing in-range root '+[i,a,range]);
    }
  }
}
assert(shouldSee>30000&&submitted<available*.8&&mirrorOnly>200);
view.dispose();sea.dispose();
console.log({cameraPoses:210,available,submitted,shouldSee,mirrorOnly,missed:0});
