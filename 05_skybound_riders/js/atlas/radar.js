import {items} from '../config.js?v=r54-infinity';
import {discovery,nearestZone,horizontal,atlas} from './catalog.js?v=r54-world';
import {view,disc,terrain,line,loadTile,player} from './surface.js?v=r54-world';

export function traffic(c,v,session,small=false){
  const {cargo=[],traffic=[]}=session.encounters;
  c.save();
  // The two distinct shapes remain distinguishable in greyscale.
  for(const point of cargo){
    const {x,y}=v.project(point),r=small?3.3:5.3;
    if(x<0||y<0||x>v.width||y>v.height)continue;
    c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();
    c.lineWidth=2;c.strokeStyle='#041124';c.stroke();
    c.fillStyle=items[point.key].color;c.fill();
  }
  for(const point of traffic){
    if(point.touched)continue;
    const {x,y}=v.project(point),r=small?4:6;
    if(x<0||y<0||x>v.width||y>v.height)continue;
    c.beginPath();c.moveTo(x,y-r);c.lineTo(x+.92*r,y+r*.69);c.lineTo(x-.92*r,y+r*.69);c.closePath();
    c.lineWidth=1.7;c.strokeStyle='#280908';c.stroke();c.fillStyle='#ff6453';c.fill();
    if(!small){
      const length=Math.hypot(point.vx,point.vz);
      if(length>0){
        c.beginPath();c.moveTo(x,y);c.lineTo(x-12*point.vx/length,y-12*point.vz/length);
        c.lineWidth=1.45;c.strokeStyle='#ff9c8f';c.stroke();
      }
    }
  }
  c.restore();
}
export function saveTrail(s){
  const p=s.f,trail=s.chartTrail??=[];
  const last=trail.at(-1);
  if(!last||horizontal(last,p)>32){
    if(trail.length===256)trail.shift();
    trail.push({x:p.x,z:p.z});
  }
}

// Only this small 2D canvas repaints at 10 Hz. The main WebGL draw and
// input never wait for a file or the overview screen.
export class Radar{
  constructor(canvas){
    this.canvas=canvas;
    this.c=canvas.getContext('2d',{alpha:false});
    this.last=-1;
    this.listening=new WeakSet();
    this.tile=tile=>{
      const entry=loadTile(tile);
      if(!entry.image&&!entry.error&&!this.listening.has(entry)){
        this.listening.add(entry);
        const active=this.active;
        entry.ready.then(()=>{
          if(this.active===active&&this.canvas.isConnected)this.draw(active,true);
        });
      }
      return entry;
    };
  }
  draw(session,force=false){
    const {f,options:o,goals}=session;
    if(!atlas[o?.map])return;
    if(!force && f.time>=this.last&&f.time-this.last<.097)return;
    this.last=f.time;
    saveTrail(session);
    let scene=o;
    if(o.map==='wild'){
      this.zone=nearestZone(f,this.zone||o.zone);
      scene={...o,zone:this.zone};
    }
    const c=this.c;
    const focus=goals.target;
    const span=(o.mode==='mission'||o.mode==='survive'?1280:1740)+Math.min(1400,f.speed*3.65);
    const v=view(100,100,f.x,f.z,100/span);
    c.setTransform(this.canvas.width/100,0,0,this.canvas.height/100,0,0);
    this.active=session;
    const {drawn,error}=terrain(c,v,scene,false,this.tile);
    this.canvas.dataset.relief=drawn?'ready':error?'unavailable':'pending';
    c.fillStyle='#00132442';c.fillRect(0,0,100,100);
    disc(c,50,50,25,null,'#cef0ff40',.7);
    for(const p of discovery[o.map]){
      if(p.key===focus?.key||p.kind==='zone'||horizontal(f,p)>span*.5)continue;
      const q=v.project(p);
      disc(c,q.x,q.y,2.45,goals.visited.has(p.key)?'#95f5b5':'#f9f3d4','#041628',1.1);
    }
    const trail=session.chartTrail;
    line(c,v,trail.slice(-38),'#61dcff',1.65,[],false);
    if(focus){
      const race=o.mode==='race';
      const path=race?goals.gates.slice(goals.index):goals.queue||[];
      line(c,v,[f,focus,...(race?path.slice(1):path)],'#ffd173',1.55,[3.5,2.4]);
      if(race)for(const p of path){
        const q=v.project(p);disc(c,q.x,q.y,2.4,'#103044','#fbd072',1.4);
      }
      const p=v.project(focus);
      const dx=p.x-50,dy=p.y-50,d=Math.hypot(dx,dy);
      if(d>40){
        c.save();c.translate(50,50);c.rotate(Math.atan2(dx,-dy));
        c.beginPath();c.moveTo(-5,-36);c.lineTo(0,-45);c.lineTo(5,-36);c.closePath();
        c.strokeStyle='#311902';c.lineWidth=2;c.stroke();c.fillStyle='#ffca50';c.fill();c.restore();
      }else disc(c,p.x,p.y,4.2,'#ff9026','#fff0ac',1.3);
    }
    traffic(c,v,session,true);
    player(c,v,f,true);
    this.canvas.dataset.zone=this.zone||o.map;
  }
}
