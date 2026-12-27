// Preview V2 materials, attached to the original room meshes and existing V1 world-space shaders.
// The original terrain deck diffuse remains intact. Detail maps are original art textures, repeated
// as microstructure, not a projected picture of the scene.
import * as THREE from 'three';
import { surface, withTerrainRoom, ar107FormalTerrain } from './terrain-art.js';

export const ar107V2On=()=>typeof location!=='undefined'&&(new URLSearchParams(location.search).get('scene')==='ar107-v2'||ar107FormalTerrain());

export function detailTexture(keep,kind){
  const name={tower:'ar107-indigo',mine:'ar107-schist',forge:'ar107-iron'}[kind],fallback={tower:'thunder-jade',mine:'mine-schist',forge:'forge-plate'}[kind];
  const image=surface(name)||withTerrainRoom(ar107FormalTerrain(),()=>surface(fallback));
  if(!image)return null;
  const tex=keep(new THREE.CanvasTexture(image));tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;
  const pixels=image.getContext('2d').getImageData(0,0,image.width,image.height).data;let sum=0,sq=0,n=0;const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};for(let i=0;i<pixels.length;i+=4*19){const l=.2126*linear(pixels[i])+.7152*linear(pixels[i+1])+.0722*linear(pixels[i+2]);sum+=l;sq+=l*l;n++;}const mean=sum/n,sd=Math.sqrt(Math.max(.0001,sq/n-mean*mean));tex.userData.ar107Stats=[mean,Math.min(5,.21/Math.max(sd,.04))];return tex;
}

// Match reviewed preview steel in target room only; do not replace shared legacy materials.
export function legacySteelDetail(keep,kind){
  if(!ar107FormalTerrain()||!['mine','forge'].includes(kind))return null;
  const image=withTerrainRoom(true,()=>surface('forge-plate'));if(!image)return null;
  const c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(image,0,0,512,512,0,0,256,256);
  const t=keep(new THREE.CanvasTexture(c));t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}

const FRAG=[
'uniform sampler2D arV2Tex; uniform float arV2Has, arV2Mean, arV2InvDev; varying vec3 arV2Local;',
'float arV2Lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}',
'float arV2CloudSigil(vec2 p){vec2 a=vec2(abs(p.x)-.26,p.y+.055);float t=atan(a.y,a.x),r=length(a);float c=1.-smoothstep(.019,.042,abs(r-(.055+(t+3.141593)*.053)));float tail=1.-smoothstep(.024,.045,abs(p.y-.14*sin(p.x*2.8)));tail*=smoothstep(.33,.52,abs(p.x))*(1.-smoothstep(.91,1.06,abs(p.x)));return max(c,tail)*(1.-smoothstep(.44,.56,abs(p.y)))*(1.-smoothstep(.96,1.08,abs(p.x)));}',
'float arV2Fine(sampler2D tx,vec2 p){return texture2D(tx,p*.86).g*.63+texture2D(tx,p*2.4).b*.25+texture2D(tx,p*7.1).a*.12;}',
'vec3 arV2Triplanar(vec3 p,float scale){',
'  vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))));n=pow(n,vec3(3.));n/=max(n.x+n.y+n.z,.001);',
'  return texture2D(arV2Tex,p.zy*scale).rgb*n.x+texture2D(arV2Tex,p.xz*scale).rgb*n.y+texture2D(arV2Tex,p.xy*scale).rgb*n.z;',
'}',
'vec3 arV2Perturb(vec3 n,float h,float amp,vec3 viewPos){',
'  vec3 q0=dFdx(-viewPos),q1=dFdy(-viewPos);',
'  vec3 r1=cross(q1,n),r2=cross(n,q0);float det=dot(q0,r1);',
'  vec3 grad=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);',
'  return normalize(max(abs(det),.000001)*n-amp*grad);',
'}',
].join('\n');

// Preserve all actual macro lines and original texture features by extracting color contrast/saturation
// before adding the smaller scale triplanar surface. Normal perturbation is actual view-space relief.
const FINISH={
'tower-deck':[
'float arV2Copper=arDisk*(1.-arEmblem);',
'float arV2Cyan=smoothstep(.055,.24,arCol.b-arCol.r)*smoothstep(.11,.24,arCol.b+arCol.g);',
'float arV2Gold=smoothstep(.055,.17,arCol.r-arCol.b)*smoothstep(.13,.28,arCol.r);',
'float arV2Keep=clamp(max(arV2Cyan,arV2Gold),0.,1.);',
'vec3 arV2Stone=mix(arV2Base*vec3(.62,.69,.86),vec3(.028,.052,.10)*(.55+2.0*arV2L),.25);',
'arV2Stone*=mix(vec3(1.),vec3(.68,.69,.82),ar107NewDeck);arV2Stone*=clamp(.47+1.40*arV2L,.55,1.28);float arFiss=1.-smoothstep(.008,.025,abs(arV2Fine(ar107Noise,ar107Pos.xz*.27)-.54));arV2Stone*=1.-arFiss*.19;',
'vec3 arV2Bronze=arV2Base*vec3(1.05,.91,.72)*(.65+1.15*arV2L);',
'arV2Out=mix(mix(arV2Stone,arV2Base,arV2Keep*.94),arV2Bronze,arV2Copper*.95);',
'vec2 arV2Rel=ar107Pos.xz-ar107Drum;float arV2Rad=length(arV2Rel),arV2Phi=atan(arV2Rel.y,arV2Rel.x);float arV2D=mod(arV2Phi,1.570796)-.785398;',
'vec2 arV2Glyph=vec2(sin(arV2D)*arV2Rad*.72,(arV2Rad-ar107Scroll)*1.26);',
'float arV2Scroll=arV2CloudSigil(arV2Glyph);float arV2Edge=arV2CloudSigil(arV2Glyph+vec2(.015,-.028));',
'arV2Scroll*=1.-arV2Keep;arV2Out=mix(arV2Out,vec3(.25,.115,.031)*(.65+1.4*arV2L),arV2Scroll*.92);arV2Out+=max(0.,arV2Edge-arV2Scroll)*vec3(.10,.058,.014);',
'arV2Height=(arV2L-.4)*.8+arV2Scroll*.26;',
].join('\n'),
'tower-rock':'arV2Out=arV2Base*vec3(.91,1.05,1.32)*clamp(.42+2.55*arV2L,.54,1.65);',
'tower-steel':'arV2Out=arV2Base*vec3(1.05,1.12,1.25)*clamp(.50+2.5*arV2L,.60,1.65);',
'tower-brass':'arV2Out=arV2Base*vec3(1.40,1.16,.72)*(.68+1.5*arV2L)+vec3(.018,.009,.002);',
'tower-wood':'arV2Out=arV2Base*vec3(1.4,1.10,.80)*clamp(.54+2.15*arV2L,.62,1.65);',
'mine-deck':[
'float arV2Lines=smoothstep(.25,.52,arCol.r)*smoothstep(.15,.28,arCol.r-arCol.b);',
'float arV2Ore=smoothstep(.06,.22,arCol.b-arCol.g);',
'float arV2Luma=arV2Lum(arV2Base);vec3 arV2Dirt=mix(arV2Base,vec3(arV2Luma)*vec3(1.26,1.02,.93),.62);',
'arV2Dirt*=mix(vec3(1.),vec3(.92,.73,.55),ar107NewDeck);arV2Dirt*=clamp(.58+1.7*arV2L,.75,1.40);arV2Dirt+=vec3(.014,.014,.018)*arV2L;',
'arV2Out=mix(arV2Dirt,arV2Base,clamp(arV2Lines+arV2Ore,0.,1.));',
'arV2Height=(arV2L-.4)*.65;',
].join('\n'),
'mine-rock':[
'float arV2Layer=sin(ar107Pos.y*4.75+arV2Fine(ar107Noise,ar107Pos.xz*.28)*2.1+ar107Pos.x*.27)*.5+.5;',
'float arV2Strata=smoothstep(.10,.27,arV2Layer);',
'vec3 arV2Rock=mix(arV2Base*vec3(.93,.85,.85),vec3(.15,.095,.074)*(.55+1.6*arV2L),.54);',
'arV2Out=arV2Rock*clamp(.66+1.05*arV2L,.78,1.30)*(.89+.11*arV2Strata)+vec3(.034,.022,.014)*pow(arV2Layer,6.);',
'arV2Height=(arV2L-.4)*.85+arV2Layer*.08;',
].join('\n'),
'mine-steel':'arV2Out=arV2Base*vec3(1.42,1.26,.98)*clamp(.47+2.1*arV2L,.70,1.65);',
'mine-brass':'arV2Out=arV2Base*vec3(1.38,1.18,.85)*clamp(.63+1.6*arV2L,.7,1.5)+vec3(.023,.012,.005);',
'mine-wood':'arV2Out=arV2Base*vec3(1.22,1.05,.9)*(.75+arV2L);',
'forge-deck':[
'float arV2Line=smoothstep(.19,.5,arCol.r)*smoothstep(.12,.29,arCol.r-arCol.b);',
'vec3 arV2Iron=mix(arV2Base,vec3(arV2Lum(arV2Base))*vec3(.96,1.03,1.17),.61);',
'arV2Iron*=clamp(.48+1.40*arV2L,.64,1.24);arV2Iron+=vec3(.008,.009,.013);',
'arV2Out=mix(arV2Iron,arV2Base*vec3(1.3,1.15,.8),arV2Line);',
'arV2Height=(arV2L-.4)*.7;',
].join('\n'),
'forge-rock':'arV2Out=arV2Base*clamp(.46+2.25*arV2L,.55,1.55)*vec3(1.08,1.02,1.08);',
'forge-steel':[
'float arV2Orn=arRelief;',
'vec2 p=arMotif;float arV2Wide=arMask(p*.985+vec2(.022,-.022))*arVessel;',
'float arV2Bevel=arMask(p*.985+vec2(-.014,.025))*arVessel;',
'float arV2Rivets=arI(length(vec2(fract(arA*5.1)*2.-1.,(ar107Pos.y-2.12)*8.0)),.14)*arVessel;',
'vec3 arV2Iron=mix(arV2Base,vec3(.027,.024,.028),arVessel*.38)*clamp(.41+2.70*arV2L,.67,1.70);',
'vec3 arV2Bronze=vec3(.31,.135,.038)*(.60+1.56*arV2L);',
'arV2Out=mix(arV2Iron,arV2Bronze,max(arV2Orn,arV2Rivets));',
'arV2Out+=max(0.,arV2Wide-arV2Orn*.78)*vec3(.26,.12,.027);',
'arV2Out*=1.-.32*max(0.,arV2Bevel-arV2Orn*.68);',
'arV2Height=(arV2L-.4)*.65+arV2Orn*.65+arV2Rivets*.35;',
].join('\n'),
'forge-brass':'arV2Out=arV2Base*vec3(1.45,1.13,.72)*clamp(.54+2.2*arV2L,.72,1.67)+vec3(.018,.008,.002);',
'forge-pipe':'arV2Out=arV2Base*vec3(.88,.78,.65)*clamp(.49+2.65*arV2L,.70,1.55);arV2Height=arV2L*.65;',
};

export function enhanceV2(mat,kind,texture,legacy){
  if(!ar107V2On()||!mat||!FINISH[kind])return;
  const prev=mat.onBeforeCompile,cached=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>cached+'|AR107-v2-pbr-'+kind;
  mat.onBeforeCompile=shader=>{
    prev.call(mat,shader);
    shader.uniforms.arV2Tex={value:texture||shader.uniforms.ar107Noise.value};
    if(legacy&&mat.map&&kind.endsWith('steel')){
      shader.uniforms.arV2Legacy={value:legacy};shader.fragmentShader='uniform sampler2D arV2Legacy;\n'+shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n#ifdef USE_MAP\nvec3 arV2OriginalMap=texture2D(map,vMapUv).rgb;vec3 arV2ReviewedMap=texture2D(arV2Legacy,vMapUv).rgb;diffuseColor.rgb*=mix(vec3(1.),arV2ReviewedMap/max(arV2OriginalMap,vec3(.001)),ar107Mix);\n#endif');
    }
    shader.uniforms.arV2Has={value:texture?1:0};shader.uniforms.arV2Mean={value:texture?.userData.ar107Stats[0]??.4};shader.uniforms.arV2InvDev={value:texture?.userData.ar107Stats[1]??1};
    shader.vertexShader='varying vec3 arV2Local;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\narV2Local=position;');
    const scale=kind==='mine-rock'?'.075':kind.endsWith('deck')?'.34':kind.includes('steel')?'.65':'.82';
    const insertion=[
      'vec3 arV2Base=diffuseColor.rgb;',
      'vec3 arV2Sample=arV2Triplanar(ar107Pos,'+scale+');',
      'float arV2L=mix(arV2Fine(ar107Noise,ar107Pos.xz+ar107Pos.y*.52),clamp(.43+(arV2Lum(arV2Sample)-arV2Mean)*arV2InvDev,0.,1.),arV2Has);',
      'float arV2Height=arV2L-.4;vec3 arV2Out=arV2Base;',
      FINISH[kind],
      'vec3 arV2Chroma=clamp(arV2Sample/max(arV2Lum(arV2Sample),.035),vec3(.72),vec3(1.32));arV2Out*=mix(vec3(1.),arV2Chroma,arV2Has*.18);',
      'diffuseColor.rgb=mix(arV2Base,max(arV2Out,vec3(0.)),ar107Mix);',
    ].join('\n');
    shader.fragmentShader=FRAG+'\n'+shader.fragmentShader.replace('diffuseColor.rgb=mix(diffuseColor.rgb,max(arCol,vec3(0.)),ar107Mix);','diffuseColor.rgb=mix(diffuseColor.rgb,max(arCol,vec3(0.)),ar107Mix);\n'+insertion);
    const amp=kind.endsWith('deck')?'.083':kind==='mine-rock'?'.045':kind==='forge-steel'?'.13':'.090';
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=arV2Perturb(normal,arV2Height,ar107Mix*'+amp+',vViewPosition);');
    const rough=kind==='tower-deck'?'.58':kind==='forge-steel'?'.55':kind==='forge-brass'||kind==='tower-brass'?'.35':kind==='mine-deck'||kind==='mine-rock'?'.84':'.63';
    const metal=kind.includes('brass')?'.54':kind.includes('steel')||kind==='forge-pipe'?'.42':kind==='tower-deck'?'.27':kind==='forge-deck'?'.25':'.04';
    shader.fragmentShader=shader.fragmentShader.replace('roughnessFactor=mix(roughnessFactor,.86,ar107Mix);','');
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,clamp('+rough+'+(arV2L-.4)*.23,.23,.92),ar107Mix);');
    shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,'+metal+',ar107Mix);');
    if(kind==='tower-deck'){
      shader.fragmentShader=shader.fragmentShader.replace('totalEmissiveRadiance','totalEmissiveRadiance'); // no renaming; add after original PBR emissive chunk
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ar107Mix*arV2Cyan*vec3(.014,.13,.19)*(.75+.25*sin(ar107Time*.75+ar107Pos.z*.23));');
    }
    if(kind==='forge-steel')shader.fragmentShader=shader.fragmentShader.replace('totalEmissiveRadiance+=ar107Mix*arRelief*vec3(.075,.025,.005);','totalEmissiveRadiance+=ar107Mix*arRelief*vec3(.10,.042,.008);');
    if(kind==='forge-pipe'){
      const line='totalEmissiveRadiance=mix(totalEmissiveRadiance,mix(vec3(.19,.022,.003),vec3(1.28,.45,.045),arHeat)*(.73+.25*sin(ar107Time*2.+ar107Pos.x*.5))*(.72+.5*arGrain),ar107Mix);';
      const flow=[
        'vec2 arPipe=ar107Pos.xz*.87+vec2(ar107Pos.y*1.3,ar107Pos.y*.9);',
        'float arPipeW=arV2Fine(ar107Noise,arPipe*.83+vec2(ar107Time*.3,-ar107Time*.19));',
        'float arPipeN=arV2Fine(ar107Noise,arPipe*2.5+vec2(arPipeW*.85,ar107Time*.60));',
        'float arVein=pow(1.-abs(sin(7.*arPipeW+arPipeN*2.0)),2.8);',
        'float arPipeHot=smoothstep(.14,.75,arPipeN+arVein*.36);',
        'vec3 arPipeCol=mix(vec3(.23,.022,.002),vec3(1.18,.17,.009),arPipeHot);',
        'arPipeCol=mix(arPipeCol,vec3(1.65,.48,.05),pow(arPipeHot,4.)*.75);',
        'float arCollar=1.-smoothstep(.065,.13,abs(fract(arV2Local.x*4.)-.50));',
        'float arEdge=smoothstep(.08,.28,abs(arV2Local.y));',
        'arPipeCol*=1.-.94*arCollar;arPipeCol*=.68+.32*(1.-arEdge);',
        'totalEmissiveRadiance=mix(totalEmissiveRadiance,arPipeCol,ar107Mix);',
      ].join('\n');
      shader.fragmentShader=shader.fragmentShader.replace(line,flow);
    }
  };
  mat.needsUpdate=true;
}

/** Multi-scale evolving cloud field on existing world-space sky mesh: lit crests, dark cloud
 * hollows, two drifting layers and fine forked flashes. No screen image or 2D backdrop. */
export function v2CloudShader(m){
  const src=[
    'float v2N(vec2 q){return texture2D(noise,q).r*.62+texture2D(noise,q*2.07+.43).g*.26+texture2D(noise,q*4.32-.27).b*.12;}',
    'float v2Cloud(vec2 p){vec2 d=vec2(v2N(p*.51+time*.003),v2N(p*.43-time*.004));return v2N(p+d*.30+vec2(time*.006,-time*.003));}',
  ].join('\n');
  const anchor='c=mix(c,arCloud,ar107Mix);gl_FragColor=vec4(c,1.);';
  m.fragmentShader=m.fragmentShader.replace('uniform vec2 eye;','uniform vec2 eye;\n'+src).replace(anchor,[
    'vec2 vP=at.xz*.023;',
    'float vA=v2Cloud(vP);float vB=v2Cloud(vP+vec2(-.022,.034));',
    'float vC=v2Cloud(vP*1.8+vec2(.26,-.13));',
    'float vM=smoothstep(.28,.70,vA);float vR=clamp((vA-vB)*8.+.48,0.,1.);',
    'vec3 vCol=mix(vec3(.008,.012,.048),vec3(.095,.074,.23),vM);',
    'vCol=mix(vCol,vec3(.32,.25,.60),pow(vM*vR,1.2));',
    'vCol+=vec3(.16,.13,.34)*pow(vM*vR,2.0)+vec3(.045,.037,.10)*smoothstep(.42,.74,vC);',
    'float vBolt=pow(smoothstep(.70,.94,vC),8.);vCol+=vec3(.33,.29,.73)*vBolt*flash*1.2;',
    'c=mix(c,vCol,ar107Mix);gl_FragColor=vec4(c,1.);'
  ].join('\n'));
  m.needsUpdate=true;
}

/** Rich high-frequency churning hot liquid in the same 24-segment crucible top. */
export function v2Molten(material){
  material.fragmentShader=[
   'varying vec3 at;uniform sampler2D arNoise;uniform float time;uniform vec2 center;',
   'float n(vec2 p){return texture2D(arNoise,p).r;}',
   'float f(vec2 p){return n(p)*.51+n(p*2.17+.23)*.27+texture2D(arNoise,p*4.02-.4).g*.14+texture2D(arNoise,p*8.31).b*.08;}',
   'mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}',
   'void main(){vec2 q=(at.xz-center)/5.7;float r=length(q),a=atan(q.y,q.x);',
   'vec2 p=rot(3.1*r-time*.42)*q*1.08;float d=f(p*.72+vec2(time*.012,-time*.018));',
   'vec2 adv=vec2(f(p*1.7+.36),f(p*1.5-.62));p+=adv*.34;',
   'float b=f(p*1.35+vec2(time*.018,.0));float c=f(p*3.2-b*.83);',
   'float whirl=sin(a*3.0+r*17.5+d*8.0-time*.70)*.5+.5;',
   'float line=pow(1.-abs(sin(b*19.0+c*2.6+whirl*1.8)),3.6);',
   'float turbulence=clamp(.53*b+.27*c+.20*whirl,0.,1.);',
   'float fire=smoothstep(.27,.70,turbulence+line*.22);',
   'float edge=1.-smoothstep(.86,1.05,r);',
   'vec3 col=mix(vec3(.28,.016,.001),vec3(1.25,.16,.002),fire);',
   'col=mix(col,vec3(1.55,.56,.02),pow(fire,1.8));',
   'col+=vec3(1.1,.75,.21)*line*pow(fire,1.6);',
   'col+=vec3(.38,.14,.006)*(1.-edge);col+=vec3(.20,.05,.001)*exp(-r*r*5.);',
   'gl_FragColor=vec4(col,1.);','#include <colorspace_fragment>','}',
  ].join('\n');material.needsUpdate=true;
}


// Two low-density depth-tested cloud sheets below the deck, at real world-space heights, so the
// far architecture base sinks into cloud rather than sitting in front of an opaque sky texture.
export function v2Mist(keep,clock,noise,center,state){
  const group=new THREE.Group();group.name='AR107_FarCloudLayers';
  const geom=keep(new THREE.PlaneGeometry(115,92).rotateX(-Math.PI/2));
  for(const [y,alpha,off] of [[-13.0,.62,0.13],[-9.6,.44,.61]]){
    const material=keep(new THREE.ShaderMaterial({uniforms:{time:clock.time,noise:{value:noise},enabled:state,alpha:{value:alpha},offset:{value:off}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:'varying vec3 p;varying vec2 q;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:['varying vec3 p;varying vec2 q;uniform sampler2D noise;uniform float time,enabled,alpha,offset;',
      'float n(vec2 v){return texture2D(noise,v).r*.66+texture2D(noise,v*2.13+.37).g*.25+texture2D(noise,v*4.3-.28).b*.09;}',
      'void main(){vec2 x=p.xz*.023+vec2(time*.006,-time*.004)+offset;float a=n(x),b=n(x+vec2(-.02,.025));float d=smoothstep(.38,.72,a);float edge=smoothstep(.0,.20,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));',
      'vec3 col=mix(vec3(.028,.021,.10),vec3(.36,.28,.62),d*clamp((a-b)*10.+.48,0.,1.));gl_FragColor=vec4(col,enabled*alpha*edge*d);','#include <colorspace_fragment>','}'].join('\n')
    }));
    const mesh=new THREE.Mesh(geom,material);mesh.position.set(center.cx,y,center.z0-32);mesh.renderOrder=4;group.add(mesh);
  }
  return group;
}
