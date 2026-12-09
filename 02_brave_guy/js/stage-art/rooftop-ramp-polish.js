// Two local paintovers on the 3-5 atlas. Authored positions stay in native
// atlas pixels, including on either side of x=1120 which is a texture seam.
const base=new URL('../../assets/runtime/stage-art/routes/3-5/',import.meta.url);
const strips=[
  {name:'upper',crop:[845,610,560,330],polygon:[[155,122],[452,122],[452,231],[155,231]]},
  {name:'lower',crop:[805,1650,630,360],polygon:[[133,116],[472,116],[484,151],[500,188],[518,224],[532,259],[534,288],[75,288],[77,259],[91,224],[109,187],[122,150]]},
];

export function loadRooftopRampPolish(){
  return Promise.all(strips.map(({name})=>new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(Error('3-5 '+name+' paintover'));
    image.src=new URL('brave_guy_scene13_3-5_ramp-'+name+'-polish.webp?v=20261209rooframp',base);
  })));
}

function createCanvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c;
}
function cutout(image,{crop:[,,w,h],polygon}){
  const c=createCanvas(w,h), ctx=c.getContext('2d');
  ctx.drawImage(image,0,0,w,h);
  const alpha=createCanvas(w,h),mask=alpha.getContext('2d');
  const path=new Path2D();
  polygon.forEach(([x,y],i)=> i?path.lineTo(x,y):path.moveTo(x,y));
  path.closePath();
  // Taper longitudinal grout at the paint edge, and keep all original
  // pixels on the lantern posts/rails outside the reshaped flat floor.
  mask.save();mask.clip(path);mask.filter='blur(2px)';
  mask.fillStyle='#fff';mask.fill(path);mask.restore();
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(alpha,0,0);
  return c;
}
export function applyRooftopRampPolish(images,meta,patches){
  if(meta.atlas[0]!==2240||meta.atlas[1]!==2240)throw Error('3-5 paintover atlas mismatch');
  const layers=strips.map((s,i)=>({s,layer:cutout(patches[i],s)}));
  for(let i=0;i<images.length;i++){
    const image=images[i],{x,y,g}=meta.tiles[i];
    const tx=Math.round(x*2240)-g,ty=Math.round(y*2240)-g;
    const visible=layers.filter(({s:{crop:[px,py,w,h]}})=>tx<px+w&&ty<py+h&&tx+image.width>px&&ty+image.height>py);
    if(!visible.length)continue;
    const c=createCanvas(image.width,image.height),ctx=c.getContext('2d');
    ctx.drawImage(image,0,0);
    // All four textures receive the same atlas-space patch, including their
    // original 16px gutters. No independent feathering at the center seam.
    for(const {s:{crop:[px,py]},layer} of visible)ctx.drawImage(layer,px-tx,py-ty);
    images[i]=c;
  }
  return images;
}
