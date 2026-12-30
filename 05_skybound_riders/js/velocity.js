import * as T from '../vendor/three/three.module.js';
import {clamp,damp,randomSeed,smooth} from './math.js?v=r54-world';

// A lens layer drawn once after the mirror. The envelope follows the same
// clock as thrust. A held key cannot keep retriggering the launch wave.
export function thrustEnvelope(){
  let phase=0,gain=0,burst=0,age=10,force=0,latch=0,rearm=0;
  let oldPhase=0,previousTime=0;
  return {
    get gain(){return gain;},get burst(){return burst;},get phase(){return phase;},
    // A short increase in field angle on each rising edge. Govern by
    // simulation time so a redraw, camera cut or pause cannot replay it.
    get kick(){return force*smooth(0,.095,age)*smooth(.48,.123,age);},
    get flash(){return force*smooth(.34,.074,age);},
    get age(){return age;},
    // Interpolate only continuous travel. A new press is visible in this frame.
    scroll(time){return phase-(phase-oldPhase)*clamp((previousTime-time)*90);},
    step(f,input,dt){
      const throttle=input.brake?0:clamp(input.throttle||0);
      const turbo=f.burn||!!f.effects.turbo;
      const cut=f.id==='blade'&&f.skillTime>0;
      const command=input.brake?0:turbo||cut?2:throttle>.04?1:0;
      age+=dt;rearm=Math.max(0,rearm-dt);
      if(command>latch&&(!rearm||command===2)){
        force=command===2?1:.69;
        age=0;rearm=.235;
      }
      if(input.brake){force=0;rearm=0;}
      latch=command;
      const speed=smooth(130,385,f.speed);
      const target=input.brake?0:Math.max(.15*speed,throttle*(.64+.092*speed),cut?.88:0,turbo?1:0);
      if(command)gain=Math.max(gain,command===2?.78:.383);
      gain=damp(gain,target,target>gain?28:input.brake?27:11.6,dt);
      burst=damp(burst,command===2?1:0,command===2?34:12,dt);
      oldPhase=phase;previousTime=f.time;
      phase+=dt*(.88+Math.min(f.speed,460)*.0034+burst*.79+gain*.38);
    }
  };
}

const vertex=/* glsl */`
attribute vec4 seed;
attribute vec3 beam;
uniform vec2 focus,pixel;
uniform float phase,gain,burst,flash,sweep,bend;
varying vec2 uvBeam;
varying vec4 light;
varying vec4 profile;
void main(){
  float u=position.z;
  float side=beam.x;
  float weight=beam.y;
  float kind=beam.z;
  // Each packet contains a tapered light spine, a narrow parallel filament
  // and occasional leading flecks. They advance together in perspective.
  float pulse=step(2.5,kind);
  float vapor=step(3.5,kind);
  float speck=step(1.5,kind)*(1.-pulse);
  float spine=1.-step(.5,kind);
  float follower=step(.5,kind)*step(kind,1.5);
  float t=fract(phase*seed.y+seed.x);

  float strength=clamp(.88*gain+.47*burst+.25*flash,0.,1.);
  float live=smoothstep(-.16,.09,gain+.22*flash-seed.w);
  float rise=smoothstep(0.,.21,t);
  float die=1.-smoothstep(.81,1.,t);
  float visible=rise*die*live;
  float depth=.81-.174*strength+.114*(1.-weight);
  float progress=t*t*(.52+.48*t);
  float head=mix(depth+.108,1.91,progress);
  float span=(.325+.54*weight)*(.47+.58*strength+.07*burst)*(.47+.58*rise);
  span*=1.-.38*follower-.82*speck;
  head+=speck*.11-follower*(.055+.11*seed.z);
  float thickness=(1.43+weight*weight*6.37)*(.44+.77*strength+.18*burst)*(.73+.62*t);
  thickness*=1.-.73*follower-.78*speck;
  if(pulse>.5){
    // Second, faster wave only at a fresh press, turbo or sword release.
    head=1.12+(.22+.44*seed.y)*sweep+.08*seed.z;
    span=(.58+.29*weight+.079*burst)*(1.-.28*sweep);
    thickness=(4.2+10.*weight)*(.75+.54*burst);
    visible=flash*(1.-vapor*.56);
    if(vapor>.5){
      head=1.18;span=.66+.17*burst;thickness=22.+weight*26.;
      visible=(.35*gain+.39*burst+.6*flash);
    }
  }
  vec2 axis=position.xy-focus;
  // Model in phone pixels, then project. Avoids stretching the beam width
  // or its glow when a 9:19.5 viewport rotates.
  vec2 normal=normalize(vec2(-axis.y/pixel.y,axis.x/pixel.x));
  float radius=head-span*(1.-u);
  float outer=smoothstep(.21,1.,radius);
  float offset=(follower*(2.8+6.5*weight)+speck*12.)*sign(seed.z-.5);
  float width=thickness*(.20+.86*outer);
  vec2 point=focus+axis*radius+pixel*normal*(offset*radius+side*width*2.74);
  point.x+=bend*.085*outer*radius*(radius-.27);
  gl_Position=vec4(point,0.,1.);
  if(visible<.004)gl_Position=vec4(2.,2.,1.,1.);
  uvBeam=vec2(u,side*width);
  float intensity=mix(gain*(.75+.32*weight+.16*burst),.88+.15*burst,pulse);
  light=vec4(visible*intensity,seed.z,spine+speck*.45,weight);
  profile=vec4(radius,vapor,pulse,width);
}`;
const fragment=/* glsl */`
uniform sampler2D underlay;
uniform vec2 texel,focus;
uniform vec3 accent;
uniform float burst;
varying vec2 uvBeam;
varying vec4 light;
varying vec4 profile;

// Overlay in display space. Apply independently to red, green and blue.
// Unlike a white paint layer, black and white in the scene stay anchored.
vec3 overlay(vec3 base,vec3 blend){
  return base+min(base,1.-base)*(2.*blend-1.);
}
void main(){
  vec2 uv=gl_FragCoord.xy*texel;
  vec2 lens=uv*2.-1.;
  float u=uvBeam.x;
  float lateral=uvBeam.y/max(.01,profile.w);
  float x=abs(lateral);
  float veil=profile.y;
  float pulse=profile.z;
  float width=(.014+(.096+.11*light.w)*u*u)*(.84+.31*burst);
  float aa=max(.0001,fwidth(lateral));
  float core=clamp(min(2.*width,width+.5*aa-x)/aa,0.,1.);
  float bloom=1.-smoothstep(0.,.83,x);
  float silk=1.-smoothstep(.014,.26,x);
  float tip=smoothstep(.015,.51,u)*(1.-smoothstep(.835,1.,u));
  float separation=length((lens-focus)*vec2(1.,1.15));
  float open=smoothstep(.475-.126*burst-.074*pulse,.85-.224*burst-.109*pulse,profile.x);
  open*=smoothstep(.33,.61,separation);
  // HUD compositing is later, so navigation, eyes and lettering stay crisp.
  float tall=step(texel.y,texel.x);
  float edge=.53+.47*smoothstep(-.84,-.31,lens.y);
  edge*=1.-smoothstep(.63,.98,lens.y)*smoothstep(.21,.97,abs(lens.x))*.66;
  edge*=1.-tall*.63*smoothstep(.16,.74,-lens.y)*smoothstep(.10,.66,abs(lens.x));
  float strength=light.x*tip*open*edge*(1.17+.10*light.z);
  // Keep an actual clear corridor over the rider and the direction marker.
  strength*=smoothstep(.205,.39,max(abs(lens.x),abs(lens.y+.08)*.82));
  if(strength<.003||x>.86)discard;
  vec3 base=texture2D(underlay,uv).rgb;
  float warmth=step(.854,light.y);
  vec3 hue=mix(accent,vec3(1.,.63,.25),warmth);
  vec3 rgb;
  float alpha;
  if(veil>.5){
    // A low contrast pressure front. Only the swept rim samples farther
    // along the same ray. Real windows, water and sky supply the streaks.
    vec2 d=(lens-focus)*(.006+.013*burst);
    vec3 sweep=texture2D(underlay,uv-d).rgb+texture2D(underlay,uv-d*2.27).rgb;
    sweep+=texture2D(underlay,uv-.48*d).rgb;
    rgb=mix(overlay(base,.36+.43*hue),sweep*(1./3.),.62);
    alpha=bloom*bloom*strength*.87;
  }else{
    float chroma=1.-smoothstep(width,.28+width,x);
    // A scotopic edge in shadow reads as a second filament. Against a
    // sunlit cloud it becomes a narrow coloured collar around the white
    // spine. Derivatives maintain a subpixel transition on the smallest
    // render tier without an additional screen pass.
    float shoulder=1.-smoothstep(.018,.13+.24*aa,abs(x-width-.104));
    float fine=1.-smoothstep(.01,.136,abs(x-.49));
    float flare=bloom*bloom;
    vec3 tint=mix(.08+.92*hue,vec3(1.),core*.915);
    vec3 layer=mix(vec3(.5),tint,.86+.14*light.w);
    float sky=smoothstep(.45,.93,dot(base,vec3(.213,.715,.072)));
    float rim=shoulder*(1.-core)*sky;
    layer=mix(layer,.49*hue,rim);
    vec3 blended=overlay(base,layer);
    float emit=.384*core+.215*chroma+.145*flare+.127*fine;
    rgb=blended+(1.-blended)*mix(hue,vec3(1.),core*.72)*emit;
    rgb=mix(rgb,hue*.646,rim*(.27+.28*burst));
    alpha=(.51*flare+.37*silk+.43*core+.09*fine+.21*rim)*strength;
  }
  gl_FragColor=vec4(rgb,clamp(alpha,0.,.92));
}`;
const palette={
  blade:[.054,.77,1],angel:[1,.69,.23],pilot:[.068,.57,1],
  psy:[.663,.249,1],armor:[.075,.68,1]
};

export function makeSpeedLines(scene){
  const rnd=randomSeed(205607),coords=[],seed=[],beams=[],indices=[];
  const uniforms={
    underlay:{value:null},texel:{value:new T.Vector2()},
    phase:{value:0},gain:{value:0},burst:{value:0},flash:{value:0},sweep:{value:0},bend:{value:0},
    focus:{value:new T.Vector2()},pixel:{value:new T.Vector2()},accent:{value:new T.Vector3()}
  };
  function blade(edge,v,s,weight,kind){
    const horizontal=edge<2,side=edge%2?1:-1;
    const x=horizontal?side:v,y=horizontal?v:side;
    const n=kind===2?1:4;
    for(let k=0;k<=n;k++){
      const j=coords.length/3;
      for(const sign of [-1,1]){
        coords.push(x,y,k/n);seed.push(...s);beams.push(sign,weight,kind);
      }
      if(k<n)indices.push(j,j+1,j+2,j+2,j+1,j+3);
    }
  }
  for(let e=0;e<4;e++){
    const n=e<2?24:16;
    for(let i=0;i<n;i++){
      const v=((i+rnd()*.69+.16)/n)*2-1;
      const w=i%4===1?.79+.21*rnd():i%4===3?.42+.28*rnd():.1+.27*rnd();
      const t=(i*.618033989+rnd()*.071+.181*e)%1;
      const data=[t,.71+rnd()*.55,rnd(),i%4===1?.081+rnd()*.31:.13+rnd()*.73];
      blade(e,v,data,w,0);
      if(w>.5)blade(e,v,data,w,1);
      if(w>.65)blade(e,v,data,w,2);
    }
    const nPulse=e<2?6:4;
    for(let i=0;i<nPulse;i++){
      const v=(i+.21+rnd()*.49)/nPulse*2-1;
      const s=[0,.48+rnd()*.51,rnd(),0];
      blade(e,v,s,.24+rnd()*.69,3);
      if(i%2===0)blade(e,v,s,.22+rnd()*.67,4);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('seed',new T.Float32BufferAttribute(seed,4));
  geometry.setAttribute('beam',new T.Float32BufferAttribute(beams,3));
  geometry.setIndex(indices);
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
    side:T.DoubleSide,forceSinglePass:true,blending:T.NormalBlending,
    vertexShader:vertex,fragmentShader:fragment
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='velocity-lines';
  mesh.renderOrder=18000;mesh.frustumCulled=false;mesh.visible=false;
  // The main framebuffer already has the tone-mapped world. Copy it GPU to
  // GPU at the native drawing resolution, once, just before the lens pass.
  // No readPixels, duplicate world draw, extra DepthTexture or full-screen blur.
  const viewport=new T.Vector2();
  let texture;
  function target(renderer){
    renderer.getDrawingBufferSize(viewport);
    const {x:w,y:h}=viewport;
    if(!texture||texture.image.width!==w||texture.image.height!==h){
      texture?.dispose();
      texture=new T.FramebufferTexture(w,h);
      texture.magFilter=texture.minFilter=T.LinearFilter;
      texture.name='flight-lens-color';
      uniforms.underlay.value=texture;
      uniforms.texel.value.set(1/w,1/h);
    }
    return texture;
  }
  material.onBeforeRender=renderer=>{
    renderer.copyFramebufferToTexture(target(renderer));
  };
  scene.add(mesh);
  const env=thrustEnvelope(),vector=new T.Vector3();
  return {
    root:mesh,
    reserve(renderer){renderer.initTexture(target(renderer));},
    hide(){mesh.visible=false;},
    size(w,h){
      const dip=clamp(Math.min(w,h)/414,.88,2.6);
      uniforms.pixel.value.set(2*dip/w,2*dip/h);
    },
    step:env.step,
    get kick(){return env.kick;},
    draw(f,reduced,camera,view){
      mesh.visible=!reduced&&env.gain>.055;
      if(!mesh.visible)return;
      const p=Math.cos(f.pitch);
      vector.set(Math.sin(f.track)*p,Math.sin(f.pitch),-Math.cos(f.track)*p);
      vector.transformDirection(camera.matrixWorldInverse);
      const plane=Math.max(.44,-vector.z);
      const a=camera.projectionMatrix.elements;
      const focus=uniforms.focus.value;
      focus.set(clamp(vector.x*a[0]/plane,-.156,.156),clamp(vector.y*a[5]/plane,-.156,.21));
      focus.y+=view==='third'?.039:0;
      uniforms.gain.value=env.gain;
      uniforms.phase.value=env.scroll(f.time);
      uniforms.burst.value=env.burst;
      uniforms.flash.value=env.flash;
      uniforms.sweep.value=smooth(0,.28,env.age);
      uniforms.bend.value=clamp(f.turn,-1,1);
      uniforms.accent.value.fromArray(palette[f.id]);
    },
    dispose(){texture?.dispose();geometry.dispose();material.dispose();mesh.removeFromParent();}
  };
}
