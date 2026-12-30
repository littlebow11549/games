import * as T from '../../vendor/three/three.module.js';
import {hash,noise,clamp,TAU} from '../math.js?v=r54-world';
import {falls,ravine} from './land.js?v=r54-world';
import {wornRock} from './geology.js?v=r55-flight';

// A chipped crown, tilted shoulders and a buried footing. Positive Y is
// capped below the rider's minimum clearance. No new collision volumes.
function chip(){
  const p=[],c=[],indices=[],n=7;
  for(let k=0;k<3;k++)for(let i=0;i<n;i++){
    const a=TAU*(i+.16*k)/n,r=(.81+.32*hash(k+3,i))*(k===2?.74:k===1?.92:1);
    const y=k===2?.42+.34*hash(i,46):k===1?.106:-1.31;
    p.push(r*Math.cos(a)+.071*k,y,r*Math.sin(a)+.08*k);
    const light=k===2?.61+.42*hash(i,14):k===1?.235:.054;
    c.push(light,light,light);
    if(k){
      const a=(k-1)*n+i,b=(k-1)*n+(i+1)%n;
      indices.push(a,a+n,b,b,a+n,b+n);
    }
  }
  p.push(-.09,1,.02);c.push(1,.96,.9);
  for(let i=0;i<n;i++)indices.push(3*n,2*n+(i+1)%n,2*n+i);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

const ring=9;
const disc=[];
for(let i=-ring;i<=ring;i++)for(let j=-ring;j<=ring;j++){
  const r2=i*i+j*j;
  if(r2<=ring*ring)disc.push({i,j,r2,n:Math.max(Math.abs(i),Math.abs(j))});
}
disc.sort((a,b)=>a.r2-b.r2);

export function talus(parent,quality,floor,relief){
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=shader=>{
    wornRock(shader,relief,true);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 base=instanceMatrix[3].xyz;
      // Shrink into the actual underlying triangle before a cell is recycled.
      float away=smoothstep(66.,98.,length(base-cameraPosition));
      transformed.y-=away*2.21;
      float ice=smoothstep(1140.,1530.,base.y)*(1.-smoothstep(.24,.86,away));
      vColor.rgb=mix(vColor.rgb,vec3(.71,.827,.98),ice*smoothstep(.25,.95,position.y));
    `);
  };
  const max=quality==='low'?168:312;
  const stones=new T.InstancedMesh(chip(),mat,max);
  stones.name='shore-shale';
  stones.instanceMatrix.setUsage(T.DynamicDrawUsage);
  stones.frustumCulled=stones.visible=false;
  parent.add(stones);
  const matrix=new T.Matrix4(),tint=new T.Color(),sphere=new T.Sphere();
  const stride=14;
  const eye=new T.Vector3(),rotation=new T.Quaternion();
  let previousX,previousZ,aspect,fov;
  function update(state,frustum,mirror,changed){
    const {x,y,z,camera}=state;
    const dune=z< -3620,ice=z>3540&&y>910;
    const isle=z> -3410&&z<6820;
    const pool=Math.abs(x-falls.x)<389&&Math.abs(z-falls.z)<705;
    if(!camera||!(dune||ice||isle||pool)||y-floor(x,z)>124){
      previousX=undefined;stones.visible=false;return;
    }
    const cx=Math.round(x/stride),cz=Math.round(z/stride);
    if(cx===previousX&&cz===previousZ&&!changed&&camera.aspect===aspect&&
        Math.abs(camera.fov-fov)<2&&camera.position.distanceToSquared(eye)<100&&
        Math.abs(rotation.dot(camera.quaternion))>.9988)return;
    previousX=cx;previousZ=cz;
    eye.copy(camera.position);rotation.copy(camera.quaternion);aspect=camera.aspect;fov=camera.fov;
    let count=0;
    // Nearest groups first, so neither camera turn nor draw budget removes
    // a rock at the pilot's feet. Skipped clusters use no matrix bandwidth.
    for(let m=0;m<disc.length&&count<max;m++){
      const {i,j,n}=disc[m];
      const a=cx+i,b=cz+j,seed=hash(a+158,b-512);
      const px=(a+hash(a+65,b)-.5)*stride,pz=(b+hash(b,a-34)-.5)*stride;
      const base=floor(px,pz);
      if(base< -4||isle&&base>69||ice&&base<986)continue;
      const wet=pool||isle&&base<18;
      const wall=dune&&Math.abs(px-ravine(pz))<319;
      const rubble=wall||ice||isle&&!wet;
      if(wet&&pool){
        const dz=pz-falls.z,bank=Math.abs(px-falls.x);
        if(dz<0&&base>71||dz>0&&base<112||bank>158||bank<55)continue;
      }
      if(!wet&&!rubble&&seed>.23||rubble&&seed>.64)continue;
      sphere.center.set(px,base,pz);sphere.radius=20.+1.77*n;
      if(!frustum.intersectsSphere(sphere)&&!mirror?.intersectsSphere(sphere))continue;
      const rocks=wet?6:rubble?5:4;
      for(let k=0;k<rocks&&count<max;k++){
        const band=seed*TAU+k*2.39996,breadth=hash(a-97*k,b+158);
        const u=Math.cos(band),v=Math.sin(band);
        const sx=px+u*k*.81,sz=pz+v*k*1.02;
        const h=floor(sx,sz);
        if(h< -.23||pool&&sz>falls.z&&h<114)continue;
        const slope=(floor(sx+.69,sz)-h)/.69,grade=(floor(sx,sz+.69)-h)/.69;
        if(slope*slope+grade*grade>2.32)continue;
        const rock=hash(a-k*151,b+19),size=(.39+.61*seed)*(.15+rock*rock*1.14)/(1+k*.17);
        const w=size*(wet?1.85:rubble?2.23:.62),d=w*(.61+.56*breadth);
        const height=clamp(size*(wet?.83:rubble?.94:.36),.05,.79);
        // Shear the base to match the rendered slope at every LOD.
        matrix.set(w*u,0,-d*v,sx,
          w*(slope*u+grade*v),height,d*(-slope*v+grade*u),h-.07*height,
          w*v,0,d*u,sz, 0,0,0,1);
        const value=.42+.69*breadth+.29*noise(sx*.039,sz*.039);
        if(ice)tint.setRGB(.13,.173,.23);
        else if(wet)tint.setRGB(.099+.22*rock,.111+.17*rock,.134+.128*rock);
        else if(isle)tint.setRGB(.132,.139,.113);
        else tint.setRGB(.44,.137+.072*breadth,.067);
        stones.setMatrixAt(count,matrix);
        stones.setColorAt(count,tint.multiplyScalar(value));
        count++;
      }
    }
    stones.count=count;
    stones.visible=count>0;
    if(count){
      stones.instanceMatrix.needsUpdate=true;
      stones.instanceColor.needsUpdate=true;
    }
  }
  return {update,dispose(){stones.geometry.dispose();mat.dispose();stones.dispose();stones.removeFromParent();}};
}
