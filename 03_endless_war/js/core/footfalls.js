// Preview only. Do not count frames or joystick pressure as distance travelled.
export class Footfalls {
  constructor(audio) {
    this.audio=audio;
    this.next=new Map();
    this.reset();
  }
  interrupt() {
    if(this.voice)this.audio?.stopEffect(this.voice);
    this.voice=null;
    this.travel=this.moving=0;
  }
  reset() {
    this.interrupt();
    this.id=null;
    this.cooldown=this.stepGap=this.step=0;
  }
  update(dt,id,distance,exploring) {
    const a=this.audio;
    if(this.id!==id || !a?.canSound || a.settings.sfxVolume===0) {
      this.interrupt();
      this.id=id;
      return;
    }
    this.cooldown=Math.max(0,this.cooldown-dt);
    this.stepGap=Math.max(0,this.stepGap-dt);
    if(!exploring && this.voice)this.interrupt();
    if(distance<.25*dt || distance>12*dt) {
      this.travel=this.moving=0;
      return;
    }
    this.travel+=distance;
    if(this.travel>=1.32 && !this.stepGap) {
      this.travel%=1.32;
      this.stepGap=.155;
      this.step=this.step%3+1;
      a.play('step_'+this.step,{vol:.62,pitch:id==='baizhi'?2:id==='shenting'?-1:0});
    }
    if(!exploring || this.cooldown || !['weiyan','shenting','baizhi'].includes(id)) {
      this.moving=0;
      return;
    }
    this.moving+=dt;
    if(this.moving<.8)return;
    const n=this.next.get(id)??1;
    const voice='walk_'+id+n;
    this.moving=0;
    if(a.play(voice)){
      this.voice=voice;
      this.next.set(id,3-n);
      this.cooldown=18;
    }
  }
}
