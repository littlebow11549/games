import {sites} from './sites.js?v=r54-world';
import {localSite} from './frame.js?v=r54-world';

const layouts={
  shanghai:()=>import('./shanghai.js?v=r54-world'),
  tokyo:()=>import('./tokyo.js?v=r54-world'),
  hollywood:()=>import('./hollywood.js?v=r54-world')
};

export async function buildLandmarks(ctx){
  const {models}=await layouts[ctx.id]();
  const entries=[];
  function update({time=0,x,z,reduced=false}){
    for(const {mesh,step,rangeSq,nearSq} of entries){
      const dx=x-mesh.position.x,dz=z-mesh.position.z;
      const d2=dx*dx+dz*dz;
      mesh.visible=d2<rangeSq;
      if(mesh.visible&&mesh.userData.far){
        const g=mesh.geometry;
        g.setDrawRange(0,d2<nearSq?g.index.count:mesh.userData.far);
      }
      if(mesh.visible&&step)step(reduced?0:time);
    }
  }
  function dispose(){
    for(const {mesh} of entries){
      mesh.removeFromParent();
      mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    }
    entries.length=0;
  }
  try{
    for(const site of sites[ctx.id]){
      if(site.kind==='water')continue;
      const local=localSite(ctx,site,true);
      const extra=models[site.key](local);
      const mesh=local.finish();
      const range=Math.min(13400,Math.max(3200,2310+site.height*27+site.footprint[0]*5));
      const near=(ctx.quality==='low'?.72:1)*Math.min(1800,540+site.height*2.5);
      entries.push({mesh,step:extra?.update,rangeSq:range*range,nearSq:near*near});
      extra?.mount?.(mesh);
      await ctx.yieldIfBusy?.();
    }
  }catch(e){dispose();throw e;}
  return {update,dispose};
}
