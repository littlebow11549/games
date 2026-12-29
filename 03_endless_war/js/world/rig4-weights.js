// EW-AUDIT.3.4. Operate once per loaded asset, before SkeletonUtils clones.
// Production and the comparison baseline keep the original index and skin.
export const rig4 = typeof location !== 'undefined' && new URLSearchParams(location.search).get('rig4')==='1';
const profiles = new Map([
  ['enemy07',[2232]], ['enemy09',[3495]],
  ['enemy03',[2728,/^(bone_|tripoSpine_|tripo[01]_.*_Limb_|tripoHead_)/,6]],
  ['enemy05',[2913,/^bone_(3[2-9]|4[0-3])$/,4]],
  ['model08',[5033,/^(tripoTail_|bone_2[4-9])/,7]],
  ['ar114/xuangui',[9246,/^(neck|shell|head|hind_[LR]_(lower|foot))$/,9]],
  ['ar114/jiuwei',[9727,/^T0[1-9]_/,4]],
  ['ar114/wenyao',[8026,/^(body|chest_fin)/,6]],
  ['ar112/yanlie',[7694,/^(coat_|mixamorig(Left|Right)(UpLeg|Leg))/,5]],
]);

// Both thumbs and trousers are one surface in enemy09. Remove the two
// six-triangle bridges and cap each three-edge boundary in winding order.
// Require the exact audited faces, including split UV indices.
const bridges=new Set([
  '544,186,180','185,601,544','181,601,185','181,187,601','543,545,602','543,188,545',
  '2145,2150,2265','2265,3190,2145','3189,3216,3191','3189,2147,3216','3191,2144,3189','3217,2148,2144'
]);
function splitHands(g){
  const out=[],a=g.index.array,remaining=new Set(bridges);
  for(let i=0;i<a.length;i+=3){
    if(!remaining.delete(a[i]+','+a[i+1]+','+a[i+2]))out.push(a[i],a[i+1],a[i+2]);
  }
  if(remaining.size)return false;
  g.setIndex(out.concat([180,544,185,188,602,543,2150,2265,3190,3216,3191,2144]));
  return true;
}

// Weld exact UV duplicates for traversal only. Do not join nearby clothing,
// fingers or feathers that are separate in the actual triangle topology.
function graph(g){
  const p=g.attributes.position,points=new Map(),vs=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),key=x+','+y+','+z;
    if(!points.has(key))points.set(key,{x,y,z,i,links:new Map()});
    vs.push(points.get(key));
  }
  const index=g.index.array;
  for(let i=0;i<index.length;i++){
    const a=vs[index[i]],b=vs[index[i%3===2?i-2:i+1]];
    if(a===b)continue;
    const k=1/((a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2);
    a.links.set(b,k);b.links.set(a,k);
  }
  return vs;
}
function store(g,i,list){
  const {skinIndex:j,skinWeight:w}=g.attributes;
  const sum=list.reduce((s,p)=>s+p[1],0);
  if(!sum)return;
  for(let k=0;k<4;k++){
    j.setComponent(i,k,list[k]?.[0]??0);
    w.setComponent(i,k,(list[k]?.[1]??0)/sum);
  }
}
function separate(g,vs,names){
  const {skinIndex:j,skinWeight:w}=g.attributes;
  // Below the belt, follow each leg upward from the sole. The hands and
  // forearms now belong to their own islands even when very close to cloth.
  const legs=new Set(vs.filter(v=>v.y<.1));
  for(const v of legs)for(const u of v.links.keys())if(u.y<1.10)legs.add(u);
  const hand=/^[LR]_(Hand|Thumb|Index|Mid|Ring|Pinky|Forearm)/;
  const leg=/^[LR]_(Thigh|Calf|Foot)|^Pelvis/;
  vs.forEach((v,i)=>{
    if(v.y>1.08)return;
    const body=legs.has(v),reject=body?hand:leg;
    const list=[];
    for(let k=0;k<4;k++){
      const b=j.getComponent(i,k),a=w.getComponent(i,k);
      if(a&&!reject.test(names[b]))list.push([b,a]);
    }
    if(!list.length)list.push([names.indexOf((v.x<0?'R_':'L_')+(body?'Thigh':'Hand')),1]);
    store(g,i,list);
  });
}
function blend(g,vs,names,allowed,passes,elbow=false){
  const {skinIndex:j,skinWeight:w}=g.attributes;
  const bones=names.flatMap((n,i)=>allowed.test(n)?[i]:[]),size=bones.length;
  const movable=[];
  for(const v of new Set(vs)){
    if(elbow&&(v.y<1.08||v.y>1.38))continue;
    const row=new Float32Array(size);
    let pinned=true;
    for(let k=0;k<4;k++){
      const a=w.getComponent(v.i,k);
      if(!a)continue;
      const slot=bones.indexOf(j.getComponent(v.i,k));
      pinned=slot<0;
      if(pinned)break;
      row[slot]+=a;
    }
    if(names.includes("shell")&&[...v.links.keys()].some(u=>[0,1,2,3].some(k=>names[j.getComponent(u.i,k)]==="jaw"&&w.getComponent(u.i,k)>0)))continue;
    if(pinned)continue;
    v.row=row;v.next=new Float32Array(size);movable.push(v);
  }
  for(const v of movable){
    let total=0;
    for(const [u,k] of v.links)if(u.row)total+=k;else v.links.delete(u);
    for(const [u,k] of v.links)v.links.set(u,.6*k/total);
  }
  for(let p=0;p<passes;p++){
    for(const v of movable){
      if(!v.links.size)continue;
      for(let b=0;b<size;b++)v.next[b]=.4*v.row[b];
      for(const [u,k] of v.links)for(let b=0;b<size;b++)v.next[b]+=k*u.row[b];
    }
    for(const v of movable)if(v.links.size)[v.row,v.next]=[v.next,v.row];
  }
  vs.forEach((v,i)=>{
    if(!v.row||!v.links.size)return;
    const list=bones.flatMap((b,k)=>v.row[k]>0?[[b,v.row[k]]]:[]);
    store(g,i,list.sort((a,b)=>b[1]-a[1]).slice(0,4));
  });
}
function tuneZhuyan(g,names){
  const {position:p,skinIndex:j,skinWeight:w}=g.attributes;

  if(p.count===139){
    // The small central ornament inherits arms/thighs despite being anchored to the torso.
    for(let i=0;i<p.count;i++){
      const list=[];
      for(let k=0;k<4;k++){
        const bone=j.getComponent(i,k),a=w.getComponent(i,k);
        if(a&&/^(Waist|Pelvis|Spine)/.test(names[bone]))list.push([bone,a]);
      }
      store(g,i,list);
    }
  }else if(p.count===16274){
    // The legacy mesh has separate hands and cuffs below the waist. Only
    // remove finger influences from the connected calf and boot surfaces.
    const vs=graph(g);
    const legs=new Set(vs.filter(v=>v.y<.2));
    for(const v of legs)for(const u of v.links.keys())if(u.y<4.4)legs.add(u);
    vs.forEach((v,i)=>{
      if(v.y>4.35||!legs.has(v))return;
      const reject=/^[LR]_(Hand|Thumb|Index|Mid|Ring|Pinky|Forearm)/;
      const list=[];
      for(let k=0;k<4;k++){
        const bone=j.getComponent(i,k),a=w.getComponent(i,k);
        if(a&&!reject.test(names[bone]))list.push([bone,a]);
      }
      store(g,i,list);
    });
  }else if(p.count===25474){
    // Native maze shoulder only. Retain the original four-bone support
    // per vertex. Full diffusion across arm and thigh introduced new pinches.
    const vs=graph(g);
    const arm=/^[LR]_Upperarm$/;
    const moving=[];
    for(const v of new Set(vs)){
      v.a=0;
      for(let k=0;k<4;k++){
        const b=j.getComponent(v.i,k),a=w.getComponent(v.i,k);
        if(!a)continue;
        if(arm.test(names[b]))v.a=a;
        if(/^(Waist|Spine01|Pelvis|[LR]_Thigh)/.test(names[b]))v.core=true;
      }
      if(v.a&&v.core)moving.push(v);
    }
    for(let pass=0;pass<5;pass++){
      for(const v of moving){
        let sum=0,total=0;
        for(const [u,k] of v.links){sum+=k*u.a;total+=k;}
        v.next=total ? .4*v.a+.6*sum/total : v.a;
      }
      for(const v of moving)v.a=v.next;
    }
    vs.forEach((v,i)=>{
      if(!v.next)return;
      const list=[];
      for(let k=0;k<4;k++){
        const b=j.getComponent(i,k),a=w.getComponent(i,k);
        if(a)list.push([b,arm.test(names[b])?v.a:a]);
      }
      store(g,i,list);
    });
  }
}
export function refineSkin(root,file){
  if(!rig4)return;
  const key=file.replace(/\.glb$/,''),profile=profiles.get(key);
  if(key==='beast01'||key==='beast01-maze'){
    const maze=key==='beast01-maze';
    root.traverse(mesh=>{
      if(!mesh.isSkinnedMesh||mesh.geometry.userData.rig4)return;
      const n=mesh.geometry.attributes.position.count;
      if(maze?n!==25474:n!==16274&&n!==139)return;
      const names=mesh.skeleton.bones.map(b=>b.name);
      if(!names.includes('L_Upperarm')||!names.includes('Waist'))return;
      const g=mesh.geometry.clone();
      tuneZhuyan(g,names);
      g.userData.rig4=key;
      mesh.geometry=g;
    });
    return;
  }
  if(!profile)return;
  const [count,allowed,passes]=profile;
  root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||mesh.geometry.attributes.position.count!==count||mesh.geometry.userData.rig4)return;
    const g=mesh.geometry.clone(),names=mesh.skeleton.bones.map(b=>b.name);
    if(key==='enemy09'&&!splitHands(g))return;
    if(allowed)blend(g,graph(g),names,allowed,passes);
    else {
      const vs=graph(g);
      separate(g,vs,names);
      if(key==="enemy09")blend(g,vs,names,/^(Waist|Spine|Pelvis|[LR]_(Thigh|Upperarm|Forearm|Hand))/,5,true);
    }
    g.userData.rig4=key;
    mesh.geometry=g;
  });
}
