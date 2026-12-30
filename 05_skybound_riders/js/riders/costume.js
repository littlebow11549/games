// AR-122. Runtime reader for the one local, uncompressed skin emitted by
// tools/actors/pack.mjs. Keep the live IK controls, sockets and equipment.
// Nine independently playable glTF clips are included for other viewers.
import * as T from '../../vendor/three/three.module.js';
import {addFittings} from './fittings.js?v=r55-flight';
const order=['blade','angel','pilot','psy','armor'];
const allowed={
  blade:/^(Jade sword|Court collar)$/,angel:/^Halo$|\.(Quill\.|Wing$)/,
  pilot:/^(Windrider|[LR]\.(Nacelle|Aileron|Fan))$/,
  psy:/\.Mind field$/,armor:/\.(Vector drive|Palm nozzle|Sole nozzle)$/
};
const tints=[0x42dce0,0xffcf79,0x65caff,0xac68ff,0x53acff];

// Draw the existing articulated equipment alone, even when its vertex
// data shares a buffer with the classic suit. This runs only before upload.
export function equipment(id,mesh){
  // AR-122 already includes goggles. Do not stack the classic glass over them.
  if(id==='pilot')mesh.getObjectByName('Polarized amber lens').visible=false;
  const g=mesh.geometry,ix=g.index.array,skin=g.attributes.skinIndex;
  const keep=mesh.skeleton.bones.map(b=>allowed[id].test(b.name));
  const chosen=[];
  for(let t=0;t<ix.length;t+=3){
    if(keep[skin.getX(ix[t])])chosen.push(ix[t],ix[t+1],ix[t+2]);
  }
  if(!chosen.length)throw Error('No equipment for '+id);
  // Discard all vertex attributes of the classic body, including its
  // oversized construction buffers. Keep only the referenced gear, after
  // AO has been read into the original vertex order.
  const oldIDs=[],remap=new Int32Array(skin.count).fill(-1);
  const indices=Uint16Array.from(chosen,v=>{
    if(remap[v]<0){remap[v]=oldIDs.length;oldIDs.push(v);}
    return remap[v];
  });
  for(const [name,attr] of Object.entries(g.attributes)){
    const width=attr.itemSize;
    const packed=new attr.array.constructor(width*oldIDs.length);
    for(let i=0;i<oldIDs.length;i++){
      const src=oldIDs[i]*width;
      for(let k=0;k<width;k++)packed[i*width+k]=attr.array[src+k];
    }
    g.setAttribute(name,new T.BufferAttribute(packed,width,attr.normalized));
  }
  g.setIndex(new T.BufferAttribute(indices,1));
  g.clearGroups();
  if(Array.isArray(mesh.material))g.addGroup(0,indices.length,0);
  mesh.name=id+' • equipment';
}
async function loadTexture(buffer,view,info){
  const part=new Blob([new Uint8Array(buffer,view.offset,view.length)],{type:info.mimeType});
  const url=URL.createObjectURL(part);
  try{
    const tex=await new T.TextureLoader().loadAsync(url);
    tex.flipY=false;
    tex.name=info.name;
    return tex;
  }finally{URL.revokeObjectURL(url);}
}

function surface(textures,id,charge){
  const [color,rm,normal]=textures;
  color.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshStandardMaterial({name:id+' • AR-122 PBR',map:color,
    roughness:1,roughnessMap:rm,metalness:1,metalnessMap:rm,normalMap:normal,normalScale:new T.Vector2(.78,.78)});
  material.onBeforeCompile=shader=>{
    shader.uniforms.arTint={value:new T.Color(tints[order.indexOf(id)])};
    shader.uniforms.arPower=charge;
    shader.fragmentShader='uniform vec3 arTint; uniform float arPower;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      vec3 viewRay=normalize(vViewPosition);
      vec3 env=inverseTransformDirection(reflect(-viewRay,normal),viewMatrix);
      float edge=pow(1.-clamp(dot(viewRay,normal),0.,1.),3.);
      vec3 skylight=mix(vec3(.12,.082,.057),vec3(.36,.55,.88),smoothstep(-.1,.37,env.y));
      skylight+=vec3(.88,.56,.25)*(1.-smoothstep(.02,.31,abs(env.y-.07)));
      float chrome=1.-roughnessFactor;
      totalEmissiveRadiance+=mix(vec3(.048),diffuseColor.rgb,metalnessFactor)*skylight*(.37+.63*chrome);
      totalEmissiveRadiance+=diffuseColor.rgb*.17+edge*vec3(.085,.127,.18)+arPower*arTint*(.019+.92*edge);
    `);
  };
  return material;
}
async function readSkin(id,quality,root,signal,charge){
  const file='skybound_riders_charactor0'+(order.indexOf(id)+1)+'_'+id+'_ar122_'+quality+'.glb';
  const res=await fetch(new URL('../../assets/runtime/models/'+file,import.meta.url),{signal});
  if(!res.ok)throw Error(file+' '+res.status);
  const buffer=await res.arrayBuffer(),view=new DataView(buffer);
  const u32=n=>view.getUint32(n,true);
  if(u32(0)!==0x46546c67||u32(4)!==2||u32(8)!==buffer.byteLength||u32(16)!==0x4e4f534a)
    throw Error('Invalid GLB '+file);
  const spec=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,u32(12))));
  const bin=28+u32(12);
  if(u32(bin-4)!==0x004e4942||spec.extras.role!==id||spec.extras.quality!==quality)throw Error(file);
  function region(i){
    const b=spec.bufferViews[i];
    if(b.byteStride||b.buffer!==0||bin+b.byteOffset+b.byteLength>buffer.byteLength)throw Error('Unexpected packing');
    return {offset:bin+b.byteOffset,length:b.byteLength};
  }
  const read=(index,size)=>{
    const a=spec.accessors[index],b=region(a.bufferView);
    const Kind=({5121:Uint8Array,5123:Uint16Array,5126:Float32Array})[a.componentType];
    if(!Kind||a.byteOffset||size*a.count*Kind.BYTES_PER_ELEMENT!==b.length)throw Error('Invalid actor layout');
    return new T.BufferAttribute(new Kind(buffer,b.offset,size*a.count).slice(),size,!!a.normalized);
  };
  const p=spec.meshes[0].primitives[0],attrs=p.attributes,skin=spec.skins[0];
  const g=new T.BufferGeometry();
  g.setIndex(read(p.indices,1));
  for(const [key,attr,n] of [['position','POSITION',3],['normal','NORMAL',3],['tangent','TANGENT',4],['uv','TEXCOORD_0',2],
    ['skinIndex','JOINTS_0',4],['skinWeight','WEIGHTS_0',4]])g.setAttribute(key,read(attrs[attr],n));
  const offsets=read(skin.inverseBindMatrices,16).array;
  const bones=skin.joints.map(index=>root.getObjectByName(spec.nodes[index].name));
  if(!bones.every(b=>b?.isBone))throw Error('Rig mismatch for '+id);
  const matrices=bones.map((_,i)=>new T.Matrix4().fromArray(offsets,i*16));
  const maps=await Promise.allSettled(spec.images.map(t=>loadTexture(buffer,region(t.bufferView),t)));
  const bad=maps.find(t=>t.status==='rejected');
  if(bad||signal.aborted){
    maps.forEach(t=>t.value?.dispose());g.dispose();
    throw bad?bad.reason:signal.reason;
  }
  const textures=maps.map(t=>t.value);
  const mesh=new T.SkinnedMesh(g,surface(textures,id,charge));
  mesh.name=id+' • AR-122';
  mesh.bind(new T.Skeleton(bones,matrices),new T.Matrix4());
  mesh.frustumCulled=false;
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),4.6);
  return {mesh,dispose(){
    mesh.removeFromParent();textures.forEach(t=>t.dispose());
    mesh.skeleton.dispose();g.dispose();mesh.material.dispose();
  }};
}

export function fitActor(actor,quality){
  const {root}=actor,id=root.name,prop=root.children[0];
  const classic=actor.ready,release=actor.dispose;
  const request=new AbortController(),charge={value:0};
  addFittings(actor);
  const move=actor.update;
  actor.update=pose=>{move(pose);charge.value=(pose.skill||0)*(pose.reduced?.35:1);};
  let fitted,closed=false;
  actor.dispose=()=>{
    if(closed)return;
    closed=true;request.abort();fitted?.dispose();release();
  };
  actor.ready=Promise.all([classic,readSkin(id,quality,root,request.signal,charge).then(data=>{
    if(closed){data.dispose();return;}
    fitted=data;
    data.mesh.castShadow=prop.castShadow;data.mesh.receiveShadow=prop.receiveShadow;
    root.add(data.mesh);
    actor.body=data.mesh;
  })]).then(()=>{if(!closed)equipment(id,prop);}).catch(e=>{if(!closed)throw e;});
  return actor;
}
