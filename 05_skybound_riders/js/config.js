export const VERSION = '0.5.4.1';
export const VIEWS=['first','third','head'];
// The two main perspectives are one tap apart. The close camera is optional.
export const nextView=key=>key==='third'?'first':'third';
export const GAME_ID = 'skybound-riders';
export const MODES = ['free','race','mission','survive'];
export const MAPS = ['taipei','shanghai','tokyo','hollywood','wild'];
export const RIDERS = ['blade','angel','pilot','psy','armor'];
export const craft = {
  // top cruise and boost velocity in m/s, acceleration, turn rate, energy use, colour and camera distance
  blade: { cruise: 162, max: 386, accel: 47, yaw: 1.43, cost: 14, color: 0x72fff7, range: 7.6 },
  angel: { cruise: 152, max: 365, accel: 45, yaw: 1.62, cost: 12, color: 0xffde81, range: 9.4 },
  pilot: { cruise: 188, max: 417, accel: 56, yaw: 1.25, cost: 15, color: 0x46bdff, range: 10.8 },
  psy:   { cruise: 156, max: 378, accel: 55, yaw: 1.85, cost: 16, color: 0xd374ff, range: 7 },
  armor: { cruise: 204, max: 462, accel: 65, yaw: 1.33, cost: 18, color: 0x808cff, range: 7.4 }
};
export const items = {
  turbo:  {color:'#6dfc72', duration:6},
  slow:   {color:'#c088ff', duration:3.6},
  energy: {color:'#4bddff', duration:3},
  shield: {color:'#ffc849', duration:11},
  magnet: {color:'#ff495a', duration:12}
};
export const SKY = {
  taipei: { sun:[-.66,.12,-1], fog:0x756675, density:.000165, zenith:0x102952, haze:0xff7433, base:0x144d62, warm:0xffbf87 },
  shanghai:{sun:[.2,.36,-.9], fog:0x483c68, density:.000226, zenith:0x050931, haze:0x6d3cb6, base:0x0d143d, warm:0xb7c2ff, night:true },
  tokyo:{sun:[.74,.17,-1], fog:0xb6c5de,density:.000155,zenith:0x1a68b0,haze:0xffdaba,base:0x29778b,warm:0xfff3e3},
  hollywood:{sun:[-.67,.097,-1],fog:0xe49872,density:.00014,zenith:0x343777,haze:0xff6832,base:0x295872,warm:0xffc18c},
  wild:{sun:[-.35,.135,-.92],fog:0xf1c9aa,density:.000094,zenith:0x224786,haze:0xffb461,base:0x136975,warm:0xffdfaa}
};
export const BIOMES = ['dunes','grove','cascade','frost','canyon','isles','shore'];
export const SONIC = 343;
export const PREFS_KEY = GAME_ID + '.options.v1';
export const SCORE_KEY = GAME_ID + '.log.v1';
