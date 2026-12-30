import * as T from '../../vendor/three/three.module.js';
import {clamp} from '../math.js?v=r54-world';

// A periodic relief field, shared by mountains, canyon walls and the arch.
// Pack slope in RG, the fractured surface height in B and sheltered pits in A.
// Generate mipmaps once; distant rock keeps its strata without sparkling.
let packed;
function stoneRelief(weather){
  const src=weather.image.data;
  const n=256,h=new Float32Array(n*n),stone=new Uint8Array(n*n*4);
  // Fractured plates. Warping the Voronoi domain with weather channels
  // makes the seams break and taper instead of producing regular hexagons.
  const cells=new Float32Array(8*8*3);
  for(let i=0;i<cells.length;i++)cells[i]=src[(i*503)%65536*4]/255;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=x+y*n;
    const b=((x+3*y)&255)+((y*5-x)&255)*n,c=((x*4-y)&255)+((y*2+x)&255)*n;
    const base=src[4*k+1]/255,chip=src[4*c+1]/255;
    const fault=src[4*b+1]/255;
    const u=x/32+.31*(base-.5)+.067*(fault-.5),v=y/32+.28*(chip-.5)+.15*(base-.5);
    const tx=Math.floor(u),ty=Math.floor(v);
    let near=10,second=10,plate=0;
    for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){
      const p=((i&7)+(j&7)*8)*3;
      const dx=i+.15+.7*cells[p]-u,dy=j+.14+.72*cells[p+1]-v;
      const d=dx*dx+dy*dy;
      if(d<near){second=near;near=d;plate=cells[p+2];}
      else if(d<second)second=d;
    }
    const relief=clamp((second-near)*4.7);
    const crack=clamp((second-near)*16.2+chip*.45);
    const scrape=1-Math.abs(fault*2-1);
    const grit=src[4*k]/255-.5;
    h[k]=.39*base+.13*chip+.11*scrape+.22*relief+.15*plate+.045*grit;
    stone[k*4+2]=clamp(.57*base+.18*chip+.24*scrape+.32*plate+.16*grit-.19)*255;
    stone[k*4+3]=clamp(crack*(.46+.53*relief)+.13*grit)*255;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*(x+y*n);
    const dx=h[((x-1)&255)+n*y]-h[((x+1)&255)+n*y];
    const dy=h[x+n*((y-1)&255)]-h[x+n*((y+1)&255)];
    stone[k]=clamp(.5+dx*1.79)*255;
    stone[k+1]=clamp(.5+dy*1.79)*255;
  }
  return stone;
}
export function makeStone(weather){
  packed??=stoneRelief(weather);
  const map=new T.DataTexture(packed,256,256,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// Project along two axes before blending in world space. Neither the vertical
// walls nor the horizontal caps stretch when a section turns across an axis.
export const strata=`
uniform sampler2D rockRelief;
vec3 escarpment(vec3 p,vec3 n,vec3 clouds,float bedding,out vec3 relief) {
  vec3 axes=n*n;
  vec2 d=vec2(clouds.g*.08+clouds.b*.015,clouds.g*.038);
  #ifdef COMPACT_STRATA
  // Two oblique planes share packed slope and colour. Neither is parallel
  // to the terrain or to a vertical waterfall or cliff.
  vec3 u=vec3(.84,0.,-.56),v=vec3(.33,.82,.48);
  vec3 w=vec3(.61,.03,.82),t=vec3(-.58,.71,.4);
  vec4 first=texture2D(rockRelief,vec2(dot(p,u),dot(p,v))*vec2(.012,.015)+d);
  vec4 second=texture2D(rockRelief,vec2(dot(p,w),dot(p,t))*vec2(.009,.013)-d);
  float blend=clamp(.5+.5*(dot(n,cross(w,t))*dot(n,cross(w,t))-dot(n,cross(u,v))*dot(n,cross(u,v))),.05,.95);
  vec4 rock=mix(first,second,blend);
  vec3 slope=mix(u*(first.r-.5)+v*(first.g-.5),w*(second.r-.5)+t*(second.g-.5),blend);
  #else
  vec4 lateral=texture2D(rockRelief,p.zy*vec2(.011,.015)+d);
  vec4 front=texture2D(rockRelief,p.xy*vec2(.014,.017)-d);
  vec4 cap=texture2D(rockRelief,p.xz*vec2(.008,.011)+d);
  vec4 rock=lateral*axes.x+front*axes.z+cap*axes.y;
  vec3 slope=vec3(axes.z*front.r+axes.y*cap.r,axes.x*lateral.g+axes.z*front.g,axes.x*lateral.r+axes.y*cap.g);
  slope-=.5*(1.-axes);
  #endif
  vec2 longFace=vec2(.82*p.z-.64*p.x,p.y);
  vec4 rift=texture2D(rockRelief,longFace*vec2(.0038,.00182)+d*.71);
  slope+=vec3(-.64*(rift.r-.5),rift.g-.5,.82*(rift.r-.5))*.88;
  relief=slope-n*dot(slope,n);
  float edge=0.,band=0.;
  if(bedding>.001){
    float fold=p.y*.39+clouds.g*2.47+rock.b*.91+p.z*.013+rift.b*2.61;
    edge=sin(fold)*bedding*(1.-smoothstep(.71,2.8,fwidth(fold)));
    band=sin(p.y*.086+clouds.g*4.86+clouds.b*1.38+p.z*.014+rift.b*1.42)*bedding*(1.-smoothstep(.82,2.6,fwidth(p.y*.115)));
  }
  float ledge=smoothstep(.66,.98,edge);
  float ore=clamp(.39*clouds.g+.45*rock.b+.29*rift.b+.137*band+.083*edge-.13*ledge,0.,1.);
  float detail=(.35+rock.b*.69+rock.a*.35+.094*edge-.27*ledge+.19*rift.b)*(.43+rift.a*.62);
  return vec3(ore,detail,rock.a);
}
`;

// Iron-rich layers run through both the ravine and its embedded boulders.
// Keep their bedding phases continuous at the join. A second, coarser
// projection makes the hanging flutes perpendicular to the sediment.
export const sediment=/* glsl */`
vec3 weatheredSandstone(vec3 p,vec3 n,vec3 detail,inout vec3 slope){
  float strike=.66*p.x+.75*p.z;
  vec2 axis=vec2(strike-.09*p.y,p.y+.037*p.x-.021*p.z);
  vec4 ribs=texture2D(rockRelief,axis*vec2(.0034,.00096));
  vec4 sheet=texture2D(rockRelief,axis*vec2(.0019,.0082)+ribs.bg*.071);
  float fold=axis.y*.194+1.1*ribs.b+.84*sheet.b;
  float cut=sin(fold)*.43+sin(.417*fold+.62*ribs.b)*.42+.27*sin(2.74*fold+detail.r*2.4);
  float rust=smoothstep(.11,.84,.42*ribs.b+.71*detail.r+.39*sheet.b-.17+.28*cut);
  float seam=(1.-smoothstep(.24,.72,sheet.a))*(1.-smoothstep(.36,.8,detail.r));
  float flute=smoothstep(.27,.89,ribs.b+.19*sheet.b+.095*ribs.g);
  vec3 oxide=mix(vec3(.069,.014,.01),vec3(.711,.246,.078),rust);
  vec3 pale=vec3(.946,.533,.229)*(.73+.26*detail.g);
  oxide=mix(oxide,pale,smoothstep(.48,.92,cut)*(.28+.41*flute));
  float shadow=(.43+.64*flute)*(.93+.21*cut-.47*seam)*(.29+.79*detail.g);
  vec3 facets=vec3(.66*(ribs.r-.5),sheet.g-.5,.75*(ribs.r-.5));
  slope+=(facets-n*dot(facets,n))*.79;
  return oxide*max(.12,shadow);
}
`;
