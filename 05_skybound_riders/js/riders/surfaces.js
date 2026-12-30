// Front-painted UVs and self-occlusion for the articulated mesh. The head,
// hands, cloth, wings, armour and hair still take their light from the sky.
import {TextureLoader,SRGBColorSpace} from '../../vendor/three/three.module.js';
import {RIDERS} from '../config.js?v=r54-infinity';
const facesURL=new URL('../../assets/runtime/pic/menu/skybound_riders_cast01_faces.webp',import.meta.url).href;
const weaveURL=new URL('../../assets/runtime/pic/world/skybound_riders_surface01_weaves.webp',import.meta.url).href;
const lightURL=q=>new URL('../../assets/runtime/models/skybound_riders_light01_'+q+'.bin',import.meta.url).href;

export function riderLight(name,quality,geom,gearOnly=false){
  const faces={value:null},fabrics={value:null};
  const index=RIDERS.indexOf(name);
  const textures=typeof document==='object'&&index>=0;
  let closed=false;
  async function prepare(){
    if(!textures)return;
    const light=fetch(lightURL(quality)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
    const loader=new TextureLoader();
    const [atlas,surfaces]=await Promise.all([gearOnly?null:loader.loadAsync(facesURL),loader.loadAsync(weaveURL)]);
    if(closed){atlas?.dispose();surfaces.dispose();return;}
    surfaces.colorSpace=SRGBColorSpace;fabrics.value=surfaces;
    if(atlas)atlas.colorSpace=SRGBColorSpace;
    faces.value=atlas;
    const data=await light;
    if(closed||!data||data.byteLength<4*RIDERS.length)return;
    const entries=new DataView(data),amount=geom.attributes.weave;
    let start=4*RIDERS.length;
    for(let i=0;i<index;i++)start+=entries.getUint32(4*i,true);
    if(entries.getUint32(index*4,true)!==amount.count||start+amount.count>data.byteLength)return;
    const shade=new Uint8Array(data,start,amount.count);
    for(let i=0;i<amount.count;i++)amount.setW(i,shade[i]/255);
    amount.needsUpdate=true;
  }
  return {faces,fabrics,ready:prepare(),dispose(){
    closed=true;faces.value?.dispose();fabrics.value?.dispose();faces.value=fabrics.value=null;
  }};
}

// vWeave.xy is the surface's UV. The third component selects a weave, or a
// negative face blend weight. The last stores studio-baked visibility.
export const surfaceGLSL=`
uniform sampler2D riderAtlas;
uniform sampler2D riderFabrics;
vec3 clothTile(float tile,vec2 uv,vec3 fallback) {
  // Inset by the sample footprint to stop the adjacent swatch bleeding
  // through. Distant threads resolve into the underlying vertex dye.
  vec2 pos=vec2(mod(tile,3.),floor(tile/3.));
  float w=length(fwidth(uv));
  float guard=clamp(w*.8,.006,.32);
  vec2 st=(pos+mix(vec2(guard),vec2(1.-guard),clamp(uv,0.,1.)))/vec2(3.,2.);
  return mix(texture2D(riderFabrics,vec2(st.x,1.-st.y)).rgb,fallback,smoothstep(.13,.49,w));
}
varying vec4 vWeave;
float thread(float p){
  float extent=fwidth(p);
  return cos(p)*(1.-smoothstep(.55,3.1,extent));
}
vec3 riderAlbedo(vec3 base){
  vec2 uv=vWeave.xy;
  float kind=vWeave.z;
  float vis=vWeave.w;
  if(kind<-.001){
    vec3 skin=texture2D(riderAtlas,uv).rgb;
    base=mix(base,skin*vec3(1.025,.997,1.02),-kind);
    vis=mix(vis,1.,.64);
  } else if(kind>5.5){
    if(kind>7.5){
      vec3 metal=clothTile(5.,uv,vec3(.25));
      base*=clamp(vec3(.39)+metal*2.3,vec3(.38),vec3(1.32));
    } else if(kind>6.5){
      vec3 emblem=clothTile(4.,uv,base);
      base=base*.42+emblem*1.47;
    } else {
      float fibre=clothTile(3.,uv,vec3(.051)).g;
      base*=clamp(.6+8.*fibre,.62,1.66);
    }
  } else if(kind>2.5){
    // Flowing warp threads. Filter out subpixel threads during fast turns.
    float fold=uv.x*22.+1.7*sin(uv.x*8.+uv.y*5.)+.4*sin(13.*uv.y);
    float braid=thread((uv.x+uv.y)*580.)*thread((uv.x-uv.y)*480.);
    float tone=1.+.13*thread(fold)+.07*thread(fold*2.1)+.094*braid;
    if(kind>4.5){
      vec3 brocade=clothTile(1.,uv,base);
      base=base*.33+brocade*1.10;
    } else if(kind>3.5){
      vec3 satin=clothTile(0.,uv,vec3(.74));
      base*=vec3(.08)+satin*1.055;
    }
    base*=tone;
  } else if(kind>1.5){
    // Feather rachis, rami and fine barbs follow the deformed vane.
    float q=abs(uv.x*2.-1.), u=uv.y-.118*q-.058*q*q;
    float barbs=.105*thread(267.*u+3.1*sin(63.*u))+.052*thread(713.*u);
    float stem=1.-smoothstep(.01,.045+fwidth(q),q);
    base*=mix(vec3(.71,.77,.93),vec3(1.07,.994,.94),smoothstep(.12,.86,uv.y));
    base*=1.+barbs+.21*stem-.18*smoothstep(.72,1.,q);
    vec3 vane=clothTile(2.,vec2(uv.x,1.-uv.y),vec3(.72));
    base*=.33+vane*1.13;
    vis=mix(vis,1.,.31);
  } else if(kind>.5){
    // Individual lines on the swept cross-section, with a broad silky band.
    float p=uv.x*49.+2.4*sin(uv.x*6.5+uv.y*5.6)+2.*uv.y;
    float f=thread(p)+.63*thread(2.21*p)+.32*thread(6.2*p);
    float band=.5+.5*sin(uv.y*13.5+uv.x*1.2+sin(uv.y*9.));
    base*=.81+.34*band+.24*f;
    base+=vec3(.019,.021,.03)*band*band*max(.0,f);
  }
  return base*mix(vec3(.07,.09,.15),vec3(1.),vis);
}`;
