// This sandbox owns its own fictional accounts and never opens a game save.
const storageKey = 'star-journey.admin.demo-ledger.v1';
const administrator = '示範管理員';
const seedBatch = 'DEMO-WELCOME';
const success = (message, duplicate = false) => ({ok:true, message, duplicate});
const failure = message => ({ok:false, message});
const receiptId = (batchId, playerId) => batchId + '/' + playerId;

function record(state, action, batch, player, amount, at) {
  state.audit.unshift({
    id:[action, batch.id, player?.id ?? 'all'].join('/'),
    action, batchId:batch.id, playerId:player?.id ?? null,
    actor:player?.name ?? administrator, amount, at
  });
}

function createSample() {
  const createdAt = '2026-12-01T02:00:00.000Z';
  const readAt = '2026-12-01T02:12:00.000Z';
  const accounts = [
    ['霧橋旅人',100], ['海岸郵差',40], ['山嶺嚮導',70], ['夜行星客',0],
    ['河灣書記',0], ['風林採藥人',0], ['峽口信差',0], ['望塔學徒',0],
    ['流光商旅',0], ['松原守燈人',0], ['南門貨郎',0], ['溪谷畫師',0]
  ];
  const players = accounts.map(([name, stones], i) => ({id:'DEMO-' + (1001+i), name, stones}));
  const batch = {id:seedBatch, reason:'驛站開放紀念', reasonCode:'activity', body:'感謝參與驛站開放活動。',
    amount:100, playerIds:players.slice(0,3).map(p => p.id), createdAt};
  const state = {version:1, players, batches:[batch], deliveries:[], audit:[]};
  creditBatch(state, batch);
  state.deliveries[0].readAt = readAt;
  record(state,'read',batch,players[0],batch.amount,readAt);
  return state;
}

function load() {
  const data = localStorage.getItem(storageKey);
  if (data === null) return createSample();
  const state = JSON.parse(data);
  if (state?.version !== 1 || !['players','batches','deliveries','audit'].every(key => Array.isArray(state[key]))) {
    throw new Error('Invalid demo ledger');
  }
  return state;
}

function snapshot() {
  try { return load(); }
  catch { return {players:[], batches:[], deliveries:[], audit:[], error:'無法讀取此裝置的後台示範資料。'}; }
}

// localStorage supplies synchronous UI snapshots. Each writer reads the authoritative
// transaction record because another tab's localStorage mirror may still be stale.
async function change(operation) {
  try {
    return await new Promise((resolve, reject) => {
      const request = indexedDB.open(storageKey + '.transactions', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('ledger');
      request.onerror = () => reject(request.error);
      let blocked = false;
      request.onblocked = () => { blocked = true; reject(new Error('Demo ledger blocked')); };
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) { db.close(); return; }
        const tx = db.transaction('ledger','readwrite');
        const store = tx.objectStore('ledger');
        const current = store.get('state');
        let result, previous, written;
        current.onsuccess = () => {
          try {
            previous = current.result ?? localStorage.getItem(storageKey);
            const state = previous == null ? createSample() : JSON.parse(previous);
            result = operation(state);
            if (result.ok && !result.duplicate) {
              const next = JSON.stringify(state);
              store.put(next,'state');
              localStorage.setItem(storageKey,next);
              written = next;
            } else if (current.result && localStorage.getItem(storageKey) !== previous) {
              localStorage.setItem(storageKey,previous);
            }
          } catch { tx.abort(); }
        };
        tx.oncomplete = () => { db.close(); resolve(result); };
        tx.onabort = () => {
          db.close();
          try {
            if (written && localStorage.getItem(storageKey) === written) {
              if (previous == null) localStorage.removeItem(storageKey);
              else localStorage.setItem(storageKey,previous);
            }
          } finally { reject(tx.error); }
        };
      };
    });
  } catch {
    return failure('無法儲存示範資料，請檢查瀏覽器儲存空間後重試。');
  }
}

function creditBatch(state, batch) {
  record(state,'send',batch,null,batch.amount,batch.createdAt);
  const deliveries = batch.playerIds.map(playerId => {
    const player = state.players.find(item => item.id === playerId);
    player.stones += batch.amount;
    record(state,'credit',batch,player,batch.amount,batch.createdAt);
    return {id:receiptId(batch.id,playerId), batchId:batch.id, playerId,
      amount:batch.amount, reason:batch.reason, reasonCode:batch.reasonCode, body:batch.body,
      createdAt:batch.createdAt, creditedAt:batch.createdAt, claimedAt:batch.createdAt, readAt:null};
  });
  state.deliveries.unshift(...deliveries);
}

function send(input) {
  const {batchId, playerIds, amount, reason, reasonCode, body = ''} = input ?? {};
  return change(state => {
    if (typeof batchId !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(batchId)) return failure('請提供有效的批次識別碼。');
    if (!Array.isArray(playerIds) || !playerIds.length || playerIds.length > 200) return failure('每批請選擇 1 至 200 位示範玩家。');
    if (playerIds.some(id => !state.players.some(player => player.id === id))) return failure('派發名單含有未知的示範帳戶。');
    const ids = [...new Set(playerIds)].sort();
    const value = typeof amount === 'string' && /^\d+$/.test(amount) ? Number(amount) : amount;
    if (!Number.isSafeInteger(value) || value < 1 || value > 10000) return failure('每人派發數量須為 1 至 10,000 的整數。');
    if (value * ids.length > 100000) return failure('每批派發總額上限為 100,000 星石。');
    const note = typeof reason === 'string' ? reason.trim() : '';
    if (!note || [...note].length > 80) return failure('請填寫 1 至 80 字的通知標題。');
    if (!['activity','maintenance','compensation','other'].includes(reasonCode)) return failure('請選擇有效的派發原因。');
    if (typeof body !== 'string' || [...body.trim()].length > 240) return failure('通知內文最多 240 字。');
    const message = body.trim();
    const existing = state.batches.find(entry => entry.id === batchId);
    if (existing) {
      const same = existing.amount === value && existing.reason === note && existing.reasonCode === reasonCode && existing.body === message &&
        ids.join() === [...existing.playerIds].sort().join();
      return same ? success('這批派發已完成。', true) : failure('這個批次識別碼已用於另一筆派發。');
    }
    if (state.players.some(player => ids.includes(player.id) && !Number.isSafeInteger(player.stones + value))) {
      return failure('示範帳戶餘額已達上限。');
    }
    const createdAt = new Date().toISOString();
    const batch = {id:batchId, amount:value, reason:note, reasonCode, body:message, playerIds:ids, createdAt};
    state.batches.unshift(batch);
    creditBatch(state, batch);
    return success('已存入 ' + ids.length + ' 位示範玩家的錢包，並寄出入帳通知。');
  });
}

function read(input) {
  const {deliveryId} = input ?? {};
  return change(state => {
    const delivery = state.deliveries.find(item => item.id === deliveryId);
    if (!delivery) return failure('找不到這封示範郵件。');
    if (delivery.readAt) return success('這封郵件已讀。', true);
    const player = state.players.find(item => item.id === delivery.playerId);
    const batch = state.batches.find(item => item.id === delivery.batchId);
    if (!player || !batch) return failure('派發批次或示範帳戶不存在。');
    delivery.readAt = new Date().toISOString();
    record(state,'read',batch,player,delivery.amount,delivery.readAt);
    return success('已標記為已讀。');
  });
}

export const demoLedger = {snapshot, send, read, claim:read};
