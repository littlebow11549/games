// EW-MASTER-R2. Cantilevers are hung from the outside of the original walls.
// All images are borrowed from the resident district or memory pool.
import * as THREE from 'three';
import { atelierOn } from '../core/config.js';

const ink=0x19283a,slate=0x34526b,azure=0x2a92be,teal=0x247777,bronze=0xb77a3c,gold=0xffcf74;
const mint=0x8afffa,flame=0xffae4b,bone=0xd5c4a4,sky=0x75beff;
const vert=`
  attribute vec4 surface;
  varying vec4 paint;
  varying vec3 place;
  varying vec2 st;
  void main(){
    paint=surface;place=position;st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const frag=`
  uniform sampler2D story;
  uniform vec2 hero;
  varying vec4 paint;
  varying vec3 place;
  varying vec2 st;
  void main(){
    vec3 V=normalize(cameraPosition-place);
    vec3 N=normalize(cross(dFdx(place),dFdy(place)));
    // Project the camera ray through this fragment to the player's height.
    // Thin the foreground only when it crosses their silhouette.
    vec2 foot=place.xz-V.xz*(place.y-.84)/max(.12,V.y);
    float fade=smoothstep(.63,1.72,length(foot-hero));
    if(fade<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))>fade*.88+.12) discard;
    vec3 L=normalize(vec3(-.43,.82,.54));
    float edge=pow(1.-abs(dot(N,V)),3.);
    float gloss=pow(max(0.,dot(N,normalize(V+L))),22.);
    vec2 plane=abs(N.y)>.7?place.xz:vec2(place.x+.56*place.z,place.y);
    vec3 chip=texture2D(story,fract(plane*vec2(.093,.15))).rgb;
    float light=.48+.77*max(0.,dot(N,L));
    vec3 c=paint.rgb*(light+.43*min(.8,chip.g*3.))*(.57+.53*smoothstep(.05,3.,place.y));
    c+=vec3(.91,.76,.54)*gloss*.65+vec3(.15,.37,.54)*edge;
    if(paint.a>.5)c=paint.rgb*1.53;
    if(paint.a>1.5){
      vec3 image=texture2D(story,clamp(st+.028*V.xy,.012,.988)).rgb;
      c=image*1.17+paint.rgb*(edge*.38+.055);
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`;

// Project the actual silhouettes onto a low resolution, room-clipped atlas.
// This gives every brace and cable a sun shadow without a shadow-camera pass.
function castSheet(keep,count){
  const atlas=document.createElement('canvas'),n=256,rows=Math.ceil(count/4);
  atlas.width=n*4;atlas.height=n*rows;
  const c=atlas.getContext('2d');
  c.fillStyle='#000';c.fillRect(0,0,atlas.width,atlas.height);
  const map=keep(new THREE.CanvasTexture(atlas));
  map.name='AtriumSunMask';map.flipY=false;
  const xyz=[],uv=[],loc=[];
  function begin(r,i){
    const x=i%4,y=Math.floor(i/4);
    c.save();c.translate(n*x,n*y);c.beginPath();c.rect(0,0,n,n);c.clip();
    c.scale(n/r.w,n/r.h);c.translate(-r.x0,-r.z0);c.fillStyle='#fff';
    for(const lift of [.021,2.46])for(const [u,v] of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){
      xyz.push(r.x0+u*r.w,lift,r.z0+v*r.h);
      uv.push((x+.009+.982*u)/4,(y+.009+.982*v)/rows);
      loc.push((u-.5)*r.w,(v-.5)*r.h,i);
    }
  }
  function polygon(a,b,d,e){
    c.beginPath();
    for(const p of e?[a,b,d,e]:[a,b,d])c.lineTo(p[0]+.57*p[1],p[2]+.78*p[1]);
    c.closePath();c.fill();
  }
  function finish(root,zone,time,hero,stage){
    const geo=keep(new THREE.BufferGeometry());
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('localCoord',new THREE.Float32BufferAttribute(loc,3));
    const material=keep(new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,defines:{DISTRICT:zone},uniforms:{maskMap:{value:map},time,hero:{value:hero}},
      vertexShader:`
        attribute vec3 localCoord;
        uniform vec2 hero; varying float airLayer; varying vec2 sheetUV,sheetWorld; varying vec3 localPt;
        varying vec2 st;
        void main(){
          st=uv;localPt=localCoord;
          airLayer=step(1.,position.y);
          sheetUV=fract(uv*vec2(4.,${rows}.));
          sheetWorld=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D maskMap; uniform float time;
        uniform vec2 hero; varying float airLayer; varying vec2 sheetUV,sheetWorld; varying vec3 localPt;varying vec2 st;
        float ridge(float x,float width){return 1.-smoothstep(.05*width,width,abs(x));}
        void main(){
          float sunMask=texture2D(maskMap,st,.65).r;
          float fringe=texture2D(maskMap,st,2.2).r;
          vec2 p=localPt.xy;
          float salt=localPt.z*4.22;
          float edgeGap=min(min(sheetUV.x,sheetUV.y),min(1.-sheetUV.x,1.-sheetUV.y));
          float clearance=smoothstep(.85,2.65,length(hero-sheetWorld+vec2(0.,1.35)));
          float t=time*.45;
          float roll=sin(p.x*.78+p.y*.51+t+salt);
          float contact=ridge(abs(p.x)-4.52,2.48)*ridge(p.y+2.68,3.08);
          float shade=.51*sunMask+.22*fringe+.19*contact;
          // A second sheet intersects the light volume above the deck.
          // The shaft broadens toward the camera and fades over the player.
          float mid=airLayer;
          float x=p.x-.62*p.y+1.63+sin(salt)*1.48+1.38*mid;
          float spread=clamp(1.+.048*p.y,.62,1.62);
          float q=x/spread;
          float across=p.y+.41*p.x;
          float pattern=sin(1.74*p.y+roll*2.3+t)+cos(2.11*p.x+.86*t)+.44*sin(6.1*p.x+2.31*p.y);
          float dust=.75+.25*sin(46.*p.y+sin(31.*p.x)+.53*t);
          float dapple=.68+.24*roll+.12*pattern;
          float raking=ridge(q,4.28),bar=ridge(q+.74,1.27);
          float blade=ridge(q-1.22,.34)+.58*ridge(q+2.42,.29)+.26*ridge(q-.63,.12);
          float lit=raking*.36+bar*.60+blade*.76;
          float top=1.-smoothstep(-7.,7.,p.y);
          vec3 hue;
          vec3 dark=vec3(.003,.019,.056);
          float gleam;
          #if DISTRICT==0 || DISTRICT==1
            // Golden-hour light passing through a transverse roof girder,
            // a pair of diagonal braces and irregularly spaced mullions.
            float span=mod(across+salt,5.37)-2.685;
            float pane=mod(q+2.2,1.89)-.945;
            float edge=.034+.012*abs(p.y);
            float lattice=ridge(max(.0,abs(span)-.118),edge)
              +ridge(max(.0,abs(pane)-.05),edge)
              +ridge(max(.0,abs(abs(span)-.81*q-1.43)-.05),edge+.012);
            float block=min(1.,lattice)*raking*(1.-mid);
            float sunPatch=lit*(1.-.82*block);
            float glint=pow(max(0.,.54*roll+.36*pattern),4.)*dust;
            #if DISTRICT==0
              hue=mix(vec3(1.,.26,.048),vec3(1.,.81,.42),clamp(lit*.85+.21,0.,1.));
              gleam=(.34+.31*top)*sunPatch*(.62+.32*dapple)+contact*.17+.08*glint;
              dark=vec3(.008,.019,.079);
            #else
              float heat=ridge(length(p)-3.3,1.16);
              hue=mix(vec3(1.,.3,.05),vec3(1.,.74,.36),min(1.,sunPatch));
              gleam=heat*(.05+.02*roll)+contact*(.12+.05*roll)+.25*sunPatch; // The turbine stays visible.
              dark=vec3(.011,.014,.036);
            #endif
            shade+=.32*block+.17*(1.-raking);
          #elif DISTRICT==4
            // Spectral highlights split at the edge of each suspended prism.
            float streak=ridge(q+1.53,.19)+.69*ridge(q-1.,.085)+.52*ridge(q+1.19,.047);
            float flare=ridge(p.y-.65*p.x+2.56,2.08)*raking;
            hue=mix(vec3(.12,.48,1.),vec3(.74,.25,1.),smoothstep(-1.15,.43,q));
            hue=mix(hue,vec3(.74,.97,1.),min(1.,streak+flare*.37));
            gleam=lit*.39+streak*.25+.29*flare+.11*contact;
            shade+=.24*(1.-raking);
          #else
            // Refracted waves: intersect two independently drifting wave
            // fields. The finest highlights disappear inside the pilings' shade.
            vec2 water=p*.90+vec2(.17*t,-.08*t);
            water+=.41*sin(water.yx*1.87+vec2(t,-t))+.14*sin(3.8*water+.31*roll);
            float a=sin(2.96*water.x+1.03*water.y+t*.32);
            float b=sin(-.47*water.x+3.68*water.y-t*.23);
            float c=sin(2.81*water.x-2.32*water.y+.17*t);
            float web=ridge(min(abs(a-b)+max(0.,c-a),min(abs(b-c)+max(0.,a-b),abs(c-a)+max(0.,b-c))),.23);
            float curtain=.5+.5*sin(5.8*q+.46*roll+.7*t+1.43*sin(2.66*q-.67*t));
            float caustic=web*(.08+.06*dust)*(.35+.65*raking); // Keep the room's own floor art readable.
            hue=mix(vec3(.024,.53,.88),vec3(.49,1.,.93),min(1.,web+bar+.58*curtain));
            gleam=caustic+(.24+.33*curtain)*lit*(.62+.39*top)+contact*.12;
            shade+=.15*(1.-raking);
            lit*=.48+.62*curtain;
          #endif
          float margin=smoothstep(.0,.09,edgeGap);
          if(mid>.5){
            vec2 drift=p*vec2(2.6,2.1)+vec2(.11*sin(t+p.y),-.29*t);
            vec3 hash=fract(floor(drift).xyx*vec3(.101,.121,.142));
            hash+=dot(hash,hash.yzx+17.19);
            vec2 center=.17+.65*fract((hash.xy+hash.yz)*hash.zx);
            float motes=ridge(length(fract(drift)-center),.088)*step(.53,center.x);
            float mist=(.083+.20*top)*lit+.78*motes*(.24+.76*raking);
            gl_FragColor=vec4(mix(hue,vec3(1.,.98,.81),motes),min(.73,mist)*margin*clearance);
          }else{
            gleam=clamp(gleam,.0,.61);
            shade=clamp(shade,.0,.73);
            float alpha=shade+(1.-shade)*gleam;
            vec3 light=(hue*gleam*(1.-shade)+dark*shade)/max(.001,alpha);
            gl_FragColor=vec4(light,alpha*margin);
          }
          #include <colorspace_fragment>
        }`
    }));
    const o=new THREE.Mesh(geo,material);
    o.onBeforeRender=()=>{const h=stage.g.party.active;hero.set(h.x,h.z);};
    o.name='AtriumCast';o.renderOrder=-5.6;root.add(o);
  }
  return {begin,polygon,end:()=>c.restore(),finish};
}

function dressRoom(root,keep,shadow,r,i,zone,mat,hero,stage){
  const pos=[],surface=[],uv=[],tone=new THREE.Color();
  const mirror=zone===4,reef=zone===3,port=zone===2,hot=zone===1;
  const boss=r.type==='boss',shop=['shop','market','rest','village','boathouse'].includes(r.id);
  let side=1,px=0,pz=0;
  function point(a){return [px+side*a[0],a[1],pz+a[2],a[3]||0,a[4]||0];}
  function face(color,mode,a,b,c,d){
    const A=point(a),B=point(b),C=point(c),D=d&&point(d);
    tone.setHex(color);
    for(const v of D?[A,B,C,A,C,D]:[A,B,C]){
      pos.push(v[0],v[1],v[2]);surface.push(tone.r,tone.g,tone.b,mode);uv.push(v[3],v[4]);
    }
    shadow.polygon(A,B,C,D);
  }
  function tube(a,b,R,color,mode=0,tip=R,n=5){
    const dir=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize();
    const u=new THREE.Vector3(0,0,1);
    if(Math.abs(dir.z)>.93)u.set(1,0,0);
    u.cross(dir).normalize();
    const v=dir.clone().cross(u);
    function pt(j,p,w){
      const angle=j*Math.PI*2/n,x=w*Math.cos(angle),y=w*Math.sin(angle);
      return [p[0]+x*u.x+y*v.x,p[1]+x*u.y+y*v.y,p[2]+x*u.z+y*v.z];
    }
    for(let j=0;j<n;j++)face(color,mode,pt(j,a,R),pt(j+1,a,R),pt(j+1,b,tip),pt(j,b,tip));
  }
  function vertical(x,z,y,h,w,col,mode=0,top=w){
    tube([x,y,z],[x,y+h,z],w,col,mode,top,9);
  }
  function lantern(x,y,z,s,color){
    for(const [a,h,b,t,c,f] of [[0,.17,.04,.34,bronze,0],[.17,.1,.36,.31,gold,0],[.27,.56,.26,.32,color,1],[.83,.09,.4,.41,ink,0],[.92,.33,.41,.05,bronze,0]]){
      vertical(x,z,y+a*s,h*s,b*s,c,f,t*s);
    }
    for(const dx of [-1,1])tube([x+dx*s*.22,y+s*.24,z+.15*s],[x+dx*s*.27,y+s*.85,z+.19*s],s*.033,ink);
  }
  function fan(a,angle,len,n,color){
    const b=[a[0]+len*Math.sin(angle),a[1]+len*Math.cos(angle),a[2]+len*.13];
    tube(a,b,.023*(n+1),n?color:0xffc18f,n?0:1,.023*(n+.2),4);
    if(n){fan(b,angle-.44,len*.74,n-1,color);fan(b,angle+.67,len*.79,n-1,color);}
  }
  function lens(x,y,z,w,h,k){
    const corners=[[-1,-.42],[-.8,.36],[-.26,.97],[.87,.66],[1,-.11],[.35,-.98]];
    const pt=([a,b],scale,depth)=>[x+w*(a+.36*b)*scale,y+h*b*scale,z+(.42*a-.63*b)*scale+depth,.5+.39*a,.53+.41*b];
    for(let j=0;j<6;j++){
      const a=corners[j],b=corners[(j+1)%6];
      face(sky,2,pt(a,.89,0),pt(b,.89,0),[x,y,z+.08,.5,.53]);
      face(j%2?0x4b9eec:0xbccaff,0,pt(a,.89,0),pt(b,.89,0),pt(b,1,-.1),pt(a,1,-.1));
      face(k?sky:gold,1,pt(a,.97,-.07),pt(b,.97,-.07),pt(b,1,-.1),pt(a,1,-.1));
      face(0x253471,0,pt(a,1,-.1),pt(b,1,-.1),pt(b,1,-.38),pt(a,1,-.38));
    }
  }
  shadow.begin(r,i);
  for(side of [-1,1]){
    // Keep the rig at a navigable height and attach its far end beyond
    // the wall. Stagger each half rather than stamping a mirrored pair.
    const reach=boss?6.81:4.59;
    px=r.cx+side*reach;
    pz=r.cz+Math.max(-r.h*.31,-2.87)+side*(.78+.94*Math.sin(i*2.73))+(i%3-.71);
    const far=Math.max(1.17,r.w/2+.78-reach);
    const dy=.24*Math.cos(i*1.3+side),top=3.62+dy;
    const cold=side>0,accent=hot?flame:reef?mint:port||shop?flame:cold?mint:flame;
    if(mirror){
      lens(.31,2.49+dy,0,1.06,1.28,0);
      lens(-.33,1.07+dy,.67,.32,.52,1);
      for(let j=0;j<5;j++){
        const z=-1.3+j*.68,y=2.32+.97*Math.sin(z),x=.48-1.25*Math.cos(z);
        tube([x,y,z],[x,y+.43,z],.085,sky,1,.001,4);
        tube([x,y,z],[x,y-.22,z],.085,azure,0,.001,4);
      }
      let prev;
      for(let j=0;j<=18;j++){
        const a=(j-9)*.178;
        const v=[1.55-2.25*Math.cos(a),1.65+.76*a,1.61*Math.sin(a)];
        if(prev)tube(prev,v,.056,j%4?gold:sky,0,.056,4);
        prev=v;
      }
      continue;
    }
    // A stone pier, bronze rings, and high-level structural bracing.
    const post=reef?teal:port?0x724535:ink;
    vertical(far,0,-.7,top+1.55,.38,post,0,.29);
    for(const y of [.31,top-.77,top+.31])vertical(far,0,y,.19,.43,bronze);
    if(reef){
      const h=top-.26;
      for(let j=0;j<8;j++){
        const t=j/8,a=Math.PI*t/2,b=Math.PI*(j+1)/16;
        const curve=(v,d)=>[far-(far+.12)*Math.sin(v),h-1.6*Math.cos(v)+d,0];
        tube(curve(a,0),curve(b,0),.28,j%3?teal:paleStone,0,.28,7);
        tube(curve(a,.12),curve(b,.12),.31,bronze,0,.31,7);
        tube(curve(a,.49),curve(b,.49),.046,mint,1);
      }
      fan([.07,h+.27,.03],-.35,.65,4,0xff5e5c);
      fan([.57,h+.36,-.32],.63,.71,3,0xd24b92);
      lantern(-.11,h-1.13,.05,.89,mint);
      continue;
    }
    const col=port?0x723a24:slate;
    for(const z of [-.36,.36]){
      tube([far,top,z],[-.24,top,z],.16,col,0,.15,5);
      tube([far,top+.14,z],[-.24,top+.14,z],.048,gold);
      tube([far,top-.94,z],[.2,top-.12,z],.084,bronze);
    }
    if(hot){
      for(let k=0;k<2;k++){
        const y=top+.38*k;
        tube([far,y,-.16],[-.32,y,-.16],.21,k?bronze:ink,0,.21,8);
        for(let j=0;j<far;j+=.83)tube([j,y,-.16],[j+.11,y,-.16],.274,k?gold:flame,k?0:1,.274,8);
      }
      vertical(-.21,0,top-1.37,2.03,.52,ink);
      for(let j=0;j<4;j++)vertical(-.21,0,top-1.25+j*.36,.12,.55,j<3?flame:gold,j<3?1:0);
      for(const dx of [-1,0,1])tube([dx*.31-.21,top-1.36,.52],[dx*.31-.21,top+.13,.52],.05,bronze);
      vertical(-.21,0,top+.66,.4,.6,bronze,0,.01);
    }else{
      if(!port){
        const n=Math.ceil(far/.69);
        for(let j=0;j<n;j++){
          const a=far*j/n,b=far*(j+1)/n;
          tube([a,top+.03,-.36],[a,top+.03,.36],.081,bronze);
          tube([a,top-.07,.33],[b,top+.05,-.33],.036,bone);
        }
      }
      const y=top-1.78;
      tube([-.16,top,.22],[-.16,y+.66,.22],.042,ink);
      lantern(-.16,y,.22,.79,accent);
      if(port||shop){
        for(let j=0;j<6;j++){
          const a=.07+j*.47,sag=.39*Math.sin(j*.62);
          const b=a+.47;
          tube([a,top-sag,0],[b,top-.39*Math.sin((j+1)*.62),0],.033,bone);
          face([0xba433b,bone,0x417997][(i+j)%3],0,[a,top-sag,0],[b,top-.39*Math.sin((j+1)*.62),0],[a+.24,top-sag-.65,.1]);
        }
      }else{
        for(const z of [-.22,.26]){
          let prev;
          for(let j=0;j<=9;j++){
            const a=j/9;
            const v=[-.15+far*a,top-.95*Math.sin(a*Math.PI),z];
            if(prev)tube(prev,v,.025,ink,0,.025,4);
            prev=v;
          }
        }
      }
    }
  }
  shadow.end();
  const geo=keep(new THREE.BufferGeometry());
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('surface',new THREE.Float32BufferAttribute(surface,4));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const mesh=new THREE.Mesh(geo,mat);mesh.name='Overhang_'+r.id;
  mesh.onBeforeRender=()=>{
    const h=stage.g.party.active;
    hero.set(h.x,h.z);
  };
  root.add(mesh);
}
const paleStone=0xb6dfdc;

export function atelierDistrict(root,stage,keep,time,chart,memory){
  if(!atelierOn())return;
  const zone=['1-1','1-2','2-1','2-2','6-1'].indexOf(stage.id);
  if(zone<0)return;
  const hero=new THREE.Vector2(),materials=new Map();
  const rooms=stage.map.rooms,shadow=castSheet(keep,rooms.length);
  for(const [i,r] of rooms.entries()){
    const key=zone===4?(r.id.startsWith('frag')?Number(r.id.slice(4)):i%5+1):0;
    if(!materials.has(key)){
      const tex=zone===4?memory.get(key).map:chart;
      materials.set(key,keep(new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:vert,fragmentShader:frag,uniforms:{hero:{value:hero},story:{value:tex}}})));
    }
    dressRoom(root,keep,shadow,r,i,zone,materials.get(key),hero,stage);
  }
  shadow.finish(root,zone,time,hero,stage);
}
