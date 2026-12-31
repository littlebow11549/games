// The additional eight road enemies per district. Original a/b and boss art stay untouched.
const designs = {
  "mist-pass":["露棘刺蝟","蕨角野豬","銅葉螳螂","苔甲岩龜","松苔鹿","菌冠蟾","藤爪山貓","露翎雀*"],
  "broken-ferry":["浪殼招潮蟹","潮木水獺","浪鬚河狸","帆鰭飛魚*","錨殼寄居蟹","泡沫海兔","礁晶水蜥","碎貝鴨"],
  "copper-mine":["赤礦穿山甲","焊鉚壁虎","赤晶鼴鼠","礦錘犀甲蟲","礦輪蜈蚣","赤銅螺","碎礦石傀","晶簇礦蛛"],
  "echo-well":["弦音蝙蝠*","鳴光蟋蟀","星瓷蝸牛","幽井螯蛛","鳴晶蜥","沉音芋菌","鈴脈穴狐","晶翼微光蝶*"],
  "star-observatory":["金晷甲龜","銀環星狐","月儀飛蛾*","星簧螳","鏡軸甲猿","辰石巨蝸","弧星鶴","天儀巡偶"],
  "glass-marsh":["鏡背水龜","蘆葉蟹","浮萍水狸","沼花蜻蜓*","晶盞蝸牛","苔水獾","銀蘆雁","葉甲棘鰍"],
  "ember-kiln":["炭甲岩蜥","琉火角牛","灰窯鼴","釉面蠍","熔砂蝸","窯炭蜂*","裂陶石偶","赤釉蜷豬"],
  "wind-viaduct":["繩脊山貓","雲鬃岩狐","懸橋岩兔","纜絨雪貂","風帆山蝶*","石環雲蛛","翼紋岩蜥","旋羽雲燕*"],
  "moon-belfry":["月紋石龜","銀鈴穴狐","鐘舌石獾","月弦蜘蛛","灰月響蛾*","階鐘蟋蟀","靜夜鐘偶","月盞石鹿"],
  "dawn-gate":["曙光金鹿","晨紋獒犬","金盤銅龜","霞翼晨蝶*","日輝岩猿","曙紋甲蟲","晨砂獅蠍","朝星金翼雀*"]
};
export const ROAD_MONSTERS = Object.freeze(Object.entries(designs).flatMap(([district,names])=>
  names.map((label,i)=>Object.freeze({district,id:district+'-'+'cdefghij'[i],name:label.replace(/\*$/,''),airborne:label.endsWith('*')}))));
const namesByDistrict=new Map();
export function roadMonsterNames(district){
  if(!namesByDistrict.has(district.id))namesByDistrict.set(district.id,Object.freeze([
    ...district.mobs,...ROAD_MONSTERS.filter(m=>m.district===district.id).map(m=>m.name)
  ]));
  return namesByDistrict.get(district.id);
}
export function roadMonsterName(district,sublevel){
  if(sublevel===50)return district.bossName;
  // Original checkpoint patrol and boss identities are not reassigned.
  if(sublevel===17)return district.mobs[0];
  if(sublevel===34)return district.mobs[1];
  const names=roadMonsterNames(district),offset=sublevel-1-Number(sublevel>17)-Number(sublevel>34);
  return names[offset%names.length];
}
export function roadEscortName(district,leader){
  const names=roadMonsterNames(district),i=names.indexOf(leader);
  return names[(Math.max(-1,i)+1)%names.length]??district.mobs[0];
}
