const apiRoot = '/ops/v1';

function serviceError(status, message, payload) {
  const error = new Error(message);
  error.status = status;
  if (typeof payload?.error_code === 'string') error.code = payload.error_code;
  if (typeof payload?.request_id === 'string') error.requestId = payload.request_id;
  return error;
}

const httpMessages = {
  401:'憑證無效或已到期，請重新連線。',
  403:'目前的管理角色沒有執行此操作的權限。',
  404:'星石服務找不到這項記錄。',
  409:'這個指令識別碼已用於其他派發內容。',
  422:'星石服務未接受這筆資料，請檢查輸入內容。',
  429:'送出過於頻繁，請稍後重試。'
};

function batchFrom(grant, recipients = []) {
  return {
    id:grant.grant_id, reason:grant.title, reasonCode:grant.reason_code, body:grant.body,
    amount:grant.amount, playerIds:recipients.map(row => row.public_uid), createdAt:grant.created_at,
    recipientCount:grant.recipient_count, totalAmount:grant.total_stones, state:grant.state
  };
}

function detailFrom(grant) {
  const batch = batchFrom(grant, grant.recipients);
  const audit = [{
    id:batch.id, batchId:batch.id, playerId:null, actor:grant.actor, action:'send',
    amount:batch.totalAmount, at:grant.created_at
  }];
  const deliveries = grant.recipients.map(row => {
    const delivery = {
      id:row.message_id, batchId:batch.id, playerId:row.public_uid, amount:row.credited_stones,
      reason:batch.reason, createdAt:row.delivered_at, creditedAt:row.delivered_at, readAt:row.first_read_at,
      balanceAfter:row.balance_after, walletVersion:row.wallet_version, entryId:row.entry_id, messageId:row.message_id
    };
    audit.push({
      id:row.entry_id, batchId:batch.id, playerId:row.public_uid, actor:'星石帳本', action:'credit',
      amount:row.credited_stones, at:row.delivered_at
    });
    if (row.first_read_at) audit.push({
      id:row.message_id, batchId:batch.id, playerId:row.public_uid, actor:row.public_uid,
      action:'read', amount:row.credited_stones, at:row.first_read_at
    });
    return delivery;
  });
  audit.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return {batches:[batch], deliveries, audit};
}

export function createServiceClient(token) {
  const authorization = 'Bearer ' + token;

  async function request(path, options = {}) {
    let response;
    let data;
    try {
      response = await fetch(apiRoot + path, {
        method:options.method || 'GET', mode:'same-origin', credentials:'same-origin', redirect:'error', cache:'no-store',
        headers:{Accept:'application/json', Authorization:authorization, ...options.headers}, body:options.body, signal:options.signal
      });
      try { data = await response.json(); } catch {}
    } catch {
      throw serviceError(0, '無法連線至星石服務，請檢查連線後重試。');
    }
    if (!response.ok) throw serviceError(response.status, httpMessages[response.status] || '星石服務暫時無法完成請求。', data);
    if (!data || typeof data !== 'object') throw serviceError(502, '星石服務回傳了無法辨識的資料。');
    return data;
  }

  return {
    async connect() {
      const session = await request('/session');
      if (session.mode !== 'service' || !['issuer','viewer'].includes(session.role))
        throw serviceError(502, '無法確認星石服務回傳的管理角色。');
      return session;
    },
    async memoryArchives(uid, offset, signal) {
      return request('/memory-archives?' + new URLSearchParams({public_uid:uid,offset}),{signal});
    },
    async lookup(id) {
      const {players} = await request('/players?' + new URLSearchParams({public_uid:id}));
      const player = players.find(p => p.public_uid === id);
      return player ? {id:player.public_uid, name:player.public_uid, stones:player.balance} : null;
    },
    async batches() {
      const batches = new Map();
      let offset = 0;
      while (true) {
        const page = await request('/grants?offset=' + offset);
        for (const grant of page.grants) batches.set(grant.grant_id, batchFrom(grant));
        if (!page.grants.length || page.grants.length < page.limit) break;
        offset += page.grants.length;
      }
      return {batches:[...batches.values()], deliveries:[], audit:[]};
    },
    async detail(id) {
      return detailFrom(await request('/grants/' + encodeURIComponent(id)));
    },
    async send({batchId, playerIds, amount, reason, reasonCode, body}) {
      const grant = await request('/grants', {
        method:'POST', headers:{'Idempotency-Key':batchId, 'Content-Type':'application/json'},
        body:JSON.stringify({public_uids:playerIds, amount, reason_code:reasonCode, title:reason, body})
      });
      if (!grant.grant_id) throw serviceError(502, '星石服務未提供派發單號，可使用同一識別碼重試。');
      return {ok:true, batchId:grant.grant_id, duplicate:grant.duplicate === true};
    }
  };
}
