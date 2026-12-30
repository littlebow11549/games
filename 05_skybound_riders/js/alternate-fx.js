import * as T from '../vendor/three/three.module.js';
import {alternates} from './abilities.js?v=r55-flight';
import {clamp,smooth,TAU,randomSeed} from './math.js?v=r54-world';

// One depth-tested batch. Each strip or glyph has its own depth and ink.
// All timings derive from the same flight sample as the camera, including
// paused redraws, instant replays and the short last step before a cancel.
const vertex=`
attribute vec4 ink;
attribute float mark;
varying vec2 st;
varying vec4 paint;
varying float kind;
varying vec3 aperture;
void main(){
  st=uv; paint=ink; kind=mark;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  vec2 lens=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
  aperture=vec3(gl_Position.xy*max(lens.x,lens.y)/lens,gl_Position.w);
}`;
const fragment=`
varying vec2 st;
varying vec4 paint;
varying float kind;
varying vec3 aperture;
uniform float gain;
void main(){
  float x=st.x, y=st.y, r=abs(x), h=y*2.-1.;
  float a=paint.a*gain*smoothstep(.11,.26,length(aperture.xy/aperture.z));
  vec3 c=paint.rgb;
  if(kind<.5){
    // Hot filament, translucent inner ribbon and soft penumbra.
    float w=(1.-r)*(1.-r);
    float core=1.-smoothstep(.025,.17,r);
    c=mix(c,vec3(1.),core*.85);
    a*=.77*w*w+.22*w+.26*core;
  }else if(kind<1.5){
    float q=max(0.,1.-length(vec2(x,h)));
    float rays=q*q/(1.+abs(x*h)*360.);
    c=mix(c,vec3(1.),q);
    a*=.36*q*q+1.56*rays;
  }else if(kind<2.5){
    // Jade steel, a gold guard and a bright cutting edge.
    float span=(.33-.15*y)*(1.-smoothstep(.73,1.,y));
    float edge=1.-smoothstep(span,span+.074,r);
    float guard=1.-smoothstep(.026,.067,abs(y-.19-.058*r)+r*r*.035);
    float grip=1.-smoothstep(.04,.11,r);
    float steel=y<.19?grip:edge;
    float bevel=1.-smoothstep(.013,.068,abs(r-span));
    c=mix(c,vec3(.94,1.,1.),steel*max(bevel,.05+.95*step(.0,x)));
    if(guard>.1 || y<.17)c=mix(vec3(1.,.55,.09),vec3(1.,1.,.78),grip);
    a*=max(steel,guard)+.78*(1.-r)*(1.-r)*smoothstep(0.,.16,y)*smoothstep(0.,.23,1.-y);
  }else if(kind<3.5){
    // An arched rachis and two asymmetric, interrupted vanes.
    float spine=x+.78*y*(y-1.)+.22*y;
    float cut=fract(y*5.3-abs(spine)*.81+step(0.,spine)*.36);
    float span=.78*sqrt(max(0.,1.-h*h))*(1.-.27*y);
    span-=.31*smoothstep(.72,1.,cut);
    float quill=1.-smoothstep(.049,.176,abs(spine));
    float edge=(1.-smoothstep(span-.12,span+.04,abs(spine)))*smoothstep(.08,.2,y);
    c=mix(c,vec3(1.,1.,.96),max(quill,.94-.53*r-.22*step(0.,spine)));
    a*=(max(edge,quill)+.39*(1.-r))*smoothstep(0.,.12,1.-y);
  }else if(kind<4.5){
    // Refracted facets leave a narrow split down each shard.
    float f=r+abs(h);
    float lead=1.-smoothstep(.72,.88,f);
    c=mix(c,vec3(1.,.88,1.),.72*step(x,.0)+.18*(1.-r));
    a*=.23*(1.-r)+lead*(.4+.51*step(.165,r));
  }else if(kind<5.5){
    float l=max(abs(h),.866*r+.5*abs(h));
    float edge=1.-smoothstep(.022,.083,abs(l-.83));
    float inner=1.-smoothstep(.009,.065,abs(l-.63));
    c=mix(c,vec3(.86,1.,1.),.88*edge);
    a*=(.105+.21*l*l+.72*edge+.25*inner)*(1.-smoothstep(.83,.995,l));
  }else{
    // A directional turbine vane with a white lip and amber wake.
    float q=abs(y+.68*r-.78);
    float line=1.-smoothstep(.06,.23,q);
    c=mix(c,vec3(1.,1.,.84),.92*line);
    a*=(line+.59*(1.-smoothstep(.15,.32,q)))*(1.-smoothstep(.72,.98,r));
  }
  gl_FragColor=vec4(c,clamp(a,0.,1.));
}`;

// Display-referred pigments for the direct, tone-map-free final draw.
const jade=0x05ffdf,ice=0x39bdff,gold=0xffbd3d;
const rose=0xff8e69,pearl=0xffdf9a,ember=0xff6912;
const purple=0x9f45ff,orchid=0xff6fff,azure=0x1376ff;
const fract=n=>n-Math.floor(n);

export function makeAlternateFx(scene,quality,id){
  const {duration}=alternates[id];
  const low=quality==='low',steps=low?14:22;
  const random=randomSeed(45291);
  const seeds=Float32Array.from({length:128},random);
  const stride=10,capacity=low?448:656;
  const data=new Float32Array(capacity*stride);
  const buffer=new T.InterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage);
  const indices=new Uint16Array(capacity*3);
  const geo=new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));
  geo.setAttribute('uv',new T.InterleavedBufferAttribute(buffer,2,3));
  geo.setAttribute('ink',new T.InterleavedBufferAttribute(buffer,4,5));
  geo.setAttribute('mark',new T.InterleavedBufferAttribute(buffer,1,9));
  geo.setDrawRange(0,0);
  const mat=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms:{gain:{value:0}},
    transparent:true,toneMapped:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  });
  const root=new T.Mesh(geo,mat);
  root.name='alternate-'+id;
  root.visible=false;
  root.frustumCulled=false;
  root.renderOrder=110;
  scene.add(root);
  const center=new T.Vector3(),forward=new T.Vector3();
  let n=0,k=0,uploaded=0,t,open,flash,quiet,side,hit;
  function point(x,y,z,u,v,color,a,kind){
    let i=n++*stride;
    data[i++]=x;data[i++]=y;data[i++]=-z;
    data[i++]=u;data[i++]=v;
    data[i++]=(color>>16)/255;data[i++]=((color>>8)&255)/255;data[i++]=(color&255)/255;
    data[i++]=a;data[i]=kind;
  }
  function pair(x,y,z,w,h,v,c,a,kind,start){
    point(x-w,y-h,z,-1,v,c,a,kind);
    point(x+w,y+h,z,1,v,c,a,kind);
    if(start)return;
    if(k<uploaded){ k+=6;return; }
    indices[k++]=n-4;indices[k++]=n-3;indices[k++]=n-2;
    indices[k++]=n-2;indices[k++]=n-3;indices[k++]=n-1;
  }
  // The axis runs from the foot to the tip. Varying depth also tapers
  // a receding blade without extra geometry or texture lookups.
  function glyph(x,y,z,dx,dy,dz,width,color,a,kind){
    const scale=width/(Math.sqrt(dx*dx+dy*dy)||1);
    const w=dy*scale,h=-dx*scale;
    pair(x,y,z,w,h,0,color,a,kind,true);
    pair(x+dx,y+dy,z+dz,w,h,1,color,a,kind,false);
  }
  function star(x,y,z,r,color,a){
    glyph(x,y-r,z,0,2*r,0,r,color,a,1);
  }

  function blade(){
    for(let s=-1;s<=1;s+=2){
      for(let j=0;j<3;j++){
        // Launch one sword at a time, alternating hands. Keep the head
        // of the wake at its hilt, sample its tail earlier on the arc.
        const p=quiet?.29:fract(t*1.16+(j+(s>0?.5:0))/3+.056);
        const fly=smooth(.52,1,p),sweep=smooth(.4,.76,p);
        const alpha=smooth(0,.12,p)*(1-smooth(.84,1,p));
        const x=(.29+.176*j+.14*fly)*open,y=.31-.177*j+.45*fly;
        const z=-.04+.081*j+3.28*fly;
        const dx=.079+j*.084-(.26+.054*j)*sweep,dy=.31-.047*j+.13*fly;
        const color=j===1?ice:jade;
        for(let i=0;i<=steps;i++){
          const u=i/steps,r=1-u;
          const lag=fly-smooth(.52,1,p-.21*r);
          const w=(.085+.043*sweep)*(.45+.55*u);
          pair(s*(x-r*(.22+.066*j)-Math.sin(u*Math.PI)*.08),y-r*(.49-.064*j)-.16*lag,
            z-.23*r-3.28*lag,w,-s*w*(.59+.26*j),u,color,u*u*alpha,0,!i);
        }
        glyph(s*x,y,z,s*dx,dy,.05+1.2*fly,.065,color,alpha,2);
        star(s*(x+dx*.19),y+dy*.19,z+.014,.115+.09*sweep,gold,alpha);
      }
      for(let j=0;j<2;j++){
        const p=fract(t*1.43+j*.5+.24),grow=.78+1.1*p;
        for(let i=0;i<=steps;i++){
          const u=i/steps,a=-.35+1.54*u,b=Math.sin(a),c=Math.cos(a);
          const w=.075*Math.sin(Math.PI*u);
          pair(s*c*grow*open,b*grow*.62-.11,.18+.6*p+.08*b,s*c*w,b*w,u,
            j?gold:jade,Math.sin(Math.PI*p)*.92,0,!i);
        }
      }
    }
  }

  function angel(){
    for(let s=-1;s<=1;s+=2){
      for(let j=0;j<3;j++){
        const p=t*2.62+j*1.4+s*.48;
        for(let i=0;i<=steps;i++){
          const u=i/steps,a=p-u*4.71,b=Math.sin(a),c=Math.cos(a);
          const w=Math.sin(u*Math.PI)*(.078-j*.013);
          const x=(.37+.17*j+.14*b+.18*u*u)*open;
          pair(s*x,1.74*u-.73,.145*c+.025*j,w,s*w*.45*c,u,j===1?rose:pearl,
            (.58+.21*b)*Math.sin(u*Math.PI),0,!i);
        }
      }
      for(let i=0;i<(low?7:11);i++){
        const j=i*4+(s+1)*22;
        const u=fract(seeds[j]+t*(.49+seeds[j+1]*.25));
        const p=u*5.51+s*t*1.31+seeds[j]*TAU;
        const x=(.36+.39*seeds[j+2]+.092*Math.sin(p))*open;
        const y=1.62*u-.65,z=.15*Math.cos(p);
        const len=.09+.15*seeds[j+3];
        const alpha=.98*Math.sin(u*Math.PI);
        glyph(s*x,y,z,s*(.19+.67*Math.sin(p*.89))*len,len,.03,len*.328,rose,alpha,3);
        star(s*x,y,z,.065+.048*flash,pearl,alpha);
      }
    }
  }

  function pilot(){
    // Twin hot exhaust arcs wrap the outside of the turn. Stagger the
    // vanes along the inside so the player can read the turn direction.
    const bend=.12*Math.sin(Math.PI*t/duration);
    for(let j=0;j<4;j++){
      const outside=j>=2,hot=j%2===0;
      for(let i=0;i<=steps;i++){
        const u=i/steps,v=1-u;
        const x=(outside?-.58+.13*u+.91*u*u:.16+.49*u+.67*u*u)-bend*v;
        const y=(outside?-.26+1.47*u-.52*u*u:-.65+1.12*u-.44*u*u)
          +.036*Math.sin(t*7+u*3+j*.32);
        const w=(hot?.129:.062)*Math.sin(u*Math.PI);
        pair(side*(x+(hot?.042:0))*open,y,-.13+.32*u,side*w*(.92-.64*u),-w*(.34+u),u,
          hot?ember:ice,.75+.21*Math.sin(u*Math.PI+t*4),0,!i);
      }
    }
    for(let j=0;j<3;j++){
      const u=fract(1.12*t+j/3);
      const a=Math.sin(u*Math.PI);
      const x=(.24+.52*u)*open,y=.49+.088*u-.054*u*u;
      glyph(side*x,y,.06,side*.139,.01,0,.108,ember,a,6);
      star(side*(x+.108),y,.06,.143,gold,a*.84);
    }
  }

  function psy(){
    for(let s=-1;s<=1;s+=2){
      // Travelling phase fronts, offset magenta and violet afterimages.
      for(let j=0;j<3;j++){
        const p=fract(.82*t+j/3+.078*s);
        const a=Math.sin(p*Math.PI);
        for(let i=0;i<=steps;i++){
          const u=i/steps,v=u*2-1;
          const swell=Math.sin(u*Math.PI);
          const x=(.19+.4*swell+.1*v+.037*Math.sin(v*7+t*6))*open;
          const w=.12*swell*(.62+.38*p);
          pair(s*x,.73*v,.68-1.03*p,w,s*v*w,u,j===1?orchid:purple,swell*a,0,!i);
        }
      }
      for(let j=0;j<(low?6:10);j++){
        const q=j*4+(s+1)*22;
        const p=fract(.73*t+seeds[q]);
        const a=Math.sin(p*Math.PI),z=.65-.94*p;
        const x=(.36+.27*seeds[q+1])*(.8+.2*a)*open;
        const y=seeds[q+2]-.54+.08*Math.sin(t*3+q);
        const h=.08+.24*seeds[q+3];
        glyph(s*x,y,z,s*h*.32,h,.012,h*.194,hit>.31?ice:p>.5?purple:orchid,a,4);
        glyph(s*(x+.036),y-.038,z,s*h*.32,h,.012,h*.16,ice,a*.44,4);
        star(s*x,y,z,.073,orchid,a);
      }
    }
  }

  function armor(){
    for(let s=-1;s<=1;s+=2){
      // Tessellate the curved flanks only. The open centre keeps the pilot
      // and targets legible during a simultaneous primary shock wave.
      for(let j=0;j<3;j++){
        const outer=j!==1;
        for(let i=0;i<(outer?4:5);i++){
          const y=(i-(outer?1.5:2))*.152;
          const x=(.325+.126*j-.28*y*y)*open;
          const z=.085*j-.082+.24*y*y;
          // Keep even gaps across the shell as rows recede from the eye.
          const d=1+z;
          const lit=.5+.5*Math.sin(4*t+6*y-1.37*j);
          const a=(.27+.51*lit+.34*hit)*(outer?.83:1);
          glyph(s*x*d,(y-.087)*d,z,0,.174*d,.047*y,.083*d*open,hit>.27&&lit>.42?gold:azure,a,5);
        }
      }
      for(let j=0;j<2;j++){
        const p=t*2.7+j*Math.PI;
        for(let i=0;i<=steps;i++){
          const u=i/steps,b=u*2.42-1.21;
          const x=Math.cos(b),y=Math.sin(b);
          const shine=.5+.5*Math.sin(p+b*2.73);
          const r=(.737+.04*j+(quiet?0:.067*hit))*open;
          const w=(.041+.051*shine)*Math.sin(u*Math.PI);
          pair(s*x*r,y*r,.06+.11*x,s*x*w,y*w,u,hit>.23?gold:j?azure:ice,
            (.51+.45*shine)*Math.sin(Math.PI*u),0,!i);
        }
      }
    }
  }

  // Loose particles follow the action, not the wall clock. The short
  // absorption surge always moves inwards, including simultaneous boosts.
  function motes(){
    const count=low?22:32;
    for(let i=0;i<count;i++){
      const q=i*4,s=i%2?1:-1;
      const p=fract(t*(.47+.52*seeds[q])+seeds[q+1]);
      const a=Math.sin(p*Math.PI),b=seeds[q+2],v=seeds[q+3];
      let x,y,z,c;
      if(id==='blade'){
        x=s*(.16+.7*b)*open;y=p*.75-.36+.21*b;z=.44*p-.13;c=i%3?jade:gold;
      }else if(id==='angel'){
        x=s*(.22+.7*b)*open;y=1.61*p-.65;z=.27*v-.15;c=i%3?pearl:rose;
      }else if(id==='pilot'){
        x=side*(s>0?.19+.76*p:-.56+.34*p+.31*p*p);
        y=-.52+.22*b+(s>0?.38:1.12)*p;z=-.13+.28*p;c=i%3?gold:ice;
      }else if(id==='psy'){
        x=s*(.32+.4*b)*open;y=v-.43;z=.63-.91*p;c=i%3?orchid:ice;
      }else{
        const r=(.91-.57*p)*open;
        x=s*r*Math.cos(b*2.35-1.175);y=r*Math.sin(b*2.35-1.175);z=.17-.25*p;
        c=hit>.16?gold:ice;
      }
      star(x,y,z,(.021+.047*v)*(1+.43*flash+.52*hit),c,a);
    }
  }
  const draw={blade,angel,pilot,psy,armor}[id];
  function update(f,camera,reduced=false,view='third'){
    root.visible=f.altTime>0;
    if(!root.visible){mat.uniforms.gain.value=0;return;}
    const age=Math.max(0,duration-f.altTime);
    quiet=reduced;
    t=quiet?.34:age;
    side=f.altSide<0?-1:1;
    hit=id==='armor'||id==='psy'?f.shieldHit||0:0;
    open=quiet?1:.6+.4*smooth(.02,.21,t);
    flash=quiet?0:smooth(0,.09,t)*(1-smooth(.14,.42,t));
    const close=view!=='third';
    const gain=quiet?.66:(.83+.24*flash)*(.53+.47*smooth(0,.085,t));
    mat.uniforms.gain.value=gain*(close?.88:1)*smooth(0,.26,f.altTime);

    // Match the rider in camera space. Near views have a field just ahead
    // of the hands. A bounded turn lead preserves the central flight line
    // even when the chase camera lags a tight turn or hits a wall.
    center.set(f.x,f.y,f.z).applyMatrix4(camera.matrixWorldInverse);
    const cp=Math.cos(f.pitch);
    forward.set(Math.sin(f.track)*cp,Math.sin(f.pitch),-Math.cos(f.track)*cp)
      .transformDirection(camera.matrixWorldInverse);
    const m=camera.projectionMatrix.elements,d=close?2.6:Math.max(1,-center.z);
    const span=d/Math.max(m[0],m[5]);
    const cx=close?0:clamp(center.x,-span*.13,span*.13);
    const cy=close?-.09*span:clamp(center.y,-span*.49,span*.1);
    root.position.set(cx+forward.x*.137*span,cy+forward.y*.143*span,-d)
      .applyMatrix4(camera.matrixWorld);
    root.quaternion.copy(camera.quaternion);
    root.rotateZ(f.roll*(quiet?.08:.22));
    root.scale.set(span*(1+.37*smooth(1,2,camera.aspect)),span,d);

    n=k=0;
    draw();
    if(!quiet)motes();
    geo.setDrawRange(0,k);
    buffer.needsUpdate=true;
    // The topology is constant. Reduced motion removes only the final
    // particles, so changing views or settings can reuse the same index.
    if(k>uploaded){geo.index.needsUpdate=true;uploaded=k;}
  }
  return {root,update,dispose(){
    root.removeFromParent();geo.dispose();mat.dispose();
  }};
}
