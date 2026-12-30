import * as T from '../vendor/three/three.module.js';
import {mix,clamp,damp,smooth,angleDiff} from './math.js?v=r54-world';

export class Chase {
  constructor(camera,flight,world){
    this.camera=camera;
    this.world=world;
    this.heading=flight.yaw;this.pitch=flight.pitch;
    this.bank=0;this.reset=true;this.range=flight.stats.range;
    this.target=new T.Vector3();
    this.center=new T.Vector3();
    this.trail=new T.Vector3();
    this.eyes=new T.Vector3();
    this.view='third';
  }
  update(f,rider,dt,reduced,look,view='third',kick=0){
    const {world,camera,target,center,trail}=this;
    // Rear look is momentary and never changes the saved camera.
    const mode=look?'third':view;
    if(mode!==this.view){this.reset=true;this.view=mode;}
    const t=f.time;
    // The transient is applied outside the normal lens damping. It cannot
    // accumulate when the same frame is drawn twice.
    const punch=reduced?0:kick*(mode==='third'?5.35:3.2)*smooth(.25,1,f.takeoff);
    const slow=reduced?.25:1;
    const level=smooth(0,1,f.takeoff);
    const speed=smooth(35,390,f.speed);
    // Optical flow is strongest close to surfaces. Ease into the dive and
    // let the horizon slowly settle as the rider clears a roof or a bridge.
    const dive=smooth(12,94,-f.vertical);
    const skim=(1-smooth(9,135,f.alt))*smooth(32,155,f.speed);
    const wind=reduced?0:clamp(.54*dive+.37*skim+.23*((f.flow||f.breeze)?.pass||0));
    this.wind=this.reset?wind:damp(this.wind,wind,wind>this.wind?4:2.1,dt);
    const widen=(f.boost*.65+speed*.35)*slow+this.wind*.61;
    const narrow=smooth(1.24,.54,camera.aspect);
    const spread=1+narrow*(.17+.25*clamp((.74-camera.aspect)*3.1));
    // Pull back from the rider as the skyline opens up. Leave head cameras
    // and reduced-motion flights free of the introductory dolly.
    const launch=f.flow&&!reduced?1-smooth(0,1.65,t):0;
    // Fit each silhouette instead of shrinking all riders to the widest wings.
    // The extra clearance at launch keeps outstretched tips inside the phone.
    const wide=f.id==='pilot'||f.id==='angel';
    const approach=wide?.938:f.id==='blade'?.828:.787;
    const zoom=mix(.77,1,level)*f.stats.range*(1+.17*widen)*spread*
      mix(1,approach,smooth(.38,1,level))*(1-(wide?.118:.193)*launch);
    this.range=this.reset?zoom:damp(this.range,zoom,4.6,dt);
    this.heading+=angleDiff(f.yaw,this.heading)*(1-Math.exp(-dt*(reduced?12:6)));
    this.pitch=damp(this.pitch,f.pitch*(reduced?.66:.79),5.6,dt);
    this.bank=damp(this.bank,f.roll*(.135+this.wind*.068)*slow,4.6,dt);
    const yaw=this.heading-(1-level)*.95*slow+(look||0);
    // In a steep Xinyi dive, keep the spire in the chase frame while the
    // pilot looks down. Release this offset as the rider levels out.
    const pitch=f.flow?this.pitch+.255*smooth(.18,.59,-this.pitch)*(1-.68*narrow):this.pitch;
    const sh=Math.sin(yaw),ch=Math.cos(yaw);
    const cp=Math.cos(pitch),sp=Math.sin(pitch);
    let y=f.y+Math.sin(t*2.1)*.04*slow;
    if(f.takeoff<1)y+=(Math.sin(level*3.14159)*1.15-(1-level)*1.14)*slow;
    center.set(f.x,y,f.z);
    rider.position.copy(center);
    rider.rotation.set(f.pitch,-f.yaw,f.roll,'YXZ');
    rider.visible=true;
    if(mode!=='third'){
      this.closeup(f,rider,mode,widen,narrow,dt,reduced,punch);
      return;
    }
    const r=this.range;
    const high=(f.id==='pilot'?.237:.204)+(1-level)*.1;
    trail.set(-sh*cp*r,(-sp+high*cp)*r,ch*cp*r);
    target.copy(center).add(trail);
    target.y=Math.max(1.6,world.heightAt(target.x,target.z)+1.45,target.y);
    // Sweep out from the pilot, keeping the line of sight clear near rock and building corners.
    trail.subVectors(target,center);
    for(let k=.18;k<=1.04;k+=.075){
      const x=center.x+trail.x*k,z=center.z+trail.z*k,y=center.y+trail.y*k;
      const block=world.probe(x,y,z,.37);
      if(block||y<world.heightAt(x,z)+.55){
        target.copy(center).addScaledVector(trail,Math.max(.16,k-.12));break;
      }
    }
    const shake=reduced?0:.145*f.hit+.04*f.boom+.007*f.boost;
    target.x+=Math.sin(t*77.7)*shake;
    target.y+=Math.cos(t*95.1)*shake;
    camera.position.copy(target);
    const fov=(camera.aspect<1.45?64:58)+narrow*15+widen*(16-6*narrow)+speed*4*slow+f.boom*4*slow;
    camera.near=.22;
    this.lens=this.reset?fov:damp(this.lens,fov,6,dt);
    camera.fov=this.lens+punch;
    camera.updateProjectionMatrix();
    // Low central silhouette leaves room for the horizon and warning area.
    const framing=((f.id==='pilot'?.18:.15)-.059*narrow)*r+(1-level)*-.65;
    target.copy(center);
    target.y+=framing;
    target.x+=ch*f.turn*.46;
    target.z+=sh*f.turn*.46;
    camera.up.set(0,1,0);
    camera.lookAt(target);
    camera.rotateZ(this.bank);
    camera.updateMatrixWorld();
    this.reset=false;
  }

  closeup(f,rider,mode,widen,narrow,dt,reduced,punch){
    const {camera,world,eyes,center,target,trail}=this;
    // Use the animated head joint for position. Gaze follows the horizon independently
    // of the costume and the character's idle, impact and wing animations.
    this.head??=rider.getObjectByName('Eye center')||rider.getObjectByName('Head');
    this.head.getWorldPosition(eyes);
    if(this.head.name==='Head')eyes.y+=.095;
    const first=mode==='first';
    const yaw=f.yaw+angleDiff(this.heading,f.yaw)*(first?.22:.51);
    const pitch=f.pitch*.73+this.pitch*.27;
    const sh=Math.sin(yaw),ch=Math.cos(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    // A high wing sweeps into the over-shoulder lens on a bank. Lean
    // towards the open side before the obstacle sweep, without rolling
    // the horizon further or removing any feathers.
    const openSide=!first&&f.id==='angel'?smooth(.14,.92,Math.abs(f.roll)):0;
    const lift=first?.025:.51+.102*openSide;
    const distance=first?-.057:((f.id==='pilot'?1.47:f.id==='angel'?1.24:1.11)+narrow*.52)*(1+widen*.13);
    trail.set(-sh*cp*distance+sh*sp*lift,sp*(-distance)+cp*lift,ch*cp*distance-ch*sp*lift);
    const shoulder=-.207*openSide*Math.sign(f.roll);
    trail.x+=ch*shoulder;trail.z+=sh*shoulder;
    target.copy(eyes).add(trail);
    if(!first){
      trail.subVectors(target,center);
      for(let i=1;i<=9;i++){
        const k=i/9;
        const x=center.x+trail.x*k,z=center.z+trail.z*k,y=center.y+trail.y*k;
        if(world.probe(x,y,z,.19)||y<world.heightAt(x,z)+.23){
          target.copy(center).addScaledVector(trail,Math.max(.15,k-.15));break;
        }
      }
    }
    target.y=Math.max(.43,world.heightAt(target.x,target.z)+.34,target.y);
    const shake=reduced?0:.019*f.hit+.008*f.boom;
    target.x+=shake*Math.sin(f.time*77);
    target.y+=shake*Math.cos(f.time*68);
    camera.position.copy(target);
    const flow=f.flow||f.breeze;
    const glide=flow&&first;
    // Gentle dip at height reveals the street below. Ease to level at bridge height.
    const liftGaze=glide?(reduced?0:flow.pull*.031-flow.acceleration*.014):0;
    const angle=glide?pitch-.029-.19*smooth(19,610,f.alt)+liftGaze:first?pitch-.073:pitch-.09;
    target.set(sh*Math.cos(angle),Math.sin(angle),-ch*Math.cos(angle)).add(camera.position);
    camera.up.set(0,1,0);
    camera.lookAt(target);
    camera.rotateZ(this.bank*(first?1.62:1.21));
    if(glide&&!reduced){
      camera.rotateY(-.038*f.turn);
      camera.rotateZ(.041*flow.lean);
      camera.translateX(-.114*flow.lean);
      camera.translateY(-.09*flow.pull+.012*flow.pressure*Math.sin(f.time*20.2));
    }
    const fov=glide?65+narrow*21+(reduced?0:7.1*smooth(15,137,f.speed)+3.6*flow.pressure+7.5*widen):
      (first?74:65)+narrow*(first?13:18)+(first?12:13)*widen;
    this.lens=this.reset?fov:damp(this.lens,fov,6,dt);
    camera.fov=this.lens+punch;
    camera.near=first?.21:.154;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    this.reset=false;
  }
}
