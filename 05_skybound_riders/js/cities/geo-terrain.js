import * as T from '../../vendor/three/three.module.js';
import {globals,finish} from './materials.js';

// A single moving mesh uses 32, 64, 128, 256 and 512 metre nested grids. At
// transitions the odd edge samples are constrained to the coarser segment.
const vertex=`
#include <fog_pars_vertex>
#include <clipping_planes_pars_vertex>
uniform sampler2D relief;
uniform vec2 snapped;
attribute vec2 joint;
varying vec3 vPos,grad;
float sampleH(vec2 p){
  return texture2D(relief,(p*(1./32.)+512.5)/1025.).r;
}
void main(){
  vec2 p=snapped+position.xz;
  float h=(sampleH(p+joint)+sampleH(p-joint))*.5;
  vPos=vec3(p.x,h,p.y);
  grad=normalize(vec3(sampleH(p-vec2(32,0))-sampleH(p+vec2(32,0)),64.,sampleH(p-vec2(0,32))-sampleH(p+vec2(0,32))));
  vec4 mvPosition=viewMatrix*vec4(vPos,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
  #include <fog_vertex>
  #ifdef USE_FOG
    vFogDepth*=mix(1.13,.77,smoothstep(110.,830.,vPos.y));
  #endif
}`;
const fragment=`
#include <fog_pars_fragment>
#include <clipping_planes_pars_fragment>
uniform sampler2D cover,skyline,streetDetail;
varying vec3 vPos,grad;
${globals}
float grain(vec2 v){return texture2D(panes,v).a;}
void main(){
  #include <clipping_planes_fragment>
  vec2 p=vPos.xz;
  float dist=length(cameraPosition-vPos);
  vec2 map=texture2D(cover,p/24576.+.5).rg;
  if(max(abs(p.x),abs(p.y))>12286.)map=vec2(.27,0.);
  if(map.r<.097&&vPos.y<36.)discard;
  vec3 normal=normalize(grad);
  float detail=grain(p*.00017)*.52+grain(p*.00065)*.31+grain(p*.00185)*.17;
  float forest=grain(p*.000034)*.57+grain(p*.000082)*.43;
  float towards=dot(normal,sun);
  vec3 tree=mix(vec3(.024,.063,.06),vec3(.10,.171,.128),forest);
  float crown=grain(p*.000084)*.31+grain(p*.000231)*.52+grain(p*.00076)*.17;
  tree*=.26+.33*detail+.38*normal.y+.46*crown;
  tree=mix(tree,vec3(.127,.199,.151)*(.635+.69*crown),smoothstep(.31,.64,crown)*.72);
  vec3 green=tree*(vec3(.52,.61,.77)+keyLight*1.59*max(0.,towards));
  green+=vec3(.028,.04,.079)*smoothstep(0.,760.,vPos.y);
  green+=vec3(.057,.039,.018)*smoothstep(.3,.63,towards+detail*.13);
  green*=.65+.47*smoothstep(.18,.8,detail);
  green+=vec3(.014,.014,.027)*smoothstep(40.,390.,vPos.y);
  vec3 asphalt=mix(vec3(.086,.111,.16),vec3(.136,.134,.148),forest);
  // Concrete expansion joints and darker tarmac patching disappear at altitude.
  float groundScale=length(fwidth(p));
  vec2 joint=abs(fract(p/4.5+.5)-.5)*4.5;
  float seam=1.-smoothstep(.025,.09+groundScale,min(joint.x,joint.y));
  asphalt*=(.56+.32*detail+.18*grain(p*.002))*(1.-.25*seam*(1.-smoothstep(.06,.55,groundScale)));
  green*=.78+.42*grain(p*.00145);
  float road=smoothstep(.615,.788,map.r);
  // Large empty paved areas use the varied stone slabs and planting
  // strips typical of Xinyi's pedestrian forecourts, never over the roads.
  vec2 paving=mat2(.998,-.065,.065,.998)*p;
  vec2 slab=abs(fract(paving/vec2(30.,24.)+.5)-.5)*vec2(30.,24.);
  float bands=1.-smoothstep(.48,.82+groundScale,min(slab.x,slab.y));
  float planters=1.-smoothstep(1.8,2.6+groundScale,max(slab.x,slab.y*.47));
  float clear=(1.-road)*(1.-smoothstep(.0,.12,map.g))*(1.-smoothstep(2.,12.,groundScale));
  asphalt*=1.+clear*(.16*bands+.13*grain(floor(paving/vec2(30.,24.))*.037));
  asphalt=mix(asphalt,green*.84,planters*clear*smoothstep(.38,.7,forest)*.66);
  asphalt=mix(asphalt,vec3(.058,.065,.079),road*.79);
  // OSM land use and pedestrian ways are stored as categorical pixels.
  // Read nearest neighbours; linear filtering would invent new classes.
  vec2 st=p/12288.+.5;
  float code=max(abs(p.x),abs(p.y))<6144.?floor(texture2D(streetDetail,st).r*255.+.5):0.;
  float distant=smoothstep(600.,4400.,dist);
  float trace=1.-smoothstep(3300.,6100.,dist);
  vec3 c=mix(green,asphalt,smoothstep(.4,.57,map.r)*(1.-smoothstep(54.,100.,vPos.y)));
  vec3 stone=vec3(.176,.169,.154)*(.62+.53*detail);
  if(code==40.)c=green;
  if(code==80.)c=mix(c,mix(vec3(.18,.10,.066),vec3(.044,.185,.128),step(.42,forest)),trace);
  if(code==100.){
    vec2 lot=fract(paving/vec2(2.65,13.));
    float stalls=step(.94,lot.x)*step(.28,abs(lot.y-.5));
    float parked=step(.20,lot.x)*step(lot.x,.84)*step(.30,abs(lot.y-.5));
    vec3 enamel=mix(vec3(.036,.055,.074),vec3(.28,.29,.31),grain(floor(paving/vec2(2.65,6.5))*.013));
    c=mix(c,mix(vec3(.052,.069,.083)+.32*stalls,enamel,parked),trace);
  }
  if(code==120.)c=mix(c,stone*(.59+.53*detail),distant);
  if(code==160.)c=mix(c,stone*(1.-.24*seam),trace*.84);
  if(code>=180.)c=mix(c,vec3(.048,.054,.064)*(.65+.4*detail),trace);
  if(code==200.)c+=vec3(.22,.092,.037)*(.28+.56*detail)*smoothstep(.51,.705,crown);
  // Soft atmospheric perspective for outlying neighbourhoods and hills.
  c+=vec3(.19,.081,.026)*smoothstep(.63,.81,map.r)*distant;
  c*=1.-.79*map.g;
  float shadow=smoothstep(vPos.y+1.,vPos.y+18.,texture2D(skyline,p/24576.+.5).r*510.);
  c*=1.-.38*shadow;
  c+=vec3(.81,.324,.099)*smoothstep(.659,.816,map.r)*(.02+.04*detail);
  float mist=smoothstep(790.,9300.,dist)*.22*(1.-smoothstep(400.,990.,vPos.y));
  c=mix(c,vec3(.221,.203,.239),mist);
  if(map.r<.126)c=vec3(.068,.131,.169);
  gl_FragColor=vec4(c,1.);
  ${finish}
}`;

export function mappedTerrain(ctx){
  const {root,field,mat,quality}=ctx;
  const n=quality==='low'?48:64,offset=n/2;
  const positions=[],indices=[],joints=[];
  for(let level=0;level<(quality==='low'?6:5);level++){
    const base=positions.length/3;
    const step=field.pitch<<level;
    for(let z=-offset;z<=offset;z++)for(let x=-offset;x<=offset;x++){
      positions.push(x*step,0,z*step);
      joints.push(Math.abs(z)===offset&&x%2?step:0,Math.abs(x)===offset&&z%2?step:0);
      if(z===offset||x===offset)continue;
      if(level>0&&Math.abs(x+.5)<offset/2&&Math.abs(z+.5)<offset/2)continue;
      const a=base+(z+offset)*(n+1)+x+offset;
      indices.push(a,a+n+1,a+n+2,a,a+n+2,a+1);
    }
  }
  const relief=new T.DataTexture(field.heights,field.side,field.side,T.RedFormat,T.FloatType);
  relief.needsUpdate=true;
  const streetDetail=new T.DataTexture(field.walks,4096,4096,T.RedFormat);
  streetDetail.needsUpdate=true;
  const cover=field.atlas(quality),snapped=new T.Vector2();
  const material=mat.shader('Taipei · surveyed land classes',vertex,fragment,{
    uniforms:{streetDetail:{value:streetDetail},relief:{value:relief},cover:{value:cover},snapped:{value:snapped}}});
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('joint',new T.Float32BufferAttribute(joints,2));
  g.setIndex(indices);
  const mesh=new T.Mesh(g,material);
  mesh.name='Taipei basin · continuous terrain';mesh.frustumCulled=false;
  root.add(mesh);
  return {
    update(x,z){snapped.set(Math.round(x/128)*128,Math.round(z/128)*128);},
    dispose(){streetDetail.dispose();relief.dispose();cover.dispose();}
  };
}
