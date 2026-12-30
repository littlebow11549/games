import {DataTexture,RGBAFormat,RepeatWrapping,LinearMipmapLinearFilter,LinearFilter} from '../../vendor/three/three.module.js';

// Local, measured architectural elements. Each 64 x 64 bay covers roughly
// 3 x 3.4 m. RGBA holds four independent material weights: cladding, view
// through the aperture, brushed metal and lit paint. Colours, reflections
// and the interior behind each pane are applied under the city's actual
// light in the wall shader. One filtered lookup, also on the mobile route.
let layout;
function bay(data,type,variant){
  const start=variant*64+type*64*512;
  function plate(x,y,w,h,stone,window=0,metal=0,lit=0){
    const right=Math.min(x+w,64),top=Math.min(y+h,64);
    for(let j=y;j<top;j++)for(let i=(start+512*j+x)*4,end=i+4*(right-x);i<end;i+=4){
      data[i]=stone;data[i+1]=window;data[i+2]=metal;data[i+3]=lit;
    }
  }
  function recess(x,y,w,h,bars,vent){
    // Split sash, inset jamb and shadow under the top reveal.
    plate(x-2,y-2,w+4,h+4,80,0,17);
    plate(x-1,y-1,w+2,h+2,14,0,26);
    plate(x,y,w,h,0,250);
    plate(x,y+h-6,w,6,0,144);
    plate(x,y+h-2,w,2,0,67);
    plate(x,y,2,h,0,159);
    for(let i=1;i<bars;i++){
      const sx=x+Math.round(i*w/bars);
      plate(sx-1,y,2,h,8,0,42);
      plate(sx,y,1,h,0,0,132);
    }
    if(vent){
      plate(x,y+h-13,w,2,13,0,32);
      plate(x,y+h-12,w,1,0,0,97);
    }
    plate(x-2,y-2,w+4,1,114,0,154);
  }
  plate(0,0,64,64,195);
  if(type===0){
    // Commercial architecture: a curtain wall, masonry piers, transom
    // windows, brise-soleil fins or paired floor-to-ceiling glazing.
    const start=[3,7,10,3,4,11,4,7][variant],base=[6,16,8,13,6,9,16,7][variant];
    const h=[52,38,46,45,47,49,41,52][variant];
    plate(0,0,64,64,54+16*variant,0,18+variant*7);
    recess(start,base,64-2*start,h,variant%3+1,variant%2);
    if(variant===6||variant===1){
      plate(0,4,64,9,12,0,38);
      for(let k=6;k<13;k+=3)plate(0,k,64,1,27,0,103);
    }
    if(variant===2||variant===5||variant===7){
      plate(0,0,start-3,64,189,0,46);
      plate(67-start,0,start-3,64,67,0,18);
      plate(1,0,2,64,0,0,238);
    }
    if(variant===4){
      // A deep, vertical fin. The narrow line catches the afternoon sun.
      for(let k=4;k<64;k+=16){
        plate(k,0,3,64,0,0,23);
        plate(k+2,0,1,64,0,0,215);
      }
    }
    plate(0,0,64,2,14,0,29);
    plate(0,2,64,1,48,0,79);
  }else if(type===1){
    // Tiled apartments, varied louvred service panels and overhanging sills.
    for(let y=0;y<64;y+=8)plate(0,y,64,1,151);
    for(let x=0;x<64;x+=16)plate(x,0,1,64,157);
    const right=variant%3===0?37:53;
    recess(7,17,right,35,variant%2+2,variant%3===2);
    if(right<48){
      plate(46,15,15,40,78);
      for(let i=18;i<54;i+=3)plate(47,i,13,1,94,0,83);
    }
    plate(4,12,right+6,3,72,0,27);
    plate(4,14,right+6,2,176,0,88);
    if(variant===1||variant===6){
      plate(5,48,54,6,0,81);
      plate(5,53,54,3,24,0,36,95);
      plate(5,56,54,1,0,0,139);
    }
    if(variant===4||variant===7)for(let i=11;i<56;i+=4)plate(i,18,1,32,47,0,88);
    plate(0,0,64,3,95,0,17);
    plate(0,62,64,2,109);
  }else if(type===2){
    // Balconies with glass or iron railings and a side privacy screen.
    const lip=variant%2?14:20;
    plate(0,6,64,56,70);
    recess(6,7,52,47,variant%3+1,true);
    plate(0,53,64,7,24,0,11);
    plate(0,59,64,4,90);
    plate(0,63,64,1,188);
    plate(0,0,64,6,162,0,63);
    if(variant<4)plate(0,6,64,lip,12,110,61);
    else if(variant===5)plate(0,6,64,lip,219);
    for(let i=0;i<64;i+=variant<4?16:5)plate(i,4,1,lip+3,34,0,126);
    plate(0,5+lip,64,1,0,0,31);
    plate(0,6+lip,64,1,9,0,229);
    plate(0,4,64,1,169,0,106);
    if(variant%3===2){
      plate(47,7,17,52,83);
      for(let i=48;i<64;i+=3)plate(i,7,1,52,195);
    }
    if(variant%2)plate(0,2,5,60,181,0,33);
  }else{
    // Shop windows, door handles, roll-up awnings, interior shelves and
    // illuminated sign boxes. The ornamental marks have no text or logos.
    const shutter=variant===7;
    plate(0,0,64,64,67,0,19);
    recess(4,5,56,43,variant%2+2,true);
    if(shutter){
      plate(4,4,56,46,74,0,25);
      for(let i=6;i<=48;i+=3)plate(4,i,56,1,137,0,78);
    }else{
      for(let i=10;i<28;i+=7)plate(7,i,14,1,39,76,43,51);
      plate(28,14,1,10,0,0,190);
      plate(35,14,1,10,0,0,190);
      plate(5,42,54,2,0,21,54,182);
      plate(4,5,56,2,59,0,97);
    }
    plate(0,0,64,3,12,0,16);
    plate(0,48,64,14,14,0,34,variant===4?144:16);
    if(variant===3||variant===6){
      for(let i=0;i<64;i+=8){
        plate(i,47,4,11,192,0,22);
        plate(i+4,47,4,11,14,0,20,109);
      }
    }else if(variant!==1&&variant!==7){
      const band=variant===2?13:8;
      for(let i=0;i<4;i++)plate(11+i*(band+2),52,band,5,0,0,43,variant===4?35:176);
      plate(6,50,53,1,0,0,51,92);
    }
    plate(0,61,64,1,0,0,65,105);
    plate(0,46,64,2,8,0,24);
  }
}
export async function streetBays(yieldIfBusy){
  if(!layout){
    const data=new Uint8Array(512*256*4);
    for(let type=0;type<4;type++){
      for(let variant=0;variant<8;variant++)bay(data,type,variant);
      await yieldIfBusy();
    }
    layout=data;
  }
  const atlas=new DataTexture(layout,512,256,RGBAFormat);
  atlas.name='Survey · architectural bays';
  atlas.wrapS=atlas.wrapT=RepeatWrapping;
  atlas.minFilter=LinearMipmapLinearFilter;
  atlas.magFilter=LinearFilter;
  atlas.generateMipmaps=atlas.needsUpdate=true;
  return atlas;
}

// The mip gradients must follow the uninterrupted building axes. The atlas
// address jumps at a bay boundary, and using that derivative would erode
// slender frames into four-block bands as the rider turns.
export const bayFinish=/* glsl */`
  if(bayRange>0.){
    float row=kind<1.5||kind>3.5?0.:kind-1.;
    float corner=min(side.x,1.-side.x)*side.y;
    float store=(1.-crown)*(1.-step(4.37,height));
    float room=fract(dot(floor(grid),vec2(.419,.571))+seed*17.31);
    float section=floor(panel.x/3.);
    float style=floor(fract(seed*17.819)*8.);
    if(store>.5)style=mod(style+floor(3.71*section),8.);
    else if(row!=0.&&room<.19)style=mod(style+2.,8.);
    vec2 coord=fract(grid);
    if(store>.5){
      row=3.;
      coord.y=clamp((height-.8)*.28,.011,.989);
    }
    vec2 scale=vec2(.125,.25);
    vec2 address=(vec2(style,row)+clamp(coord,vec2(.008),vec2(.992)))*scale;
    vec4 mask=textureGrad(bays,address,bayDx*scale,bayDy*scale);
    // Seeded finishes separate rendered masonry from bronze, aluminium,
    // smoked glass and painted balconies. The ridge of every fin catches
    // the same key light as its own building instead of a fixed highlight.
    float porcelain=fract(seed*31.937);
    vec3 trim=mix(vec3(.29,.369,.456),vec3(.71,.439,.225),porcelain);
    vec3 wall=facade*1.51+vec3(.028,.032,.046);
    float key=.17+.91*blush+.14*sheen+.059*glint;
    float roomLamp=.19+.69*night;
    #ifdef SHANGHAI
      key*=.51;
      roomLamp=1.3;
      wall*=vec3(.64,.7,.97);
    #elif defined(TOKYO)
      wall*=.84;
      key+=.18;
      roomLamp=.079;
    #elif defined(HOLLYWOOD)
      wall*=vec3(1.24,1.03,.86);
    #endif
    trim*=key;
    vec3 interior=glass*(.73+.21*room+.17*light);
    interior+=glow*(.43+brightness)*(.27+.97*roomLamp);
    // Bands of sky and the top edges of nearby buildings reflect across
    // several windows. The blinds and desks move behind the fixed mullions.
    float tower=fract(floor(17.*(reflection.x+reflection.z))*.732+seed*37.41);
    float skyline=smoothstep(-.02,.054,reflection.y+.0027*world.y-.218*tower);
    vec3 air=mix(horizon,zenith,smoothstep(.04,.84,reflection.y));
    interior+=air*skyline*(.034+.236*sheen*sheen)*(.2+.74*office.b);
    vec3 shop=accent;
    if(store>.5){
      shop=mix(accent,accent.brg,step(.41,fract(section*.413+seed)));
      interior*=.73;
      interior+=lamp*(.15+.39*office.b+.28*room)*(.29+.87*night);
    }
    vec3 bay=wall*mask.r+interior*mask.g+trim*mask.b+
      shop*mask.a*(.48+.85*roomLamp);
    float pilaster=1.-smoothstep(.17,.42+fwidth(corner),corner);
    bay=mix(bay,wall*(.53+.52*led)+trim*.47,pilaster);
    bay*=.77+.23*light;
    if(crown>.5)bay*=.68;
    // Outer-edge light boxes, alternating with dark spandrels. They
    // remain flush with the mapped wall and have no letters or trademarks.
    if(led>.46&&crown<.5&&side.y>9.&&height<19.){
      float h=height-(6.+6.*glazingType);
      float x=corner-1.32;
      float r=max(abs(x)-.54,abs(h)-2.2);
      float aa=min(.7,.03+fwidth(corner)*.57);
      float frame=1.-smoothstep(-aa,aa,r);
      float strip=1.-smoothstep(.052,.091+aa,abs(r+.11));
      float lamps=1.-smoothstep(.18,.24+aa,length(vec2(x,mod(h+.39,.78)-.39)));
      bay=mix(bay,vec3(.013,.023,.047)+accent*(.11+.59*strip+.94*lamps)*(.57+roomLamp),frame);
    }
    if(side.y>28.){
      // Long apartment slabs and offices read in wings. Deep service
      // joints, projecting jambs and shadow bands interrupt the grid.
      float run=6.+floor(4.*seed);
      float wing=floor((panel.x+.5)/run);
      float offset=panel.x-wing*run;
      float angle=smoothstep(.31,.63,abs(dot(n,ray)));
      float mask=1.-smoothstep(.137,.204+.47*fwidth(panel.x),abs(offset));
      float shade=1.-smoothstep(.126,.544,abs(offset-.21));
      float slab=1.-smoothstep(.033,.14+.43*fwidth(grid.y),abs(mod(panel.y+.5,5.)-.5));
      float facing=.91+.19*fract(wing*.735+seed);
      vec3 stone=wall*(.54+.69*angle)+trim*(.87-.68*angle);
      bay=mix(bay*facing*(1.-shade*.36),stone,mask);
      bay=mix(bay,stone*.68+trim*.47,slab*.76);
    }
    col=mix(col,bay,bayRange);
  }
`;
