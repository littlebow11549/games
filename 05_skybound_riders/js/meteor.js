import * as T from '../vendor/three/three.module.js';
import {hash,smooth} from './math.js?v=r54-world';
import {vertexShader,fragmentShader} from './meteor-paint.js?v=r56-art';

// One indexed draw, back to front. Nothing here is a collider or a light.
// The flight director owns both the trajectory and the contact receipt.
function forge(low){
  const position=[],layer=[],cut=[],indices=[];
  function vertex(x,y,z,kind,a=0,b=0,c=0,nx=0,ny=0,nz=0,ridge=0){
    position.push(x,y,z);
    layer.push(kind,a,b,c);
    cut.push(nx,ny,nz,ridge);
  }
  function ribbon(kind,n,a,b,c){
    let i=position.length/3;
    for(let j=0;j<=n;j++,i+=2){
      vertex(j/n,-1,0,kind,a,b,c);
      vertex(j/n, 1,0,kind,a,b,c);
      if(j<n)indices.push(i,i+2,i+1,i+1,i+2,i+3);
    }
  }
  ribbon(0,1);                                   // warm penumbra
  ribbon(1,low?13:22);                           // flame mantle
  for(let i=0;i<(low?8:14);i++)                  // braided filaments
    ribbon(2,low?11:18,hash(i,24),i%2?1:-1,hash(i,53));
  for(let i=0;i<(low?30:52);i++)                 // tail motes / impact shards
    ribbon(3,1,hash(i,115),hash(i,91),hash(i,84));

  // Chipped amber shell. Equal source vertices must get equal displacement,
  // including at facet boundaries. A second inset ring bevels each plate.
  const seed=new T.IcosahedronGeometry(1,1);
  const p=seed.getAttribute('position');
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),n=a.clone(),center=a.clone();
  function shape(v,i){
    v.fromBufferAttribute(p,i);
    const s=.946+.112*Math.sin(v.x*11+v.y*6+v.z*5);
    v.multiplyScalar(s);
    const girth=.866+.17*v.x;
    v.x=v.x*1.33+v.y*.15-.27*smooth(.53,1,-v.x);
    v.y*=girth;
    v.z*=girth;
  }
  for(let i=0;i<p.count;i+=3){
    shape(a,i);shape(b,i+1);shape(c,i+2);
    center.copy(a).add(b).add(c).multiplyScalar(1/3);
    T.Triangle.getNormal(a,b,c,n);
    const tint=hash(i,19),base=position.length/3;
    for(const v of [a,b,c]){
      vertex(v.x,v.y,v.z,4,tint,0,0,n.x,n.y,n.z,1);
      v.lerp(center,.22).addScaledVector(n,.024+.023*tint);
      vertex(v.x,v.y,v.z,4,tint,0,0,n.x,n.y,n.z,0);
    }
    for(let j=0;j<6;j+=2){
      const u=base+j,v=base+(j+2)%6;
      indices.push(u,v,u+1,u+1,v,v+1);
    }
    indices.push(base+1,base+3,base+5);
  }
  seed.dispose();
  ribbon(5,1);ribbon(5,1,1);ribbon(5,1,2);       // molten heart and glints
  // A second, very short index range reuses the aura, motes and glints
  // on impact. No hidden shell or trails are submitted after collection.
  const g=new T.BufferGeometry(),flightCount=indices.length;
  for(let i=0;i<flightCount;i++){
    const tag=layer[indices[i]*4];
    if(tag===0||tag===3||tag===5)indices.push(indices[i]);
  }
  g.setIndex(indices);
  g.userData.flightCount=flightCount;
  g.setDrawRange(0,flightCount);
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('layer',new T.Float32BufferAttribute(layer,4));
  g.setAttribute('cut',new T.Float32BufferAttribute(cut,4));
  // Includes all displaced trail vertices. Near-plane growth is bounded below.
  g.boundingSphere=new T.Sphere(new T.Vector3(),18);
  return g;
}

export function makeMeteor(quality){
  const uniforms={
    uTime:{value:0},uTail:{value:0},uOpacity:{value:1},uImpact:{value:-1},uCalm:{value:0}
  };
  const material=new T.ShaderMaterial({name:'Solar amber',uniforms,vertexShader,fragmentShader,
    transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,toneMapped:false});
  const geometry=forge(quality==='low'),flightCount=geometry.userData.flightCount;
  const mesh=new T.Mesh(geometry,material);
  mesh.name='sky-comet';mesh.visible=false;
  const delta=new T.Vector3(),eye=new T.Vector3();
  let blocked=-Infinity;
  function update(event,hit,f,camera,reduced,danger){
    mesh.visible=false;
    if(danger||f.edgeWarning||f.hit){
      if(hit)blocked=hit.time;
      return false;
    }
    const flight=!!event;
    if(!flight&&(!hit||hit.time===blocked))return false;
    const age=flight?event.duration-event.left:f.time-hit.time;
    if(!flight&&!(age>=0&&age<.58))return false;
    const p=flight?event.targets[0]:hit;
    geometry.setDrawRange(flight?0:flightCount,flight?flightCount:geometry.index.count-flightCount);
    mesh.position.set(p.x,p.y,p.z);
    if(flight)mesh.rotation.y=-Math.atan2(event.a.z-event.b.z,event.a.x-event.b.x);
    delta.subVectors(mesh.position,camera.position);
    eye.set(0,0,-1).applyQuaternion(camera.quaternion);
    const depth=delta.dot(eye);
    if(depth<.4)return false;
    const projection=camera.projectionMatrix.elements;
    // Radius in world units, capped using the shorter viewport axis at any FOV.
    const limit=depth*.164/Math.max(projection[0],projection[5]);
    mesh.scale.setScalar(Math.min(p.r*.33,limit));
    const alpha=flight?smooth(0,.27,age)*smooth(0,.37,event.left):1-smooth(.08,.58,age);
    uniforms.uTime.value=reduced?0:age;
    uniforms.uTail.value=flight?1-smooth(4.15,4.85,age)*.73:0;
    uniforms.uImpact.value=flight?-1:age/.58;
    uniforms.uCalm.value=reduced?1:0;
    uniforms.uOpacity.value=alpha*smooth(.4,Math.min(6,p.r*.42),depth)*(!flight&&reduced?.52:1);
    mesh.visible=uniforms.uOpacity.value>0;
    return mesh.visible;
  }
  return {mesh,update};
}
