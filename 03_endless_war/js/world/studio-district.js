import * as THREE from 'three';
import { studioOn, masterOn } from '../core/config.js';

// Local goldsmithing around the existing seals. All distances below are in
// a 512-unit engraving plate. Leave its centre clear for the station glyph,
// turbine blades, wind rose or whirlpool. No new requests or async swaps.
function engraving(zone) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  c.translate(256,256);
  const full=2*Math.PI;
  const ink='#091d29', dark='#572e13', gold='#d39448', pearl='#fff6bf';
  const lit=['#99fcff','#ffad49','#ffe6a9','#65ffe6'][zone];
  const alloy=c.createLinearGradient(-185,-110,188,90);
  ['#824c21','#ffd788','#b6742d','#fff8c6','#b67b32','#f4d397','#a16c39'].forEach((col,i)=>alloy.addColorStop(i/6,col));
  function path(d,fill,line,width=1) {
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p);}
  }
  function arc(r,w,color,a=0,b=full) {
    c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,a,b);c.stroke();
  }
  function radial(n,draw){
    c.save();
    for(let i=0;i<n;i++){draw(i);c.rotate(full/n);}
    c.restore();
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'aa');g.addColorStop(.4,color+'44');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  // Inset rails with a dark recess, lower bevel and an irregular burnished lip.
  function bead(r,width,a,b){
    arc(r,width+2.7,ink,a,b);
    arc(r,width+1,dark,a,b);
    arc(r,width,alloy,a,b);
    arc(r+width*.34,.85,pearl,a,b);
  }
  if(zone===0){
    // Rail hub. Four translucent clock-glass sectors sit between brass rails.
    radial(4,()=>{
      arc(88,11,'#0a376698',.21,1.36);
      bead(82,2,.21,1.36);bead(94,2.8,.18,1.39);
      for(let i=0;i<16;i++)arc(88,6,i%5===0?lit:'#7ba89e',.22+i*.074,.242+i*.074);
      path('M70 71 L83 73 L115 105 L106 104 L82 80 L76 81 Z',alloy,ink,1.7);
      path('M71 70 L73 83 L105 115 L104 106 L80 82 L81 76 Z',alloy,ink,1.7);
      path('M57 57 L70 61 L76 76 L61 70 Z',ink,alloy,2);
      path('M61 61 L68 64 L72 72 L64 68 Z',lit);
      glow(67,67,16,lit);
    });
  } else if(zone===1){
    // Counter-rotating louvres; hot slots are wholly contained in the housing.
    bead(103,4);bead(76,2);
    arc(89,21,'#141a20b7');
    radial(12,()=>{
      path('M79 2 L98 7 L94 31 L73 30 Z','#240f09',gold,1.8);
      for(const y of [9,16,23]){
        path(`M77 ${y-1} l17 2 -1 5 -17 -3 Z`,'#c44d19');
        path(`M78 ${y} l15 2`,null,lit,2.7);
      }
      glow(86,18,28,'#ff7719');
      path('M71 33 L99 34 L109 43 L106 52 L81 43 Z','#57442e',ink,2);
      path('M71 33 L99 34 L109 43',null,alloy,3);
      path('M94 39 h5 l2 4 -4 2 -5 -3 Z',pearl,ink);
    });
  } else if(zone===2){
    // Oxidised compass points over the salvaged brass nave.
    radial(8,i=>{
      bead(133,2.8,.095,.69);
      for(let j=0;j<8;j++)arc(139,j%4?4:9,alloy,.105+j*.078,.123+j*.078);
      const r=i%2?154:181;
      path(`M104 0 L131 -11 L${r} 0 L131 11 Z`,ink,alloy,2);
      path(`M114 0 L131 -8 L${r-4} 0 Z`,alloy);
      path(`M114 0 L131 7 L${r-4} 0 Z`,'#479293');
      path('M124 0 L130 -5 L136 0 L130 5 Z',pearl);
      glow(130,0,15,lit);
    });
  } else {
    // Jade lotus. The enamel is translucent so the fish and ripples remain.
    radial(12,()=>{
      path('M134 35 Q165 22 192 52 Q160 64 134 35Z','#094658a1',alloy,2.5);
      path('M141 37 Q168 32 184 50 Q153 53 141 37Z','#31e9cf61');
      path('M142 38 Q161 45 185 50',null,lit,1.6);
      path('M121 0 C134 -16 160 -15 179 0 C160 15 134 16 121 0Z','#0d3e4da9',alloy,2);
      path('M129 0 Q144 -10 167 0 Q144 10 129 0Z','#038b88',lit,1.3);
      path('M135 0 L146 -5 L158 0 L146 5 Z',pearl);
      glow(146,0,22,lit);
    });
  }
  // Chipped, recessed edge with intermittent practical light at the sides.
  radial(4,()=>{
    for(const s of [-1,1]){
      c.save();c.scale(1,s);
      path('M226 86 V145 L213 158 V190 L191 212 H159 L145 226 H86',null,ink,6);
      path('M226 86 V145 L213 158 V190 L191 212 H159 L145 226 H86',null,alloy,2.8);
      path('M219 91 V137 L212 143 V107 Z',lit,ink,1.7);
      glow(216,118,28,lit);
      c.restore();
    }
  });
  const tex=new THREE.CanvasTexture(canvas);
  tex.name='Inlay-'+zone;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

// Render after deck art, before the game water, shadows, doors and warnings.
// Instance transforms carry real room dimensions. World-anchored lighting
// breaks up the repeating albedo without making a decal follow the camera.
export function studioDistrict(root,stage,keep,time) {
  if(!studioOn())return;
  const zone=['1-1','1-2','2-1','2-2'].indexOf(stage.id);
  if(zone<0)return;
  const geo=keep(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const mat=keep(new THREE.ShaderMaterial({
    uniforms:{plate:{value:keep(engraving(zone))},time},defines:{AREA:zone,MASTER:masterOn()?1:0},
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 room,world,size;
      void main(){
        size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
        room=position.xz*size;
        vec4 p=instanceMatrix*vec4(position,1.);
        world=p.xz;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D plate;
      uniform float time;
      varying vec2 room,world,size;
      float gate(float x,float a,float b){return 1.-smoothstep(a,b,abs(x));}
      void main(){
        vec2 edge=.5*size-abs(room);
        float bank=min(edge.x,edge.y);
        float side=min(size.x,size.y);
        vec2 uv=room/side;
        // Keep medallions circular in long rooms. Return the edge trims
        // to their actual corners instead of stretching the plate.
        vec4 mark=texture2D(plate,uv+.5);
        vec4 trim=texture2D(plate,room/size+.5);
        mark*=gate(max(abs(uv.x),abs(uv.y)),.385,.41);
        trim*=1.-gate(max(abs(room.x/size.x),abs(room.y/size.y)),.385,.41);
        #if AREA>0
          mark*=.42; // Let the painted compass, turbine and shrine floors lead.
        #endif
        vec4 inlay=mark+trim;
        float t=time*.43;
        vec2 p=world;
        float grit=fract(52.982*fract(dot(floor(p*23.),vec2(.06711,.00583))));
        float bevel=gate(bank,.08,.83);
        vec3 shade=vec3(.006,.017,.054);
        float shadow=.53*bevel;
        vec3 light;
        float glint;
        #if AREA==0
          // Skylight glazing with cross-braced framing.
          vec2 pane=mat2(.8,-.6,.6,.8)*p;
          float strip=mod(pane.x,11.)-5.5;
          float bar=gate(mod(pane.y,1.26)-.63,.06,.12);
          float brace=gate(mod(pane.y+strip*.68,3.78)-1.89,.045,.096);
          shadow+=.26*gate(strip,2.4,2.54)*max(max(bar,brace),1.-gate(strip,2.2,2.35));
          glint=gate(strip,.38,2.33)*(1.-max(bar,brace))*(.21+.12*grit);
          light=mix(vec3(.22,.7,1.),vec3(1.,.88,.46),smoothstep(-1.,1.,strip));
        #elif AREA==1
          // Pairs of amber side lights reflected down the machine bays.
          float d=abs(room.x)-.32*side;
          float band=gate(d,.03,1.37);
          float lamp=.67+.33*cos(world.y*1.74+t);
          float smear=sin(p.y*33.+p.x*5.)*.094+.15*grit;
          glint=(band*(.12+smear)+.19*gate(d,.03,.28)*grit)*lamp;
          light=vec3(1.,.36,.066);
          shadow+=.28*gate(abs(d)-1.51,.02,.38);
        #else
          // Broken lamplight on wet wood; refracted shafts on jade paving.
          float drift=sin(t+p.x*1.4+p.y*.67);
          float ripple=sin(1.8*t+p.y*22.+2.*drift);
          #if AREA==2
            float lane=mod(p.x+p.y*.24+.17*drift+.08*ripple,7.6)-3.8;
            float rope=gate(mod(p.y*.71+p.x*.68,4.6)-2.3,.03,.09);
            glint=gate(lane,.05,1.42)*(.17+.13*ripple+.18*grit);
            light=vec3(1.,.56,.18);
            shadow+=.25*rope;
          #else
            float ray=mod(p.x-p.y*.64+.35*drift,9.)-4.5;
            float web=gate(sin(3.8*p.y+2.*drift)+cos(3.2*p.x+.36*ripple+t),.03,.22);
            glint=(.19+.15*grit)*gate(ray,.1,1.96)+.05*web;
            light=mix(vec3(.11,.86,1.),vec3(.96,1.,.64),gate(ray,.08,.46));
            shadow+=.14*(1.-gate(ray,1.,3.6));
          #endif
        #endif
        #if MASTER==1
          // Raking sunset, reflected windows and broken wet highlights.
          // Mask at seams and leave the central gameplay focus quieter.
          vec2 cell=floor(p*vec2(8.,24.));
          vec3 speck=fract(cell.xyx*vec3(.1031,.11369,.13787));
          speck+=dot(speck,speck.yzx+19.19);
          float scratch=fract((speck.x+speck.y)*speck.z);
          float salt=sin(1.84*p.x+1.23*p.y+sin(2.3*p.y))+sin(p.y*.84-p.x*.47);
          float wet=smoothstep(-1.12,1.35,salt+.71*scratch);
          float aisle=room.y+size.y*.5;
          float bay=abs(room.x+.11*room.y+.12*scratch);
          float foot=gate(bay-3.96,1.47,1.83)*gate(aisle,.5,4.86);
          float shadowline=gate(mod(room.x+aisle*.56,2.54)-1.27,.05,.13);
          float rake=gate(aisle,1.4,7.2)*shadowline;
          shadow=min(.82,shadow+.47*foot+.19*rake+.17*(1.-wet));
          float stripLight=gate(bay-3.82,.14,1.5)*gate(aisle,1.6,10.6);
          float streak=pow(scratch,3.)*.52+.26;
          float trace=stripLight*wet*streak;
          vec2 solarRay=vec2(p.x-p.y*.57,p.x+p.y*.76);
          float diffuse=gate(mod(solarRay.x+sin(solarRay.y*.6)*.43,12.)-6.,.9,3.5);
          float sparkle=gate(mod(solarRay.x+.16*scratch,3.25)-1.625,.02,.08);
          #if AREA==0
            vec3 sky=mix(vec3(.14,.79,1.),vec3(1.,.52,.18),smoothstep(-1.,1.,room.x));
            float bend=min(size.y*.21,3.51);
            float lane=min(4.27,size.x*.345)-clamp((abs(room.y)-bend)/1.68,0.,1.)*(size.y>20.?1.82:.84*min(1.,side/16.));
            float bulb=min(abs(abs(room.y)-bend*.51),abs(abs(room.y)-min(size.y*.5-1.12,bend+1.99)));
            float pool=length(vec2(abs(room.x)-lane,bulb*.8));
            float lampFalloff=1.-smoothstep(.06,1.34,pool);
            sky=mix(sky,room.y<0.?vec3(.14,.84,1.):vec3(1.,.54,.13),lampFalloff);
            glint=.41*glint+trace*.54+wet*diffuse*(.22+.14*streak)+lampFalloff*(.22+.15*streak);
          #elif AREA==1
            vec3 sky=mix(vec3(1.,.36,.05),vec3(.18,.68,.87),smoothstep(.1,.75,sin(size.y+p.y*.48)));
            glint=.49*glint+trace*.6+wet*diffuse*(.16+.28*streak);
          #else
            vec3 sky=mix(vec3(.07,.66,.9),vec3(.53,1.,.97),diffuse);
            glint=.54*glint+trace*.43+wet*(diffuse*(.14+.26*streak)+sparkle*.18);
          #endif
          light=mix(light,sky,.73);
          glint=min(.61,glint);
          inlay.a*=.59;
        #endif
        float etch=min(1.,inlay.a)*(.62+.19*grit);
        float shine=glint*(1.-bevel);
        vec3 col=mix(inlay.rgb,inlay.rgb*1.6,shine);
        float a=etch+(1.-etch)*(shadow+shine-shadow*shine);
        col=col*etch+(1.-etch)*(light*shine+shade*shadow*(1.-shine));
        gl_FragColor=vec4(col/max(.001,a),a*smoothstep(.01,.12,bank));
        #include <colorspace_fragment>
      }`
  }));
  const rooms=stage.map.rooms;
  const batch=keep(new THREE.InstancedMesh(geo,mat,rooms.length));
  batch.name='DistrictInlay';batch.renderOrder=-6;
  rooms.forEach((r,i)=>batch.setMatrixAt(i,new THREE.Matrix4().makeScale(r.w,1,r.h).setPosition(r.cx,.016,r.cz)));
  root.add(batch);
}
