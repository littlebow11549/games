// EW-AUDIT.3.6 | actor-only, linear light before Three's output conversion.
// The source UVs, skin weights, shadow casters and authored animation stay intact.
import { useBattleFoe } from './rig-policy.js';
import { embroider } from './hero-detail.js';
import * as T from 'three';
export const filmOn=typeof location!=='undefined' && new URLSearchParams(location.search).get('look')==='film';
const lined=new WeakSet(),prepared=new WeakSet(), coated=new WeakSet();

// Share the rest normal at split UVs, then relax over one ring. Reject
// opposite faces (thin feathers, coat linings) and keep hard armour creases.
function soften(g) {
  if(prepared.has(g))return;
  const {position:p,normal:n}=g.attributes, ix=g.index?.array;
  if(!n||!ix)return;
  prepared.add(g);
  const count=n.count, sum=new Float32Array(count*3), weight=new Float32Array(count);
  const seams=new Map(),v=new T.Vector3();
  function add(a,b,strength) {
    const d=n.getX(a)*n.getX(b)+n.getY(a)*n.getY(b)+n.getZ(a)*n.getZ(b);
    if(d<.32)return;
    const w=strength*Math.min(1,(d-.32)*2.6);
    sum[3*a]+=n.getX(b)*w;sum[3*a+1]+=n.getY(b)*w;sum[3*a+2]+=n.getZ(b)*w;
    weight[a]+=w;
  }
  for(let i=0;i<count;i++){
    const key=Math.round(p.getX(i)*1e5)+','+Math.round(p.getY(i)*1e5)+','+Math.round(p.getZ(i)*1e5);
    const other=seams.get(key);
    if(other===undefined)seams.set(key,i);
    else {add(i,other,8);add(other,i,8)}
  }
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    add(a,b,1);add(a,c,1);add(b,a,1);add(b,c,1);add(c,a,1);add(c,b,1);
  }
  for(let i=0;i<count;i++){
    const w=weight[i]*.45+1;
    v.fromBufferAttribute(n,i).multiplyScalar(w);
    v.set(v.x+sum[3*i],v.y+sum[3*i+1],v.z+sum[3*i+2]).normalize().toArray(sum,i*3);
  }
  g.setAttribute('ewNormal',new T.BufferAttribute(sum,3));
}

// Only the foreground party gets a second draw. Reuse the same skin,
// expand in view space and cap the stroke at close inspection distance.
const stroke=new T.ShaderMaterial({
  side:T.BackSide,
  vertexShader:`
    #include <common>
    #include <skinning_pars_vertex>
    attribute vec3 ewNormal;
    varying float ewSlope;
    void main(){
      vec3 objectNormal=ewNormal;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      vec3 n=normalize(normalMatrix*objectNormal);
      gl_Position.xy+=vec2(projectionMatrix[0][0],projectionMatrix[1][1])*n.xy*min(.014,.00165*gl_Position.w);
      ewSlope=abs(dot(n,normalize(mvPosition.xyz)));
      // Push behind double-sided ribbons by a view-space distance.
      gl_Position.z+=abs(projectionMatrix[3][2])*.042/max(.1,gl_Position.w);
    }`,
  fragmentShader:`
    varying float ewSlope;
    void main(){
      if(ewSlope>.48)discard;
      gl_FragColor=vec4(.009,.005,.017,1.);
      #include <colorspace_fragment>
    }`
});
function outline(body){
  const line=new T.SkinnedMesh(body.geometry,stroke);
  line.name='EW_Ink';
  line.bindMode=body.bindMode;
  line.bind(body.skeleton,body.bindMatrix);
  line.frustumCulled=false;
  body.add(line);
  lined.add(body);
}

// EW-AUDIT.3.10. Two bytes per vertex. Use the existing weights rather than
// height bands: hands cross a coat, the face and the floor during attacks.
// The packed map is shared by each instance of the same tailored body.
function portraitMask(body) {
  const g=body.geometry, {skinIndex:j,skinWeight:w}=g.attributes;
  if(!body.isSkinnedMesh || !j || !w || !body.skeleton)return false;
  if(g.attributes.ewPortrait)return true;
  const regions=body.skeleton.bones.map(({name})=>
    /Head(?:Top_End)?$/i.test(name)?1:/Hand/i.test(name)?2:0);
  if(!regions.includes(1)||!regions.includes(2))return false;
  const data=new Uint8Array(j.count*2);
  for(let i=0;i<j.count;i++){
    let head=0,hand=0;
    for(let k=0;k<4;k++){
      const region=regions[j.getComponent(i,k)];
      if(region===1)head+=w.getComponent(i,k);
      if(region===2)hand+=w.getComponent(i,k);
    }
    data[i*2]=Math.round(Math.min(1,head)*255);
    data[i*2+1]=Math.round(Math.min(1,hand)*255);
  }
  g.setAttribute('ewPortrait',new T.BufferAttribute(data,2,true));
  return true;
}

// Preserve the GLB's painted lines, including the dark irises, lashes,
// knuckles and glove seams. The two radii come from the actor's own atlas.
// Reconstruct local contrast in luminance only. Clamp both sides so a bright
// edge cannot bleach its neighbour or tint a neutral glove. Fade at distance.
const portraitMap=`
  vec2 zones=smoothstep(vec2(.05),vec2(.84),ewZones);
  float subject=max(zones.x,zones.y);
  float contact=smoothstep(.02,.32,ewFold);
  vec3 luma=vec3(.27,.58,.15);
  float original=dot(baseSample.rgb,luma);
  float grain=dot(broad,luma);
  vec2 footprint=fwidth(vMapUv)*vec2(textureSize(map,0));
  float closeUp=1.-smoothstep(3.,15.,max(footprint.x,footprint.y));
  float roundness=smoothstep(.01,.15,baseSample.r-baseSample.g)
    *smoothstep(-.03,.06,baseSample.g-baseSample.b)
    *smoothstep(.07,.31,baseSample.b);
  float skinZone=subject*roundness;
  // Texture LOD 1 is a real neighbourhood even at extreme magnification.
  float middle=dot(textureLod(map,vMapUv,1.).rgb,luma);
  float contrast=clamp((original-grain)*.58+(original-middle)*.34*closeUp,
                       -.29*original,.17*original);
  vec3 linework=baseSample.rgb*(1.+contrast/max(.015,original));
  linework*=1.-contact*mix(.31,.13,roundness);
  baseDye=mix(baseDye,linework,subject);
  diffuseColor*=vec4(baseDye,baseSample.a);
`;

// Keep skin and leather out of the gold and embroidery responses. A broad
// penumbra wraps around fingers and cheeks without moving art landmarks.
const portraitLight=`
  float softKey=smoothstep(-.25,.61,slope);
  vec3 warmFill=mix(vec3(.52,.43,.53),vec3(1.12,1.06,1.025),softKey);
  vec3 porcelain=pigment*warmFill+.075*totalDiffuse+.055*totalSpecular;
  porcelain+=vec3(.035,.021,.012)*smoothstep(.84,.995,glint);
  porcelain+=rim*light*.13;
  // Only skin gets the soft response. Retain dark linework in backlight.
  float dark=subject*(1.-smoothstep(.012,.13,original));
  canvas=mix(canvas,porcelain,skinZone*.91);
  canvas=mix(canvas,canvas*.60+pigment*.40,dark);
`;

// AR-112 uses the hide shader rather than embroidery. Keep the GLB dye and
// crew tints, suppressing canvas/plate etching on the head and the hands.
const npcMap=`
  vec2 zones=smoothstep(vec2(.05),vec2(.84),ewZones);
  float subject=max(zones.x,zones.y);
  vec3 luma=vec3(.27,.58,.15);
  float original=dot(diffuseColor.rgb,luma);
  float skinZone=subject*smoothstep(.012,.11,diffuseColor.r-diffuseColor.g)
    *smoothstep(-.047,.042,diffuseColor.g-diffuseColor.b)
    *smoothstep(.048,.23,diffuseColor.b);
  float middle=dot(textureLod(map,vMapUv,1.).rgb*diffuse,luma);
  vec2 footprint=fwidth(vMapUv)*vec2(textureSize(map,0));
  float closeUp=1.-smoothstep(3.,15.,max(footprint.x,footprint.y));
  float detail=clamp((original-middle)*.74*closeUp,-.22*original,.16*original);
  diffuseColor.rgb*=1.+subject*detail/max(.015,original);
  hideField*=1.-subject;
`;

function portraitFinish(s,npc){
  s.vertexShader='attribute vec2 ewPortrait; varying vec2 ewZones;\n'+s.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\newZones=ewPortrait;');
  s.fragmentShader='varying vec2 ewZones;\n'+s.fragmentShader;
  if(npc){
    s.fragmentShader=s.fragmentShader
      .replace('vec3 hideSource=',npcMap+'vec3 hideSource=')
      .replace('float groove=smoothstep','float groove=(1.-.57*skinZone)*smoothstep')
      .replace('float hideDepth=hideField.r+dot','float hideDepth=hideField.r+(1.-subject)*dot');
    return;
  }
  s.fragmentShader=s.fragmentShader
    .replace('diffuseColor*=vec4(baseDye,baseSample.a);',portraitMap)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\ncloth*=1.-subject;');
}

const paint=portrait=>`
  // Read broad planes for shadow grouping, fine detail only in highlights.
  vec3 N=normalize(mix(nonPerturbedNormal,normal,.19));
  vec3 V=normalize(vViewPosition);
  float facing=clamp(dot(N,V),0.,1.);
  vec3 key=normalize(vec3(-.55,.76,.56));
  float slope=dot(N,key);
  float width=.065+min(.20,fwidth(slope)*.6);
  float sun=smoothstep(.24-width,.24+width,slope);
  float sky=smoothstep(-.54,-.14,slope);
  vec3 pigment=diffuseColor.rgb;
  float value=dot(pigment,vec3(.27,.58,.15));
  float warm=smoothstep(.012,.18,pigment.r-pigment.b);
  float gold=warm*smoothstep(.04,.23,pigment.g-pigment.b)*(1.-smoothstep(.15,.44,pigment.b));
  float colour=max(pigment.r,max(pigment.g,pigment.b))-min(pigment.r,min(pigment.g,pigment.b));
  float accent=smoothstep(.04,.32,colour);
  float steel=max(metalnessFactor,gold*.82);
  vec3 dye=max(pigment*.48,mix(vec3(value),pigment,1.21));
  dye*=1.+.24*accent;
  vec3 shade=mix(vec3(.30,.28,.47),vec3(.55,.54,.74),sky);
  shade=mix(shade,vec3(1.09,1.01,.98),sun);
  vec3 canvas=dye*(shade*(.85+.19*slope)*ewStyle.x)+.13*totalDiffuse;
  canvas+=totalSpecular*.45;
  float glint=max(0.,dot(normalize(mix(N,normal,.46)),normalize(key+V)));
  canvas+=mix(vec3(.052,.048,.070),vec3(.78,.58,.27),steel)*smoothstep(.934,.972,glint);
  // Two narrow opposing rims, keyed to the camera for moving shots.
  float rim=(1.-smoothstep(.20,.54,facing))*smoothstep(-.26,.55,N.y);
  vec3 light=mix(vec3(1.,.54,.18),vec3(.19,.64,1.),smoothstep(-.18,.23,N.x));
  canvas+=rim*light*(.35+.58*accent);
  ${portrait?portraitLight:''}
  float ink=1.-smoothstep(.045,.206,facing);
  canvas=mix(canvas,vec3(.008,.005,.019),ink*.84);
  canvas+=ewTint*max(0.,ewCue-.24)*smoothstep(.42,.86,1.-facing);
  // Compress bright fabric without turning the mid-tones chalky.
  float peak=max(canvas.r,max(canvas.g,canvas.b));
  float high=max(0.,peak-.61);
  canvas*=(peak-high+.39*high/(.39+high))/max(.0001,peak);
  // Keep pearl and ivory luminous as they approach paper white.
  canvas=mix(canvas,sqrt(max(canvas,vec3(0.))),smoothstep(.42,.91,value)*${portrait?'mix(.68,.06,skinZone)':'.68'});
  outgoingLight=canvas+totalEmissiveRadiance*ewStyle.y;
  #include <opaque_fragment>`;

export function finishCast(root,role,edge,tint) {
  if(!filmOn)return;
  const lift=/^(enemy|mini|beast|pao|kui|di|zhuyan|guard)/.test(role)?1.26:.94;
  const people=/^(guard|miner|yanlie)$/.test(role)&&useBattleFoe();
  const bodies=[];
  root.traverse(o=>{
    if(!o.isMesh||!o.geometry.attributes.normal||!o.geometry.index)return;
    for(const m of [].concat(o.material)) {
      if(!m?.isMeshStandardMaterial||!m.map||coated.has(m)&&prepared.has(o.geometry))continue;
      soften(o.geometry);
      if(coated.has(m)||!prepared.has(o.geometry))continue;
      if(role!=='moon'&&edge&&o.isSkinnedMesh&&!lined.has(o)&&!m.transparent&&!m.alphaTest)bodies.push(o);
      coated.add(m);
      const old=m.onBeforeCompile,cache=m.customProgramCacheKey();
      const tailoring=o.geometry.userData.ewTailoring;
      const npc=people&&o.geometry.userData.beastCut;
      const portrait=(tailoring||npc)&&portraitMask(o);
      m.customProgramCacheKey=()=>cache+'|ew-film-1'+(tailoring?'|tailored':'')+(portrait?'|portrait':'');
      m.onBeforeCompile=function(s,renderer){
        old.call(this,s,renderer);
        s.uniforms.ewStyle={value:new T.Vector2(lift,this.emissiveMap===this.map && role.endsWith('.glb') ? .4 : 1)};
        s.uniforms.ewTint=tint||{value:new T.Color(0)};
        s.uniforms.ewCue=edge||{value:0};
        s.vertexShader='attribute vec3 ewNormal;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=ewNormal;');
        s.fragmentShader='uniform vec2 ewStyle; uniform vec3 ewTint; uniform float ewCue;\n'+s.fragmentShader
          .replace('#include <map_fragment>','diffuseColor*=texture2D(map,vMapUv,-.5);')
          .replace('#include <opaque_fragment>',paint(portrait));
        if(tailoring)embroider(s,tailoring);
        if(portrait)portraitFinish(s,npc);
      };
      m.needsUpdate=true;
    }
  });
  if(bodies.length)outline(bodies.sort((a,b)=>b.geometry.index.count-a.geometry.index.count)[0]);
}
