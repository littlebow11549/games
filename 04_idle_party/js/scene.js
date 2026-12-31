import {dungeonImpact} from './dungeon-impact.js?v=20261231-R6.8-march1';
import {createMonsterArt} from './monster-art.js?v=20261231-monsters1';
import {createLandscape} from './expedition-landscape.js?v=20261231-road1';
import {roadHalfWidth,roadFormation,roadPreviewSize,roadEncounterDepth,roadEncounterRanks,MAX_ROAD_HALF} from './road-layout.js?v=20261231-march1';
import {heroDuty} from './roster-expansion.js?v=20261221-17b';
import { createGlowFX, glowOn } from './glow-fx.js?v=20261231-R6.8-march1';
import { createAftercastFX } from './aftercast-fx.js?v=20261215-art09-party1';
import { art09Ability, readyArt09, art09Direction, art09Frame, createArt09Warmup } from './combat-art09.js?v=20261215-art09-party1';
import { currentMainNode, mainActiveDifficulty } from './main-route.js?v=20261231-R6.8-march1';
import { roadEscortName } from './road-monsters.js?v=20261231-monsters1';
import { getWorldDungeon } from './dungeons.js?v=20261215-R3.3';
import { drawDistrict, districtFoe } from './dungeon-art.js?v=20261231-road1';
// A moving strip of world-space terrain, projected onto a canvas. Characters
// stay upright like painted standees; their feet and shadows share the terrain.
const TAU = Math.PI * 2;
const originalMembers = new Set([
  'pot','bear','frostbear','flag','medic','runner','runner-sr','nilo','neon','yaocen','kuroha','queen','selevna'
]);
const memberSheets = new Map();

function requestMemberSheet(id) {
  let sheet=memberSheets.get(id);
  if(!sheet) {
    sheet=new Image();
    memberSheets.set(id,sheet);
    sheet.src=new URL('../assets/runtime/pic/combat-r3/'+id+'.webp',import.meta.url).href;
  }
  return sheet;
}

function drawMemberSheet(c, id, walking, acting, time) {
  const sheet=requestMemberSheet(id);
  if(!sheet.complete){
    ellipse(c,0,.4,9,2.7,"#26332e75");
    return true;
  }
  if(sheet.naturalWidth!==512 || sheet.naturalHeight!==256)return false;
  const scale=.21, stride=walking?Math.sin(time*8):0;
  ellipse(c,0,.4,9,2.7,'#26332e75');
  c.translate(stride*.7,-Math.abs(stride)*1.3);
  c.drawImage(sheet,acting?256:0,0,256,256,-128*scale,-240*scale,256*scale,256*scale);
  return true;
}
const lanes = [-22,-13,-9,-8,-6.6,-3.3,0,3.3,6.6,8,9,13,22];
const turf = ['#405c4e','#425f51','#415d50','#496353','#4f6757'];
const gravel = ['#a18e6a','#a4916c','#a79470','#a18c68','#aa9572'];
const bank = ['#647454','#707b5b','#727c5d','#697859'];
const leaves = ['#143e3a','#205348','#345e4c','#477159','#608067'];
const ink = '#283a36';
const rnd = (a,b=0) => { const v=Math.sin(a*78.233+b*137.17+3.1)*43758.54; return v-Math.floor(v); };
const pathX = z => 4*Math.sin(z*.064+.65)+3.8*Math.sin(z*.031-1);
const pathY = z => .62*Math.sin(z*.075)+.3*Math.cos(z*.15);
function polygon(c, points, fill, edge='', line=1) {
  c.beginPath(); points.forEach(([x,y],i)=> i?c.lineTo(x,y):c.moveTo(x,y)); c.closePath();
  c.fillStyle=fill; c.fill();
  if(edge){c.lineWidth=line; c.lineJoin='round'; c.strokeStyle=edge; c.stroke();}
}
function stroke(c,points,color,width=1) {
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();
}
function ellipse(c,x,y,rx,ry,color) {
  if(rx<=0||ry<=0)return;
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=color;c.fill();
}
function ring(c,x,y,rx,ry,color,lw) {
  if(rx<=0||ry<=0)return;
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU);c.strokeStyle=color;c.lineWidth=lw;c.stroke();
}
function sky(c,w,h){
  const sky=c.createLinearGradient(0,0,0,h*.55);
  sky.addColorStop(0,'#122d39');sky.addColorStop(.52,'#486462');sky.addColorStop(1,'#af987b');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const moonX=w*.74, moonY=h*.14, r=Math.min(w,h)*.053;
  const haze=c.createRadialGradient(moonX,moonY,r*.5,moonX,moonY,r*4.5);
  haze.addColorStop(0,'#ebb46d65');haze.addColorStop(1,'#b7a97d00');
  c.fillStyle=haze;c.fillRect(moonX-r*5,moonY-r*5,r*10,r*10);
  ellipse(c,moonX,moonY,r,r,'#efd397');
  ring(c,moonX,moonY,r*1.24,r*1.24,'#d3b88172',.8);
  for(let i=0;i<65;i++){let x=rnd(i,3)*w,y=rnd(i,4)*h*.22;ellipse(c,x,y,i%13===0?1.3:.7,.8,'#e1d6b485');}
  for(let layer=0;layer<3;layer++){
    const pts=[[0,h*.48]];
    for(let i=0;i<=72;i++){
      let x=i*w/72, wave=.5+.5*Math.sin(i*.17+layer*1.4);
      const apex=Math.max(0,1-Math.abs(i-(layer?57:36))/10);
      pts.push([x,h*(.137+layer*.045+wave*.057-apex*.11+rnd(i,layer)*.037)]);
    }
    pts.push([w,h*.48]);polygon(c,pts,['#697977','#536c69','#3d5a58'][layer]);
  }
  // Distant watchtower with a lantern above the pass.
  const tx=w*.65, ty=h*.263, u=Math.min(h,w)*.045;
  polygon(c,[[tx-u*.25,ty],[tx-u*.19,ty-u*1.55],[tx+u*.18,ty-u*1.55],[tx+u*.26,ty]],'#2d4849');
  polygon(c,[[tx-u*.44,ty-u*1.52],[tx,ty-u*2],[tx+u*.44,ty-u*1.52]],'#294444');
  ellipse(c,tx,ty-u*1.29,u*.07,u*.11,'#e6b36d');
}
function pine(c,seed,s){
  // Many asymmetric boughs share a single trunk; tiers are lit from the right.
  c.save();c.scale(s,s);
  polygon(c,[[-.14,0],[-.07,-4.9],[.07,-4.9],[.16,0]],'#4a5140');
  for(let i=0;i<5;i++){
    const y=-.45-i*.78, r=(1-i*.16)*1.19, tip=y-2.04+i*.11;
    const lean=(rnd(seed,i)-.45)*.28;
    const points=[[lean,tip],[-r*.45,y-.75],[-r*.37,y-.75],[-r*.87,y-.3],[-r*.71,y-.35],[-r,y-.04],[-r*.47,y-.12],[-r*.55,y+.06],[lean,y-.12],[r*.49,y+.05],[r*.46,y-.09],[r*.98,y],[r*.71,y-.37],[r*.82,y-.32],[r*.34,y-.78],[r*.39,y-.8]];
    polygon(c,points,leaves[(Math.floor(seed)%3+i)%3]);
    polygon(c,[[lean,tip],[lean+r*.22,y-.73],[r*.83,y-.34],[r*.62,y-.39],[r*.98,y],[r*.43,y-.12],[r*.5,y+.03],[lean,y-.14],[r*.22,y-.39]],leaves[2+(i%3)]);
  }
  for(let i=0;i<9;i++){
    let y=-1-i*.43, side=i%2?1:-1, x=side*(.6-i*.048);
    stroke(c,[[x,y],[x-side*.21,y-.12],[x-side*.29,y-.42]],'#76917977',.026);
  }
  c.restore();
}
function boulder(c,n,s){
  c.save();c.scale(s,s);
  const k=.72+rnd(n)*.42;
  polygon(c,[[-1.1,0],[-1,-.54],[-.47,-1.02*k],[.38,-1.23*k],[1.02,-.6*k],[1.25,-.04],[.62,.15]],'#465b53','#3d514b',.035);
  polygon(c,[[-1,-.54],[-.47,-1.02*k],[.38,-1.23*k],[.75,-.83*k],[.18,-.6],[-.34,-.41]],'#849183');
  polygon(c,[[.18,-.6],[.75,-.83*k],[1.02,-.6*k],[1.25,-.04],[.5,.03]],'#66776c');
  stroke(c,[[-.85,-.49],[-.42,-.9*k],[.22,-1.04*k]],'#a4aa8e',.045);c.restore();
}
function lantern(c,s,seed){
  c.save();c.scale(s,s);
  polygon(c,[[-.42,0],[-.33,-.25],[.35,-.25],[.49,0]],'#526458');
  polygon(c,[[-.13,-.17],[-.09,-2.18],[.09,-2.18],[.13,-.17]],'#584c3b','#38453b',.05);
  stroke(c,[[-.2,-2.05],[.48,-2.05],[.52,-1.8]],'#a48657',.1);
  const x=.5,y=-1.59;
  let glow=c.createRadialGradient(x,y,0,x,y,1.04);glow.addColorStop(0,'#ffc470b8');glow.addColorStop(.3,'#f6a4435c');glow.addColorStop(1,'#ee9c3b00');
  c.fillStyle=glow;c.fillRect(x-1.1,y-1.1,2.2,2.2);
  polygon(c,[[x-.2,y-.2],[x+.19,y-.2],[x+.13,y+.22],[x-.14,y+.22]],'#ffcf78','#5e503a',.055);
  polygon(c,[[x-.25,y-.19],[x,y-.38],[x+.25,y-.19]],'#546356');
  if(seed%2===0){
    polygon(c,[[-.62,-.64],[-.62,-1.11],[.19,-1.11],[.42,-.88],[.16,-.66]],'#776b4c','#424c3f',.055);
    stroke(c,[[-.48,-.85],[.13,-.88]],'#d7b478',.05);
  }
  c.restore();
}
function drawRecruit(c,kind,time,marching,action){
  const dash=kind==='yaocen', step=marching?Math.sin(time*8)*2.6:0;
  c.save();
  c.lineJoin='round';
  ellipse(c,0,0,10,2.7,'#26392c70');
  for(const side of [-1,1]){
    const foot=side*(4+step*.44),edge=side*1.6;
    polygon(c,[[side*3,-13],[side*6,-13],[foot+edge,-1],[foot-edge,0]],dash?'#34383e':'#fff1e6',dash?'#26292c':'#9d7d86',.85);
    stroke(c,[[foot-edge,-1],[foot+edge,-1]],dash?'#64664b':'#b87383',1.7);
  }
  c.translate(0,-Math.abs(step)*.32);
  if(dash){
    // Split back of the graphite field coat; phosphor tape is visible from above.
    polygon(c,[[-5,-27],[5,-27],[9,-23],[8,-17],[10,-3],[5,-5],[1,-14],[-2,-8],[-9,-3],[-7,-17],[-10,-13],[-12,-15],[-9,-23]],'#363940','#25292c',1.1);
    polygon(c,[[-5,-25],[-1,-22],[-5,-16],[-6,-7],[-8,-5]],'#b7cb46');
    polygon(c,[[3,-24],[6,-21],[6,-18],[4,-18]],'#9ca0a0');
    stroke(c,[[3,-15],[6,-16],[7,-8]],'#bed148',1.3);
    stroke(c,[[-4,-13],[3,-12]],'#9e8b60',1.3);
    // Extend the barrel blade into a narrow spear on the forward thrust.
    c.save();c.translate(7,-17);c.rotate(.57+action*.39);
    polygon(c,[[-1.5,11],[-2.2,4],[-3,-1],[-2.1,-12],[2,-12],[2,.3],[.7,3],[.7,10]],'#404a49','#202b2e',.9);
    stroke(c,[[0,-1],[0,-15-action*4]],'#b0c446',1.3);
    polygon(c,[[-2.1,-12],[-1.5,-18],[.2,-24-action*7],[1.5,-14]],'#cadd68','#485144',.7);
    ellipse(c,-.8,-2.4,1.4,1.4,'#cc884c');c.restore();
  }else{
    // Long dark hair frames two translucent skirt tails and the heart-shaped locket.
    const sway=Math.sin(time*3)*1.3;
    polygon(c,[[-6,-30],[-2,-34],[5,-30],[6,-23],[10+sway,-12],[14+sway,-9],[8,-9],[5,-12],[7,-5],[-1,-15],[-8,-5],[-6,-13],[-12+sway,-9],[-9,-18]],'#514453','#332c3b',.9);
    polygon(c,[[-4,-25],[4,-25],[7,-21],[6,-16],[12,-5],[7,-7],[8,-3],[2,-8],[-8,-3],[-6,-8],[-12,-5],[-6,-16],[-7,-21]],'#cfa7c7','#877089',.9);
    polygon(c,[[-4,-25],[4,-25],[5,-17],[8,-10],[4,-11],[2,-9],[-1,-10],[-4,-9],[-8,-11],[-4,-17]],'#fbe6e2','#aa899c',.65);
    stroke(c,[[-4,-16],[2,-15],[5,-16]],'#ca8fab',1.4);
    polygon(c,[[-6,-23],[-9,-17],[-6,-16],[-2,-21],[1,-20],[4,-22],[6,-19],[10,-19],[8,-23],[4,-25]],'#fff0e8','#ad9099',.72);
  }
  // Face and fringe sit in front of both weapons and costume details.
  polygon(c,[[-5.8,-30],[-3,-34],[3,-34],[6,-31],[5.7,-25],[2,-23],[-2,-23.7],[-5.8,-26]],'#e7bea3','#55464a',.85);
  if(dash){
    polygon(c,[[-6,-26],[-7,-30],[-5,-32],[-7,-32],[-3,-35],[-1,-36],[1,-35],[5,-36],[4,-34],[7,-34],[6,-32],[8,-31],[5,-29],[4,-31],[1,-30],[-1,-27],[-1,-30],[-4,-28]],'#36383e','#22282e',.8);
    stroke(c,[[-2,-33],[.8,-34],[3,-33.7]],'#a6a8a4',1);
    stroke(c,[[2,-28],[4.6,-29]],'#4f463a',.8);
  }else{
    polygon(c,[[-6,-25],[-7,-30],[-5,-34],[-1,-35.5],[3,-35],[6,-32],[6,-29],[4,-30],[3,-31],[1,-29],[1,-30],[-2,-29],[-3,-30],[-4,-26]],'#4a3945','#382d38',.85);
    stroke(c,[[.8,-27.4],[3.1,-27.8]],'#735778',.75);
    for(let j=0;j<5;j++){const a=j*TAU/5;ellipse(c,4.7+Math.cos(a)*1.7,-32+Math.sin(a)*1.7,1.3,1.3,'#f7cdda');}
    ellipse(c,4.7,-32,.8,.8,'#d99a55');
    const lift=action*1.7;
    polygon(c,[[-8,-18-lift],[-10,-20-lift],[-11,-22-lift],[-10,-23.3-lift],[-8,-23-lift],[-6.5,-24-lift],[-5,-23-lift],[-5.1,-21-lift]],'#eda4c7','#c79e67',.8);
    ellipse(c,-8,-22-lift,.85,.72,'#fff8ed');
  }
  c.restore();
}
function drawStarCaster(c,kind,time,marching,flash){
  const queen=kind==='queen', hair=queen?'#f1e6ef':'#292b64', gold='#f6d080';
  const sway=Math.sin(time*(marching?8:2.5));
  c.save();
  ellipse(c,0,0,11,2.6,'#26392c70');
  c.translate(0,-1-Math.abs(sway)*(marching?1.2:.45));
  if(queen){
    c.save();c.translate(0,-25);c.rotate(-.36);
    ring(c,0,0,16,7,'#e1c281',1.1);ring(c,0,0,13,9,'#b4d8f4',.65);c.restore();
    polygon(c,[[-5,-33],[4,-35],[8,-30],[8,-23],[15+sway,-9],[9,-10],[12,-3],[1,-15],[-9,-5],[-6,-14],[-14,-8],[-9,-22]],hair,'#8c799d',.8);
  }else{
    for(const side of [-1,1]){
      polygon(c,[[side*4,-33],[side*9,-35],[side*12,-30],[side*(13+sway),-18],[side*16,-12],[side*10,-15],[side*8,-22],[side*6,-29]],hair,'#221f49',.9);
      ellipse(c,side*7,-32,1.5,1.6,gold);
    }
    stroke(c,[[6,-4],[12,-34]],gold,1.8);ellipse(c,12,-36,3.3,3.2,'#a6dcff');ring(c,12,-36,5.3,2.2,gold,.85);
  }
  polygon(c,[[-5,-26],[4,-26],[6,-19],[6,-14],[11,-4],[6,-5],[1,-2],[-3,-5],[-10,-3],[-6,-14],[-7,-22]],queen?'#c9b9fb':'#dce7ff','#534873',.9);
  polygon(c,[[-3,-22],[3,-22],[4,-16],[1,-13],[-4,-16]],queen?'#efe2f3':'#424579',gold,.75);
  for(const side of [-1,1]){
    polygon(c,[[side*5,-15],[side*9,-7],[side*11,-4],[side*5,-6],[side*2,-9]],queen?(side<0?'#c5e4f5':'#f5c4df'):'#6d84bb',gold,.5);
    stroke(c,[[side*4,-7],[side*(4+sway*.35),-.5]],'#f6e0d2',1.8);
  }
  ellipse(c,0,-28.5,4.9,5.5,'#f9d5c9');
  polygon(c,[[-5,-26],[-6,-32],[-3,-35],[3,-35],[6,-32],[5,-27],[3,-31],[1,-29],[-1,-30],[-3,-27]],hair,'#665674',.6);
  stroke(c,[[1,-28],[3,-28.5]],queen?'#935989':'#535b9c',.75);
  if(queen) polygon(c,[[-5,-33],[-6,-37],[-2,-35],[0,-39],[2,-35],[6,-37],[5,-33]],gold,'#765c55',.55);
  if(flash>0) ring(c,queen?-7:12,-30,4+flash*4,3+flash*2,queen?'#ffcadf':'#b8f4f6',1.2);
  c.restore();
}
// A compact ice crest is shared by the draw-time stand-in and all three skills.
function iceCrest(c,x,y,r) {
  const points=[];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5-Math.PI/2, n=i%2?r*.51:r;
    points.push([x+Math.cos(a)*n,y+Math.sin(a)*n]);
  }
  polygon(c,points,'#75d8dccc','#d7fff7',.9);
  for(let i=0;i<10;i+=2)
    polygon(c,[[x,y],points[i],points[i+1]],i%4?'#bdacf3':'#92ffdf');
}

function drawFrostbear(c,time,walking) {
  const step=walking?Math.sin(time*8)*1.4:0;
  c.save();
  ellipse(c,0,0,12,3,'#24333875');
  ellipse(c,-6,-2+step,4.5,2.6,'#24374b');ellipse(c,6,-2-step,4.5,2.6,'#24374b');
  c.translate(0,-Math.abs(step)*.6);
  polygon(c,[[-9,-32],[8,-32],[14,-24],[13,-19],[8,-18],[10,-5],[3,-5],[0,-9],[-3,-5],[-11,-5],[-8,-20],[-13,-17],[-15,-22]],'#233d58','#152b3c',1);
  stroke(c,[[-6,-24],[-4,-17],[-6,-7]],'#607b92',1.5);
  for(const side of [-1,1]){
    ellipse(c,side*7,-40,3.4,3.7,'#d6e3e4');
    ellipse(c,side*7,-40,1.7,1.8,'#80959b');
  }
  ellipse(c,0,-34.5,9.3,8.7,'#e7eeeb');
  ellipse(c,3,-32.5,5,3.4,'#f8f8e9');
  ellipse(c,5,-33.5,1.9,1.35,'#273744');ellipse(c,1.7,-36.3,1.15,.9,'#263947');
  polygon(c,[[-9,-31],[-3,-28],[5,-28],[9,-30],[9,-26],[2,-24],[-4,-24],[-6,-16],[-11,-17],[-8,-25]],'#ef853b','#af562c',.75);
  iceCrest(c,11,-18,11);
  c.restore();
}

function frostbearCast(c,event,party,pos,from,foe,t,reduced) {
  const impact=[foe[0],foe[1]-foe[2]*.95];
  const shine=reduced?1:Math.sin(Math.PI*t);
  if(event.skillId==='secondary'){
    const source=[from[0],from[1]-from[2]*.9];
    const k=reduced?1:Math.min(1,t*2.1);
    const x=source[0]+(impact[0]-source[0])*k,y=source[1]+(impact[1]-source[1])*k;
    if(!reduced)stroke(c,[source,[x,y]],'#c2f8f3',1.4);
    iceCrest(c,x,y,6+shine*4);
    return;
  }
  const rear=event.skillId==='ultimate';
  for(const ally of party){
    const p=pos[ally.slot];
    if(!p||ally.hp<=0||(rear&&ally.row!=='back'))continue;
    const radius=Math.max(6,p[2]*(rear?.24:.4));
    const x=p[0],y=p[1]-p[2]*(rear?1.42:.92);
    if(!rear){
      ring(c,x,y,radius*1.15,radius*1.42,'#92ecd9',1.6);
      ring(c,x,y,radius*1.33,radius*.96,'#c4b3f4',1);
    }
    iceCrest(c,x,y,radius*(rear?.8:.61));
  }
  if(!rear&&event.interrupted){
    const [x,y]=impact;stroke(c,[[x-7,y-9],[x+1,y-2],[x-3,y+1],[x+7,y+8]],'#e0fff8',2.3);
  }
}

function figure(c,kind,time,marching,flash){
  if(kind==='frostbear'){drawFrostbear(c,time,marching);return;}
  if(kind==='queen'||kind==='selevna'){drawStarCaster(c,kind,time,marching,flash);return;}
  if(kind==='yaocen'||kind==='kuroha'){drawRecruit(c,kind,time,marching,flash);return;}
  const medic=kind==='medic', banner=kind==='banner', bear=kind==='bear', pot=kind==='pot';
  const cloak=medic?'#8db5a5':banner?'#758daa':bear?'#795a3d':pot?'#a65640':kind==='runner'?'#659ba8':kind==='runner-sr'?'#527ca9':kind==='neon'?'#54436d':'#71805c';
  const light=medic?'#c2d5bd':banner?'#aabcd0':bear?'#a58256':pot?'#d48b61':'#aec3cd';
  const step=marching?Math.sin(time*8.3)*2.7:Math.sin(time*2)*.5;
  c.save(); c.lineJoin='round'; c.lineCap='round';
  ellipse(c,0,.4,10,3,'#26392c70');
  polygon(c,[[-7,-12],[-2,-12],[-2+step*.4,0],[-7+step,0]],'#3d423d',ink,.85);
  polygon(c,[[2,-12],[6,-12],[7-step,-.3],[2-step*.45,-.3]],'#40433b',ink,.85);
  c.translate(0,-Math.abs(step)*.38);
  if(banner){
    stroke(c,[[5,-5],[12,-39]],'#433d32',2.8);
    polygon(c,[[12,-38],[24,-35],[15,-31],[10.9,-31.5]],'#da9350','#816744',.8);
    stroke(c,[[13,-37],[20,-35.4]],'#f5d598',.65);
  }
  if(bear){
    stroke(c,[[-5,-12],[-15,-30]],'#504234',2.8);
    polygon(c,[[-21,-31],[-14,-36],[-8,-30],[-15,-25]],'#8c8c78',ink,1.2);
    stroke(c,[[-19,-31],[-14,-34]],'#d7bc86',1.3);
  }
  polygon(c,[[-5,-26],[5,-26],[9,-22],[10,-14],[6,-13],[5,-18],[8,-6],[-7,-6],[-5,-18],[-8,-12],[-11,-13],[-8,-23]],cloak,ink,1.2);
  polygon(c,[[0,-24],[5,-25],[6,-20],[4,-17],[6,-9],[2,-8]],light);
  stroke(c,[[-5,-13],[5,-12]],'#5e5043',2.6);
  if(medic){polygon(c,[[-12,-16],[-6,-16],[-6,-10],[-12,-10]],'#ba9b72',ink,.9);polygon(c,[[6,-16],[12,-16],[12,-9],[6,-9]],'#d7b788',ink,.9);}
  // Broad features plus collar, seam and belt catchlights keep the small figures readable.
  polygon(c,[[-4.8,-25],[-1,-23.4],[4.9,-25],[3.3,-21],[-.4,-20]],medic?'#e4d5b1':banner?'#d89762':'#c5ac7c',ink,.48);
  stroke(c,[[-5.5,-8],[1,-8],[5.8,-9]],'#dcc39b',.55);
  polygon(c,[[-1.3,-14.3],[1.5,-14.3],[1.5,-12.1],[-1.3,-12.1]],'#cda86b');
  const face=bear?'#ab835b':'#d5a883';
  if(bear){ellipse(c,-6,-31,3.4,3.4,'#594735');ellipse(c,6,-31,3.4,3.4,'#594735');}
  polygon(c,[[-6,-31],[-2,-35],[4,-34],[7,-29],[6,-24],[2,-22],[-4,-24],[-6,-27]],face,ink,1);
  polygon(c,[[-6,-27],[-7,-31],[-4,-35],[1,-36],[5,-34],[7,-31],[3,-31],[2,-32],[-1,-30],[-4,-30]],pot?'#c7c5aa':bear?'#66523d':medic?'#67453a':'#414c57');
  if(medic){ellipse(c,-6,-33,3,3,'#6c4939');}
  if(bear){ellipse(c,2,-26,3.5,2.1,'#c39a68');ellipse(c,2,-27.2,1.3,1,'#3e3630');}
  else{stroke(c,[[2,-28],[4,-28.3]],'#3e3b38',.75);stroke(c,[[2,-23.7],[4,-24.2]],'#946d59',.55);}
  if(pot){
    ellipse(c,-7,-15,7.8,7.2,'#343e3e');ring(c,-7,-15,7.4,6.8,'#a79e78',1);
    polygon(c,[[-11,-15],[-7,-18],[-6,-13]],'#b9794b');ellipse(c,-4.5,-13.3,.8,.8,'#d3b776');
  }
  if(kind.startsWith('runner')){
    stroke(c,[[-6,-30],[5,-30]],'#293d4c',2.6);
    stroke(c,[[-3,-30],[3,-30.4]],kind==='runner'?'#91d4e4':'#edcf82',1.5);
    polygon(c,[[-8,-23],[-10,-19],[-9,-14],[-6,-16]],'#547f91',ink,.7);
  }else if(kind==='neon'){
    ring(c,-8,-16,6.6,7.6,'#80cdb9',1.65);
    stroke(c,[[0,-33],[3,-34],[5,-32]],'#8ddfc9',1.65);
  }else if(kind==='nilo'){
    stroke(c,[[0,-14],[9,-16],[15,-21]],'#a9beb3',2.2);
    polygon(c,[[-7,-33],[-2,-36],[5,-33],[9,-29],[-3,-30]],'#62876d',ink,.7);
  }
  if(flash>0){ring(c,0,-12,12+flash*3,4,'rgba(254,218,126,'+flash+')',1.4);}
  c.restore();
}
function beast(c,elite,t,wind,badger){
  const bob=Math.sin(t*3)*1.2, fur=elite?'#5c4243':'#595d4b';
  ellipse(c,0,0,16,4,'#25382d78');c.translate(0,bob);
  for(const side of [-1,1]){
    polygon(c,[[side*6,-17],[side*11,-16],[side*10,-2],[side*5,-1]],'#4a4940',ink,1);
    if(!badger){
      stroke(c,[[side*6,-26],[side*12,-33],[side*14,-42]],'#baa578',elite?2.5:1.65);
      stroke(c,[[side*12,-33],[side*18,-35],[side*19,-39]],'#b5a781',elite?1.6:1);
    }
    polygon(c,[[side*4,-29],[side*15,-30],[side*10,-22]],fur,ink,1);
  }
  polygon(c,[[-11,-22],[-5,-29],[5,-29],[12,-22],[11,-12],[6,-7],[-4,-8],[-13,-14]],fur,ink,1);
  polygon(c,[[-8,-24],[0,-29],[8,-24],[7,-18],[2,-13],[-2,-13],[-7,-19]],elite?'#ac9573':'#babba2',ink,1);
  polygon(c,[[-6,-22],[-2,-20],[-4,-18]],wind?'#ff6647':'#524f3b');polygon(c,[[6,-22],[2,-20],[4,-18]],wind?'#ff6647':'#524f3b');
  stroke(c,[[0,-25],[0,-19]],'#ded0a5',1.2);
  if(badger){
    for(const side of [-1,1])polygon(c,[[side*7,-24],[side*3,-19],[0,-15],[side*4,-16],[side*8,-21]],'#464c46');
    ellipse(c,0,-15,2,1.5,'#272f30');
  }
}
function identity(member,slot){
  if(member.id==='frostbear'||member.id==='queen'||member.id==='selevna') return member.id;
  if(!originalMembers.has(member.id) && heroDuty(member.id))
    return {guard:'pot',attack:'guard',heal:'medic',control:'banner'}[heroDuty(member.id)];
  const key=(member.name||'')+' '+(member.id||'')+' '+(member.skill||'');
  if(member.id==='yaocen'||member.id==='kuroha'||member.id==='nilo'||member.id==='neon'||member.id?.startsWith('runner'))return member.id;
  if(/陶|鍋|pot|tao/i.test(key))return 'pot';
  if(/藥|溫|温|medic|wen/i.test(key))return 'medic';
  if(/旗|岑|banner|cen/i.test(key))return 'banner';
  if(/鋼爐|贝恩|貝恩|bear|forge/i.test(key))return 'bear';
  return ['guard','guard','banner','medic'][slot%4];
}
function terrainHeight(x,z){
  const slope=Math.max(0,Math.abs(x)-MAX_ROAD_HALF-.2);
  return pathY(z)+slope*(.07+.10*Math.sin(z*.2+x*.13))+Math.min(slope,4)*.12*Math.sin(z*.39+x*.51);
}
function rangeAt(z,x){
  return pathX(z)+x+(Math.abs(x)>MAX_ROAD_HALF?.3*Math.sin(z*.43+x):.08*Math.sin(z*.52+x));
}
function projectedCamera(w,h,travel,cameraX=pathX(travel)*.72){
  const cameraZ=travel-7.2;
  const focal=Math.min(h*.90,w*.97), pitch=Math.atan(h*.24/focal), a=Math.sin(pitch), b=Math.cos(pitch);
  const eye=pathY(travel)+4.8;
  return (x,y,z)=>{
    const dz=z-cameraZ, dy=y-eye, depth=dz*b-dy*a;
    const scale=focal/Math.max(1.15,depth);
    return [w*.50+(x-cameraX)*scale,h*.48-(dy*b+dz*a)*scale,scale];
  };
}
// Short portrait HUD occupies the upper-left corner. Nudge the whole world camera
// (never the individual monsters) only as far as every party/foe sprite can fit.
function packCameraX(w,h,travel,half,size){
  const base=pathX(travel)*.72;
  if(h>=400||w>=500)return base;
  const project=projectedCamera(w,h,travel,base);
  let low=-Infinity,high=Infinity,wanted=0;
  function bound(p,r,hud=false){
    const [x,,k]=p;
    low=Math.max(low,(x+r-w*.98)/k);
    high=Math.min(high,(x-r-w*.02)/k);
    if(hud)wanted=Math.min(wanted,(x-r-w*.35)/k);
  }
  for(const {index,x,dz} of roadFormation(size,half)){
    const z=travel+16.5+dz,p=project(rangeAt(z,x),terrainHeight(x,z),z);
    const scale=size===4?.9:1;
    const span=Math.min(p[2]*(index===0?4.85:3.38)*scale,h*.235,w*.27);
    bound(p,span*.5,true);
  }
  // The same camera also frames the nearer solo encounter, independent of phase.
  const soloZ=travel+11.9, solo=project(rangeAt(soloZ,.1),terrainHeight(.1,soloZ),soloZ);
  bound(solo,Math.min(solo[2]*4.85,h*.235,w*.27)*.5,true);
  for(let slot=0;slot<4;slot++){
    const front=slot<2,z=travel+(front?3.7:1.0),x=(slot%2===0?-1:1)*(front?1.14:.93);
    const p=project(pathX(z)+x,terrainHeight(x,z),z);
    bound(p,Math.min(p[2]*.061,h*.004)*27);
  }
  return low<=high?base+Math.max(low,Math.min(high,wanted)):base;
}
function paintTrack(c,w,h,project,travel){
  const sz=2.15, rear=Math.floor((travel-8)/sz), far=rear+33;
  // Adjacent strips use identical samples along their shared edges.
  function strip(n){
    const z=n*sz;
    return lanes.map(x=>project(rangeAt(z,x),terrainHeight(x,z),z));
  }
  let prev=strip(far+1);
  c.fillStyle='#456055'; c.fillRect(0,h*.32,w,h*.68);
  for(let n=far;n>=rear;n--){
    let next=strip(n);
    for(let k=0;k<lanes.length-1;k++){
      if(Math.min(prev[k][0],prev[k+1][0],next[k][0],next[k+1][0])>w+2 || Math.max(prev[k][0],prev[k+1][0],next[k][0],next[k+1][0])<-2)continue;
      const side=Math.abs((lanes[k]+lanes[k+1])*.5);
      const palette=side<6.6?gravel:side<8?bank:turf;
      const change=rnd(n,k);
      // Slight overlap under the edges eliminates antialias seams in the moving mesh.
      const base=palette[Math.floor(change*palette.length)];
      polygon(c,[prev[k],prev[k+1],next[k+1],next[k]],base,base,.85);
      if(side<6.6 && change>.58){
        const x=(lanes[k]+lanes[k+1])*.5+.25*(rnd(k,n)-.5),z=(n+.4)*sz,y=terrainHeight(x,z);
        stroke(c,[project(rangeAt(z,x)-.21,y+.025,z),project(rangeAt(z,x)+.22,y+.025,z+.06)],'#736e525b',Math.min(3,next[k][2]*.069));
      }
    }
    // Weathered cart ruts follow the bends. Little stones and tufts are anchored
    // in the same world coordinates, so a terrain strip can be recycled seamlessly.
    const z=n*sz;
    if(n>rear+1){
      for(const dir of [-1,1]){
        const x=dir*(1.68+.14*Math.sin(z*.23));
        const start=project(rangeAt(z,x),terrainHeight(x,z)+.012,z);
        const z2=z+sz;
        const xx=dir*(1.68+.14*Math.sin(z2*.23));
        const end=project(rangeAt(z2,xx),terrainHeight(xx,z2)+.012,z2);
        stroke(c,[start,end],'#756f4a45',Math.min(3,.08*start[2]));
      }
      for(let i=0;i<(n-rear<14?9:3);i++){
        let x=(rnd(n,i+92)-.5)*12, zz=z+rnd(n,i+222)*sz;
        let [sx,sy,k]=project(rangeAt(zz,x),terrainHeight(x,zz)+.025,zz);
        if(sx<0||sx>w||sy<0||sy>h)continue;
        let rr=(.025+.065*rnd(n,i+610))*k;
        if(Math.abs(x)>6.6){
          stroke(c,[[sx-rr*1.1,sy],[sx,sy-rr*1.7],[sx+rr*.3,sy]],'#57674795',Math.max(.48,rr*.4));
        }else{
          ellipse(c,sx,sy,rr*1.32,rr*.46,'#726a5299');
          stroke(c,[[sx-rr*.68,sy-rr*.17],[sx+rr*.37,sy-rr*.31]],'#d5c29aab',Math.max(.45,rr*.28));
        }
      }
    }
    prev=next;
  }
}
function plantTuft(c,s){
  const v=[[-.7,0],[-.85,-.5],[-.42,-.23],[-.51,-.88],[-.16,-.43],[.02,-1],[.1,-.36],[.52,-.81],[.38,-.32],[.84,-.52],[.55,-.02]];
  c.save();c.scale(s,s);polygon(c,v,'#466c54');stroke(c,[[-.2,-.1],[.02,-.62]],'#829066',.055);c.restore();
}
function sceneEvents(){
  return {seq:null,effects:[]};
}
export function createScene(canvas, {stageArt = null, party = []} = {}){
  for(const member of party)if(member && heroDuty(member.id))requestMemberSheet(member.id);
  const c=canvas.getContext('2d',{alpha:false});
  const companion=stageArt ? null : new Image();
  if(companion)companion.src=new URL('../assets/runtime/pic/companion/idle_party_companion01_mist_glider.webp',import.meta.url).href;
  const backdrop=stageArt ? null : document.createElement('canvas');
  const landscape=document.createElement('canvas');
  const terrain=landscape.getContext('2d',{alpha:false});
  let landscapeTravel=NaN,landscapeCameraX=NaN;
  const painted=stageArt ? null : createLandscape(()=>{
    landscapeTravel=NaN;
    previousFrame=-Infinity;
  });
  let impact, impactRoom;
  const stageImage=stageArt ? new Image() : null;
  let stageReady=false;
  if(stageImage) {
    stageImage.onload=()=>{stageReady=true;landscapeTravel=NaN;previousFrame=-Infinity;};
    stageImage.src=stageArt;
  }
  const monsters=createMonsterArt();
  const props=new Map();
  const view={w:0,h:0,dpr:0};
  const events=sceneEvents(), art09Active=new Map(), aftercast=createAftercastFX(), glow=glowOn()?createGlowFX():null;
  const glowCasts=[];
  let destroyed=false;
  let reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const art09Warmup=createArt09Warmup(canvas,reducedMotion);
  let previousFrame=-Infinity, previousPhase, previousSeq, previousNode, formationStart=-Infinity;
  function prop(type,variant){
    const key=type+variant;
    if(props.has(key))return props.get(key);
    const img=document.createElement('canvas');
    const unit=42, span=type==='tree'?3.6:3.3, top=type==='tree'?6.1:type==='lamp'?2.9:1.8;
    img.width=Math.ceil(span*unit);img.height=Math.ceil((top+.55)*unit);
    const g=img.getContext('2d');
    g.translate(img.width*.5,top*unit);
    if(type==='tree')pine(g,variant,unit);
    else if(type==='rock')boulder(g,variant,unit);
    else if(type==='lamp')lantern(g,unit,variant);
    else plantTuft(g,unit);
    const sprite={img,span,top,height:img.height/unit};
    props.set(key,sprite);return sprite;
  }
  function render(state={},now=performance.now()/1000){
    if(destroyed||!c)return;
    art09Warmup.update(state);
    const w=canvas.clientWidth||canvas.width||360, h=canvas.clientHeight||canvas.height||300;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const dungeon=getWorldDungeon(state);
    if (!stageArt) canvas.toggleAttribute('data-world-field',!state.sideRun && !state.materialRun);
    const districtChanged=view.district!==dungeon.id;
    const resized=w!==view.w||h!==view.h||view.dpr!==dpr;
    if(!resized&&!districtChanged&&state.phase===previousPhase&&state.lastEvent?.seq===previousSeq&&now>=previousFrame&&now-previousFrame<(reducedMotion?.matches?1/15:glow?.busy()?1/60:1/30)-.004)return;
    const priorPhase=previousPhase;
    const sinceFrame=now-previousFrame;previousPhase=state.phase;previousSeq=state.lastEvent?.seq;previousFrame=now;
    if(resized){
      Object.assign(view,{w,h,dpr});canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      landscape.width=canvas.width;landscape.height=canvas.height;landscapeTravel=NaN;
      if(backdrop){
        backdrop.width=canvas.width;backdrop.height=canvas.height;
        const bg=backdrop.getContext('2d');bg.scale(dpr,dpr);sky(bg,w,h);
      }
    }
    if(districtChanged){view.district=dungeon.id;landscapeTravel=NaN;events.effects.length=0;art09Active.clear();glow?.clear();}
    c.setTransform(dpr,0,0,dpr,0,0);
    const travel=(Number(state.distance)||0)*.28;
    const walking=state.phase==='march', fighting=state.phase==='battle';
    const node=currentMainNode(state), mainRoad=!!node&&!stageArt;
    const mode=mainRoad?mainActiveDifficulty(state):'normal';
    const foe=state.enemy;
    // Use a phase-independent framing envelope: never reframe or mirror
    // the entire road just because an encounter opens or finishes.
    const cameraX=mainRoad ? packCameraX(w,h,travel,roadHalfWidth(dungeon.id),4)
      : !stageArt&&fighting&&foe?.pack
        ? packCameraX(w,h,travel,roadHalfWidth(dungeon.id),foe.pack.size) : pathX(travel)*.72;
    const project=projectedCamera(w,h,travel,cameraX);
    if(fighting&&priorPhase==='march'&&previousNode===node?.index&&mainRoad&&mode==='hard'&&foe?.pack)
      formationStart=now;
    if(!fighting||previousNode!==node?.index)formationStart=-Infinity;
    previousNode=node?.index;
    const lowMotion=reducedMotion?.matches;
    if(stageArt && (!impact || impactRoom!==state.sideSceneStage)){
      impact=dungeonImpact();
      impactRoom=state.sideSceneStage;
      if(canvas.dataset.artZone==='supply' && dungeon.stageInDungeon===1)monsters.request(dungeon.mobs[1]);
    }
    const motion=impact && fighting && state.enemy ? impact.update(state,now,lowMotion) : null;
    const objects=[];
    // The camera stands still for every encounter. Keep terrain and scenery on
    // their own surface so combat frames cost only the handful of live figures.
    if(!Number.isFinite(landscapeTravel)||Math.abs(travel-landscapeTravel)>.045||Math.abs(landscapeCameraX-cameraX)>.045){
      landscapeTravel=travel;landscapeCameraX=cameraX;
      terrain.setTransform(dpr,0,0,dpr,0,0);
      if(stageImage && !stageReady){
        // Background requests must never block a live party or opponent.
        const haze=terrain.createLinearGradient(0,0,0,h);
        haze.addColorStop(0,'#1d1a32');haze.addColorStop(.62,'#75576b');haze.addColorStop(1,'#382b46');
        terrain.fillStyle=haze;terrain.fillRect(0,0,w,h);
      }else if(stageImage){
        // Cover the actual battle canvas while preserving the painted aspect ratio.
        const fit=Math.max(w/stageImage.naturalWidth,h/stageImage.naturalHeight);
        const width=stageImage.naturalWidth*fit, height=stageImage.naturalHeight*fit;
        terrain.drawImage(stageImage,(w-width)*.5,(h-height)*.55,width,height);
      }else{
        const point=(x,z)=>project(rangeAt(z,x),terrainHeight(x,z),z);
        const ready=painted.draw(terrain,w,h,dungeon.id,travel,point,dpr);
        canvas.toggleAttribute('data-painted-field',ready===true);
        if(ready===false && dungeon.index){
          drawDistrict(terrain,w,h,dungeon.id,travel,point);
        }else if(ready===false){
          terrain.drawImage(backdrop,0,0,w,h);
          paintTrack(terrain,w,h,project,travel);
          let furthest=Math.floor((travel+68)/3.6),nearest=Math.floor((travel-6)/3.6);
          for(let n=furthest;n>=nearest;n--){
            for(const side of [-1,1]){
              const seed=n+30000+(side+1)*271,r=rnd(seed,1),z=(n+r*.72)*3.6;
              function scenery(type,x,zz,size){
                const [px,py,scale]=project(rangeAt(zz,x),terrainHeight(x,zz),zz);
                if(px+scale*size*2<0||px-scale*size*2>w || py-scale*size*6>h) return;
                objects.push({z:zz,draw:()=>{
                  const spr=prop(type,Math.abs(seed)%6); const s=scale*size;
                  terrain.drawImage(spr.img,px-spr.span*s*.5,py-spr.top*s,spr.span*s,spr.height*s);
                }});
              }
              scenery('tree',side*(8.2+r*4),z,1.05+r*.6);
              scenery('tree',side*(13+rnd(seed,2)*4),z+1.7,1.4+r*.5);
              if(n%5===0&&side===(n%2===0?-1:1))scenery('lamp',side*7.1,z,1.12);
              else if(r<.36)scenery('rock',side*(7.2+r*2.4),z,.62+r*.9);
              else scenery('grass',side*(7+r*2.1),z,.7+r*.6);
            }
          }
          objects.sort((a,b)=>b.z-a.z).forEach(o=>o.draw());
          objects.length=0;
        }
      }
    }
    const shine=lowMotion?null:glow;
    c.save();
    if(shine){shine.step(now);shine.camera(c,w,h);}
    c.drawImage(landscape,0,0,w,h);
    shine?.drawGround(c,w,h);
    const party=Array.isArray(state.party)?state.party:[], pos=[];
    const history=Array.isArray(state.events)&&state.events.length?state.events:state.lastEvent?[state.lastEvent]:[];
    const newest=history[history.length-1]?.seq;
    // One render may observe a lethal cast, victory, legal roster swap, and
    // new encounter in a single history batch. Never bind those old casts
    // to the newer fight's enemy or to whoever now occupies the source slot.
    let art09Boundary=-Infinity;
    for(let i=history.length-1;i>=0;i--){
      const e=history[i];
      if(e.type==='encounter'||e.type==='victory'||e.type==='sideVictory'||e.type==='defeat'||e.type==='march'){
        art09Boundary=e.seq;break;
      }
    }
    if(!fighting||newest<events.seq||art09Boundary>events.seq) events.effects.length=0;
    if(!fighting||lowMotion||newest<events.seq||art09Boundary>events.seq) {
      art09Active.clear(); aftercast.clear();
    }
    if(shine) shine.warm(party); else if(fighting&&!lowMotion) aftercast.load(party);
    let opened=-Infinity;
    for(const e of history)if(e.type==='encounter'||e.type==='march')opened=e.seq;
    // A restored session may already contain earlier battles. Once initialized,
    // consume every new event so simultaneous casts all reach the renderer.
    if(events.seq===null||newest<events.seq){
      events.seq=newest??0;
    }else{
      for(const evt of history){
        if(evt.seq<=events.seq)continue;
        events.seq=evt.seq;
        // 致命一擊會和勝利同批到達；用上一格站位照樣播完，隔太久才回來的舊事件不補播。
        if(shine&&evt.seq>opened&&sinceFrame<.5&&['attack','enemyAttack','cast','heavy'].includes(evt.type))glowCasts.push(evt);
        if(fighting&&evt.type==='cast'&&evt.seq>art09Boundary&&Number.isInteger(evt.slot)){
          art09Active.delete(evt.slot);
          const actor=party.find(member=>member.slot===evt.slot);
          const spec=actor?.hp>0&&!lowMotion ? art09Ability(actor.id,evt) : null;
          const ally=spec?.ally ? party.find(member=>member.slot===evt.targetSlot) : null;
          if(spec&&(!spec.ally||ally)){
            // An initial cold cast keeps its original pose instead of snapping to
            // a new frame midway through an asynchronous image download.
            const image=readyArt09(actor.id);
            if(image) art09Active.set(evt.slot,{actorId:actor.id,spec,image,t:now,allyId:ally?.id,targetSlot:ally?.slot});
          }
        }
        const bespoke=fighting&&!lowMotion&&!shine&&evt.seq>art09Boundary&&evt.type==='cast'
          &&aftercast.accept(party.find(m=>m.slot===evt.slot),evt,party,now,art09Active.has(evt.slot));
        if(fighting&&evt.seq>art09Boundary&&['attack','enemyAttack','cast','heavy'].includes(evt.type))
          events.effects.push({t:now,type:evt.type,foeIndex:evt.foeIndex,slot:Number.isInteger(evt.slot)?evt.slot:0,targetSlot:evt.targetSlot,skillId:evt.skillId,interrupted:evt.interrupted,bespoke});
      }
    }
    events.effects=events.effects.filter(e=>now-e.t<.52&&now>=e.t);
    party.forEach((member,i)=>{
      const slot=Number.isInteger(member.slot)?member.slot:i, front=slot<2;
      const z=travel+(front?3.7:1.0), x=(slot%2===0?-1:1)*(front?1.14:.93);
      const p=stageArt
        ? [w * ((front ? .34 : .23) + (slot % 2) * .23), h * (front ? .73 : .93), Math.min(h*.095,w*.075)]
        : project(pathX(z)+x,terrainHeight(x,z),z);
      if(motion){
        const strike=events.effects.findLast(e=>e.slot===slot && e.type==='attack');
        const step=!lowMotion && strike ? Math.sin(Math.min(1,(now-strike.t)/.40)*Math.PI) : 0;
        const reach=front ? .42 : .055;
        p[0]+=(w*.76-p[0])*step*reach-w*(motion.approach*.19+motion.recoil(slot)*.031);
        p[1]+=(h*.60-p[1])*step*reach+motion.approach*h*.048;
      }
      pos[slot]=p;
      objects.push({z,draw:()=>{
        if(state.enemy?.windup>0&&member.row===state.enemy.targetRow){
          if(stageArt) ring(c,p[0],p[1],p[2]*.68,p[2]*.22,'#3b1d23',5);
          ring(c,p[0],p[1],p[2] * (stageArt ? .68 : .57),p[2] * (stageArt ? .22 : .19),stageArt ? '#ffcf70' : '#e9a36e',stageArt ? 2.7 : 1.6);
        }
        const fx=events.effects.find(e=>e.slot===slot&&now-e.t<.5&&['attack','cast'].includes(e.type));
        const art=art09Active.get(slot);
        const artTarget=art?.spec.ally ? party.find(target=>target.slot===art.targetSlot&&target.id===art.allyId) : null;
        // Session commands make immutable snapshots. Encounter history, not
        // enemy object identity, separates fights.
        const frame=art&&art.actorId===member.id&&member.hp>0&&state.enemy&&(!art.spec.ally||artTarget?.hp>0)
          ? art09Frame(art.spec.ms,now-art.t) : -1;
        if(art&&frame<0) art09Active.delete(slot);
        const beat=frame<0&&fx ? Math.sin(Math.max(0,now-fx.t)*Math.PI/.5) : 0;
        const s=Math.min(p[2]*.061,h * (stageArt ? .0059 : .004));
        c.save(); c.translate(p[0],p[1]-beat*s*3);c.scale(s,s);
        if(frame<0&&member.id==='yaocen'&&fx?.type==='cast'&&!lowMotion){
          c.translate((ep[0]-p[0])*beat*.18/s,(ep[1]-p[1])*beat*.18/s);
        }
        if(member.hp<=0){c.globalAlpha=.48;c.rotate(-.51);}
        if(frame>=0){
          const target=art.spec.ally ? pos[art.targetSlot] : ep;
          art.direction ??= art09Direction(p,target);
          ellipse(c,0,.4,9,2.7,'#26332e75');
          const scale=.21;
          c.drawImage(art.image,frame*256,art.direction*256,256,256,-128*scale,-240*scale,256*scale,256*scale);
        } else if(!heroDuty(member.id) ||
            !drawMemberSheet(c,member.id,(walking||motion?.approach>0)&&!lowMotion,Boolean(fx)&&member.hp>0,now+slot*.73)) {
          figure(c,identity(member,slot),lowMotion?0:now+slot*.73,walking&&!lowMotion,Math.max(0,beat));
        }
        c.restore();
        if(fighting&&state.auroraBarrier>0&&member.hp>0)
          ring(c,p[0],p[1],p[2]*.54,p[2]*.17,'#74d9d7',1.5);
        if(fighting&&member.maxHp>0){
          const bw=Math.max(13,s*16), y=p[1]+s*2.2;
          c.fillStyle='#273d36';c.fillRect(p[0]-bw*.5,y,bw,2.6);
          c.fillStyle=member.hp/member.maxHp<.32?'#ec9166':'#a1ca9d';
          c.fillRect(p[0]-bw*.5,y,bw*Math.max(0,member.hp/member.maxHp),2.6);
        }
      }});
    });
    const untilEncounter=Math.max(0,(node?.distance??(Number(state.stage)||1)*100)-(Number(state.distance)||0));
    const foeZ=travel+(mainRoad ? roadEncounterDepth(mode,node.boss,walking?untilEncounter:0)
      : 11.9+(walking?Math.min(32,untilEncounter*.28):0));
    // The same projection draws the deck, the rails, the feet and the targeting rings.
    const fieldPoint=(x,z)=>project(rangeAt(z,x),terrainHeight(x,z),z);
    const ep=stageArt
      ? [w*.72,h*.66,Math.min(h*.080,w*.067)]
      : fieldPoint(.1,foeZ);
    if(motion){
      const attack=events.effects.findLast(e=>e.type==='enemyAttack'||e.type==='heavy');
      const rush=attack && !lowMotion ? Math.sin(Math.min(1,(now-attack.t)/.38)*Math.PI) : 0;
      ep[0]+=w*(.045+.13*motion.approach+.042*motion.recoil(4)-.085*rush);
      ep[1]+=h*(.025*rush-.04*motion.approach);
    }
    // New-region bosses occupy the clear outer lane. Approach it gradually so
    // the patrol remains on the same track when the encounter begins.
    if (!stageArt && !mainRoad && dungeon.index >= 5) {
      const approach = walking ? Math.max(0, 1 - untilEncounter / 75) : 1;
      // Limit the screen-space bias in world units so even the widest
      // guardian and its warning ring stay inside the rails on a bend.
      const limit=ep[2]*1.75;
      ep[0]+=Math.max(-limit,Math.min(limit,w*.72-ep[0]))*approach;
    }
    // Use stable ranks at world-space offsets; never place ground creatures on a fixed screen row.
    const pack=fighting && foe?.pack;
    // Hell/nightmare have a known four-member formation while approaching.
    // Hard retains its original random battle count, moving its lead gently
    // from the same preview anchor into the rolled formation.
    const previewSize=mainRoad&&walking?roadPreviewSize(mode,node.boss):1;
    const previewElite=!!node?.elitePatrol||mode==='nightmare';
    const escortName=previewElite&&node ? roadEscortName(dungeon,node.name) : node?.name;
    const previewPack=previewSize>1?{size:previewSize,others:Array.from({length:previewSize-1},(_,i)=>({lane:i+1,name:escortName,elite:false}))}:null;
    const visualPack=pack||previewPack;
    const focus=pack ? foe.lane : 0;
    const packScale=visualPack?.size===4 ? .9 : 1;
    const lanes=[],laneDepths=[];
    if(visualPack){
      const blend=Number.isFinite(formationStart)?Math.min(1,Math.max(0,(now-formationStart)/.42)):1;
      const slots=mainRoad ? roadEncounterRanks(visualPack.size,roadHalfWidth(dungeon.id),blend)
        : roadFormation(visualPack.size,roadHalfWidth(dungeon.id));
      for(const {index,x,dz} of slots){
        const strike=events.effects.findLast(e=>e.foeIndex===index);
        const rush=strike&&!lowMotion ? Math.sin(Math.min(1,(now-strike.t)/.32)*Math.PI) : 0;
        const z=foeZ+(mainRoad?0:4.6)+dz-rush*.42;
        laneDepths[index]=z;
        lanes[index]=fieldPoint(x,z);
      }
      ep.splice(0,3,...lanes[focus]);
    }
    if(shine){
      if(fighting&&foe){
        const U=Math.min(ep[2]*(foe.elite?4.85:3.38)*packScale,h*(stageArt?.43:.235),w*.27);
        shine.place({U,foe:{x:ep[0],y:ep[1]-U*.42,foot:ep[1]},party:party.flatMap(m=>{const p=pos[m.slot];return p&&m.hp>0?[{slot:m.slot,front:m.row?m.row==='front':m.slot<2,x:p[0],y:p[1]-p[2]*.85,foot:p[1],r:p[2],ward:m.ward}]:[];})});
      }
      for(const evt of glowCasts.splice(0)){
        const actor=party.find(m=>m.slot===evt.slot);
        if(evt.type==='cast')shine.cast(actor,evt,art09Active.has(evt.slot));
        else if(evt.type==='attack')shine.attack(actor);
        else if(evt.type==='heavy'&&!Number.isInteger(evt.slot))shine.foeHeal();
        else {
          const origin=lanes[evt.foeIndex];
          shine.foeHit(evt.type==='heavy'?party.filter(m=>m.row===actor?.row).map(m=>m.slot):[evt.slot],evt.type==='heavy',
            origin && {x:origin[0],y:origin[1]-origin[2]*1.4});
        }
      }
    }
    if((fighting&&foe)||walking){
      const boss=fighting ? foe.elite && foe.mechanic!=='patrolCharge' : (node?.boss??dungeon.stageInDungeon===3);
      const elite=fighting ? !!foe.elite : boss || !!node?.elitePatrol || (mainRoad&&mode==='nightmare');
      const name=(fighting&&foe.name) || node?.name ||
        (elite ? dungeon.bossName : dungeon.mobs[dungeon.stageInDungeon-1]);
      function drawFoe(ep,elite,focused,index,name){
        const sprite=monsters.request(name);
        const wind=focused&&fighting&&Number(foe.windup)>0;
        const s=ep[2]*(elite?.086:.066);
        const t=lowMotion?0:now+index*.55;
        let tellY=ep[1]-s*48;
        c.save();c.translate(ep[0],ep[1]);
        if(motion?.fall){
          c.globalAlpha=1-motion.fall*motion.fall;
          c.translate(w*.06*motion.fall,h*.05*motion.fall);
          c.rotate(.92*motion.fall);
        }
        if(sprite){
          const {image,art}=sprite;
          const hover=art.airborne ? ep[2]*(.36+.065*Math.sin(t*3)) : 0;
          const span=Math.min(ep[2]*(elite?4.85:3.38)*packScale,h*(stageArt?.43:.235),w*.27);
          const scale=span/Math.max(image.naturalWidth,image.naturalHeight,1);
          const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
          // ART10 cutouts have 0–0.9% transparent bottom margin.
          const feet=art.airborne?0:height*(stageArt?.035:.008);
          tellY=ep[1]-height-hover-22;
          const radius=Math.max(width*.33,span*.2);
          ellipse(c,0,0,radius,span*.063,'#21142b55');
          if(!art.airborne)ellipse(c,0,0,radius*.77,span*.032,'#21142b59');
          if(pack&&focused&&!wind){
            ring(c,0,0,span*.44,span*.095,'#452136',3);
            ring(c,0,0,span*.44,span*.095,'#ffe18d',1.6);
          }
          if(wind){
            const flare=span*(.43+.022*Math.sin(8*t));
            ring(c,0,0,flare,span*.104,'#5c2433',3.6);
            ring(c,0,0,flare,span*.104,'#ffcb66',1.8);
          }
          if(image.naturalWidth){
            c.drawImage(image,-width/2,feet-height-hover,width,height);
          }
          if(image.complete && !image.naturalWidth){
            // Preserve the correct identity and target when its artwork is unavailable.
            c.font='bold 11px sans-serif';c.textAlign='center';c.textBaseline='middle';
            const tw=c.measureText(name).width+14;
            c.fillStyle='#291e35eb';c.fillRect(-tw/2,-32,tw,19);
            c.fillStyle='#fff1c4';c.fillText(name,0,-22);
            tellY=ep[1]-56;
          }
          if(wind || !image.naturalWidth){
            const y=image.naturalWidth ? -height-hover-4 : -4;
            polygon(c,[[-5,y-7],[5,y-7],[0,y]],'#ffdb88','#772e29',1.4);
          }
        }else{
          // Only legacy names unknown to the roster use the old silhouette.
          c.scale(s,s);
          if(wind)ring(c,0,-1,20,5.2,'#f4a364',1.5);
          if(dungeon.index)districtFoe(c,dungeon.id,boss,name,t,wind);
          else beast(c,boss,t,wind,!boss&&name==='苔牙獾');
        }
        c.restore();
        if(wind&&foe.tell&&(stageArt||!document.getElementById('enemy-tell'))){
          const label=foe.tell,ly=Math.max(12,tellY);
          c.save();c.font='bold 10px sans-serif';c.textAlign='center';c.textBaseline='middle';
          const tw=c.measureText(label).width+12;
          c.fillStyle='#263235ed';c.fillRect(ep[0]-tw/2,ly-7,tw,14);
          c.fillStyle=foe.targetRow==='self'?'#decff3':'#ffd69e';c.fillText(label,ep[0],ly);c.restore();
        }
      }
      if(visualPack){
        // Sort every foe with the party by its own world depth; rear ranks cannot paint over front ranks.
        for(const other of visualPack.others){
          const i=other.lane;
          if(lanes[i])objects.push({z:laneDepths[i],draw:()=>drawFoe(lanes[i],!!other.elite,false,i,other.name)});
        }
        objects.push({z:laneDepths[focus],draw:()=>drawFoe(ep,elite,true,focus,name)});
      }else objects.push({z:foeZ,draw:()=>drawFoe(ep,elite,true,focus,name)});
    }
    if(fighting&&!lowMotion&&!shine) {
      aftercast.advance(state,now);
      aftercast.draw(c,state,now,pos,ep,w,h,'ground');
    }
    objects.sort((a,b)=>b.z-a.z).forEach(o=>o.draw());
    if(fighting&&!lowMotion&&!shine) aftercast.draw(c,state,now,pos,ep,w,h,'upper');
    shine?.drawTop(c,w,h,fighting?state:null);
    // A trailing companion occupies the gap below the rear row during marches.
    // Very short playfields leave this area to the distance and pause controls.
    if(walking && h>=200 && companion?.complete && companion.naturalWidth && pos[2] && pos[3]){
      const size=Math.min(35,Math.max(24,h*.095));
      const x=Math.max(w*.37,Math.min(w*.63,(pos[2][0]+pos[3][0])*.5));
      const behindShadow=p=>p[1]+Math.min(p[2]*.061,h*.004)*3.4;
      const top=Math.max(behindShadow(pos[2]),behindShadow(pos[3]))+6;
      if(top+size+3<=h){
        const pose=lowMotion ? 0 : Math.floor(travel*1.6)%2;
        c.drawImage(companion,pose*256,0,256,256,x-size/2,top,size,size);
      }
    }
    for(const e of events.effects){
      if(e.bespoke||shine)continue;
      let p=pos[e.slot];if(!p)continue;
      let t=(now-e.t)/.52, ease=Math.sin(t*Math.PI);
      const isEnemy=e.type==='heavy'||e.type==='enemyAttack', from=isEnemy?(lanes[e.foeIndex]??ep):p,to=isEnemy?p:ep;
      const source=[from[0],from[1]-from[2]*1.12], target=[to[0],to[1]-to[2]*1.05];
      c.save();c.globalAlpha=ease;if(glow)c.globalCompositeOperation='lighter';
      if(e.type==='cast'){
        const kind=identity(party.find(m=>m.slot===e.slot)||{},e.slot), self=kind==='medic'||kind==='pot';
        if(kind==='frostbear'){
          if(lowMotion)c.globalAlpha=1;
          frostbearCast(c,e,party,pos,p,ep,t,lowMotion);
          c.restore();continue;
        }
        if(kind==='selevna'){
          const targets=Number.isInteger(e.targetSlot) ? [pos[e.targetSlot]] : pos;
          for(const ally of targets){
            if(!ally)continue;
            const x=ally[0],y=ally[1]-ally[2]*(.8+t*.35),r=3+t*8;
            ring(c,x,y,r,r*.42,'#a5e3fd',1.5);
            stroke(c,[[x,y-r*.65],[x,y+r*.65]],'#ecfff6',1.5);
            stroke(c,[[x-r*.45,y],[x+r*.45,y]],'#ecfff6',1.5);
          }
          c.restore();continue;
        }
        if(kind==='queen'){
          const x=target[0],y=target[1],r=3+t*11;
          stroke(c,[source,[(source[0]+x)*.5,(source[1]+y)*.5-6],[x,y]],'#f5c9f4',1.7);
          ring(c,x,y,r,r*.64,'#efd68d',1.2);
          for(let j=0;j<4;j++){
            const a=j*TAU/4+t*.75;
            stroke(c,[[x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6],[x+Math.cos(a)*(r+4),y+Math.sin(a)*(r+4)]],j%2?'#a8e8fb':'#f8bbed',1.45);
          }
          c.restore();continue;
        }
        if(kind==='kuroha'){
          // Older snapshots may lack a target. Only draw the locket's glow in that case.
          const ally=pos[e.targetSlot];
          const next=ally||p, sx=p[0]-p[2]*.35,sy=p[1]-p[2]*1.22;
          const tx=next[0],ty=next[1]-next[2]*1.1;
          c.beginPath();c.moveTo(sx,sy);
          c.quadraticCurveTo((sx+tx)*.5,(sy+ty)*.5-Math.abs(tx-sx)*.22-7,tx,ty);
          c.strokeStyle='#ffbddb';c.lineWidth=2.1;c.stroke();
          ring(c,tx,ty,(3+t*9),(3+t*9),'#fff1e7',1.1);
          for(let j=0;j<5;j++){
            const a=j*TAU/5-Math.PI*.5;
            ellipse(c,tx+Math.cos(a)*(4+7*t),ty+Math.sin(a)*(4+7*t),1.9,1.25,'#ffcae4');
          }
          c.restore();continue;
        }
        if(kind==='yaocen'){
          const up=[target[0]+3,target[1]-4];
          for(const offset of [-2,2])stroke(c,[[source[0]+offset,source[1]],[up[0]+offset,up[1]]],offset<0?'#b6cb42':'#edff87',1.65);
          stroke(c,[[up[0]-5,up[1]+5],[up[0]+5,up[1]-5]],'#ffec9d',2.6);
          c.restore();continue;
        }
        const pp=kind==='medic' && pos[e.targetSlot] ? pos[e.targetSlot] : self?p:ep, col=kind==='medic'?'#c4efd2':'#ffe3a0';
        ring(c,pp[0],pp[1]-2,pp[2]*(.42+t*.8),pp[2]*(.14+t*.19),col,2);
        for(let j=0;j<6;j++){let a=j*TAU/6;ellipse(c,pp[0]+Math.cos(a)*pp[2]*.7,pp[1]-pp[2]*(.8+t)+Math.sin(a)*5,1.6,2.6,col);}
      }else{
        const head=Math.min(1,t*2.2),tail=Math.max(0,head-.3);
        function at(k){return [source[0]+(target[0]-source[0])*k,source[1]+(target[1]-source[1])*k-Math.sin(k*Math.PI)*5];}
        stroke(c,[at(tail),at(head)],isEnemy?'#f0a17e':'#f1d6a0',isEnemy?2.3:1.6);
        if(head===1)ring(c,target[0],target[1],2+t*7,2+t*6,isEnemy?'#ee976a':'#ffe3ac',1.25);
      }
      c.restore();
    }
    if(motion)impact.draw(c,pos,ep,w,h,now,lowMotion,!!shine);
    // Windborne fireflies stay distinct from the larger combat signals.
    for(let j=0;j<9;j++){
      let x=rnd(j,59)*w+(lowMotion?0:Math.sin(now*.42+j)*6),y=(.32+.58*rnd(j,60))*h+(lowMotion?0:Math.sin(now*.26+j)*5);
      ellipse(c,x,y,1,1,'#efce8caa');
    }
    c.restore();

  }
  return {render,destroy(){destroyed=true;monsters.destroy();painted?.destroy();art09Warmup.destroy();props.clear();events.effects.length=0;if(backdrop)backdrop.width=1;landscape.width=1;}};
}
