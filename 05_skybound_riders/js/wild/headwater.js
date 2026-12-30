import * as T from '../../vendor/three/three.module.js';
import {falls,heightAt} from './land.js?v=r54-world';
import {clamp} from '../math.js?v=r54-world';

// The upper river sits 116 m above the sea mirror. Sample the horizon of
// the existing terrain around the river and use the actual sky plate for
// reflection. This avoids a second planar camera, even on a phone.
export function headwater(geometry,sky){
  const positions=geometry.attributes.position,uv=geometry.attributes.uv;
  const depth=new T.BufferAttribute(new Float32Array(positions.count),1);
  geometry.setAttribute('streamDepth',depth);
  const cols=96,rows=8,mask=new Uint8Array(cols*rows*4);
  const terrain=new T.DataTexture(mask,cols,rows,T.RGBAFormat);
  terrain.wrapS=T.RepeatWrapping;terrain.magFilter=terrain.minFilter=T.LinearFilter;
  const uniforms={
    skyline:{value:terrain},origin:{value:new T.Vector3(falls.x,0,falls.z)},
    rider:{value:new T.Vector4()},wash:{value:new T.Vector4()},response:{value:1},
    clouds:{value:sky?.sky?.material.uniforms.cirrus?.value||sky?.weather||null},
    sunlight:{value:sky?.sun||new T.Vector3(-.35,.135,-.92).normalize()}
  };
  let ready=false,survey;
  function* profile(floor){
    for(let i=0;i<positions.count;i++){
      if(uv.getY(i)>.46)break;
      const x=falls.x+positions.getX(i),z=falls.z+positions.getZ(i);
      depth.setX(i,positions.getY(i)-heightAt(x,z));
      if(i%48===47)yield;
    }
    depth.needsUpdate=true;
    for(let i=0;i<cols;i++){
      const az=(i+.5)*Math.PI*2/cols;
      const sx=Math.sin(az),cz=Math.cos(az);
      for(let j=0;j<rows;j++){
        const z=falls.z+42+j*83;
        let grade=0,distance=6800,summit=0,bank=0;
        for(let d=80;d<6800;d*=1.29){
          const h=floor(falls.x+sx*d,z+cz*d);
          const ratio=(h-115)/d;
          if(d<670)bank=Math.max(bank,ratio);
          if(grade<ratio){
            grade=ratio;distance=d;summit=h;
          }
        }
        const k=4*(i+j*cols);
        mask[k]=Math.round(clamp(grade/Math.sqrt(1+grade*grade))*255);
        mask[k+1]=Math.round(distance*255/6800);
        mask[k+2]=Math.round(clamp((summit-980)/690)*255);
        mask[k+3]=Math.round(clamp(bank/Math.sqrt(1+bank*bank))*255);
        if(j%4===3)yield;
      }
    }
    terrain.needsUpdate=true;
  }
  function sample(floor,immediate){
    if(ready)return;
    // Flying in from another district, the stream is initially covered
    // by very coarse LOD rings. Survey the real banks in small batches
    // instead of committing that coarse silhouette to the reflection.
    // A direct start (or jump) can use the fine, resident terrain cache.
    if(immediate)survey=profile(floor);
    else survey??=profile(heightAt);
    const deadline=performance.now()+.32;
    do{
      if(survey.next().done){ready=true;survey=null;return;}
    }while(immediate||performance.now()<deadline);
  }
  // The rider's pressure front belongs to the elevated stream only. Use
  // the exact same energy and course as the ballistic spray in world space.
  function wake(pos,spray){
    const wash=uniforms.wash.value;
    wash.x=spray?.water&&spray.level>0?spray.strength*uniforms.response.value:0;
    if(wash.x<.002){wash.set(0,0,0,0);return;}
    uniforms.rider.value.set(pos.x-falls.x,pos.z-falls.z,Math.sin(pos.track),-Math.cos(pos.track));
    wash.y=spray.bow;wash.z=22+Math.min(49,spray.speed*.171);wash.w=pos.turn;
  }
  return {uniforms,sample,wake,dispose(){survey=null;terrain.dispose();}};
}

export const streamShader=/* glsl */`
uniform sampler2D clouds;
uniform sampler2D skyline;
uniform vec3 sunlight;
uniform vec3 origin;
uniform vec4 rider,wash;
varying vec3 river;
varying float bed;
vec3 stream(float lip){
  // Metres, not the curtain's highly non-uniform UV rows. Advection in -Z
  // accelerates towards the brink. Capillary ripples fade before aliasing.
  vec2 p=river.xz;
  vec3 eye=cameraPosition-(river+origin);
  float dist=length(eye);
  vec3 v=eye/max(.1,dist);
  float close=1.-smoothstep(42.,210.,dist);
  float t=elapsed;
  vec2 a=vec2(p.x+.048*p.y,p.y+3.6*t);
  vec2 b=vec2(.89*p.x+.43*p.y,.68*p.y-.56*p.x)+vec2(1.06,1.76)*t;
  vec3 swell=texture2D(noiseMap,a*vec2(.0083,.023)).rgb;
  vec3 rapids=texture2D(noiseMap,b*vec2(.016,.039)+swell.bg*.068).rgb;
  vec3 chop=texture2D(noiseMap,a*vec2(.045,.111)+rapids.gb*.042+vec2(.04*t,-.061*t)).rgb;
  vec2 normal=(swell.gb-.5)*vec2(.065,.11)+(rapids.bg-.5)*vec2(.078,.14)
     +(chop.gb-.5)*vec2(.101,.139)*close;
  float churn=0.;
  if(wash.x>.002&&dist<112.){
    vec2 offset=p-rider.xy,side=vec2(-rider.w,rider.z);
    float age=wash.y-dot(offset,rider.zw);
    float u=clamp(age/wash.z,.0,1.);
    float crossWake=dot(offset,side)+wash.w*age*u*.166;
    float spread=.29+age*.206;
    float edge=abs(crossWake)-spread+(chop.g-.5)*.47;
    float plume=wash.x*smoothstep(.08,2.4,age)*(1.-smoothstep(.21,1.,u));
    float crest=1.-smoothstep(.03,1.08+u*1.8,abs(edge));
    float train=sin(4.6*edge-.21*age-3.02*t);
    normal+=plume*(crest*train*(side*sign(crossWake)-.24*rider.zw)*.207+(chop.gb-.5)*.17);
    churn=plume*crest*(.37+.29*train+.44*rapids.g);
  }
  normal*=1.+.87*lip;
  vec3 n=normalize(vec3(normal.x,1.,normal.y));
  vec3 ray=reflect(-v,n);
  vec2 dir=normalize(ray.xz+vec2(.00001));
  vec2 az=normalize(sunlight.xz);
  float along=dot(az,dir);
  float crossAz=dir.x*az.y-dir.y*az.x;
  float u=mix(.558*crossAz,.302*atan(crossAz,along),smoothstep(-.18,.19,along));
  vec2 cloudUv=vec2(.5+u+.0025*sin(.035*t),clamp(ray.y*1.13+.098,.015,.997));
  vec3 sky=texture2D(clouds,cloudUv).rgb*vec3(.86,.74,.94);
  sky=mix(sky,vec3(.018,.056,.17),smoothstep(.41,1.,ray.y));
  sky=mix(sky,vec3(.67,.349,.192),exp(-17.*max(0.,ray.y)));
  vec2 direction=vec2(atan(dir.x,dir.y)*.15915494,((p.y-42.)/83.+.5)/8.);
  vec4 horizon=texture2D(skyline,direction);
  float land=1.-smoothstep(horizon.r-.013,horizon.r+.012,ray.y);
  vec3 rim=mix(vec3(.027,.056,.062),vec3(.165,.132,.131),horizon.g);
  // A distant summit can rise above nearby trees, but it cannot cover
  // their reflection all the way down to the bank at grazing angles.
  float bank=1.-smoothstep(horizon.a-.022,horizon.a+.047,ray.y);
  float distant=(1.-bank)*smoothstep(.049,.27,ray.y);
  vec3 grove=mix(vec3(.028,.052,.071),vec3(.126,.155,.076),rapids.g);
  sky=mix(sky,mix(rim,vec3(.52,.486,.657),horizon.b*distant),land);
  sky=mix(sky,grove,bank*.84);
  float facing=clamp(dot(v,n),.0,1.);
  float fresnel=.037+.89*pow(1.-facing,4.53);
  float sun=max(.0,dot(ray,sunlight));
  float sparkle=(.18*pow(sun,29.)+1.24*pow(sun,480.)+3.7*pow(sun,2100.))*(1.-land);
  float shallow=1.-smoothstep(.7,5.9,bed+.57*(swell.g-.5));
  vec3 sand=texture2D(noiseMap,p*.063+normal*.085).rgb;
  float caustic=pow(max(0.,1.-abs(chop.g-rapids.g)),13.)*shallow;
  vec3 base=mix(vec3(.004,.084,.103),vec3(.042,.314,.313),swell.g*.75+shallow*.44);
  base=mix(base,vec3(.108,.168,.109)*(.41+1.29*sand.g+.37*sand.b),shallow*.56);
  base+=vec3(.07,.157,.127)*caustic*close;
  vec3 water=mix(base,sky,fresnel)+vec3(1.,.739,.372)*sparkle;
  float eddy=rapids.g*.45+swell.g*.32+chop.b*.23;
  float fold=smoothstep(.603,.81,eddy+.128*lip+.105*shallow);
  float white=fold*(.29+.55*chop.g+.24*lip);
  white+=churn;
  white+=smoothstep(.866,.961,chop.r)*close*.293;
  white+=shallow*smoothstep(.44,.84,eddy)*smoothstep(.09,.96,sand.g)*.32;
  return mix(water,vec3(.715,.895,.934),clamp(white,0.,.91));
}`;

// The lip breaks at different points across the face. Sample the same
// falling rows as the main curtain; a variable horizontal takeoff speed
// separates the lighter streams without changing their gravitational fall.
export function makeVeils(source,m,uniforms){
  const positions=source.attributes.position.array;
  const p=[],uv=[],id=[],index=[];
  const sheets=m>60?23:15;
  for(let i=0;i<sheets;i++){
    const seed=(.257+i*.618034)%1;
    const u=(.098+.798*(i+.32+.53*seed)/sheets)*m;
    const w=m*(.014+.022*(1.-seed));
    for(let j=16;j<=36;j++)for(let k=0;k<4;k++){
      const t=(j-16)*.05,s=k/3;
      const x=u+(s-.5)*2*w*(.71+t)+Math.sin(t*5.72+i)*.31*t;
      const a=Math.floor(x),n=(j*(m+1)+a)*3;
      const lerp=key=>positions[n+key]+(positions[n+key+3]-positions[n+key])*(x-a);
      const d=(3.2+4.69*seed)*(1.08-.52*(s-.5)**2);
      p.push(lerp(0),lerp(1),lerp(2)-4.93*t*d);
      uv.push(s,t);
      id.push(seed);
      if(j>16&&k){
        const b=id.length-1;
        index.push(b-5,b-4,b,b-5,b,b-1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('rill',new T.Float32BufferAttribute(id,1));
  g.setIndex(index);
  const mat=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      attribute float rill;
      varying vec3 phase;
      uniform float elapsed;
      varying float visibility;
      void main(){
        phase=vec3(uv,rill);
        vec3 p=position;
        p.z+=sin((uv.y-.203*elapsed)*18.+.63*uv.x+6.28*rill)*uv.y;
        vec4 view=modelViewMatrix*vec4(p,1.);
        visibility=1.-smoothstep(710.,1460.,length(view.xyz));
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform sampler2D noiseMap;
      uniform float elapsed;
      varying vec3 phase;
      varying float visibility;
      void main(){
        float age=phase.y-elapsed*.203;
        vec3 rough=texture2D(noiseMap,vec2(.27*phase.x+phase.z,age*1.31)).rgb;
        vec3 foam=texture2D(noiseMap,vec2(.41*phase.x,age*2.48)+phase.z+rough.gb*.093).rgb;
        float edge=abs(phase.x*2.-1.)+.29*(foam.b-.5);
        float strand=(1.-smoothstep(.38,1.,edge))*smoothstep(.0,.23,phase.y);
        float plunge=smoothstep(.34,.98,phase.y);
        float tension=rough.g*.46+foam.g*.58+.31*foam.b-.18*phase.z;
        float holes=smoothstep(.292,.783,tension-.17*plunge);
        vec3 tint=mix(vec3(.21,.464,.519),vec3(1.11,1.18,1.16),foam.g*.68+plunge*.43);
        float contact=1.-smoothstep(.931,.996,phase.y+.059*(foam.b-.5));
        gl_FragColor=vec4(tint,.84*strand*holes*visibility*contact);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.name='flying-rills';mesh.renderOrder=2;
  return mesh;
}
