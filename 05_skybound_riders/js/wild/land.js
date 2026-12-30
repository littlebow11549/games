// The same continuous height field drives contact, navigation, planting and terrain LOD.
import {noise, smooth, mix, clamp} from '../math.js?v=r52-ar122';

export const RADIUS=35500;
export const river = z => 510*Math.sin(z*.00078+1)+340*Math.sin(z*.00168+.3)+680;
export const northCoast = x => -5100+850*Math.sin(x*.00073)+1090*Math.sin(x*.00021+.8);
export const southCoast = x => 3540+1210*Math.cos(x*.00073-.45)+760*Math.sin(x*.00031);
export const ravine = z => 5260+1320*Math.sin(z*.00086)+300*Math.sin(z*.0023);
export const falls = {x:river(15800),z:15800,height:114,width:118};
export const islands = [
  [-920,470,1470,520],[240,-150,875,164],[-1020,-1400,625,125],[3100,2800,860,405],
  [4300,-420,1650,530],[-5600,-60,1465,340],[-7400,1500,1400,640],[-4530,2850,1100,355],
  [8650,2050,2130,250],[10200,1450,1100,320],[-13000,-600,1950,530]
];
const sq=n=>n*n;
function islandAt(x,z){
  let h=-85;
  for(let i=0;i<islands.length;i++) {
    const a=islands[i], dx=(x-a[0])/a[2],dz=(z-a[1])/a[2];
    if(Math.abs(dx)>1.26 || Math.abs(dz)>1.26)continue;
    const falloff=1-Math.sqrt(dx*dx+dz*dz);
    if(falloff<-.24)continue;
    const k=noise(x*.0023,z*.0023);
    const y=falloff*(a[3]*(.58+k*.95))+(noise(x*.006,z*.007)-.55)*48+noise(x*.027,z*.028)*7-8;
    h=Math.max(h,y);
  }
  return h;
}
export function sandHeight(x,z){
  // Asymmetric dune ridges, separated by long wind corridors.
  const warp=(noise(x*.0016,z*.0016)-.5)*205;
  const phase=(x*.0086+z*.014)+warp*.012+Math.sin(x*.008+z*.003)*.52;
  const drifts=1-Math.abs(.23+Math.sin(phase)*.7+Math.cos(phase*.59)*.22);
  const s=noise(.00051*x+20,.00052*z);
  const swell=noise(x*.003+2,z*.003);
  const rolls=drifts*(7+24*swell)+5*noise(x*.009,z*.009)+Math.sin(phase*3)*.68;
  const d=Math.abs(x-ravine(z));
  const lip=smooth(-6200,-10300,z)*smooth(4200,900,d);
  const cut=smooth(90,180+noise(x*.003,z*.005)*170,d);
  const mesa=lip*cut*(222+noise(x*.001,z*.001)*210+noise(x*.007,z*.007)*23);
  const border=smooth(9700,17200,Math.abs(x))+smooth(-17400,-23600,z);
  return 21+s*80+rolls+mesa+border*(noise(x*.00038,z*.00038)*1050+noise(x*.0015,z*.0015)*90);
}
function alps(x,z) {
  const lane=river(z);
  const dist=Math.abs(x-lane);
  const range=Math.max(smooth(1200,8100,dist),smooth(16000,23100,z));
  const folded=1-Math.abs(2*noise(x*.00026+2,z*.00026)-1);
  const rough=1-Math.abs(2*noise(x*.00064+6,z*.00071)-1);
  const crag=1-Math.abs(2*noise(x*.00222,z*.00222)-1);
  const ridge=(.12+folded*folded*.7+.28*rough+.1*crag+noise(x*.005,z*.005)*.048);
  const wall=range*range*ridge*(1430+noise(x*.000086,z*.000088)*1860);
  const hills=(noise(x*.00053,z*.00053)*296+rough*92+crag*22+noise(x*.007,z*.007)*10);
  const gorge= smooth(0,1,(z-15787)/25);
  const lake=Math.exp(-sq((z-11850)/1360))*842;
  const mouth=smooth(7250,4520,z)*665;
  const width=72+lake+mouth+noise(x*.00088,z*.00088)*98;
  const waterway=smooth(width-72,width+135,dist);
  const cliff=124*gorge;
  const bank=42*waterway+smooth(width+64,width+970,dist)*hills*.58;
  let y=wall+bank+cliff-13 + smooth(5,130,dist)*noise(x*.011,z*.011)*6;
  // A flat, spring-fed plunge lip where the river breaks across the shelf.
  if(z>15100 && z<16800) {
    const plunge=smooth(15100,15650,z)*smooth(16760,15820,z)*smooth(270,115,Math.abs(x-falls.x));
    y=mix(y,-14+cliff+smooth(66,156,Math.abs(x-falls.x))*57,plunge);
  }
  return y;
}
export function heightAt(x,z) {
  const north=northCoast(x)-z,south=z-southCoast(x);
  let h=-150;
  const m=Math.max(north,south);
  if(m>-490) {
    const margin=m+156*(noise(x*.003,z*.003)-.5)+80*(noise(x*.007,z*.007)-.5);
    const land=north>south?sandHeight(x,z):alps(x,z);
    const beach=clamp(margin*.092,-130,22)+4*noise(x*.016,z*.016)-2;
    h=margin<0 ? beach : mix(beach,land,smooth(0,1380,margin));
  }
  if(z>-4600 && z<4630)h=Math.max(h,islandAt(x,z));
  return h;
}
export function terrainColor(x,y,z,out) {
  const a=noise(x*.0033,z*.0033),b=noise(x*.013,z*.013);
  const g=.64+.46*a+.22*b;
  let r,l,k;
  if(z<-3200){
    const d=smooth(138,380,y)*.74;
    r=mix(.82,.54,d); l=mix(.338,.143,d); k=mix(.118,.076,d);
    const stripe=Math.sin(y*.16+a*.76);
    l+=stripe*.028; k+=.015*stripe;
  } else {
    const rock=smooth(480,1320,y+a*310);
    const snow=smooth(1510,2010,y+350*b);
    const flowers=smooth(.39,.79,noise(x*.0015,z*.0015));
    r=mix(.078+.144*flowers,.245,rock);
    l=mix(.175+.095*flowers,.226,rock);
    k=mix(.032+.011*flowers,.245,rock);
    r=mix(r,.82,snow);l=mix(l,.905,snow);k=mix(k,1,snow);
  }
  const beach=smooth(21,2,y);
  out.push(mix(r*g,.624,beach),mix(l*g,.47,beach),mix(k*g,.251,beach));
}

export const wildSpawns={
  dunes:[-1050,-8550,10,-.06],
  grove:[river(14150)+360,14150,6.25,-.3],
  cascade:[falls.x+16,15180,93,Math.PI],
  frost:[-7640,11300,703,-.12],
  canyon:[ravine(-11100),-11100,148,.57],
  isles:[-600,2550,178,-.06],
  shore:[-1840,5230,103,.14],
};
export function wildSpawn(key){
  const [x,z,h,yaw]=wildSpawns[key]||wildSpawns.dunes;
  return {x,y:Math.max(0,heightAt(x,z))+h,z,yaw};
}
