import {noise,hash,clamp,smooth} from '../math.js?v=r52-ar122';
import {heightAt,wildSpawns,falls} from './land.js?v=r52-ar122';

const spacing=16,cell=8;
const [dx,dz]=wildSpawns.grove;
const vert=1/Math.cos(.3);
const lot=spacing*cell;
export function stand(x,z){
  // A small clearing along a flowered riverside trail. Beyond it, woods thin at the treeline.
  if(z< -3040)return 0;
  const mask=noise(x*.0017,z*.00135)*.61+noise(x*.0052,z*.0047)*.39;
  let density=.092+smooth(.31,.676,mask)*.85;
  if(z>dz-880&&z<dz+460){
    const path=Math.abs((x-dx-(z-dz)*Math.tan(.3))*vert);
    const course=smooth(dz-860,dz-575,z)*smooth(dz+455,dz+204,z);
    const border=smooth(16+13*mask,33+45*mask,path);
    density=(1-course)*density+course*(border*.84);
    if(path<22&&z>dz-600&&z<dz+45)return 0;
  }
  if(Math.abs(x-falls.x)<falls.width*.7&&z>falls.z-620&&z<falls.z+460)return 0;
  return density;
}
function populate(ix,iz){
  const data=[];
  for(let i=ix*cell;i<ix*cell+cell;i++)for(let j=iz*cell;j<iz*cell+cell;j++){
    const x=(i+hash(i-415,j)*.9+.05)*spacing;
    const z=(j+hash(i,j-121)*.9+.05)*spacing;
    if(hash(i-679,j+511)>=stand(x,z))continue;
    const y=heightAt(x,z);
    if(y<6.5 || y>1340 || (y>960&&hash(j+67,i-86)<smooth(960,1340,y)))continue;
    const dy=heightAt(x+5,z+4)-y;
    if(Math.abs(dy)>6.4)continue;
    const shade=hash(i+927,j+153);
    const size=hash(i+811,j);
    const variety=noise(x*.00291,z*.00267)*.57+hash(i-58,j)*.43;
    const maple=y<770 && (variety>.63 || (z>13050&&z<14950&&Math.abs(x-dx)<1100&&variety>.526));
    const high=(maple?9:14)+(maple?17:31)*size;
    const h=high*(.85+.23*shade);
    const w=h*(maple?.93+.38*shade:.37+.21*shade);
    const green=maple&&(variety>.706||shade<.22||z<3850);
    data.push({x,y,z,w,h,shade,maple,green,rot:hash(j,i+185)*Math.PI});
  }
  return data;
}

export class Stands{
  constructor(){
    this.lots=new Map();this.centerX=0;this.centerZ=0;
  }
  // Both the renderer and contact probes use the same deterministic forest lots.
  region(i,j){
    const id=i*65536+j;
    if(!this.lots.has(id))this.lots.set(id,populate(i,j));
    return this.lots.get(id);
  }
  prune(x,z,radius){
    this.centerX=Math.floor(x/lot);this.centerZ=Math.floor(z/lot);
    for(const id of this.lots.keys()){
      const i=Math.round(id/65536);
      if(Math.abs(i-this.centerX)>radius||Math.abs(id-i*65536-this.centerZ)>radius)this.lots.delete(id);
    }
  }
  probe(x,y,z,r){
    if(y>1440||z< -3100)return null;
    const reach=18+r;
    const left=Math.floor((x-reach)/lot),bottom=Math.floor((z-reach)/lot);
    const right=Math.floor((x+reach)/lot),top=Math.floor((z+reach)/lot);
    for(let i=left;i<=right;i++)for(let j=bottom;j<=top;j++){
      const data=this.region(i,j);
      for(let k=0;k<data.length;k++){
        const tree=data[k],height=(y-tree.y)/tree.h;
        if(y>tree.h+tree.y+r||y<tree.y-r)continue;
        const d=tree.maple?Math.sqrt(clamp(1-((height-.58)*2.32)**2))*.376:height<.12?0:.274*(1-height);
        if((x-tree.x)**2+(z-tree.z)**2<(r+.66+tree.w*d)**2)return {kind:'tree',top:tree.y+tree.h};
      }
    }
    return null;
  }
}
export const lotSize=lot;
