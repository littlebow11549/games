// 17b. These profiles share the same combat effect identifiers as the original cast.
const descriptions = {
  brace:'前排隊員獲得 3 秒護盾，期間受傷降低 35%。',
  ward:'保護生命比例最低的存活隊友 4 秒，使下次受擊減傷 50%。',
  rearWard:'賦予所有存活後排 5 秒守護，各能使一次受擊減傷 50%。',
  patch:'為生命比例最低的存活隊友回復 15% 最大生命。',
  mend:'為生命比例最低的存活隊友回復 25% 最大生命。',
  partyHeal:'為每名存活隊友回復 22% 最大生命。',
  rescue:'為生命比例最低的隊友備藥 5 秒。若受擊後仍存活且生命低於 40%，回復 25% 最大生命，一次有效。',
  hit:'對敵人造成相當於 2 次普攻的技能傷害。',
  burst:'對敵人造成相當於 4 次普攻的技能傷害。',
  pierce:'造成 3 次普攻的技能傷害，對鉚甲敵人提高至 5 次。',
  interrupt:'打斷敵人的蓄力，並造成相當於 1 次普攻的技能傷害。',
  break:'打斷敵人的蓄力，並造成相當於 3 次普攻的技能傷害。',
  mark:'標示敵人 5 秒，其間全隊普攻增傷 25%。',
  rally:'讓每名存活隊友立即準備好下一次普攻。'
};

const passiveText = {
  guard:n => '每次受擊減少 '+n+' 點傷害。',
  wardGuard:n => '在護盾或守護生效時，每次受擊再少受 '+n+' 點傷害。',
  tenacity:n => '自身生命低於一半時，每次受擊少受 '+n+' 點傷害。',
  heal:n => '自身治療每名目標時，額外回復 '+n+' 點生命。',
  criticalHeal:n => '自身治療生命低於一半的目標時，治療量提高 '+n+'%。',
  marked:n => '普攻命中已標記的敵人時，傷害增加 '+n+' 點。',
  charging:n => '普攻命中正在蓄力的敵人時，傷害增加 '+n+' 點。',
  execute:n => '普攻命中生命低於一半的敵人時，傷害增加 '+n+' 點。',
  interval:n => '自身普攻間隔縮短至 '+n+' 秒。'
};

const move = (name,effect,cooldown) => ({name,effect,cooldown,description:descriptions[effect]});
const trait = (name,effect,value) => ({id:'passive',name,effect,value,cooldown:0,description:passiveText[effect](value)});

function recruit(id,name,row,duty,role,main,secondary,ultimate,passive) {
  return {id,name,row,duty,role,main,secondary,ultimate,passive};
}

const additions = {
  N: [
    recruit('reed-shield','蘆禾','front','guard','編盾渡工',
      move('蘆板相倚','brace',12),move('編篾挑擊','hit',9),move('葦舟載渡','rearWard',25),trait('束篾','wardGuard',3)),
    recruit('bell-port','卓鈴','front','guard','山港負鐘人',
      move('鐘罩護身','ward',10),move('鐘沿震地','interrupt',13),move('合鐘封港','brace',19),trait('扛鐘肩','guard',1)),
    recruit('kite-shot','雲笛','back','attack','風箏飛輪手',
      move('回風輪','hit',8),move('定風線','mark',13),move('穿雲放鳶','burst',24),trait('順風放線','marked',2)),
    recruit('moss-herb','苔音','back','heal','苔燈藥師',
      move('擰露','patch',8),move('回穴避風','ward',13),move('苔燈長明','partyHeal',30),trait('濕苔藥芯','heal',2)),
    recruit('rope-knot','纜青','front','control','繫泊師',
      move('收繩絆足','interrupt',10),move('繫纜架盾','brace',14),move('滿港急纜','break',26),trait('結眼','charging',2)),
    recruit('chalk-route','白嶼','back','control','粉筆測繪師',
      move('圈出捷徑','mark',10),move('石灰飛點','hit',9),move('白線同道','rally',23),trait('讀圖','marked',2))
  ],
  R: [
    recruit('tide-buckler','汐珞','front','guard','潮汐守望',
      move('合貝掩護','ward',9),move('潮線截擊','interrupt',12),move('回潮列陣','rearWard',25),trait('珠層','wardGuard',4)),
    recruit('kiln-gate','焙石','front','guard','窯門守衛',
      move('閉窯架盾','brace',11),move('火膛錘','hit',9),move('開窯破甲','pierce',25),trait('厚陶甲','guard',2)),
    recruit('swift-shuttle','梭雨','back','attack','飛梭織工',
      move('投梭釘線','hit',7),move('穿經定點','mark',12),move('千梭連投','burst',25),trait('踏織節拍','interval',1.22)),
    recruit('wax-mender','蜜冬','back','heal','蜂蠟藥匣師',
      move('蜜蠟封傷','mend',11),move('蜂房覆甲','ward',13),move('越冬藥匣','rescue',25),trait('釀冬蜜','heal',3)),
    recruit('tea-steam','茶霽','back','heal','霧茶煎師',
      move('溫盞續息','patch',7),move('蒸霧護身','ward',13),move('客滿一爐','partyHeal',27),trait('守火候','criticalHeal',12)),
    recruit('hook-pilot','鉤嶺','front','control','長鉤擺渡手',
      move('探水鉤','interrupt',9),move('引渡繩標','mark',12),move('逆水拖舟','break',24),trait('涉灘鷺足','tenacity',3)),
    recruit('glass-chime','璃聲','back','control','風鈴調音師',
      move('同頻風鈴','mark',10),move('止音擊','interrupt',12),move('順風合拍','rally',22),trait('尋泛音','charging',3))
  ],
  SR: [
    recruit('forge-tortoise','礁磐','front','guard','守橋龜衛',
      move('龜甲架橋','brace',10),move('銅爪盾撞','hit',9),move('千橋拱護','rearWard',23),trait('鉚銅厚甲','guard',3)),
    recruit('loom-guard','經緯','front','guard','疊帶護織師',
      move('護織經線','ward',8),move('繞帶縛手','interrupt',12),move('織川守陣','brace',19),trait('層織','wardGuard',5)),
    recruit('flare-skater','焰橇','front','attack','花火橇刃手',
      move('壓刃起焰','hit',7),move('反曲刻痕','mark',12),move('逆脊割甲','pierce',23),trait('續焰','execute',4)),
    recruit('rain-cantor','雨詠','back','heal','水歌瓶詠者',
      move('一瓶清歌','mend',10),move('汲水和聲','patch',8),move('萬滴同音','partyHeal',25),trait('細流回甘','criticalHeal',15)),
    recruit('moth-signal','燐箋','back','control','夜翼信使',
      move('磷印投信','mark',9),move('驚翅截訊','interrupt',11),move('全驛齊飛','rally',23),trait('見光定位','marked',4))
  ],
  SSR: [
    recruit('dawn-suture','曦縫・南絮','front','heal','戰地縫光醫師',
      move('縫光合創','mend',9),move('牽線穩脈','rescue',15),move('晨縷回春','partyHeal',25),trait('金線引脈','heal',4)),
    recruit('prism-trap','霽鏡・斐爾','back','control','稜鏡捕光師',
      move('鏡陣奪光','interrupt',9),move('三稜標定','mark',10),move('折光破陣','pierce',24),trait('聚光點','marked',5))
  ],
  UR: [
    recruit('sky-bastion','衡空・磬羽','front','guard','浮塔盾衛',
      move('落塔列陣','brace',9),move('浮翼援護','ward',9),move('天衡雙闕','rearWard',21),trait('玄鐵浮層','wardGuard',6))
  ],
  RAINBOW: [
    recruit('spring-crown','泉冕・洄歌','back','heal','泉脈神',
      move('泉弦回流','mend',8),move('封泉續命','rescue',13),move('百川朝冕','partyHeal',22),trait('萬泉同源','criticalHeal',22)),
    recruit('eclipse-bell','蝕律・晦弦','front','control','日蝕律者',
      move('日蝕止音','interrupt',8),move('掛月調律','mark',9),move('闕月終鐘','break',20),trait('聽隙','charging',6))
  ]
};

// HP and attack depend on tactical role first and rarity second. A front-line
// field medic or controller needs more health than a back-line counterpart.
const stats = {
  guard:{baseHp:112, attack:5}, attack:{baseHp:79,attack:8},
  heal:{baseHp:76,attack:4}, control:{baseHp:80,attack:5}
};
const rank = {N:0,R:1,SR:2,SSR:3,UR:4,RAINBOW:5};

const duties = {
  pot:'guard',frostbear:'guard',bear:'attack',runner:'attack','runner-sr':'attack',
  neon:'attack',yaocen:'attack',queen:'attack',medic:'heal',kuroha:'heal',selevna:'heal',flag:'control',nilo:'control'
};
export const expansionProfiles = [];
const kits = new Map();
for (const [rarity, recruits] of Object.entries(additions)) {
  for (const {id,name,row,duty,role,main,secondary,ultimate,passive} of recruits) {
    const tier = rank[rarity], base = stats[duty];
    const frontBonus = row === 'front' && duty !== 'guard' ? 16 : 0;
    expansionProfiles.push({id,name,rarity,row,duty,role,skill:main.name,cd:main.cooldown,
      baseHp:base.baseHp + tier * 6 + frontBonus,attack:base.attack + tier,
      sourceId:null,limitedOnly:rarity==='RAINBOW',upcoming:rarity==='RAINBOW'});
    duties[id] = duty;
    kits.set(id,{primary:{...main,id:'primary'},secondary:{...secondary,id:'secondary'},
      ultimate:{...ultimate,id:'ultimate'},passive});
  }
}
export const heroDuty = id => Object.hasOwn(duties,id) ? duties[id] : undefined;
export const expansionKit = id => kits.get(id);
export const dutyLabel = {guard:'守護',attack:'輸出',heal:'治療',control:'控場'};
