import {heroDuty, dutyLabel} from './roster-expansion.js?v=20261221-17b';

export const DUTY_LABEL = {...dutyLabel,all:'全職'};
const artPath = id => 'assets/runtime/pic/arsenal-13b/' + id + '.webp';

export function canEquipItem(heroId,item) {
  const duty = heroDuty(heroId);
  return Boolean(duty && item && (item.duty === 'all' || item.duty === duty));
}

const weapon = (id,name,rarity,duty,attack) => ({id,name,rarity,duty,attack,artPath:artPath(id)});
export const WEAPON_LIST = [
  weapon('trail-knife','驛路短刀','N','guard',1),
  weapon('flint-sling','燧石飛索','N','attack',1),
  weapon('dew-reed','露梢短杖','N','heal',1),
  weapon('knot-fork','繩結叉','N','control',1),
  weapon('bell-hammer','渡鐘短鎚','R','guard',3),
  weapon('quill-knife','羽脊刺刀','R','attack',3),
  weapon('amber-spoon','蜜珀藥匙','R','heal',3),
  weapon('tuning-fork','潮音叉','R','control',3),
  weapon('basalt-maul','玄礁壁槌','SR','guard',6),
  weapon('copper-lance','銅脈長槍','SR','attack',6),
  weapon('rain-censer','聽雨提爐','SR','heal',6),
  weapon('loom-hook','迴紋織鉤','SR','control',6),
  weapon('tide-glaive','潮汐星刃','SSR','guard',12),
  weapon('astral-bow','星盤長弓','SSR','attack',10),
  weapon('well-scepter','回聲星杖','SSR','heal',12),
  weapon('prism-fan','三稜折扇','SSR','control',12),
  weapon('halo-aegis','天衡盾輪','UR','guard',16),
  weapon('comet-saber','曳星彎刀','UR','attack',16),
  weapon('spring-harp','七泉箜篌','UR','heal',16),
  weapon('eclipse-gong','蝕律沉鑼','UR','control',16),
  weapon('prism-astrolabe','四象星儀','RAINBOW','all',21)
];

export const GEAR_SLOTS = [
  {id:'head', label:'頭飾'}, {id:'cloak', label:'披肩'}, {id:'hands', label:'手套'},
  {id:'boots', label:'鞋靴'}, {id:'charm', label:'護符'}
];
// The first ten identities retain their saved copy IDs, slot order and stats.
function gearSet(duty, rarity, designs, firstArt) {
  return designs.map(([id,name,attack,guard],i) => ({
    id,name,attack,guard,slot:GEAR_SLOTS[i].id,rarity,duty,art:firstArt+i,artPath:artPath(id)
  }));
}
export const GEAR = [
  ...gearSet('guard','N',[
    ['courier-cap','飛郵風帽',1,0],['wayfarer-cape','驛路斗篷',0,2],['brass-glove','銅扣護手',1,1],
    ['trail-boots','踏霧短靴',0,1],['trail-compass','引航羅盤',2,0]
  ],0),
  ...gearSet('attack','R',[
    ['plume-beret','赤羽獵帽',0,2],['red-scarf','霞翼領巾',2,0],['duelist-glove','紫鋼鬥手',3,0],
    ['silver-greaves','銀翼長靴',1,1],['crystal-ward','晶露護符',0,3]
  ],5),
  ...gearSet('heal','R',[
    ['river-hood','泉紗頭巾',0,2],['remedy-shawl','藥囊肩巾',0,3],['balm-wrap','蜜蠟繃手',1,1],
    ['dew-shoes','採露鞋',0,2],['pulse-seed','聽脈種',1,2]
  ],10),
  ...gearSet('control','R',[
    ['echo-visor','測音鏡',1,1],['signal-mantle','號紋短披',2,0],['chord-grips','引弦手套',2,1],
    ['trace-boots','定軌靴',1,1],['prism-knot','稜絲結',1,2]
  ],15)
];
