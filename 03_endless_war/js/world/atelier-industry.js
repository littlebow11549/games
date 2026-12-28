// EW-MASTER-R2. Stage-local additions. No loading, collision, camera or UI changes.
import * as THREE from 'three';
import { atelierOn } from '../core/config.js';

const steel = 0xacc8dd, dark = 0x333748, brass = 0xffc35f, porcelain = 0xf6e7d4;
const amber = 0xffc463, ice = 0x7be8ff, copper = 0xff6b1b;
const signs = [-1,1], pi = Math.PI;

// Existing batches keep their maps and normals. A broad reflected card and
// grazing rim separate polished metal from the rock, even under overcast sky.
function relight(mats, warm) {
  if (mats.brass.userData.atelier) return;
  mats.brass.userData.atelier = true;
  for (const role of ['steel','brass','rock','ceramic','wood','cloth']) {
    const mat = mats[role], old = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    const tone = role === 'brass' ? '1.,.52,.15' : warm ? '1.,.34,.1' : '.34,.56,1.';
    const metal = role === 'steel' || role === 'brass';
    mat.customProgramCacheKey = () => key + '-atelier-' + role + tone;
    mat.onBeforeCompile = function(shader,renderer) {
      old.call(this,shader,renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eyeDir = normalize(vViewPosition);
        vec3 env = reflect(-eyeDir, normal);
        float edgeLight = pow(1.0 - abs(dot(normal,eyeDir)), 3.0);
        float stripLight = exp(-abs(env.y+.28*env.x-.48)*13.);
        vec3 cardTint = vec3(${tone});
        outgoingLight += diffuseColor.rgb * vec3(.27,.26,.33);
        outgoingLight += cardTint * (.39 * edgeLight + .23 * stripLight) * ${metal ? '1.' : '.29'};
        outgoingLight += cardTint * ${warm ? '.072' : '.036'} * max(0., -normal.y+.22);
        #include <opaque_fragment>`);
    };
  }
}

// Light volumes, coronae, lightning forks and moving ore streams. One depth-
// tested translucent mesh per room. Coordinates inherit the deck's transforms.
function lights(r, deck, keep, clock) {
  const pos=[],uv=[],kind=[],color=[];
  function ribbon(a,b,half,foot,tint,mode) {
    const rgb = new THREE.Color(tint);
    for (const [s,t] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]) {
      const [x,y,z] = t?b:a;
      pos.push((x-r.cx+s*(t?foot:half))/r.w,y,(z-r.cz)/r.h);
      uv.push(s,t); kind.push(mode); color.push(rgb.r,rgb.g,rgb.b);
    }
  }
  function halo(x,y,z,q,tint) {
    ribbon([x,y+q*.75,z-q*.65],[x,y-q*.75,z+q*.65],q,q,tint,1);
  }
  function build() {
    const geo = keep(new THREE.BufferGeometry());
    for (const [name,values,size] of [['position',pos,3],['uv',uv,2],['mode',kind,1],['tint',color,3]])
      geo.setAttribute(name,new THREE.Float32BufferAttribute(values,size));
    const mat=keep(new THREE.ShaderMaterial({
      uniforms:{ t:clock.time }, transparent:true, depthWrite:false, side:THREE.DoubleSide,
      blending:THREE.AdditiveBlending, forceSinglePass:true,
      vertexShader:`attribute float mode; attribute vec3 tint;
        varying vec2 st; varying float m; varying vec3 c;
        void main(){ st=uv;m=mode;c=tint; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`uniform float t; varying vec2 st; varying float m; varying vec3 c;
        float hash1(float n){return fract(sin(n*75.27)*179.54);}
        float jag(float n){return mix(hash1(floor(n)),hash1(floor(n)+1.),fract(n))-.5;}
        void main(){
          float y=st.y,x=st.x, gain;
          vec3 col=c;
          if(m<.5){
            gain=pow(max(0.,1.-x*x),2.)*pow(max(0.,1.-y),.76)*.36;
            gain*=.86+.14*sin(37.*x+t*.8+sin(23.*x));
          }else if(m<1.5){
            float d=length(vec2(x,2.*y-1.));
            gain=max(0.,exp(-4.*d)-.019)*.82;
          }else if(m<2.5){
            float n=floor(t*3.)*83.;
            float dist=abs(x-sin(3.14159*y)*(.92*jag(7.*y+n)+.44*jag(21.*y+n)+.23*jag(47.*y+n)));
            gain=(exp(-8.*dist)*.49+exp(-39.*dist)*1.9)*(.58+.42*cos(t*5.+y));
            col=mix(c,vec3(1.),exp(-19.*dist));
          }else{
            float flow=.56+.33*sin(x*33.+sin(y*5.-t*3.))+.11*sin(17.*y-t*6.+x*21.);
            gain=(1.-smoothstep(.6,1.,abs(x)))*(.38+.65*flow);
            col=mix(c,vec3(1.,.81,.28),flow*flow);
          }
          gl_FragColor=vec4(col,gain);
        }`
    }));
    const obj = new THREE.Mesh(geo,mat);
    obj.name='LuminousAir_'+r.id; obj.renderOrder=1; deck.add(obj);
  }
  return { ribbon,halo,build };
}

function station(k,fx,x,z,s,scale,tower,charge) {
  const h = scale;
  k.drum('steel',dark,x,h*.36,z,.55,.77,h*1.28,8);
  k.drum('ceramic',porcelain,x,.38,z,.67,.85,.72,8);
  k.drum('ceramic',0x306ba2,x,h*.52,z,.53,.66,h*.54,10);
  for (const t of [.28,.79,.94]) {
    k.drum('brass',brass,x,h*t,z,.76,.72,.14,10);
    k.drum('glow',ice,x,h*t+.09,z,.69,.69,.062,10);
  }
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    k.box('ceramic',porcelain,x+.65*Math.sin(a),h*.56,z+.65*Math.cos(a),.14,h*.52,.15,a,-.09);
  }
  k.drum('ceramic',porcelain,x,h*.87,z,.6,.83,h*.16,10);
  k.drum('brass',brass,x,h+.23,z,.09,.46,.59,8);
  k.drum('glow',ice,x,h+.66,z,.024,.09,.46,6);
  fx.halo(x,h+.65,z+.08,1.3,ice);
  if(charge) {
    fx.ribbon([x+s*.6,h+5.8,z-.1],[x,h+.66,z],1.17,.58,0x9e83ff,2);
    fx.ribbon([x+s*2.1,h+3.9,z-.06],[x+s*.23,h+2.1,z],.74,.5,ice,2);
  }
  // Cantilevered roof in deep profile, with a luminous glass edge.
  const dir=s*1.9;
  k.beam('brass',brass,[x,h*.3,z],[x+dir,h*.79,z],.17);
  k.box('ceramic',porcelain,x+dir*.62,h*.8,z,2.65,.21,1.1,0,0,.12*s);
  k.box('glow',tower?ice:amber,x+dir*.62,h*.8,z+.56,2.65,.088,.05,0,0,.12*s);
  if(!tower) k.sheet(0xff5823,[x,h+.4,z],[x,h-.19,z],[x+dir,h+.03,z+.46],[x+dir*1.4,h+.31,z+.5],8,.12);
}

function viaduct(k,fx,r,h,tower) {
  // A suspended rail below the floating islands. The truss stays under the
  // undercarriage and the reflected windows don't read as traversable tiles.
  const z = r.z1+1.24;
  const p=(u,v)=>[r.cx+u,h+v+u*.16,z-u*.24];
  for(const v of [0,.5]) k.beam('steel',steel,p(-11,v),p(11,v),.25);
  k.beam('glow',amber,p(-11,.21),p(11,.21),.08);
  for(let i=-10;i<=10;i+=2) {
    k.beam('steel',steel,p(i,-.9),p(i-1,.44),.17);
    k.beam('steel',steel,p(i,-.9),p(i+1,.44),.17);
    if(i%4===0) k.beam('steel',steel,p(i,-4),p(i,-.7),.34);
  }
  for(let i=-3;i<3;i++) {
    const x=i*2.55;
    k.box('ceramic',porcelain,...p(x,1.06),2.48,.78,.78,.235,0,.158);
    if(tower) {
      k.box('ceramic',dark,...p(x,1.1),2.31,.85,.48,.235,0,.158);
    } else {
      // Offset a louvred service spine from the passenger cabin, leaving a
      // continuous ivory rain gutter and brass seam along the curved roof.
      k.box('steel',steel,...p(x,1.46),2.21,.11,.57,.235,0,.158);
      const [ax,ay,az]=p(x,1.15);
      k.box('ceramic',dark,ax+.09,ay,az+.375,2.31,.44,.075,.235,0,.158);
      k.box('brass',brass,ax+.095,ay-.27,az+.401,2.48,.088,.052,.235,0,.158);
      k.box('glow',amber,ax+.097,ay-.25,az+.422,2.34,.031,.03,.235,0,.158);
      for (const side of signs) {
        const u=x+side*.61;
        k.box('ceramic',0x5a6a8c,...p(u,1.56),.79,.085,.37,.235,0,.158);
        for(let j=-2;j<=2;j++) k.box('ceramic',steel,...p(u+j*.139,1.61),.054,.035,.34,.235,0,.158);
      }
      if(i===-1 || i===1){
        k.beam('brass',brass,p(x-.34,1.58),p(x+.27,1.94),.064);
        k.beam('steel',dark,p(x+.27,1.94),p(x-.18,2.24),.069);
        k.box('steel',dark,...p(x-.18,2.24),.13,.056,.89,.235,0,.158);
      }
    }
    for(let j=-2;j<=2;j++) {
      const a=p(x+j*.44,1.12);
      k.box('glow',ice,a[0]+.1,a[1],a[2]+(tower ? .4 : .436),.33,.31,.05,.235,0,.158);
    }
  }
  fx.halo(...p(7.5,1.38),1.14,amber);
}

// Exposed workings at the quarry rim. A kiln has a throat and falling metal,
// a winding tower has an elevated rail, twin wheels and an angled truss.
function works(k,fx,x,z,s,h,hot,ore) {
  const tint=hot?copper:amber;
  k.box('steel',dark,x,h*.24,z,1.84,h*1.65,.91);
  for (const dir of signs) {
    const px = x+dir*.79;
    k.box('steel',steel,px,h*.42,z+.47,.26,h*1.24,.33);
    for(const v of [.19,.8]) k.box('brass',brass,px,h*v,z+.51,.38,.22,.41);
    k.box('glow',tint,px,h*.49,z+.65,.072,h*.49,.04);
  }
  for(let i=0;i<4;i++) {
    k.box('steel',i%2?steel:dark,x,h*.8+i*.154,z,2.33-.16*i,.155,1.44,0,0,0);
  }
  if (hot) {
    k.box('glow',copper,x,h*.48,z+.49,1.24,h*.66,.12);
    fx.ribbon([x,h*.77,z+.55],[x,-.25,z+1.08],.64,.79,copper,3);
    fx.halo(x,.69,z+.94,2.7,copper);
    for (const d of signs) k.beam('brass',brass,[x+d*.63,h*.75,z+.57],[x+d*.36,h*.47,z+.72],.14);
    for(let i=0;i<3;i++){
      const u=x+s*(1.15+i*.48);
      k.drum('steel',steel,u,h*.48,z,.19,.22,h,9);
      k.drum('glow',amber,u,h*.96,z,.2,.2,.087,9);
    }
  } else {
    for (const dy of [.31,.69]) {
      k.box('steel',steel,x,h*dy,z+.54,1.33,.12,.14);
      k.beam('brass',brass,[x-.64,h*.31,z+.62],[x+.64,h*.69,z+.62],.115);
    }
    const u=x+s*2.64;
    for (const v of [-.41,.41]) k.beam('steel',steel,[x,h*.88+v,z],[u,h*.69+v,z],.16);
    for(let j=0;j<5;j++){
      const pt=n=>[x+s*.525*n,h*(.88-.038*n)+(n%2 ? .4:-.4),z];
      k.beam('brass',brass,pt(j),pt(j+1),.11);
    }
    for(const [dx,dy,radius] of [[0,.54,.55],[2.64,.67,.36]]) {
      const a=x+s*dx;
      k.drum('steel',dark,a,h*dy,z+.74,radius,radius,.25,12,0,pi*.5);
      k.hoop('brass',brass,a,h*dy,z+.88,radius*.84,.072,0,0,12);
      k.drum('glow',ore?0xffb9fe:amber,a,h*dy,z+.91,.116,.12,.08,8,0,pi*.5);
    }
  }
  // Floodlight and louvred reflector.
  k.box('steel',dark,x,h*.89,z+.7,1.65,.58,.25);
  for(let j=-2;j<=2;j++) k.box('glow',j%2?amber:0xfff7d4,x+j*.29,h*.89,z+.86,.25,.36,.085);
}

// Cutaway between the lips of the open pit: rock bedding, rail, truss,
// hanging pipes. The sill and ore troughs are below walkable ground.
function cutaway(k,fx,r,hot) {
  const z = r.z1+.84;
  for (const s of signs) {
    const x=r.cx+s*(r.w*.25+1);
    const len=r.w*.5-1.5;
    for (let i=0;i<3;i++) {
      k.box('rock', [0xb07d69,0x594457,0x885d53][i],x,-1.32-i*1.25,z+i*.71,len,1.76,.92);
      k.box('steel',steel,x,-.48-i*1.25,z+i*.71+.44,len,.25,.28);
      k.box('glow',hot?copper:amber,x,-.61-i*1.25,z+i*.71+.56,len,.074,.058);
    }
    for(let i=0;i<len;i+=1.27){
      const u=x-len/2+i;
      k.beam('steel',steel,[u,-.39,z+.5],[u+.57,-1.65,z+1.11],.15);
      k.beam('brass',brass,[u+1.18,-.39,z+.5],[u+.57,-1.65,z+1.11],.12);
    }
    const out = r.cx+s*3.34;
    k.drum('steel',dark,out,-1.89,z+.97,.34,.34,3.5,8,0,-.39);
    if(hot) fx.ribbon([out,-.42,z+.63],[out,-5,z+3.4],.35,.57,copper,3);
    fx.halo(out,-1.24,z+1.24,1.82,hot?copper:amber);
  }
}

// Bake broad shadow penumbrae and luminous falloff directly into each deck
// before upload. The emission ribbon and its landing patch share coordinates.
function exposure(r,deck,sys,beams,zone,fx) {
  const image=deck.material.map.image, c=image.getContext('2d');
  const warm=zone==='mine'||zone==='forge';
  c.save(); c.setTransform(image.width/r.w,0,0,image.height/r.h,0,0);
  const wash=(x,z,w,h,tone,angle=0)=>{
    c.save(); c.translate(x-r.x0,z-r.z0); c.rotate(angle); c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,tone);g.addColorStop(1,tone.slice(0,7)+'00');
    c.fillStyle=g; c.fillRect(-1,-1,2,2); c.restore();
  };
  for (const [x,z,q] of sys.solids) {
    if(x<r.x0||x>r.x1||z<r.z0||z>r.z1) continue;
    const a=Math.max(.32,q);
    wash(x+.52*a,z-.61*a,1.39*a,2.47*a,'#080b1ac7',.73);
    wash(x,z,1.43*a,1.15*a,'#030311cc');
    wash(x-.45*a,z+.91*a,1.29*a,.71*a,zone==='forge'?'#ffa04a4a':warm?'#ff661072':'#3ebefc7c');
  }
  for (const [x,z,height,aimX,aimZ,tone,tint] of beams) {
    wash(x,z,2.5,4.7,'#0b0618ae');
    // Red on the forge floor belongs to enemy warnings: amber light, and less of it.
    wash(aimX,aimZ,3.6,4.5,tone+(zone==='forge'?'48':'95'),.23);
    wash(aimX,aimZ,1.85,2,tone+(zone==='forge'?'30':'66'));
    fx.ribbon([x,height,z],[aimX,.052,aimZ],.38,2.59,tint,0);
    fx.halo(x,height,z+.15,1.68,tint);
  }
  for (const s of signs) {
    const x=r.cx+s*Math.min(6.7,r.w*.412);
    wash(x,r.cz,2.86,Math.min(10,r.h*.48),zone==='forge'?'#ffa04a34':warm?'#ff671874':'#359bff70');
  }
  c.restore();
}

// The smaller, forward-facing furnaces and pylons are tied to existing
// collision volumes. Their own light is local, never a full-screen overlay.
function accents(k,r,sys,fx,zone) {
  for (const [x,z,q,kind] of sys.solids) {
    if(x<r.x0||x>r.x1||z<r.z0||z>r.z1) continue;
    if (zone==='mine') {
      if (kind==='cage'||kind==='tower') continue;
      k.box('brass',brass,x,.18,z+q*.88,q*1.45,.098,.16);
      for(const s of signs) k.box('glow',amber,x+s*q*.58,.21,z+q*.98,.16,.092,.045);
      fx.halo(x,.33,z+q,1.25,amber);
    } else if (zone==='forge') {
      const y=({pillar:3.27,support:2.31,pump:1.85,anvil:1.12,tower:2.97,ore:.7})[kind]??.95;
      fx.halo(x,y+.11,z+.16,q*2.17,kind==='tower'?ice:copper);
    } else if (kind==='pillar'||kind==='rod'||kind==='anchor') {
      const y=({pillar:2.07,rod:2.66,anchor:1.72})[kind];
      k.hoop('glow',ice,x,y,z,q*.73,.027,0,pi/2,12);
      fx.halo(x,y,z,q*1.72,ice);
    }
  }
  if(zone==='tower') for(const drum of sys.drums) if(drum.room===r.id)
    fx.halo(drum.x,1.2,drum.z+.35,1.12,amber);
}

export function atelier(k,r,deck,zone,sys,mats,keep,clock) {
  if (!atelierOn()) return;
  const tower=zone==='tower',hot=zone==='forge',mine=zone==='mine',warm=mine||hot;
  const seed=[...r.id].reduce((n,c)=>n+c.charCodeAt(0),0);
  relight(mats,warm);
  const fx=lights(r,deck,keep,clock),beams=[];
  for(const s of signs) {
    const depth = Math.min(5.9,r.w*.32);
    const x=r.cx+s*depth, z=r.z0-(warm?1.24:.98);
    const h=2.47+((seed+s+2)%4)*.42;
    const charge=tower||['weather','bridge','echo','track','platform'].includes(r.id);
    if(!warm) station(k,fx,x,z,s,h,tower,charge);
    else works(k,fx,x,z,s,h,hot,r.id==='shaft');
    const hue=hot ? ['#ffa650',copper] : mine ? ['#ffb759',amber] :
      tower ? ['#73feec',0x6effde] : ['#83c9ff',ice];
    beams.push([x,h*(warm ? .89:.81),z+(warm ? .94:.76),r.cx+s*depth*.63,r.z0+r.h*.44,...hue]);
  }
  if(warm) cutaway(k,fx,r,hot);
  if(!warm && r.h<=12 && r.id!=='train') viaduct(k,fx,r,-5.4,tower);
  accents(k,r,sys,fx,zone);
  exposure(r,deck,sys,beams,zone,fx);
  fx.build();
}
