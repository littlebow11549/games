import { MiracleCircle } from './miracle-circle.js';
import { SpiritEffects, spiritInk } from './spirit-effects.js';
import { SCREEN } from './screen-light.js';
import { ADD, battleLight } from './ink-fx.js';
// One pooled, depth-tested ribbon batch for the entire team. World-space
// centrelines use camera-facing edges so a slash stays legible at both FOVs.
import * as THREE from 'three';
import { tickHero } from '../world/stage11-art.js';

const TAU = Math.PI*2;
const sat = t => Math.min(1,Math.max(0,t));
const out = t => 1-(1-sat(t))**3;
const color = { weiyan:0xff5410, shenting:0x882fff, baizhi:0x03e0b1 };
const v = new THREE.Vector3();
const hostile = 0xff198e;
const capacity = 4096;

class Threads {
  constructor(scene, camera, review, ink=false) {
    this.camera=camera;
    // A centre vertex pins the hot core to the spline even on tight turns.
    this.stride=review ? 3 : 2;
    this.limit=capacity/2*this.stride;
    this.data=new THREE.InterleavedBuffer(new Float32Array(this.limit*9),9).setUsage(THREE.DynamicDrawUsage);
    const geometry=new THREE.BufferGeometry();
    for (const [key,size,offset] of [['position',3,0],['ink',3,3],['edge',3,6]])
      geometry.setAttribute(key,new THREE.InterleavedBufferAttribute(this.data,size,offset));
    const index=[];
    for(let i=0;i<this.limit-this.stride;i+=this.stride){
      for(let j=i;j<i+this.stride-1;j++){
        const next=j+this.stride;
        index.push(j,j+1,next,j+1,next+1,next);
      }
    }
    geometry.setIndex(index);
    this.phase={value:0};
    this.center=new THREE.Vector3();
    this.ally=new THREE.Vector3();
    const mat=new THREE.ShaderMaterial({
      defines:{...(review ? { BRUSH:1 } : {}),...(ink ? { INKED:1 } : {})},
      uniforms:{phase:this.phase,center:{value:this.center},ally:{value:this.ally}},
      side:THREE.DoubleSide,...SCREEN,...(ink ? ADD : {}),forceSinglePass:true,
      vertexShader:`
        uniform vec3 center, ally;
        attribute vec3 ink, edge; varying vec3 pigment, coord;
        void main() { pigment=ink; coord=edge;
          vec4 pt=modelViewMatrix*vec4(position,1.);
          vec2 a=pt.xy-(viewMatrix*vec4(center,1.)).xy;
          vec2 b=pt.xy-(viewMatrix*vec4(ally,1.)).xy;
          coord.z*=.11+.89*smoothstep(.27,.95,min(length(a),length(b)));
          gl_Position=projectionMatrix*pt;
        }`,
      fragmentShader:`
        uniform float phase;
        varying vec3 pigment,coord;
        void main() {
          float s=coord.y, v=coord.x*1.72;
          #ifdef INKED
          // 飽和暈邊、本色、白熱芯，加色輸出。
          float w=clamp(fwidth(coord.x),.02,.4), d=abs(coord.x+.05*sin(23.*s-phase));
          vec3 c=pigment*(.5*exp(-3.*d*d)*(1.-smoothstep(.75,1.,d))+.55*(1.-smoothstep(.5-w,.5+w,d)));
          c+=vec3(1.,.96,.9)*.55*(1.-smoothstep(.2-w,.2+w,d));
          gl_FragColor=vec4(c*coord.z*smoothstep(0.,.14,min(s,1.-s)),0.);
          #elif defined(BRUSH)
          // A smooth core, softer penumbra and offset colour lip. Filter
          // the thin edges in screen pixels, even on a low-DPR canvas.
          float w = clamp(fwidth(v),.022,.41);
          float q = v + .023*sin(6.28*s-phase*.42);
          float d = abs(q);
          float core = 1.-smoothstep(.015,.135+w,d);
          float body = 1.-smoothstep(.12,.56+w,d);
          float lip = 1.-smoothstep(.026,.077+w,abs(q+.54-.12*sin(4.*s)));
          float glow = exp(-3.3*d*d);
          float tail = smoothstep(.0,.14,min(s,1.-s));
          vec3 c = mix(pigment,pow(pigment,vec3(.44)),body*.74);
          c = mix(c,vec3(1.),.57*core*core);
          float a = coord.z*tail*min(1.,.66*body+.32*glow+.34*lip+.23*core);
          gl_FragColor=vec4(c*a,a);
          #else
          float fire=step(.9,pigment.r), fox=step(.8,pigment.g);
          float flow=sin(17.*s-phase)+.4*sin(29.*s+phase*1.2);
          float d=abs(v+.12*flow*fire);
          float hot=1.-smoothstep(.06,.225,d);
          float flame=.23+.16*flow;
          float body=1.-smoothstep(.27,.49,d);
          float thread=1.-smoothstep(.014,.073,abs(v+.52+.08*flow));
          float feather=1.-smoothstep(.02,.17,abs(v-.34-flame*.53));
          float glow=pow(max(0.,1.-abs(coord.x)),2.2);
          vec3 tint=mix(vec3(.77,.60,1.),vec3(1.,.80,.14),fire);
          tint=mix(tint,vec3(.54,1.,.97),fox);
          if(fire>.5 && pigment.g<.2) tint=vec3(1.,.46,.76);
          vec3 c=mix(pigment,tint,clamp(.7*body+thread,0.,1.));
          c=mix(c,vec3(1.),hot);
          float alpha=max(body,thread*.82)+fire*feather*.7+.84*glow;
          float a=clamp(coord.z*alpha,0.,1.);
          gl_FragColor=vec4(c*a,a);
          #endif
        }`
    });
    this.mesh=new THREE.Mesh(geometry,mat);
    this.mesh.name='TeamChoreography';
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=3;
    scene.add(this.mesh);
    this.reset();
  }
  reset() {
    this.n=0;
    this.mesh.visible=false;
    this.mesh.geometry.setDrawRange(0,0);
  }
  line(ink, width, alpha, steps, path) {
    if (alpha<=0 || this.n+this.stride*(steps+1)>this.limit) return;
    const a=this.data.array, eye=this.camera.position;
    const r=(ink>>16)/255,g=((ink>>8)&255)/255,b=(ink&255)/255;
    // Taper both endpoints to zero, including the degenerate seam between strips.
    let prev=path(0), point=prev;
    for (let i=0;i<=steps;i++) {
      const t=i/steps, next=i<steps ? path((i+1)/steps) : point;
      const [x,y,z]=point, dx=next[0]-prev[0],dy=next[1]-prev[1],dz=next[2]-prev[2];
      const ex=eye.x-x,ey=eye.y-y,ez=eye.z-z;
      const nx=dy*ez-dz*ey, ny=dz*ex-dx*ez, nz=dx*ey-dy*ex;
      const w=i===0||i===steps ? 0 : 1.72*width*Math.sqrt(Math.sin(t*Math.PI))/Math.max(.00001,Math.hypot(nx,ny,nz));
      for(let side=-1;side<=1;side+=this.stride===3?1:2){
        let k=9*this.n++;
        a[k++]=x+side*nx*w;a[k++]=y+side*ny*w;a[k++]=z+side*nz*w;
        a[k++]=r;a[k++]=g;a[k++]=b;a[k++]=side;a[k++]=t;a[k]=w?alpha:0;
      }
      prev=point;point=next;
    }
  }
  commit() {
    if(!this.n)return;
    this.data.clearUpdateRanges();
    this.data.addUpdateRange(0,this.n*9);
    this.data.needsUpdate=true;
    this.mesh.geometry.setDrawRange(0,(this.n/this.stride-1)*(this.stride-1)*6);
    this.mesh.visible=true;
  }
}

export class TeamMotion {
  constructor(g) {
    this.g=g;
    this.lines=new Threads(g.scene,g.camera,true,!!g.fx?.ink);
    this.palette={...color,...spiritInk};
    this.signature=new SpiritEffects(this.lines);
    this.ink=this.signature.ink=g.fx?.ink;
    if (battleLight && this.ink) this.ink.battleStage = () => {
      const id = g.stage?.id;
      return id === '1-1' || id === '1-2' ? id : null;
    };
    this.path=[];
    this.arcs=[];
    this.links=[];
    this.waves=[];
    this.clock=0;
    this.history=new WeakMap();
  }
  // The active model changes immediately. The outgoing colours fold into
  // the footprint, then the incoming element opens behind the new actor.
  handoff(from, to, tag) {
    if (this.ink && !this.g.reduceMotion) { this.ink.arrive(from.id, to.id, to.x, to.z, tag?.params.r ?? 1.9); return; }
    this.relay = { from:this.palette[from.id], id:to.id, x:to.x, z:to.z,
      radius:tag?.params.r ?? 1.9, age:0, quiet:this.g.reduceMotion };
  }
  drawHandoff(dt) {
    const relay=this.relay;
    if (!relay) return;
    const {x,z,id,radius,from}=relay;
    relay.age+=dt;
    const age=relay.age;
    if (this.g.reduceMotion) relay.quiet=true;
    const quiet=relay.quiet, life=quiet ? .28 : .60;
    if (age>=life) { this.relay=null; return; }
    const t=age/life, fade=1-sat((t-.42)/.58)**2, open=out((age-.04)/.26);
    const ink=this.palette[id], gold=0xffb13b;
    const tip=id==='yueli'||id==='weiyan' ? gold : id==='shenting' ? 0xd5b5ff : 0x68f7ff;
    const stroke=(hue,width,opacity,n,path)=>this.lines.line(hue,width,opacity,n,path);
    // Broken arcs mark the actual landing radius. Reduced motion only fades
    // these two low marks; no flying particles, spirals or sudden white disc.
    for (let side=-1;side<=1;side+=2) {
      const edge=radius*(quiet ? 1 : .78+.22*out(age/.18));
      stroke(ink,.11,fade*.75,20,s=>{
        const a=2.44*(s-.5);
        return [x+side*edge*Math.cos(a),.105,z+edge*Math.sin(a)];
      });
      if (quiet) continue;
      if (age<.17) {
        const tuck=out(age/.17);
        stroke(from,.19,.87*(1-tuck*tuck),22,s=>{
          const a=1.66*s-1.1+.38*tuck, r=.58+(1-tuck)*(1.65-.7*s);
          return [x+side*r*Math.cos(a),.13+(1-tuck)*(1-s),z+side*r*Math.sin(a)];
        });
      }
      // Broken brush rings fold across the landing point, leaving a clear
      // channel through the actor. Each nib travels along a tangent.
      const heat=fade*open, bright=id==='weiyan'?0xffca52:tip;
      for(let j=0;j<3;j++){
        const rad=radius*(.44+j*.21)*(.77+.23*open);
        const phase=side*.16+age*2.8+j*2.32;
        const brush=s=>{
          const a=phase+2.38*s;
          const r=rad*(.86+.21*s+.037*Math.sin(a*9+j*2)*s);
          return [x+side*r*Math.cos(a),.105+.075*s,z+side*r*Math.sin(a)];
        };
        stroke(ink,j===2 ? .26 : .18,heat*.96,30,brush);
        stroke(bright,.055,heat*.9,30,brush);
        stroke(ink,.128,heat,14,s=>{
          const a=phase+1.15+.85*s;
          const r=rad*(.97+.39*s);
          return [x+side*r*Math.cos(a),.16+.34*s*s,z+side*r*Math.sin(a)];
        });
      }
      // Crossed hot flecks continue the tangent of the outer crest.
      for(let j=0;j<3;j++){
        const k=out((age-j*.026)/.39), b=side*(j-1);
        const px=x+side*(.95+.88*k),py=.18+k*(1.63-.49*j),pz=z+b*.87;
        for(const axis of [-1,1]) stroke(j===1?bright:ink,axis===1 ? .092 : .059,
          fade*Math.sin(Math.PI*k*.83),4,s=>[px+side*(s-.5)*.42,
          py+(s-.5)*axis*(axis===1 ? .57 : .21),pz+(s-.5)*.12]);
      }
      if (!open) continue;
      const a=fade*open;
      if (id==='weiyan') {
        // Paired flame-feathers. Offset the split gold tips along the spine.
        for(let j=0;j<3;j++){
          const spread=(2.24-.31*j)*open;
          stroke(ink,.28-j*.035,a,22,s=>[x+side*(.45+spread*s),
            .13+open*(1.4-.34*j)*s*s,z-.12-.85*Math.sin(Math.PI*s)+.37*j*s]);
          stroke(gold,.095,a*.89,14,s=>[x+side*(.58+spread*s),
            .18+open*(1.49-.34*j)*s*s,z-.18-.64*Math.sin(Math.PI*s)+.37*j*s]);
        }
      } else if(id==='shenting') {
        // Forked lightning trapped in a narrow pair of vitreous rails.
        const rail=s=>{
          const fracture=.12*(Math.sin(51*s+side)+.44*Math.cos(85*s))*Math.sin(s*Math.PI);
          return [x+side*(.71+open*(1.23*s+fracture)),.13+s*open*2.5,
            z-.35-s*.58+.105*Math.sin(29*s)];
        };
        stroke(ink,.34,a,36,rail);
        stroke(0xefebff,.096,a,36,rail);
        for(const j of [-1,1]) stroke(j<0?ink:tip,.097,a*.91,32,s=>{
          const [px,py,pz]=rail(s);
          return [px+j*.31*Math.sin(15*s)*Math.sin(Math.PI*s),py,pz+j*.1];
        });
        for(const f of [.31,.67]){
          const [px,py,pz]=rail(f);
          stroke(tip,.105,a,10,s=>[px+side*s*.65,py+s*.68+.113*Math.sin(17*s),pz]);
        }
      } else if(id==='baizhi') {
        // Three foxfire locks lean outward instead of winding around the face.
        for(let j=0;j<3;j++) stroke(j===1?tip:ink,.163,a,26,s=>{
          const u=s*4.2+.5*j;
          return [x+side*(.68+open*(.45*j+.44*Math.sin(u)+s*.49)),
            .16+s*open*(2.06-.46*j),z+.2*j-.61*s-.46*Math.sin(s*Math.PI)];
        });
      } else if(id==='yueli') {
        // Pointed stained-glass petals at floor level, edged in dawn gold.
        for(let j=-1;j<=1;j++) for(let rim=-1;rim<=1;rim+=2)
          stroke(rim<0?ink:gold,.132,a,20,s=>{
            const angle=.91*j+rim*.27*Math.sin(s*Math.PI)*(1.24-s);
            const r=.57+(radius-.57)*s*open;
            return [x+side*r*Math.cos(angle),.12+.29*s*s,z+r*Math.sin(angle)];
          });
      } else if(id==='hailan') {
        // Crest and foam peel apart into two curling wave tips.
        for(let j=0;j<3;j++) stroke(j===1?tip:ink,j===0?.29:.116,a,30,s=>{
          const theta=s*3.82+open*.43;
          return [x+side*(.6+open*((1.76-.1*j)*s+Math.sin(theta)*.61)),
            .15+open*(1-Math.cos(theta))*(.68-.11*j),z+.77-1.69*s+.24*j];
        });
      }
      // Tapered flecks linger outside the actor silhouette.
      for(let j=0;j<5;j++){
        const u=sat((age-.06-j*.018)/.43), k=out(u);
        stroke(j%2?ink:tip,.074,Math.sin(u*Math.PI)*fade,4,s=>{
          const r=.92+k*(.97+.4*Math.sin(j*8))+.14*s;
          return [x+side*r,.16+(1.79-.34*j)*k+.21*s,z-.85+.39*j];
        });
      }
    }
  }
  releasePartner() {
    const p=this.partner;
    if (!p) return;
    if (p !== this.g.party.active) {
      p.mesh.visible=false;
      p.mesh.position.copy(this.savedPos);
      p.mesh.rotation.y=this.savedYaw;
      p.artCue=null;
      p.artFacing=null;
      const rig=p.mesh.userData.artHero;
      rig.mixer.stopAllAction();
      rig.current=rig.mode=rig.cue=null;
      rig.activeFor=0;
    }
    this.partner=null;
  }
  clear() {
    this.relay=null;
    this.miracle?.clear();
    this.clearRibbons();
  }
  clearRibbons() {
    this.signature?.clear();
    this.arcs.length=this.links.length=this.waves.length=0;
    this.history=new WeakMap();
    this.stopCast();
  }
  stopCast() {
    this.releasePartner();
    this.lines.reset();
    this.path.length=0;
    this.cast=this.burst=this.cue=null;
  }
  begin(cast) {
    this.relay=null;
    this.stopCast();
    this.miracle?.clear();
    if(!cast.bond && cast.ult.kind==='miracle' && this.ink && !this.g.reduceMotion)this.ink.prayer(cast.hero.x,cast.hero.z,cast.t);
    else if(!cast.bond && cast.ult.kind==='miracle'){
      this.miracle ??= new MiracleCircle(this.g.scene);
      this.miracle.begin(cast);
    }
    if(this.g.reduceMotion)return;
    this.cast=cast;
    this.duration=cast.t;
    if(!cast.bond)return;
    const p=this.g.party.heroes.find(o=>o!==cast.hero && cast.ult.heroes.includes(o.id));
    if(!p?.alive || !p.mesh.userData.artHero?.on)return;
    const sign=p.id==='weiyan' ? -1:1, h=cast.hero;
    // Check intermediate points as well as the footprint, so a spirit
    // cannot cross a thin wall or a closed bridge to reach its mark.
    this.offset=[[sign,0],[-sign,0],[0,-1],[0,1]].find(([dx,dz])=>
      [.45,.9,1.35,1.7,2.05].every(d=>this.g.canWalk(h.x+d*dx,h.z+d*dz,h.radius,h)));
    if (!this.offset)return;
    this.partner=p;
    this.savedPos=p.mesh.position.clone();
    this.savedYaw=p.mesh.rotation.y;
    p.artCue={name:'ult',sec:cast.t*.89};
  }
  release(cast) {
    this.miracle?.release(cast);
    if(this.cast!==cast || this.g.reduceMotion)return false;
    const {hero:h,ult:u}=cast;
    this.burst={x:h.x,z:h.z,fx:h.face.x,fz:h.face.z,ids:u.heroes??[h.id],
      params:u.params,time:0,life:cast.bond ? .72 : this.signature ? .78 : .5};
    this.cast=null;
    if(this.ink && this.ink.ultimate(this.burst,this.g.foes)) this.burst.inked=true;
    return true;
  }
  get pushIn() {
    if(this.g.reduceMotion || this.g.camRig.boss)return 0;
    if(this.cast?.bond)return .265*Math.sin(Math.PI*.5*(1-this.cast.t/this.duration))**2;
    return this.burst?.ids.length===2 ? .265*(1-out(this.burst.time/.24)) : 0;
  }
  update(h,dt,ultimatesOnly=false) {
    this.lines.phase.value=(this.lines.phase.value+dt*13)% (TAU*5);
    this.miracle?.update(dt,this.g.party.cast,this.g.reduceMotion);
    if(this.g.reduceMotion){
      const beam=this.signature?.beam;
      this.clearRibbons();
      this.signature.beam=beam;
      this.signature.seals(dt,this.g.foes,true);
      this.drawHandoff(dt);
      this.lines.commit();
      return;
    }
    const party=this.g.party;
    if(this.cast && this.cast!==party.cast)this.stopCast();
    this.lines.reset();
    const casting=!!(this.cast||this.burst);
    this.lines.center.set(h.x,casting ? .86 : -100,h.z);
    this.lines.ally.copy(this.lines.center);
    if(casting){
      const b=this.burst;
      if(b)b.time+=dt;
      if(this.partner) {
        const p=this.partner;
        if(p===h || !p.alive || b?.time>.15) this.releasePartner();
        else {
          // The second actor borrows its own rig only. No extra collider,
          // AI target, stat tick or change to the reserve's logical position.
          const [dx,dz]=this.offset;
          const t=b ? 1:1-this.cast.t/this.duration;
          const spread=1.7+.35*(1-out(t*3))+(b ? .35*out(b.time/.16):0);
          const x=b?.x??h.x, z=b?.z??h.z;
          p.mesh.visible=true;
          p.mesh.position.set(x+dx*spread,.08+.24*Math.sin(Math.PI*t),z+dz*spread);
          this.lines.ally.copy(p.mesh.position);
          this.lines.ally.y+=.86;
          p.mesh.rotation.y=Math.atan2(b?.fx??h.face.x,b?.fz??h.face.z)-dx*.22;
          tickHero(p,party,dt);
        }
      }
      if(b) {
        this.discharge(b);
        if(b.time>=b.life)this.burst=null;
      } else this.charge(h);
    }
    if(!ultimatesOnly) {
      this.follow(h);
      this.trajectories(dt);
      this.skills(dt);
    }
    this.signature?.seals(dt,this.g.foes);
    this.signature?.update(h,party,dt);
    this.drawHandoff(dt);
    this.lines.commit();
  }
  // Sample positions after movement/collision, never extend a path past a wall.
  trace(key,actor,ink,width,y) {
    let samples=this.history.get(key);
    if(!samples)this.history.set(key,samples=[]);
    samples.unshift([actor.x,y,actor.z,this.clock]);
    while(samples.length>2 && (samples.length>16 || this.clock-samples.at(-1)[3]>.16)) samples.pop();
    if(samples.length<3)return;
    this.lines.line(ink,width,.96,samples.length-1,s=>samples[Math.round(s*(samples.length-1))]);
  }
  enemyStrike({x,z},dir,shape,boss) {
    if(this.g.reduceMotion || this.arcs.length>=12)return false;
    if(this.ink)return this.ink.strike({x,z},dir,shape,boss);
    this.arcs.push({x,z,yaw:Math.atan2(dir.z,dir.x),shape,boss,age:0});
    return true;
  }
  trajectories(dt) {
    this.clock+=dt;
    for(const p of this.g.projectiles?.list??[]){
      if(p.inked)continue;
      const ink=p.team==='foe' ? hostile : this.palette[p.hero?.id]??0x40ceff;
      this.trace(p,p,ink,Math.max(.18,p.r*1.28),1);
    }
    const dash=this.g.party.dash;
    if(dash && this.ink){
      if((this.puffAt??0)<=this.clock || this.puffAt>this.clock+1){this.puffAt=this.clock+.022;this.ink.trail(dash.h.id,dash.h.x,dash.h.z,dash.dir);}
    }else if(dash){
      this.trace(dash,dash.h,this.palette[dash.h.id],.54,.73);
      const samples=this.history.get(dash);
      if(samples.length>=3)for(const side of [-1,1]){
        this.lines.line(this.signature ? this.palette[dash.h.id] : color.weiyan,.35,.96,samples.length-1,s=>{
          const [x,y,z]=samples[Math.round(s*(samples.length-1))];
          const wing=side*(.33+.74*s);
          return [x-dash.dir.z*wing,y+.85*s*s,z+dash.dir.x*wing];
        });
      }
    }
    for(const f of this.g.foes??[]){
      if(f.state==='dash' && !f.dead)this.trace(f.targets,f,hostile,.52,.75);
    }
    for(let i=this.arcs.length-1;i>=0;i--){
      const a=this.arcs[i],{x,z,yaw,shape:q,boss}=a;
      const t=(a.age+=dt)/(boss ? .35 : .24);
      if(t>=1){this.arcs.splice(i,1);continue;}
      const alpha=1-t*t, width=boss ? .46 : .29;
      if(q.shape==='rect'||q.shape==='trail'){
        const dx=Math.cos(yaw),dz=Math.sin(yaw);
        for(const side of [-1,1])this.lines.line(hostile,width,alpha,16,s=>{
          const d=q.len*(s+(1-s)*t*t), b=side*q.w*.36*Math.sin(s*Math.PI);
          return [x+d*dx-b*dz,.58+.36*s,z+d*dz+b*dx];
        });
      }else{
        const cone=q.shape==='cone', span=cone?q.arc*Math.PI/180:TAU;
        const reach=q.rOut??q.r;
        const r=(q.rIn??0)+(reach-(q.rIn??0))*(.62+.38*out(t));
        // Follow the actual hit sector. Split the ring into offset crescents.
        for(let j=0;j<2;j++)this.lines.line(hostile,width*(j ? .54 : 1),alpha,28,s=>{
          const theta=yaw+span*(cone ? s-.5 : .55*s+j*.5+.12*t);
          const d=j ? Math.max(q.rIn??0,r*.87) : r;
          return [x+d*Math.cos(theta),cone ? .4+.68*s+.19*j : .18+.23*j,z+d*Math.sin(theta)];
        });
      }
    }
  }
  // Snapshot each link at impact. The stagger below affects only the light,
  // never combat timing or which enemy the next hop can reach.
  lightning(from,to,hop) {
    if(this.g.reduceMotion || this.links.length>=12)return false;
    if(this.ink)return this.ink.arcLink(from,to,hop);
    this.links.push({x:from.x,z:from.z,dx:to.x-from.x,dz:to.z-from.z,hop,age:-hop*.038});
    return true;
  }
  shock(h,r,kind) {
    if(this.g.reduceMotion)return false;
    if(this.ink)return kind==='spin_aoe' ? this.ink.spin(h.id,h.x,h.z,r,h.face) : this.ink.blast(h.id,h.x,h.z,r);
    if(this.waves.length>=3)this.waves.shift();
    this.waves.push({id:h.id,x:h.x,z:h.z,yaw:Math.atan2(h.face.z,h.face.x),kind,r,age:0});
    return true;
  }
  skills(dt) {
    const lines=this.lines;
    for(let i=this.links.length-1;i>=0;i--) {
      const l=this.links[i],{x,z,dx,dz,hop}=l;
      const t=(l.age+=dt)/.37;
      if(t>=1){this.links.splice(i,1);continue;}
      if(t<=0)continue;
      const flicker=1-.26*Math.sin(10*t)**2;
      const alpha=(1-t*t)*flicker, reach=out(t*5);
      const point=s=>{
        const u=s*reach, k=Math.round(s*16)*51+hop*7;
        const jitter=.085*Math.sin(u*Math.PI)*Math.sin(k+t*6);
        return [x+dx*u-dz*jitter,1+.36*Math.sin(u*Math.PI)+.22*Math.sin(k*1.31+t*7)*Math.sin(u*Math.PI),z+dz*u+dx*jitter];
      };
      lines.line(color.shenting,hop ? .32 : .46,alpha,16,point);
      for(const side of [-1,1]) {
        const [bx,by,bz]=point(side===1 ? .375 : .6875);
        lines.line(color.shenting,.15,alpha,8,s=>[bx+(dx*.19-dz*.24*side)*s,by-.7*s+.12*Math.sin(31*s),bz+(dz*.19+dx*.24*side)*s]);
      }
      const [ex,ey,ez]=point(1);
      for(let j=0;j<3;j++){
        const a=j*Math.PI/3+.21;
        lines.line(color.shenting,.19,alpha,8,s=>{
          const r=(s-.5)*2.1*(1-t);
          return [ex+Math.cos(a)*r,ey+Math.sin(a)*r,ez];
        });
      }
    }
    for(let i=this.waves.length-1;i>=0;i--){
      const w=this.waves[i],{x,z,yaw,kind,r}=w;
      const t=(w.age+=dt)/.44;
      if(t>=1){this.waves.splice(i,1);continue;}
      const spin=kind==='spin_aoe', thunder=kind==='stomp';
      if(this.signature && w.id==='hailan') {
        this.signature.breaker(w,t);
        continue;
      }
      const ink=thunder ? color.shenting : color.weiyan;
      const fade=1-t*t, reach=r*out(t*1.75);
      const polar=(a,d,y)=>[x+d*Math.cos(a),y,z+d*Math.sin(a)];
      if(spin){
        for(let j=0;j<3;j++)lines.line(ink,j===0 ? .52 : .18,fade,38,s=>
          polar(yaw+TAU*(out(t)-s*.7)-.21*j,r*(.94-.35*s-.09*j),.47+.93*s+.13*j));
      }else{
        for(let j=0;j<2;j++)lines.line(ink,.28,fade,32,s=>
          polar(yaw+Math.PI*(j+s*1.1),reach*(thunder ? .96+.04*Math.sin(92*s):1),.2));
      }
      for(let j=0;j<9;j++){
        const a=yaw+TAU*j/9;
        if(spin && j/9>out(t))continue;
        lines.line(ink,thunder ? .19 : .28,fade,12,s=>{
          if(thunder)return polar(a+.12*Math.sin(47*s+j),reach*s,.18+.48*s*s+.1*Math.sin(74*s));
          return polar(a-.47*s-t,reach*(.44+.55*s),.18+(1.1+.66*(j%2))*s*s*(1-t));
        });
      }
    }
  }
  follow(h) {
    if(this.ink)return;
    const a=h.mesh.userData.artHero, cue=h.artCue;
    if(cue!==this.cue) {this.cue=cue;this.path.length=0;}
    if(!a?.on || !['attack','skill','tag','dodge'].includes(a.mode))return;
    const spear=a.weapon?.weapon;
    const left=h.id==='yueli' ? cue.step===0 : cue.step===1 || h.id==='baizhi';
    const hand=a.mode==='dodge' ? a.model : spear ?? (left ? a.left : a.right);
    if(!hand)return;
    hand.localToWorld(v.set(0,a.mode==='dodge' ? .78 : spear ? 1.02 : .095,0));
    const path=this.path;
    path.unshift([v.x,v.y,v.z]);
    if(path.length>7)path.pop();
    const hue=this.palette[h.id];
    if(!hue)return;
    if(path.length>2) this.lines.line(hue, cue.heavy ? .29 : .17,.91,path.length-1,t=>path[Math.round(t*(path.length-1))]);
    if(a.mode==='dodge')return;
    const w=cue.heavy ? .43 : .25;
    for(let i=0;i<2;i++) this.lines.line(hue,w*.42,.96,8,t=>{
      const d=(t-.5)*w*2;
      return [v.x+(i?d*.27:d),v.y+(i?d:0),v.z+(i?d*.42:0)];
    });
  }
  charge(h) {
    const ids=this.cast.ult.heroes??[h.id], t=1-this.cast.t/this.duration;
    if(this.ink){for(const id of ids)this.ink.charge(id,h.x,h.z,t);return;}
    const pull=out(t), alpha=sat(t*5);
    if(ids.length===1 && this.signature.focus(h,t))return;
    ids.forEach((id,i)=>{
      if(!this.palette[id])return;
      for(let j=0;j<3;j++)this.lines.line(this.palette[id],j ? .105 : .33,alpha,32,s=>{
        const a=Math.PI*i+TAU*(t*.88+s*.52)+j*.31;
        const r=(3.4-2.85*pull)*(1-.34*s)+.22*j;
        return [h.x+Math.sin(a)*r,.14+s*(.72+t*.54)+.18*j,h.z+Math.cos(a)*r];
      });
    });
  }
  discharge(b) {
    if(b.inked)return;
    if(this.signature.burst(b))return;
    const {x,z,fx,fz,params:p,ids}=b, t=sat(b.time/b.life);
    const fade=1-t*t, wave=out(t*1.42);
    const line=(id,w,n,path)=>this.lines.line(this.palette[id],w,fade,n,path);
    const polar=(a,r,y)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
    for (const [i,id] of ids.entries()) {
      if(!this.palette[id])continue;
      const side=i===0?1:-1;
      if(p.len) {
        // 焰狐並肩 — two interwoven currents with a fading edge on both rails.
        for(let j=0;j<3;j++)line(id,j===0 ? .76 : .21,46,s=>{
          const u=s*wave, along=u*p.len;
          const a=TAU*(u*1.36-.66*t)+j*.36;
          const cross=side*(j===2?p.w*.5:(p.w*.34-j*.35)*Math.sin(a));
          return [x+fx*along-fz*cross,.38+(j===2?0:.52+.41*side*Math.cos(a)),z+fz*along+fx*cross];
        });
        continue;
      }
      const r=p.r??Math.min(p.range??6,6);
      for(let j=0;j<3;j++)line(id,.165,32,s=>polar(side*(t*2+s*2.14)+j*TAU/3+i*1.06,r*wave,.16));
      // Forked lightning, rising fire feathers and nine tails have different silhouettes.
      const n=id==='baizhi'?9:id==='shenting'?5:6;
      for(let j=0;j<n;j++){
        const a=j*TAU/n+.35*i;
        if(id==='shenting') {
          const R=Math.max(1.5,(.32+.27*(j%2))*r*wave);
          const bolt=s=>{
            const k=Math.round(s*16);
            return polar(a+.13*Math.sin(k*57+j),R+.32*Math.sin(k*4.1+j)+s*1.55*Math.max(0,Math.sin(a)),.12+s*5.8*(1-t));
          };
          line(id,.34,16,bolt);
          for(let k=1;k<=2;k++){
            const [bx,by,bz]=bolt(k*.25);
            line(id,.105,7,s=>[bx+s*(k===1?-1.3:1.3)+.13*Math.sin(s*20),
              by*(1-s)+.1*Math.sin(s*15),bz+s*.94]);
          }
        } else if(id==='baizhi') {
          const curl=s=>a+.53*s+.43*s*s+t*.68;
          line(id,.42,28,s=>polar(curl(s),Math.max(.88,r*wave*.10)+r*wave*.63*Math.sin(s*1.94),.15+Math.sin(s*3.1)*1.13));
          line(id,.14,18,s=>polar(curl(s)+.1,r*wave*(.16+.59*Math.sin(s*1.78)),.24+Math.sin(s*3.1)));
        } else {
          line(id,.61,24,s=>polar(a-.71*s-t,Math.max(.88,r*wave*.07)+r*wave*.74*s,.2+2.2*s*s*(1-t)));
          line(id,.21,14,s=>polar(a-.35-.48*s-t,r*wave*(.34+.37*s),.2+1.4*s*s*(1-t)));
        }
      }
    }
    for(let j=0;j<38;j++){
      const id=ids[j%ids.length];
      if(!this.palette[id])continue;
      const a=j*2.4, r=wave*(1.25+j*31%7*.42);
      line(id,.092,4,s=>{
        const q=r*(1-.16*s), y=.34+Math.sin(t*Math.PI)*(.45+j%5*.5)-.31*s;
        if(!p.len)return polar(a,q,y);
        const d=p.len*wave*(.25+.75*(j%9)/9)-s*.72, w=p.w*.44*Math.cos(a);
        return [x+fx*d-fz*w,y,z+fz*d+fx*w];
      });
    }
  }
}
