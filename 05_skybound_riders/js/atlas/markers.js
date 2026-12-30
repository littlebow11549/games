import {disc,line,player} from './surface.js?v=r54-world';
import {traffic} from './radar.js?v=r54-infinity';

const paths={
  gate:'M-8 -6Q0 -4 8 -6M-8 -2H8M-5 -5V7M5 -5V7M0 -4V-2',
  heritage:'M-8 -2L0 -7 8 -2H-8M-6 0V4M-2 0V4M2 0V4M6 0V4M-8 6H8',
  station:'M-6 4V-5Q-6 -7 0 -7T6 -5V4ZM-6 -1H6M-3 2H-2M2 2H3M-2 4L-5 7M2 4L5 7',
  stadium:'M-8 -2A8 4.5 0 1 1 8 -2A8 4.5 0 1 1 -8 -2M-8 -2L-6 4Q0 8 6 4L8 -2',
  peak:'M-8 5 -2 -6 1 -1 3 -4 8 5ZM-5 0 -2 1 0 -1',
  tower:'M-5 7 -2 0 -1 -5H1L2 0 5 7M0 -8V-5M-3 -1H3M-6 7H6M-4 3H4',
  city:'M-7 6V-2H-2V6M-2 6V-7H4V6M4 0H7V6M-8 6H8M1 -4V-3M1 0V1',
  water:'M-7 -2Q-4 -5 -1 -2T6 -2M-7 3Q-4 0 -1 3T6 3',
  forest:'M0 -8L-5 -1H-3L-7 4H7L3 -1H5ZM0 5V7',
  falls:'M-6 -6H5L3 -3V2M-3 -6V2M0 -6V5M-7 5H-3M3 5H7',
  bridge:'M-8 4H8M-5 -5V6M5 -5V6M-8 0L-5 -4Q0 4 5 -4L8 0',
  arch:'M-7 6V0A7 7 0 0 1 7 0V6H3V0A3 3 0 0 0 -3 0V6Z',
  beach:'M-7 0Q-5 -10 7 -3ZM0 -1L3 6M-7 7H7',
  zone:'M-6 7V-7L6 -4 -6 1',
  start:'M0 -7 6 6 0 3 -6 6Z',
  visited:'M-6 0 -2 5 6 -5'
};
const glyphs=new Map();
function symbol(c,key,x,y,scale){
  const d=paths[key]||paths.city;
  if(!glyphs.has(d))glyphs.set(d,new Path2D(d));
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.lineCap=c.lineJoin='round';c.lineWidth=1.75;c.stroke(glyphs.get(d));c.restore();
}
const hit=(a,b,pad)=>a.x+a.w+pad>b.x&&b.x+b.w+pad>a.x&&a.y+a.h+pad>b.y&&b.y+b.h+pad>a.y;
const box=(x,y,w,h)=>({x,y,w,h});
function caption(c,pill,where){
  const {x,y,w,h}=where;
  const {text,selected,active}=pill;
  const ink=selected?'#ffda83':active?'#ffe8c2':'#f4fbff';
  c.fillStyle=selected?'#1c1f26f8':'#061928e0';
  c.strokeStyle=selected?'#ffba5f':'#a4d6f549';
  c.beginPath();c.roundRect(x,y,w,h,5);c.fill();c.lineWidth=1;c.stroke();
  c.fillStyle=ink;c.fillText(text,x+w/2,y+h/2+.35);
}

// Pins stay at their surveyed coordinates. Labels try eight placements,
// with a short leader when towers share the same block. The whole caption
// remains tappable. The accessible selector always contains every point.
export function markers(c,v,state){
  const {points,route,flight,start,selected,t,reserved,overview,race,tour}=state;
  const {width:w,height:h}=v;
  const font=Math.min(16,Math.max(11,Math.min(w,h)*.031));
  const unit=font/12;
  c.save();
  c.textAlign='center';c.textBaseline='middle';c.font='700 '+font+'px system-ui, sans-serif';
  const pins=[],hits=[],used=reserved.slice();
  const add=(p,priority,text,active=false)=>{
    const {x,y}=v.project(p);
    if(x<4||y<4||x>w-4||y>h-4)return;
    const focus=selected===p.key&&p.kind!=='hoop'||race&&p.number===selected;
    pins.push({p,x,y,priority:focus?100:priority,text,selected:focus,active});
  };
  const actor=flight?.f||start;
  const here=v.project(actor);
  if(flight)used.push(box(here.x-14,here.y-14,28,28));
  const travelled=flight?.chartTrail;
  if(travelled)line(c,v,travelled,'#78eaff',2.05);
  if(route.length){
    const i=race?flight?.goals.index||0:0;
    if(i>0)line(c,v,[start,...route.slice(0,i)],'#87b2c6',2.5,[3,5]);
    line(c,v,[actor,...route.slice(i)],'#ffb653',race?3.3:2.6,race?[]:[6,4]);
  }
  if(flight)traffic(c,v,flight);
  for(const p of points){
    if(p.kind==='start'&&!flight&&p.index===start.index)continue;
    const on=route.some(q=>q.key===p.key);
    const name=p.kind==='start'?t(p.name):t(p.key);
    add(p,p.kind==='zone'?75:on?65:p.kind==='start'?62:35,name,on);
  }
  if(race){
    for(const gate of route){
      add(gate,83,gate.number===route.length?t('endPoint'):null,true);
    }
  }
  if(!flight)add(start,90,t(start.name));
  pins.sort((a,b)=>b.priority-a.priority);
  const draw=[];
  for(const pin of pins){
    const {p,active,selected:focus}=pin;
    let {x,y}=pin;
    const number=tour?route.findIndex(g=>g.key===p.key)+1:0;
    const visited=flight?.goals.visited.has(p.key);
    const gate=p.kind==='hoop',origin=p.kind==='start',zone=p.kind==='zone';
    const size=unit*(focus?14:gate?9.2:zone?12.5:origin?10.5:11.4);
    const busy=(u,v)=>used.some(o=>hit(box(u-size,v-size,2*size,2*size),o,1.5));
    const occupied=busy(x,y);
    // A waypoint may be just tens of metres from the launch arrow. Give the
    // badge its own touch area; leave the survey dot and route on the ground.
    const obscured=reserved.some(o=>hit(box(x-size,y-size,2*size,2*size),o,2));
    if(occupied&&(focus||active||zone||origin||obscured)){
      const a=Math.atan2(y-here.y,x-here.x);
      search:for(const radius of [19,28,38,48,60,76,92]){
        for(let i=0;i<16;i++){
          const theta=a+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8;
          const u=x+radius*Math.cos(theta)*unit,v=y+radius*Math.sin(theta)*unit;
          if(u-size<3||u+size>w-3||v-size<3||v+size>h-3||busy(u,v))continue;
          c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
          const color=origin?'#7decff':active||focus?'#ffd082':'#e0f2ff';
          c.lineWidth=3.4;c.strokeStyle='#081728';c.stroke();
          c.lineWidth=1.5;c.strokeStyle=color;c.stroke();
          disc(c,x,y,2.8,color,'#082037',1.25);
          hits.push({x,y,r:6,point:p});
          x=pin.x=u;y=pin.y=v;
          break search;
        }
      }
    }
    const tiny=!focus&&(!origin||p.index!==start.index)&&!zone&&(
      busy(x,y)||race&&!gate||overview&&!active&&pin.priority<60);
    const r=tiny?3.3*unit:size;
    const rect=box(x-r,y-r,r*2,r*2);
    if(!tiny)used.push(rect);
    hits.push({x,y,r:Math.max(r+4,tiny?9:15),point:p});
    draw.push({...pin,r,tiny,number,visited,gate,origin,zone});
  }
  for(const pin of draw){
    if(!pin.text||pin.tiny)continue;
    const {x,y,r,selected:focus}=pin;
    const width=Math.ceil(c.measureText(pin.text).width)+font*1.16,height=Math.round(font*1.81);
    const delta=r+4,shifts=[
      [delta,-height/2],[-delta-width,-height/2],[-width/2,delta],[-width/2,-delta-height],
      [delta,3],[delta,-height-3],[-delta-width,3],[-delta-width,-height-3]
    ];
    let place;
    for(const radius of (focus||pin.zone||pin.active||pin.origin?[0,18,38,60]:[0])){
      for(const [dx,dy] of shifts){
        const px=Math.max(5,Math.min(w-width-5,x+dx+Math.sign(dx+width/2)*radius));
        const py=Math.max(6,Math.min(h-height-6,y+dy+Math.sign(dy+height/2)*radius));
        const candidate=box(px,py,width,height);
        if(!used.some(o=>hit(candidate,o,2))){place=candidate;break;}
      }
      if(place)break;
    }
    if(place){
      used.push(place);pin.place=place;
      hits.push({rect:place,point:pin.p});
      c.beginPath();c.moveTo(x,y);
      c.lineTo(Math.max(place.x,Math.min(x,place.x+width)),Math.max(place.y,Math.min(y,place.y+height)));
      c.strokeStyle=focus?'#ffcc78':'#e4faffc6';c.lineWidth=1.35;c.stroke();
    }
  }
  for(const pin of draw.reverse()){
    const {p,x,y,r,active,selected:focus,tiny,number,gate,origin,visited,zone}=pin;
    const passed=gate&&p.number<=(flight?.goals.index||0);
    const shade=passed||visited?'#78f2bb':origin?'#7decff':focus||active?'#ffca72':zone?'#f8e7bb':'#d8f2ff';
    if(!tiny&&focus)disc(c,x,y,r+4.5,'#ffa32c21','#ffce82c2',1.3);
    disc(c,x,y,r+.8,'#031320ec','#041324bd',2.3);
    disc(c,x,y,r,focus||tiny?shade:'#061a28e8',shade,Math.max(1.2,unit*1.45));
    if(tiny)continue;
    c.strokeStyle=c.fillStyle=focus?'#271a0b':shade;
    if(gate||number>0){
      c.save();c.font='800 '+Math.round(r*1.26)+'px system-ui, sans-serif';
      c.fillText(String(gate?p.number:number),x,y+.32);c.restore();
    }else symbol(c,visited?'visited':p.kind,x,y,r/12);
  }
  for(const pin of draw)if(pin.place)caption(c,pin,pin.place);
  if(flight)player(c,v,flight.f);
  c.restore();
  return hits;
}
