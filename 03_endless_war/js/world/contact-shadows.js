import * as THREE from 'three';

// A single instanced pass keeps feet anchored without another shadow camera.
export function contactShadows(stage, parent) {
  const geo = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec2 ground;
      void main(){
        ground=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 ground;
      void main(){
        vec2 p=ground;
        float contact=exp(-dot(p,p)*47.);
        p-=vec2(.125,-.075);
        p.y+=p.x*.45;
        float penumbra=exp(-dot(p,p*vec2(31.,50.)));
        gl_FragColor=vec4(.012,.018,.035,(.65*contact+.35*penumbra)*(1.-smoothstep(.38,.5,length(ground))));
      }`,
  });
  const batch=new THREE.InstancedMesh(geo,mat,32), m=new THREE.Matrix4();
  batch.count=0; batch.frustumCulled=false; batch.renderOrder=-2;
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(batch);
  function place(actor,size) {
    m.makeScale(size,1,size*.82).setPosition(actor.x,.047,actor.z);
    batch.setMatrixAt(batch.count++,m);
  }
  return {
    update(){
      batch.count=0;
      const hero=stage.g.party.active;
      if(hero.alive) place(hero,2.8);
      for(const foe of stage.g.foes){
        if(batch.count>=batch.instanceMatrix.count)break;
        if(!foe.dead && !foe.def.isProp && Math.abs(foe.x-hero.x)<21 && Math.abs(foe.z-hero.z)<34)
          place(foe,Math.min(8,Math.max(2.3,foe.radius*5)));
      }
      batch.instanceMatrix.needsUpdate=true;
    },
    dispose(){batch.dispose();geo.dispose();mat.dispose();},
  };
}
