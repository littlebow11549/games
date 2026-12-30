import * as T from '../../vendor/three/three.module.js';
import {block} from './profiles.js?v=r54-world';
import {globals, finish} from './materials.js?v=r54-world';

const pitch = 64, size = 545, half = (size-1)/2;
const clamp = (a,lo,hi)=> Math.min(hi,Math.max(lo,a));

// Gameplay and the visible central mesh share the same triangle split and samples.
export function heightField(shape) {
  const cache = new Float32Array(size*size);
  cache.fill(NaN);
  function sample(i,j) {
    i = clamp(i,0,size-1);
    j = clamp(j,0,size-1);
    const k = i+j*size;
    const v = cache[k];
    if (!Number.isNaN(v)) return v;
    cache[k] = shape((i-half)*pitch, (j-half)*pitch);
    return cache[k];
  }
  function heightAt(x,z) {
    const u = x/pitch+half, v = z/pitch+half;
    const i = Math.floor(u), j = Math.floor(v);
    const a = u-i, b = v-j;
    const tl = sample(i,j), br = sample(i+1,j+1);
    if (a>b) return tl*(1-a) + sample(i+1,j)*(a-b) + br*b;
    return tl*(1-b) + sample(i,j+1)*(b-a) + br*a;
  }
  return {heightAt,sample};
}

const groundVert = /* glsl */`
#include <fog_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec3 world, vNormal;
void main(){
  world = position;
  vNormal = normal;
  vec4 mvPosition = modelViewMatrix*vec4(position,1.);
  gl_Position = projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
  #include <fog_vertex>
  #ifdef USE_FOG
    #ifdef TOKYO
      vFogDepth *= mix(1.03,.46,smoothstep(280.,1480.,world.y));
    #else
      #ifdef TAIPEI
        vFogDepth *= .77;
      #else
        vFogDepth *= 1.08+.45*smoothstep(60.,300.,world.y);
      #endif
    #endif
  #endif
}
`;

const groundFrag = /* glsl */`
#include <fog_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec3 world, vNormal;
uniform vec3 grass, field, rock;
uniform float block;
${globals}

float grain(vec2 uv){ return texture2D(panes,uv).a; }
float tone(vec2 p) {
  return grain(p*.000081)*.58 + grain(p*.00029)*.30 + grain(p*.0014)*.12;
}
float line(float d,float w,float aa) {
  return 1.-smoothstep(w-aa,w+aa,d);
}
void main(){
  #include <clipping_planes_fragment>
  vec3 p = world;
  vec3 n = normalize(vNormal);
  float a = tone(p.xz);
  float b = tone(p.xz*.25);
  float slope = 1.-n.y;
  float cliff = smoothstep(.04,.31,slope+.34*(a-.5));
  float low = (1.-smoothstep(6.,42.,p.y))*smoothstep(0.,4.95,p.y);
  float district = smoothstep(.36,.76,b*.73+a*.27);
  vec3 base = mix(grass,field, smoothstep(.31,.73,a*.39+.61*b));
  float canopy = grain(p.xz*.00061)*.35+grain(p.xz*.00034)*.65;
  base = mix(base,base*vec3(.43,.64,.55),smoothstep(.27,.61,canopy));
  base *= .45+.75*a+.27*b;
  base = mix(base,rock*(.54+b),cliff);
  #ifdef TOKYO
    float snow = smoothstep(982.,1270.,p.y+(a-.5)*660.+(b-.5)*310.-cliff*126.);
    vec3 basalt=mix(vec3(.068,.087,.182),vec3(.23,.27,.36),a);
    base = mix(base,basalt,smoothstep(206.,535.,p.y));
    base = mix(base, mix(vec3(.63,.72,.88),vec3(1.),a),snow);
  #endif

  #ifdef HOLLYWOOD
    float sand = 1.-smoothstep(-1.,5.4,p.y + a*.5);
    base = mix(base,vec3(.84,.57,.29)*(.73+a*.45),sand);
  #else
    base = mix(base,vec3(.36,.37,.33)*(b+.48),1.-smoothstep(0.,4.6,p.y));
  #endif

  // The same block pitch is used by the occupancy generator. Lane marks fade to
  // narrow amber/cool ribbons as the footprint grows beyond a pixel.
  vec2 q = abs(fract(p.xz/block+.5)-.5)*block;
  float d = min(q.x,q.y);
  float along = q.x<q.y ? p.z:p.x;
  float aa = max(.04,min(12.,fwidth(d))*.65);
  float urban = low;
  #ifdef TOKYO
    float park = 1.-smoothstep(365.,387.,max(abs(p.x-44.),abs(p.z-76.)));
    urban *= 1.-park;
  #endif
  #ifdef TAIPEI
    float park = 1.-smoothstep(193.,216.,max(abs(p.x-76.),abs(p.z-76.)));
    urban *= 1.-park;
  #endif
  #ifdef SHANGHAI
    float park = 1.-smoothstep(412.,550.,max(abs(p.x-25.)*.79,abs(p.z-162.)));
    urban *= 1.-park;
  #endif
  float road = line(d,8.2,aa)*urban;
  float curb = line(d,11.4,aa)*urban;
  float paved = (1.-.76*district)*urban;
  base = mix(base, vec3(.146,.137,.142)*(.76+a*.38),paved*.87);
  base = mix(base,vec3(.23,.26,.28)*(.6+.7*a), curb);
  base = mix(base,vec3(.048,.051,.064)*(.83+.31*b),road);
  float divider = line(d,.20,aa)*max(.08,1.-aa*.36);
  float stripe = line(abs(d-4.),.15,aa)*.84*step(.48,fract(along*.083));
  float edge = line(abs(d-7.75),.17,aa);
  float paint = max(edge,stripe)*(1.-smoothstep(.6,2.,aa))*road;
  base += (.32*paint + vec3(.6,.32,.111)*divider*road) * smoothstep(8.,12.,max(q.x,q.y));
  #ifdef TOKYO
    vec2 loop = (p.xz+vec2(37.,-57.))*vec2(1.3,.86);
    float promenade = line(abs(length(loop)-223.-34.*sin(p.z*.018)),6.,aa);
    float walk = max(promenade,line(abs(p.x+190.),9.,aa));
    float path = max(walk,line(abs(p.x),8.,aa));
    vec3 lawn = mix(vec3(.032,.088,.051),vec3(.147,.26,.095),smoothstep(.26,.73,a));
    vec2 paving = abs(fract(p.xz*.74)-.5);
    float seam = smoothstep(.42,.48,max(paving.x,paving.y))*(1.-smoothstep(.29,.57,aa));
    vec3 granite = vec3(.62,.49,.405)*(.74+a*.38-.21*seam);
    float gravel = line(abs(p.x+190.),13.,aa);
    lawn = mix(lawn,vec3(.41,.28,.18)*(.62+canopy*.59),gravel);
    vec3 garden = mix(lawn,granite,path);
    float petals = smoothstep(.63,.99,grain(p.xz*.036))*(.2+.8*canopy);
    garden += vec3(.75,.32,.37)*petals;
    vec2 promenadeShadow=vec2(p.x+91.-53.*sin((p.z-56.)*.0126),p.z);
    float elevated = line(abs(promenadeShadow.x+7.),14.,aa+3.);
    float structure = line(abs(p.x-76.+.74*(p.z-76.)),14.,aa+6.);
    structure *= smoothstep(-36.,132.,p.z);
    garden *= 1.-.44*max(elevated,structure);
    float pool = 1.-smoothstep(47.,51.,length((p.xz-vec2(221.,-125.))*vec2(.6,1.))+7.*sin(p.x*.067));
    garden=mix(garden,vec3(.073,.29,.31)*(.69+grain(p.xz*.0011)*.52),pool);
    base = mix(base,garden,park);
  #endif
  #ifdef TAIPEI
    float promenade = line(abs(length(p.xz-vec2(76.))-148.),8.,aa);
    float path = max(promenade,line(min(abs(p.x),abs(p.z)),6.,aa));
    base = mix(base,mix(grass*(a+.21),vec3(.44,.42,.35),path),park);
  #endif
  #ifdef SHANGHAI
    float promenade = line(abs(length(p.xz-vec2(44.,123.))-219.),8.5,aa);
    base = mix(base,mix(grass*(a+.23),vec3(.56,.56,.5),promenade),park*low);
  #endif
  #ifdef HOLLYWOOD
    float canyon = 1.-smoothstep(210.,510.,p.y);
    float trail = line(abs(p.z+118.-74.*sin(p.x*.0064)+39.*sin(p.x*.003)),4.4,aa);
    base=mix(base,rock*.69,trail*canyon);
    float bend = 7.+38.*sin(p.x*.008)-12.*sin(p.x*.019);
    float drive = abs(p.z-bend);
    float terrace = smoothstep(-310.,-175.,p.x)*(1.-smoothstep(640.,811.,p.x));
    base=mix(base,vec3(.091,.076,.091),line(drive,6.2,aa)*terrace);
    base+=vec3(.83,.37,.04)*line(drive,.23,aa)*terrace;
    base+=vec3(.32,.18,.07)*line(abs(drive-5.8),.17,aa)*terrace;
  #endif
  vec3 col = base*incident(n);
  #ifdef HOLLYWOOD
    float hills = smoothstep(14.,88.,p.y);
    float brush = smoothstep(.48,.88,b*.51+canopy*.49);
    // Dry chaparral collects along contours, not square parcels. Broad
    // gold streaks follow the exposed slopes; gullies retain blue skylight.
    float direct=smoothstep(-.13,.57,dot(n,sun)+.22*(b-.5));
    float scrub=smoothstep(.44,.64,canopy*.52+b*.33+a*.15)*hills;
    vec3 oak=mix(vec3(.046,.055,.04),vec3(.218,.18,.063),direct);
    vec3 shale=mix(vec3(.093,.065,.061),vec3(.51,.193,.043),direct);
    col=mix(col,shale*(.34+.69*a+.21*b),hills*(.34+.29*brush));
    col=mix(col,oak*(.38+.73*a+.27*canopy),.89*scrub);
    col+=vec3(.039,.032,.057)*hills+vec3(.26,.095,.024)*direct*hills*(1.-.74*scrub);
    // Cut driveways and garden hedging in the flat residential plots.
    vec2 parcel=p.xz/vec2(38.,50.67);
    float yard=grain((floor(parcel)+.5)/512.);
    vec2 plot=abs(fract(parcel)-.5)*vec2(38.,50.67);
    float lawn=smoothstep(.32,.62,b*.42+a*.18+yard*.4);
    float access=(1.-smoothstep(1.37,2.15+aa,abs(plot.x-11.4)))*smoothstep(12.,21.,plot.y);
    float hedge=line(min(plot.x,plot.y),1.1,aa)*smoothstep(.49,.69,canopy);
    float backyard=urban*(1.-curb);
    col+=vec3(.039,.038,.033)*urban*(1.-.68*road);
    col=mix(col,vec3(.064,.104,.051)*(.38+.84*canopy),backyard*(.55*lawn+.23*hedge));
    col+=vec3(.049,.037,.031)*backyard*access*step(.7,yard);
    col+=vec3(.48,.22,.068)*road*line(abs(d-7.3),1.2,aa)*(.19+.4*a);
    float crosswalk=line(abs(max(q.x,q.y)-10.),1.9,aa)*road*line(abs(fract(d/1.6)-.5),.2,aa*.23);
    col+=vec3(.13,.113,.098)*crosswalk;
    // A staggered row of amber lamps on the sidewalk.
    float lightPool=length(vec2(d-9.4,32.*(fract(along/32.)-.5)));
    col+=vec3(.171,.061,.023)*(1.-smoothstep(.24,8.4,lightPool))*urban*(.14+.83*canopy);
    col=mix(col,vec3(.46,.212,.155),smoothstep(310.,2360.,length(cameraPosition-p))*.26);
  #endif
  #ifdef TAIPEI
    float hill = smoothstep(26.,203.,p.y);
    vec3 silhouette = vec3(.012,.032,.072)*(.37+.56*b+.28*dot(n,sun));
    float mist = pow(1.-smoothstep(56.,252.,abs(p.y-157.+93.*b)),4.);
    col = mix(col, silhouette+vec3(.036,.058,.089)*mist*b,hill);
    float towns = smoothstep(.84,.98,grain(p.xz*.000194))*smoothstep(.53,.65,b);
    col += vec3(.56,.21,.036)*towns*hill*(1.-smoothstep(164.,380.,p.y));
  #endif
  #ifdef SHANGHAI
    vec2 levee=p.xz-vec2(27.,130.);
    float plaza=1.-smoothstep(80.,378.,length(levee));
    vec2 grid=abs(fract((levee*mat2(.86,.51,-.51,.86))/31.)-.5);
    float inlay=line(min(grid.x,grid.y)*31.,.57,aa);
    float pool=length(vec2(d-9.4,32.*(fract(along/32.)-.5)));
    float blocks=1.-smoothstep(.2,.82,canopy);
    col+=vec3(.018,.024,.074)*(.28+.74*a)*urban;
    col+=vec3(.163,.084,.171)*plaza*(.09+inlay*.49);
    col+=vec3(.024,.042,.093)*smoothstep(0.,4.,p.y)*(.24+.42*a);
    col*=1.-.49*blocks;
    // The public river walk continues behind the line of street lamps.
    float huangpuX=791.-265.*sin(p.x*.00143)+330.*sin(p.x*.00056+.28)-188.*sin(p.x*.00178-.65);
    float quay=abs(p.z-(huangpuX-394.));
    col+=vec3(.147,.071,.023)*line(quay,8.,aa);
    col+=vec3(.65,.258,.075)*(1.-smoothstep(.5,16.,pool))*smoothstep(0.,5.,p.y);
  #endif
  #ifdef TOKYO
    float haze = smoothstep(18.,118.,p.y)*(1.-smoothstep(440.,865.,p.y+b*142.));
    col = mix(col, vec3(.33,.38,.64), haze*(.67+.31*b));
    col += snow*vec3(.26,.31,.51);
  #endif
  vec3 headlights = mix(vec3(.90,.24,.065),vec3(1.,.79,.48),step(0.,sin(along*.27)));
  float traffic = pow(max(0.,sin(along*.33+clock*2.4)),8.)*.8+.12;
  col += headlights * traffic * line(abs(d-5.9),.93,aa)*road*night*night*.43;
  gl_FragColor = vec4(col,1.);
  ${finish}
}
`;

// Concentric grids share their outer even vertices with the next ring. Odd
// perimeter vertices collapse to that edge, leaving no T-junctions at coastlines.
export function terrain({profile, quality, field, mat, root, yieldIfBusy}) {
  const width = {high:80,medium:64,low:48}[quality];
  const levels = 4;
  const stride = width+1;
  const count = stride*stride*levels;
  const positions = new Float32Array(count*3), normals = new Float32Array(count*3);
  const deltas = new Int16Array(count*2), indices = [];
  let k = 0;
  for(let level=0;level<levels;level++) {
    const skip = 1<<level;
    for(let j=-width/2;j<=width/2;j++) {
      for(let i=-width/2;i<=width/2;i++,k++) {
        const edgeI = Math.abs(i)===width/2, edgeJ = Math.abs(j)===width/2;
        deltas[k*2] = skip * (edgeJ ? i & ~1 : i);
        deltas[k*2+1] = skip * (edgeI ? j & ~1 : j);
        if(i===width/2||j===width/2) continue;
        if(level && Math.max(Math.abs(i+.5),Math.abs(j+.5)) < width/4) continue;
        indices.push(k,k+stride,k+stride+1,k,k+stride+1,k+1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('normal',new T.BufferAttribute(normals,3).setUsage(T.DynamicDrawUsage));
  geo.setIndex(indices);
  const material = mat.shader('valley floor',groundVert,groundFrag,{
    clipping:true,
    uniforms:{
      block:{value:block}, grass:{value:new T.Color(profile.grass)},
      field:{value:new T.Color(profile.field)}, rock:{value:new T.Color(profile.rock)}
    }
  });
  const mesh = new T.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.name = 'Shore, roads and mountain relief';
  root.add(mesh);
  // Assemble the next grid over several frames. The old centre remains valid
  // while the player flies inside the fine inner ring. Swap both attributes
  // together so visible heights and lighting can never belong to different tiles.
  const nextPos=new Float32Array(positions.length),nextNormals=new Float32Array(normals.length);
  const snap=1<<(levels-1);
  const origin=v=>Math.round(v/(pitch*snap))*snap;
  let cx,cz,u0,v0,cursor=count;
  const h=field.sample;
  function start(u,v) {
    u0=u; v0=v; cursor=0;
  }
  function fill(length) {
    const end=Math.min(count,cursor+length);
    for(let i=cursor;i<end;i++){
      const j=i*3;
      const u=u0+deltas[2*i]+half, v=v0+deltas[2*i+1]+half;
      nextPos[j]=(u-half)*pitch;
      nextPos[j+1]=h(u,v);
      nextPos[j+2]=(v-half)*pitch;
      nextNormals[j]=(h(u-1,v)-h(u+1,v))/(2*pitch);
      nextNormals[j+1]=1;
      nextNormals[j+2]=(h(u,v-1)-h(u,v+1))/(2*pitch);
    }
    cursor=end;
    if(end<count)return;
    positions.set(nextPos);
    normals.set(nextNormals);
    geo.attributes.position.needsUpdate=true;
    geo.attributes.normal.needsUpdate=true;
    cx=u0;cz=v0;
  }
  async function prime({x,z}) {
    start(origin(x),origin(z));
    while(cursor<count){
      fill(1280);
      await yieldIfBusy();
    }
  }
  function update(x,z) {
    const u=origin(x),v=origin(z);
    if (Math.max(Math.abs(u-cx),Math.abs(v-cz))>snap) {
      start(u,v);
      fill(count);
    } else {
      if(cursor===count && (u!==cx || v!==cz)) start(u,v);
      if(cursor<count)fill(1280);
    }
  }
  return {prime,update};
}
