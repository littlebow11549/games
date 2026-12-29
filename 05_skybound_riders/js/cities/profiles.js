// City geography is expressed in flight metres. Art-directed landmarks, not survey data.
export const block = 152;
export const radius = 12000;
export const smooth = (lo, hi, v) => {
  const x = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  return x * x * (3 - 2*x);
};
export const mix = (a, b, t) => a + (b - a) * t;
export function hash(i, j, seed) {
  let k = Math.imul(i, 741103597) ^ Math.imul(j, 1597334677) ^ seed;
  k = Math.imul(k ^ k >>> 16, 0x7feb352d);
  k = Math.imul(k ^ k >>> 15, 0x846ca68b);
  return ((k ^ k >>> 16) >>> 0) / 4294967296;
}
export function noise(x, z, seed = 17) {
  const i = Math.floor(x), j = Math.floor(z);
  const s = smooth(0, 1, x - i), t = smooth(0, 1, z - j);
  return mix(mix(hash(i, j, seed), hash(i + 1, j, seed), s),
    mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), s), t);
}
const {abs, sin, cos, max, min, sqrt} = Math;
const ridge = (x,z) => 0.22 + noise(x/1220,z/1220) * 0.60 +
  noise(z/455,x/455,8) * 0.35 + noise(x/185,z/185,6) * 0.13;
const distance = (x,z) => sqrt(x*x + z*z);
export const tamsui = z => {
  const inner=-542+158*sin(z*.00363+.56)+86*sin(z*.0012-.94);
  const outer=-2210+380*sin(z*.00096)+87*sin(z*.0022+1.2);
  return mix(inner,outer,smooth(622,2730,abs(z)));
};
export const tamsuiWidth = z => 129+92*smooth(610,2450,abs(z));
export const xinyiCurve = z => 199+77*cos((z-143)*.0102)+.022*max(0,z);
export const keelung = x => -1950 + 285*sin(x*.00126) + 125*cos(x*.0035);
export const huangpu = x => 791 - 265*sin(x*.00143) + 330*sin(x*.00056+0.28) - 188*sin(x*.00178-.65);
export const inlet = z => 1150+300*sin(z*.0017);
export const parkway = z => -91+53*sin((z-56)*.0126);
export const bay = x => 3250 - 970*sin(x*.00073) - 840*sin(x*.00036+.35) + 240*cos(x*.0023);
export const pacific = z => -2930+920*cos((z+2920)*.0005)+395*sin((z+2500)*.0008)+135*sin(.00142*z);
export const canyonWay = x => 7+38*sin(x*.008)-12*sin(x*.019);
export const valleyRoad = z => -393+163*sin((z+91)*.0034)+.087*z;
export const signHill = (x,z) => smooth(250,-752,z)*smooth(-2030,-1120,z) *
  smooth(-266,121,x)*smooth(1910,970,x)*(341+38*sin(x*.0032-1.52)+17*cos(z*.008-x*.003));
export const signal = {x:334, z:-398};
export const la = {x:-683,z:-2210};
export const summit = {x:-4350,z:-7480};

function taipei(x,z) {
  const west = abs(x-tamsui(z))-tamsuiWidth(z);
  const north = abs(z - keelung(x)) - 139 + max(0, -x - 2720);
  const channel = min(west,north);
  if (channel < 100) return max(-25,min(5,(channel-14)*.070));
  const bowl = distance(x+1120,z*1.32);
  const wall = smooth(3410, 6430, bowl + 800*noise(x/1450,z/1230));
  const hill = 770*wall*ridge(x,z) + 230*smooth(1800,3400,x)*smooth(0,1050,z);
  // The basin opens into lower settlements upstream and through the eastern
  // valley. Keeping the river bed flat here allows low, continuous bank runs.
  const westTerrace=smooth(1550,2950,distance(x+5190,(z-3250)*.79));
  const southTerrace=smooth(1300,2990,distance((x+1400)*.83,(z-5730)*.85));
  const northTerrace=smooth(940,2500,distance(x+3850,(z+6410)*.66));
  const eastTerrace=smooth(1190,2560,distance((x-5030)*.72,(z+2460)));
  const terrace=min(westTerrace,southTerrace,northTerrace,eastTerrace);
  const valley=smooth(376+235*noise(x/1830,z/1460),1430,channel);
  return 5 + hill * valley * terrace;
}
function shanghai(x,z) {
  const stream = min(abs(z - huangpu(x))-335, abs(z + 6550 - 1150*cos(x*.0005))-1010);
  if (stream<80) return max(-25,min(5,(stream-8)*.091));
  return 5 + smooth(6700,13850,distance(x,z))*170*ridge(x,z);
}
function tokyo(x,z) {
  const dx = x-summit.x, dz = z-summit.z;
  const d = distance(dx,dz);
  if (d < 3900) {
    const angle = Math.atan2(dz,dx);
    const furrow = 1 + (.051*sin(11*angle) + .025*cos(23*angle) +
      .035*sin(37*angle+.5*dz/470))*smooth(100,1270,d);
    const slope = max(0,1 - max(0,d*furrow - 210)/3320);
    const uplift = 1770*slope**1.59 + 40*ridge(x,z);
    const foothill = smooth(4380,8720,distance(x,z))*430*ridge(x,z);
    const cone = uplift - 110*smooth(152,0,d);
    return 5 + mix(foothill, cone, smooth(3900,2920,d));
  }
  const sumida=abs(x-inlet(z))-234+max(0,-z-2850)+max(0,z-2140);
  const shore = min(bay(x)-z, abs(x-2380-430*cos(z*.00087))-115+max(0,z-2060),sumida);
  // The man-made island and ferry basin divide the east bay into two channels.
  const island = min(825-abs(x-1850),465-abs(z-3060));
  const ground = max(shore,island);
  if (ground<96) return max(-31,min(5,(ground-10)*.068));
  const suburb=smooth(1680,3320,distance((x-5620)*.71,(z+1910)*.68));
  const bayfront=smooth(210,1010,ground);
  return 5 + smooth(4380,8720, distance(x, z))*430*ridge(x,z)*bayfront*suburb;
}
function hollywood(x,z) {
  const coast = min(x-pacific(z), 7790-z-430*cos(x*.00045));
  if (coast<130) return max(-26,min(5,(coast-8)*.046));
  const hill = signHill(x,z);
  const basin = distance((x-630)*.88,(z-580)*1.04);
  const wall = smooth(3820,7670,basin);
  const distant = (158+184*noise(x/1160,z/1350))*wall*ridge(x,z);
  const foreground = 110*smooth(0,196,abs(x+20))*smooth(638,270,abs(x+20))
    *smooth(248,510,z)*smooth(1030,690,z);
  const near=hill+foreground;
  const ravine = smooth(27,198,near)*(37*(noise(x/126,z/154)-.5)+14*sin(x/82+sin(z*.011)));
  const boulevard=smooth(1600,3410,distance((x-5830)*.82,z-3620));
  return 5+smooth(480,988,coast)*max(0,(distant+near+ravine)*boulevard);
}

const places = rows => rows.map(([key,x,y,z])=>({key,x,y,z}));
export const profiles = {
  taipei: {
    height: taipei, spawn:{x:-31,y:231,z:1040,yaw:0},
    sun:[-.66,.12,-1], horizon:0xae6660, zenith:0x1a395f, fill:0x788dc2, key:0xffbb75,
    grass:0x203849, field:0x46555d, rock:0x525573, night:0.84,
    places:places([['101',76,554,76],['xinyi',732,320,-240],['tamsui',tamsui(1270),103,1270],['basin',-1240,670,-3120]]),
    downtowns: [[120,0,1510],[-2150,540,880],[-980,-2690,720],[-3950,1870,1300],[-4920,3510,1460],[-3850,-6550,1170],[5390,-2320,1240],[-1720,5650,1710]]
  },
  shanghai: {
    height: shanghai, spawn:{x:-32,y:186,z:1420,yaw:0},
    sun:[.2,.36,-.9], horizon:0x684478, zenith:0x191958, fill:0x6673c9, key:0xb4c8ff,
    grass:0x27494a, field:0x507254, rock:0x6a6968, night:1,
    places:places([['pearl',-310,523,110],['lujiazui',596,690,46],['bund',-820,173,1600],['huangpu',1510,81,huangpu(1510)]]),
    downtowns:[[-420,-590,1520],[780,-430,1670],[-2110,2770,1450],[1020,2400,1400]]
  },
  tokyo: {
    height: tokyo, spawn:{x:-9,y:145,z:658,yaw:0},
    sun:[.74,.17,-1], horizon:0xffd8ca, zenith:0x4497c9, fill:0xb8d7fe, key:0xffe6ce,
    grass:0x427851, field:0x80a94a, rock:0x807989, night:0.08,
    places:places([['tokyoTower',76,398,76],['skytree',1750,697,-2080],['tokyoBay',1650,177,2390],['fuji',summit.x,2070,summit.z]]),
    downtowns:[[1220,-550,920],[-1540,160,1470],[2480,-2200,890],[-3600,2620,1160]]
  },
  hollywood: {
    height: hollywood, spawn:{x:-17,y:231,z:759,yaw:0},
    sun:[-.67,.097,-1], horizon:0xeb7542, zenith:0x6d455f, fill:0x946e82, key:0xff9c48,
    grass:0x956022, field:0xdb8739, rock:0xba6942, night:0.54,
    places:places([['sign',signal.x,520,signal.z],['downtown',la.x,418,la.z],['freeway',500,160,1460],['coast',pacific(3270),100,3270]]),
    downtowns:[[-683,-2210,1760],[2430,2460,1160],[-1120,1880,820],[4330,3550,920]]
  }
};

// Conservative screening before the mirrored world pass. Each bound includes the
// channel's half width, the maximum bank slope and one terrain sample of margin.
export function nearWater(id,x,z,range=2200) {
  switch (id) {
    case 'taipei':
      return abs(x-tamsui(z))<308+2.84*range ||
        (x>-2920-range && abs(z-keelung(x))<222+1.30*range);
    case 'shanghai':
      return abs(z-huangpu(x))<416+1.36*range ||
        abs(z+6550-1150*cos(x*.0005))<1090+1.17*range;
    case 'tokyo':
      return z>bay(x)-78-2.0*range || abs(x-2380-430*cos(z*.00087))<194+1.11*range ||
        (z>-3230-range && z<2490+range && abs(x-inlet(z))<315+1.14*range);
    case 'hollywood':
      return x<pacific(z)+77+1.45*range || z>7710-430*cos(x*.00045)-1.03*range;
    default: return true;
  }
}
