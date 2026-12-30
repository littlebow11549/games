// Portable DCC export only. One character and one separately addressable
// equipment node, with their own skin matrices. The body and gear refer to
// the same live joint hierarchy, including sockets and both wing tips.
import {equipment} from '../../js/riders/costume.js';
import {frame} from '../../js/riders/motions.js';
export function includeEquipment(id,rig,actor,field){
  const model=actor.root.children[0],skeleton=model.skeleton;
  equipment(id,model);
  actor.update(frame('Glide',0,2.4));actor.root.updateMatrixWorld(true);
  const nodeIDs=new Map(rig.joints.map((j,i)=>[j.bone,i]));
  const indexFor=bone=>{
    if(nodeIDs.has(bone))return nodeIDs.get(bone);
    if(!bone?.parent)throw new Error('No parent for '+bone?.name);
    const parent=indexFor(bone.parent);
    const index=rig.joints.length;
    rig.joints.push({bone,parent,name:bone.name,local:bone.matrix.clone()});
    nodeIDs.set(bone,index);
    return index;
  };
  for(const socket of [...actor.sockets,actor.root.getObjectByName('Eye center')])indexFor(socket);
  const {attributes:a,index}=model.geometry,src=a.skinIndex.array,mask=a.skinWeight.array;
  const joints=[],bind=[],dict=new Map(),boneIDs=new Uint8Array(src.length),weights=new Uint16Array(mask.length);
  for(let i=0;i<src.length;i+=4){
    let total=65535;
    for(let k=i+3;k>=i;k--){
      const w=k===i?total:Math.round(65535*mask[k]);
      if(!w)continue;
      if(!dict.has(src[k])){
        const order=joints.length;
        joints.push(indexFor(skeleton.bones[src[k]]));dict.set(src[k],order);
        bind.push(...skeleton.boneInverses[src[k]].toArray());
      }
      weights[k]=w;total-=w;boneIDs[k]=dict.get(src[k]);
    }
  }
  const skin={name:id+' • fittings',skeleton:0,joints,inverseBindMatrices:field(new Float32Array(bind),'MAT4',16)};
  const color=Uint8Array.from({length:a.color.count*4},(_,i)=>{
    if(i%4===3)return 255;
    const index=i/4|0,v=a.color.array[index*3+(i%4)];
    const rough=a.finish.getX(index),light=a.finish.getZ(index);
    return Math.round(255*Math.max(0,Math.min(1,v*(1+.3*rough+.57*light))));
  });
  const normals=new Float32Array(a.normal.array);
  for(let i=0;i<normals.length;i+=3){
    const l=Math.hypot(...normals.subarray(i,i+3));
    if(l<1e-6)normals[i+1]=1;
    else for(let k=0;k<3;k++)normals[i+k]/=l;
  }
  const primitive={material:1,indices:field(index.array,'SCALAR',1,false,34963),attributes:{
    POSITION:field(a.position.array,'VEC3',3,false,34962,true),
    NORMAL:field(normals,'VEC3',3,false,34962),
    COLOR_0:field(color,'VEC4',4,true,34962),
    JOINTS_0:field(boneIDs,'VEC4',4,false,34962),
    WEIGHTS_0:field(weights,'VEC4',4,true,34962)
  }};
  const material={name:id+' • equipment',doubleSided:true,pbrMetallicRoughness:{roughnessFactor:id==='angel'?.73:.46,metallicFactor:id==='angel'?.02:.32}};
  return gltf=>{
    gltf.materials.push(material);gltf.skins.push(skin);
    gltf.meshes.push({name:model.name,primitives:[primitive]});
    gltf.scenes[0].nodes.push(gltf.nodes.length);
    gltf.nodes.push({name:model.name,mesh:1,skin:1});
    gltf.extras.sockets=actor.sockets.map(x=>x.name);
    gltf.extras.preview='Flight hardware is a separate skinned mesh. In-game shaders and FX are applied at runtime.';
  };
}
