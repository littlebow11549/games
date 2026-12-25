const T = {
  'zh-Hant': {
    title: '衝啊小巴隊長', part: '宇宙魔幻水晶篇', sub: '可玩樣本', adventure: '冒險', solo: '單獨挑戰', recall: '記憶', tap: '點擊抵銷', swap: '滑動抵銷', best: '最高 {n}', none: '還沒有紀錄', level: '第 {n} 關', start: '開始', next: '下一關', again: '再玩一次', map: '回地圖', resume: '繼續', pause: '暫停', sound: '音效', music: '音樂', vibrate: '震動', flash: '閃光', restart: '重新開始', close: '關閉',
    moves: '步數', seconds: '秒數', score: '分數', treasure: '寶物', bombs: '拆炸彈', round: '回合', peek: '再看一眼', hearts: '剩下 {n} 顆心', combo: '連擊', frenzy: '水晶狂熱',
    how_recall: '水晶會依序發光，照順序點回來。', how_tap: '點兩顆以上相連的同色水晶。連得越多，留下的道具越強。', how_swap: '滑動交換相鄰水晶，三顆連線就消除。四顆、五顆會留下道具。',
    how_layer: '開局先亮三秒：記住寶物和地雷在哪一格。', how_reverse: '這關有新花樣：反過來，從最後一顆點回去。', how_two: '這關有新花樣：只點金框那幾顆；發光後盤面還會旋轉。', how_bomb: '限時炸彈出現時，在旁邊消除就能拆掉。',
    look: '記住位置', dark: '蓋住了，開始！', watch: '看仔細', yours: '換你了，照順序', yoursR: '倒著點回來', yoursT: '只點金框的，照順序', turned: '盤面轉了，位置跟著轉', dig: '寶物藏在哪？挖 {n} 格', right: '答對', wrong: '順序錯了，再看一次', shuffle: '沒步可走，重新洗牌',
    found: '挖到寶物', mine: '踩到地雷', disarm: '安全拆除', defuse: '拆掉炸彈', boom: '炸彈爆了', empty: '空的',
    win: '過關', lose: '差一點', lose_moves: '步數用完了', lose_hearts: '心用完了', time: '時間到', record: '新紀錄', reach: '撐過 {n} 回合', leave: '再按一次離開',
  },
  en: {
    title: 'Go Go, Pug Captain!', part: 'The Magic Space Crystals', sub: 'Playable sample', adventure: 'Adventure', solo: 'Solo challenge', recall: 'Recall', tap: 'Tap to clear', swap: 'Swipe to match', best: 'Best {n}', none: 'No score yet', level: 'Level {n}', start: 'Start', next: 'Next level', again: 'Play again', map: 'Back to map', resume: 'Resume', pause: 'Paused', sound: 'Sound', music: 'Music', vibrate: 'Vibration', flash: 'Flashes', restart: 'Restart', close: 'Close',
    moves: 'Moves', seconds: 'Seconds', score: 'Score', treasure: 'Treasure', bombs: 'Defuse', round: 'Round', peek: 'Peek again', hearts: '{n} hearts left', combo: 'Combo', frenzy: 'Crystal frenzy',
    how_recall: 'Crystals light up one by one. Tap them back in order.', how_tap: 'Tap two or more touching crystals of one colour. Bigger groups leave stronger powers.', how_swap: 'Swipe to swap neighbours. Three in a line clears; four or five leaves a power.',
    how_layer: 'You get three seconds of light: remember where the treasure and mines are.', how_reverse: 'New twist: go backwards, last crystal first.', how_two: 'New twist: tap only the gold frames, and the board may turn.', how_bomb: 'Clear next to a time bomb to defuse it.',
    look: 'Remember the spots', dark: 'Lights out. Go!', watch: 'Watch closely', yours: 'Your turn, in order', yoursR: 'Now tap them backwards', yoursT: 'Gold frames only, in order', turned: 'The board turned, spots moved too', dig: 'Where is the treasure? Dig {n}', right: 'Correct', wrong: 'Wrong order, watch again', shuffle: 'No moves left, reshuffling',
    found: 'Treasure', mine: 'Mine hit', disarm: 'Mine cleared', defuse: 'Bomb defused', boom: 'Bomb went off', empty: 'Empty',
    win: 'Level clear', lose: 'So close', lose_moves: 'Out of moves', lose_hearts: 'Out of hearts', time: 'Time is up', record: 'New best', reach: 'Cleared {n} rounds', leave: 'Press again to leave',
  },
  ja: {
    title: '突撃！パグ隊長', part: '宇宙の魔法クリスタル編', sub: '試遊サンプル', adventure: 'アドベンチャー', solo: 'モード別チャレンジ', recall: '記憶', tap: 'タップ消し', swap: 'スワイプ消し', best: 'ベスト {n}', none: '記録なし', level: 'レベル {n}', start: 'スタート', next: '次のレベル', again: 'もう一度', map: 'マップへ', resume: '続ける', pause: '一時停止', sound: '効果音', music: '音楽', vibrate: '振動', flash: '光の演出', restart: '最初から', close: '閉じる',
    moves: '手数', seconds: '残り秒', score: 'スコア', treasure: '宝', bombs: '解除', round: 'ラウンド', peek: 'もう一度見る', hearts: '残りハート {n}', combo: 'コンボ', frenzy: 'フィーバー',
    how_recall: 'クリスタルが順番に光ります。同じ順番でタップしましょう。', how_tap: '同じ色が2個以上つながった所をタップ。多いほど強いアイテムが残ります。', how_swap: '隣と入れ替えて3個そろえると消えます。4個、5個でアイテムが残ります。',
    how_layer: '最初の3秒で、宝と地雷の場所を覚えましょう。', how_reverse: '新ルール：最後に光った所から逆にタップします。', how_two: '新ルール：金の枠だけをタップ。盤面が回ることもあります。', how_bomb: '時限爆弾は隣を消すと解除できます。',
    look: '場所を覚えて', dark: '消灯。スタート！', watch: 'よく見て', yours: '順番にタップ', yoursR: '逆の順番でタップ', yoursT: '金の枠だけ順番に', turned: '盤面が回りました', dig: '宝はどこ？ {n}マス選ぼう', right: '正解', wrong: '順番が違います。もう一度', shuffle: '動かせないので並べ替えます',
    found: '宝を発見', mine: '地雷です', disarm: '地雷を撤去', defuse: '爆弾を解除', boom: '爆発しました', empty: '空でした',
    win: 'クリア', lose: 'おしい', lose_moves: '手数がなくなりました', lose_hearts: 'ハートがなくなりました', time: '時間切れ', record: '新記録', reach: '{n}ラウンド達成', leave: 'もう一度押すと終了',
  },
};
const ask = (new URLSearchParams(location.search).get('lang') || navigator.language || 'en').toLowerCase();
export const lang = ask.startsWith('zh') ? 'zh-Hant' : ask.startsWith('ja') ? 'ja' : 'en';
export const t = (k, v = {}) => (T[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n]);
export const table = T;
