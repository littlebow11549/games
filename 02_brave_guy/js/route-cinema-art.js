// Each row is delivered at its measured native bounds, including the irregular armor panels.
const atlas={
  "transform_reactions": "brave_guy_cinematic56_transform_reactions_route",
  "years": "brave_guy_cinematic55_years_route",
  "boss_folaidiKing_storyboard": "brave_guy_cinematic23_folaidi_reveal_route",
  "victory_folaidiKing": "brave_guy_cinematic39_victory_folaidiKing_route",
  "boss_qian_storyboard": "brave_guy_cinematic15_boss_qian_storyboard_route",
  "victory_qian": "brave_guy_cinematic50_victory_qian_route",
  "boss_lan_storyboard": "brave_guy_cinematic11_boss_lan_storyboard_route",
  "victory_lan": "brave_guy_cinematic46_victory_lan_route",
  "boss_nightmare_storyboard": "brave_guy_cinematic13_boss_nightmare_storyboard_route",
  "victory_nightmare": "brave_guy_cinematic49_victory_nightmare_route",
  "boss_midKing_storyboard": "brave_guy_cinematic12_boss_midKing_storyboard_route",
  "victory_midKing": "brave_guy_cinematic48_victory_midKing_route",
  "boss_hell_storyboard": "brave_guy_cinematic06_boss_hell_storyboard_route",
  "victory_hell": "brave_guy_cinematic42_victory_hell_route",
  "boss_kabanKing_storyboard": "brave_guy_cinematic09_boss_kabanKing_storyboard_route",
  "victory_kabanKing": "brave_guy_cinematic45_victory_kabanKing_route",
  "boss_xinji_storyboard": "brave_guy_cinematic16_boss_xinji_storyboard_route",
  "victory_xinji": "brave_guy_cinematic52_victory_xinji_route",
  "boss_baguashe_storyboard": "brave_guy_cinematic03_boss_baguashe_storyboard_route",
  "victory_baguashe": "brave_guy_cinematic38_victory_baguashe_route",
  "boss_lanMgr_storyboard": "brave_guy_cinematic10_boss_lanMgr_storyboard_route",
  "victory_lanMgr": "brave_guy_cinematic47_victory_lanMgr_route",
  "boss_ganqiaoFull_storyboard": "brave_guy_cinematic04_boss_ganqiaoFull_storyboard_route",
  "victory_ganqiaoFull": "brave_guy_cinematic40_victory_ganqiaoFull_route",
  "boss_guan_storyboard": "brave_guy_cinematic05_boss_guan_storyboard_route",
  "victory_guan": "brave_guy_cinematic41_victory_guan_route",
  "boss_qianBiz_storyboard": "brave_guy_cinematic14_boss_qianBiz_storyboard_route",
  "victory_qianBiz": "brave_guy_cinematic51_victory_qianBiz_route",
  "boss_jiamangKing_storyboard": "brave_guy_cinematic08_boss_jiamangKing_storyboard_route",
  "victory_jiamangKing": "brave_guy_cinematic44_victory_jiamangKing_route",
  "boss_incubus_storyboard": "brave_guy_cinematic07_boss_incubus_storyboard_route",
  "victory_incubus": "brave_guy_cinematic43_victory_incubus_route",
  "incubus_firststrike": "brave_guy_cinematic24_incubus_firststrike_route",
  "awakening_armor_a": "brave_guy_cinematic01_awakening_armor_a_route",
  "awakening_armor_b": "brave_guy_cinematic02_awakening_armor_b_route",
  "prologue_home": "brave_guy_cinematic53_prologue_home_route",
  "prologue_dream": "brave_guy_cinematic54_prologue_dream_route"
};

const shots=Object.fromEntries(Object.entries(atlas).map(([key,name])=>[
  key,(key==='transform_reactions'?[1,2,3,4]:[1,2,3]).map(n=>'assets/runtime/lossless/pic/cinematics/'+name+'-'+n+'.webp')
]));
export function routeShots(key){return shots[key]||null;}
