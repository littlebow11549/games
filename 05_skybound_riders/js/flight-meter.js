// Browser presentation intervals observed between actual flight draws.
// No timing from a loading screen, QA step, skipped rAF, or paused clock.
// Fixed-size histories keep the normal path independent of flight length.
const horizon=30000;
const rate=(frames,ms)=>ms?frames*1000/ms:0;
export class FlightMeter{
  constructor(){
    this.history=new Float64Array(4096);
    this.histogram=new Uint32Array(10002);
    this.reset(30);
  }
  reset(target){
    this.target=target;
    this.frames=this.ms=this.late=this.freezes=this.max=0;
    this.head=this.tail=this.firstFrames=this.firstMs=0;
    this.histogram.fill(0);
    this.last=null;
  }
  resume(target){
    if(this.target!==target)this.reset(target);
    this.last=null;
  }
  draw(now){
    if(this.last===null){this.last=now;return;}
    const ms=now-this.last;
    if(ms<=0)return;
    this.last=now;
    this.frames++;
    this.ms+=ms;
    this.max=Math.max(this.max,ms);
    this.histogram[Math.min(10001,Math.round(ms*10))]++;
    if(ms>1500/this.target+1e-6)this.late++;
    if(ms>100+1e-6)this.freezes++;
    if(this.firstMs<horizon-1e-6){this.firstFrames++;this.firstMs+=ms;}
    const times=this.history,mask=times.length-1;
    // Keep the frame spanning the leading edge of the last 30 active s,
    // even if that frame alone was longer than the whole window.
    times[this.head++&mask]=this.ms-ms;
    if(this.head-this.tail>times.length)this.tail++;
    while(this.tail+1<this.head&&this.ms-times[(this.tail+1)&mask]>=horizon-1e-6)this.tail++;
  }
  percentile(fraction){
    if(!this.frames)return 0;
    let wanted=Math.ceil(this.frames*fraction);
    for(let i=0;i<this.histogram.length;i++){
      wanted-=this.histogram[i];
      if(wanted<=0)return i===10001?Infinity:i*.1;
    }
  }
  report(width,height,quality){
    const n=this.frames;
    const recentMs=n?this.ms-this.history[this.tail&(this.history.length-1)]:0;
    return {target:this.target,frames:n,seconds:this.ms/1000,fps:rate(n,this.ms),
      p95:this.percentile(.95),p99:this.percentile(.99),max:this.max,
      late:n?100*this.late/n:0,freezes:this.freezes,
      start:rate(this.firstFrames,this.firstMs),recent:rate(this.head-this.tail,recentMs),
      recentSeconds:recentMs/1000,width,height,quality};
  }
}
