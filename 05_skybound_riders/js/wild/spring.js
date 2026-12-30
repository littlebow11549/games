// Surface lookup shared by the flying floor, camera and spray. The spring
// is an elevated mesh, unlike the sea-level river, lake and islands. Index
// only its upstream triangles; the vertical curtain is fly-through scenery.
export function waterField(root,terrain){
  const mesh=root.getObjectByName('waterfall');
  const geo=mesh.geometry,xyz=geo.attributes.position,uv=geo.attributes.uv;
  mesh.updateWorldMatrix(true,false);
  const m=mesh.matrixWorld.elements;
  const vertex=i=>[0,1,2].map(k=>m[k]*xyz.getX(i)+m[k+4]*xyz.getY(i)+m[k+8]*xyz.getZ(i)+m[k+12]);
  const points=Array.from({length:xyz.count},(_,i)=>vertex(i));
  const indices=geo.index.array;
  const cell=8,cells=new Map();
  const key=(x,z)=>x+8192*z;
  let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
  for(let k=0;k<indices.length;k+=3){
    const a=indices[k],b=indices[k+1],c=indices[k+2];
    if(Math.max(uv.getY(a),uv.getY(b),uv.getY(c))>.445)continue;
    const [x,y,z]=points[a],[x1,y1,z1]=points[b],[x2,y2,z2]=points[c];
    const dx=x1-x,dz=z1-z,sx=x2-x,sz=z2-z,det=dx*sz-dz*sx;
    if(Math.abs(det)<1e-6)continue;
    const xr=Math.min(x,x1,x2),xx=Math.max(x,x1,x2);
    const zr=Math.min(z,z1,z2),zz=Math.max(z,z1,z2);
    west=Math.min(west,xr);east=Math.max(east,xx);
    north=Math.min(north,zr);south=Math.max(south,zz);
    const t={x,y,z,a:sz/det,b:-sx/det,c:-dz/det,d:dx/det,u:y1-y,v:y2-y};
    for(let j=Math.floor(zr/cell);j<=Math.floor(zz/cell);j++)for(let i=Math.floor(xr/cell);i<=Math.floor(xx/cell);i++){
      const id=key(i,j);
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(t);
    }
  }
  function elevation(x,z,ground){
    if(x<west||x>east||z<north||z>south)return null;
    const list=cells.get(key(Math.floor(x/cell),Math.floor(z/cell)));
    if(!list)return null;
    for(let i=0;i<list.length;i++){
      const t=list[i],u=x-t.x,v=z-t.z;
      const a=t.a*u+t.b*v,b=t.c*u+t.d*v;
      if(a<0||b<0||a+b>1)continue;
      const y=t.y+a*t.u+b*t.v;
      return y>ground?y:null;
    }
    return null;
  }
  // Fast path for the hundreds of projected droplets. Re-use a two-metre
  // cell only deep inside the basin. At either bank, and for the gliding
  // floor itself, always sample both original surfaces at the exact point.
  const ids=new Int32Array(4096).fill(-1),depth=new Float32Array(4096);
  function sprayAt(x,z){
    const i=Math.round(x*.5),j=Math.round(z*.5),slot=(i&63)+((j&63)<<6);
    const id=(i+20000)+(j+20000)*40000;
    if(ids[slot]!==id){
      ids[slot]=id;
      depth[slot]=terrain(i*2,j*2);
    }
    const h=depth[slot];
    if(h< -5)return 0;
    if(h>90&&h<111.5&&x>west&&x<east&&z>north&&z<south)return elevation(x,z,h);
    const ground=terrain(x,z);
    return ground<0?0:elevation(x,z,ground);
  }
  return {
    sprayAt,
    heightAt(x,z){
      const ground=terrain(x,z);
      return elevation(x,z,ground)??ground;
    },
    waterAt(x,z){
      const ground=terrain(x,z);
      return ground<0?0:elevation(x,z,ground);
    }
  };
}
