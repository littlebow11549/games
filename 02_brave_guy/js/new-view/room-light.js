// Light for the rooms: lamps mirrored in the floor, pools under them, sun falling through one row of windows and
// the shafts it draws in the air. Each stage brings its own colours (`look` in eye-themes.js).
// The floor stays clear of the red and orange of the attack warnings.
import * as T from '../../vendor/three/three.module.min.js';
import {shared,toneOf} from './campus-material.js?v=20261228light1';

const cells=([x0,z0,x1,z1])=>{const nx=Math.max(1,Math.round((x1-x0)/4.6)),nz=Math.max(1,Math.round((z1-z0)/4.6));return new T.Vector4(x0,z0,(x1-x0)/nx,(z1-z0)/nz);};
export const lampCells=cells;

/** `o`: {tone, dim, lamp, power, pool, gloss, back:{x,z,tone,power}, sun:{side,tone,power,bay,slant,from,to}} */
// `low` keeps the colours but drops the search for mirrored lamps: old phones get the same mood for less work.
export function litFloor(material,o,{rect,height,low}){
  if(!material?.isMeshStandardMaterial)return;
  const before=material.onBeforeCompile,key=material.customProgramCacheKey?.(),sun=o.sun,back=o.back;
  material.onBeforeCompile=(s,r)=>{
    before?.call(material,s,r);
    Object.assign(s.uniforms,{litGrid:{value:cells(rect)},litTone:{value:toneOf(o.tone)},litBase:{value:new T.Color(o.base||'#808080')},litFlat:{value:new T.Vector4(o.flat??0,o.joint??0,o.jointDark??.5,{slab:0,weave:1,plank:2,diamond:3}[o.pattern]??0)},litDim:{value:new T.Color(o.dim||'#707078')},litLamp:{value:new T.Color(o.lamp||'#ffe2b0').multiplyScalar(o.power??1)},
      litSet:{value:new T.Vector4(height,o.pool??.6,o.gloss??1,0)},litBack:{value:new T.Vector4(back?.x??0,back?.z??-999,back?.wide??2.6,back?.high??2.4)},litBackTone:{value:new T.Color(back?.tone||'#000').multiplyScalar(back?.power??0)},
      litSun:{value:new T.Vector4(sun?(sun.side==='E'?rect[2]:rect[0]):0,sun?.bay??4,sun?.slant??.6,sun?(sun.side==='E'?-1:1):0)},litRun:{value:new T.Vector4(sun?.from??1.2,sun?.to??11,sun?.phase??0,sun?.wide??.30)},litSunTone:{value:new T.Color(sun?.tone||'#000').multiplyScalar(sun?.power??0)}});
    s.vertexShader='varying vec3 litAt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n litAt=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=`varying vec3 litAt;uniform vec4 litFlat,litGrid,litSet,litBack,litSun,litRun;uniform vec3 litBase,litTone,litDim,litLamp,litBackTone,litSunTone;
 float lh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float ln(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lh(i),lh(i+vec2(1.,0.)),f.x),mix(lh(i+vec2(0.,1.)),lh(i+1.),f.x),f.y);}
 // x: streaks toward the eye, y: soft pool straight below.
 vec2 litLamps(vec2 p,vec2 dir,float reach,vec2 here){${low?'return vec2(.30,.55);':''}vec2 q=floor((p-litGrid.xy)/litGrid.zw),q2=floor((here-litGrid.xy)/litGrid.zw);vec2 sum=vec2(0.);
  for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=vec2(float(a),float(b)),i=q+o,j=q2+o;
   if(mod(i.x+i.y+40.,2.)<.5){vec2 d=litGrid.xy+(i+.5)*litGrid.zw-p;float across=d.x*dir.y-d.y*dir.x,along=dot(d,dir)/(1.3+.10*reach),cut=smoothstep(6.6,4.2,length(d));sum.x+=cut*(1.0*exp(-across*across*2.6-along*along*.9)+.40*exp(-across*across*.6-along*along*.8));}
   if(mod(j.x+j.y+40.,2.)<.5){vec2 d=litGrid.xy+(j+.5)*litGrid.zw-here;sum.y+=exp(-dot(d,d)*.16);}}
  sum.x=mix(.16,sum.x,exp(-reach*reach*.0016));return sum;}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {
  // Busy painted sheets settle toward one tone and keep their grain; slabs get a cut joint with a lit lip.
  float y=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,litBase*(.62+.75*smoothstep(0.,.55,sqrt(y))),litFlat.x);
  if(litFlat.y>0.&&litFlat.w>.5){
   vec2 p=litAt.xz;float s=litFlat.y,px=fwidth(p.x)+fwidth(p.y);
   if(litFlat.w<1.5){ // parquet laid in chevrons
    float col=floor(p.x/s),fx=fract(p.x/s),u=(p.y+(mod(col,2.)<.5?fx:1.-fx)*s)/(s*.26),id=lh(vec2(floor(u),col)+3.),e=abs(fract(u)-.5),edge=max(smoothstep(.44-px*2.,.49,e),smoothstep(s*.5-.012-px,s*.5-.004,abs(fx-.5)*s));
    float along=ln(vec2(u*1.3+id*40.,(p.x+p.y)*7.));diffuseColor.rgb*=(.76+.44*id)*(.84+.32*along)*(1.-litFlat.z*edge)*mix(1.,1.1,smoothstep(.30,.42,e)*(1.-edge));
   }else if(litFlat.w<2.5){ // broad boards running across the hall
    float row=floor(p.y/s),shift=lh(vec2(row,2.))*7.,u=p.x/3.6+shift,id=lh(vec2(floor(u),row)+9.),e=abs(fract(p.y/s)-.5)*s,f=abs(fract(u)-.5)*3.6,edge=max(smoothstep(s*.5-.018-px,s*.5-.006,e),smoothstep(1.8-.016-px,1.8-.005,f));
    float along=ln(vec2(p.x*1.6+id*30.,p.y*11.));diffuseColor.rgb*=(.84+.30*id)*(.80+.38*along)*(1.-litFlat.z*edge)*(1.+.22*smoothstep(s*.5-.13-px,s*.5-.06-px,e)*(1.-edge));
   }else{ // carpet with small lozenges
    vec2 q=fract(p/s)-.5,q2=fract(p/s+.5)-.5;float a=abs(q.x)+abs(q.y),b=abs(q2.x)+abs(q2.y),w=px/s;float k=max(smoothstep(.20+w,.17-w,a),smoothstep(.20+w,.17-w,b))*exp(-px*2.2);
    diffuseColor.rgb*=1.+litFlat.z*1.6*k;diffuseColor.rgb*=.90+.20*ln(p*vec2(9.,26.));
   }
  }else if(litFlat.y>0.){vec2 g=litAt.xz/litFlat.y;vec2 e=abs(fract(g)-.5)*litFlat.y,w=fwidth(litAt.xz)*.5+.004;float h=litFlat.y*.5;
   vec2 cut=smoothstep(h-w-.018,vec2(h-.006),e),lip=smoothstep(h-w-.07,h-w-.03,e)*(1.-cut);float slab=lh(floor(g)+7.);
   diffuseColor.rgb*=(.90+.20*slab)*(1.-litFlat.z*max(cut.x,cut.y))*(1.+.16*max(lip.x,lip.y));}
 }`).replace('#include <opaque_fragment>',`
 { vec3 V=normalize(litAt-cameraPosition),R=vec3(V.x,max(-V.y,.03),V.z);
  vec2 flatR=R.xz/R.y*litSet.x;float reach=length(flatR),far=distance(litAt,cameraPosition);
  float worn=ln(litAt.xz*vec2(.9,.7))*.6+ln(litAt.xz*vec2(3.1,2.3))*.4,fresnel=.13+.87*pow(1.-max(-V.y,0.),1.7);
  vec2 lamps=litLamps(litAt.xz+flatR,flatR/max(reach,.01),reach,litAt.xz);
  float grain=dot(diffuseColor.rgb,vec3(.34))/max(.02,dot(litBase,vec3(.34))),sheen=mix(.62,1.22,smoothstep(.25,.75,worn))*mix(1.,clamp(grain*grain,.15,1.7),litFlat.x);
  outgoingLight*=litTone*mix(litDim,vec3(1.),clamp(lamps.y*litSet.y+1.-litSet.y,0.,1.15));
  outgoingLight+=litLamp*lamps.x*sheen*fresnel*litSet.z*(.05+1.1*diffuseColor.rgb);
  if(litSun.w!=0.){
   float inx=(litAt.x-litSun.x)*litSun.w,run=(litAt.z-inx*litSun.z)/litSun.y+litRun.z,c=abs(fract(run)-.5),soft=.012+.0035*inx;
   float bars=smoothstep(.010,.010+soft*1.6,c)*(.35+.65*smoothstep(.0,.05,abs(fract((inx-litRun.x)/((litRun.y-litRun.x)*.5))-.02)));
   float beam=smoothstep(litRun.w+soft,litRun.w-soft,c)*bars*smoothstep(litRun.x-.25,litRun.x+.25,inx)*(1.-smoothstep(litRun.y*.62,litRun.y,inx));
   outgoingLight+=litSunTone*beam*(.72+.4*worn)*(.06+1.5*diffuseColor.rgb);
   outgoingLight+=litSunTone*.10*exp(-pow((inx-(litRun.x+litRun.y)*.45)/(litRun.y*.55),2.))*(.03+diffuseColor.rgb);
  }
  float walk=(litBack.y-litAt.z)/min(R.z,-.02);vec2 hit=litAt.xy+R.xy*walk-vec2(litBack.x,litBack.w),side=vec2(litAt.x-litBack.x,litAt.z-litBack.y);
  float face=step(0.,walk)*exp(-hit.x*hit.x/(litBack.z*litBack.z)-hit.y*hit.y*.10)*exp(-side.y*.030)*step(0.,side.y);
  float spill=exp(-side.x*side.x/(litBack.z*litBack.z+side.y*1.6))*exp(-side.y*.15)*step(0.,side.y);
  outgoingLight+=litBackTone*(face*fresnel*sheen*.8+spill*(diffuseColor.rgb*1.6+.02));
 }
 #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'room-lit'+(low?'-low|':'|')+(key||'');material.needsUpdate=true;
}

/** Slanted sheets of lit air from the sunny windows down to their patches on the floor, one draw call. */
export function sunShafts(o,{rect,height,add,keep,arenas=[]}){
  const s=o.sun;if(!s?.air)return;
  const east=s.side==='E',wx=east?rect[2]:rect[0],k=east?-1:1,p=[],uv=[],ix=[];
  for(let n=Math.ceil((rect[1]/s.bay)-1);n*s.bay<rect[3]+s.bay;n++){
    const z=(n+.5-(s.phase||0))*s.bay;if(z<rect[1]+1||z>rect[3]-1)continue;
    for(const off of[-.16,.16]){const at=p.length/3,zz=z+off*s.bay,a=s.from,b=s.to*.82;
      p.push(wx+k*.1,height-1.3,zz,wx+k*.1,1.4,zz,wx+k*a,.05,zz+a*s.slant,wx+k*b,.05,zz+b*s.slant);uv.push(0,1,0,0,1,0,1,1);ix.push(at,at+1,at+2,at,at+2,at+3);}
  }
  if(!ix.length)return;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  const m=keep(new T.ShaderMaterial({name:'Sun shafts',transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{tone:{value:new T.Color(s.tone).multiplyScalar(s.air)},time:shared.time,hero:shared.heroAt},
    vertexShader:'varying vec2 q;varying vec3 w;void main(){q=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    // Thin out near the lens and around the hero, so a fight never happens behind a veil.
    fragmentShader:'varying vec2 q;varying vec3 w;uniform vec3 tone,hero;uniform float time;void main(){float edge=smoothstep(0.,.22,q.y)*smoothstep(1.,.70,q.y),along=smoothstep(1.,.35,q.x)*smoothstep(0.,.06,q.x),near=smoothstep(3.,8.,distance(w,cameraPosition))*smoothstep(1.4,4.5,distance(w.xz,hero.xz));float drift=.86+.14*sin(q.y*9.+time*.3+w.z);gl_FragColor=vec4(tone*edge*along*near*drift,1.);}'}));
  add(g,m,'Sun shafts').renderOrder=3;
}

/** Glow on the end wall behind a desk, a screen or a throne. It hangs on that wall and goes with it. */
export function backWash(o,{rect,height,add,keep,wall}){
  const b=o.back;if(!b?.wash)return;
  const w=b.wide*7,g=new T.PlaneGeometry(w,height-.5);
  const m=keep(new T.ShaderMaterial({name:'Back wash',transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{tone:{value:new T.Color(b.tone).multiplyScalar(b.wash)},set:{value:new T.Vector4(w/2,b.high-(height-.5)/2,b.wide,b.rays??0)},time:shared.time},
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p;uniform vec3 tone;uniform vec4 set;uniform float time;void main(){vec2 q=p-vec2(0.,set.y);float r=length(q*vec2(1.,.9))/set.z,a=atan(q.y,q.x),edge=1.-smoothstep(.65,1.,abs(p.x)/set.x);float ray=.5+.5*sin(a*19.+sin(a*7.)*2.);float k=exp(-r*r*1.1)+.35*exp(-r*.9)*mix(1.,ray*1.5,set.w);gl_FragColor=vec4(tone*k*edge*(.95+.05*sin(time*.8)),1.);}'}));
  const mesh=add(g,m,'Back wash',wall);mesh.position.set(b.x,(height-.5)/2,rect[1]+.42);mesh.renderOrder=2;
}

/** The projector: a cone of dusty light from the ceiling onto the screen. */
export function beamCone(o,{height,add,keep}){
  const c=o.cone;if(!c)return;
  const m=keep(new T.ShaderMaterial({name:'Projector beam',transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{tone:{value:new T.Color(c.tone).multiplyScalar(c.power)},time:shared.time},
    vertexShader:'varying vec2 q;varying float f;void main(){q=uv;vec4 v=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying vec2 q;varying float f;uniform vec3 tone;uniform float time;void main(){float dust=.85+.15*sin(q.y*22.-time*.5+sin(q.x*31.)*2.);gl_FragColor=vec4(tone*pow(f,1.6)*smoothstep(0.,.35,q.y)*(.35+.65*q.y)*dust,1.);}'}));
  const h=height-c.foot;add(new T.CylinderGeometry(.10,c.wide,h,28,1,true).translate(c.x,c.foot+h/2,c.z),m,'Projector beam').renderOrder=3;
}
