// Capture the displayed pose before interrupting a fade. A new fadeOut starts at
// weight 1 in Three.js; reusing it on a partly faded action makes the body pop.
// One reusable pose + one destination bounds the mixer work during rapid hits.
export class PoseTransition {
  constructor(T, mixer, actions) {
    this.mixer=mixer;
    this.actions=new Set(actions.filter(Boolean));
    const tracks=new Map();
    for(const action of this.actions)for(const source of action.getClip().tracks){
      if(tracks.has(source.name))continue;
      const track=source.clone(),size=source.getValueSize();
      track.times=new Float32Array([0,1]);
      track.values=new Float32Array(size*2);
      const binding=new T.PropertyBinding(mixer.getRoot(),source.name);binding.bind();
      tracks.set(source.name,{track,binding,size});
    }
    this.samples=[...tracks.values()];
    this.pose=mixer.clipAction(new T.AnimationClip('Interrupted displayed pose',1,this.samples.map(s=>s.track)));
    this.pose.setLoop(T.LoopRepeat,Infinity);
    this.current=null;this.duration=0;this.elapsed=0;
  }

  to(next,duration) {
    this.shape=null;
    const time=next.time;
    if(this.current && duration>0){
      // Read live bones before stopping actions: stop() may restore bindings.
      for(const {track,binding,size} of this.samples){
        binding.getValue(track.values,0);
        for(let i=0;i<size;i++)track.values[size+i]=track.values[i];
      }
      for(const action of this.actions)action.stop();
      this.pose.stop().reset().setEffectiveWeight(1).play();
      next.reset();next.time=time;next.setEffectiveWeight(0).play();
      this.duration=duration;this.elapsed=0;
    }else{
      for(const action of this.actions)if(action!==next)action.stop();
      this.pose.stop();next.setEffectiveWeight(1).play();this.duration=0;
    }
    this.current=next;
    // Keep zero-delta updates and repeated events continuous as well.
    this.mixer.update(0);
  }

  update(dt){
    if(!this.duration)return;
    this.elapsed=Math.min(this.duration,this.elapsed+Math.max(0,dt));
    const t=this.elapsed/this.duration,w=t*t*(3-2*t);
    if(t<1)this.shape?.(t,w);
    else this.shape=null;
    this.pose.setEffectiveWeight(1-w);this.current.setEffectiveWeight(w);
    if(t===1){this.pose.stop();this.current.setEffectiveWeight(1);this.duration=0;}
  }

  dispose(){
    this.pose.stop();
    this.mixer.uncacheAction(this.pose.getClip());
    for(const {binding} of this.samples)binding.unbind();
  }
}

export const useNewMotion = (search='') => new URLSearchParams(search).get('motion')!=='old';
