import {waterResponse} from './waterskim.js?v=r54-world';
import {abilities,alternates} from './abilities.js?v=r55-flight';
import {glide,senseAir,handling} from './soar.js?v=r54-world';
import {craft, items, SONIC} from './config.js?v=r55-flight';
import {angleDiff, clamp, damp, mix, smooth} from './math.js?v=r54-world';

export const neutral = () => ({turn:0, pitch:0, throttle:0, brake:false, burst:false});

// Keep exact 90 Hz boundaries despite floating-point subtraction.
const remaining=(time,dt)=>time>dt+1e-9?time-dt:0;

export class Flight {
  constructor(id,world,spawn,emit){
    this.id=id;
    this.stats=craft[id];
    this.world=world;
    this.emit=emit;
    this.reset(spawn);
  }
  reset(p){
    this.spawn={...p};
    Object.assign(this, {
      x:p.x, y:p.y, z:p.z, yaw:p.yaw, track:p.yaw, pitch:0, turn:0, roll:0, speed:0,
      throttle:86, vertical:0, energy:100, dry:false, burn:false, boost:0, boom:0,
      distance:0, peak:0, time:0, takeoff:0, alt:0, hit:0, shieldHit:0, invincible:0,
      collected:0, hits:0, nearMiss:0, effects:{}, recall:0, rebound:0, sonic:false,
      skillTime:0, skillCooldown:0, altTime:0,altCooldown:0,altSide:1,
      unlimited:false,usedUnlimited:false,
      skim:{wet:false,pressure:0,resistance:0,loss:0,level:0,entry:0,at:-1},
      edge:0, edgeWarning:false, slideSide:0, slideTime:0
    });
    this.alt=this.y-this.ground();
  }
  ground(x=this.x,z=this.z){
    return Math.max(0,this.world.heightAt(x,z));
  }
  setUnlimited(on){
    this.unlimited=!!on;
    if(!on)return;
    this.usedUnlimited=true;
    this.dry=false;this.energy=100;
  }
  castSkill(){
    if(this.takeoff<1||this.skillCooldown>0||this.skillTime>0)return false;
    const skill=abilities[this.id];
    this.skillTime=skill.duration;
    this.skillCooldown=skill.cooldown;
    if(this.id==='blade')this.speed=Math.max(this.speed,220);
    if(this.id==='angel'){
      this.energy=Math.min(100,this.energy+40);
      this.dry=false;
    }
    this.emit('skill',this.id);
    return true;
  }
  castAlt(side=this.turn){
    if(this.takeoff<1||this.altCooldown>0||this.altTime>0)return false;
    const {duration,cooldown}=alternates[this.id];
    this.altTime=duration;
    this.altCooldown=cooldown;
    this.altSide=side<-.08?-1:1;
    if(this.id==='angel')delete this.effects.slow;
    this.emit('alt',this.id);
    return true;
  }
  absorb(kind,amount){
    this.energy=Math.min(100,this.energy+amount);
    if(this.energy>20)this.dry=false;
    this.shieldHit=1;
    this.emit('absorb',kind);
  }
  collect(key) {
    this.collected++;
    if(key==='energy') this.energy=Math.min(100,this.energy+48);
    if(key==='slow') delete this.effects.turbo;
    if(key==='turbo') delete this.effects.slow;
    this.effects[key]=items[key].duration;
    this.emit('collect',key);
  }
  collide(kind){
    if(this.invincible>0 || this.takeoff<1) return;
    this.invincible=1.65;
    if(this.id==='armor'&&this.altTime>0){
      this.absorb(kind,25);
      return;
    }
    const guarded=this.id==='angel'&&this.skillTime>0;
    if(guarded||this.effects.shield){
      if(guarded)this.skillTime=0;
      else delete this.effects.shield;
      this.shieldHit=1;
      this.emit('blocked',kind);
      return;
    }
    this.hit=1;
    this.hits++;
    this.speed=Math.max(20,this.speed*.39);
    if(!this.unlimited)this.energy=Math.max(0,this.energy-24);
    this.emit('hit',kind);
  }
  update(dt,input,resolveAir){
    const st=this.stats;
    this.time+=dt;
    this.takeoff=this.flow?1:clamp(this.time/2.25);
    this.hit=Math.max(0,this.hit-dt*1.65);
    this.shieldHit=Math.max(0,this.shieldHit-dt*2.25);
    this.invincible=Math.max(0,this.invincible-dt);
    this.slideTime=Math.max(0,this.slideTime-dt);
    if(!this.slideTime)this.slideSide=0;
    this.boom=Math.max(0,this.boom-dt*1.45);
    for (const key in this.effects) {
      this.effects[key]-=dt;
      if(this.effects[key]<=0) delete this.effects[key];
    }
    this.advanceSpeed(dt,input,st);
    this.steer(dt,input,st);
    // Even the fastest assisted sprint must not cross a narrow beam between probes.
    const parts=Math.max(1,Math.ceil(Math.max(this.speed,Math.abs(this.vertical))*dt/2.25));
    for(let i=0;i<parts;i++)if(this.move(dt/parts)===false)break;
    if(this.flow)senseAir(this,dt);
    this.peak=Math.max(this.peak,this.speed);
    if(!this.sonic && this.speed>=SONIC) {
      this.sonic=true; this.boom=1;
      this.emit('sonic');
    } else if(this.speed<SONIC-14) this.sonic=false;
    // Buildings and swept aircraft contacts belong to the same interval.
    // Spend its final protected tick only once both have been processed.
    resolveAir?.(dt,input);
    this.skillTime=remaining(this.skillTime,dt);
    this.skillCooldown=remaining(this.skillCooldown,dt);
    this.altTime=remaining(this.altTime,dt);
    this.altCooldown=remaining(this.altCooldown,dt);
  }
  advanceSpeed(dt,input,st){
    const launch=smooth(.05,.95,this.takeoff);
    if(this.dry && this.energy>20) this.dry=false;
    const overdrive=this.id==='pilot'&&this.skillTime>0;
    if(overdrive&&input.brake)this.skillTime=0;
    const burn=overdrive?!input.brake:input.burst && !this.dry && this.takeoff>.65 && this.hit<.72;
    if(burn!==this.burn){this.burn=burn;if(burn)this.emit('boost');}
    if(burn&&!overdrive&&!this.unlimited) {
      this.energy=Math.max(0,this.energy-st.cost*dt);
      if(this.energy===0)this.dry=true;
    } else if(!burn)this.energy=clamp(this.energy+(this.effects.energy?19:7)*dt,0,100);
    this.boost=damp(this.boost,(burn || this.effects.turbo)?1:0,burn?5:3.8,dt);
    if(this.flow){glide(this,input,dt);return;}
    if(input.brake) this.throttle=Math.max(0,this.throttle-st.accel*2.25*dt);
    else if(input.throttle>0) this.throttle=Math.min(st.cruise,this.throttle+st.accel*input.throttle*dt);
    else this.throttle=damp(this.throttle,83,.27,dt);
    const gravity= -Math.sin(this.pitch)*23;
    let target=burn?st.max:this.throttle+gravity;
    if(this.effects.turbo) target=Math.max(target*1.14,st.max*.83);
    if(this.effects.slow) target*=.46;
    if(input.brake && !burn) target=Math.min(target,this.throttle);
    // In a powered cruise the controller would otherwise replace every bit
    // of drag on its next tick. Let thrust rebuild the lost speed over time.
    this.skim.loss*=Math.exp(-dt*1.12);
    target-=this.skim.loss;
    const impulse=target>this.speed?(burn?132:st.accel*1.5):input.brake?175:88;
    this.speed+=clamp(launch*Math.max(0,target)*(1-.68*this.hit)-this.speed,-dt*impulse,dt*impulse);
  }
  steer(dt,input,st){
    const enabled=smooth(.25,.85,this.takeoff)*(1-.84*this.hit);
    const speedTurn=mix(1.22,.52,smooth(35,365,this.speed));
    // Estimate room for a half turn from actual speed. Keep slow coast
    // passes parallel to the boundary steerable, and release on re-entry.
    const r=Math.hypot(this.x,this.z);
    const outward=(this.x*Math.sin(this.track)-this.z*Math.cos(this.track))/Math.max(1,r);
    const margin=this.world.radius-r;
    const lead=Math.min(2450,590+3.83*this.speed);
    this.edge=smooth(lead,lead*.49,margin)*smooth(-.37,.16,outward);
    if(this.edge>.05 && !this.edgeWarning) { this.edgeWarning=true;this.emit('edge'); }
    if(this.edge<.014) this.edgeWarning=false;
    const home=angleDiff(Math.atan2(-this.x,this.z),this.yaw);
    // Ease off a wall even when a protruding floor interrupted the climb.
    // Any deliberate steering immediately takes priority over this nudge.
    const assist=input.turn===0?this.slideSide*smooth(0,.38,this.slideTime)*.82:0;
    const steer=mix(input.turn*enabled+assist,clamp(home*2.5,-1,1),this.edge);
    const response=this.flow && handling[this.id];
    if(this.id==='pilot'&&this.altTime>0&&(this.edge>.35||this.hit>.9))this.altTime=0;
    const pivot=this.id==='pilot'&&this.altTime>0;
    if(pivot){
      // Integrate the full half-turn, including the fractional last tick.
      // Glide along an arc at the current speed. Boundaries and impacts
      // can take control immediately, just as in a hand-flown turn.
      const duration=alternates.pilot.duration;
      const a=1-this.altTime/duration,b=Math.min(1,a+dt/duration);
      const arc=Math.cos(Math.PI*a)-Math.cos(Math.PI*b);
      this.yaw+=this.altSide*(Math.PI/2)*arc;
      this.turn=this.altSide*Math.sin(Math.PI*b);
    }else{
      this.turn=damp(this.turn,steer,response?.bank??(this.id==='pilot'?5.6:8.2),dt);
      const agility=this.id==='blade'&&this.skillTime>0?2:1;
      this.yaw+=this.turn*st.yaw*agility*speedTurn*(input.brake?1.47:1)*dt;
    }
    this.track+=angleDiff(this.yaw,this.track)*(1-Math.exp(-dt*(response?.track??(this.id==='pilot'?5:8))));
    this.roll=damp(this.roll,-this.turn*mix(.48,1.12,smooth(0,200,this.speed)),5,dt);
    this.rebound=Math.max(0,this.rebound-dt);
    if(this.id==='angel'&&this.altTime>0&&input.pitch<-.35)this.altTime=0;
    const lift=this.id==='angel'&&this.altTime>0?
      smooth(0,.5,this.altTime)*smooth(0,80,5800-this.y):0;
    const manual=input.pitch*enabled*(this.flow?1.03:1.09);
    const pitch=this.rebound>0?.65:lift?Math.max(lift*.73,manual):manual;
    const neutralPitch=this.flow&&!pitch;
    if(this.flow&&(pitch||this.pitch>-.39))this.flow.descending=false;
    const rate=neutralPitch ? (this.flow.descending?.23:response.level)
      : response?.pitch??(this.id==='angel'?5.9:4.9);
    this.pitch=damp(this.pitch,pitch,rate,dt);
    // Hover controls remain effective even with the throttle closed.
    const climb=Math.sin(this.pitch)*Math.max(36,this.speed);
    this.vertical=damp(this.vertical,lift?Math.max(lift*83,climb):climb,10,dt);
    // Take the normal impulse off the water while the rider is still
    // pitched down. Steering takes over as soon as its lift is stronger.
    const since=this.time-this.skim.at;
    if(this.rebound>0&&this.skim.wet&&this.skim.entry>=34&&since<.29){
      this.vertical=Math.max(this.vertical,Math.min(7,.11*this.skim.entry)-9.81*since);
    }
  }
  // The highest collider can belong to a stacked floor or a bridge deck.
  // Prefer a checked tangent over snapping the rider to its roof.
  slide(x,z,dt,span){
    const free=(px,py,pz)=>py>=this.ground(px,pz)+2.55 &&
      !this.world.probe(px,py,pz,1.6);
    if(free(x,this.y,z)){
      // Keep horizontal motion under a ceiling or along the top of a roof.
      this.x=x;this.z=z;
      this.rebound=this.vertical<0?.28:0;
      this.vertical=0;
    }else{
      // Find the first open tangent on either side. Keep the contact side
      // between ticks to avoid flickering at corners. Deflect gradually so the
      // forward camera and the player's steering stay in sync.
      const step=Math.min(span,this.speed*dt)*.84;
      const rise=Math.min(1.45,(20+Math.max(0,this.vertical))*dt);
      const sign=Math.abs(this.turn)>.2?Math.sign(this.turn):this.slideSide||1;
      outer:for(const up of [rise,0]){
        const py=Math.min(5800,this.y+up);
        for(let i=1;i<=5;i++){
          for(const side of [sign,-sign]){
            const angle=this.track+side*i*Math.PI/6;
            const px=this.x+step*Math.sin(angle),pz=this.z-step*Math.cos(angle);
            if(!free(px,py,pz))continue;
            this.x=px;this.z=pz;this.y=py;
            this.slideSide=side;
            this.slideTime=.49;
            break outer;
          }
        }
      }
      this.rebound=.28;
    }
    this.alt=this.y-this.ground();
  }
  move(dt){
    const span=this.speed*dt*Math.cos(this.pitch);
    const dx=Math.sin(this.track)*span,dz=-Math.cos(this.track)*span;
    const x=this.x+dx,z=this.z+dz;
    const old=this.ground();
    const ground=this.ground(x,z);
    const min=ground+2.55;
    let y=this.y+this.vertical*dt;
    waterResponse(this,x,y,z,ground,dt);
    // A pressure cushion lets level flight skim dunes. A deliberate steep dive still impacts.
    if(y<min) {
      if((this.vertical < -34 && this.alt>1.9) || (ground-old>Math.max(.32,span*.94) && this.alt<4)) {
        this.collide(this.skim.wet?'water':'ground');
        this.rebound=.54;
      }
      y=min;
      this.vertical=Math.max(0,this.vertical);
    }
    y=Math.min(5800,y);
    const wall=this.world.probe(x,y,z,1.6);
    if(wall){
      this.collide(wall.kind);
      if(wall.kind==='building'){
        this.slide(x,z,dt,span);
        return false;
      }
      // Trees and rocks have tapered canopies. Retain their vertical escape.
      const top=wall.top+2.4;
      if(y>top-8) y=Math.max(y,top);
      else {
        const a=this.world.probe(x,y,this.z,1.6), b=this.world.probe(this.x,y,z,1.6);
        if(!a && (b || Math.abs(dx)>Math.abs(dz))) this.x=x;
        else if(!b) this.z=z;
        this.y=clamp(Math.max(this.y,y)+dt*20,this.ground()+2.55,5800);
        this.alt=this.y-this.ground();
        this.rebound=.28;
        return false;
      }
    }
    const travel=Math.hypot(x-this.x,y-this.y,z-this.z);
    this.x=x; this.z=z; this.y=y;
    this.alt=y-ground;
    this.distance+=travel;
  }
}
