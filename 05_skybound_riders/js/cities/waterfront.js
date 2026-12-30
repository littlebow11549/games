import {architecture} from './architecture.js?v=r54-world';
import {tamsui,tamsuiWidth} from './profiles.js?v=r54-world';

// Follow the same sampled triangles as the physics riverbed. Streets are set
// well inland here. A stepped cycle path along each bank gives the eye scale.
export function embankment(ctx){
  const a=architecture(ctx,'Tamsui · riverside cycle path');
  for(const side of [-1,1]){
    function bank(z){
      const x=tamsui(z),w=tamsuiWidth(z);
      let l=w-32,h=w+96;
      for(let i=0;i<11;i++){
        const k=(l+h)/2;
        if(ctx.field.heightAt(x+side*k,z)>.84)h=k;else l=k;
      }
      return x+side*l;
    }
    const from=-1232,to=1648,stride=16;
    let x=bank(from);
    for(let z=from;z<to;z+=stride){
      const nx=bank(z+stride);
      const strip=(d,y,u,v,paint,glow=0)=>{
        const a0=[x+side*d,y,z],b0=[nx+side*d,y,z+stride];
        const a1=[x+side*u,v,z],b1=[nx+side*u,v,z+stride];
        if(side>0)a.quad(a0,b0,b1,a1,paint,glow);
        else a.quad(b0,a0,a1,b1,paint,glow);
      };
      strip(-15,-1.2,-15,1.57,0x495a68);
      strip(-15,1.57,-14,1.62,0xbdb999,.18);
      strip(-14,1.61,-4,1.62,0x8c9393,.05);
      strip(-4,1.62,4,3.41,0x466647);
      strip(4,3.41,41,3.47,0x597955);
      strip(-12,1.634,-11.83,1.634,0xf5cf96,.65);
      strip(-6.66,1.634,-6.49,1.634,0xf5cf96,.65);
      const marker=(z-from)/stride;
      const y=marker%18===0?5.8:4.8;
      if(marker%2===0){
        const b=x-side*5.24;
        a.box(b,(y+1.62)*.5,z,.154,y-1.62,.154,0x374957,.10);
        a.box(b-side*.47,y,z,1.16,.18,.27,0x353840,.12);
        a.box(b-side*.84,y-.103,z,.54,.11,.32,0xffe4b3,3.92);
        a.light(b-side*.84,y-.15,z,2.14,0xffbf71);
        ctx.collision.disc(b,1.62,z,.19,y+.14,'lamp');
      }
      // Keep collision coverage continuous along the two inclines.
      const dx=nx-x,len=Math.hypot(dx,stride),angle=Math.atan2(dx,stride);
      ctx.collision.box((x+nx)*.5-side*9.5,-1,z+stride/2,11*Math.cos(angle),len,1.62,angle,'quay');
      ctx.collision.box((x+nx)*.5+side*21,0,z+stride/2,37*Math.cos(angle),len,3.46,angle,'quay');
      x=nx;
    }
  }
  a.finish();
}
