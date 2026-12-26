import {skylight,iceVeins,brocade} from './kunlun-atelier.js';
import { terraceLight, patina, prism } from './kunlun-master.js';
// AR-103 finishes. All ornament is in object or floor space. The same rooms,
// colliders, light-floor shapes and clock drive both variants.
import { atelierOn, masterOn, studioOn } from '../core/config.js';
import * as THREE from 'three';
import { surface } from './terrain-art.js';
const tau = 2*Math.PI;

function metal(c,x,y,r) {
  const g=c.createLinearGradient(x-r,y-r*.6,x+r,y+r*.6);
  for(const [t,col] of [[0,'#91602c'],[.17,'#ffdc7b'],[.24,'#fff7c7'],[.32,'#c37a2c'],[.49,'#ffe39b'],[.6,'#93602b'],[.76,'#ffd87a'],[.85,'#fff1ac'],[1,'#a56019']]) g.addColorStop(t,col);
  return g;
}
function trace(c,line,paint,width) {
  c.lineJoin='round';
  for(const [w,color] of [[1.75,'#493022'],[1,paint],[.17,'#ffefae']]){
    c.lineWidth=width*w;c.strokeStyle=color;c.stroke(line);
  }
}
function circle(c,x,y,r,b) {
  const p=new Path2D(); p.arc(x,y,r,0,tau);
  trace(c,p,metal(c,x,y,r),b);
}
function crest(c,x,z,scale,angle) {
  c.save();c.translate(x,z);c.rotate(angle);c.scale(scale,scale);
  const curl=new Path2D('M-1.46 .25 Q-.82 .23 -.54 -.05 C-.28 -.36 -.1 -.22 -.18 -.06 C-.3 .07 -.39 -.05 -.26 -.08 M-.7 .25 Q-.25 .18 .06 -.28 C.43 -.82 .89 -.38 .66 -.12 C.57 -.01 .39 -.1 .53 -.21 M-.18 .25 Q.16 .22 .35 .07 C.63 -.14 .9 .14 1.3 .1 Q.7 .45 .32 .25 Q.12 .18 -.18 .25Z');
  c.fillStyle='#44888a';c.fill(curl);
  trace(c,curl,metal(c,0,0,1.3),.044);c.restore();
}
function pool(c,x,z,r,col) {
  const g=c.createRadialGradient(x,z,0,x,z,r);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,z-r,2*r,2*r);
}
export function paving(c,w,h,finish,size) {
  const dark=finish==='night-floor', slab=surface(finish);
  const stride=size*.86, n=slab?.width/4;
  c.fillStyle=dark?'#17192a':'#665b58';c.fillRect(0,0,w,h);
  // Center a larger course on the room axis. Cut from the interior of a
  // master tile so its rustic outer bevel never appears twice at a join.
  const ox=w/2-Math.ceil(w/(2*size))*size;
  for(let j=0,z=0;z<h;j++,z+=stride) for(let i=0,x=ox;x<w;i++,x+=size){
    const k=(i*13+j*7+i*j*3)&15;
    c.fillStyle=dark?'#34384a':finish==='worn-floor'?'#c4b7a7':'#e4e2df';
    c.fillRect(x+.021,z+.021,size-.042,stride-.042);
    if(slab){
      c.globalAlpha=masterOn() ? (dark ? .48 : .54) : studioOn() ? (dark ? .65 : .74) : (dark?.58:.46);
      c.drawImage(slab,(k%4+.07)*n,((k>>2)+.07)*n,n*.86,n*.86,x+.021,z+.021,size-.042,stride-.042);
      c.globalAlpha=1;
    }
    c.fillStyle=dark?'#b699685c':'#fff9e9';
    c.fillRect(x+.03,z+.03,size-.06,.018);c.fillRect(x+.03,z+.03,.018,stride-.06);
    c.fillStyle=dark?'#69617a':'#af8652';c.fillRect(x,z,size,.014);
    c.fillStyle=dark?'#ad945f':'#bd852d';c.fillRect(x-.05,z-.05,.10,.10);
    if (studioOn()) {
      // Chipped edges, inlaid fastenings and long mineral inclusions. Keep
      // the branch deterministic and clip to the original tile.
      c.save();
      c.beginPath();c.rect(x+.024,z+.024,size-.048,stride-.048);c.clip();
      c.translate(x,z);
      c.fillStyle=dark?'#100e1c96':'#65442083';
      c.fillRect(0,0,size,.039);c.fillRect(0,0,.035,stride);
      c.fillStyle=dark?'#ffe6bfaa':'#fff6ccf0';
      c.fillRect(.036,stride-.061,size,.033);c.fillRect(size-.067,.04,.031,stride);
      c.lineWidth=.019;
      c.strokeStyle=dark?'#c7b1809e':'#f8d591db';
      c.strokeRect(.1,.1,.11,.11);
      for(let m=0;m<(masterOn()?1:3);m++){
        c.beginPath();
        const x0=size*((m*9+k*3)%17)/17;
        c.moveTo(x0,-.04);
        for(let t=1;t<=22;t++){
          const a=t*.42+k*4.1+m*3.55;
          c.lineTo(x0+Math.sin(a)*.16+Math.cos(2.1*a)*.082+t*.062*(m===1?-1:1),stride*t/22);
        }
        c.strokeStyle=dark?(atelierOn()?'#afcde214':'#afcde235'):'#83523340'; c.lineWidth=.022; c.stroke();
        c.translate(.023,0); c.strokeStyle=atelierOn()?'#ffffff21':'#ffffff47'; c.stroke();
      }
      c.restore();
    }
    if (dark && k%3===0) {
      const a=x+size*.53,b=z+stride*.61;
      c.fillStyle='#c0ae8591';c.fillRect(a-.18,b,.36,.022);c.fillRect(a,b-.18,.022,.36);
    }
  }
  if(dark && !atelierOn()) {
    for(let i=0;i<4;i++)crest(c,w/2+(i%2?3:-3),i<2?2.6:h-4,.91,i%2?Math.PI:0);
  }
}

export function sanctuary(c,x,z,r) {
  const boss=r>7.5;
  circle(c,x,z,r-.14,.10);
  circle(c,x,z,3.22,.145);
  for(let i=0;i<4;i++) {
    c.save();c.translate(x,z);c.rotate(i*Math.PI/2);
    const p=new Path2D('M-0.13 -3.3 L-0.13 -11 M0.13 -3.3 L0.13 -11');
    trace(c,p,metal(c,0,-6,3),.05);
    for(const s of [-1,1]) {
      c.save();c.scale(s,1);
      trace(c,new Path2D('M.15 -3.55 H.63 V-4.04 H.32 V-3.81 H.48 M.17 -5.3 H.95 L1.3 -5.65'),metal(c,0,-4,1),.052);
      c.restore();
    }
    c.restore();
  }
  for(let j=0;j<8;j++) {
    const a=(j+.5)*Math.PI/4, d=boss ? (masterOn()?4.89:4.36) : 4.95;
    if(atelierOn()) {
      c.save();c.translate(x+d*Math.cos(a),z+d*Math.sin(a));c.rotate(a+Math.PI/2);
      const f=new Path2D('M-1.23 .14 Q-.43 .16 -.29 -.15 C.11 -.7 .51 -.14 .2 -.04 Q.01 .07 .049 -.11 M-.32 .17 Q.16 .18 .54 -.14 Q.84 -.35 1.03 -.04 Q.77 -.19 .58 .04 Q.19 .34 -.32 .17Z');
      c.fillStyle='#136269';c.fill(f);trace(c,f,metal(c,0,0,1.1),.047);c.restore();
    }else crest(c,x+d*Math.cos(a),z+d*Math.sin(a),boss?.87:.95,a+Math.PI/2);
  }
  pool(c,x,z,4.3,'#1a2446ad');
}
export function grounding(c,room,solids) {
  c.save();
  for(const [wx,wz,r,kind] of solids) {
    const x=wx-room.x0, z=wz-room.z0;
    if(x<0||z<0||x>room.w||z>room.h)continue;
    const l=kind==='heart'?1.6:2.25;
    c.save();c.translate(x,z);c.rotate(.73);
    const g=c.createLinearGradient(0,0,r+l,0);
    if(masterOn()){
      g.addColorStop(0,atelierOn()?'#0c12335b':'#0c1233b8');g.addColorStop(.95,atelierOn()?'#18244423':'#18244482');g.addColorStop(1,atelierOn()?'#2f344700':'#2f344763');
    }else{
    g.addColorStop(0,'#141633bb');g.addColorStop(.75,'#17254669');g.addColorStop(1,'#202a4514');
    }
    c.fillStyle=g;c.beginPath();c.roundRect(0,-r,r+l,2*r,r*.68);c.fill();c.restore();
    pool(c,x,z,r*1.48,'#11182ddc');
    if(kind==='conduit'||kind==='crystal')pool(c,x-.25,z-.38,r*1.5,'#8afcfd7e');
  }
  c.restore();
}

// Sample a strip from one atlas, reflecting toward the lower edge when the
// view looks down into the abyss. Sky stays at a distance as the camera pans.
export function skyMaterial(keep,atlas,mat,boss,night) {
  const tex=keep(new THREE.CanvasTexture(atlas));
  tex.flipY=false;
  mat.uniforms.heavens={value:tex};
  mat.uniforms.twilight=night;
  mat.fragmentShader='uniform mat4 projectionMatrix; uniform sampler2D heavens; uniform float twilight;\n'+mat.fragmentShader.replace('// The eye:',`
    vec4 clip=projectionMatrix*viewMatrix*vec4(at,1.);
    vec2 uv=clip.xy/clip.w*.5+.5;
    float aspect=projectionMatrix[1][1]/projectionMatrix[0][0];
    float sx=clamp(aspect*1.5,.67,.98);
    float u=clamp((uv.x-.5)*sx+.5+.012*sin(cameraPosition.x*.085)+.004*sin(time*.14),.006,.994);
    float f=(1.-uv.y)*sx*3./aspect;
    float v=.016+.96*(1.-abs(mod(f,2.)-1.));
    vec3 mainSky=texture2D(heavens,vec2(u,(v+${boss?'2.':'0.'})/3.)).rgb;
    vec3 darkSky=texture2D(heavens,vec2(u,(v+1.)/3.)).rgb;
    ${masterOn() && boss ? 'mainSky=mix(mainSky,vec3(dot(mainSky,vec3(.35,.55,.1))),.26)*vec3(.99,1.,.94);' : ''}
    ${atelierOn()?'darkSky*=.79;':''}
    col=mix(mainSky,darkSky,twilight*${boss?'.58':'1.'});
    // The eye:`);
  return tex;
}

export function polishDeck(mat,night,shadow,boss) {
  const studio=studioOn();
  const compile=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=> 'kunlun-'+shadow+'-'+boss+'-'+studio;
  mat.onBeforeCompile=s=>{
    compile(s);
    s.uniforms.dusk=night;
    if(masterOn())s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>');
    s.fragmentShader='uniform float dusk;\n'+s.fragmentShader
      .replace('diffuseColor.rgb*=.72+fine.g*.62;', 'diffuseColor.rgb*=.90+fine.g*.20;')
      .replace('#include <opaque_fragment>',`
        vec3 viewRay=normalize(cameraPosition-deck);
        float sheen=dot(viewRay,normalize(vec3(${shadow?'-.15':'.13'},.89,.54)));
        float grain=clamp((fine.r*.8+broad.g*.5-.2),.18,.95);
        vec3 reflected=mix(vec3(1.,.83,.62),vec3(.42,.58,.95),dusk);
        float falloff=pow(max(0.,sheen),240.)*.24+pow(max(0.,sheen),1350.)*.55;
        vec3 base=diffuseColor.rgb;
        float gilded=smoothstep(.10,.34,base.r-base.b);
        vec3 tint=mix(vec3(1.,.99,1.05),vec3(1.,.81,.99),${boss?'.38':'0.'});
        outgoingLight=mix(outgoingLight,base*tint*mix(1.02,.48,dusk),.67);
        float slope=viewRay.x+.144-(viewRay.z-.55)*.39+(fine.r-.5)*.038;
        float pool=exp(-abs(slope)*31.)*.19+exp(-abs(slope)*9.)*.055;
        outgoingLight+=pool*pow(clamp(grain*1.3,.01,1.),1.7)*vec3(.63,.73,1.)*dusk;
        outgoingLight+=grain*falloff*reflected*${shadow?'.24':'.56'};
        outgoingLight+=gilded*vec3(.29,.15,.04)*(.2+grain)*mix(1.,.27,dusk);
        ${studio ? `
        vec4 mineral=texture2D(noise,deck.xz*.77);
        float stria=clamp(.57+(mineral.g-.5)*1.67+(fine.g-.5)*.82,.05,1.);
        float heightMap=dot(base,vec3(.3,.5,.2));
        float ledge=clamp((dFdx(heightMap)+dFdy(heightMap))*1.78,-.38,.47);
        vec3 beamDir=normalize(vec3(-.20,.88,.46));
        float sparkle=pow(max(dot(beamDir,viewRay),0.),62.);
        float band=abs(viewRay.x+.18+(viewRay.z-.45)*.24+.065*(mineral.g-.5));
        float moon=exp(-band*23.)*.155+sparkle*.128;
        outgoingLight*=mix(vec3(.82,.80,.78),vec3(.98,.87,.81),${boss?'1.':'0.'})*(.84+.31*stria+ledge);
        outgoingLight+=vec3(.53,.72,1.)*moon*(.32+.63*stria)*dusk;
        outgoingLight+=vec3(1.,.76,.43)*sparkle*stria*.25*(1.-dusk);
        outgoingLight*=1.-.26*gilded;
        ${masterOn()?terraceLight:''}
      ${atelierOn()?skylight:''}
        ${atelierOn()&&boss?'outgoingLight*=vec3(1.23,1.01,.94);':''}
        ` : ''}
        #include <opaque_fragment>`);
  };
}

export function burnish(mat) {
  const compile=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>mat.map?'inlaid-gold':'cast-gold';
  mat.onBeforeCompile=s=>{
    compile(s);
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 v=normalize(vViewPosition);
      vec3 refl=reflect(-v,normal);
      float shine=pow(abs(dot(refl,normalize(vec3(-.43,.67,.66)))),14.);
      float band=pow(max(0.,1.-abs(refl.y+.12)),6.);
      float rim=pow(1.-abs(dot(normal,v)),2.);
      float grain=clamp(dot(diffuseColor.rgb,vec3(.65,.28,.07)),0.,1.);
      vec3 gold=mix(vec3(.047,.012,.003),vec3(.92,.42,.061),smoothstep(-.34,.78,refl.y));
      outgoingLight=gold*(.32+.72*grain)+vec3(1.,.78,.31)*(shine*2.7+band*.92+rim*.35)+.065*outgoingLight;
        ${masterOn()?patina:''}
      #include <opaque_fragment>`);
  };
}

// Light enters a moving cut stone, samples the clouds through each facet,
// and catches internal inclusions. Rotation and night tint use the stage clock.
export function refractCrystal(mat,env,noise,boss,night) {
  mat.customProgramCacheKey=()=> 'kunlun-gem-'+boss;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{heavens:{value:env},veins:{value:noise},dusk:night});
    s.vertexShader='varying vec3 jewel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\njewel=position;');
    s.fragmentShader='uniform float dusk; uniform sampler2D heavens,veins; varying vec3 jewel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 v=normalize(vViewPosition);
      vec3 ray=refract(-v,normal,.68);
      vec3 p=abs(jewel);
      float edge=min(p.x,min(p.y,p.z));
      vec2 plane=vec2(p.x-p.z,jewel.y);
      vec2 uv=.5+plane*.34+ray.xy*.29;
      vec3 skyRef=texture2D(heavens,vec2(uv.x,(.04+.88*fract(uv.y)+${boss?'2.':'0.'})/3.)).rgb;
      vec3 mineral=texture2D(veins,plane*.84).rgb;
      float cut=plane.y-.55*abs(plane.x)-.14*ray.x;
      float inc=abs(cut+.38+.09*mineral.g);
      float caustic=pow(1.-clamp(inc,0.,1.),10.);
      float spark=pow(max(0.,1.-abs(cut+.14+.44*mineral.g)),27.);
      float bevel=1.-smoothstep(.004,.026,edge);
      float facet=.14+.47*step(.16,cut)+.17*step(-.68,cut)+.2*step(.56,p.x);
      facet+=.21*step(.065,p.x-.24*p.y-.55*p.z);
      float ice=pow(1.-min(1.,abs(p.x-.24*p.y-.55*p.z-.065)),68.);
      float streak=pow(1.-min(1.,abs(p.z-.49*p.y+.22*plane.x-.14)),82.);
      float value=clamp(.42+.54*normal.x-.18*normal.y+mineral.r*.23,0.,1.);
      float ripple=texture2D(veins,uv*2.8+mineral.rg*.13).r;
      float vein=abs(plane.y+abs(plane.x)*.44-.28*mineral.r-.13*ripple+.32);
      float seam=.91*pow(max(0.,1.-vein),28.);
      value=clamp(value+(mineral.g-.5)*.52+.35*step(.45,p.z),.01,1.);
      vec3 aqua=mix(vec3(.001,.18,.23),vec3(.007,1.,.92),value);
      aqua=mix(aqua,vec3(.04,.45,1.)*(.3+value),${boss?'.85':'.10'});
      aqua=mix(aqua,vec3(.32,.15,.96)*(.3+value),dusk*.72);
      outgoingLight=aqua*(.28+.75*facet)+.13*skyRef*skyRef+vec3(.76,1.,1.)*(bevel*1.45+caustic*(.22+spark)+spark*.73+seam+.46*ice+.35*streak);
      ${studioOn() ? `
      // Fractured frost planes refract differently as the octahedron turns.
      vec2 faceUV=plane*.63+.11*ray.xy;
      float shard=texture2D(veins,faceUV*.65).g-.5;
      float core=plane.y+.1+.47*shard-.26*abs(plane.x)+.11*(ripple-.5);
      float fracture=exp(-abs(core)*31.)+.48*exp(-abs(core+.2-.21*shard)*71.);
      float lace=texture2D(veins,faceUV*2.4).b;
      outgoingLight*=.54+.42*smoothstep(-.17,.12,core)+.18*step(.05,shard);
      outgoingLight+=vec3(.65,1.,.96)*(fracture*(.67+.33*lace)+.56*pow(lace,24.)*smoothstep(.03,.3,core));
      outgoingLight+=vec3(.035,.27,.19)*smoothstep(-.1,.19,shard);
      ` : ''}
      outgoingLight+=vec3(.57,.86,.87)*(1.-smoothstep(-.94,-.14,jewel.y));
        ${masterOn()?prism:''}
      ${atelierOn()?iceVeins:''}
      ${atelierOn()&&boss?`
        vec3 azure=mix(vec3(.002,.14,.33),vec3(.046,.73,.92),.45+.4*normal.x+.13*shard);
        outgoingLight=.28*outgoingLight+azure*(.48+.47*step(.0,plane.x))
             +vec3(.23,.46,.53)*pow(clamp(.28-jewel.y,0.,1.),2.)+.66*bevel;
      `:''}
      #include <opaque_fragment>`);
  };
}

export function crown(kit,x,z,r) {
  for (let i=0;i<3;i++){
    const radius=r*(1-i*.24), h=.5+i*.45;
    kit.drum(masterOn() && i===2?'jasper':'alabaster',i===1?0xabc2ce:0xfffcf5,x,h-.239,z,radius,radius+.05,.475,56);
    kit.hoop('gold',0xffdd9a,x,h,z,radius,.083,0,Math.PI/2,64);
    kit.hoop('gold',0xffdd9a,x,h-.343,z,radius+.04,.036,0,Math.PI/2,64);
    kit.hoop('gilt',0xffdd9a,x,h+.002,z,radius-.21,.028,0,Math.PI/2,64);
    for(let k=0;k<12;k++){
      const a=tau*k/12+i*.26;
      kit.ball('gold',0xffcc7d,x+Math.cos(a)*radius,h-.17,z+Math.sin(a)*radius,.068,.86);
    }
  }
  kit.drum('well',0xc2fff9,x,1.46,z,1.12,1.12,.07,48);
  kit.hoop('gold',0xffdd99,x,1.5,z,1.13,.052,0,Math.PI/2,52);
}

// Polished turquoise cabochons and dark jasper share their environment with the floor.
export function enamel(mat,rock=false) {
  mat.customProgramCacheKey=()=>rock?'cut-jasper':'cabochon';
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',rock?`
      vec3 n=normalize(normal);
      float edge=pow(1.-abs(dot(n,normalize(vViewPosition))),3.);
      outgoingLight=mix(outgoingLight,vec3(.026,.032,.066),${masterOn()?'.83':'.45'})+edge*vec3(.048,.063,.094);
      #include <opaque_fragment>`:`
      vec3 v=normalize(vViewPosition);
      vec3 r=reflect(-v,normal);
      float bright=pow(max(0.,dot(normal,normalize(vec3(-.48,.55,.75)))),24.);
      float highlight=pow(max(0.,dot(normal,normalize(vec3(-.37,.54,.78)))),98.);
      float rim=pow(1.-abs(dot(normal,v)),1.6);
      vec3 body=mix(vec3(.001,.24,.31),vec3(.05,.96,.93),1.-smoothstep(-.42,.74,r.y));
      outgoingLight=body+vec3(.82,1.,1.)*(bright*.85+highlight+rim*.8);
      #include <opaque_fragment>`);
  };
}

// The golden threads are lit by the same day timer as the original shader.
// At night or just before switching, the warning and gap take precedence.
export function lightSilk(mat,center) {
  mat.uniforms.altar={value:new THREE.Vector2(...center)};
  mat.fragmentShader='uniform vec2 altar;\n'+mat.fragmentShader.replace('float blink=',`
    vec2 a=q-altar;
    float radius=length(a);
    float u=atan(a.y,a.x)*8.;
    float wave=sin(u*2.)*.29+sin(u*4.)*.09;
    float lineDist=abs(fract((radius+wave)*.74)-.5);
    float lace=1.-smoothstep(.005,.024,lineDist);
    float glimmer=pow(.5+.5*sin(u+time*.6),5.);
    float beam=pow(max(0.,.5+.5*cos(u*2.+time*.33)),18.);
    float dust=step(.945,texture2D(noise,q*.51+time*.002).r);
    beam+=dust+pow(.5+.5*sin(97.*u),5.)*.48;
    light=mix(light,vec3(.96,.64,.20),.42)+vec3(.09,.11,.06)*(lace*2.+glimmer+beam);
    ${studioOn() ? `
    float lattice=abs(fract((q.x+q.y)*.71)-.5);
    float fret=abs(fract((radius+.14*sin(u))*.82)-.5);
    light*=vec3(.91,.82,.7)*(.79+.32*n);
    ${masterOn() ? 'float boundary=min(abs(radius-5.2),abs(radius-7.8)); light=mix(light,vec3(.96,.84,.63),.69)+vec3(.34,.28,.17)*exp(-boundary*5.)+.087*vec3(plank*seam);' : ''}
    light+=vec3(.36,.30,.20)*(exp(-fret*43.)+.42*exp(-lattice*38.)+.8*lace);
    ${atelierOn()?brocade:''}
    ` : ''}
    float blink=`);
}

export function glowWell(mat,night,boss) {
  mat.customProgramCacheKey=()=> 'altar-well-'+boss;
  mat.onBeforeCompile=s=>{
    s.uniforms.dusk=night;
    s.vertexShader='varying vec2 well;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwell=uv-.5;');
    s.fragmentShader='uniform float dusk; varying vec2 well;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float r=length(well)*2.;
      float aura=1.-smoothstep(.04,.91,r);
      float t=atan(well.x,well.y);
      float caustic=.38+.34*cos(29.*r+sin(t*8.))+.23*sin(53.*t);
      vec3 edge=mix(vec3(.025,.36,.43),vec3(.95,.39,.038),${boss?'1.':'0.'});
      outgoingLight=mix(edge,vec3(.23,.12,.57),dusk)+vec3(.99,.93,.63)*(aura*1.44+.28*caustic);
      #include <opaque_fragment>`);
  };
}
