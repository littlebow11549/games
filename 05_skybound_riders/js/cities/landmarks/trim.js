// Keep small, predominantly sub-pixel details at the end of each complex's
// single index buffer. A flight past a station needs its tile ridges and the
// bolts on the canopy. Across the bay it only needs the structural elements.
// The launch frame still uses one mesh, one shader and one draw per site.
export function layeredTrim(source){
  const trim=[];
  let indices=0;
  function add(key,args,count){
    trim.push([key,args]);
    indices+=count;
  }
  return {...source,
    box(x,y,z,w,h,d,color,mode=0,angle=0){
      const tiny=w*h*d<1.96||Math.max(w,h,d)<3.7;
      if(tiny&&mode>=0)add('box',[x,y,z,w,h,d,color,mode,angle],36);
      else source.box(x,y,z,w,h,d,color,mode,angle);
    },
    beam(p,q,r,color,mode=0,n=4,r2=r){
      const lengthSq=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
      if(lengthSq<.000001)return;
      if(Math.max(r,r2)<.43&&lengthSq<1024)add('beam',[p,q,r,color,mode,n,r2],n*6);
      else source.beam(p,q,r,color,mode,n,r2);
    },
    orb(x,y,z,r,color,mode=0,n=16,ry=r){
      if(r<.73&&ry<.91)add('orb',[x,y,z,r,color,mode,n,ry],n*Math.ceil(n*.5)*6);
      else source.orb(x,y,z,r,color,mode,n,ry);
    },
    ring(x,y,z,r,h,color,mode=0,n=12,r2=r,caps=true){
      if(Math.max(r,r2)<.79&&h<2)add('ring',[x,y,z,r,h,color,mode,n,r2,caps],caps?12*n-12:6*n);
      else source.ring(x,y,z,r,h,color,mode,n,r2,caps);
    },
    finish(options){
      for(const [key,args] of trim)source[key](...args);
      trim.length=0;
      const mesh=source.finish(options);
      if(!mesh)return;
      const total=mesh.geometry.index.count,far=total-indices;
      if(far>0&&far<total)mesh.userData.far=far;
      return mesh;
    }
  };
}
