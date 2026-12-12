// One pooled, depth-tested ribbon batch for the entire team. World-space
// centrelines use camera-facing edges so a slash stays legible at both FOVs.
import * as THREE from 'three';
import { tickHero } from '../world/stage11-art.js';

const TAU = Math.PI*2;
const sat = t => Math.min(1,Math.max(0,t));
const out = t => 1-(1-sat(t))**3;
const color = { weiyan:0xff5410, shenting:0x882fff, baizhi:0x03e0b1 };
const v = new THREE.Vector3();
const capacity = 4096;

class Threads {
  constructor(scene, camera) {
    this.camera=camera;
    this.data=new THREE.InterleavedBuffer(new Float32Array(capacity*9),9).setUsage(THREE.DynamicDrawUsage);
    const geometry=new THREE.BufferGeometry();
    for (const [key,size,offset] of [['position',3,0],['ink',3,3],['edge',3,6]])
      geometry.setAttribute(key,new THREE.InterleavedBufferAttribute(this.data,size,offset));
    const index=[];
    for(let i=0;i<capacity-2;i+=2) index.push(i,i+1,i+2,i+1,i+3,i+2);
    geometry.setIndex(index);
    this.phase={value:0};
    this.center=new THREE.Vector3();
    this.ally=new THREE.Vector3();
    const mat=new THREE.ShaderMaterial({
      uniforms:{phase:this.phase,center:{value:this.center},ally:{value:this.ally}},
      side:THREE.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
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
          float s=coord.y, v=coord.x;
          float fire=step(.9,pigment.r), fox=step(.8,pigment.g);
          float flow=sin(17.*s-phase)+.4*sin(29.*s+phase*1.2);
          float d=abs(v+.12*flow*fire);
          float hot=1.-smoothstep(.06,.225,d);
          float flame=.23+.16*flow;
          float body=1.-smoothstep(.27,.49,d);
          float thread=1.-smoothstep(.014,.073,abs(v+.52+.08*flow));
          float feather=1.-smoothstep(.02,.17,abs(v-.34-flame*.53));
          float glow=pow(max(0.,1.-d),1.45);
          vec3 tint=mix(vec3(.77,.60,1.),vec3(1.,.80,.14),fire);
          tint=mix(tint,vec3(.54,1.,.97),fox);
          vec3 c=mix(pigment,tint,clamp(.7*body+thread,0.,1.));
          c=mix(c,vec3(1.),hot);
          float alpha=max(body,thread*.82)+fire*feather*.7+.84*glow;
          gl_FragColor=vec4(c,coord.z*min(1.,alpha));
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
    if (alpha<=0 || this.n+2*(steps+1)>capacity) return;
    const a=this.data.array, eye=this.camera.position;
    const r=(ink>>16)/255,g=((ink>>8)&255)/255,b=(ink&255)/255;
    // Taper both endpoints to zero, including the degenerate seam between strips.
    let prev=path(0), point=prev;
    for (let i=0;i<=steps;i++) {
      const t=i/steps, next=i<steps ? path((i+1)/steps) : point;
      const [x,y,z]=point, dx=next[0]-prev[0],dy=next[1]-prev[1],dz=next[2]-prev[2];
      const ex=eye.x-x,ey=eye.y-y,ez=eye.z-z;
      const nx=dy*ez-dz*ey, ny=dz*ex-dx*ez, nz=dx*ey-dy*ex;
      const w=i===0||i===steps ? 0 : width*Math.sqrt(Math.sin(t*Math.PI))/Math.max(.00001,Math.hypot(nx,ny,nz));
      for(let side=-1;side<=1;side+=2){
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
    this.mesh.geometry.setDrawRange(0,(this.n/2-1)*6);
    this.mesh.visible=true;
  }
}

export class TeamMotion {
  constructor(g) {
    this.g=g;
    this.lines=new Threads(g.scene,g.camera);
    this.path=[];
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
    this.releasePartner();
    this.lines.reset();
    this.path.length=0;
    this.cast=this.burst=this.cue=null;
  }
  begin(cast) {
    this.clear();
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
    if(this.cast!==cast || this.g.reduceMotion)return false;
    const {hero:h,ult:u}=cast;
    this.burst={x:h.x,z:h.z,fx:h.face.x,fz:h.face.z,ids:u.heroes??[h.id],
      params:u.params,time:0,life:cast.bond ? .72 : .5};
    this.cast=null;
    return true;
  }
  get pushIn() {
    if(this.g.reduceMotion || this.g.camRig.boss)return 0;
    if(this.cast?.bond)return .265*Math.sin(Math.PI*.5*(1-this.cast.t/this.duration))**2;
    return this.burst?.ids.length===2 ? .265*(1-out(this.burst.time/.24)) : 0;
  }
  update(h,dt) {
    this.lines.phase.value=(this.lines.phase.value+dt*13)% (TAU*5);
    if(this.g.reduceMotion){ this.clear();return; }
    const party=this.g.party;
    if(this.cast && this.cast!==party.cast)this.clear();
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
    this.follow(h);
    this.lines.commit();
  }
  follow(h) {
    const a=h.mesh.userData.artHero, cue=h.artCue;
    if(cue!==this.cue) {this.cue=cue;this.path.length=0;}
    if(!a?.on || !['attack','skill','tag','dodge'].includes(a.mode))return;
    const spear=a.weapon?.weapon;
    const hand=a.mode==='dodge' ? a.model :
      spear ?? (cue.step===1 || h.id==='baizhi' && cue.step!==1 ? a.left : a.right);
    if(!hand)return;
    hand.localToWorld(v.set(0,a.mode==='dodge' ? .78 : spear ? 1.02 : .095,0));
    const path=this.path;
    path.unshift([v.x,v.y,v.z]);
    if(path.length>7)path.pop();
    const hue=color[h.id];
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
    const pull=out(t), alpha=sat(t*5);
    ids.forEach((id,i)=>{
      if(!color[id])return;
      for(let j=0;j<3;j++)this.lines.line(color[id],j ? .105 : .33,alpha,32,s=>{
        const a=Math.PI*i+TAU*(t*.88+s*.52)+j*.31;
        const r=(3.4-2.85*pull)*(1-.34*s)+.22*j;
        return [h.x+Math.sin(a)*r,.14+s*(.72+t*.54)+.18*j,h.z+Math.cos(a)*r];
      });
    });
  }
  discharge(b) {
    const {x,z,fx,fz,params:p,ids}=b, t=sat(b.time/b.life);
    const fade=1-t*t, wave=out(t*1.42);
    const line=(id,w,n,path)=>this.lines.line(color[id],w,fade,n,path);
    const polar=(a,r,y)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
    for (const [i,id] of ids.entries()) {
      if(!color[id])continue;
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
      if(!color[id])continue;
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
