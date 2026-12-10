// 網址參數。只有 ?dev=all 會開啟評測模式；其他參數都是測試或預覽用，預設畫面不受影響。
const QUALITY = new Set(['low', 'high']);
const DIFFICULTY = new Set(['easy', 'normal', 'hard']);

export function parseFlags(search = '') {
  const p = new URLSearchParams(search);
  const handheld = p.get('handheld');
  const motion = p.get('motion');
  return {
    dev: p.get('dev') === 'all',
    // ?handheld=1／0：桌機上模擬手持裝置（測試直式閘門）
    handheld: handheld === '1' ? true : handheld === '0' ? false : null,
    // ?motion=reduce：不靠系統設定也能測減少動態
    reducedMotion: motion === 'reduce' ? true : motion === 'full' ? false : null,
    quality: QUALITY.has(p.get('quality')) ? p.get('quality') : 'high',
    difficulty: DIFFICULTY.has(p.get('diff')) ? p.get('diff') : 'normal',
    cam: p.get('cam') === 'iso' ? 'iso' : 'default',
  };
}
