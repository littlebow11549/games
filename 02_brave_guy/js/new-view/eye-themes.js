import {useNewMaterials} from './material-mode.js';
import {ROOM_LOOKS} from './room-looks.js?v=20261229view1';
import {YARD_LOOKS} from './yard-looks.js?v=20261229view1';
// Look of each eye-level stage. Sizes are metres; decor stands on the raised ground only,
// so nothing here can change where the hero walks. Floor marks avoid red and orange:
// those hues belong to attack warnings.
const K='shared/';
const desk={glb:K+'office-desk-bank-9ea9866c.glb',w:2.6,d:1.6,h:1.35},plant={glb:K+'office-planter-cc49d7c1.glb',w:1.7,d:.9,h:1.15},books={glb:K+'office-library-eb7db00d.glb',w:2.6,d:.7,h:2.5};
const glass={glb:K+'office-glass-partition-2fe558a9.glb',w:2.6,d:.55,h:2.3},teller={glb:K+'office-gold-teller-f6427936.glb',w:2.0,d:1.0,h:1.3},lantern={glb:K+'campus-lantern-8b3609db.glb',w:1,d:1,h:1.75};
const dormDesk={glb:K+'dorm-moon-desk-88dd7a75.glb',w:1.5,d:.95,h:1.15},yardPlanter={glb:K+'campus-planter-53b66df1.glb',w:3.2,d:2.2,h:.95};
const dir=(x,y,z)=>{const l=Math.hypot(x,y,z),v=[x/l,y/l,z/l];return {x:v[0],y:v[1],z:v[2],isVector3:true,toArray:(a=[],o=0)=>{a[o]=v[0];a[o+1]=v[1];a[o+2]=v[2];return a;}};};
const indoor=(key,sky,bounce,hazeLow,hazeHigh,haze=120)=>({sunDir:dir(-.42,.72,.55),key,sky,bounce,hazeLow,hazeHigh,haze});
const inside=[-.42,.78,.46];

export const EYE_THEMES={
  '1-0':{ // dorm at dusk: warm lamps, lilac plaster, the campus outside
    mark:{color:'#6d4f8f',trim:'#e9bd7a',size:.72,inner:1,pane:.55},
    room:{height:6.4,bay:3.6,wall:'#b79ac9',trim:'#5b4a86',accent:'#e0a75a',ceiling:'#6f5c96',lamp:'#ffd894',pattern:'plaster',view:'campus',art:'frame',bays:['window','art','lamp','window','plain'],ceilingLight:.35,wainscot:1.05},
    mood:indoor('#ffd29a','#a493d8','#c98ba0','#d8a0b0','#b9a4e0'),sunFrom:inside,kerb:'#8a6f9a',surround:{kind:'plank',color:'#7d5561',tile:4},
    lights:{background:'#3a2b52',sun:'#ffe0b4',fill:'#cbb8f2',sunIntensity:1.9,fillIntensity:1.75},decor:[{...dormDesk,every:3,sides:['W','E']},{...books,every:4,sides:['W','E'],phase:1}]},
  '1-2':{ // basketball court, golden hour
    skip:['court-painted-surface'],court:[-3.7,-28.6,27,18.1],hedge:['court-net-fence'],
    campus:['campus_kit','campus_wing','campus_clock_tower'],night:{low:'#5a3f7e',high:'#ffd9a4',amount:.45,glow:'#c25a3c'},
    mood:{sunDir:dir(-.70,.46,.55),key:'#ffcf94',sky:'#a9a4e2',bounce:'#d8937c',hazeLow:'#ffc79a',hazeHigh:'#d9b6d8',haze:170},sunFrom:[-.70,.50,.55],kerb:'#d3b48f',
    lights:{background:'#d99a80',sun:'#ffdcae',fill:'#c3bdf4',ground:'#a9705c',sunIntensity:2.3,fillIntensity:1.45},floorStyle:{saturation:.78},
    mark:{color:'#6f63ad',trim:'#fff3dc',size:.92,runner:1.6},
    margin:7,trees:22,cherry:.62,beds:['white','pink','leaf'],fence:{gate:[[0,60,5]]},buildings:[['campus_wing',null,[[-21,-68,0],[0,-70,0],[21,-68,0]]],['campus_clock_tower',null,[[0,-84,0,1.25]]],['campus_kit','bench',[[-15,3,1.57],[16,4,-1.57],[-4.6,30,1.57],[4.6,34,-1.57]]],['campus_kit','lamp',[[-5,36],[5,24],[-17,-8],[17,-7]]]]},
  '1-3':{ // assembly yard, clear morning
    skip:['office-window-wall'],hedge:['azure-arcade'],land:{view:'campusDay',lift:4.2,turn:40,veil:.35},belt:84,
    mark:{color:'#7f78b8',trim:'#fff1dc',size:.92,runner:1.5},
    campus:['campus_kit','campus_wing','campus_greenhouse'],
    mood:{sunDir:dir(.55,.66,.52),key:'#ffeec4',sky:'#aebdf0',bounce:'#cf9c8a',hazeLow:'#ffe2c4',hazeHigh:'#c6dcf6',haze:190},sunFrom:[.55,.70,.50],kerb:'#d8bfae',
    lights:{background:'#b9d2ee',sun:'#fff0d0',fill:'#c8d2fa',ground:'#b08078',sunIntensity:2.35,fillIntensity:1.45},
    margin:6,trees:18,cherry:.3,beds:['white','leaf','pink'],fence:{gate:[[0,50,5]]},buildings:[['campus_wing',null,[[-14,-52,0,1.1],[14,-52,0,1.1],[-34,-18,1.57],[-34,4,1.57],[36,-10,-1.57]]],['campus_greenhouse',null,[[34,22,0]]],['campus_kit','lamp',[[-6,34],[6,28],[-9,14]]],['campus_kit','board',[[-9.5,22,1.57]]]]},
  '1-4':{ // school gate under a violet moon
    hedge:['azure-arcade'],
    mark:{color:'#5a4a9c',trim:'#d8c8ff',size:.95,inner:1},
    campus:['campus_kit','campus_wing','campus_clock_tower'],windowGlow:1.5,night:{low:'#120c3a',high:'#6a55b4',amount:1,stars:.95,glow:'#7a3b86',moon:[-.34,.30,-1]},
    mood:{sunDir:dir(.45,.55,-.10),key:'#b9b4ff',sky:'#7f78cc',bounce:'#7a4f92',hazeLow:'#7f56a4',hazeHigh:'#4a45a0',haze:130},sunFrom:[.42,.80,.30],kerb:'#8f86b6',
    lights:{background:'#2a2260',sun:'#d8d2ff',fill:'#a9a0f0',ground:'#6a4a8a',sunIntensity:2.0,fillIntensity:1.75},lampPower:1.5,hills:4,
    margin:5,trees:14,cherry:.25,beds:['leaf','pink','leaf'],fence:{gate:[[1,28,5]]},buildings:[['campus_wing',null,[[-18,-36,0],[20,-36,0]]],['campus_clock_tower',null,[[1,-46,0,1.1]]]],decor:[{...lantern,every:3,sides:['W','E'],off:1.2,gap:2}]},
  '2-1':{ // black forest: moonlight on slate, teal depth, violet flowers
    pond:12,mark:{color:'#4d5fa6',trim:'#a9d2ff',size:.85,inner:1,glow:.28},
    campus:[],night:{low:'#050c22',high:'#26426e',amount:1,stars:1,glow:'#1c5560',moon:[-.26,.30,-1]},floor:{map:'../forest-volume/moon-slate.webp',tile:4.6,roughness:.85,saturation:.8},
    mood:{sunDir:dir(-.40,.70,.30),key:'#a9c8ff',sky:'#5a78b8',bounce:'#4a4a86',hazeLow:'#2f6272',hazeHigh:'#24396e',haze:78},sunFrom:[-.40,.80,.42],kerb:'#66789a',
    lights:{background:'#152746',sun:'#cfe0ff',fill:'#8fa8e6',ground:'#3f4f6e',sunIntensity:2.7,fillIntensity:2.5,practicals:[{x:-5.2,y:2.2,z:-41,color:'#c79bff',intensity:26,reach:12},{x:26.2,y:1.2,z:-23.7,color:'#ff9ad0',intensity:16,reach:7}]},floorStyle:{saturation:.75,tint:'#d8e2ff'},
    margin:9,trees:120,treeRoom:1.5,treeGap:1.5,treeSize:1.05,cherry:.0,hills:9,beds:['leaf','pink','leaf'],bedGap:1.3,tufts:1700,props:[
      {id:'arch-west',glb:'night-tripo/arch.glb',x:-5.2,z:-43.65,w:4.21,d:1.22,h:4.4,yaw:-.06,collisionPolicy:'visual-only'},{id:'arch-east',glb:'night-tripo/arch.glb',x:5.9,z:-44.35,w:4.19,d:1.25,h:4.45,yaw:.10,collisionPolicy:'visual-only'}],
    decor:[],islands:[{glb:'night-tripo/rock.glb',w:4.2,d:2.2,h:2.0,min:3.2}]},
  '2-2':{ // night village: lit windows, violet sky
    mark:{color:'#7a4f86',trim:'#ffb98a',size:.85},
    skip:['ruin_gate_open_overhead'],
    campus:['campus_kit','campus_wing'],windowGlow:2.2,night:{low:'#0f0a30',high:'#5a3a80',amount:1,stars:.95,glow:'#a3482f',moon:[-.36,.32,-1]},
    mood:{sunDir:dir(-.45,.62,.42),key:'#d6b4e8',sky:'#7a68b8',bounce:'#a35a5c',hazeLow:'#9a4f6c',hazeHigh:'#4d3a86',haze:120},sunFrom:[-.45,.78,.42],kerb:'#8d7a9e',
    lights:{background:'#2c1b4a',sun:'#ecd0f0',fill:'#a994e2',ground:'#8a5058',sunIntensity:2.0,fillIntensity:1.75},lampPower:1.4,hills:7,
    margin:5,trees:18,cherry:.2,beds:['leaf','pink','leaf'],fence:{gate:[[0,46,6]]},buildings:[['campus_wing',null,[[-32,-30,.9],[30,-36,-.7],[-33,16,1.57],[34,14,-1.57],[-6,-50,0],[14,-51,.1],[30,36,-1.9]]],['campus_kit','lamp',[[-7,30],[7,22],[-15,-14]]]]},
  '3-0':{ // late office, city lights
    skip:['north_city_glass'],
    mark:{color:'#4a5a96',trim:'#e0a65a',size:.78},
    room:{height:6.4,bay:3.6,wall:'#6d7fb4',trim:'#33406e',accent:'#d99a4e',ceiling:'#3f4a7a',lamp:'#ffe0a8',pattern:'panel',view:'night',art:'chart',bays:['window','art','window','lamp'],ceilingLight:.75},
    mood:indoor('#ffdca6','#8f9fe0','#9a7a9a','#7f86c4','#8c9ce4'),sunFrom:inside,kerb:'#6b7196',surround:{kind:'carpet',color:'#3f4c7c',accent:'#8fa2e6',tile:3},
    lights:{background:'#27305a',sun:'#ffe9c8',fill:'#bccaff',sunIntensity:1.8,fillIntensity:1.75},decor:[{...plant,every:4},{...books,every:4,phase:2,sides:['W','E']}]},
  '3-1':{ // lobby, morning light through tall windows
    mark:{color:'#4a6590',trim:'#e6bb62',size:.80,runner:1.7,inner:1,pane:.40,paneTone:'#ffe9bd'},
    room:{height:7.2,bay:5.2,wall:'#e3d5bf',trim:'#8d7560',accent:'#d9a441',ceiling:'#cbbba6',lamp:'#fff2cf',pattern:'stone',view:'street',art:'frame',bays:['window','lamp','window','art'],ceilingLight:.8,sill:.8},
    mood:indoor('#fff0cf','#c3cdf0','#d9b592','#f4dfc2','#dfe6f6',150),sunFrom:inside,kerb:'#b59a78',surround:{kind:'stone',color:'#9c8470',tile:4.4},
    lights:{background:'#d9cdb8',sun:'#fff1d2',fill:'#d4def4',ground:'#b39878',sunIntensity:2.0,fillIntensity:1.55},decor:[{...plant,every:2,gap:1.2},{...teller,every:5,phase:1,sides:['W','E']}]},
  '3-2':{ // open office at sunset
    hedge:['purple-window'],
    skip:['north-windows'],
    mark:{color:'#b07f9c',trim:'#ffe2c4',size:.95,runner:1.5,pane:.45,paneTone:'#ffb98a'},
    room:{height:6.8,bay:4.4,wall:'#e6c9cc',trim:'#7a5f86',accent:'#ef8f5a',ceiling:'#bfa3b4',lamp:'#fff0d0',pattern:'plaster',view:'dusk',art:'chart',bays:['window','window','art','lamp'],ceilingLight:.8},
    mood:indoor('#ffdcb0','#b9aee6','#e09c94','#f3c0b0','#d8c0ea',140),sunFrom:inside,kerb:'#a58299',surround:{kind:'carpet',color:'#8a7096',accent:'#f0b0a0',tile:3},
    lights:{background:'#cfa6b0',sun:'#ffe2c0',fill:'#d3c8f6',ground:'#a07a88',sunIntensity:2.0,fillIntensity:1.6},floorStyle:{base:'#c9b2bb',baseMix:.25},decor:[{...desk,every:2,gap:.7},{...plant,every:3,phase:1}],islands:[{...desk,min:1.5},{...plant,min:.7}]},
  '3-3':{ // meeting room, blue acoustic walls
    mark:{color:'#3f5cb0',trim:'#ffcf82',size:.95,inner:1},
    room:{height:6.6,bay:3.8,wall:'#5f7fc8',trim:'#2d3f7a',accent:'#f0a94e',ceiling:'#4a5c9c',lamp:'#e9f1ff',pattern:'slat',view:'night',art:'chart',bays:['window','plain','art','lamp'],ceilingLight:.85},
    mood:indoor('#eef0ff','#93a6ee','#8c7fb8','#7f97de','#93a8f0'),sunFrom:inside,kerb:'#6f7fb6',surround:{kind:'carpet',color:'#36488a',accent:'#8fb0ff',tile:3},
    lights:{background:'#2b3b78',sun:'#f2f3ff',fill:'#b4c6ff',sunIntensity:1.95,fillIntensity:1.8},floorStyle:{base:'#6f8fd0',baseMix:.3},decor:[{...glass,every:4,sides:['W','E']},{...plant,every:3,phase:1}],islands:[{glb:'3-3/3-3-tripo-meeting-table-candidate.glb',w:1.5,d:3.2,h:1.35,min:2},{...plant,min:.7}]},
  '3-4':{ // call centre: teal walls buried in notes
    mark:{color:'#2b5a7c',trim:'#ffdf9a',size:.62,pane:.35,paneTone:'#ffc78a'},
    room:{height:6.5,bay:3.6,wall:'#4f9a98',trim:'#25565e',accent:'#ff8a6a',ceiling:'#3a6f74',lamp:'#f2ffe6',pattern:'panel',view:'dusk',art:'notes',bays:['art','art','window','lamp'],ceilingLight:.8},
    mood:indoor('#fff0c8','#8fc6d6','#9a8a96','#7fb8b4','#a4c8e4'),sunFrom:inside,kerb:'#6f9a98',surround:{kind:'carpet',color:'#2f656c',accent:'#9fe6d0',tile:3},
    lights:{background:'#245058',sun:'#fff2d4',fill:'#b4e0ea',sunIntensity:1.95,fillIntensity:1.75},floorStyle:{base:'#5f9a9a',baseMix:.3},decor:[{...desk,every:1,gap:.6,sides:['W','E']},{...plant,every:3,sides:['N','S']}]},
  '3-5':{ // rooftop office, blazing sunset
    skip:['sunset-window-wall','west-terrace-curtain-track'],
    mark:{color:'#2c5c5a',trim:'#f2c25a',size:.95,inner:1,pane:.9,paneTone:'#ff9a4e'},
    room:{height:8.2,bay:5.0,wall:'#8a4a3c',trim:'#54291f',accent:'#f0b94a',ceiling:'#6a3a30',lamp:'#ffe2a0',pattern:'panel',view:'sunset',art:'shelf',bays:['window','shelf','window','lamp'],ceilingLight:.4,sill:.6},
    mood:indoor('#ffc27a','#b48ac0','#d9724e','#f2965c','#d98a9a',130),sunFrom:[-.35,.70,-.35],kerb:'#c08a4a',surround:{kind:'plank',color:'#6b3428',tile:4},
    lights:{background:'#7a3c3a',sun:'#ffd49a',fill:'#e0b4d4',ground:'#9a5240',sunIntensity:2.3,fillIntensity:1.5},decor:[{...plant,every:3},{...books,every:4,phase:1}],islands:[{...books,w:3,d:1,h:2.0,min:3},{...teller,min:2.2}]},
  '3-6':{ // treasury: jade stone and brass
    hedge:['emerald-window'],
    skip:['vault-wall'],
    mark:{color:'#2f7a62',trim:'#efc650',size:.88,runner:1.5,inner:1,pane:.30,paneTone:'#fff0b8'},
    room:{height:7.4,bay:4.8,wall:'#6fae93',trim:'#2c5a4c',accent:'#e8b83e',ceiling:'#4a7a68',lamp:'#ffedb0',pattern:'stone',view:'day',art:'frame',bays:['lamp','window','banner','window'],ceilingLight:.7,sill:1.6},
    mood:indoor('#ffeab4','#a6d0c4','#a8a06e','#a9cfa8','#b8dcd0',140),sunFrom:inside,kerb:'#d0a63e',surround:{kind:'stone',color:'#3f7a66',tile:4.4},
    lights:{background:'#3d6f5e',sun:'#fff0c4',fill:'#bfe6d6',ground:'#7a8a5a',sunIntensity:2.0,fillIntensity:1.65},decor:[{...teller,every:2,gap:1,sides:['W','E']},{...plant,every:2,gap:1.5,sides:['N','S']}],islands:[{...books,w:3.2,d:1.2,h:2.1,min:3}]},
  '3-7':{ // cross-department floor: frosted glass, cold daylight
    skip:['north-glass-rear-wall'],
    mark:{color:'#3f7fa0',trim:'#f4fbff',size:.80,runner:1.9,pane:.35,paneTone:'#ffffff'},
    room:{height:6.9,bay:4.8,wall:'#a9cfdc',trim:'#4a7488',accent:'#ff7a5c',ceiling:'#8fb2c4',lamp:'#f4fdff',pattern:'plaster',view:'day',art:'chart',bays:['window','window','art','lamp'],ceilingLight:.9,sill:.7},
    mood:indoor('#f6fbff','#b2cdf0','#b0a4b4','#cfe4ee','#d2e2f6',150),sunFrom:inside,kerb:'#8fb0bf',surround:{kind:'carpet',color:'#4f7388',accent:'#c4ecff',tile:3.2},
    lights:{background:'#a8c8d6',sun:'#ffffff',fill:'#cfe4fa',ground:'#8a94a4',sunIntensity:2.0,fillIntensity:1.6},floorStyle:{base:'#8ea6b6',baseMix:.35},decor:[{...desk,every:2,gap:.8,sides:['W','E']},{...glass,every:3,phase:1,gap:1.2,sides:['W','E']},{...plant,every:3}]},
  '4-1':{ // chairman's hall: obsidian split by green light
    mark:{color:'#173a36',trim:'#58ffae',size:.82,inner:1,glow:.55},
    room:{height:8.6,bay:5.4,wall:'#2f4a4c',trim:'#16282c',accent:'#4ef0a0',ceiling:'#1c3034',lamp:'#b8ffd8',pattern:'crack',view:'rift',art:'frame',bays:['window','plain','lamp','plain'],ceilingLight:.35,sill:.4,wainscot:1.3},
    mood:indoor('#d6ffe6','#78b4b0','#3f8a70','#2f7a62','#4a8a92',95),sunFrom:[-.35,.82,.36],kerb:'#3f7a68',surround:{kind:'stone',color:'#22383c',tile:4.8},modelLift:'#1c2a28',
    lights:{background:'#12322c',sun:'#eafff4',fill:'#9fd8cc',ground:'#2f6a58',sunIntensity:2.2,fillIntensity:1.7},floorStyle:{base:'#4f6a6c',baseMix:.45},decor:[{glb:'4-1/finale-crystal-rib.glb',w:2.4,d:1.6,h:3.6,every:2,gap:1.4}]},
};
export const EYE_STAGES=Object.keys(EYE_THEMES);

// AR-075 light sample (?light=new): the approved entry targets for three stages. Colours only, no layout change.
const LIGHT={
  '1-2':{night:{low:'#7a4668',high:'#f0a06c',amount:1,stars:0,glow:'#6a2c10',top:'#6a60ac',topMix:1,topAt:19,moon:[.03,.085,-1],disc:'#ffbe58',halo:.62},
    mood:{key:'#ffc27a',sky:'#7f78c4',bounce:'#b07c86',hazeLow:'#f0a070',hazeHigh:'#b088c0',haze:150},
    lights:{sun:'#ffc486',fill:'#988fd8',ground:'#7c5a70',sunIntensity:3.0,fillIntensity:.95},pools:{color:'#ffc878',power:.30,reach:2.8}},
  '2-2':{night:{low:'#050a20',high:'#22306a',amount:1,stars:1,glow:'#161c4c',top:'#060f30',topMix:.9,moon:[-.36,.32,-1],halo:.2},
    mood:{key:'#a2b0e6',sky:'#3a458c',bounce:'#4a4270',hazeLow:'#1c2450',hazeHigh:'#141f50',haze:150},
    lights:{background:'#0c1434',sun:'#d2d6ff',fill:'#7076c0',ground:'#4a406c',sunIntensity:1.45,fillIntensity:1.15},lampPower:.5,lampTone:'#ffd88a',windowGlow:4,
    pools:{color:'#ffd068',power:.36,reach:3.8}},
  '3-6':{lift:{vault:'#d8a044',teller:'#1c160a'},mark:{color:'#1c6a5a',trim:'#e0ac3c',paneTone:'#ffe2a0',pane:.36},
    room:{wall:'#2c564c',trim:'#1c3a35',accent:'#e6b54e',ceiling:'#1c2a30',ceilingLight:.42,lamp:'#ffdc94',view:'dusk'},
    mood:{key:'#fff0cc',sky:'#5f8a8c',bounce:'#7c6c50',hazeLow:'#41504a',hazeHigh:'#2c4448',haze:170},kerb:'#c79a42',surround:{kind:'stone',color:'#234a42',tile:4.4},
    floorStyle:{base:'#7d6e62',baseMix:.62,saturation:.55},
    lights:{background:'#16292a',sun:'#fff0d2',fill:'#94a8b8',ground:'#4c4c4a',sunIntensity:1.5,fillIntensity:.95},pools:{color:'#ffc45a',power:.75,reach:4.6,vault:true}},
};
if(typeof location!=='undefined'&&(new URLSearchParams(location.search).get('light')==='new'||useNewMaterials(location.search)))for(const [id,over] of Object.entries(LIGHT)){
  const t=EYE_THEMES[id];for(const [k,v] of Object.entries(over))t[k]=v&&typeof v==='object'&&!Array.isArray(v)&&t[k]?{...t[k],...v}:v;
}

// AR-072 vault room: the first delivered sheets, one stage only. Default; ?tex=old shows the previous room.
const TEXTURES={
  '3-6':{textures:{wall:'brave_guy_eyetex_wall_3-6_v2.webp',floor:'brave_guy_eyetex_floor_3-6_v2.webp',brass:'brave_guy_eyetex_mat_brass_v2.webp',wallGain:.85,brassGain:.25,vault:{steel:'#237a59',gold:1.12,lift:.12},room:{art:'lockers',bays:['lamp','lockers','banner','lockers']}},floorStyle:{tile:5,base:'#857a6c',baseMix:.5,saturation:.8}},
};
if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('tex')!=='old')for(const [id,over] of Object.entries(TEXTURES))Object.assign(EYE_THEMES[id],over);

// AR-071 props, built from the approved sheets. ?props=old goes back.
const PROPS={
  '2-2':{swap:{'village-purple-house':'eye-props/village-house.glb','2-2-tripo-stone-well':'eye-props/village-well.glb','village-market-tent':'eye-props/village-stall.glb'},porch:{from:[-24.18,-6.89],to:[-23.35,2.5,-2.3]}},
  '1-2':{swap:{'court-blue-bleacher':'eye-props/stone-bleachers.glb','1-2-tripo-hoop':'eye-props/court-hoop.glb'}},
  // The desk faces the hall from the west wall, so it is turned; the space it fills stays the same.
  '3-1':{swap:{'time-clock':'eye-props/lobby-clock.glb',concierge:{glb:'eye-props/lobby-desk.glb',w:3.2,d:1.35,yaw:Math.PI/2}}},
};
if(typeof location==='undefined'||new URLSearchParams(location.search).get('props')!=='old')for(const [id,over] of Object.entries(PROPS))Object.assign(EYE_THEMES[id],over);
// Second set, released 2026-12-28 as well. Built from the table above, so it is applied after it.
// Balcony rails and loose window frames make no sense indoors; flowers stand there instead.
const PLANTER={glb:plant.glb,h:1.15};
const MORE_PROPS={
  '2-1':{props:[
      ...EYE_THEMES['2-1'].props.map(p=>({...p,glb:'eye-props/forest-arch.glb'})),
      {id:'ancient-tree-south',glb:'eye-props/ancient-tree.glb',x:-5.2,z:10.7,w:3.9,d:3.9,h:7,yaw:.25,crown:true,collisionPolicy:'visual-only'},
      {id:'ancient-tree-north',glb:'eye-props/ancient-tree.glb',x:-2.6,z:-26.6,w:4.2,d:4.2,h:7.6,yaw:-.2,crown:true,collisionPolicy:'visual-only'}],
    islands:['a','b','c'].map(k=>({glb:`eye-props/forest-rock-${k}.glb`,w:4.2,d:2.2,h:2,min:3.2}))},
  '1-3':{swap:{'1-3-tripo-dais':'eye-props/assembly-stage.glb'}},
  '1-4':{swap:{'1-4-tripo-mirror':'eye-props/gate-mirror.glb'}},
  '1-0':{skip:['dorm-rail'],swap:{'cloud-bed':'eye-props/dorm-bed.glb','west-window':{glb:'eye-props/bookcase.glb',z:-9.15,d:.62}}},
  // The counter stands against the east wall and the south lift looks back into the room, so both are turned.
  '3-0':{swap:{south_elevator_facade:{glb:'eye-props/elevator.glb',yaw:Math.PI},'camera-set-0-2':PLANTER}},
  '3-2':{swap:{'pantry-counter':{glb:'eye-props/kitchenette.glb',w:3.1,d:1.1,yaw:-Math.PI/2}}},
  '3-3':{swap:{'3-3-tripo-meeting-table':'eye-props/meeting-table.glb','office-projector-wall':'eye-props/projection-screen.glb'},
    islands:EYE_THEMES['3-3'].islands.map(o=>/meeting-table/.test(o.glb)?{...o,glb:'eye-props/meeting-table.glb'}:o)},
  '3-4':{swap:{'transition-left':PLANTER,'message-wall':'eye-props/message-wall.glb','office-terrace-rail':PLANTER}},
  '3-5':{skip:[...EYE_THEMES['3-5'].skip,'terrace-rail'],swap:{'executive-desk-perch':'eye-props/executive-desk.glb'}},
  '3-7':{swap:{'frosted-bay':'eye-props/frosted-bay.glb','north-alcove-divider-W':'eye-props/frosted-bay.glb','north-alcove-divider-E':'eye-props/frosted-bay.glb'}},
  '4-1':{swap:{'crystal-rib':'eye-props/crystal-ribs.glb','finale-obsidian-throne':'eye-props/obsidian-throne.glb'},decor:EYE_THEMES['4-1'].decor.map(d=>/crystal-rib/.test(d.glb)?{...d,glb:'eye-props/crystal-ribs.glb',h:3.2}:d)},
  // Two lifts side by side: one door five metres wide read as a garage.
  '3-1':{swap:{elevator:{glb:'eye-props/elevator.glb',unit:[2.7,.5],h:3.7},'office-terrace-rail':PLANTER},decor:EYE_THEMES['3-1'].decor.map(d=>/gold-teller/.test(d.glb)?{...d,glb:'eye-props/lobby-desk.glb',w:2.6,d:1.1,h:1}:d)},
};
// Desks and bookcases are shared by many stages: fixed ones are swapped, those lined up along the walls change model.
const DESK={glb:'eye-props/office-desk.glb',unit:[2.6,1.6]},CASE='eye-props/bookcase.glb',COUNTER={glb:'eye-props/lobby-desk.glb',unit:[2.6,1.1],h:1.1},BAY={glb:'eye-props/frosted-bay.glb',unit:[2.1,1.3],h:1.75};
for(const [id,t] of Object.entries(EYE_THEMES)){
  const over=MORE_PROPS[id]??={},swap={...(PROPS[id]?.swap||{}),...(over.swap||{})},line=list=>list?.map(d=>/office-desk-bank/.test(d.glb)?{...d,glb:DESK.glb}:/office-library|glass-partition/.test(d.glb)?{...d,glb:CASE}:/gold-teller/.test(d.glb)&&id!=='3-6'?{...d,glb:COUNTER.glb,w:d.min?d.w:2.6,d:1.1,h:1.1}:d);
  if(/^3-/.test(id))swap['office-desk-bank']=DESK;
  if(/^3-[1-7]/.test(id))swap['office-library']={glb:CASE,unit:[2.6,.75],deep:.95};
  if(/^3-[1-57]/.test(id)){swap['office-gold-teller']=COUNTER;swap['office-glass-partition']=BAY;}
  Object.assign(over,{swap},(over.decor||t.decor)&&{decor:line(over.decor||t.decor)},(over.islands||t.islands)&&{islands:line(over.islands||t.islands)});
}
if(typeof location==='undefined'||new URLSearchParams(location.search).get('props')!=='old')for(const [id,over] of Object.entries(MORE_PROPS))Object.assign(EYE_THEMES[id],over);
// The gold counter of the approved picture stands where the two lifts were, on the same blocked spot. ?counter=lift shows the lifts for comparison.
if(EYE_THEMES['3-1'].swap&&(typeof location==='undefined'||new URLSearchParams(location.search).get('counter')!=='lift'))EYE_THEMES['3-1'].swap={...EYE_THEMES['3-1'].swap,elevator:{glb:'eye-props/gold-counter.glb',w:5.4,h:3.5,d:1.04}};

// AR-075 2B-1 night village, released 2026-12-28. ?atmo=old goes back; colours stay off the red and orange of the warnings.
const ATMO={'2-2':{
  atmo:{marks:{step:2.5,inset:.95},markTone:'#c2b8d0',markGain:1.25,smoke:[[-23.58,5.24,-9.13]],smokeTone:'#c9c4e8',smokePower:1.5,mistTone:'#8f93d0',mistPower:.42,mistStep:7,fireflies:60,flyTone:'#ffd66a',
    cells:[7,8,8,9,10,11,12,13,14,15],lamps:{tone:'#ffa53c',power:1.6,pane:'#ffb04a',paneGain:1.35},bloom:.9,wet:{tone:'#ffae52',power:2.5,sky:'#8a98dc',skyPower:.40,window:.55,narrow:200,fade:.085},leaf:[1.4,1.12],turf:'#7f9a72'},
  surface:{floor:'nightCobble',tile:5,tint:'#ece2f6',roughness:.5},mark:{color:'#6a4494',trim:'#ffb98a',size:.85},hills:1.4,
  night:{low:'#101c52',high:'#0f2160',amount:1,stars:1.1,glow:'#6d86d6',top:'#050c30',topAt:34,clouds:true,moon:[-.24,.30,-1],disc:'#fff0d0',halo:.26},
  mood:{sunDir:dir(-.45,.62,.42),key:'#a8aef0',sky:'#444e9c',bounce:'#7a5868',hazeLow:'#141c48',hazeHigh:'#101a4a',haze:170},
  lights:{background:'#0a1130',sun:'#dcd8ff',fill:'#7a78b8',ground:'#4a3a66',sunIntensity:1.5,fillIntensity:1.2},
  lampPower:.75,lampTone:'#ffb04c',pools:{color:'#ffa440',power:.55,reach:4.2}}};
if(typeof location==='undefined'||new URLSearchParams(location.search).get('atmo')!=='old')for(const [id,over] of Object.entries(ATMO))Object.assign(EYE_THEMES[id],over);

// AR-075 2B-3 court at golden hour, after the approved entry and boss views. ?atmo=old goes back.
const court=()=>({
  skip:[...EYE_THEMES['1-2'].skip,'court-floodlight'],sceneSwap:{sky:'sky_1-2_dusk'},land:{view:'campusDay',lift:3.6,turn:-20,tone:'#d08c94',haze:'#d98f92',veil:.9,sunAt:-6},belt:60,
  night:{...EYE_THEMES['1-2'].night,authored:{amount:1,moon:[-.080,.088,-1],disc:'#ffa84a',halo:.30}},
  mood:{...EYE_THEMES['1-2'].mood,key:'#ffae6a',sky:'#7c74a0',bounce:'#8c6058',hazeLow:'#e89a62',hazeHigh:'#c08aa0',haze:430},
  dusk:{sun:[-.080,.088,-1],tone:'#ffb050',shade:'#a87870',mist:'#c08474',glare:.13,rim:.42,contrast:.85,leaf:1.5,far:[90,230,.34,7],pane:'#ffd45a',paneGain:1.25,
    floor:{sun:[-.080,.088,-1],from:[-.70,.50,.55],warm:'#fff0e6',cool:'#a29cd2',glint:'#ffbe88',glintPower:.42,narrow:70}},
  lights:{...EYE_THEMES['1-2'].lights,sun:'#ffbe84',fill:'#8a84d6',ground:'#70546c',sunIntensity:2.6,fillIntensity:1.05},
  paving:'#c2c8ff',courtTone:['#56568c','#b0643f'],windowGlow:2.6,backTrees:[-92,-76,46],hedgeRow:[-59,-40,40],mark:{...EYE_THEMES['1-2'].mark,color:'#66589c'},
});
if(typeof location==='undefined'||new URLSearchParams(location.search).get('atmo')!=='old')Object.assign(EYE_THEMES['1-2'],court());

// AR-075 2B-2 treasury, after the approved entry and boss views. ?atmo=old goes back. No windows, same vault door.
const treasury=()=>({
  swap:{...EYE_THEMES['3-6'].swap,'office-gold-teller':{glb:'built/teller-counter',unit:[2.4,1.15],deep:1.15,h:1.42},'office-glass-partition':{glb:'built/strongbox',w:2.4,d:1.05,h:1.15}},
  decor:[{glb:'built/teller-counter',w:2.4,d:1.1,h:1.42,every:3,gap:1,sides:['W','E']},{...plant,every:2,gap:1.5,sides:['N','S']}],
  surface:{floor:'vaultStone',tile:5,tint:'#eef6f6',roughness:.68,grade:{base:'#7d868c',baseMix:.36,saturation:.35}},
  surround:{kind:'stone',color:'#28574e',tile:4.4,from:'own'},kerb:'#a88a50',
  mark:{color:'#14574a',trim:'#dcab45',size:.88,runner:1.5,inner:1},
  textures:{...EYE_THEMES['3-6'].textures,wallGain:.12,brassGain:.12,vault:{...EYE_THEMES['3-6'].textures.vault,steel:'#1c5a48'}},
  room:{...EYE_THEMES['3-6'].room,trim:'#245650',ceiling:'#203c44',ceilingLight:.95,lamp:'#ffd98a',gilt:true},
  mood:{...EYE_THEMES['3-6'].mood,sunDir:dir(.10,.86,.50),key:'#e8d8c0',sky:'#86a6c4',bounce:'#7a8088',hazeLow:'#2a3c38',hazeHigh:'#1c3236',haze:150},
  lights:{background:'#101f22',sun:'#fff0d2',fill:'#9aa6bc',ground:'#544c44',sunIntensity:1.45,fillIntensity:.95},
  pools:{color:'#ffc862',power:.20,reach:4.0,vault:true},
  treasury:{sceneArt:['art','pillar','mat_brass'],leaf:[1.05,.80,[.86,.84,.82]],lamp:'#ffc878',power:2.0,sconce:.26,vault:'#ffc65e',vaultPower:.85,wash:.30,seam:1.1,seamTone:'#ffcf6a',markTone:'#e8dcc2',plantTone:'#cfd6c4',dust:110,dustTone:'#ffd987',
    pots:[{w:1.3,d:1.1,h:2.1,every:3,phase:1,gap:1.4,sides:['W','E']},{w:1.3,d:1.1,h:2.0,every:4,phase:2,gap:1.2,sides:['N','S']}],
    scatter:[[-2.25,20.9,12,.42],[2.3,20.6,13,.42],[2.5,17.2,12,.36],[-2.0,-20.6,13,.42],[4.2,-20.2,12,.44],[1.0,-18.9,4,1.3,1.57],[.2,-20.4,6,1.2,1.4],[2.2,-20.0,5,1.2,1.7]]},
});
if(EYE_THEMES['3-6'].textures&&!['atmo','props'].some(k=>new URLSearchParams(location.search).get(k)==='old'))Object.assign(EYE_THEMES['3-6'],treasury());

// Room light after the approved pictures. ?atmo=old goes back.
if(typeof location==='undefined'||new URLSearchParams(location.search).get('atmo')!=='old')for(const [id,look] of Object.entries(ROOM_LOOKS)){
  const t=EYE_THEMES[id];t.look=look;t.mood={...t.mood,...look.mood};t.lights={...t.lights,...look.lights};t.room={...t.room,...look.shell};if(look.mark)t.mark={...t.mark,...look.mark};
}
if(typeof location==='undefined'||new URLSearchParams(location.search).get('atmo')!=='old')for(const [id,over] of Object.entries(YARD_LOOKS))if(id!=='1-1'){
  const t=EYE_THEMES[id];EYE_THEMES[id]={...t,...over,mood:{...t.mood,...over.mood},lights:{...t.lights,...over.lights},atmo:t.atmo&&{...t.atmo,...over.atmo}};
}
