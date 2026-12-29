// The game plays its earlier soundtrack, with the new song only while transformed (the user's choice on 2026-12-29). ?music=new plays all eleven AR-093 songs; ?music=old none.
const at=f=>'assets/runtime/audio/music/brave_guy_'+f+'.ogg';
const corridor=at('bgm22_stage_1_1_school_corridor_ar093_loop_v02');
export const NEW_MUSIC={
  bgm_title:at('bgm38_title_ar093_loop_v02'),
  bgm_talk:at('bgm37_talk_ar093_loop_v02'),
  bgm_brave:at('bgm15_brave_ar093_loop_v02'),
  bgm_battle:corridor,
  bgm_stage_1_0:at('bgm21_stage_1_0_dorm_ar093_loop_v02'),
  bgm_stage_1_1:corridor,
  bgm_stage_2_1:at('bgm26_stage_2_1_dark_forest_ar093_loop_v02'),
  bgm_boss_folaidiKing:at('bgm04_boss_folaidiKing_ar093_loop_v02'),
  bgm_boss_qian:at('bgm12_boss_qian_ar093_loop_v02'),
  bgm_boss_lan:at('bgm09_boss_lan_ar093_loop_v01'),
  bgm_boss_midKing:at('bgm11_boss_midKing_ar093_loop_v02'),
  bgm_boss_guan:at('bgm06_boss_guan_ar093_loop_v02'),
};
const CHOSEN=['bgm_brave'];
export function previewMusic(manifest,search=globalThis.location?.search??''){
  const pick=new URLSearchParams(search).get('music');
  if(pick==='old')return manifest;
  const songs=pick==='new'?NEW_MUSIC:Object.fromEntries(CHOSEN.map(k=>[k,NEW_MUSIC[k]]));
  return {...manifest,audio:{...manifest.audio,...songs}};
}
