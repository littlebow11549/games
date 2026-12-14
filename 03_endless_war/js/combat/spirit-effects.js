// Review effects borrow TeamMotion's depth-tested ribbon buffer. All positions
// are cosmetic. Durations of persistent fields come from the actual party.
import * as THREE from 'three';

const { sin, cos, PI } = Math;
const tau = 2*PI;
const clamp = t => Math.min(1,Math.max(0,t));
const rise = t => 1-(1-clamp(t))**3;
const gold = 0xffbc46, pearl = 0xffedab, night = 0x9660ff, water = 0x009dff, foam = 0x21ecff;
export const spiritInk = { yueli:gold, hailan:water, shipo:0xf59322 };

// One uniform per rig. Don't mutate materials shared by the GLTF cache.
export function lightHero(rig, ink) {
  if (rig.edge || !ink) return;
  const edge = rig.edge = {value:.24};
  const tint = {value:new THREE.Color(ink).lerp(new THREE.Color(0xfff5eb),.31)};
  const materials = new Map();
  function light(source) {
    if (!source.isMeshStandardMaterial) return source;
    if (materials.has(source)) return materials.get(source);
    const mat = source.clone();
    mat.onBeforeCompile = shader => {
      shader.uniforms.heroEdge = edge;
      shader.uniforms.heroTint = tint;
      shader.fragmentShader = 'uniform float heroEdge; uniform vec3 heroTint;\n' +
        shader.fragmentShader.replace('#include <opaque_fragment>', `
          float contour = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
          outgoingLight += diffuseColor.rgb * .28 + heroTint * heroEdge * smoothstep(.24, .90, contour);
          #include <opaque_fragment>`);
    };
    materials.set(source,mat);
    return mat;
  }
  rig.model.traverse(o => {
    if (o.isSkinnedMesh) o.material=Array.isArray(o.material) ? o.material.map(light) : light(o.material);
  });
}

export class SpiritEffects {
  constructor(lines) {
    this.lines=lines;
    this.events=[];
    this.time=0;
  }
  clear() { this.events.length=0; this.time=0; }
  trigger(h, skill) {
    const {kind,params}=skill;
    if(kind==='debuff_dome') return; // The veil itself follows party.dome.
    if (this.events.length===3) this.events.shift();
    this.events.push({kind,x:h.x,z:h.z,fx:h.face.x,fz:h.face.z,r:params.r??2.2,age:0});
  }
  daylight(h,hit) {
    if(this.events.length===3)this.events.shift();
    this.events.push({kind:'daylight',x:h.x,z:h.z,fx:h.face.x,fz:h.face.z,
      r:hit.hitbox.r,age:0,lifetime:hit.t,sign:h.combo%2?-1:1,heavy:hit.heavy});
  }
  update(h,party,dt) {
    this.time+=dt;
    if (party.barrier) this.shield(h,party.barrier.sec);
    if (party.dome) this.veil(party.dome);
    for(let i=this.events.length-1;i>=0;i--) {
      const e=this.events[i];
      const t=(e.age+=dt)/(e.lifetime??.53);
      if(t>=1) {this.events.splice(i,1);continue;}
      this.accent(e,t);
    }
  }
  focus({id,x,z},t) {
    const a=clamp(t*5);
    if(id==='yueli'){
      // The halo descends, then seals into eight rays at the release.
      for(let j=0;j<8;j++){
        const u=tau*j/8;
        this.lines.line(j%2?pearl:gold,.16,a,15,s=>{
          const d=1.85-.76*t;
          return [x+d*cos(u+.82*s),3.93-1.13*t,z+d*sin(u+.82*s)];
        });
        this.lines.line(night,.14,a,6,s=>[x+1.73*cos(u),.12+s*(2.32*t),z+1.73*sin(u)]);
      }
      return true;
    }
    if(id==='baizhi'){
      // Nine rising wisps fan out from behind the caster.
      for(let j=-4;j<=4;j++)this.lines.line(0x0ee9af,.18,a,24,s=>[
        x+j*.54*s+.32*sin(t*6+j)*s,.11+2.84*s*t,z-.42-Math.cos(j*.34)*s*1.52]);
      return true;
    }
    return false;
  }
  shield({x,z},sec) {
    const a=clamp(sec*4)*.78;
    for(let j=0;j<6;j++) {
      const yaw=this.time*.57+j*tau/6;
      // Facets open above the floor, leaving a clear window on the face.
      this.lines.line(j%2?pearl:gold,.115,a,16,s=>{
        const k=sin(PI*s), d=yaw+(s-.5)*.99;
        return [x+1.39*cos(d),.24+1.05*k**.6,z+1.39*sin(d)];
      });
      this.lines.line(gold,.14,a,4,s=>[x+1.39*cos(yaw),1.16+.55*s,z+1.39*sin(yaw)]);
    }
  }
  veil({x,z,r,left,sec}) {
    const t=sec-left, a=clamp(left*3)*.82;
    for(let j=0;j<6;j++) {
      const yaw=j*tau/6-.27*t;
      this.lines.line(night,.19,a,24,s=>{
        const u=yaw+.99*s;
        return [x+r*cos(u),.13+.13*sin(PI*s),z+r*sin(u)];
      });
      this.lines.line(0xbb88ff,.13,a,18,s=>{
        const u=yaw+.47+.28*cos(PI*s), d=r-.57*sin(PI*s);
        return [x+d*cos(u),.2+.65*sin(PI*s)**2,z+d*sin(u)];
      });
    }
  }
  breaker({x,z,r,yaw},t) {
    for(let j=0;j<4;j++) {
      const front=yaw+tau*j/4;
      for(let k=0;k<2;k++) this.lines.line(k?foam:water,k?.135:.38,1-t*t,26,s=>{
        const a=front+s*1.76-.73*t, d=r*rise(t*1.4)*(1-.36*s-.09*k);
        return [x+d*cos(a),.12+(1.13-.21*k)*sin(PI*s)**3*(1-t),z+d*sin(a)];
      });
    }
  }
  accent({kind,x,z,r,fx,fz,sign,heavy},t) {
    const open=rise(t*1.6), a=1-t*t;
    const polar=(u,d,y)=>[x+d*cos(u),y,z+d*sin(u)];
    const local=(u,d,y)=>[x+fx*d-fz*u,y,z+fz*d+fx*u];
    const line=(color,w,n,path)=>this.lines.line(color,w,a,n,path);
    const jade=0x00dba6, fire=0xff4711;
    switch(kind) {
      case 'daylight': {
        const angle=Math.atan2(fz,fx), arc=heavy?tau:PI*.65;
        const tip=angle+sign*arc*(rise(t*1.89)-.5);
        for(let j=0;j<3;j++)line(j===1?night:gold,j?.115:.35,40,s=>{
          const u=tip-sign*arc*s;
          return polar(u,r*(.96-j*.12),.61+.66*(1-s)+.2*j);
        });
        const [px,py,pz]=polar(tip-sign*.12,r*.91,1.24);
        line(pearl,.26,6,s=>[px,py+1.59*(s-.5),pz]);
        line(pearl,.16,6,s=>[px+s-.5,py,pz]);
        break;
      }
      case 'dash_burst': // Twin tongues of fire tear away from the launch point.
        for(const side of [-1,1])for(let j=0;j<3;j++)line(j?fire:gold,.22,20,s=>
          local(side*(.23+.96*sin(s*PI)+.24*j),open*(3.2*s-1.1),.21+(1-s)**2*(2.5-j*.57)*a));
        break;
      case 'spin_aoe': // Feather barbs sweep behind the heel.
        for(let j=0;j<8;j++)line(j%2?gold:fire,.23,16,s=>
          polar(open*5-j*.44-.62*s,r*(.63+.41*s),.38+s*(1.6-j*.14)));
        break;
      case 'landing_aoe':
        for(let j=0;j<7;j++)line(fire,.32,12,s=>polar(j*tau/7,.34+open*r*s,.18+2.46*(1-s)**4*a));
        break;
      case 'chain': // Charged, forked arc around the spear grip.
        for(const side of [-1,1])line(night,.18,12,s=>
          local(side*(.3+.63*sin(s*PI)+.12*sin(42*s)),s*2.8-.71,.56+s*.79+.13*sin(33*s)));
        break;
      case 'stomp':
        for(let j=0;j<5;j++)line(night,.24,10,s=>
          polar(j*tau/5+.035*sin(38*s),r*open*(.65+.23*s),.2+s*(1.8-.3*j)*a));
        break;
      case 'strike_nearest':
        line(0xb697ff,.35,14,s=>[x+.25*sin(30*s),.3+5*s,z+.19*cos(s*19)]);
        break;
      case 'heal_zone':
        for(let j=0;j<6;j++)for(const side of [-1,1])line(jade,.14,17,s=>
          polar(j*tau/6+.27*side*sin(PI*s),.38+(r-.38)*s*open,.14+s*s*.65));
        break;
      case 'self_heal':
        for(let j=0;j<3;j++)line(jade,.245,30,s=>
          polar(j*tau/3+t*4+s*3.8,1.17-.44*s,.12+2.2*s));
        break;
      case 'homing_orbs':
        for(const dir of [-1,0,1])for(const side of [-1,1])line(jade,.18,16,s=>
          local(dir*1.46*open+side*sin(s*PI)*.27,open*(2.6-Math.abs(dir)*.44)-.96*s,.87+s*s));
        break;
      case 'party_barrier':
        for(let j=0;j<8;j++)line(gold,.14,9,s=>polar(j*tau/8,1.54-.66*s*s,.18+(2.6*open)*s));
        break;
      case 'blind_burst':
        for(let j=0;j<12;j++)line(j%2?pearl:gold,j%3?.18:.38,8,s=>
          polar(j*tau/12,(.4+open*s*(r-.4))*(j%3?.68:1),.26+.5*(1-s)));
        break;
      case 'push_wave':
        for(let j=0;j<3;j++)line(j===0?water:foam,.29,35,s=>
          polar(j*tau/3+2.64*s,r*open*(.8+.2*sin(s*PI)),.21+1.04*sin(s*PI)**2*a));
        break;
      case 'dash_wave':
        for(const side of [-1,1])line(water,.32,25,s=>
          local(side*(.13+1.83*(1-s)**2),s*open*3.7,.27+.46*sin(s*PI)));
        break;
      case 'glide_volley':
        for(const side of [-1,1])for(let j=0;j<3;j++)line(j?water:foam,.17,22,s=>
          local(side*open*s*(2.9-.54*j),s*(.58-j*.73),.29+(1.68-.18*j)*sin(PI*s)));
        break;
    }
  }
  burst({ids,x,z,fx,fz,params:p,time,life}) {

    const t=clamp(time/life), spread=rise(t*1.47), a=1-t*t;
    const line=(color,w,n,path)=>this.lines.line(color,w,a*.83,n,path);
    if(ids.length>1) {
      if(ids.includes('yueli')) {
        for(let j=0;j<12;j++){
          const u=tau*j/12;
          line(j%2?gold:0xff4908,.34,25,s=>{
            const d=spread*p.r*(.2+.78*s);
            return [x+d*cos(u-.38*s),.16+2.3*a*sin(s*PI)**4,z+d*sin(u-.38*s)];
          });
          line(pearl,.15,16,s=>[x+3.4*cos(u+s*tau/12),2.95*a+.24,z+3.4*sin(u+s*tau/12)]);
        }
        return true;
      }
      if(ids.includes('shipo')) {
        for(let j=0;j<7;j++){
          const w=(j-3)*p.w/7;
          line(water,.44,22,s=>[x+fx*s*spread*p.len-fz*w,.24+.43*sin(s*PI*3),z+fz*s*spread*p.len+fx*w]);
          line(gold,.23,6,s=>{
            const d=spread*p.len, u=tau*s, v=w+.58*sin(u);
            return [x+fx*d-fz*v,1.23+.98*cos(u),z+fz*d+fx*v];
          });
        }
        return true;
      }
      return false;
    }
    if(ids[0]==='hailan') {
      // The crest spans the actual rectangular hit area. Two fins break
      // from the leading edge, followed by crests and white water.
      const point=(d,u,y)=>[x+fx*d-fz*u,y,z+fz*d+fx*u];
      const front=p.len*(1-(1-t)**1.6);
      for(let j=0;j<3;j++)line(j%2?foam:water,j===0?.46:.19,38,s=>{
        const u=(s-.5)*p.w;
        return point(Math.max(0,front-j*.31-1.2*sin(PI*s)**2),u,.25+(.86+.68*sin(PI*s*5+t*6-j*.43))*(1-j*.15));
      });
      for(const side of [-1,1])for(let j=0;j<5;j++)line(j%2?water:foam,.23,22,s=>
        point(front*(1-.64*s),side*p.w*.5*s*(1-.1*j),.36+(2.74-.43*j)*sin(s*2.25)*a));
      for(let j=0;j<19;j++){
        const k=(j*7%19)/19, u=(k-.5)*p.w*.90, spray=(j*11%19)/19;
        line(foam,.10,8,s=>point(front*(.78-.42*spray-.13*s),u+.26*sin(j+s*2),.2+spray*sin(PI*s)*.75));
      }
      return true;
    }
    if(ids[0]==='yueli') {
      // A stained-glass rose opens on the ground. Light falls through each
      // lancet rather than borrowing the phoenix's wings or the fox's tails.
      for(let j=0;j<8;j++){
        const yaw=j*tau/8;
        for(const side of [-1,1])line(j%2?night:gold,.185,22,s=>{
          const u=yaw+side*.35*sin(PI*s), d=.88+3.53*spread*s;
          return [x+d*cos(u),.18+.34*sin(PI*s),z+d*sin(u)];
        });
        const dx=3.22*cos(yaw), dz=3.22*sin(yaw);
        line(pearl,j%2?.18:.36,12,s=>[x+dx,.18+5.4*(1-s*spread),z+dz]);
        // Diamond panes, staggered by alternating height.
        for(const side of [-1,1])line(gold,.13,8,s=>[x+dx+side*.31*(1-Math.abs(2*s-1)),.61+t*1.4+(j%2)*.61+1.29*s,z+dz]);
      }
      return true;
    }
    if(ids[0]==='weiyan') {
      for(const side of [-1,1])for(let j=0;j<6;j++) {
        const length=spread*(4.55-.26*j);
        line(j%2?gold:0xff4810,j%2?.14:.29,26,s=>[
          x+side*(.56+length*s),.58+spread*((3.68-.52*j)*s+.53*sin(PI*2*s+t*2)*s),
          z-.8-s*(1.6-.37*j)]);
      }
    }
    return false;
  }
}
