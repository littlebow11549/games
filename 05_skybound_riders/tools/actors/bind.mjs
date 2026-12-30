// Raw coordinate observations in units of the longest side. The source T
// poses face +Z. Mirroring both X and Z is a 180-degree rotation with
// positive determinant, so triangle winding and tangent handedness survive.
import fs from 'node:fs';
import * as T from '../../vendor/three/three.module.js';
import {measure} from '../../js/riders/dimensions.js';
const curve=(a,b,t)=>{
  const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return x*x*(3-2*x);
};
const mix=(a,b,x)=>a+(b-a)*x;
const down=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
export function skeletonFor(actor){
  const id=actor.root.name,angel=id==='angel';
  const bones=actor.root.children[0].skeleton.bones;
  const names=new Map(),joints=[];
  const pos=new T.Vector3(),scale=new T.Vector3(1,1,1);
  const bind=(name,parent,x,y,z,q=new T.Quaternion())=>{
    const bone=actor.root.getObjectByName(name);
    if(!bone)throw Error('Missing '+name);
    const index=joints.length;
    const parentIndex=names.get(parent)??-1;
    const T0=new T.Matrix4().compose(pos.set(x,y,z),q,scale);
    const local=parentIndex===-1?T0:T0.clone().premultiply(joints[parentIndex].inverse);
    names.set(name,index);
    joints.push({name,bone,parent:parentIndex,local,inverse:T0.clone().invert()});
  };
  bind('Origin',null,0,0,0);
  let driver='Origin';
  if(id==='pilot'||id==='blade'){
    driver=id==='pilot'?'Windrider':'Balance';
    bind(driver,'Origin',0,0,0);
  }
  bind('Hips',driver,0,0,0);
  bind('Spine','Hips',0,.102,0);
  const {axisY,headY,headZ,shoulder,stance}=measure(id);
  bind('Head','Spine',0,headY,headZ);
  for(const s of [-1,1]){
    const p=s<0?'L.':'R.';
    const side=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),s*Math.PI/2);
    bind(p+'UpperArm','Spine',s*shoulder,axisY,0,side);
    bind(p+'Forearm',p+'UpperArm',s*(shoulder+.317),axisY,0,side);
    bind(p+'Hand',p+'Forearm',s*(shoulder+.593),axisY,0,side);
    bind(p+'Fingers',p+'Hand',s*(shoulder+.668),axisY,0,side);
    bind(p+'Fingertips',p+'Fingers',s*(shoulder+.716),axisY,0,side);
    bind(p+'Thigh','Hips',s*stance,0,0);
    bind(p+'Shin',p+'Thigh',s*stance,-.455,0);
    bind(p+'Foot',p+'Shin',s*stance,-.884,0);
    if(angel){
      bind(p+'Wing','Origin',s*.137,.403,.073);
      bind(p+'Mantle',p+'Wing',s*.137,.403,.073);
    }
  }
  for(const b of bones){
    if(!/^(Ponytail|Golden hair|Long silk skirt|[LR]\.(Train|Skirt|Veil))\.[ABC]$/.test(b.name))continue;
    const isVeil=b.name.includes('.Veil');
    const a=b.name.slice(0,-1)+'A';
    const anchor=actor.root.getObjectByName(a).bindPoint;
    const off=b.bindPoint.z-anchor.z;
    if(isVeil)bind(b.name,b.parent.name,b.name[0]==='L'?-.462:.462,axisY-off,0,down);
    else{
      const hair=a.includes('hair')||a.includes('Ponytail');
      bind(b.name,b.parent.name,anchor.x,anchor.y-off+(hair?headY-.64:0),anchor.z+(hair?headZ+.021:0),down);
    }
  }
  return {joints,names,shoulder};
}
function cloth(w,base,t,depth,length){
  if(t<=0)return;
  const u=depth/length,b=curve(.14,.553,u),c=curve(.504,.895,u);
  w(base+'.A',t*(1-b));w(base+'.B',t*b*(1-c));w(base+'.C',t*b*c);
}

export function bindSkin(file,id,rig){
  const body=fs.readFileSync(file);
  const n=body.readUInt32LE(0),count=body.readUInt32LE(4);
  if(n>=65536)throw Error('16-bit index range');
  const columns=new Float32Array(body.buffer,body.byteOffset+8,9*n);
  const index=new Uint16Array(new Uint32Array(body.buffer,body.byteOffset+8+36*n,count));
  const position=new Float32Array(n*3),normal=new Float32Array(n*3);
  const uv=new Uint16Array(n*2),joint=new Uint8Array(n*4),weight=new Uint16Array(n*4);
  const {arm,wrist,front:depth,unit:units,axisY,headY}=measure(id);
  const elbow=(rig.shoulder+.317)/units;
  const angel=id==='angel',blade=id==='blade';
  const influences=new Float64Array(rig.joints.length);
  function add(name,value){
    if(!(value>0))return;
    const ix=rig.names.get(name);
    if(ix==null)throw Error(id+' '+name);
    influences[ix]+=value;
  }
  for(let i=0;i<n;i++){
    const t=9*i,ax=Math.abs(columns[t]),h=columns[t+1],z=columns[t+2],panel=Math.abs(columns[t+8]);
    const s=(panel===4?columns[t+8]:columns[t])>0?-1:1,p=s<0?'L.':'R.';
    const neck=curve(headY-.081,headY+.036,h*units-.982)*(1-curve(.072,.108,ax));
    const sleeve=curve(.074,.145,ax)*(1-curve(.044,.113,Math.abs(h-arm)))*
      (angel?curve(-.018,.031,z):1);
    const x=ax*units,y=h*units-.982,d=(depth-z)*units;
    influences.fill(0);
    if(panel===4){
      const ankle=curve(-.809,-.909,y);
      const shin=curve(-.343,-.536,y);
      add(p+'Foot',ankle);add(p+'Shin',(1-ankle)*shin);add(p+'Thigh',1-shin);
    }else if(panel===3){
      const hinge=curve(.86,.78,h);
      add('Head',1-hinge);
      cloth(add,angel?'Golden hair':'Ponytail',hinge,angel?.665-y:.733-y,angel?.925:1.072);
    }else if(panel===1){
      add(p+'Mantle',1);
    }else if(panel===2){
      cloth(add,p+'Veil',1,axisY-y,1.019);
    }else{
      const hand=id==='pilot'?curve(wrist-.046,wrist-.011,ax):curve(wrist-.032,wrist+.032,ax);
      const fore=curve(elbow-.053,elbow+.049,ax)*(1-hand);
      const upper=Math.max(0,1-hand-fore);
      add(p+'UpperArm',upper*sleeve);
      add(p+'Forearm',fore*sleeve);
      const finger=curve(.048,.096,x-wrist*units);
      const tip=curve(.091,.151,x-wrist*units);
      add(p+'Hand',hand*sleeve*(1-finger));
      add(p+'Fingers',hand*sleeve*finger*(1-tip));
      add(p+'Fingertips',hand*sleeve*finger*tip);
      let left=1-sleeve;
      if(angel){
        const lock=left*curve(.115,.247,d)*(1-curve(.082,.118,ax))*curve(.466,.559,h)*(1-curve(.76,.876,h));
        cloth(add,'Golden hair',lock,headY+.025-y,.925);
        left-=lock;
      }
      const head=left*neck;
      add('Head',head);left-=head;
      const torso=left*curve(.003,.227,y);
      add('Spine',torso);left-=torso;
      if(angel){
        const gown=left*curve(.15,-.088,y);
        cloth(add,'Long silk skirt',gown,.16-y,1.068);left-=gown;
      }else if(blade){
        const rear=curve(-.171,.179,d);
        const robe=left*curve(.073,-.154,y);
        for(const [side,split] of [['L.',1-curve(-.102,.102,s*x)],['R.',curve(-.102,.102,s*x)]]){
          cloth(add,side+'Train',robe*split*rear,.098-y,1.08);
          cloth(add,side+'Skirt',robe*split*(1-rear),.069-y,.765);
        }
        left-=robe;
      }
      const below=curve(.064,-.165,y);
      add('Hips',left*(1-below));
      const ankle=curve(-.784,-.936,y),shin=curve(-.352,-.559,y)*(1-ankle);
      const between=curve(.0,.054,ax)*.5+.5;
      const side=mix(between,1,curve(-.171,-.293,y));
      for(const [name,portion] of [[p,side],[s>0?'L.':'R.',1-side]]){
        const fraction=left*below*portion;
        add(name+'Thigh',fraction*(1-shin-ankle));add(name+'Shin',fraction*shin);add(name+'Foot',fraction*ankle);
      }
    }
    const pair=[];
    for(let j=0;j<influences.length;j++)if(influences[j]>.00001)pair.push([j,influences[j]]);
    pair.sort((a,b)=>b[1]-a[1]);pair.length=Math.min(4,pair.length);
    const sum=pair.reduce((t,p)=>t+p[1],0);
    if(!sum)throw Error('orphan vertex '+i);
    let remain=65535;
    for(let j=pair.length-1;j>=0;j--){
      joint[i*4+j]=pair[j][0];
      const v=j?Math.round(pair[j][1]*65535/sum):remain;
      weight[i*4+j]=v;remain-=v;
    }
    position.set([s*x,y,d],3*i);
    normal.set([-columns[t+3],columns[t+4],-columns[t+5]],3*i);
    for(let j=0;j<2;j++)uv[2*i+j]=Math.round(Math.min(1,Math.max(0,columns[t+j+6]))*65535);
  }
  return {position,normal,uv,joint,weight,index};
}
