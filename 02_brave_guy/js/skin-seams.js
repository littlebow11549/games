// Retain the four strongest *local* influences. Use mesh adjacency, not
// spatial proximity: a hand can be millimetres from an unrelated thigh.
export function relaxBand(T, mesh, copy, box, bottom, top, passes) {
  const {position,skinIndex,skinWeight}=copy.attributes;
  const height=box.max.y-box.min.y, p=new T.Vector3();
  const vertices=new Int32Array(position.count).fill(-1), seams=new Map(), neighbours=[];
  const bones=mesh.skeleton.bones.length;
  for(let i=0;i<position.count;++i){
    p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
    const y=(p.y-box.min.y)/height;
    if(y<bottom || y>top) continue;
    p.multiplyScalar(1e5/height).round();
    const key=(p.x*131072+p.y)*131072+p.z;
    if(!seams.has(key)){
      seams.set(key,seams.size);
      neighbours.push([]);
    }
    vertices[i]=seams.get(key);
  }
  const faces=copy.index.array;
  for(let i=0;i<faces.length;i+=3)for(let j=0;j<3;j++){
    const a=vertices[faces[i+j]],b=vertices[faces[i+(j+1)%3]];
    if(a<0 || b<0 || a===b || neighbours[a].includes(b))continue;
    neighbours[a].push(b);
    neighbours[b].push(a);
  }
  // Sparse four-weight rows, reused for every pass. Merge duplicate UV
  // vertices into one row before diffusing, then copy it to both sides.
  const size=seams.size*4;
  let prev=new Float32Array(size), joints=new Uint16Array(size);
  let next=new Float32Array(size), ids=new Uint16Array(size);
  for(let i=0;i<vertices.length;++i){
    const row=vertices[i]*4;
    if(row<0)continue;
    for(let j=0;j<4;j++) {
      prev[row+j]=skinWeight.getComponent(i,j);
      joints[row+j]=skinIndex.getComponent(i,j);
    }
  }
  const sums=new Float32Array(bones), used=new Uint16Array(bones);
  for(let pass=0;pass<passes;++pass){
    for(let i=0;i<neighbours.length;i++){
      const near=neighbours[i];
      let count=0;
      for(let n=-1;n<near.length;n++){
        const off=(n<0?i:near[n])*4, weight=n<0 ? .40 : .60/near.length;
        for(let j=off;j<off+4;++j){
          if(!prev[j])continue;
          const b=joints[j];
          if(!sums[b])used[count++]=b;
          sums[b]+=prev[j]*weight;
        }
      }
      const start=i*4;
      let total=0;
      for(let j=start;j<start+4;++j){
        let best=0;
        for(let k=1;k<count;k++)if(sums[used[k]]>sums[used[best]])best=k;
        const bone=count ? used[best] : 0;
        ids[j]=bone;
        next[j]=count ? sums[bone] : 0;
        total+=next[j];
        if(count){sums[bone]=0;used[best]=used[--count];}
      }
      while(count)sums[used[--count]]=0;
      if(total>0)for(let j=start;j<start+4;j++)next[j]/=total;
    }
    [prev,next]=[next,prev];
    [joints,ids]=[ids,joints];
  }
  for(let i=0;i<vertices.length;i++){
    const row=vertices[i]*4;
    if(row<0 || !prev[row])continue;
    for(let j=0;j<4;j++){
      skinIndex.setComponent(i,j,joints[row+j]);
      skinWeight.setComponent(i,j,prev[row+j]);
    }
  }
}

// These costumes are a single closed surface from the wrist to the
// lower body. Split the shared outline below the armpit, then close the two
// inner surfaces by joining the front and back edges from the cuff upward.
export function freeGloves(T,mesh,copy,box,kind) {
  const {position,skinIndex,skinWeight}=copy.attributes, p=new T.Vector3();
  const skirt=kind==='qian_manager', suit=kind==='kaban'||kind==='kabanKing';
  const top=skirt ? .56 : suit ? .53 : .49;
  const count=position.count,h=box.max.y-box.min.y;
  const arms=mesh.skeleton.bones.map(b=>/Arm|Hand/i.test(b.name));
  const coords=[], weld=new Map(), at=[], limb=new Uint8Array(count);
  const faces=copy.index.array, triangles=new Uint8Array(faces.length/3);
  const used=new Uint8Array(count);
  for(let i=0;i<count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
    p.y-=box.min.y;p.divideScalar(h);
    coords.push(p.clone());
    p.multiplyScalar(1e5).round();
    const key=(p.x*131072+p.y)*131072+p.z;
    if(!weld.has(key))weld.set(key,i);
    at[i]=weld.get(key);
    let w=0;
    for(let j=0;j<4;j++)if(arms[skinIndex.getComponent(i,j)])w+=skinWeight.getComponent(i,j);
    // Keep the entire sheaf of papers on the hand, including the tips
    // below the palm that the source mesh binds to the skirt.
    const v=coords[i];
    const paper=skirt && v.y>.32 && v.y<.43 && v.x>.095;
    limb[i]=Number(paper || w>(skirt ? .40 : suit ? .30 : .50));
  }
  for(let i=0;i<faces.length;i+=3){
    const side=Number(limb[faces[i]]+limb[faces[i+1]]+limb[faces[i+2]]>=2);
    triangles[i/3]=side;
    for(let j=i;j<i+3;j++)used[at[faces[j]]]|=1<<side;
  }
  const source=[],sideOf=[],mapped=new Map(),indices=[],edges=new Map();
  function vertex(i,side){
    const key=i*2+(coords[i].y<top ? side : 0);
    if(!mapped.has(key)){
      mapped.set(key,source.length);source.push(i);sideOf.push(side);
    }
    return mapped.get(key);
  }
  for(let i=0;i<faces.length;i+=3){
    const side=triangles[i/3];
    for(let j=0;j<3;j++){
      const a=faces[i+j],b=faces[i+(j+1)%3],v=vertex(a,side);
      indices.push(v);
      const x=at[a],y=at[b];
      if(used[x]!==3 || used[y]!==3 || Math.min(coords[x].y,coords[y].y)>=top)continue;
      const key=Math.min(x,y)*count+Math.max(x,y);
      if(edges.has(key) && edges.get(key).side===side)edges.delete(key);
      else edges.set(key,{x,y,a,b,side});
    }
  }
  const capStart=source.length, caps=new Map();
  function cap(i,side){
    const key=i*2+side;
    if(!caps.has(key)){
      caps.set(key,source.length);
      source.push(i);sideOf.push(side);
    }
    return caps.get(key);
  }
  for(const sign of [-1,1]){
    const chain=new Map(),ends=new Set();
    for(const {x,y,a,b,side} of edges.values()){
      if(sign*coords[x].x<=0)continue;
      const [from,to,u,v]=side?[x,y,a,b]:[y,x,b,a];
      chain.set(from,{to,u,v});ends.add(to);
    }
    let first=[...chain.keys()].find(x=>!ends.has(x));
    const path=[];
    while(chain.has(first)){
      const {to,u,v}=chain.get(first);chain.delete(first);
      path.push(u);first=to;
      if(!chain.has(to))path.push(v);
    }
    if(chain.size || path.length<6)return false;
    const bottom=path.reduce((best,x,i)=>coords[x].y<coords[path[best]].y?i:best,0);
    if(bottom===0 || bottom===path.length-1) return false;
    for(const side of [0,1]){
      let a=bottom-1,b=bottom+1;
      const add=(i,j,k)=>{
        const tri=[cap(path[i],side),cap(path[j],side),cap(path[k],side)];
        indices.push(...(side?tri.reverse():tri));
      };
      add(a,bottom,b);
      while(a>0 || b<path.length-1){
        if(a>0 && (b===path.length-1 || coords[path[a-1]].y<coords[path[b+1]].y)){
          add(a-1,a,b);a--;
        }else{add(a,b,b+1);b++;}
      }
    }
  }
  for(const [name,attr] of Object.entries(copy.attributes)){
    const arr=new attr.array.constructor(source.length*attr.itemSize);
    for(let i=0;i<source.length;i++)for(let j=0;j<attr.itemSize;j++)arr[i*attr.itemSize+j]=attr.array[source[i]*attr.itemSize+j];
    copy.setAttribute(name,new T.BufferAttribute(arr,attr.itemSize,attr.normalized));
  }
  copy.setIndex(indices);
  const w=copy.attributes.skinWeight;
  const pos=copy.attributes.position;
  const inverse=mesh.matrixWorld.clone().invert();
  for(let i=0;i<source.length;i++){
    const v=source[i], y=coords[v].y;
    if(i>=capStart){
      // Duplicate only the inside faces for their UV seam. Sample the same
      // solid jacket and glove swatches used by the outer surface.
      const jacket=kind==='jiamang';
      const uv=suit ? (kind==='kaban'?[.24731,.87939]:[.93262,.30396]) : skirt ? (sideOf[i]?[.45776,.89575]:[.53589,.21338]) : sideOf[i] ? (jacket?[.47095,.71069]:[.14844,.36401])
                         : (jacket?[.82495,.17285]:[.14453,.11060]);
      copy.attributes.uv.setXY(i,...uv);
      copy.attributes.normal.setXYZ(i,(sideOf[i]?-1:1)*Math.sign(coords[v].x),0,0);
    }
    if(y>=top)continue;
    const influence=T.MathUtils.smoothstep(y,skirt||suit ? .48 : .4,top);
    // Recess the inner edge of the shirt and keep the two UV islands distinct.
    if(used[at[v]]===3){
      p.fromBufferAttribute(position,v).applyMatrix4(mesh.matrixWorld);
      p.x+=Math.sign(coords[v].x)*h*(sideOf[i] ? .005 : skirt||suit ? -.005 : -.025)*(1-influence);
      p.applyMatrix4(inverse);pos.setXYZ(i,p.x,p.y,p.z);
    }
    let sum=0;
    for(let j=0;j<4;j++){
      if(Number(arms[skinIndex.getComponent(v,j)])!==sideOf[i])w.setComponent(i,j,influence*w.getComponent(i,j));
      sum+=w.getComponent(i,j);
    }
    if(sum)for(let j=0;j<4;j++)w.setComponent(i,j,w.getComponent(i,j)/sum);
    else w.setXYZW(i,skinWeight.getX(v),skinWeight.getY(v),skinWeight.getZ(v),skinWeight.getW(v));
  }
  return true;
}
