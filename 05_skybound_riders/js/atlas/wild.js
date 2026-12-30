// Local metres. North is -Z. Each chart covers [centre - span/2, centre + span/2].
// Navigation altitudes clear terrain, trees and outcrops; launch poses are the original spawns.
export const wild={
  base:{file:'skybound_riders_atlas09_wild.webp',x:0,z:0,span:71000},
  zones:{
    dunes:{
      detail:{file:'skybound_riders_atlas10_dunes.webp',x:-975,z:-10340,span:5200},
      start:{x:-1050,y:83.5361359062003,z:-8550,yaw:-0.06},
      places:[
        {key:'sickle-arch',x:-1650,y:500,z:-9890,kind:'arch',label:['月鉤石門','Crescent Arch','三日月の石門']},
        {key:'wind-gate',x:-820,y:400,z:-11050,kind:'arch',label:['逐風門','Wind Gate','風渡りの門']},
        {key:'twin-spires',x:275,y:570,z:-8635,kind:'peak',label:['雙燭岩','Twin Spires','双燭岩']},
      ]
    },
    grove:{
      detail:{file:'skybound_riders_atlas11_grove.webp',x:380,z:12420,span:5240},
      start:{x:485.73100965072035,y:45.10354572930173,z:14150,yaw:-0.3},
      places:[
        {key:'rouge-hollow',x:-509,y:290,z:14095,kind:'forest',label:['丹楓谷','Vermilion Glen','紅葉の谷']},
        {key:'stillwater',x:165,y:120,z:11790,kind:'water',label:['澄鏡湖','Mirror Lake','鏡の湖']},
        {key:'dawn-hill',x:1960,y:360,z:10670,kind:'peak',label:['朝暉丘','Dawn Hill','朝日の丘']},
      ]
    },
    cascade:{
      detail:{file:'skybound_riders_atlas12_cascade.webp',x:1160,z:17120,span:5600},
      start:{x:1383.1240763656479,y:129.17299229546893,z:15180,yaw:3.141592653589793},
      places:[
        {key:'cloudfall',x:1367.1240763656479,y:285,z:15800,kind:'falls',label:['垂雲瀑','Cloudfall','雲の滝']},
        {key:'rain-ridge',x:-390,y:460,z:15840,kind:'peak',label:['聽雨嶺','Rain Ridge','雨音の尾根']},
        {key:'cedar-lookout',x:2550,y:480,z:16830,kind:'forest',label:['杉海臺','Cedar Bluff','杉の台地']},
        {key:'headwater',x:1920,y:680,z:19140,kind:'peak',label:['源頭山','Headwater Peak','水源の峰']},
      ]
    },
    frost:{
      detail:{file:'skybound_riders_atlas13_frost.webp',x:-8000,z:9400,span:5400},
      start:{x:-7640,y:1929.4346375749913,z:11300,yaw:-0.12},
      places:[
        {key:'silver-crest',x:-8625,y:1480,z:10395,kind:'peak',label:['銀冠峰','Silver Crown','銀冠峰']},
        {key:'sunspire',x:-6645,y:1480,z:8950,kind:'peak',label:['迎曦峰','Sunrise Peak','朝焼けの峰']},
        {key:'north-fang',x:-9720,y:1360,z:7975,kind:'peak',label:['朔風嶺','Northwind Ridge','北風の稜線']},
      ]
    },
    canyon:{
      detail:{file:'skybound_riders_atlas14_canyon.webp',x:5700,z:-12700,span:5600},
      start:{x:5303.553873630663,y:218.01231695714597,z:-11100,yaw:0.57},
      places:[
        {key:'ember-arch',x:3630,y:590,z:-12350,kind:'arch',label:['餘燼拱門','Ember Arch','残照の門']},
        {key:'red-mesa',x:5830,y:680,z:-13050,kind:'peak',label:['赤壁臺','Red Mesa','赤壁台地']},
        {key:'hawks-rest',x:7630,y:590,z:-12300,kind:'peak',label:['鷹棲崖','Hawk Bluff','鷹の崖']},
        {key:'golden-wall',x:6760,y:590,z:-11040,kind:'peak',label:['金陽壁','Sunwall','陽の岩壁']},
      ]
    },
    isles:{
      detail:{file:'skybound_riders_atlas15_isles.webp',x:-695,z:430,span:5800},
      start:{x:-600,y:178,z:2550,yaw:-0.06},
      places:[
        {key:'crown-isle',x:-920,y:890,z:470,kind:'peak',label:['冠嶼','Crown Isle','冠島']},
        {key:'starlet-isle',x:330,y:270,z:-140,kind:'peak',label:['星砂嶼','Stardust Isle','星砂島']},
        {key:'white-sail',x:-995,y:280,z:-1320,kind:'peak',label:['白帆嶼','Sail Isle','白帆島']},
      ]
    },
    shore:{
      detail:{file:'skybound_riders_atlas16_shore.webp',x:-2730,z:3260,span:5480},
      start:{x:-1840,y:231.11338806207368,z:5230,yaw:0.14},
      places:[
        {key:'jade-bluff',x:-4000,y:510,z:2870,kind:'peak',label:['碧浪岬','Jade Bluff','碧波の岬']},
        {key:'tide-strand',x:-970,y:170,z:3799,kind:'beach',label:['聽潮灘','Tide Beach','潮騒の浜']},
        {key:'windward',x:-4080,y:590,z:4980,kind:'forest',label:['迎風林','Windward Wood','風迎えの森']},
      ]
    },
  }
};
