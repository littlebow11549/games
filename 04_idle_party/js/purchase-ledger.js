import {STONE_PACKS} from './shop.js?v=20261215-R3.3';

const packFor = id => STONE_PACKS.find(pack => pack.id === id);
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
const validId = id => (typeof id === 'string' && id.length > 0 && id.length <= 160) || (Number.isSafeInteger(id) && id > 0);
const fail = message => ({ok:false,message});

export function purchaseCommand(state,type,payload) {
  if (!state.deviceUid || state.deviceUid !== payload.uid) return fail('購石申請與此遊玩編號不符。');
  const ledger = state.purchaseLedger ??= {after:0,outbox:null,submitted:[],notices:[]};
  if (type === 'purchaseStage') {
    if (!packFor(payload.pack) || !uuid.test(payload.requestId)) return fail('購買方案無效。');
    if (ledger.outbox) return fail('上一筆申請正在傳送，恢復連線後會自動重試。');
    ledger.outbox = {pack:payload.pack,requestId:payload.requestId};
    return {ok:true,message:'購買申請已暫存，連線後會送交審核。'};
  }
  if (type === 'purchaseSent') {
    const order = ledger.outbox, record = payload.purchase;
    if (!order || order.requestId !== payload.requestId || !record || !validId(record.id) ||
        record.pack_id !== order.pack || record.amount !== packFor(order.pack).stones ||
        !['pending','approved'].includes(record.status)) return fail('購買申請回執不符。');
    ledger.outbox = null;
    if (!ledger.submitted.some(item => item.id === record.id) && record.status === 'pending')
      ledger.submitted.push({id:record.id,pack:record.pack_id});
    return {ok:true,message:'購買申請已送出。'};
  }
  if (type === 'purchaseApply') {
    if (!Array.isArray(payload.rows)) return fail('核准紀錄格式有誤。');
    let after = ledger.after, balance = state.stones ?? 0;
    const notices = [];
    for (const row of payload.rows) {
      if (!row || !Number.isSafeInteger(row.sequence) || row.sequence < 1) return fail('核准序號有誤。');
      if (row.sequence <= ledger.after) continue;
      if (row.sequence !== after+1 || !validId(row.id) || !packFor(row.pack_id) ||
          !Number.isSafeInteger(row.amount) || row.amount < 1 ||
          !Number.isSafeInteger(balance + row.amount)) return fail('購石核准明細不連續或無效。');
      after = row.sequence;
      balance += row.amount;
      notices.push({id:row.id,sequence:after,pack:row.pack_id,amount:row.amount});
    }
    ledger.notices.push(...notices);
    const received = new Set(notices.map(item=>item.id));
    ledger.submitted = ledger.submitted.filter(item=>!received.has(item.id));
    ledger.after = after;
    state.stones = balance;
    return {ok:true,message:'核准購石已入帳。'};
  }
  if (type === 'purchaseAcknowledge') {
    if (ledger.notices[0]?.sequence !== payload.sequence) return fail('通知已更新。');
    ledger.notices.shift();
    return {ok:true,message:'已閱讀購買通知。'};
  }
  return fail('未知的購石操作。');
}
