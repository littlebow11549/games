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
    this.hzStart=null;this.samples=0;this.period=0;this.divisor=0;
    this.previous=null;this.interval=0;this.slots=0;this.worst=0;this.missed=0;
  }
  sample(now,target){
    const step=1000/target;
    if(this.previous!==null&&now<=this.previous)return 0;
    const interval=this.previous===null?0:now-this.previous;
    this.previous=now;
    // Follow the actual callback clock, including 59.94 / 119.88 Hz and
    // coarse WebKit timestamps. Lock to every N callbacks near an integer
    // ratio, so a late timestamp never induces a long/short frame pair.
    // Leaving a 30 Hz power cap can double or quadruple the callback rate.
    // Release the old divisor before the 48-sample window has caught up.
    // A single short callback can just be timestamp quantization.
    const pair=(interval+this.interval)*.5;
    this.interval=interval;
    if(this.hzStart===null||interval>step*2.6){
      this.slots=0;
      this.hzStart=now;this.samples=0;
      this.divisor=0;this.period=0;
    }else if(this.period&&pair<.66*this.period){
      this.hzStart=now;this.samples=0;
      this.period=pair;
      const slots=step/pair,rounded=Math.round(slots);
      this.divisor=Math.abs(rounded-slots)<rounded*.086?rounded:0;
      this.slots=Math.max(0,Math.round((now-this.last)/pair)-1);
    }else if(++this.samples>=(this.period?48:16)){
      let period=(now-this.hzStart)/this.samples;
      if(Math.abs(period-this.period)<this.period*.08)period=.56*this.period+.44*period;
      this.period=period;
      const slots=step/this.period,rounded=Math.round(slots);
      const tolerance=rounded===this.divisor?.031:.022;
      this.divisor=Math.abs(slots-rounded)<=tolerance*rounded?rounded:0;
      this.hzStart=now;this.samples=0;
    }
    const delta=this.last===null?step:now-this.last;
    this.slots++;
    if(this.divisor){
      // A missed callback must not defer a frame that is already due.
      if(delta<step*.68||this.slots<this.divisor&&delta<step-1)return 0;
      this.due=now+step;
    }else{
      // A fractional ratio (e.g. 90 Hz / 60 FPS) needs alternating gaps.
      // Choose the closest available refresh without repaying stalls.
      const slack=this.period?Math.min(step*.37,this.period*.47):Math.min(3.72,step*.23);
      if(this.due!==null&&now+slack<this.due)return 0;
      this.due=(this.due===null||now-this.due>=step*.84?now:this.due)+step;
    }
    this.last=now;
    this.slots=0;
    if(this.warm){this.warm--;this.start=now;return delta;}
    this.frames++;
    this.worst=Math.max(this.worst,delta);
    if(delta>step*1.14)this.missed++;
    if(delta>step*1.42)this.late++;
    const elapsed=now-this.start;
    if(elapsed>=720&&this.frames>=5){
      const rate=this.frames*step/elapsed;
      // Ignore an isolated shader compile, screen rotation or OS hiccup.
      // Downshift on repeated misses; require several quiet windows before
      // attempting to restore the higher pixel density.
      // Some mobile webviews cap rAF to 30 even with 60 selected. A
      // perfectly regular cap alone is not evidence of GPU pressure.
      const capped=target===60&&Math.abs(rate-.5)<.014&&this.worst<36;
      if(!capped&&rate<.9&&(this.late>=2||this.missed>=this.frames*.48)){
        if(now-this.lastRaise<2600)this.recovery=Math.min(15600,this.recovery*1.75);
        this.lastRaise=-Infinity;
        this.tier=Math.min(budgets.length-1,this.tier+(rate<.59?2:1));
        this.good=0;
      }else if(capped||rate>.97&&this.late<=1){
        this.good=Math.max(0,this.good)+elapsed;
        if(this.tier&&this.good>=this.recovery){
          this.tier--;this.good=0;this.lastRaise=now;
        }
      }else this.good=0;
      this.start=now;this.frames=0;this.late=0;this.worst=0;this.missed=0;
    }
    return delta;
  }
}
