import * as T from '../vendor/three/three.module.js';
import {clamp,hash,smooth} from './math.js?v=r54-world';

// Build a small density volume from the same weather field as the high
// clouds. Green stores light transmission from above and towards the sun.
// A rising parcel makes a rounded dome above a much flatter condensation base.
const width=80,depth=60,rows=32;
const layer=4*width*depth;
let field;
const towers=[
  [-.57,.052,.36,.326,.28,.34],[-.44,-.08,.46,.23,.305,.29],[-.26,.174,.527,.32,.34,.435],
  [.004,.025,.431,.361,.272,.26],[.22,-.28,.432,.291,.232,.34],[.475,-.065,.501,.299,.32,.39],
  [.648,.134,.372,.257,.163,.326],[.31,.36,.418,.269,.239,.32],[-.32,-.388,.325,.326,.22,.26],
  [-.09,-.614,.334,.265,.14,.213],[-.125,.523,.323,.33,.149,.268]
];
const drifts=[
  [-.48,-.32,.344,.173,.16,.272],[-.565,.028,.369,.281,.169,.341],
  [-.34,-.088,.464,.224,.289,.329],[-.086,.02,.519,.315,.355,.341],
  [.142,.27,.354,.192,.205,.34],[.388,.343,.382,.221,.196,.438],
  [.536,.054,.407,.194,.222,.243],[.72,.247,.343,.183,.161,.217],
  [.134,-.23,.409,.235,.242,.336],[.218,-.563,.35,.205,.131,.228]
];
function bake(map){
  // RGBA stores two differently shaped banks. Select them with a uniform
  // per parcel so a device still needs just one trilinear fetch per step.
  const data=new Uint8Array(layer*rows);
  function n(x,y,k=1){
    return map[((x&255)+((y&255)<<8))*4+k]/255;
  }
  const lobes=new Float32Array(rows);
  for(const [index,bank] of [towers,drifts].entries()){
    for(let z=0;z<depth;z++)for(let x=0;x<width;x++){
      const u=(x+.5)*2/width-1,v=(z+.5)*2/depth-1;
      const a=n(x*4+21,z*4+101),b=n(x*3-87,z*4+57);
      const px=(z*width+x)*4+index*2;
      const s=u+.214*(a-.54),t=v+.227*(b-.58);
      lobes.fill(-1);
      for(let j=0;j<bank.length;j++){
        const [cx,cz,cy,rx,ry,rz]=bank[j];
        const w=(s-cx)/rx,h=(t-cz)/rz,d=1-w*w-h*h;
        if(d<-.43)continue;
        for(let y=0;y<rows;y++){
          const e=((y+.5)/rows-cy)/ry;
          const distance=d-e*e;
          // Blend at intersections but preserve enough distinct lobes to
          // be legible even for a distant, backlit bank.
          const k=Math.max(.31-Math.abs(lobes[y]-distance),0);
          lobes[y]=Math.max(lobes[y],distance)+k*k*.8065;
        }
      }
      const feather=clamp((1-Math.max(Math.abs(u),Math.abs(v)))*12-.24);
      for(let y=0;y<rows;y++){
        if(lobes[y]<-.68)continue;
        const h=(y+.5)/rows;
        const fine=n(x*2+y,z*2-y,2)+n(x+y*2,z*3+2*y,2)*.63;
        const eddy=n(x*5+y,z*6+y*2)+n(z*7-3*y,x*9)+fine*.63;
        const carve=(eddy-1.5)*.674;
        const density=(lobes[y]+.11+carve)*1.54;
        const skirt=(h-.192+.056*(a+b-.9)+carve*.086)*9.52;
        data[y*layer+px]=Math.round(255*clamp(Math.min(density,skirt,(.975-h)*16))*feather);
      }
    }
    // Slanted optical depth and ambient skylight for each occupied voxel.
    for(let y=0;y<rows;y++)for(let z=0;z<depth;z++)for(let x=0;x<width;x++){
      const i=y*layer+(z*width+x)*4+index*2;
      let density=0;
      for(let j=1;j<=12;j++){
        const Y=y+Math.ceil(j*.67),Z=z+2*j;
        if(Y>=rows||Z>=depth)break;
        density+=data[Y*layer+(Z*width+x)*4+index*2];
      }
      const energy=Math.exp(-density*.00146)*.66+smooth(.12,.79,y/rows)*.34;
      data[i+1]=Math.round(255*energy);
    }
  }
  return data;
}

const vertex=/* glsl */`
attribute vec4 parcel;
attribute vec4 span;
uniform float time;
varying vec3 viewRay,entry,angular;
varying vec3 strength;
uniform vec2 axis;
uniform float envelope;
void main(){
  vec3 o=parcel.xyz;
  o.xz+=axis.yx*vec2(1.,-1.)*sin(time*.006+parcel.w)*62.;
  vec3 p=position*span.xyz;
  mat2 wind=mat2(axis.y,-axis.x,axis.x,axis.y);
  p.xz=wind*p.xz;
  vec3 eye=o-cameraPosition;
  float dist=length(eye);
  float visible=(1.-smoothstep(3500.,6260.,dist))*envelope;
  vec3 q=eye+p;
  viewRay=q;
  entry=eye;
  angular=1./span.xyz;
  angular.x*=span.w;
  strength=vec3(visible,sin(parcel.w),step(.47,fract(parcel.w*11.68)));
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*q,1.);
  if(visible<.002)gl_Position=vec4(2.,2.,1.,1.);
}`;
const fragment=/* glsl */`
uniform highp sampler3D moisture;
uniform vec3 horizon,sun;
uniform vec2 axis;
uniform vec3 shadowColor,edgeColor;
varying vec3 viewRay,entry,angular;
varying vec3 strength;
void main(){
  vec3 d=normalize(viewRay);
  mat2 wind=mat2(axis.y,axis.x,-axis.x,axis.y);
  vec3 a=-entry;
  vec3 b=d;
  a.xz=wind*a.xz;
  b.xz=wind*b.xz;
  a*=angular;
  b*=angular;
  vec3 t0=(-1.-a)/b;
  vec3 t1=(1.-a)/b;
  vec3 lo=min(t0,t1),hi=max(t0,t1);
  float join=max(0.,max(lo.x,max(lo.y,lo.z)));
  float leave=min(hi.x,min(hi.y,hi.z));
  float segment=leave-join;
  if(segment<=0.)discard;

  vec3 origin=.5+.5*(a+b*join);
  vec3 stride=b*(segment*.1);
  float optical=0.,radiance=0.;
  // Five trilinear samples through a real volume. Integrate towards the
  // observer. Local noise, lighting and crossing direction stay in 3D.
  for(int i=0;i<5;i++){
    vec3 st=origin+stride*(4.5-float(i));
    st.y+=(st.x-.5)*.103*strength.y;
    vec4 bank=texture(moisture,st.xzy);
    vec2 sampleRG=mix(bank.rg,bank.ba,strength.z);
    float alpha=sampleRG.r*min(.95,segment*.00138);
    radiance=mix(radiance,sampleRG.g,alpha);
    optical+=alpha*(1.-optical);
  }
  if(optical<.002)discard;
  float scatter=radiance/max(.001,optical);
  float cosLight=clamp(dot(sun,d),0.,1.);
  float light=cosLight*cosLight;
  light*=light;
  vec3 silver=edgeColor*(1.+1.6*light*light);
  vec3 color=mix(shadowColor,silver,clamp(scatter+.47*(1.-optical)*light,0.,1.));
  color=mix(color,horizon,smoothstep(1280.,5960.,leave)*.625);
  float coverage=.745*strength.x*optical*(.24+.76*smoothstep(33.,341.,join+segment*.21));
  gl_FragColor=vec4(color,coverage);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const pitch=1390,breadth=11;
function parcelData(x,z,centers,sizes){
  for(let j=0;j<breadth;j++)for(let i=0;i<breadth;i++){
    // Toroidal slots retain draw order through a cell change, even for
    // intersecting banks. Only the invisible strip beyond 6.26 km recycles.
    const a=i+Math.floor((x+5-i)/breadth)*breadth;
    const b=j+Math.floor((z+5-j)/breadth)*breadth;
    const slot=j*breadth+i;
    const h=hash(a,b+3),base=hash(a-3,b-18),span=hash(b-18,a-74);
    const y=870+326*h+Math.floor(base*3.62)*(696+h*385);
    centers.setXYZW(slot,(a+hash(a+7,b+1)*.77)*pitch,y,(b+hash(b,a-2)*.77)*pitch,base*6.28);
    sizes.setXYZW(slot,479+span*434,188+h*217,358+hash(b+2,a)*413,h>.54?-1:1);
  }
  centers.needsUpdate=sizes.needsUpdate=true;
}
export function makeVapor(scene,uniforms){
  field??=bake(uniforms.weather.value.image.data);
  const tex=new T.Data3DTexture(field,width,depth,rows);
  tex.format=T.RGBAFormat;
  tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  tex.name='air-mass';
  const cube=new T.BoxGeometry(2,2,2);
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',cube.attributes.position);
  g.setIndex(cube.index);cube.dispose();
  g.instanceCount=breadth*breadth;
  const ann=()=>new T.InstancedBufferAttribute(new Float32Array(g.instanceCount*4),4);
  const origins=ann(),spans=ann();
  g.setAttribute('parcel',origins);
  g.setAttribute('span',spans);
  const {sun,horizon,time}=uniforms;
  const u={sun,horizon,time,moisture:{value:tex},envelope:{value:0},
    axis:{value:new T.Vector2(sun.value.x,sun.value.z).normalize()},
    shadowColor:{value:new T.Color()},edgeColor:{value:new T.Color()}};
  const material=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms:u,
    transparent:true,depthWrite:false,side:T.BackSide
  });
  const body=new T.Mesh(g,material);
  body.name='drifting-cumulus';
  body.frustumCulled=false;body.renderOrder=-19;
  body.visible=false;
  scene.add(body);
  let lastX,lastZ;
  const night=uniforms.night.value;
  return {
    update(p){
      const bank=smooth(255,900,p.y);
      body.visible=bank>.001;
      if(!body.visible)return;
      const x=Math.floor(p.x/pitch),z=Math.floor(p.z/pitch);
      if(x!==lastX||z!==lastZ){
        lastX=x;lastZ=z;parcelData(x,z,origins,spans);
      }
      u.envelope.value=bank*(1.-.28*uniforms.desert.value);
      const cool=uniforms.morning.value+uniforms.marine.value;
      u.shadowColor.value.setRGB(.118,.112,.197).multiplyScalar(night?.14:1.);
      u.edgeColor.value.setRGB(1.44,.754+.433*cool,.439+.79*cool);
      if(night)u.edgeColor.value.setRGB(.241,.207,.417);
    },
    dispose(){body.removeFromParent();g.dispose();material.dispose();tex.dispose();}
  };
}
