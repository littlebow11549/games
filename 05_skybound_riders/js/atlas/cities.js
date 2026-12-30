import {taiwanSites} from '../cities/landmarks/taiwan-sites.js?v=r54-world';
import {sites} from '../cities/landmarks/sites.js?v=r54-world';
// Square north-up flight charts. All coordinates and spans are in game metres.
// Keep this data-only module independent of Three.js and the city loaders.
export const cities={
  taipei:{
    base:{file:'skybound_riders_atlas01_taipei.webp',x:0,z:0,span:23520},
    detail:{file:'skybound_riders_atlas05_taipei_core.webp',x:1150,z:140,span:9250},
    places:[
      {key:'101',x:4017,y:551,z:1144,kind:'tower'},
      {key:'tamsui',x:-2493,y:91,z:-910,kind:'water'},
      {key:'dome',x:3400,y:170,z:175,kind:'city',label:['臺北大巨蛋','Taipei Dome','台北ドーム']},
      {key:'keelungBend',x:4650,y:130,z:-1680,kind:'water',label:['基隆河灣','Keelung River Bend','基隆河のカーブ']},
      {key:'elephantHill',x:4690,y:405,z:1838,kind:'peak',label:['象山','Elephant Mountain','象山']},
      ...taiwanSites
    ],
    starts:[
      {x:4320,y:604,z:2350,yaw:-.656,pitch:-.128,speed:75},
      {x:3942,y:408,z:1726,yaw:0,pitch:-.696,speed:96},
      {x:-2687,y:5.64,z:-714,yaw:.689,pitch:0,speed:68}
    ]
  },
  shanghai:{
    base:{file:'skybound_riders_atlas02_shanghai.webp',x:0,z:0,span:23520},
    detail:{file:'skybound_riders_atlas06_shanghai_core.webp',x:450,z:455,span:7700},
    places:sites.shanghai,
    starts:[
      {x:1050,y:365,z:1320,yaw:-.324,pitch:-.092,speed:85},
      {x:-597,y:293,z:-1070,yaw:2.0,pitch:-.028,speed:87},
      {x:1295,y:4.35,z:2345,yaw:-2.684,pitch:0,speed:90}
    ]
  },
  tokyo:{
    base:{file:'skybound_riders_atlas03_tokyo.webp',x:0,z:0,span:23520},
    detail:{file:'skybound_riders_atlas07_tokyo_core.webp',x:-1130,z:30,span:13312},
    places:sites.tokyo,
    starts:[
      {x:-2110,y:345,z:2590,yaw:.12,pitch:-.069,speed:87},
      {x:3170,y:383,z:-3340,yaw:.81,pitch:.021,speed:82},
      {x:-267,y:5.2,z:4780,yaw:.03,pitch:0,speed:92}
    ]
  },
  hollywood:{
    base:{file:'skybound_riders_atlas04_hollywood.webp',x:0,z:0,span:27600},
    detail:{file:'skybound_riders_atlas08_hollywood_core.webp',x:4540,z:-7210,span:7570},
    places:sites.hollywood,
    // Launch close enough to read the sign. Keep the 350-m warm-up
    // to gate one in timed challenges.
    courseStart:{x:4170,y:555,z:-8260,yaw:.138,pitch:-.026,speed:83},
    starts:[
      {x:4284,y:542,z:-8918,yaw:.17,pitch:-.094,speed:78},
      {x:6530,y:408,z:-6774,yaw:-.364,pitch:-.047,speed:72},
      {x:-11440,y:4.5,z:5360,yaw:-.536,pitch:0,speed:83},
      {x:9392,y:369,z:591,yaw:.91,pitch:-.09,speed:88}
    ]
  }
};
export const launchNames={
  taipei:['soarA','soarB','soarC'],
  shanghai:['shSky','shBund','shRiver'],
  tokyo:['jpSouth','jpTree','jpBay'],
  hollywood:['laHill','laStars','laSurf','laDowntown']
};
