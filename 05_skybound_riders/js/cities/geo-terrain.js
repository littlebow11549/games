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
uniform sampler2D cover;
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
  asphalt*=.47+.34*detail;
  float road=smoothstep(.615,.788,map.r);
  asphalt=mix(asphalt,vec3(.058,.065,.079),road*.79);
  vec3 c=mix(green,asphalt,smoothstep(.4,.57,map.r));
  c*=1.-.79*map.g;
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
  const cover=field.atlas(quality),snapped=new T.Vector2();
  const material=mat.shader('Taipei · surveyed land classes',vertex,fragment,{
    uniforms:{relief:{value:relief},cover:{value:cover},snapped:{value:snapped}}});
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('joint',new T.Float32BufferAttribute(joints,2));
  g.setIndex(indices);
  const mesh=new T.Mesh(g,material);
  mesh.name='Taipei basin · continuous terrain';mesh.frustumCulled=false;
  root.add(mesh);
  return {
    update(x,z){snapped.set(Math.round(x/128)*128,Math.round(z/128)*128);},
    dispose(){relief.dispose();cover.dispose();}
  };
}
