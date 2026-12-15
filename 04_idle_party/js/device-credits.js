// A successful session command publishes these receipts and the star-stone balance in one save.
const amountOK = n => Number.isSafeInteger(n) && n > 0;
const hashId = /^gh_[a-f0-9]{64}$/;
const txId = /^tx_[a-f0-9]{32}$/;

export function applyDeviceCredits(state,{publicUid,github=[],credits=[]}) {
  if (state.dev || !/^SJ-[A-F0-9]{16}$/.test(publicUid) || state.deviceUid !== publicUid)
    return {ok:false,message:'派發編號與目前遊玩裝置不符。'};
  const previous=state.deviceCredits ?? {publicUid,serviceVersion:state.creditFloor?.serviceVersion || 0,serviceStones:0,serviceCount:0,githubStones:0,githubIds:[],recent:[]};
  if (previous.publicUid!==publicUid || !Array.isArray(github) || !Array.isArray(credits))
    return {ok:false,message:'派發收件資料不符。'};
  const creditedIds=new Set(previous.githubIds);
  const retiredIds=new Set(state.creditFloor?.githubIds || []);
  const recent=[];
  let version=previous.serviceVersion, service=0, issued=0, serviceCount=0;
  for (const row of credits) {
    if (!row || !txId.test(row.entry_id) || !/^gr_[a-f0-9]{32}$/.test(row.grant_id) ||
        !amountOK(row.wallet_version) || !amountOK(row.credited_stones))
      return {ok:false,message:'服務端的星石明細無法驗證。'};
    if (row.wallet_version<=previous.serviceVersion) continue;
    if (row.wallet_version!==version+1) return {ok:false,message:'收件順序已變，請重新同步。'};
    version=row.wallet_version;
    service+=row.credited_stones;
    serviceCount++;
    recent.push({source:'service',id:row.grant_id,amount:row.credited_stones});
  }
  for (const row of github) {
    if (!row || !hashId.test(row.id) || !amountOK(row.amount))
      return {ok:false,message:'公開派發明細無法驗證。'};
    if (creditedIds.has(row.id) || retiredIds.has(row.id)) continue;
    creditedIds.add(row.id);
    issued+=row.amount;
    recent.push({source:'github',id:row.id,amount:row.amount});
  }
  const amount=service+issued;
  if (!Number.isSafeInteger((state.stones??0)+amount) || !Number.isSafeInteger(previous.githubStones+issued) ||
      !Number.isSafeInteger(previous.serviceStones+service)) return {ok:false,message:'星石數量已達上限。'};
  if (recent.length) {
    state.stones=(state.stones??0)+amount;
    state.deviceCredits={publicUid,serviceVersion:version,serviceCount:(previous.serviceCount||0)+serviceCount,
      serviceStones:previous.serviceStones+service,githubStones:previous.githubStones+issued,githubIds:[...creditedIds],
      recent:recent.reverse().concat(previous.recent||[]).slice(0,32)};
  }
  return {ok:true,appliedCount:recent.length,appliedStones:amount,message:amount?'GM 派發星石已入帳。':'派發紀錄已同步。'};
}
