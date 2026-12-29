import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { finishScenery } from './maze-surfaces.js';
import { district } from './district.js';
import { serviceTier, dressFoundations, shoreRelief, prepareCityView } from './city-props.js';
import { terrainMap } from './terrain-maps.js';
import { makeCurrent, water } from './tide-surface.js';
import { contactShadows } from './contact-shadows.js';
import { SCREEN } from '../combat/screen-light.js';
// AR-046. All positions use the dungeon's world coordinates. Art is never a collider.
import * as THREE from 'three';

const layouts = {
  '1-1': {
    // The station's facade, the overhead track and the canal live on separate levels.
    start: ['station_gate','monorail_segment'], plaza: ['station_dome','traffic_tower'],
    shop: ['neon_arch','station_gate'], underpass: ['monorail_segment','canal_broken_bank'],
    loot: ['station_gate','neon_arch'], canal: ['canal_broken_bank','monorail_segment'],
    secret: ['monorail_segment','canal_broken_bank'], tower: ['traffic_tower','neon_arch'],
    nest: ['station_dome','canal_broken_bank'],
  },
  '1-2': {
    start: ['pipe_gantry','twin_pressure_tanks'], street: ['western_condensers','pipe_gantry'],
    westplant: ['western_condensers','twin_pressure_tanks'], market: ['market_canopy','pipe_gantry'],
    rooftop: ['rooftop_greenhouse','market_canopy'], pipes: ['pipe_gantry','western_condensers'],
    vault: ['twin_pressure_tanks','pipe_gantry'], valve2: ['twin_pressure_tanks','pipe_gantry'],
    cooling: ['cooling_tower','western_condensers'], rest: ['rooftop_greenhouse','pipe_gantry'],
    secret: ['market_canopy','western_condensers'], boss: ['reactor_dome','cooling_tower'],
  },
};
const hotRooms = new Set(['shop','nest','market','westplant','valve2','pipes','boss']);
const wetRooms = new Set(['secret','cooling','canal','rooftop']);
const overlaps = (a,b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;

// Place the scenic silhouettes outside open doors, including bends in connecting bridges.
export function frontage(map, occupied) {
  const result = [];
  for (const r of map.rooms) {
    const [main,side] = layouts[map.stage][r.id];
    const bays = r.w > 15 ? 3 : 2;
    for (let i=0; i<bays; i++) {
      const x = r.x0 + (i+.5)*r.w/bays;
      const w = r.w/bays-.7;
      for (const depth of [4.5,2.35]) {
        const box = {x0:x-w/2,x1:x+w/2,z0:r.z0-depth-.56,z1:r.z0-.56};
        if (map.walk.some(a=>overlaps(a,box)) || occupied.some(a=>overlaps(a,box))) continue;
        result.push({...box, id:r.id, key:i===1 && bays===3 ? side : main});
        occupied.push(box);
        break;
      }
    }
  }
  return result;
}

// One world-space light map for the whole district. Red stores warm pools,
// green stores edge occlusion and blue picks out the cool gate lights.
function deckLights(map) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=768;
  const c=canvas.getContext('2d');
  c.scale(4,4); c.translate(16,16);
  c.fillStyle='black'; c.fillRect(-16,-16,192,192);
  c.globalCompositeOperation='lighter';
  function pool(x,z,r,rgb){
    const g=c.createRadialGradient(x,z,0,x,z,r);
    for(const t of [0,.18,.48,1]) g.addColorStop(t,'rgba('+rgb+','+(1-t)**2+')');
    c.fillStyle=g;c.fillRect(x-r,z-r,r*2,r*2);
  }
  const lamps=[];
  for(const r of map.rooms) {
    for(const side of [-1,1]){
      const x=r.cx+side*(r.w*.5-.86),z=r.cz-side*(r.h*.5-1.1);
      if(map.doors.some(d=>Math.hypot(d.x-x,d.z-z)<2.4)) continue;
      lamps.push({x,z});pool(x,z,6.2,'255,0,0');
    }
    c.lineWidth=.6;
    for(let i=0;i<4;i++) {
      const a=.15+i*.54;
      c.strokeStyle='rgb(0,'+[146,88,40,14][i]+',0)';
      c.strokeRect(r.x0+a,r.z0+a,r.w-2*a,r.h-2*a);
    }
  }
  for(const d of map.doors){
    const h=['N','S'].includes(d.side);
    for(const side of [-1,1])
      pool(d.x+(h?1.98*side:0),d.z+(h?0:1.98*side),4,hotRooms.has(d.room)?'255,0,0':'0,0,255');
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.flipY=false;
  return {lamps,tex};
}

// The existing room plate is composited after PBR lighting. Relight that layer
// in linear space, sharing its material, samples and draw with the city floor.
// All distances are in metres on the ground. Keep the effects off the bridges.
function battleLighting(reactor, room) {
  return `
    vec2 localDeck=deck-vec2(${room.cx.toFixed(3)},${room.cz.toFixed(3)});
    vec2 margin=vec2(${(room.w/2).toFixed(3)},${(room.h/2).toFixed(3)})-abs(localDeck);
    float bank=min(margin.x,margin.y);
    if(bank>0.) {
      float metal=smoothstep(.012,.16,plate.r-plate.b*.79);
      float polish=clamp(.26+.44*wet+.27*pit+.32*metal,0.,1.);
      // Vary the direction of the sheen across worn plates, without adding
      // screen-space grain or a second detail sampler.
      float facets=clamp(.62+aggregate*.55+.32*(dust-.5),.55,1.18);
      vec2 d=localDeck;
      float shaft=abs(d.x-.53*d.y+1.52);
      float windowLight=(1.-smoothstep(.9,4.75,shaft))*(1.-.67*shade);
      float occlusion=.36+.64*smoothstep(.1,3.65,bank);
      float core=1.-smoothstep(.4,8.,abs(d.x));
      vec3 iron=plate*vec3(.29,.37,.48)*(.55+.43*core);
      vec3 trim=plate*vec3(1.28,.94,.64);
      vec3 body=mix(iron,trim,metal);
      vec3 lantern=vec3(1.,.325,.055);
      vec3 skyTint=vec3(.05,.62,1.);
      ${reactor ? `
        // The bronze heat exchanger lights the floor on both sides of its rim.
        float rim=abs(length(d)-4.312);
        float line=1.-smoothstep(.05,.28,rim);
        float furnace=1.-smoothstep(.21,2.75,rim);
        float pipes=1.-smoothstep(.06,1.7,abs(abs(d.y)-1.6));
        furnace+=pipes*smoothstep(5.8,7.,abs(d.x))*.61;
        vec3 spill=lantern*(furnace*.52+line*.74);
        spill+=skyTint*.30*windowLight;
        body+=heat*.78;
      ` : `
        // Follow the station's two inset tracks through their switch points.
        float lane=4.27-1.82*clamp((abs(d.y)-3.51)/1.68,0.,1.);
        vec2 bulb=vec2(abs(d.x)-lane,min(abs(abs(d.y)-1.79),abs(abs(d.y)-5.5)));
        float pool=1.-smoothstep(.12,2.45,length(bulb*vec2(1.,.76)));
        float reflection=1.-smoothstep(.03,.53,abs(bulb.x+.12*(aggregate-.5)));
        vec3 spill=mix(skyTint,lantern,smoothstep(-.7,.7,d.y))*
            (.51*pool*pool+.74*reflection*pool);
        spill+=vec3(.10,.51,.69)*windowLight*.64;
        // Amber reflections under suspended fixtures and along the south rails.
        vec2 lampDelta=vec2(abs(d.x)-4.43,d.y+2.36-sign(d.x)*1.16);
        float lampPool=1.-smoothstep(.25,4.8,length(lampDelta*vec2(1.27,.80)));
        spill+=lantern*(lampPool*lampPool*1.34+pool*.35*step(0.,d.y));
      `}
      float gleam=polish*(.1+streak*streak)*(.60+.40*facets);
      vec3 patina=body*facets*(.77+.57*windowLight+.17*lit);
      patina+=spill*(.13+gleam+plate*vec3(.89,.52,.44));
      patina+=glow*(.22+.82*gleam);
      outgoingLight=mix(outgoingLight,patina*occlusion,smoothstep(0.,.56,bank)*.95);
    }
  `;
}

// Keep the baked hex tiles. A broken band of skylights throws long, interrupted
// shadows; water stains and soot vary in world space, not with the camera.
function daylight(mesh, reactor, clock, tex, map,art) {
  // Room-local UVs keep the seal centred on each plaza. The outer catwalks keep their baked surface.
  const bounds=map.rooms.map(r=>new THREE.Vector4(r.x0,r.z0,1/r.w,1/r.h));
  const mat = mesh.material = mesh.material.clone();
  const query = new URLSearchParams(globalThis.location?.search);
  const room = query.get('look')==='film' && query.get('battle')==='1' &&
    map.byId[reactor?'boss':'plaza'];
  mat.customProgramCacheKey = () => 'city-deck-' + Number(reactor) + (room?'-battle':'');
  mat.onBeforeCompile = s => {
    s.uniforms.uCityTime = clock;
    s.uniforms.uPlate={value:art};
    s.uniforms.uBounds={value:bounds};
    s.uniforms.uLamps = {value:tex};
    s.vertexShader = 'varying vec2 deck;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ndeck = (modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = `
      varying vec2 deck;
      uniform float uCityTime;
      uniform sampler2D uLamps;
      uniform sampler2D uPlate;
      uniform vec4 uBounds[${bounds.length}];
      float grain(vec2 q) {
        vec3 p = fract(q.xyx * vec3(.1031,.103,.0973));
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float cloud(vec2 q) {
        vec2 f = fract(q); f=f*f*(3.-2.*f);
        vec2 p=floor(q);
        return mix(mix(grain(p),grain(p+vec2(1,0)),f.x),
                   mix(grain(p+vec2(0,1)),grain(p+vec2(1)),f.x), f.y);
      }
    ` + s.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 q = deck;
      float dust = cloud(q*1.45)*.45 + cloud(q*6.)*.21 + cloud(q*.22)*.34;
      float sun = smoothstep(.18,.68,cloud(q*.094+2.)*.86 + dust*.23);
      vec2 truss = vec2(q.x*.85-q.y*.56,q.y*.85+q.x*.56);
      float bay = abs(mod(truss.y + 3., 15.)-7.5);
      float beam = abs(mod(truss.x, 1.74)-.87);
      float bars = 1.-smoothstep(.085,.16,beam);
      float frame = 1.-smoothstep(.17,.26,abs(bay-2.3));
      float shade = max(bars*(1.-smoothstep(2.26,2.4,bay)),frame);
      float lit = (1.-shade*.58)*(.54+sun*.6);
      vec3 lamps=texture2D(uLamps,(q+16.)/192.).rgb;
      float aggregate=cloud(q*13.)*.65+grain(floor(q*26.))*.35;
      float pit=smoothstep(.52,.77,aggregate+.16*dust);
      float grit=.56+aggregate*.82+.30*pit;
      vec3 tile=diffuseColor.rgb;
      float luma=dot(tile,vec3(.25,.6,.15));
      vec3 steel=mix(vec3(luma),tile,.40);
      vec3 sky=${reactor ? 'vec3(1.65,1.23,1.04)' : 'vec3(1.08,1.42,1.69)'};
      float oxide=smoothstep(.57,.82,1.-dust+.18*aggregate);
      steel=mix(steel,luma*vec3(1.62,.86,.54),oxide*.79);
      vec3 glow=vec3(1.,.36,.065)*lamps.r*(.92+.08*sin(uCityTime*4.+q.x))
               +vec3(.04,.57,.78)*lamps.b*.52;
      float wet=smoothstep(.54,.63,dust+.07*aggregate);
      float streak=cloud(q*vec2(1.5,16.)+uCityTime*.07);
      vec3 sheen=(vec3(.04,.09,.14)+glow*1.45)*wet*pow(streak,3.);
      diffuseColor.rgb=(steel*sky*lit*grit*(.26+dust*1.2)+sheen)*(1.-lamps.g*.85)
                      +glow*(.085+steel*7.)*grit;
      ${reactor ? 'diffuseColor.rgb += vec3(.25,.064,.009) * pow(cloud(q*.146+5.),3.) * lit;' : ''}
    `).replace('#include <opaque_fragment>', `
      vec2 uvDeck=vec2(-1.);
      for (int i=0;i<${bounds.length};i++) {
        vec4 b=uBounds[i];
        vec2 p=(deck-b.xy)*b.zw;
        if(all(greaterThanEqual(p,vec2(0.)))&&all(lessThanEqual(p,vec2(1.)))) {
          ${reactor ? `
          // Preserve the turbine's circular outline and its four brass lugs.
          // Repeat just the unmarked plate between hub and vent down a long bay.
          vec2 local=(p-.5)*max(b.z,b.w)/b.zw;
          vec2 edge=(.5-abs(p-.5))*max(b.z,b.w)/b.zw;
          vec2 band=.27+.14-abs(mod(abs(local)-.27,.28)-.14);
          vec2 limit=min(abs(local),vec2(.27));
          vec2 extended=mix(limit,band,step(vec2(.27),abs(local)));
          extended=mix(.5-edge,extended,smoothstep(.07,.19,edge));
          p=.5+sign(local)*extended;
          ` : ''}
          uvDeck=vec2(p.x,1.-p.y);
          if(mod(float(i),2.)>.5)uvDeck=1.-uvDeck;
        }
      }
      vec3 plate=texture2D(uPlate,clamp(uvDeck,0.,1.)).rgb;
      if (uvDeck.x>=0. && dot(plate,vec3(1.))>.0001) {
        float vent=max(0.,plate.r-1.35*plate.b);
        vec3 heat=vec3(1.,.29,.048)*vent*(1.+.24*sin(3.1*uCityTime+deck.y));
        vec3 surface=plate*(.64+.46*lit+.23*sun)+glow*.138;
        surface*=1.-.68*lamps.g;
        outgoingLight=mix(outgoingLight,surface,.87)+${reactor?'heat*.71':'plate*vec3(.08,.077,.045)'};
        ${room?battleLighting(reactor,room):''}
      }
      #include <opaque_fragment>
    `);
  };
  return mat;
}

function canal(reactor,clock,owned) {
  const current=makeCurrent(),waves=terrainMap('_sea');
  owned.push(current,waves);
  const mat=water(clock,current,waves,reactor?0x10415a:0x087485,1);
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(240,240).rotateX(-Math.PI/2),mat);
  pond.position.set(50,-6,50);
  return pond;
}

// Bronze pictograms set into the tile under the existing circular inlays.
// One unit = 10 cm. Open linework leaves the interior free for attack tells.
const motifs = {
  rail: ['-7,4 -7,-5 -4,-8 4,-8 7,-5 7,4 -7,4','-7,0 7,0','-4,4 -8,9','4,4 8,9','0,-7 0,-1'],
  tower: ['-6,8 0,-8 6,8','-5,-1 5,-1','-7,5 7,5','-8,-7 -10,-4 -8,-2','8,-7 10,-4 8,-2'],
  canal: ['-10,-3 -5,-6 0,-3 5,-6 10,-3','-10,2 -5,-1 0,2 5,-1 10,2','-10,7 -5,4 0,7 5,4 10,7'],
  market: ['-9,-2 -6,-8 6,-8 9,-2 6,0 3,-2 0,0 -3,-2 -6,0 -9,-2','-6,1 -6,7 6,7 6,1','-3,-2 -2,-7','3,-2 2,-7'],
  leaf: ['-6,5 -6,-1 -1,-6 8,-8 6,2 1,6 -6,5','-9,9 4,-4','-1,1 -1,-3'],
  storage: ['-8,-4 0,-8 8,-4 8,4 0,8 -8,4 -8,-4 0,0 8,-4','0,0 0,8','-4,-6 4,-2 4,2'],
  reactor: ['-3,-9 -8,1 -2,1 -4,9 8,-3 1,-3 5,-9 -3,-9'],
  valve: ['0,-9 8,-5 8,5 0,9 -8,5 -8,-5 0,-9','-8,-5 0,0 8,-5','0,0 0,9'],
  pipes: ['-10,-6 2,-6 6,-2 6,9','-10,-1 -2,-1 1,2 1,9','-7,-9 -7,2','-2,6 9,6'],
  clock: ['-4,-8 4,-8 8,-4 8,4 4,8 -4,8 -8,4 -8,-4 -4,-8','0,-6 0,0 5,3'],
  rest: ['-3,-8 3,-8 3,-3 8,-3 8,3 3,3 3,8 -3,8 -3,3 -8,3 -8,-3 -3,-3 -3,-8'],
  claw: ['-9,6 -7,-3 -3,-7 -9,6','-2,9 0,-5 4,-9 -2,9','4,7 6,-2 10,-6 4,7'],
};
const signs = {
  '1-1': {start:'rail',plaza:'rail',shop:'market',underpass:'rail',loot:'storage',canal:'canal',secret:'canal',tower:'tower',nest:'claw'},
  '1-2': {start:'reactor',street:'reactor',market:'market',rooftop:'leaf',westplant:'valve',pipes:'pipes',vault:'storage',valve2:'valve',cooling:'canal',secret:'clock',rest:'rest',boss:'claw'},
};

// One draw for the inlaid tracks, hazard chevrons and reflected light at doorways.
function brasswork(map) {
  const points=[], colors=[];
  const bronze=0xc59455, gilt=0xffd580, frost=0x8bffff, dark=0x142c38;
  function quad(x,z,w,d,angle,color,y=.022) {
    const co=Math.cos(angle), si=Math.sin(angle), tint=new THREE.Color(color);
    for (const i of [0,1,2,0,2,3]) {
      const a=(i===1||i===2 ? .5:-.5)*w, b=(i>=2 ? .5:-.5)*d;
      points.push(x+co*a-si*b,y,z+si*a+co*b);colors.push(tint.r,tint.g,tint.b);
    }
  }
  for (const r of map.rooms) {
    const warm=hotRooms.has(r.id);
    const light=warm ? gilt : frost;
    const emblem = motifs[signs[map.stage][r.id]];
    const unit=Math.min(.14,r.w/100,r.h/100);
    if (map.stage!=='1-2') for(const path of emblem) {
      const pts=path.split(' ').map(pair=>pair.split(',').map(Number));
      for(let j=1;j<pts.length;j++){
        const [a,b]=pts[j-1], [c,d]=pts[j];
        const x=r.cx+unit*(a+c)/2,z=r.cz-.93+unit*(b+d)/2;
        const len=unit*Math.hypot(a-c,b-d),angle=Math.atan2(d-b,c-a);
        quad(x,z,len+.08,.16,angle,dark,.037);
        quad(x,z,len+.04,.085,angle,bronze,.041);
        quad(x,z-.02,len,.033,angle,gilt,.045);
      }
    }
    // Expansion joints, staggered gold hazard bands and inset corner lamps.
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      const x=r.cx+sx*(r.w/2-.73), z=r.cz+sz*(r.h/2-.73);
      for (let i=0;i<2;i++){
        const angle=i*Math.PI/2, len=(i?r.h:r.w)*.27;
        const strip=(u,v,w,h,c,turn=0,y=.026)=>quad(x-sx*(i?v:u),z-sz*(i?u:v),w,h,angle+turn,c,y);
        strip(len/2,0,len,.34,dark);
        strip(len/2,.16,len,.046,bronze,0,.03);
        strip(len*.24,0,len*.39,.09,light,0,.033);
        for(let k=.5*len;k<len-.18;k+=.32) strip(k,0,.13,.24,bronze,.44*sx*sz,.034);
        strip(.74,.61,.9,.067,gilt);strip(1.42,.61,.23,.067,bronze);
      }
      quad(x-sx*.44,z-sz*.44,.54,.088,-sx*sz*Math.PI/4,gilt);
    }
    // Twin insulated return lines run to the turbine, not through its centre.
    if (map.stage==='1-2' && r.h>1.5*r.w) {
      const hub=.26*r.w, length=r.h*.5-hub-.5;
      for(const end of [-1,1]) for(const side of [-1,1]){
        const x=r.cx+side*.26, z=r.cz+end*(hub+length*.5);
        quad(x,z,.26,length,0,dark,.025);
        quad(x,z,.15,length,0,bronze,.03);
        quad(x,z,.069,length,0,frost,.034);
        for(let t=.1;t<length;t+=1.42) {
          quad(x,r.cz+end*(hub+t),.38,.16,0,dark,.036);
          quad(x,r.cz+end*(hub+t),.32,.08,0,gilt,.04);
        }
      }
    }
    // Pair of recessed transit rails; broken sections keep the floor legible.
    const across=['shop','market','underpass','westplant','valve2','canal','cooling'].includes(r.id);
    const half=(across?r.w:r.h)*.5;
    const off=Math.min(4.35,(across?r.h:r.w)*.29);
    for (const sign of [-1,1]) {
      const strip=(along,side,l,d,c,y=.028)=>quad(r.cx+(across?along:side*sign),r.cz+(across?side*sign:along),l,d,across?0:Math.PI/2,c,y);
      for(let end of [-1,1]) {
        const len=half*.69, pos=end*(half-.56-len*.5);
        strip(pos,off,len,.18,dark);strip(pos,off+.1,len,.043,bronze,.031);
        for(let k=0;k<len-.6;k+=1.25) strip(pos+end*(len*.5-k-.38),off,.58,.05,light,.033);
      }
    }
  }
  for (const d of map.doors) {
    const a=['N','S'].includes(d.side)?0:Math.PI/2;
    const u=Math.cos(a), v=Math.sin(a);
    for(const k of [-1,1]) {
      quad(d.x+k*u*1.21,d.z+k*v*1.21,.3,1.88,a,dark);
      for(let i=-2;i<=2;i++) quad(d.x+u*1.21*k-v*.36*i,d.z+v*1.21*k+u*.36*i,.21,.13,a,gilt,.039);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
}

function beacons(map, clock, lamps) {
  const points=[],colors=[],sizes=[],phases=[];
  function place(x,y,z,c,s) {
    points.push(x,y,z);colors.push(...new THREE.Color(c).toArray());sizes.push(s);phases.push(x*2.8+z);
  }
  for(const {x,z} of lamps) {
    place(x,.43,z,0xff983b,2.87);
    place(x,.43,z,0xffecab,1.27);
    for(let i=0;i<6;i++) place(x+.23*Math.cos(i*4.),.38+i*.21,z+.11*i,0xffb036,.11+i*.018);
  }
  // Exhaust only at the hot service bays. The depth test hides it behind the
  // front of the deck. Shader time freezes with the reduce-motion preference.
  if (map.stage==='1-2') for (const r of map.rooms) {
    if (!hotRooms.has(r.id) && r.id!=='cooling') continue;
    for (const sign of [-1,1]) for (let i=0;i<6;i++)
      place(r.cx+sign*r.w*.35,.35+i*.14,r.z0-.64,0xb4ddeb,3.1+i*.21);
  }
  for(const d of map.doors) for(const sign of [-1,1]){
    const horizontal=['N','S'].includes(d.side);
    place(d.x+(horizontal?1.98*sign:0),1.34,d.z+(horizontal?0:1.98*sign),hotRooms.has(d.room)?0xffb448:0x51faff,2.08);
  }
  for(const r of map.rooms) {
    const count=wetRooms.has(r.id)?9:14;
    for(let i=0;i<count;i++){
      const x=r.x0+.35+(i*.618%1)*(r.w-.7), z=r.z0+.5+(i*.353%1)*(r.h-1);
      place(x,.3+i%5*.48,z,hotRooms.has(r.id)?0xffab46:0x95fbff,.15+i%3*.07);
    }
  }
  const geo=new THREE.BufferGeometry();
  for(const [k,arr,d] of [['position',points,3],['tint',colors,3],['size',sizes,1],['phase',phases,1]])
    geo.setAttribute(k,new THREE.Float32BufferAttribute(arr,d));
  return new THREE.Points(geo,new THREE.ShaderMaterial({
    uniforms:{time:clock},...SCREEN,
    vertexShader:`attribute float size,phase;attribute vec3 tint;varying vec3 vTint;varying float steam;uniform float time;
      void main(){
        vec3 p=position;
        if(size<1.){p.y+=sin(time*1.5+phase)*.45;p.x+=.35*cos(time+phase);}
        steam=0.;
        if(size>3.){
          float cycle=fract(time*.38+size*1.77+phase*.025);
          p.y+=cycle*2.55;p.x+=sin(phase+cycle*2.)*cycle*.52;
          steam=.03+.34*sin(cycle*3.14159);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv; gl_PointSize=size*740./max(.5,-mv.z);
        vTint=tint*(.78+.19*sin(time*2.+phase));
      }`,
    fragmentShader:`varying vec3 vTint;varying float steam;
      void main(){vec2 p=gl_PointCoord-.5;float r=length(p);
      float alpha=steam>0.?steam*exp(-r*r*19.):exp(-r*9.)*.91+exp(-abs(p.y)*98.-abs(p.x)*9.)*.8;
      alpha=min(1.,alpha); gl_FragColor=vec4(vTint*alpha,alpha);}`,
  }));
}

// Scattered concrete chips stay at the margins, well below ankle height.
// The single batch has no collision or shadow pass and no per-frame randomisation.
function fragments(map,lamps) {
  const p=[],colors=[], seed=new THREE.IcosahedronGeometry(1,0);
  const attr=seed.getAttribute('position'),v=new THREE.Vector3();
  // Bronze collars, finned housings and bright lenses share the debris batch.
  for(const {x,z} of lamps) for(const [y,r,h,color] of [
    [.11,.44,.22,0x212126],[.26,.32,.10,0xa65b26],[.41,.23,.18,0xffcc63],
    [.55,.28,.06,0x673e26],[.60,.17,.05,0xffe795],
  ]){
    const geo=new THREE.CylinderGeometry(r*.88,r,h,8).toNonIndexed();
    const a=geo.attributes.position, tint=new THREE.Color(color);
    for(let j=0;j<a.count;j++){
      p.push(x+a.getX(j),y+a.getY(j),z+a.getZ(j));
      const k=.84+.16*geo.attributes.normal.getY(j);
      colors.push(k*tint.r,k*tint.g,k*tint.b);
    }
    geo.dispose();
  }
  let state=117;
  const rand=()=> (state=state*16807%2147483647)/2147483647;
  const palette=['#728599','#344754','#977754','#253440','#b6b7ad'].map(s=>new THREE.Color(s));
  for(const r of map.rooms) {
    for(let i=0;i<Math.ceil((r.w+r.h)/5);i++) {
      const wall=i%4, a=.1+rand()*.8;
      const x=wall<2 ? r.x0+a*r.w : wall===2 ? r.x0+.7 : r.x1-.7;
      const z=wall>1 ? r.z0+a*r.h : wall===0 ? r.z0+.7 : r.z1-.7;
      if(map.doors.some(d=>Math.hypot(d.x-x,d.z-z)<3.3))continue;
      for(let j=0;j<12;j++) {
        const size=(j===0 ? .26 : .03+.13*rand()), radius=j===0?0:rand()*1.32;
        const sx=x+(rand()-.5)*radius*1.8, sz=z+(rand()-.5)*radius*1.8;
        const angle=rand()*Math.PI, tint=palette[Math.floor(rand()*palette.length)];
        for(let k=0;k<attr.count;k++) {
          v.fromBufferAttribute(attr,k);
          v.x+=v.y*.21;
          const value=.38+Math.max(0,.62*v.y-.28*v.x+.3*v.z);
          p.push(sx+size*(v.x*Math.cos(angle)-v.z*Math.sin(angle)),.02+size*.74*v.y,sz+size*(v.z*Math.cos(angle)+v.x*Math.sin(angle)));
          colors.push(value*tint.r,value*tint.g,value*tint.b);
        }
      }
    }
  }
  seed.dispose();
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true}));
}

// The gameplay lock and its original collision volume belong to Stage.
// Gate leaves and jambs share geometry and the district's existing finishes.
export function installShutters(stage,root,keep) {
  const hall=stage.map.byId.tidehall, temple=stage.id==='2-2';
  const hull=temple?'stone':stage.id==='2-1'?'timber':'iron';
  const lens=stage.id==='1-2'?0xff9050:temple?0x75ffe7:0x96eaff;
  const metal=keep(new THREE.MeshStandardMaterial());
  const enamel=keep(new THREE.MeshBasicMaterial({color:lens}));
  const core=keep(new THREE.MeshBasicMaterial({color:0xffde78}));
  const parts={};
  // Build one indexed batch per moving part and finish, then instance by doorway.
  const add=(role,geo,x,y,z)=>{(parts[role]??=[]).push(geo.translate(x,y,z));};
  const beam=(role,x,y,z,w,h,d)=>add(role,new THREE.BoxGeometry(w,h,d),x,y,z);
  const disk=(role,x,y,z,r,h,n=12)=>add(role,new THREE.CylinderGeometry(r,r*1.04,h,n),x,y,z);
  function batch(node,key,role,material=metal) {
    const pieces=parts[key], geo=keep(mergeGeometries(pieces));
    for(const p of pieces)p.dispose();
    const m=new THREE.Mesh(geo,material);
    m.userData.finish=role;
    node.add(m);
  }
  // Bronze collars, caps and a narrow luminous groove remain after opening.
  const jambs=new THREE.Group(), leaf=new THREE.Group();
  for(const sign of [-1,1]) {
    const x=sign*1.59;
    disk('post',x,.85,0,.27,1.85,8);
    for(const y of [.17,1.22,1.64])disk('bands',x,y,0,.34,.14,8);
    disk('inlay',x,1.79,0,.17,.07,8);
    for(const side of [-1,1])beam('inlay',x,.73,.265*side,.067,.78,.05);
    for(const y of [.19,.98,1.28])beam('trim',0,y,sign*.20,2.98,.095,.095);
    for(let j=0;j<3;j++) {
      const u=sign*(.245+j*.46);
      beam('slats',u,.62,0,.408,1.18,.33);
      beam('trim',u,1.23,0,.40,.11,.37);
    }
    // Raised braces and the luminous seams run in world units, not stretched UVs.
    for(const side of [-1,1])add('trim',new THREE.BoxGeometry(1.18,.09,.09).rotateZ(sign*.45),sign*.74,.57,side*.22);
    beam('line',sign*.94,1.30,0,.77,.038,.06);
  }
  disk('trim',0,1.23,0,.56,.23);
  disk('slats',0,1.365,0,.48,.08);
  add('line',new THREE.TorusGeometry(.371,.032,5,24).rotateX(Math.PI/2),0,1.417,0);
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2;
    add('line',new THREE.BoxGeometry(.116,.056,.115).rotateY(Math.PI/4),.252*Math.sin(a),1.42,.252*Math.cos(a));
  }
  add('line',new THREE.CylinderGeometry(.036,.198,.21,4),0,1.525,0);
  batch(jambs,'post',hull);batch(jambs,'bands','bronze');batch(jambs,'inlay','lens',enamel);
  batch(leaf,'slats',hull);batch(leaf,'trim','bronze');batch(leaf,'line','lens',core);
  const doors=[];
  for(const l of stage.map.links) {
    const back=temple && l.b===hall.id;
    if(!l.lock && !(temple && (back || l.a===hall.id)))continue;
    const anchor=back?l.pb:l.pa, side=back?l.sideB:l.sideA;
    const angle={N:Math.PI,E:Math.PI/2,W:-Math.PI/2,S:0}[side];
    const lock=stage.box.locks.get(l.i);
    if(lock) lock.material.visible=false;
    const frame=jambs.clone(), panel=leaf.clone();
    frame.name='GateFrame_'+l.i; panel.name='GateSeal_'+l.i;
    // Place against the near edge of the lock. Unkeyed exits are sealed only in combat.
    const depth=l.lock?.at ? .22 : .29;
    frame.position.set(anchor.x+Math.sin(angle)*depth,0,anchor.z+Math.cos(angle)*depth);
    frame.rotation.y=angle;
    frame.add(panel);root.add(frame);
    doors.push({lock,panel});
  }
  function update(){
    for(const {lock,panel} of doors)panel.visible=lock?lock.visible:stage.sealed===hall.id;
  }
  update();
  return update;
}

export function installCity(stage) {
  const group=new THREE.Group(), scene=stage.roomArt, map=stage.map;
  const reactor=stage.id==='1-2', clock={value:0}, occupied=[],owned=[];
  const floor=scene.getObjectByName('EW_Walkable_Union');
  if(!floor) return;
  const {lamps,tex}=deckLights(map);
  const shadows=contactShadows(stage,group);
  const rim=new THREE.PointLight(0xffe3b1,6,4);
  group.add(rim);
  stage.g.camRig.city=stage;
  const art=terrainMap(reactor?'12_reactor':'11_station');
  owned.push(art,shadows,tex,daylight(floor,reactor,clock,tex,map,art));
  serviceTier(group,map,reactor,owned,scene);
  dressFoundations(scene,o=>{owned.push(o);return o;});
  shoreRelief(group,map,o=>{owned.push(o);return o;});
  const updateDistrict=district(group,stage,o=>{owned.push(o);return o;},clock);
  group.name='CityDepth';
  for(const item of [canal(reactor,clock,owned),brasswork(map),beacons(map,clock,lamps),fragments(map,lamps)]){
    group.add(item);owned.push(item.geometry,item.material);
  }
  const updateShutters=installShutters(stage,group,o=>{owned.push(o);return o;});
  // The original slabs underneath the frame would float over open water.
  for(const node of scene.children) if(/Broken_retaining_strata|Basalt_structural_rock|Sooted_blue_stone/.test(node.name)) node.visible=false;
  const sources=new Map();
  for(const obj of scene.children.filter(n=>n.name.startsWith('AR046__'))){
    const bounds=new THREE.Box3().setFromObject(obj);
    sources.set(obj.name.slice(7),obj);
    occupied.push({x0:bounds.min.x-.3,x1:bounds.max.x+.3,z0:bounds.min.z-.3,z1:bounds.max.z+.3});
  }
  const fit=(key,x,z,width,depth,top,turn=0)=>{
    const source=sources.get(key);
    if(!source) return;
    const o=source.clone(true);
    o.rotation.y=turn; o.scale.setScalar(1);o.position.set(0,0,0);
    const box=new THREE.Box3().setFromObject(o), center=box.getCenter(new THREE.Vector3());
    const scale=Math.min(width/(box.max.x-box.min.x),depth/(box.max.z-box.min.z));
    o.scale.setScalar(scale);
    o.position.set(x-center.x*scale,top-box.max.y*scale,z-center.z*scale);
    o.traverse(child=>{child.castShadow=false;});
    group.add(o);
  };
  for(const f of frontage(map,occupied)) {
    const source=sources.get(f.key);
    if(!source)continue;
    const w=f.x1-f.x0,d=f.z1-f.z0;
    const box=new THREE.Box3().setFromObject(source), size=box.getSize(new THREE.Vector3());
    const tall=size.z>size.x;
    const turn=source.rotation.y+(tall?Math.PI/2:0);
    const height=size.y*Math.min(w/Math.max(size.x,size.z),d/Math.min(size.x,size.z));
    fit(f.key,(f.x0+f.x1)/2,(f.z0+f.z1)/2,w,d,Math.min(3.6,height),turn);
  }
  // A lower transport / maintenance tier runs beneath the playable decks.
  for(const r of map.rooms) {

    fit(reactor?'twin_pressure_tanks':'traffic_tower',r.x0-2.3,r.cz+1,5.4,6.8,-.7);
    fit(reactor?'western_condensers':'canal_broken_bank',r.x1+2.4,r.cz,6.5,8,-.8,Math.PI/2);
  }
  scene.add(group);
  finishScenery(stage,scene,o=>{owned.push(o);return o;});
  const flags=new URLSearchParams(globalThis.location?.search);
  const updateView=flags.get('look')==='film' && flags.get('battle')==='1' ? prepareCityView(group) : null;
  return {
    updateView,
    update(dt){const hero=stage.g.party.active;rim.position.set(hero.x-.81,2.5,hero.z+.44);shadows.update();updateDistrict();updateShutters();if(!stage.g.reduceMotion)clock.value+=dt;},
    dispose(){if(stage.g.camRig.city===stage)stage.g.camRig.city=null;group.removeFromParent();for(const item of owned)item.dispose();},
  };
}
