import * as T from '../../vendor/three/three.module.js';
import {hash} from '../math.js?v=r54-world';
import {colonies,flowerBank,flowerWind} from './meadow-bloom.js?v=r54-world';

// Loose petals belong to the plants. Their seeds and launch heights are
// fixed to the hillside, not to the camera. An advancing pressure front
// picks them up, then a damped roll turns the lit face away from the sun.
export function driftingPetals(parent,shade,floor,quality){
  const spacing=quality==='low'?5.1:4.36;
  const radius=Math.ceil(47/spacing);
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([
    -.12,-.72,.09, -.71,.02,.18, -.39,.81,-.06, .28,.95,.02,
    .67,.18,.25, .46,-.38,.19, .04,.014,-.27
  ],3));
  g.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
  const origins=new T.InstancedBufferAttribute(new Float32Array(4*(radius*2+1)**2),4);
  g.setAttribute('launchPoint',origins.setUsage(T.DynamicDrawUsage));
  g.instanceCount=0;
  const mat=new T.ShaderMaterial({
    uniforms:shade.uniforms,side:T.DoubleSide,
    vertexShader:shade.header+flowerWind+`
      attribute vec4 launchPoint;
      varying vec3 hue;
      void main(){
        vec3 origin=launchPoint.xyz;
        float k=launchPoint.w;
        float t=slipstream.x;
        float cycle=fract(k*321.3+t*(.104+.092*k));
        float life=sin(3.14159265*cycle);
        float turn=k*55.74+t*(1.4+1.38*k);
        vec2 wind=vec2(1.66,-.86)*sin(2.73*cycle+turn*.47);
        vec2 drift=vec2(8.,2.8)*(cycle-.36)+wind*life;
        vec4 breeze=flowerWind(origin.xz+drift);
        float load=breeze.z;
        vec3 centre=origin;
        centre.xz+=drift+.64*breeze.xy+1.44*load*breeze.xy;
        centre.y+=.75+life*(2.05+5.12*k*k+.49*breeze.w)+load*(1.93+1.27*k);
        vec3 eye=centre-cameraPosition;
        float range=length(eye);
        float occlusion=crownOcclusion(centre.xz);
        float mask=smoothstep(.056,.32,life)*smoothstep(.97,2.46,range)*
          (1.-smoothstep(21.,34.,range));
        float r=(.071+.102*fract(27.6*k)+load*.053)*mask;
        float spin=turn*1.63+breeze.w*.47;
        vec3 shape=position;
        shape.yz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*shape.yz;
        shape.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*shape.xz;
        vec3 p=centre+shape*r;
        float light=max(0.,dot(normalize(eye),woodSun));
        float edge=.71+.33*position.y+.52*abs(cos(spin));
        hue=mix(vec3(.89,.014,.013),vec3(1.05,.25,.021),step(.918,k));
        hue=hue*(edge+.46*light)*(1.-.73*occlusion)+vec3(.069,.023,.009);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 hue;
      void main(){
        gl_FragColor=vec4(hue,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=mesh.visible=false;
  mesh.name='wind-petals';parent.add(mesh);
  let cx,cz;
  return function update(x,y,z,height,reduced){
    if(reduced||flowerBank(x,z)<.025||y-height>20||height<6){
      mesh.visible=false;
      return;
    }
    const a=Math.round(x/spacing),b=Math.round(z/spacing);
    if(cx!==a||cz!==b){
      cx=a;cz=b;
      let used=0;
      for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
        if(i*i+j*j>radius*radius)continue;
        const u=a+i,v=b+j;
        const px=(u+hash(u,v)-.5)*spacing,pz=(v+hash(v+87,u)-.5)*spacing;
        if(hash(u+629,v-31)>(.21+.75*colonies(px,pz))*flowerBank(px,pz))continue;
        const h=floor(px,pz);
        if(h<7||h>329)continue;
        origins.setXYZW(used++,px,h,pz,hash(v+21,u-372));
      }
      g.instanceCount=used;
      if(used){
        origins.clearUpdateRanges();origins.addUpdateRange(0,used*4);
        origins.needsUpdate=true;
      }
    }
    mesh.visible=g.instanceCount>0;
  };
}
