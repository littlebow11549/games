// A fitted ground strip never changes the terrain or flight collision.
// The signed section height stores its full vertical span across the road.
// Its magnitude is the true conservative extent, including the thin skirt.
export const surfaceDepth=.4,refugeLift=.5*surfaceDepth+.0465;
export const crossGrade=(span,width)=>(span<0?span+surfaceDepth:span-surfaceDepth)/width;
export function groundSection(ground,x,z,len,c,s,width,type,phase,bias,y0,y1,base){
  const middle=(y0+y1)*.5;
  let shoulder=base-middle,cross=0;
  // A centre-only fit can hide one carriageway when a road crosses a
  // sloped 32 m DEM cell. Match the average across two shoulder pairs.
  if(type<=5&&(base>5.05||Math.abs(y0-y1)>.035||Math.abs(shoulder)>.042)){
    const half=width*.5,dx=-s*half,dz=c*half;
    const reach=len>32?len*.282:0;
    const a=x-c*reach,b=z-s*reach,d=x+c*reach,e=z+s*reach;
    const l0=ground(a-dx,b-dz),r0=ground(a+dx,b+dz);
    const l1=reach?ground(d-dx,e-dz):l0,r1=reach?ground(d+dx,e+dz):r0;
    cross=Math.max(-width*.143,Math.min(width*.143,(r0-l0+r1-l1)*.5));
    const change=reach?(y1-y0)*.282:0;
    const near=Math.max(l0+cross*.5,r0-cross*.5)+change;
    const far=Math.max(l1+cross*.5,r1-cross*.5)-change;
    shoulder=Math.max(shoulder,Math.max(near,far)-middle);
  }
  const y=middle+.1085+phase*.032+Math.min(.201,Math.max(0,shoulder-.042))-.5*surfaceDepth;
  const span=cross<0?cross-surfaceDepth:cross+surfaceDepth;
  return {y,span,packed:type+bias/65536};
}
