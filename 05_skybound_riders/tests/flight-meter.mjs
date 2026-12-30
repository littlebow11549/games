// Verify the pause statistics independently from the pacer and simulator.
import assert from 'node:assert/strict';
import {FlightMeter} from '../js/flight-meter.js';
const m=new FlightMeter();
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
for(const fps of [30,60]){
  let t=0;
  const push=()=>m.draw(t+=1000/fps);
  m.reset(fps);m.draw(0);m.draw(0);
  assert(!m.report().frames);
  for(let i=1;i<=fps*600;i++){
    if(i%127===0){m.resume(fps);m.draw(t+=1700);}
    push();
  }
  const r=m.report(390,844,'low');
  assert.equal(r.frames,fps*600);
  near(r.seconds,600);near(r.start,fps);near(r.recent,fps);near(r.fps,fps);
  near(r.p95,1000/fps,.051);near(r.max,1000/fps);
  assert.equal(r.late,0);assert.equal(r.freezes,0);
  for(let i=0;i<fps*15;i++)m.draw(t+=2000/fps);
  near(m.report().recent,fps/2);
  m.draw(t+=100);assert(!m.report().freezes);
  m.draw(t+=100.01);assert.equal(m.report().freezes,1);
  m.draw(t+=31000);
  near(m.report().recent,1/31);
  m.resume(fps===60?30:60);
  assert.deepEqual([m.frames,m.report().fps,m.ms,m.max,m.late,m.freezes],[0,0,0,0,0,0]);
}
m.reset(30);m.draw(0);let t=0;
for(const [n,delta] of [[90,33.333],[5,50],[4,63.5],[1,235]]){
  for(let i=0;i<n;i++)m.draw(t+=delta);
}
const {p95,p99,max,late,freezes}=m.report();
near(p95,50);near(p99,63.5);near(max,235);near(late,5);near(freezes,1);
console.log('30/60 FPS × 600 s simulated, pause, reset, exact limits, percentiles and rolling slowdown passed');
