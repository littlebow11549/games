// Optional continuous manoeuvres. Free flight stays open after earning the seal.
export const sealsKey='skybound-riders.seals.v1';
export const region=o=>o.map==='wild'?o.zone:o.map==='taipei'&&o.mode==='free'?['basin','xinyi','tamsui'][o.departure]||'basin':o.map;
const tests={
  basin: [6,f=>f.alt>=500],
  xinyi: [2,f=>f.vertical<-42],
  tamsui:[3,f=>f.alt<18&&f.world.heightAt(f.x,f.z)<0],
  shanghai:[3,f=>f.speed>=200],
  tokyo:[4,f=>f.vertical>=30],
  hollywood:[3,f=>Math.abs(f.roll)>.49],
  dunes:[3,f=>f.alt<40&&f.speed>=100],
  grove:[4,f=>f.alt<55&&!f.burn],
  cascade:[2,f=>f.vertical>=50],
  frost:[5,f=>f.alt>=650],
  canyon:[3,f=>Math.abs(f.turn)>.45&&f.alt<220],
  isles:[4,f=>f.y<35&&f.alt<35],
  shore:[3,f=>f.burn&&f.alt<140]
};
export class FlightFeat{
  constructor(options){
    this.key=region(options);
    [this.duration,this.qualifies]=tests[this.key]||tests.basin;
    this.time=0;
    this.won=false;
  }
  update(f,dt){
    if(this.won)return false;
    this.time=f.speed>=30&&!f.hit&&this.qualifies(f)?this.time+dt:0;
    if(this.time+1e-8<this.duration)return false;
    this.time=this.duration;
    this.won=true;
    return true;
  }
}
