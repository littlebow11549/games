// Open-air light after each stage's own approved entry and boss picture (AR-075), released 2026-12-28. ?atmo=old goes back.
// Only light, colour, sky and scattered petals live here; layout, collision and camera stay as they were.
// `dusk` is the shared light program: sun or moon direction, its tone, the shade of far walls, mist and floor glints.
const PETALS={tones:['#f3a9cf','#e08cc0','#f7c6dd','#c98ad8'],size:.72};
const MOON={'1-4':[-.30,.36,-1],'2-1':[-.28,.30,-1],'2-2':[-.36,.32,-1]};
export const YARD_LOOKS={
  '1-1':{sky:'sky_1-1_yard',paving:['#ffe4c8',2.6],turf:'#ffffff',
    mood:{key:'#ffeac8',sky:'#bcb8ee',bounce:'#d8a08a',hazeLow:'#ffdcc0',hazeHigh:'#cfdcf6',haze:420},
    dusk:{sun:[-.62,.56,-.60],tone:'#ffd9a0',shade:'#dcc6d4',mist:'#f6d6c4',glare:0,rim:.20,contrast:.55,leaf:1.16,far:[80,230,.22,3],turf:['#ffffff',1.15],turfFar:.9}},
  '1-3':{sceneSwap:{sky:'sky_1-3_yard'},night:undefined,paving:'#ffffff',pavingGain:1.25,
    mood:{key:'#fff0c8',sky:'#a9baf2',bounce:'#c89a80',hazeLow:'#dcebfa',hazeHigh:'#bcdcf8',haze:460},
    dusk:{sun:[.55,.70,-.50],tone:'#fff0c0',shade:'#b9bce0',mist:'#cfe4f8',glare:0,rim:.22,contrast:.80,leaf:1.30,leaves:'#f4ffcf',far:[90,240,.18,4],turf:['#e8ffc0',1.25],turfFar:.9,
      floor:{sun:[.55,.70,-.50],from:[.55,.70,.50],warm:'#fff6e4',cool:'#a49ccc',glint:'#fff0d0',glintPower:.05,canopy:.85},litter:{count:0}},
    lights:{background:'#8cc4f4',sun:'#fff0cc',fill:'#c4cefa',ground:'#a07c78',sunIntensity:2.9,fillIntensity:1.35},backTrees:[-74,-60,46],kerbGain:['#ffe2cc',.92]},
  '1-4':{sceneSwap:{sky:'sky_1-4_yard'},land:{view:'campusDay',lift:4,turn:20,tone:'#5a56a4',haze:'#2b2867'},belt:60,night:{authored:{amount:1,moon:MOON['1-4'],size:.075,disc:'#fdf6e4',halo:.10,rayTone:'#7a78e0',rays:.05}},kerbGain:['#b0a8e0',.55],propGain:{glow:1,gate:['#c8c0f0',.8],stone:['#c0b4d8',.62]},paving:'#b6a8cc',pavingGain:1.10,windowGlow:1.7,
    mood:{key:'#9c98e4',sky:'#4e4a96',bounce:'#4a3a74',hazeLow:'#3a3478',hazeHigh:'#1c1a58',haze:260},
    dusk:{sun:MOON['1-4'],tone:'#a9b0ff',shade:'#8a84c4',mist:'#37337e',glare:.02,rim:.34,contrast:.70,leaf:1.55,leaves:'#b8d4e4',far:[40,150,.55,7],turf:['#7f98a8',.85],turfFar:.7,rays:.05,pane:'#ffc466',paneGain:1.35,
      floor:{sun:MOON['1-4'],from:[.42,.80,.30],warm:'#f0ecff',cool:'#7a74b8',glint:'#aab4ff',glintPower:1.7,narrow:150,graze:2.2,stone:true,canopy:.3,lanes:[[.13,.45],[.36,.40]]},litter:{...PETALS,count:60}},
    lights:{background:'#14123e',sun:'#c4c0ff',fill:'#7c76cc',ground:'#3c2f60',sunIntensity:1.75,fillIntensity:1.5},lampPower:1.1,lampTone:'#ffb45c'},
  '2-1':{sceneSwap:{sky:'sky_2-1_yard'},night:{authored:{amount:1,moon:MOON['2-1'],size:.10,disc:'#eef6ff',halo:.16,rayTone:'#2f88d0',rays:.30}},kerbGain:['#8cacdc',.42],propGain:{arch:['#b8cef4',.9],tree:['#b0d0dc',1.15],rock:['#9cb4d8',.6]},paving:'#909cea',pavingGain:1.45,water:'#0c5566',
    mood:{key:'#8fc0e8',sky:'#33568c',bounce:'#20485e',hazeLow:'#175068',hazeHigh:'#103860',haze:105},
    dusk:{sun:MOON['2-1'],tone:'#4aa4d4',shade:'#6f9cc0',mist:'#0f4a70',glare:.05,rim:1.1,contrast:.70,leaf:2.5,leaves:'#9ce4e4',far:[26,110,.50,6],turf:['#6fa0a4',.85],turfFar:.7,rays:.28,
      floor:{sun:MOON['2-1'],from:[-.40,.80,.42],warm:'#eaf4ff',cool:'#5a78b0',glint:'#8fc4ff',glintPower:2.0,narrow:170,graze:1.7,stone:true,canopy:.3,lanes:[[.12,.55],[.42,.50],[-.20,.35]]},litter:{...PETALS,count:70}},
    lights:{background:'#0c2846',sun:'#c0dcff',fill:'#5f86cc',ground:'#20384e',sunIntensity:1.9,fillIntensity:1.55,practicals:[{x:-5.2,y:2.2,z:-41,color:'#ffc870',intensity:18,reach:9},{x:26.2,y:1.2,z:-23.7,color:'#ffc870',intensity:12,reach:7}]}},
  '2-2':{sceneSwap:{sky:'sky_2-2_yard',foliage:null},land:{view:'campusDay',lift:4,turn:20,tone:'#4c64a8',haze:'#1c2f66'},belt:60,night:{authored:{amount:1,moon:MOON['2-2'],size:.075,disc:'#fff1d4',halo:.10,rayTone:'#5a70d8',rays:0}},cherry:.7,kerbGain:['#b8a8c8',.5],propGain:{glow:1,masonry:['#a89cc0',.30],lantern:['#c0a890',.42]},atmo:{marks:{step:7,inset:.95},markGain:.6,bloom:.5,lamps:{tone:'#ffb24c',power:1.25,pane:'#ffb04a',paneGain:1.35},wet:{tone:'#ffc070',power:1.9,sky:'#8a98dc',skyPower:.40,window:.7,narrow:200,fade:.085},leaf:[1.25,1.35,[.72,.92,.62]]},paving:'#dcbcbc',pavingGain:1.05,windowGlow:3.2,
    mood:{key:'#a4a6ec',sky:'#444c98',bounce:'#7a5868',hazeLow:'#182154',hazeHigh:'#101a4a',haze:210},
    dusk:{sun:MOON['2-2'],tone:'#8f9ce8',shade:'#a49cc8',mist:'#1c2660',glare:.02,rim:.28,contrast:.75,leaf:1.2,leaves:'#ffe2dc',far:[46,170,.40,7],turf:['#b0c0a0',.62],turfFar:.7,
      floor:{sun:MOON['2-2'],from:[-.45,.78,.42],warm:'#fff4ee',cool:'#8078b4',glint:'#a8a8f0',glintPower:.7,narrow:46,graze:2.2,stone:true,canopy:.3},litter:{...PETALS,count:60}},
    lampPower:.22,lampTone:'#ffe0a0',pools:{color:'#ffc870',power:.34,reach:3.8}},
};
