import {heightAt,terrainColor} from './land.js?v=r54-world';
import {hash,noise,smooth} from '../math.js?v=r54-world';

// Distant terrain rings cover 320–640 m per cell. Refine the actual
// watershed along the two visible skylines in place, outside flying range.
// Centre, half-width, half-depth and observed summit height, all in metres.
export const ranges=[
  [-7920,5620,1520,744,2500],
  [-10090,6040,870,844,1500],
  [-6480,9020,962,776,1510],
  [-8640,10540,741,821,1370],
  [1240,22250,1470,904,1900],
  [-870,22580,803,943,2150]
];
export function* highRange([cx,cz,rx,rz]){
  const nx=Math.floor(rx/22),nz=Math.floor(rz/24),stride=nx+1;
  const count=stride*(nz+1),position=new Float32Array(count*3),normal=new Float32Array(count*3);
  const color=new Float32Array(count*3),shade=new Uint8Array(count),idx=[];
  const tint=[],dx=2*rx/nx,dz=2*rz/nz;
  for(let j=0,k=0;j<=nz;j++){
    for(let i=0;i<=nx;i++,k++){
      const x=cx+(i-nx*.5+.51*(hash(i+41,j+7)-.5))*dx;
      const z=cz+(j-nz*.5+.48*(hash(j,i-88)-.5))*dz;
      const h=heightAt(x,z);
      const seam=Math.min(i,j,nx-i,nz-j);
      const cut=smooth(0,4,seam)*smooth(950,1290,h);
      // Exposed buttresses run obliquely into the snowpack. Recessed
      // channels retain snow, vertical flanks show more dark stone.
      const a=noise(x*.0026,z*.0038);
      const g=noise(x*.0019+z*.0035, x*.00078+.27*a);
      const rib=1.-Math.abs(2.*noise(x*.007+z*.0031+a*.76,z*.0024+.31*g)-1.);
      // A folded spine, then narrow spurs and gullies across it. Limit
      // secondary fractures to the crest to avoid a sawtooth skyline.
      const spine=1.-Math.abs(2.*noise(x*.00161+z*.00084+.12*a,z*.00166+.13*g)-1.);
      const shoulder=spine*spine*(.43+.72*g);
      const amplitude=53.+101.*smooth(960.,2050.,h);
      const crest=amplitude*(.14+.14*g+(.32+.59*shoulder)*rib*rib+.32*a+1.01*shoulder);
      const y=h-510.*(1.-cut)+crest*cut;
      position[k*3]=x;position[k*3+1]=y;position[k*3+2]=z;
      tint.length=0;terrainColor(x,y,z,tint);
      color.set(tint,k*3);
      shade[k]=Math.round(164*smooth(.89,.18,rib)*(.53+.73*g));
      if(!i||!j||h<784)continue;
      const b=k-stride-1,c=b+stride;
      if(hash(i+21,j+93)<.5)idx.push(b,c,k,b,k,b+1);
      else idx.push(b,c,b+1,b+1,c,k);
    }
    yield;
  }
  for(let j=0,k=0;j<=nz;j++){
    for(let i=0;i<=nx;i++,k+=3){
      const p=k+1,r=3*stride;
      const a=(position[i?p-3:p]-position[i<nx?p+3:p])/(2*dx);
      const b=(position[j?p-r:p]-position[j<nz?p+r:p])/(2*dz);
      const inv=1/Math.sqrt(a*a+b*b+1);
      normal[k]=a*inv;normal[k+1]=inv;normal[k+2]=b*inv;
    }
    if(j%12===0)yield;
  }
  return {position,color,normal,shade,indices:new Uint16Array(idx)};
}
