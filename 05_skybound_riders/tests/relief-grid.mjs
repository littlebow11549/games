// node tests/relief-grid.mjs
// Exercise the actual streamed terrain, including reflected and banked views.
// No WebGL timing claim: the browser harness covers visual regression.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {SKY} from '../js/config.js';
import {makeWeather} from '../js/sky.js';
import {heightAt,wildSpawn,wildSpawns} from '../js/wild/land.js';
import {buildSurface} from '../js/wild/tiles.js';
import {dryZone} from '../js/wild/sea-view.js';
import {foothills,shoulders} from '../js/wild/relief-foothills.js';
import {makeRocks} from '../js/wild/rocks.js';
import {smooth} from '../js/math.js';

const weather=makeWeather(),sun=new T.Vector3(...SKY.wild.sun).normalize();
const cam=new T.PerspectiveCamera(78,390/844,.22,26700);
const main=new T.Frustum(),mirror=new T.Frustum(),flip=new T.Matrix4().makeScale(1,-1,1);
const vp=new T.Matrix4(),box=new T.Box3(),point=new T.Vector3();
const names=Object.keys(wildSpawns);
for(const z of [-6151,-6150,16300,16301]){
  assert.equal(dryZone({y:1199,z}),z===-6151||z===16301);
  assert.equal(dryZone({y:1200,z}),false);
}
for(const data of shoulders){
  const gen=foothills(data);let step;
  do{step=gen.next();}while(!step.done);
  const {position:p,normal,indices}=step.value;
  assert(indices.length>300);
  for(let k=0;k<p.length;k+=3){
    assert(p[k+1]-675<heightAt(p[k],p[k+2]),'foothill visible on approach');
    assert(Math.abs(Math.hypot(normal[k],normal[k+1],normal[k+2])-1)<1e-5);
  }
}
function yAt(p,crag,k,x,z){
  const limit=-crag.getX(k);
  if(limit<=0)return p.getY(k);
  const distance=Math.max(Math.abs(p.getX(k)-x),Math.abs(p.getZ(k)-z));
  return p.getY(k)+crag.getY(k)*smooth(limit*.78,limit,distance);
}

for(const quality of ['low','medium','high']){
  const root=new T.Group(),rocks=makeRocks(root,quality,weather);
  const surface=buildSurface(quality,weather,sun,null,rocks.shade);
  const grids=surface.root.children.filter(o=>o.name.startsWith('land-'));
  let checked=0,hidden=0,transitions=0,edges=0;
  for(let t=0;t<84;t++){
    const spawn=wildSpawn(names[Math.floor(t/12)]);
    const x=spawn.x+Math.sin(t*.36)*78,z=spawn.z+Math.cos(t*.46)*43;
    const y=Math.max(0,heightAt(x,z))+[9,96,434,1480][t%4];
    cam.aspect=t%3===0?844/390:390/844;
    cam.updateProjectionMatrix();cam.position.set(x,y,z);
    cam.rotation.set(.67*Math.sin(.41*t)-.29,Math.PI*Math.cos(t*.61),.42*Math.sin(t*.93),'YXZ');
    cam.updateMatrixWorld();
    const state={x,y,z,camera:cam,time:t/30};
    surface.update(x,z,state);rocks.update(x,z,cam,surface.floor);
    const reflect=quality!=='low'&&!dryZone(state);
    main.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    mirror.setFromProjectionMatrix(vp.multiply(flip));
    let inner;
    for(const grid of grids){
      const g=grid.geometry,{position:p,crag,normal,shelter}=g.attributes;
      const stride=Math.sqrt(p.count),n=stride-1,step=p.getX(1)-p.getX(0);
      const x0=p.getX(0),z0=p.getZ(0);
      const live=new Uint8Array(p.count);
      if(grid.visible)for(let k=0;k<g.drawRange.count;k+=6){
        const idx=g.index.array,a=idx[k],b=a+stride;
        assert(!live[a]&&idx[k+1]===b&&idx[k+2]===a+1&&idx[k+3]===a+1&&idx[k+4]===b&&idx[k+5]===b+1);
        live[a]=1;
      }
      for(let j=0,k=0;j<=n;j++)for(let i=0;i<=n;i++,k++){
        const wx=x0+step*i,wz=z0+step*j;
        const edge=i===0||j===0||i===n||j===n;
        if(edge){
          assert.equal(crag.getY(k),0,'outer edge must meet its parent');
          assert(Number.isFinite(shelter.getX(k))&&normal.getY(k)>0);
          edges++;
        }
        if((k+11*t)%211===0&&!edge){
          assert.equal(p.getX(k),wx);assert.equal(p.getZ(k),wz);
          assert.equal(p.getY(k),Math.fround(heightAt(wx,wz)),'cached sample drift');
          if(crag.getX(k)<0){
            const s=(i&1)-stride*(j&1);
            assert(Math.abs(p.getY(k)+crag.getY(k)-.5*(p.getY(k+s)+p.getY(k-s)))<.001);
            transitions++;
          }
        }
        if(i===n||j===n)continue;
        const hole=inner&&wx>=inner.x0&&wx<inner.x1&&wz>=inner.z0&&wz<inner.z1;
        if(hole){assert(!live[k]);continue;}
        checked++;
        if(live[k])continue;
        hidden++;
        // The AABB of each quad after shader displacement must be outside
        // both camera volumes if it did not enter the submitted index range.
        box.makeEmpty();
        for(let v=0;v<4;v++){
          const l=k+(v&1)+(v>>1)*stride;
          box.expandByPoint(point.set(p.getX(l),yAt(p,crag,l,x,z),p.getZ(l)));
        }
        if(main.intersectsBox(box)||reflect&&mirror.intersectsBox(box))
          assert.fail('visible quad missing '+quality+' '+grid.name+' '+k+' pose '+t);
      }
      inner={x0,z0,x1:x0+n*step,z1:z0+n*step};
    }
    for(const m of root.children){
      if(!m.visible)continue;
      for(const a of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.foot]){
        assert(a.updateRanges.length<=1);
        for(const r of a.updateRanges)assert(r.start>=0&&r.count>0&&r.start+r.count<=a.array.length);
        if(t%3)a.clearUpdateRanges();
      }
    }
  }
  assert(transitions>100&&hidden>checked*.25);
  const arch=root.getObjectByName('wind-bridges');
  const b=arch.geometry.attributes.position;
  for(let k=0;k<b.count;k++){
    const x=b.getX(k),y=b.getY(k);
    assert(Math.hypot(x+.154*y,y)>.53,'span obstructs the centre of the route');
  }
  const y=heightAt(-1083,-9085);
  assert.equal(rocks.probe(-1083,y+22,-9085,2),null);
  assert.equal(rocks.probe(-1083-.154*94,y-8+78*1.041,-9085,2)?.kind,'rock');
  console.log(quality,{views:84,checked,hidden,edges,transitions});
  rocks.dispose();surface.dispose();
}
weather.dispose();
