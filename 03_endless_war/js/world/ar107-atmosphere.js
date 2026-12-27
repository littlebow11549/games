// AR-107 visual-only opt-in, first three representative rooms. No geometry, map or collision changes.
import * as THREE from 'three';
import { ar107TargetRoom } from './terrain-art.js';
import { ar107V2On, detailTexture, legacySteelDetail, enhanceV2, v2CloudShader, v2Molten, v2Mist } from './ar107-materials-v2.js';
export { ar107V2On, v2Mist } from './ar107-materials-v2.js';

export const ar107On = () => typeof location !== 'undefined' && (new URLSearchParams(location.search).get('scene')==='ar107'||ar107V2On());
export function ar107Room(stage, id) { return ar107On() && (stage.current?.id ?? stage.activeRoom?.id) === id; }

const SHARED = [
  'varying vec3 ar107Pos; uniform float ar107Mix, ar107Time; uniform sampler2D ar107Noise;',
  'float arN(vec2 p){return texture2D(ar107Noise,p).r;}',
  'float arSeg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}',
  'float arI(float d,float w){return 1.-smoothstep(w,w+.017,d);}',
  'float arMask(vec2 p){p.x=abs(p.x);float m=arI(arSeg(p,vec2(.03,.12),vec2(.36,.32)),.038);',
  'm=max(m,arI(arSeg(p,vec2(.36,.32),vec2(.76,.18)),.044));m=max(m,arI(arSeg(p,vec2(.76,.18),vec2(.76,-.19)),.045));',
  'm=max(m,arI(arSeg(p,vec2(.76,-.19),vec2(.42,-.19)),.045));m=max(m,arI(arSeg(p,vec2(.42,-.19),vec2(.42,.04)),.04));',
  'm=max(m,arI(abs(length((p-vec2(.37,.08))*vec2(1.,1.55))-.19),.035));',
  'm=max(m,arI(arSeg(p,vec2(.14,-.3),vec2(.14,-.58)),.05));m=max(m,arI(arSeg(p,vec2(.14,-.58),vec2(.48,-.58)),.05));',
  'return m;}',
].join('\n');
const VERTEX = [
  '#include <begin_vertex>',
  'vec4 arWorld=vec4(transformed,1.);',
  '#ifdef USE_INSTANCING',
  'arWorld=instanceMatrix*arWorld;',
  '#endif',
  'ar107Pos=(modelMatrix*arWorld).xyz;',
].join('\n');
const DETAIL = {
  'tower-rock': 'arCol=mix(arCol,arCol*vec3(.62,.75,1.18),.60);arCol*=.68+.58*arFine+.22*arBroad;',
  'tower-wood': 'arCol=mix(arCol,vec3(dot(arCol,vec3(.27,.58,.15)))*vec3(.85,.48,.27),.57);arCol*=.75+.56*arFine;',
  'tower-brass': 'arCol*=vec3(1.34,1.03,.78)*(.70+.67*arFine);',
  'tower-deck': 'float arBlue=smoothstep(.07,.25,arCol.b-arCol.r);float arGold=smoothstep(.07,.18,arCol.r-arCol.b);arCol=mix(arCol*vec3(.55,.57,.92),arCol,clamp(arBlue+arGold,0.,1.));arCol*=.61+.54*arFine+.22*arBroad+.13*arGrain;',
  'mine-rock': 'float arBand=fract(ar107Pos.y*1.65+(arN(ar107Pos.xz*.052)-.5)*.52+ar107Pos.x*.055);float arSeam=smoothstep(.04,.15,arBand)*smoothstep(.04,.14,1.-arBand);float arTop=exp(-abs(arBand-.19)*29.);arCol=mix(arCol*vec3(.64,.53,.47),arCol*vec3(.96,.91,.89),arSeam);arCol*=.66+.55*arFine+.22*arBroad;arCol+=arTop*vec3(.14,.078,.039);',
  'mine-steel': 'float arRust=smoothstep(.48,.68,arBroad+arFine*.19);arCol=mix(arCol*vec3(.72,.78,.84),arCol*vec3(1.28,.56,.24),arRust*.8);arCol*=.67+.55*arFine;',
  'mine-brass': 'arCol*=vec3(1.05,.91,.74)*(.57+.70*arFine);',
  'mine-deck': 'float arLine=smoothstep(.34,.60,arCol.r)*smoothstep(.14,.26,arCol.r-arCol.b);float arPurple=smoothstep(.05,.2,arCol.b-arCol.g);arCol=mix(arCol*vec3(.60,.79,1.03)*(.63+.38*arFine+.19*arBroad+.13*arGrain),arCol,clamp(arLine+arPurple,0.,1.));',
  'forge-rock': 'arCol*=vec3(.57,.62,.70)*(.70+.62*arFine+.20*arBroad);',
  'forge-steel': 'arCol*=vec3(.81,.79,.78)*(.51+.72*arFine+.13*arBroad+.14*arGrain);',
  'forge-brass': 'arCol*=vec3(1.24,.89,.59)*(.75+.52*arFine);',
  'forge-deck': 'float arLine=smoothstep(.11,.29,arCol.r-arCol.b)*smoothstep(.13,.4,arCol.r);arCol=mix(arCol*vec3(.72,.82,1.03)*(.67+.41*arFine+.14*arBroad+.13*arGrain),arCol,arLine);',
  'forge-pipe': 'arCol*=vec3(.56,.57,.60)*(.54+.77*arFine);',
};

function finishMaterial(mat, kind, state, clock, noise, center) {
  if (!mat || (!(kind in DETAIL)&&!ar107V2On())) return;
  const old = mat.onBeforeCompile, cache = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => cache + '|AR107-v1-' + kind;
  mat.onBeforeCompile = s => {
    old.call(mat,s);
    Object.assign(s.uniforms,{ ar107Mix:state, ar107Time:clock.time, ar107Noise:{value:noise} });
    s.vertexShader = 'varying vec3 ar107Pos;\n' + s.vertexShader.replace('#include <begin_vertex>',VERTEX);
    s.uniforms.ar107NewDeck={value:center?.batch2?1:0};s.fragmentShader='uniform float ar107NewDeck;\n'+s.fragmentShader;
    let extra = '';
    if(kind==='forge-steel' && center) {
      s.uniforms.ar107Crucible = {value:new THREE.Vector2(center.x,center.z)};
      extra = [
        'vec2 arRel=ar107Pos.xz-ar107Crucible;float arRad=length(arRel);',
        'float arVessel=smoothstep(2.9,3.4,arRad)*(1.-smoothstep(6.85,7.1,arRad))*smoothstep(-1.95,-1.75,ar107Pos.y)*(1.-smoothstep(3.25,3.55,ar107Pos.y));',
        'float arA=atan(arRel.y,arRel.x);vec2 arMotif=vec2(fract((arA-1.570796)*.31831+.50)*2.-1.,(ar107Pos.y-.65)*.67);',
        'float arRelief=arMask(arMotif)*arVessel;float arRim=arMask(arMotif+vec2(.025,-.035))*arVessel;float arShade=arMask(arMotif-vec2(.022,-.032))*arVessel;float arBand=(1.-smoothstep(.035,.085,abs(fract(ar107Pos.y*1.24)-.5)))*arVessel;',
        'arCol*=1.-.45*arShade;arCol=mix(arCol,vec3(.42,.17,.048)*(.72+.64*arFine),max(arRelief*.95,arBand*.55));arCol+=max(0.,arRim-arRelief*.68)*vec3(.26,.14,.032);',
      ].join('\n');
      s.fragmentShader='uniform vec2 ar107Crucible;\n'+s.fragmentShader;
    }
    if(kind==='tower-deck'&&center){
      s.uniforms.ar107Drum={value:new THREE.Vector2(center.x,center.z)};s.uniforms.ar107Radius={value:center.radius??4.54};s.uniforms.ar107Scroll={value:center.scroll??10.85};
      extra='float arDisk=ar107Radius>0.0?1.-smoothstep(ar107Radius-.31,ar107Radius,length(ar107Pos.xz-ar107Drum)):0.0;float arEmblem=smoothstep(.08,.22,diffuseColor.b-diffuseColor.r);float arBronze=.76+.37*arBroad+.28*arFine+.15*arGrain;vec3 arCopper=diffuseColor.rgb*vec3(1.44,1.00,.74)*arBronze;arCol=mix(arCol,arCopper,arDisk*(1.-arEmblem));';
      s.fragmentShader='uniform vec2 ar107Drum;uniform float ar107Radius,ar107Scroll;\n'+s.fragmentShader;
    }
    s.fragmentShader=SHARED+'\n'+s.fragmentShader.replace('#include <color_fragment>',[
      '#include <color_fragment>',
      'float arFine=arN(ar107Pos.xz*.83+vec2(ar107Pos.y*.41,-ar107Pos.y*.13));',
      'float arBroad=arN(ar107Pos.xz*.098+vec2(ar107Pos.y*.055));',
      'float arGrain=texture2D(ar107Noise,ar107Pos.xz*2.7+vec2(ar107Pos.y*.73)).a;',
      'vec3 arCol=diffuseColor.rgb;',
      DETAIL[kind]||'',extra,
      'diffuseColor.rgb=mix(diffuseColor.rgb,max(arCol,vec3(0.)),ar107Mix);'
    ].join('\n'));
    if(kind.endsWith('deck')) s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.86,ar107Mix);');
    if(kind==='forge-steel'&&center)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ar107Mix*arRelief*vec3(.075,.025,.005);');
    if(kind==='forge-pipe') s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',[
      '#include <emissivemap_fragment>',
      'float arHeat=smoothstep(.30,.74,arN(ar107Pos.xz*.38+vec2(ar107Time*.22,-ar107Time*.12))*.78+arFine*.22);',
      'totalEmissiveRadiance=mix(totalEmissiveRadiance,mix(vec3(.19,.022,.003),vec3(1.28,.45,.045),arHeat)*(.73+.25*sin(ar107Time*2.+ar107Pos.x*.5))*(.72+.5*arGrain),ar107Mix);'
    ].join('\n'));
  };
  if(kind.endsWith('deck')&&mat.map){mat.bumpMap=mat.map;mat.bumpScale=.024;}
  mat.needsUpdate=true;
}

/** Existing scene art only: projected color/roughness and light. State is scoped to the named room. */
export function ar107Finish(stage, root, mats, clock, noise, kind, target, keep) {
  if(!ar107On()) return null;
  const state={value:0}, center=kind==='forge'?{x:stage.map.byId.boss.cx,z:stage.map.byId.boss.z0-9}:kind==='tower'?{x:stage.map.byId.summit.cx,z:stage.map.byId.summit.z0+12}:null;
  const seen=new Set(),detail=ar107V2On()&&keep?detailTexture(keep,kind):null,legacy=ar107V2On()&&keep?legacySteelDetail(keep,kind):null;
  const add=(m,role,c=center,st=state)=>{if(!m||seen.has(m))return;seen.add(m);finishMaterial(m,kind+'-'+role,st,clock,noise,c);if(ar107V2On())enhanceV2(m,kind+'-'+role,detail,legacy);};
  for(const role of ['rock','steel','brass','wood']) add(mats[role],role);
  const decks=[];
  for(const r of stage.map.rooms){
    if(!ar107TargetRoom(stage.id,r.id,target))continue;
    const deck=root.getObjectByName('Deck_'+r.id);if(!deck)continue;
    const st={value:0},c=kind==='tower'?(r.id===target?center:r.id==='drumhall'?{x:r.cx,z:r.cz,radius:3.4,scroll:5.4,batch2:true}:{x:r.cx,z:r.cz,radius:0,scroll:999,batch2:true}):r.id===target?center:{...center,batch2:true};
    add(deck.material,'deck',c,st);decks.push({deck,st,id:r.id});
  }
  root.traverse(o=>{
    if(kind==='mine'&&(o.name==='Berms'||o.name.startsWith('Crack_')))add(o.material,'rock');
    if(kind==='forge'&&o.name==='Berms')add(o.material,'rock');
    if(kind==='forge'&&o.name.startsWith('Pipe_'))add(o.material,'pipe');
  });
  return { state, update(){
    const room=stage.current?.id??stage.activeRoom?.id;
    state.value=ar107TargetRoom(stage.id,room,target)?1:0;
    for(const {deck,st,id} of decks){st.value=room===id?1:0;if(deck.material.bumpMap)deck.material.bumpScale=st.value*.024;}
    return state.value===1;
  } };
}

/** Re-light the same moving cloud mesh. No camera/window overlays or image plates. */
export function ar107Clouds(sky, state) {
  const m=sky.sea.material;
  m.uniforms.ar107Mix=state;
  m.fragmentShader='uniform float ar107Mix;\n'+m.fragmentShader.replace('gl_FragColor=vec4(c,1.);',[
    'float arA=texture2D(noise,at.xz*.032+vec2(time*.006,-time*.003)).r;',
    'float arB=texture2D(noise,at.xz*.083-vec2(time*.004,time*.005)).g;',
    'float arC=texture2D(noise,(at.xz+vec2(-1.8,1.0))*.032+vec2(time*.006,-time*.003)).r;',
    'float arP=smoothstep(.39,.67,.72*arA+.28*arB);',
    'float arR=clamp((arA-arC)*9.+.48,0.,1.);',
    'vec3 arCloud=mix(vec3(.013,.009,.05),vec3(.10,.052,.24),arP);',
    'arCloud=mix(arCloud,vec3(.42,.25,.72),pow(arP*arR,1.12));',
    'arCloud+=vec3(.55,.37,.94)*pow(arP*arR,4.)*(.20+flash*.45);',
    'c=mix(c,arCloud,ar107Mix);gl_FragColor=vec4(c,1.);'
  ].join('\n'));
  m.needsUpdate=true;if(ar107V2On())v2CloudShader(m);
}

/** Original crucible mouth diameter/height and segments; animated volumetric-looking molten material, not a new hitbox. */
export function ar107Crucible(keep, clock, noise, r) {
  const x=r.cx,z=r.z0-9;
  const material=keep(new THREE.ShaderMaterial({
    uniforms:{time:clock.time, arNoise:{value:noise}, center:{value:new THREE.Vector2(x,z)}},
    vertexShader:'varying vec3 at; void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:[
      'varying vec3 at; uniform sampler2D arNoise; uniform float time; uniform vec2 center;',
      'void main(){vec2 q=(at.xz-center)/5.7;float d=length(q),a=atan(q.y,q.x);',
      'float k=a+4.8*d-time*.56;',
      'float n=texture2D(arNoise,vec2(k*.3183,d*.56)+vec2(time*.02,-time*.035)).r;',
      'float m=texture2D(arNoise,q*.65+vec2(time*.03,-time*.024)).g;',
      'float creases=sin(k*2.6+8.*m)*.5+.5;float flare=smoothstep(.45,.70,n*.54+m*.25+creases*.21);',
      'float streak=smoothstep(.74,.96,creases)*smoothstep(.35,.65,n);float hot=clamp(.17+.57*smoothstep(.04,.75,flare+(.6-d)*.21)+.25*streak+.10*m,0.,1.);vec3 col=mix(vec3(.49,.039,.001),vec3(1.,.40,.009),hot);',
      'col=mix(col,vec3(1.,.96,.66),pow(hot,3.));',
      'col+=vec3(.40,.09,.006)*smoothstep(.82,.96,d);gl_FragColor=vec4(col,1.);',
      '#include <colorspace_fragment>','}'].join('\n'),
  }));
  if(ar107V2On())v2Molten(material);
  const mesh=new THREE.Mesh(keep(new THREE.CylinderGeometry(5.7,5.7,.1,24)),material);
  mesh.position.set(x,2.5,z);mesh.name='AR107_CrucibleMolten';return mesh;
}
