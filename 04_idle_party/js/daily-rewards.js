const DAILY_COINS = 20;
const DAY_MS = 24 * 60 * 60 * 1000;
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

// All clients use the same Taipei midnight regardless of the device time zone.
export function dailyRewardDay(now = Date.now()) {
  return Math.floor((now + TAIPEI_OFFSET_MS) / DAY_MS);
}

function dailyStatus(view, now) {
  const today = dailyRewardDay(now);
  const record = view.dailyRewards;
  if (record === undefined) return {count:0, today, available:true};
  if (!Number.isSafeInteger(record?.lastDay) || !Number.isSafeInteger(record?.count) || record.count < 1) {
    return {count:0, today, available:false, message:'補給紀錄無法讀取。'};
  }
  if (record.lastDay > today) {
    return {count:record.count, today, available:false, message:'裝置日期早於領取紀錄，請確認日期。'};
  }
  if (record.lastDay === today) {
    return {count:record.count, today, available:false, message:'今天已領取，明天再來。'};
  }
  return {count:record.count, today, available:true};
}

export function prepareDailyClaim(state, now = Date.now()) {
  const status = dailyStatus(state, now);
  if (!status.available) return {ok:false, message:status.message};
  const next = {...state, coins:state.coins + DAILY_COINS,
    dailyRewards:{lastDay:status.today, count:status.count + 1}};
  return {ok:true, next, message:'已領取 ' + DAILY_COINS + ' 金幣，可在隊員養成訓練隊友。'};
}

export function renderDailyRewards(view, now = Date.now()) {
  const status = dailyStatus(view, now);
  const available = status.available && !view.readOnly;
  const hint = view.readOnly ? '請到正在遠征的分頁領取。' : status.message || '今日的隊伍補給已送達。';
  return '<section class="copy"><img src="assets/runtime/pic/services/daily.webp" alt="" style="width:100%;max-height:11rem;object-fit:cover" />' +
    '<h3>每日補給</h3><p>每日可領 <strong>' + DAILY_COINS +
    ' 金幣</strong>，用於隊員養成。台灣時間每日零時更新，缺席保留累計次數。</p>' +
    '<p>累計領取 ' + status.count + ' 次　·　持有 ' + view.coins.toLocaleString('zh-TW') + ' 金幣</p>' +
    '<p role="status">' + hint + '</p><button type="button" data-claim-daily ' +
    (available ? '' : 'disabled') + '>領取 ' + DAILY_COINS + ' 金幣</button> ' +
    '<button type="button" data-open="training">隊員養成</button></section>';
}
