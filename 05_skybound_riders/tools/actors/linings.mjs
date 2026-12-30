// The Tripo masters fuse the inner legs to the surrounding bell of
// fabric. Give the moving boots their own knee sections. The lining uses
// the original material (including roughness) and adds no draw calls.
// Each profile runs hip to calf, with cuffs inserted INSIDE the cut.
// [height, half-width, depth, forward offset, lateral offset, cloth fold]
const silks=[
  [.027,.063,.081,.008,.064,0],[-.067,.085,.098,.006,.074,.55],
  [-.141,.092,.104,.018,.076,.74],[-.238,.089,.101,.016,.078,.83],
  [-.281,.09,.096,.014,.08,.86],[-.305,.085,.094,.01,.082,1],
  [-.327,.089,.098,.01,.082,1],[-.378,.086,.095,.005,.081,.92],
  [-.398,.079,.086,.004,.077,1],[-.418,.085,.092,.004,.077,.9],
  [-.456,.079,.087,.004,.074,.72],[-.485,.077,.083,.012,.072,.84],
  [-.498,.084,.088,.022,.073,.61],[-.518,.082,.086,.03,.073,.52],
  [-.532,.068,.069,.033,.071,.24],[-.546,.062,.064,.035,.07,0],
  [-.574,.047,.05,.038,.069,0]
];
const calf=[
  [.012,.057,.078,.006,.059],[-.077,.071,.095,.009,.068],
  [-.176,.081,.095,.008,.076],[-.279,.077,.091,.003,.077],
  [-.364,.06,.071,0,.068],[-.409,.054,.063,0,.066],
  [-.454,.053,.057,-.003,.063],[-.49,.05,.057,.004,.06],
  [-.557,.057,.068,.019,.061],[-.618,.056,.066,.028,.059],
  [-.664,.048,.056,.029,.055],[-.724,.043,.044,.027,.052],
  [-.754,.034,.032,.027,.052],[-.79,.025,.023,.029,.052]
];
const {sin,cos,PI}=Math;
function smooth(y){
  const t=Math.min(1,Math.max(0,(-y-.361)/.155));
  return t*t*(3-2*t);
}
export function lineLegs(mesh,id,rig,quality){
  if(id!=='blade'&&id!=='angel')return;
  const add={position:[],normal:[],joint:[],weight:[],uv:[],index:[]};
  const blade=id==='blade',rings=blade?silks:calf;
  const count=quality==='low'?12:quality==='medium'?18:24;
  const origin=mesh.position.length/3;
  for(const s of [-1,1]){
    const prefix=s<0?'L.':'R.';
    const start=origin+add.position.length/3;
    for(let i=0;i<rings.length;i++){
      const [level,rx,rz,z0,x0,ruffle=0]=rings[i];
      const before=rings[Math.max(0,i-1)],after=rings[Math.min(rings.length-1,i+1)];
      const slope=(after[1]-before[1])/(before[0]-after[0]);
      for(let k=0;k<count;k++){
        const a=k/count*2*PI;
        const phi=5*a+s*level*9;
        const t=ruffle*(sin(phi)*.061+cos(3*a+level*34)*.057);
        const x=s*x0+cos(a)*rx*(1+t);
        const z=z0+sin(a)*rz*(1+t);
        const y=level+ruffle*(sin(3*a+level*9)*.006+cos(a)*.011);
        const shin=Math.round(smooth(y)*65535);
        add.position.push(x,y,z);
        const angle=a-ruffle*.245*cos(phi);
        const b=slope+.09*ruffle*cos(2*a+level*28);
        const norm=Math.hypot(1,b);
        add.normal.push(cos(angle)/norm,b/norm,sin(angle)/norm);
        const t0=rig.names.get(prefix+'Thigh'),t1=rig.names.get(prefix+'Shin');
        if(shin===65535){
          add.joint.push(t1,0,0,0);add.weight.push(shin,0,0,0);
        }else{
          add.joint.push(t0,shin===0?0:t1,0,0);
          add.weight.push(65535-shin,shin,0,0);
        }
        const [u,v]=blade?[.498+sin(a)*.017,.733+.016*cos(a)+.013*(1+3*y)]:[.491943,.875];
        add.uv.push(Math.round(65535*(u+cos(a)*.00074)),Math.round(65535*(v+y*.002)));
        const m=start+i*count+k,n=start+i*count+(k+1)%count;
        if(i)add.index.push(m-count,n-count,m,m,n-count,n);
        if(k&&k<count-1){
          if(i===0)add.index.push(start,n,m);
          if(i===rings.length-1)add.index.push(start+i*count,m,n);
        }
      }
    }
  }
  for(const [key,values] of Object.entries(add)){
    const old=mesh[key],joined=new old.constructor(old.length+values.length);
    if(key==='position'&&joined.length/3>65535)throw Error('leg budget');
    joined.set(old);joined.set(values,old.length);mesh[key]=joined;
  }
}
