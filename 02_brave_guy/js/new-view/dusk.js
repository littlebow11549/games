// Golden hour on open ground: foliage shade drifting across the walk, a low sun glancing off the paving, fallen
// leaves. Colours stay pale peach and cool violet, clear of the red and orange of the attack warnings.
import * as T from '../../vendor/three/three.module.min.js';

const HASH=`float dh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float dn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dh(i),dh(i+vec2(1.,0.)),f.x),mix(dh(i+vec2(0.,1.)),dh(i+1.),f.x),f.y);}`;

/** Adds the light to a floor material. `sun` is where the glint comes from, `from` where the shadows come from. */
export function duskFloor(material,o,time){
  if(!material?.isMeshStandardMaterial)return;
  const before=material.onBeforeCompile,key=material.customProgramCacheKey?.();
  const from=new T.Vector2(o.from[0],o.from[2]).normalize();
  material.onBeforeCompile=(s,r)=>{
    before?.call(material,s,r);
    Object.assign(s.uniforms,{duskSun:{value:new T.Vector3(...o.sun).normalize()},duskFrom:{value:from},duskWarm:{value:new T.Color(o.warm)},duskCool:{value:new T.Color(o.cool)},duskGlint:{value:new T.Color(o.glint).multiplyScalar(o.glintPower)},duskTime:time});
    s.vertexShader='varying vec3 duskAt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n duskAt=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=`varying vec3 duskAt;uniform vec3 duskSun,duskWarm,duskCool,duskGlint;uniform vec2 duskFrom;uniform float duskTime;\n${HASH}\n`+s.fragmentShader.replace('#include <opaque_fragment>',`
 { vec2 a=vec2(dot(duskAt.xz,duskFrom),dot(duskAt.xz,vec2(-duskFrom.y,duskFrom.x)));
  vec2 sway=vec2(sin(duskTime*.55+a.y*.4),cos(duskTime*.43+a.x*.3))*.07;
  float bough=dn(a*vec2(.10,.17)+3.7)*.65+dn(a*vec2(.23,.41)+8.1)*.35;
  float leaves=dn((a+sway)*vec2(.62,1.15))*.56+dn((a+sway*1.6)*vec2(1.4,2.6)+5.)*.30+dn((a+sway*2.)*vec2(3.2,5.6))*.14;
  float zone=${(o.canopy??1).toFixed(2)}*smoothstep(.52,.66,bough),shade=zone*smoothstep(.60,.44,leaves+(bough-.64)*-.6);
  // Seen at a grazing angle the leaf pattern would turn into stripes, so it melts into even shade far away.
  float away=smoothstep(12.,34.,distance(duskAt,cameraPosition));shade=mix(shade,zone*.42,away);
  outgoingLight*=mix(mix(vec3(1.),duskWarm*(1.+.35*zone*(1.-away)),.45+.55*zone),duskCool,shade);
  vec3 V=normalize(duskAt-cameraPosition);float worn=dn(duskAt.xz*vec2(1.3,2.6))*.55+dn(duskAt.xz*vec2(5.,11.))*.45;
  vec2 hv=normalize(V.xz),hs=normalize(duskSun.xz);float across=hv.x*hs.y-hv.y*hs.x,graze=pow(1.-max(-V.y,0.),${(o.graze??4).toFixed(1)});
  float lane=exp(-across*across*${(o.narrow??70).toFixed(1)})*step(0.,dot(hv,hs)),wide=exp(-across*across*7.)*step(0.,dot(hv,hs));${(o.lanes||[]).map(([at,w])=>`lane+=${w.toFixed(2)}*exp(-pow(across-(${at.toFixed(3)}),2.)*${(o.narrow??70).toFixed(1)});`).join('')}
  outgoingLight+=duskGlint*graze*(lane*mix(${o.stone?`smoothstep(.02,.16,dot(diffuseColor.rgb,vec3(.3,.59,.11)))*smoothstep(.18,.86,worn*.7+dn(duskAt.xz*vec2(2.2,1.3)+9.)*.35)`:'smoothstep(.42,.74,worn)'},.42,away)+wide*.16*mix(smoothstep(.35,.7,worn),.5,away))*(1.-shade*.75);
 }
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'dusk-floor|'+[o.graze,o.canopy,o.narrow,o.lanes,o.stone].join()+'|'+(key||'');material.needsUpdate=true;
}

/** A few curled yellow leaves on the walk, one draw call. */
export function fallenLeaves({root,keep,own,solid,rect,rng,count=70,tones=['#e8b64a','#d99a3c','#f0cc6a','#c98a46'],size=1}){
  const g=new T.BufferGeometry(),p=[],n=[],idx=[];
  const edge=[[-.5,0],[-.25,.16],[.08,.19],[.34,.09],[.52,0],[.34,-.09],[.08,-.19],[-.25,-.16]];
  p.push(0,.015,0);n.push(0,1,0);for(const [x,z] of edge){p.push(x,.03+.22*Math.abs(z)+.10*x*x,z);n.push(0,1,z*2);}
  for(let i=0;i<8;i++)idx.push(0,(i+1)%8+1,i+1);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(idx);g.computeVertexNormals();
  const m=keep(new T.MeshStandardMaterial({color:0xffffff,roughness:.8,side:T.DoubleSide})),at=[];
  for(let i=0;i<4000&&at.length<count;i++){
    const x=rect[0]+rng()*(rect[2]-rect[0]),z=rect[1]+rng()*(rect[3]-rect[1]);if(solid(x,z))continue;
    // They gather near the kerbs, where the wind leaves them.
    let near=false;for(let k=0;k<8;k++)near||=solid(x+Math.cos(k*.785)*2.2,z+Math.sin(k*.785)*2.2);if(!near&&rng()>.16)continue;at.push([x,z]);
  }
  const mesh=new T.InstancedMesh(keep(g),m,at.length),o=new T.Object3D(),tint=tones.map(c=>new T.Color(c));mesh.name='Fallen leaves';
  at.forEach(([x,z],i)=>{o.position.set(x,.02,z);o.rotation.set((rng()-.5)*.3,rng()*6.28,(rng()-.5)*.3);o.scale.setScalar((.26+rng()*.18)*size);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,tint[i%4]);});
  mesh.computeBoundingSphere();root.add(mesh);own.push(mesh);return mesh;
}
