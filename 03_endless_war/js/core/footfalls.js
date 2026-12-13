// Count real travel only. All languages share the wordless story breaths.
const breaths = {
  weiyan: ['story_breath_m', 2], shenting: ['story_breath_m', 0], shipo: ['story_breath_m', -2],
  baizhi: ['story_breath_f', 1], hailan: ['story_breath_f', 0], yueli: ['story_breath_f', -1],
};

export class Footfalls {
  constructor(audio) {
    this.audio=audio;
    this.reset();
  }
  preload() {
    this.audio?.preload([...(this.audio.catalog.movement ?? []).map(s => s.id), 'story_breath_m', 'story_breath_f']);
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
    if(!exploring || this.cooldown || !breaths[id]) {
      this.moving=0;
      return;
    }
    this.moving+=dt;
    if(this.moving<2.5)return;
    const [voice,pitch]=breaths[id];
    this.moving=0;
    if(a.play(voice,{pitch,vol:.42})){
      this.voice=voice;
      this.cooldown=18;
    }
  }
}
