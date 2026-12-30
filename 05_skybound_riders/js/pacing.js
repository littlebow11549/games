// The flight simulation stays on its 90 Hz clock. This governor controls
// presentation cadence and the existing pixel budget, never world detail.
const budgets=[1,.94,.86,.77,.69];

export class FramePacer {
  constructor(){this.reset(true);}
  get scale(){return budgets[this.tier];}
  reset(full=false){
    if(full){this.tier=0;this.recovery=4200;}
    this.last=null;this.due=null;this.start=null;this.lastRaise=-Infinity;
    this.frames=0;this.late=0;this.good=0;this.warm=2;
  }
  sample(now,target){
    const step=1000/target;
    // Keep phase through fractional rAF rounding. Missing a deadline by
    // a whole frame starts a new phase without offering catch-up draws.
    if(this.due!==null&&now+Math.min(1.65,step*.07)<this.due)return 0;
    const delta=this.last===null?step:now-this.last;
    if(delta<=0)return 0;
    this.due=(this.due===null||now-this.due>=step?now:this.due)+step;
    this.last=now;
    if(this.warm){this.warm--;this.start=now;return delta;}
    this.frames++;
    if(delta>step*1.42)this.late++;
    const elapsed=now-this.start;
    if(elapsed>=720&&this.frames>=5){
      const rate=this.frames*step/elapsed;
      // Ignore an isolated shader compile, screen rotation or OS hiccup.
      // Downshift on repeated misses; require several quiet windows before
      // attempting to restore the higher pixel density.
      if(rate<.85&&this.late>=2){
        if(now-this.lastRaise<2600)this.recovery=Math.min(15600,this.recovery*1.75);
        this.tier=Math.min(budgets.length-1,this.tier+(rate<.59?2:1));
        this.good=0;
      }else if(rate>.97&&this.late<=1){
        this.good=Math.max(0,this.good)+elapsed;
        if(this.tier&&this.good>=this.recovery){
          this.tier--;this.good=0;this.lastRaise=now;
        }
      }else this.good=0;
      this.start=now;this.frames=0;this.late=0;
    }
    return delta;
  }
}
