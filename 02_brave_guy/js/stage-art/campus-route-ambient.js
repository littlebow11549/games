import * as T from '../../vendor/three/three.module.min.js';
import {mapPoint,mapScale,pitch} from './campus-route-layout.js?v=20261224assets';

export function campusAmbient(scene,maskImage,petalImage) {
  const mask=new T.Texture(maskImage);
  mask.needsUpdate=true;
  const time={value:0},gust={value:0};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');

  function shade(material,tileWidth,tileHeight) {
    const step=material.map.repeat.clone().divide(new T.Vector2(tileWidth,-tileHeight));
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{campusMask:{value:mask},campusStep:{value:step},campusTime:time,campusGust:gust});
      // Coordinates in the original painting increase southward across all four meshes.
      shader.vertexShader='varying vec2 campusPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 campusWorld=(modelMatrix*vec4(position,1.)).xyz;
        campusPoint=campusWorld.xz*vec2(${1/mapScale},${pitch/mapScale})+vec2(561.,770.);`);
      shader.fragmentShader=`varying vec2 campusPoint;
        uniform sampler2D campusMask;
        uniform vec2 campusStep;
        uniform float campusTime,campusGust;
        `+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 p=campusPoint;
        vec3 m=texture2D(campusMask,vec2(p.x/1122.,1.-p.y/1402.)).rgb;
        vec2 shift=vec2(0.);
        float sparkle=0.;
        if(m.r>.002){
          vec2 flow=normalize(vec2((m.b-0.50196)*3.9844,1.));
          float along=p.y*.24 + sin(p.x*.13 + p.y*.036)*.83 - campusTime*2.15;
          float crosswave=sin(p.x*.30 - p.y*.038 + campusTime*.8);
          shift=m.r*(flow*(sin(along)*2.1)+vec2(flow.y,-flow.x)*crosswave*.60);
          sparkle=m.r*smoothstep(.68,.99,cos(along))*smoothstep(.1,.91,crosswave);
        }
        if(m.g>.002){
          float sway=sin(p.y*.044+p.x*.023-campusTime*2.);
          shift-=m.g*(.55+campusGust)*vec2(.60+sway,.38*sin(p.x*.039-campusTime*1.65));
        }
        vec4 paint=texture2D(map,vMapUv+shift*campusStep);
        paint.rgb+=sparkle*vec3(.105,.13,.137);
        diffuseColor*=paint;`);
    };
  }

  // The upper-left cell of the existing 1-1 FX atlas is a single cherry petal.
  const sprite=new T.Texture(petalImage);
  sprite.colorSpace=T.SRGBColorSpace;sprite.repeat.set(.25,.5);sprite.offset.set(0,.5);sprite.needsUpdate=true;
  const groves=[[352,1263],[106,927],[577,842],[469,464],[465,367],[625,465],
    [420,46],[793,46],[108,367],[953,499],[1016,1142],[633,362]];
  const seeds=Array.from({length:groves.length*10},(_,i)=>{
    const [x,y]=groves[i%groves.length],r=()=>Math.random();
    return {base:mapPoint(x+(r()-.5)*85,y+(r()-.5)*40),age:r(),duration:3.8+r()*2.5,
      h:1.7+r()*1.7,travel:2.6+r()*4.4,phase:r()*Math.PI*2,size:.26+r()*.18};
  });
  const petals=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:sprite,transparent:true,alphaTest:.13,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false
  }),seeds.length);
  petals.name='Campus | Falling cherry petals';petals.frustumCulled=false;
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const pose=new T.Object3D();
  scene.add(petals);
  function update(dt){
    petals.visible=!reduced.matches;
    if(!dt||!petals.visible)return;
    time.value+=dt;gust.value=(.5+.5*Math.sin(time.value*.76))**2;
    seeds.forEach((s,i)=>{
      s.age=(s.age+dt/s.duration)%1;
      const a=s.age, angle=a*Math.PI*2+s.phase;
      pose.position.set(s.base.x+s.travel*a+Math.sin(angle)*.3+gust.value*.26*a,
        .045+s.h*(1-a),s.base.z+a*.9+Math.cos(angle)*.29);
      pose.rotation.set(-.95+Math.sin(2*angle)*.65,Math.sin(angle)*.9,angle*1.7);
      pose.scale.setScalar(s.size*Math.min(1,a*10,(1-a)*9));
      pose.updateMatrix();petals.setMatrixAt(i,pose.matrix);
    });
    petals.instanceMatrix.needsUpdate=true;
  }
  update(.001);
  return {shade,update,dispose(){
    petals.removeFromParent();petals.dispose();
    petals.geometry.dispose();petals.material.dispose();sprite.dispose();mask.dispose();
  }};
}
