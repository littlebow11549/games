// Independent numerical QA on exported files. Sample the actual indexed
// vertices in each pose. Rendered review and on-device checks remain separate.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {equipment} from '../../js/riders/costume.js';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../../vendor/three/three.module.js';
import {createRider} from '../../js/riders/index.js';
import {addFittings} from '../../js/riders/fittings.js';
import {grips} from '../../js/riders/turbines.js';
const [dir,dest]=process.argv.slice(2);
const validator=createRequire(path.resolve(dir,'build','package.json'))('gltf-validator');
const quality=process.env.SR_QUALITY;
const list=fs.readdirSync(dest).filter(file=>file.includes('_ar122_')&&file.endsWith((quality||'')+'.glb'));
const records=[];
const limit=process.env.SR_ACTOR;
const v=new T.Vector3(),p=new T.Vector3(),M=new T.Matrix4(),hit=new T.Vector3();
const least=(a,b)=>Math.min(a,b);
const params=['Hover','Launch','Glide','BankLeft','BankRight','Climb','Dive','Boost','Impact'];
for(const file of list){
  const bytes=fs.readFileSync(path.join(dest,file)),end=20+bytes.readUInt32LE(12);
  const g=JSON.parse(bytes.subarray(20,end)),bin=end+8;
  const {role:id,quality:q}=g.extras;
  if(limit&&limit!==id)continue;
  const checked=await validator.validateBytes(new Uint8Array(bytes),{maxIssues:20});
  if(checked.issues.numErrors||checked.issues.numWarnings)console.log('Issues',file,checked.issues.messages.slice(0,2));
  function read(accessor){
    const a=g.accessors[accessor],view=g.bufferViews[a.bufferView];
    const K=({5126:Float32Array,5123:Uint16Array,5121:Uint8Array})[a.componentType];
    return new K(bytes.buffer,bytes.byteOffset+bin+view.byteOffset,view.byteLength/K.BYTES_PER_ELEMENT);
  }
  assert.deepEqual(g.animations.map(c=>c.name),params);
  for(const action of g.animations)for(const sampler of action.samplers){
    const frames=read(sampler.input),values=read(sampler.output);
    const size=values.length/frames.length;
    if(action.name==='Launch')assert.equal(frames.at(-1),2.25);
    else for(let c=0;c<size;c++)assert(Math.abs(values[c]-values[values.length-size+c])<1.e-5,'loop seam');
  }
  const mesh=g.meshes[0].primitives[0],attributes=mesh.attributes;
  const pos=read(attributes.POSITION),index=read(mesh.indices),j=read(attributes.JOINTS_0),w=read(attributes.WEIGHTS_0);
  const ib=read(g.skins[0].inverseBindMatrices);
  const rig=createRider(id,q,'assembly');addFittings(rig);
  const prop=rig.root.children[0];
  const original=prop.geometry.attributes.position.count;
  equipment(id,prop);
  const attributesOfGear=prop.geometry.attributes;
  assert(prop.geometry.index.count%3===0);
  assert(prop.geometry.index.array.every(i=>i<attributesOfGear.position.count));
  for(let j=0;j<attributesOfGear.weave.count;j++)assert(attributesOfGear.weave.getZ(j)>=0,'unnecessary face texture');
  const bones=g.skins[0].joints.map(i=>rig.root.getObjectByName(g.nodes[i].name));
  const bind=bones.map((_,i)=>new T.Matrix4().fromArray(ib,i*16));
  const matrices=bind.map(()=>new T.Matrix4()),posed=new Float32Array(pos.length);
  const names=bones.map(b=>b.name);
  assert(names.includes('Head')&&names.includes('L.Hand')&&names.includes('R.Foot'));
  let record=0,edge=[];
  let active=0;
  for(let n=0;n<j.length;n+=4){
    assert.equal(w[n]+w[n+1]+w[n+2]+w[n+3],65535);
    for(let k=n;k<n+4;k++){assert(j[k]<bones.length);if(w[k])active++;}
  }
  const row={file,id,q,triangles:index.length/3,vertices:pos.length/3,weights:active,bones:bones.length,
    sha256:createHash('sha256').update(bytes).digest('hex'),sourceSHA256:g.extras.sourceSHA256,
    equipment:{triangles:prop.geometry.index.count/3,vertices:attributesOfGear.position.count,unfiltered:original},
    clips:g.animations.length,sockets:rig.sockets.map(s=>s.name),size:bytes.length,
    issues:{errors:checked.issues.numErrors,warnings:checked.issues.numWarnings,infos:checked.issues.numInfos},poses:[]};
  for(const [k,name] of [...params,'Power'].entries()){
    const boost=+(k===7),takeoff=k===0?0:k===1?.51:1;
    const input={time:2.12,dt:1/30,speed:k===0?0:boost?360:157,turn:k===3?-.92:k===4?.92:0,
      pitch:k===5?.79:k===6?-.86:0,boost,skill:+(k===9),hit:+(k===8),takeoff,idle:k===0,reduced:false};
    rig.update(input);rig.root.updateMatrixWorld(true);
    const body=rig.root.getObjectByName(id==='pilot'?'Windrider':id==='blade'?'Jade sword':'Hips');
    const local=M.copy(body.matrixWorld).invert();
    for(let i=0;i<bones.length;i++)matrices[i].multiplyMatrices(bones[i].matrixWorld,bind[i]);
    const contacts=[Infinity,Infinity],boots=[Infinity,Infinity],jets=rig.sockets.map(s=>s.getWorldPosition(new T.Vector3()));
    const near=jets.map(()=>Infinity),toHardware=jets.map(()=>Infinity),gearBounds=new T.Box3();
    for(let i=0;i<attributesOfGear.position.count;i++){
      prop.getVertexPosition(i,p);gearBounds.expandByPoint(p);
      for(let a=0;a<jets.length;a++)toHardware[a]=least(toHardware[a],p.distanceTo(jets[a]));
    }
    assert(gearBounds.min.y>-1.55);
    const minDepth=[Infinity,Infinity],wristError=[0,0];
    if(id==='pilot')for(const i of [0,1]){
      const grip=grips[i],wrist=rig.root.getObjectByName((i?'R.':'L.')+'Hand');
      wrist.getWorldPosition(p).applyMatrix4(local);
      wristError[i]=p.distanceTo(v.set(grip.x,grip.y+.048,grip.z+.045));
    }
    const eye=rig.root.getObjectByName('Eye center');
    assert(eye.parent.name==='Head');
    const eyes=eye.getWorldPosition(new T.Vector3()).toArray();
    let ymin=Infinity,ymax=-Infinity,maximum=0,above=0,tall=0;
    for(let i=0;i<pos.length/3;i++){
      p.set(0,0,0);
      for(let m=i*4;m<i*4+4;m++){
        if(!w[m])continue;
        v.fromArray(pos,3*i).applyMatrix4(matrices[j[m]]);
        p.addScaledVector(v,w[m]/65535);
      }
      assert(Number.isFinite(p.x+p.y+p.z));
      ymin=Math.min(ymin,p.y);ymax=Math.max(ymax,p.y);
      p.toArray(posed,i*3);
      if(id==='armor')for(let a=0;a<jets.length;a++)near[a]=least(near[a],p.distanceTo(jets[a]));
      const x=pos[i*3],y=pos[i*3+1],s=x>0?1:0;
      if(id==='pilot'&&Math.abs(x)>.785){
        const grip=grips[s];
        hit.copy(p).applyMatrix4(local);
        const dist=Math.hypot(hit.z-grip.z,hit.y-grip.y,Math.max(0,Math.abs(hit.x-grip.x)-.071));
        contacts[s]=least(contacts[s],Math.abs(dist-.026));
        minDepth[s]=least(minDepth[s],dist-.026);
      }
      if(id==='blade'&&y<-.93&&Math.abs(x)<.123){
        hit.copy(p).applyMatrix4(local);
        const width=.176+.014*(hit.z+.946)/1.335;
        if(Math.abs(hit.x)<width&&Math.abs(hit.z)<.61){
          const gap=hit.y-.051*(1-Math.abs(hit.x)/width);
          contacts[s]=least(contacts[s],Math.abs(gap));
          boots[s]=least(boots[s],gap);
        }
      }
    }
    for(let m=0;m<index.length;m++){
      const i=index[m]*3,z=index[m+(m%3===2?-2:1)]*3;
      const len=a=>Math.hypot(a[i]-a[z],a[i+1]-a[z+1],a[i+2]-a[z+2]);
      const stretch=len(posed)-len(pos);
      if(stretch>record){
        record=stretch;
        edge=[name,...[i,z].map(k=>[...pos.slice(k,k+3)].map(x=>Math.round(1000*x)).join(',')+' '+Array.from(j.slice(k/3*4,k/3*4+4),(b,u)=>w[k/3*4+u]?names[b]+' '+(w[k/3*4+u]/65535).toFixed(2):'').join(' '))];
      }
      maximum=Math.max(maximum,stretch);
      if(stretch>.065)above++;
      if(stretch>.19)tall++;
    }
    const info={name,ymin,ymax,maximum,above,tall,eyes,gearBounds:[gearBounds.min.toArray(),gearBounds.max.toArray()]};
    assert(ymin>-1.55);assert(maximum<.185,'large edge displacement '+JSON.stringify(edge));
    if(id==='pilot'){info.gripDepth=minDepth;info.wristError=wristError;}
    if(id==='blade'||id==='pilot')info.clearance=contacts;
    if(id==='blade')info.deepest=boots;
    if(id==='armor'){
      info.outletToBody=near;info.outletDistance=toHardware;
      assert.equal(jets.length,6);assert(Math.max(...toHardware)<.021,'outlet gap '+toHardware);
    }
    if(id==='angel'){
      info.wingspan=jets[0].distanceTo(jets[1]);
      info.rootError=[-1,1].map(s=>{
        const point=rig.root.getObjectByName((s<0?'L.':'R.')+'Wing').getWorldPosition(new T.Vector3());
        return point.distanceTo(hit.set(s*.137,.301,.073).applyMatrix4(rig.root.getObjectByName('Spine').matrixWorld));
      });
    }
    row.poses.push(info);
  }
  rig.dispose();
  row.edge=edge;if(quality)console.log(edge.join(' / '));
  const max=(key,arr=row.poses)=>Math.max(...arr.flatMap(p=>p[key]??[]));
  const r=x=>Number.isFinite(x)?x.toFixed(3):'-';
  console.log(file.slice(27),row.issues.errors,row.issues.warnings,r(Math.min(...row.poses.map(p=>p.ymin))),
    'stretch',r(max('maximum')),max('above'),'gap',r(max('clearance')),'mount',r(max('rootError')),'jet',r(max('outletDistance')));
  if(id==='pilot')console.log('Wrist',r(max('wristError')),'inside',r(Math.min(...row.poses.flatMap(p=>p.gripDepth))));
  assert.equal(row.sockets.length,{blade:3,angel:2,pilot:2,psy:2,armor:6}[id]);
  records.push(row);
  fs.writeFileSync(path.join(dir,'poses-'+(quality||'all')+(limit?'-'+limit:'')+'.json'),JSON.stringify(records,null,2));
}
assert.equal(records.length,(limit?1:5)*(quality?1:3));
assert(records.every(r=>!r.issues.errors&&!r.issues.warnings));
