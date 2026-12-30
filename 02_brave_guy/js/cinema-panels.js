// First edition WebP sheets, 1024 x 1536. Each pair brackets the actual
// horizontal gutter [start,end). Do not apply these to the later route art.
export const gutters = {
  awakening_armor_a: [508,515,987,994],
  awakening_armor_b: [435,446,924,935],
  boss_baguashe_storyboard: [511,514,1021,1024],
  boss_ganqiaoFull_storyboard: [508,511,1022,1026],
  boss_guan_storyboard: [510,513,1022,1025],
  boss_hell_storyboard: [509,512,1021,1024],
  boss_incubus_storyboard: [509,512,1020,1023],
  boss_jiamangKing_storyboard: [508,512,1021,1025],
  boss_kabanKing_storyboard: [509,512,1022,1025],
  boss_lanMgr_storyboard: [508,511,1022,1025],
  boss_lan_storyboard: [509,512,1021,1024],
  boss_midKing_storyboard: [510,513,1022,1025],
  boss_nightmare_storyboard: [509,512,1021,1024],
  boss_qianBiz_storyboard: [508,513,1020,1026],
  boss_qian_storyboard: [510,513,1020,1025],
  boss_xinji_storyboard: [507,510,1020,1024],
  defeat_storyboard: [506,513,1019,1025],
  incubus_firststrike: [508,514,1020,1024],
  victory_baguashe: [509,514,1020,1024],
  victory_folaidiKing: [508,513,1019,1023],
  victory_ganqiaoFull: [508,512,1021,1024],
  victory_guan: [518,523,1024,1029],
  victory_hell: [507,514,1020,1027],
  victory_incubus: [504,513,1018,1028],
  victory_jiamangKing: [507,514,1021,1028],
  victory_kabanKing: [507,513,1022,1027],
  victory_lan: [509,513,1020,1025],
  victory_lanMgr: [506,512,1019,1024],
  victory_midKing: [509,513,1021,1025],
  victory_nightmare: [507,515,1020,1028],
  victory_qian: [508,515,1020,1027],
  victory_qianBiz: [532,537,1056,1062],
  victory_xinji: [510,513,1022,1026],
};

export function panelBounds(file, row, height) {
  const cuts = gutters[file];
  if (!cuts) return [0, height];
  const top = row === 0 ? 0 : cuts[row * 2 - 1];
  const bottom = row === 2 ? 1536 : cuts[row * 2];
  const y = Math.round(top * height / 1536);
  return [y, Math.round(bottom * height / 1536) - y];
}

// Keep the sharp panel between the controls and the current translated caption.
export function pictureArea(header, caption, h) {
  const top = Math.max(h*.14, header.offsetTop + header.offsetHeight + 8);
  const bottom = (caption.offsetTop || h*.75) - 10;
  return [top, Math.max(1, bottom - top)];
}
