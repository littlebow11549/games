// EW-AUDIT.3.9. Apply after rig repair and sole sampling. Base vertices retain
// their indices, UV seams, bone weights and position. No edits to the GLB cache.
import * as T from 'three';
const enhanced=new WeakMap(),swatches=new Map();
const fabrics={
  weiyan:[.89,.40,.07,7], shenting:[.69,.54,1,6], baizhi:[.15,.79,.72,7],
  yueli:[.93,.66,.28,6], hailan:[.05,.76,.87,6], shipo:[.93,.57,.11,7],
  shield:[.96,.57,.13,4]
};

// Build a single midpoint per long edge, using a cubic tangent projection.
// UV seams use the same boundary curve. Keep hard corners, spikes and very
// thin surfaces straight. Split only one ring, independent of view distance.
export function tailoredGeometry(src,id,relief) {
  if(enhanced.has(src))return enhanced.get(src);
  const {position:p,normal:n,uv,skinIndex:j,skinWeight:w}=src.attributes;
  if(!src.index||!n||!uv||src.morphAttributes.position)return src;
  const geo=new T.BufferGeometry(),idx=src.index.array,faces=[];
  const size=new T.Box3().setFromBufferAttribute(p);
  const zUp=id==='yueli'||id==='hailan',axis=zUp?'z':'y';
  const h=size.max[axis]-size.min[axis];
  if(!(h>0))return src;
  const unit=1/h;
  const minLen=h*(id==='shield' ? .023 : .0205);
  const point=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
  const na=new T.Vector3(),nb=new T.Vector3();
  const attributes={position:3,normal:3,uv:2};
  if(j&&w)Object.assign(attributes,{skinIndex:4,skinWeight:4});
  const data={},capacity=p.count+idx.length;
  for(const [key,k] of Object.entries(attributes)){
    const values=data[key]=key==='skinIndex'?new Uint16Array(capacity*k):new Float32Array(capacity*k);
    const attr=src.attributes[key];
    for(let i=0;i<p.count;i++)for(let c=0;c<k;c++)values[i*k+c]=attr.getComponent(i,c);
  }
  const positions=new Map(),shared=new Int32Array(p.count);
  for(let i=0;i<p.count;i++){
    const key=p.getX(i)+','+p.getY(i)+','+p.getZ(i);
    if(!positions.has(key))positions.set(key,i);
    shared[i]=positions.get(key);
  }
  const joints=new Uint16Array(8),weights=new Float32Array(8);
  function skin(u,v,k) {
    let count=0;
    for(let i=0;i<8;i++){
      const ix=4*(i<4?u:v)+i%4;
      const bone=data.skinIndex[ix],f=data.skinWeight[ix];
      if(!f)continue;
      let slot=0;
      while(slot<count&&joints[slot]!==bone)slot++;
      if(slot===count){count++;joints[slot]=bone;weights[slot]=0;}
      weights[slot]+=f;
    }
    let sum=0;
    for(let i=0;i<Math.min(4,count);i++){
      let best=0;
      for(let z=1;z<count;z++)if(weights[z]>weights[best])best=z;
      data.skinWeight[4*k+i]=weights[best];data.skinIndex[4*k+i]=joints[best];
      sum+=weights[best]; weights[best]=-1;
    }
    if(!sum){data.skinWeight[4*k]=1;return;}
    for(let i=0;i<4;i++)data.skinWeight[4*k+i]/=sum;
  }
  let count=p.count,edgeNumber=0;
  const cache=new Map();
  function edge(u,v){
    if(u>v){const t=u;u=v;v=t;}
    const key=u*p.count+v;
    if(cache.has(key))return cache.get(key);
    const lift=relief?.[edgeNumber++];
    a.fromBufferAttribute(p,u);b.fromBufferAttribute(p,v);
    d.subVectors(b,a);
    const len=d.length();
    if(relief ? !lift : len<minLen){cache.set(key,-1);return -1;}
    const k=count++;
    point.lerpVectors(a,b,.5);
    na.fromBufferAttribute(n,shared[u]);nb.fromBufferAttribute(n,shared[v]);
    if(relief)point.addScaledVector(na.add(nb).normalize(),len*lift/1260);
    else if(na.dot(nb)>.36&&Math.abs(d.dot(na))<len*.68&&Math.abs(d.dot(nb))<len*.68){
      const bias=Math.min(.125,.002*h/len);
      point.addScaledVector(na,-bias*d.dot(na)).addScaledVector(nb,bias*d.dot(nb));
    }
    point.toArray(data.position,k*3);
    na.fromBufferAttribute(n,u);nb.fromBufferAttribute(n,v);
    if(na.dot(nb)>-.99)na.add(nb).normalize();
    na.toArray(data.normal,k*3);
    data.uv[k*2]=(uv.getX(u)+uv.getX(v))*.5;
    data.uv[k*2+1]=(uv.getY(u)+uv.getY(v))*.5;
    if(j&&w)skin(u,v,k);
    cache.set(key,k);return k;
  }
  const one=(a,b,c,x)=>faces.push(a,x,c,x,b,c);
  const two=(a,b,c,x,y)=>faces.push(a,x,c,x,y,c,x,b,y);
  for(let i=0;i<idx.length;i+=3){
    const u=idx[i],v=idx[i+1],w=idx[i+2],x=edge(u,v),y=edge(v,w),z=edge(w,u);
    if(x>=0&&y>=0&&z>=0)faces.push(u,x,z,x,v,y,z,y,w,x,y,z);
    else if(x>=0&&y>=0)two(u,v,w,x,y);
    else if(y>=0&&z>=0)two(v,w,u,y,z);
    else if(z>=0&&x>=0)two(w,u,v,z,x);
    else if(x>=0)one(u,v,w,x);
    else if(y>=0)one(v,w,u,y);
    else if(z>=0)one(w,u,v,z);
    else faces.push(u,v,w);
  }
  for(const [key,k] of Object.entries(attributes))geo.setAttribute(key,new T.BufferAttribute(data[key].slice(0,count*k),k));
  geo.setIndex(faces);
  if(id!=='beast') {
    geo.userData.ewTailoring={id,axis:zUp?2:1,scale:unit,base:-size.min[axis]*unit};
  }
  foldDetail(geo,shared,cache,p.count,h);
  enhanced.set(src,geo);return geo;
}

// Signed fold field in bind space. Merge split UVs for this scalar only.
// Recesses under straps and ridges across sleeve folds follow the rig
// without an extra screen-space pass or a neighbour lookup during play.
function foldDetail(geo,shared,cache,count,h) {
  const {position:p,normal:n}=geo.attributes;
  const bend=new Float32Array(p.count),weight=new Float32Array(count);
  for(const key of cache.keys()){
    const u=Math.floor(key/count),v=key%count;
    const dx=p.getX(v)-p.getX(u),dy=p.getY(v)-p.getY(u),dz=p.getZ(v)-p.getZ(u);
    const len=Math.sqrt(dx*dx+dy*dy+1.e-12+dz*dz);
    const curvature=dx*(n.getX(u)-n.getX(v))+dy*(n.getY(u)-n.getY(v))+dz*(n.getZ(u)-n.getZ(v));
    const falloff=Math.min(1,.021*h/len);
    const factor=Math.max(-1,Math.min(1,curvature/len))*falloff;
    bend[shared[u]]+=factor;bend[shared[v]]+=factor;
    weight[shared[u]]+=falloff;weight[shared[v]]+=falloff;
  }
  for(let i=0;i<count;i++)bend[i]=shared[i]===i?bend[i]/Math.max(weight[i],1):bend[shared[i]];
  for(const [key,k] of cache)if(k>=0)bend[k]=(bend[Math.floor(key/count)]+bend[key%count])*.5;
  geo.setAttribute('ewBend',new T.BufferAttribute(bend,1));
}

export function tailorActor(model,id) {
  if(!fabrics[id])return;
  model.traverse(o=>{
    if(o.isSkinnedMesh)o.geometry=tailoredGeometry(o.geometry,id);
    if(o.isMesh&&o.name==='Shipo_Shield'){
      o.geometry=tailoredGeometry(o.geometry,'shield');
      o.material=o.material.clone();
    }
  });
}

// Packed original material tiles. R/G store derivatives of the embossed
// pattern, B its height and A the dyed thread. Periodic samples keep the
// texture seamless across repeats. Generate once per outfit, including mips.
export function fabricTile(id) {
  if(swatches.has(id))return swatches.get(id);
  const N=256,H=new Float32Array(N*N),data=new Uint8ClampedArray(N*N*4);
  const {sin,cos,abs,PI}=Math,tau=2*PI;
  const ridge=x=>Math.max(0,1-abs(x)*9);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x*tau/N,v=y*tau/N,cell=x+y*N;
    const weave=.065*cos(24*u+8*v)*cos(16*v)+.044*sin(32*v);
    const diamond=abs(cos(2*u))+abs(cos(2*v));
    let thread;
    switch(id){
      case 'weiyan':thread=ridge(sin(4*v+2*abs(sin(2*u))))*(.6+.4*cos(2*u));break;
      case 'shenting':thread=ridge(sin(2*v+PI/2*Math.round(4*sin(u))/4))+.36*ridge(sin(4*u));break;
      case 'baizhi':thread=ridge(diamond-.86)+.43*ridge(diamond-.58);break;
      case 'yueli':thread=ridge(diamond-1.12)+ridge(1.86-diamond);break;
      case 'hailan':thread=ridge(sin(3*v+sin(2*u)))+.6*ridge(sin(3*v+sin(2*u)+.45));break;
      case 'shipo':thread=ridge(sin(3*v))*(sin(12*u)>0?1:.2)+.5*ridge(sin(2*u));break;
      case 'shield':thread=ridge(sin(4*u+sin(5*v)+.3*cos(13*u+6*v)))*.7;
        break;
    }
    thread=Math.min(1,thread);
    H[cell]=.42+weave+.28*thread+.05*sin(4*u-8*v);
    data[cell*4+3]=Math.round(thread*255);
  }
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=x+y*N;
    data[i*4]=128+332*(H[(x+255)%N+y*N]-H[(x+1)%N+y*N]);
    data[i*4+1]=128+332*(H[x+(y+255)%N*N]-H[x+(y+1)%N*N]);
    data[i*4+2]=Math.round(H[i]*255);
  }
  const tex=new T.DataTexture(new Uint8Array(data.buffer),N,N);
  tex.name='EW embroidery '+id;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;
  tex.anisotropy=2;tex.needsUpdate=true;
  swatches.set(id,tex);return tex;
}

export function embroider(s,{id,axis,scale,base}) {
  const [r,g,b,repeat]=fabrics[id];
  s.uniforms.ewFabric={value:fabricTile(id)};
  s.uniforms.ewThread={value:new T.Vector4(r,g,b,repeat)};
  s.uniforms.ewTailor={value:new T.Vector4(axis===1?scale:0,axis===2?scale:0,base,id==='shield'?1:0)};
  s.vertexShader='attribute float ewBend; varying float ewFold; varying float ewHeight; uniform vec4 ewTailor;\n'+s.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\newHeight=dot(position.yz,ewTailor.xy)+ewTailor.z; ewFold=ewBend;');
  s.fragmentShader='varying float ewFold; varying float ewHeight; uniform sampler2D ewFabric; uniform vec4 ewThread; uniform vec4 ewTailor;\n'+s.fragmentShader
    .replace('diffuseColor*=texture2D(map,vMapUv,-.5);',`
      vec4 baseSample=texture2D(map,vMapUv,-.55);
      vec3 broad=texture2D(map,vMapUv,1.15).rgb;
      vec4 relief=texture2D(ewFabric,vMapUv*ewThread.w);
      // Head and exposed skin retain their approved colour and surface.
      float flesh=smoothstep(.018,.14,baseSample.r-baseSample.g)*smoothstep(.004,.09,baseSample.g-baseSample.b);
      float cloth=mix((1.-smoothstep(.72,.82,ewHeight))*(1.-flesh),1.,ewTailor.w);
      float piping=cloth*relief.a;
      vec3 baseDye=max(vec3(.0),baseSample.rgb+clamp((baseSample.rgb-broad)*.46,vec3(-.052),vec3(.064)));
      baseDye*=1.+cloth*(relief.b-.465)*.86;
      float cavity=smoothstep(.018,.36,ewFold);
      float ridge=smoothstep(.1,.60,-ewFold);
      baseDye*=1.-cavity*vec3(.49,.52,.45)+ridge*vec3(.17,.15,.14);
      baseDye*=1.-cloth*.085;
      baseDye+=ridge*ewThread.rgb*.016;
      baseDye+=piping*ewThread.rgb*(.052+.23*max(baseDye.g,baseDye.b));
      diffuseColor*=vec4(baseDye,baseSample.a);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.77-.48*relief.a,cloth*.86);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // UV gradients form the tangent frame for both GLBs with native
      // normals and the two AutoRig bodies without any original relief.
      vec3 tu=dFdx(-vViewPosition),tv=dFdy(-vViewPosition);
      vec2 uGrad=dFdx(vMapUv),vGrad=dFdy(vMapUv);
      vec3 su=cross(tv,normal),sv=cross(normal,tu);
      vec3 U=su*uGrad.x+sv*vGrad.x,VV=su*uGrad.y+sv*vGrad.y;
      vec2 bump=relief.rg-vec2(128./255.);
      normal=normalize(normal+(U*bump.x+VV*bump.y)*inversesqrt(max(1.e-16,max(dot(U,U),dot(VV,VV))))*cloth*.94);
    `);
}
