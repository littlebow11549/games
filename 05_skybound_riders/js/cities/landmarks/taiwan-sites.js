// © OpenStreetMap contributors (ODbL). Survey notes in assets/records/landmarks-taiwan.md.
// Positions are rotated bounding-box centres. Height is relative, navigation y absolute.
export const taiwanSites=[
  {key:'chiangHall',x:-320.82,y:166,z:1037.14,lon:121.5218209,lat:25.0346373,kind:'heritage',
    label:['中正紀念堂','Chiang Kai-shek Memorial Hall','中正紀念堂'],height:70,footprint:[124,147,1.0744],osm:'w1052759759'},
  {key:'libertyGate',x:-734.91,y:122,z:813.87,lon:121.5177174,lat:25.0366529,kind:'heritage',
    label:['自由廣場牌樓','Liberty Square Arch','自由広場正門'],height:30,footprint:[74.8,16.5,1.0739],osm:'w1052759782'},
  {key:'taipeiStation',x:-795.83,y:141,z:-411.53,lon:121.5171138,lat:25.0477151,kind:'station',
    label:['臺北車站','Taipei Main Station','台北駅'],height:30,footprint:[157.7,127.4,-.1858],osm:'w23641610'},
  {key:'grandHotel',x:127.57,y:202,z:-3828.50,lon:121.5262641,lat:25.0785615,kind:'heritage',
    label:['圓山大飯店','The Grand Hotel','円山大飯店'],height:87,footprint:[109.7,74,-.3791],osm:'w25202548'},
  {key:'redHouse',x:-1866.38,y:114,z:212.74,lon:121.5065052,lat:25.0420795,kind:'theater',
    label:['西門紅樓','The Red House','西門紅楼'],height:15,footprint:[91.7,47.8,-.2645],osm:'w222080307'},
  {key:'northGate',x:-1390.24,y:112,z:-413.09,lon:121.5112235,lat:25.0477291,kind:'heritage',
    label:['臺北北門','Taipei North Gate','台北府城北門'],height:13,footprint:[15.1,11.4,-.2614],osm:'w238316480'},
  {key:'songshanAir',x:2741.75,y:138,z:-2226.77,lon:121.5521691,lat:25.064102,kind:'station',
    label:['松山機場','Songshan Airport','台北松山空港'],height:22,footprint:[445.3,108.8,.0239],osm:'w549458178'},
  {key:'sunYatSen',x:3561.44,y:134,z:442.67,lon:121.5602918,lat:25.0400038,kind:'heritage',
    label:['國父紀念館','Sun Yat-sen Memorial Hall','国父紀念館'],height:30,footprint:[108.6,112.4,-.0331],osm:'w189788192'},
  {key:'presidentHall',x:-1313.37,y:169,z:444.11,lon:121.5119853,lat:25.0399908,kind:'heritage',
    label:['總統府','Presidential Office Building','総統府'],height:60,footprint:[131.9,93,1.4655],osm:'r206817'}
];

// Secondary volumes, not additional navigation destinations.
export const taiwanExtras=[
  {key:'concertHall',x:-583.40,y:127,z:775.51,lon:121.5192188,lat:25.0369991,kind:'theater',
    label:['國家音樂廳','National Concert Hall','国家音楽庁'],height:37,footprint:[102.4,103.3,-.4968],osm:'w1052759775'},
  {key:'theaterHall',x:-683.93,y:127,z:961.98,lon:121.5182226,lat:25.0353158,kind:'theater',
    label:['國家戲劇院','National Theater','国家戯劇院'],height:37,footprint:[107.4,103.3,2.6447],osm:'w1052759776'},
  {key:'domesticAir',x:2540.25,y:122,z:-2208.19,lon:121.5501724,lat:25.0639342,kind:'station',
    label:['第二航廈','Domestic Terminal','第2ターミナル'],height:16,footprint:[122.3,73.9,.0175],osm:'w498435030'}
];

// Open paving excludes random trees only. It never substitutes nearby buildings.
export const taiwanPaving=[
  {x:-528,z:925,footprint:[92,503,1.074]},
  {x:2793,z:-2340,footprint:[670,164,.096]},
  {x:2775.86,z:-2835.71,footprint:[2640,78,-.03894]}
];
