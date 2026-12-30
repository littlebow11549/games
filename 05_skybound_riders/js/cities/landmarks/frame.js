import {layeredTrim} from './trim.js?v=r54-world';
import {architecture} from '../architecture.js?v=r54-world';

const {sin,cos,min,max}=Math;

// Author in local metres above grade. Drawing, collision, lights and bridge
// traffic all use exactly the same rigid transform, even on an inclined lot.
export function localSite(ctx,site,distanceTrim=false){
  const {x,z,footprint:[width,depth,yaw]}=site;
  const co=cos(yaw),si=sin(yaw);
  const sample=(u,v)=>ctx.field.heightAt(x+co*u+si*v,z-si*u+co*v);
  const base=max(0,sample(0,0));
  const ground=(u,v)=>sample(u,v)-base;
  const world=([u,h,v])=>[x+co*u+si*v,h+base,z-si*u+co*v];
  const lights=[];
  const source=architecture({root:ctx.root,mat:ctx.mat,lights},site.label[1]);
  const a=distanceTrim?layeredTrim(source):source;
  const c={
    box(u,y,v,w,d,top,angle=0){
      ctx.collision.box(...world([u,y,v]),w,d,base+top,angle+yaw);
    },
    disc(u,y,v,r,top){
      ctx.collision.disc(...world([u,y,v]),r,base+top);
    },
    beam(p,q,r){ctx.collision.beam(world(p),world(q),r);}
  };
  function solid(u,y,v,w,h,d,paint,mode=0,angle=0){
    a.box(u,y+h/2,v,w,h,d,paint,mode,angle);
    c.box(u,y,v,w,d,y+h,angle);
  }
  function strut(p,q,r,paint,mode=0,n=4,r2=r){
    source.beam(p,q,r,paint,mode,n,r2);
    c.beam(p,q,max(r,r2));
  }
  function plinth(w,d,top,paint=0x999a98,u=0,v=0){
    let low=0;
    for(const side of [-1,0,1]) for(const end of [-1,0,1]){
      low=min(low,ground(u+w*.5*side,v+d*.5*end));
    }
    const bottom=low-.4;
    solid(u,bottom,v,w,top-bottom,d,paint,.08);
  }
  // p is the beginning of an OSM-aligned span. Bridge strips are separate
  // from the ground so that a low pass below an elevated road stays clear.
  function span(p,q,w,thickness,paint,mode=0){
    const dx=q[0]-p[0],dz=q[2]-p[2],length=Math.hypot(dx,dz);
    const yaw=Math.atan2(-dz,dx);
    const offset=(node,v,h)=>[node[0]-dz*v/length,node[1]+h,node[2]+dx*v/length];
    const top=[offset(p,w*.5,0),offset(q,w*.5,0),offset(q,-w*.5,0),offset(p,-w*.5,0)];
    a.shell(top.map(([x,y,z])=>[x,y-thickness,z]),top,paint,mode);
    const count=max(1,Math.ceil(Math.abs(q[1]-p[1])/1.5));
    for(let i=0;i<count;i++){
      const t=(i+.5)/count,y= p[1]+(q[1]-p[1])*t;
      c.box(p[0]+dx*t,y-thickness-.35,p[2]+dz*t,length/count,w,y+.35,yaw);
    }
  }
  function finish(){
    const mesh=a.finish();
    if(!mesh)throw Error('Empty landmark '+site.key);
    mesh.position.set(x,base,z);
    mesh.rotation.y=yaw;
    mesh.userData.landmark=site.key;
    mesh.updateMatrixWorld(true);
    for(const [u,h,v,r,color,pulse] of lights){
      ctx.lights.push([...world([u,h,v]),r,color,pulse]);
    }
    return mesh;
  }
  return {a,c,base,ground,ctx,site,width,depth,world,solid,strut,plinth,span,finish,
    low:ctx.quality==='low',high:ctx.quality==='high'};
}
