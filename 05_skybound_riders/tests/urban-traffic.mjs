// Node 24+. Check both sides of narrow/broad carriageways and every lamp
// in the same Tokyo and Taipei streets used in the real browser replay.
// node tests/urban-traffic.mjs [--full]
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from '../vendor/three/three.module.js';
import {mappedCity} from '../js/cities/geo-city.js';
import {crossGrade,refugeLift,surfaceDepth} from '../js/cities/road-grade.js';
import {laneCenter,blockedLanes,selectLane} from '../js/cities/traffic-lanes.js';
const each=[-1,1];
let tested=0,diverted=0;
for(let k=6;k<=132;k+=2){
  const h=k*.125,veh=Math.min(.94,h*.28);
  for(let j=-12;j<=12;j++)for(const sign of each){
    const trees=[(j*.0837+.001)*h,Math.sin(j*.831+k*.22)*h];
    const mask=trees.reduce((m,x)=>m|blockedLanes(h,x*sign,.966),0);
    const code=selectLane(h,mask);
    const valid=[];
    for(let c=0;c<=13;c++){
      const a=laneCenter(h,c);
      if(c&&(a<veh+.092||a>h-veh-.15))continue;
      if(trees.every(x=>Math.abs(a*sign-x)>=veh+.966+.2-1e-9))valid.push(c);
    }
    if(valid.length)assert(valid.includes(code));
    else assert.equal(code,14);
    if(code>0&&code<14)diverted++;
    tested++;
  }
}
console.log({tested,diverted});
if(!process.argv.includes('--full'))process.exit(0);
const read=url=>{const b=gunzipSync(readFileSync(url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
// A 128 m downtown LA approach crosses a diagonal rise before a flat
// saddle. In the old fit the right-hand lane disappeared behind terrain.
function checkCrossfall(world,camera){
  const x=9842.811,z=259.108,y=91.77,angle=.64428;
  camera.position.set(x,y,z);
  camera.lookAt(x+Math.sin(angle),y-.22,z-Math.cos(angle));
  world.update({x,y,z,camera});
  let samples=0,worst=Infinity;
  for(const m of world.root.children){
    if(!m.visible||!m.geometry?.attributes?.startLen)continue;
    const geom=m.geometry,b=geom.attributes.startLen.data.array;
    for(let t=0;t<geom.instanceCount;t++){
      const k=t*12,c=b[k+4],s=b[k+5],h=b[k+6]*.5;
      const dx=x-b[k],dz=z-b[k+2],along=dx*c+dz*s,side=dz*c-dx*s;
      if(Math.abs(along)>=b[k+3]*.5||Math.abs(side)>.2||h!==7.125||b[k+9]>0)continue;
      for(let i=-4;i<=30;i++)for(const j of [-h,0,h]){
        const a=along+i;
        const road=b[k+1]+a*b[k+11]/b[k+3]+j*crossGrade(b[k+7],b[k+6])+surfaceDepth*.5;
        const ground=world.heightAt(b[k]+a*c-j*s,b[k+2]+a*s+j*c);
        worst=Math.min(worst,road-ground);
        samples++;
      }
    }
  }
  assert(samples>=105&&worst>.002&&worst<.38,JSON.stringify({samples,worst}));
  console.log({samples,minClearance:worst});
}
let contacts=0;
for(const [id,x,y,z,yaw] of [
  ['tokyo',-239,39.36,-530,-2.881],['taipei',5226.533,19,346.407,-1.51006],
  ['hollywood',11083,94.44,227,-.908],['shanghai',-2567.047,19,-269.8,1.153206]
]){
  const world=await mappedCity(id,'low',45291,read);
  const camera=new PerspectiveCamera(77,390/844,.22,24000);
  let lamps=0,refuges=0,steered=0,blocked=0,atRisk=0;
  const checks=[];
  for(let i=0;i<10;i++){
    const u=x+Math.sin(yaw)*i*52,v=z-Math.cos(yaw)*i*52;
    const aim=i%2?yaw+Math.PI:yaw;
    camera.position.set(u,y,v);
    camera.lookAt(u+Math.sin(aim),y-.16,v-Math.cos(aim));
    world.update({x:u,z:v,y,camera,time:i});
    const posts=world.root.getObjectByName('Survey · light poles');
    const g=posts.geometry,a=g.attributes.support.data.array;
    const marks=[];
    if(posts.visible)for(let n=0;n<g.instanceCount;n++){
      const k=n*8;
      marks.push([a[k],a[k+1],a[k+2],a[k+3]]);
      if(a[k+3]<0)refuges++;
      else lamps++;
    }
    for(const m of world.root.children){
      if(!m.visible||!m.geometry?.attributes?.startLen)continue;
      const geom=m.geometry,b=geom.attributes.startLen.data.array;
      for(let t=0;t<geom.instanceCount;t++){
        const k=t*12;
        if(b[k+9]>0||Math.round(b[k+8])>5)continue;
        const rule=-b[k+9]>>>16,h=b[k+6]*.5;
        for(const [px,py,pz,rise] of marks){
          const dx=px-b[k],dz=pz-b[k+2],c=b[k+4],s=b[k+5];
          const along=dx*c+dz*s,side=dz*c-dx*s;
          const d=Math.abs(along)-.5*b[k+3];
          if(d>0||Math.abs(side)>h)continue;
          const y=b[k+1]+along*b[k+11]/b[k+3]+side*crossGrade(b[k+7],b[k+6])+refugeLift;
          if(Math.abs(y-py)>.5)continue;
          if(rise>0)assert.fail('light on lane '+JSON.stringify({id,px,pz,d,side,h}));
          if(Math.abs(y-py)>.002)continue;
          for(const sign of each){
            const code=sign>0?rule&15:rule>>4;
            const gap=ctr=>Math.abs(sign*ctr-side)-Math.min(.94,h*.28)+rise;
            const old=gap(laneCenter(h,0));
            if(old<.2)atRisk++;
            if(code===14){blocked++;continue;}
            if(code)steered++;
            const now=gap(laneCenter(h,code));
            if(i===0&&d< -2&&Math.hypot(px-x,pz-z)<60)checks.push({sign,h,side,old,now,code});
            assert(now>.1999,JSON.stringify({id,i,px,pz,side,h,old,now,code,rule}));
            contacts++;
          }
        }
      }
    }
  }
  console.log(JSON.stringify({id,lamps,refuges,steered,blocked,atRisk,checks}));
  if(id==='hollywood')checkCrossfall(world,camera);
  world.dispose();
}
assert(contacts>0);
console.log({contacts});
