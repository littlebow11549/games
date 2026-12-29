import * as THREE from 'three';
// Kunlun • all placements are local to the existing platforms.
// Upper walkways are kept clear of door openings. Floor relief stays flush.
const jade=0x086773, ivory=0xffedd5, honey=0xffc367, lapis=0x123453;
const tau=Math.PI*2;
export function sunCourt(g) {
  const saved=new Map();
  if(g.sun) g.sun.userData.court=true;
  let last;
  return {
    cast(hero) {
      const actor=hero?.mesh;
      if(!actor || last===actor)return;
      last=actor;
      actor.traverse(m=>{
        if(m.isSkinnedMesh && m.name!=='EW_Ink' && !saved.has(m)){
          saved.set(m,m.castShadow);m.castShadow=true;
        }
      });
    },
    dispose(){
      if(g.sun)delete g.sun.userData.court;
      for(const [m,was] of saved)m.castShadow=was;
      saved.clear();
    }
  };
}

function pagoda(k,x,z,h) {
  k.drum('jasper',lapis,x,h-.12,z,.54,.46,.23,8);
  k.drum('gold',honey,x,h,z,.63,.59,.066,8);
  k.drum('ceramic',jade,x,h+.24,z,.18,.67,.44,8);
  for(let j=0;j<8;j++){
    const a=j*tau/8,u=Math.sin(a),v=Math.cos(a);
    k.beam('gold',honey,[x+.18*u,h+.46,z+.18*v],[x+.64*u,h+.035,z+.64*v],.041);
    k.beam('gold',honey,[x+.64*u,h+.035,z+.64*v],[x+.82*u,h+.19,z+.82*v],.055);
  }
  k.drum('gold',ivory,x,h+.62,z,.014,.19,.42,8);
  k.ball('turquoise',ivory,x,h+.52,z,.12);
}

export function cornice(k,r,x,h,z,last,i){
  if(!['core','boss','shadowpath'].includes(r.id) && i%2===0)pagoda(k,x,z,h);
  if(!last)return;
  const w=x-last.x, y=Math.min(h,last.h)-.41;
  if(w>4.9)return;
  const mid=x-w*.5;
  k.box('ceramic',jade,mid,y,z,w,.32,.3);
  for(const dy of [-.14,.14])k.box('gold',honey,mid,y+dy,z+.17,w,.05,.07);
  for(const s of [-1,1]){
    const end=mid+s*(w/2-.28);
    k.beam('gold',honey,[end,y-.7,z+.15],[end-s*.67,y-.14,z+.15],.096);
    k.box('gold',ivory,mid+s*.13,y,z+.19,.065,.3,.06,0,0,s*.63);
  }
  if(r.id==='boss'||r.id==='core')return;
  k.drum('gold',honey,mid,y-.28,z,.025,.025,.32,5);
  k.drum('glow',r.id==='shadowpath'?0x98edff:0xffca6e,mid,y-.59,z,.12,.148,.34,8);
  for(const dy of [-.4,-.79])k.drum('gold',honey,mid,y+dy,z,.16,.17,.065,8);
  k.drum('ceramic',0xcc3b20,mid,y-.99,z,.021,.067,.37,6);
}

// A clockwork gnomon, lacquer table settings and bronze-capped record sleeves.
export function detail(k,x,z,r,kind){
  if(kind==='rock'){
    for(let j=0;j<6;j++){
      const a=1+j*tau/6,u=Math.sin(a),v=Math.cos(a);
      k.beam('gold',honey,[x+u*r*.88,.45,z+v*r*.88],[x+.11+u*r*.45,1.18,z+v*r*.45],.042);
      k.hoop('gold',honey,x+.76*r*u,.79,z+.76*r*v,.139,.026,a,.1,10);
    }
  }
  if(['pillar','column','conduit','winch','orrery','dais','altar','gear','crystal'].includes(kind)){
    const d=r*(kind==='column'?1.27:1.1);
    k.drum('jasper',lapis,x,.046,z,d,d+.09,.075,16);
    k.hoop('gold',honey,x,.092,z,d,.037,0,Math.PI*.5,32);
    for(let j=0;j<8;j++){
      const a=j*tau/8, u=Math.sin(a),v=Math.cos(a);
      k.box('gold',honey,x+u*d,.093,z+v*d,.12,.07,.34,a);
      if(kind==='conduit'||kind==='column'||kind==='pillar'){
        k.beam('gold',ivory,[x+u*r*.96,.33,z+v*r*.96],[x+u*r*.79,1.52,z+v*r*.79],.046);
        k.box('ceramic',jade,x+u*r*.92,.71,z+v*r*.92,.19,.19,.05,a,0,.785);
      }
    }
  }
  if(kind==='desk'||kind==='terminal'||kind==='shelf'||kind==='gate'){
    const desk=kind==='desk',y=desk?.89:kind==='terminal'?1.1:1.92,w=kind==='terminal'?.62:.89;
    k.box('ceramic',jade,x,y,z,w*2,.08,.78);
    for(const s of [-1,1]){
      k.box('gold',ivory,x+s*w,y*.5,z+.37,.085,y,.07);
      k.box('gold',honey,x,y+.055,z+s*.37,w*2,.035,.06);
      if(desk){
        k.drum('gold',honey,x+s*.74,1.01,z,.065,.08,.65,8,0,1.57);
        k.box('alabaster',ivory,x+s*.51,1.01,z,.39,.026,.56);
        for(let j=0;j<4;j++)k.box('jasper',lapis,x+s*.5,1.03,z+j*.097-.15,.21,.023,.025);
      }
    }
    if(!desk&&kind!=='terminal')for(let j=-4;j<=4;j++){
      const px=x+.159*j;
      k.drum('ceramic',j%2===0?jade:0xab4a2c,px,y+.14,z,.081,.081,.56,7,0,1.57);
      k.drum('gold',honey,px,y+.14,z+.28,.07,.07,.055,7,0,1.57);
    }
  }
  if(kind==='truck'){
    for(const d of [-.67,0,.67])k.box('gold',honey,x+d,1.54,z,.064,.045,1.54);
    k.box('jasper',lapis,x,1.56,z,.58,.04,.58,Math.PI/4);
    k.box('glow',0x6bf5ff,x,1.59,z,.2,.038,.2,Math.PI/4);
  }
  if(kind==='orrery'||kind==='altar'||kind==='winch'){
    for(const s of [-1,1])k.hoop('gold',ivory,x,kind==='altar'?1.39:2,z,.62+.13*s,.032,s*.64,.38,32);
  }
}

export function marquetry(c,r,boss){
  const {id,w,h}=r;
  c.save();c.translate(w/2,h/2);
  const deep=id==='shadowpath', altar=id==='core'||id==='boss';
  const palette=c.createLinearGradient(-5,-2,6,3);
  ['#8a531f','#ffe095','#ad7842','#fff2cd','#88521b','#ffd378','#a9621d'].forEach((v,i)=>palette.addColorStop(i/6,v));
  const stroke=(p,s)=>{
    for(const [b,k] of [[1.8,'#281a1c'],[1,palette],[.23,'#ffefbf']]){
      c.strokeStyle=k;c.lineWidth=b*s;c.stroke(p);
    }
  };
  const petal=new Path2D('M0 0 C-.81 -.3 -1.01 -1.2 0 -2.19 C1.01 -1.2 .81 -.3 0 0Z M0 0 Q-.06 -.36 0 -1.82');
  const cloud=new Path2D('M-1.55 .12 Q-.58 .11 -.42 -.12 C-.07 -.58 .44 -.26 .24 -.08 Q0 .12 .02 -.16 M-.28 .14 Q.31 .11 .54 -.17 C.75 -.48 1.29 -.21 1.02 -.07 Q.83 .05 .85 -.12 M.11 .32 Q.91 -.05 1.6 .26 Q.87 .06 .11 .32Z');
  if(!altar&&!deep){
    const n=id==='crystal'||id==='observatory'?12:8;
    const radius=Math.min(w*.32,h*.34,4.18);
    for(let i=0;i<n;i++){
      c.rotate(tau/n);
      c.save();c.translate(0,-radius+.81);c.scale(.76,.76);
      c.fillStyle=boss?'#36244ec5':'#125558bf';c.fill(petal);stroke(petal,.052);
      c.beginPath();c.arc(0,-.68,.096,0,tau);c.fillStyle='#ffffd5';c.fill();
      c.restore();
    }
    for(const d of [radius-.47,radius-.30,radius+.34]){
      const p=new Path2D();p.arc(0,0,d,0,tau);stroke(p,.054);
    }
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    c.save();
    c.scale(s,t);c.translate(-w*.5+1,-h*.5+1);
    const key=new Path2D('M0 3.4V0H3.4 M.15 2.25H.6V1.83H.29V1.08H1.08V.29H1.83V.6H2.25V.15 M.24 .24H.77V.77H.24Z');
    stroke(key,.069);c.translate(2.02,1.96);c.rotate(-.77);stroke(cloud,.045);
    c.restore();
  }
  if(deep){
    for(const s of [-1,1]){
      c.save();c.translate(s*3.7,h*.23);c.scale(s*.98,.98);stroke(cloud,.049);c.restore();
    }
  }
  // The north colonnade silhouettes fall diagonally into the low sunset.
  const shadow=c.createLinearGradient(0,-h/2,0,-h/2+6);
  shadow.addColorStop(0,'#14142d83');shadow.addColorStop(1,'#19244800');
  c.fillStyle=shadow;
  for(let x=-w/2;x<=w/2;x+=w/Math.round(w/4)){
    c.beginPath();c.moveTo(x-.33,-h/2);c.lineTo(x+.33,-h/2);
    c.lineTo(x+4.42,-h/2+5);c.lineTo(x+3.54,-h/2+5);c.fill();
  }
  c.restore();
}

// Light and shadow are evaluated in world space, with screen derivatives
// reserved for the grazing highlights along slab edges and bevels.
export const skylight=`
  float strip = deck.x*.72 + deck.z*.39;
  float opening = smoothstep(-.53,.43,cos(strip+sin(deck.z*.66)*.32));
  float dapple = clamp(.23+.52*broad.r+.28*fine.g,0.,1.);
  vec3 blueShade = vec3(.53,.63,.85);
  vec3 sunlight = vec3(1.37,1.16,.96);
  vec3 canopy = mix(blueShade,sunlight,opening*.72+dapple*.27);
  outgoingLight*=mix(canopy,vec3(.73,.77,.93),dusk);
  float tilePhase=fract(sin(dot(floor(deck.xz/vec2(2.8,2.4)),vec2(37.,51.)))*138.21);
  float sheenLine=abs(viewRay.x+.183-(viewRay.z-.61)*.52+.022*(fine.g-.5)+.012*(tilePhase-.5));
  outgoingLight=mix(outgoingLight,base*vec3(.41,.47,.61)*(.76+.39*stria),dusk*.78);
  float beamSpec=exp(-sheenLine*22.)*.11+exp(-sheenLine*67.)*.34;
  float rake = pow(clamp(viewRay.z+.13,0.,1.),3.);
  outgoingLight+=mask*beamSpec*rake*(.17+.85*stria)*(.77+.23*tilePhase)*mix(vec3(1.1,.64,.27),vec3(.56,.69,1.),dusk);
  outgoingLight+=vec3(.24,.132,.03)*gilded*(.22+stria*.57);
  outgoingLight*=mix(.72,1.,mask);
`;

export const iceVeins=`
  vec2 br=vec2(plane.x*1.2,plane.y+.12);
  float fractureLine=br.y-.54*abs(br.x+.11)-.125*(mineral.g-.44)-.07*(ripple-.4);
  float sliver=br.x*.64+br.y*.39+shard*.11;
  float crest=exp(-abs(fractureLine)*47.)+.53*exp(-abs(sliver-.034)*80.);
  float planeLight=.28+.24*step(.018,sliver)+.35*step(-.27,fractureLine)+.14*ripple;
  float flaw=exp(-abs(fractureLine+.04-.09*sin(plane.x*19.))*29.);
  vec3 jadeStone=mix(vec3(.001,.075,.145),vec3(.002,.85,.79),planeLight);
  jadeStone+=vec3(.07,.45,.65)*smoothstep(.22,.82,-jewel.y);
  outgoingLight=mix(jadeStone,outgoingLight,.42)*(.50+.47*planeLight);
  outgoingLight+=vec3(.7,1.,1.)*(crest+bevel*.92+flaw*.46+ice*.39+.21*streak);
  outgoingLight+=vec3(.17,.47,.5)*pow(clamp(abs(dot(normal,v)),0.,1.),8.);
`;
export const brocade=`
  vec2 fineLine=abs(fract(q*vec2(.83,.56))-.5);
  float silkEdge=exp(-boundary*6.);
  float seamEdge=1.-smoothstep(.003,.031,min(fineLine.x,fineLine.y));
  float swirl=exp(-abs(sin(3.44*radius+sin(2.*u)*.28))*17.);
  float glints=pow(.5+.5*cos(u*.5+radius*.33-time*.23),18.);
  light=mix(vec3(.73,.49,.19),vec3(1.,.913,.72),n*.81+.12*glints);
  light+=vec3(.27,.26,.25)*silkEdge+vec3(.12,.11,.076)*(seamEdge+swirl*.69+lace*.35);
  light+=vec3(.19,.17,.12)*glints*(.26+.75*silkEdge);
`;

// Local additive bloom on the well only. It remains below the crystal and
// behind the player, with no full-screen pass or extra texture download.
export function altarFlare(root,keep,x,z,night,boss) {
  const material=keep(new THREE.ShaderMaterial({
    uniforms:{night,warm:{value:boss?1:0}},transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 xy;
      void main(){
        xy=position.xy*2.;
        vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
        gl_Position=projectionMatrix*(eye+vec4(position.xy*vec2(6.5,4.7),0.,0.));
      }`,
    fragmentShader:`varying vec2 xy;uniform float night,warm;
      void main(){
        float dist=length(xy);
        float flare=pow(1.-min(dist,1.),3.);
        float ray=exp(-abs(xy.y)*52.)*max(0.,1.-dist);
        vec3 tint=mix(vec3(.32,1.,.98),vec3(1.,.68,.18),warm);
        gl_FragColor=vec4(mix(tint,vec3(.46,.51,1.),night),flare*.97+ray*.29);
      }`
  }));
  const halo=new THREE.Mesh(keep(new THREE.PlaneGeometry()),material);
  halo.position.set(x,1.72,z+.47);halo.renderOrder=1;root.add(halo);
}
