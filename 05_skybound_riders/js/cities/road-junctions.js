// A node shared by at least three mapped ground segments is a crossing
// if two bearings differ by more than 22.5 degrees. Ignore bends, tunnel
// layers, viaducts, railway and airport geometry. Half-metre keys match
// the locally stored road coordinates without nearest-neighbour guesses.
const address=(x,z)=>(x*2<<16)|(z*2&65535);
export async function junctions(field,yieldIfBusy){
  const {lines,routes}=field;
  const nodes=new Map();
  function add(x,z,width,angle){
    const key=address(x,z),old=nodes.get(key);
    if(old===undefined){
      nodes.set(key,width|(angle<<8)|(1<<16));
      return;
    }
    const delta=Math.abs(((old>>8)&127)-angle);
    const crossing=(old&(1<<20))||(delta>16&&delta<112?1<<20:0);
    const degree=Math.min(3,1+((old>>16)&3));
    nodes.set(key,Math.max(width,old&255)|(old&0x7f00)|(degree<<16)|crossing);
  }
  for(let i=0;i<routes;i++){
    if(i%8192===0)await yieldIfBusy();
    const k=i*10,kind=lines.getUint8(k+9);
    if(kind<1||kind>5)continue;
    const x=lines.getInt16(k,true)*.5,z=lines.getInt16(k+2,true)*.5;
    const u=lines.getInt16(k+4,true)*.5,v=lines.getInt16(k+6,true)*.5;
    const angle=Math.round(Math.atan2(v-z,u-x)*128/Math.PI)&127;
    const width=lines.getUint8(k+8);
    add(x,z,width,angle);add(u,v,width,angle);
  }
  function widthCode(x,z){
    const code=nodes.get(address(x,z));
    return code>=(1<<20)+(3<<16)?code&255:0;
  }
  return {widthCode,dispose:()=>nodes.clear()};
}
