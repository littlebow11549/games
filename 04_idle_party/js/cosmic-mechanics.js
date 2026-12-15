// Player-only prototype. All costs and payouts are held in this playthrough's cosmic ledger.
export const COSMIC_ELEMENTS = {
  wind:{name:'風',description:'順著節點的主相或副相飛行，通關時多帶回 1 星塵。'},
  tide:{name:'海潮',description:'解決本節點後回復 1 穩定，最高回到本次上限。'},
  flame:{name:'焰火',description:'燃燒 1 穩定，立即增加 1 共鳴。'},
  rock:{name:'山岩',description:'為下一節點留下岩盾，擋下屬性不合造成的 1 穩定損失。'},
  forest:{name:'森林',description:'埋下一枚星種，在下一節點增加 1 共鳴。'},
  thunder:{name:'雷霆',description:'在最後的首領節點追加 2 共鳴。'}
};

export const COSMIC_REGIONS = {
  shoal:{name:'月引潮汐帶',terrain:'潮水懸在群星之間，空出的淺灘只維持一個潮間。',boss:'負月潮鯨',
    goal:'穿過風口與引潮灣，讓潮鯨載走失控的月環。',requires:null,target:4,reward:{dust:4,cores:1},
    nodes:[
      {name:'潮上風口',hint:'橫風托住船首，潮水會把偏離的小舟送回。',favored:['wind','tide']},
      {name:'引潮灣',hint:'依月引推動潮水，或用岩柱固定航路。',favored:['tide','rock']},
      {name:'負月潮鯨',hint:'岩錨可接住月環，側風可扳正鯨背。',favored:['rock','wind']}
    ]},
  forge:{name:'赤核熔環',terrain:'碎星沿赤熱熔環流轉，帶電礦脊在火海中升起。',boss:'熔核巡衛',
    goal:'重燃星爐並截斷巡衛的充能，使熔環回到穩定軌道。',requires:'shoal',target:5,reward:{dust:6,cores:1},
    nodes:[
      {name:'寂火爐口',hint:'火舌能重燃爐膛，礦岩可以導熱。',favored:['flame','rock']},
      {name:'浮礦脊',hint:'山岩能架起礦橋，雷霆能接通礦脈。',favored:['rock','thunder']},
      {name:'熔核巡衛',hint:'巡衛正準備充能，截住電弧或引燃廢熱。',favored:['thunder','flame']}
    ]},
  canopy:{name:'枝冠雷海',terrain:'倒懸的樹根跨越雲海，風將種子送往雷暴中的空島。',boss:'天冠雷鹿',
    goal:'接通孤島的根脈，讓雷鹿將積電引回種床。',requires:'forge',target:6,reward:{dust:8,cores:2},
    nodes:[
      {name:'懸根種床',hint:'以森林喚醒種床，或借風散種。',favored:['forest','wind']},
      {name:'回旋冠層',hint:'順著上升風抵達樹梢，也可循林根攀升。',favored:['wind','forest']},
      {name:'天冠雷鹿',hint:'鹿角蓄滿電荷，引雷入樹或以水脈導流。',favored:['thunder','tide']}
    ]}
};

export const COSMIC_BLUEPRINTS = {
  beacon:{name:'引星燈塔',description:'每次挑戰以 1 共鳴起步。',cost:{dust:4,cores:1}},
  sanctuary:{name:'鎮界岩臺',description:'每次挑戰以 4 穩定起步，上限也提高至 4。',cost:{dust:4,cores:1}},
  loom:{name:'織塵環',description:'每次通關額外取得 2 星塵。',cost:{dust:6,cores:1}}
};

const fail = message => ({ok:false,message});
const freshLedger = () => ({version:1,revision:0,resources:{dust:0,cores:0},clears:{},world:null,run:null});
const owns = (table,key) => typeof key==='string' && Object.hasOwn(table,key);

// A missing ledger is an old save. Viewing it incurs neither a charge nor a save mutation.
export function cosmicStatus(state) {
  const ledger = structuredClone(state.cosmicLedger ?? freshLedger());
  const run = ledger.run;
  const node = run?.status==='active' ? structuredClone(COSMIC_REGIONS[run.regionId]?.nodes[run.step] ?? null) : null;
  return {...ledger,node};
}

function resolveNode(ledger,element) {
  const run = ledger.run;
  const region = COSMIC_REGIONS[run.regionId];
  const node = region.nodes[run.step];
  const final = run.step===region.nodes.length-1;
  const match = node.favored.indexOf(element);
  const gain = (match===0 ? 2 : match===1 ? 1 : 0) + Number(run.seed) +
    Number(element==='flame') + (final && element==='thunder' ? 2 : 0);
  const before = run.stability;
  if (match<0 && !run.shield) run.stability--;
  if (element==='flame') run.stability--;
  if (element==='tide') run.stability++;
  run.stability = Math.max(0,Math.min(run.maxStability,run.stability));
  run.resonance += gain;
  if (element==='wind' && match>=0) run.bonusDust++;
  run.shield = element==='rock';
  run.seed = element==='forest';
  run.step++;
  const difference = run.stability-before;
  run.last = node.name+'・'+COSMIC_ELEMENTS[element].name+'：共鳴 +'+gain+'，穩定 '+(difference>=0?'+':'')+difference+'。';
  if (!run.stability || (final && run.resonance<region.target)) {
    run.status='lost';
    run.last+=run.stability ? '共鳴未達標，免費返回再挑戰。' : '星軌失穩，小隊安全撤回。';
  } else if (final) {
    run.status='won';
    run.receipt={dust:region.reward.dust+run.bonusDust+(ledger.world==='loom'?2:0),cores:region.reward.cores};
    ledger.resources.dust+=run.receipt.dust;
    ledger.resources.cores+=run.receipt.cores;
    ledger.clears[run.regionId]=(ledger.clears[run.regionId] ?? 0)+1;
    run.last+='星域通關，已取得 '+run.receipt.dust+' 星塵與 '+run.receipt.cores+' 界核。';
  }
  return run.last;
}

// Compare revision and run identity to reject duplicate touches and stale choices.
// All edits below are to a detached draft; the host saves the single returned ledger atomically.
export function cosmicCommand(state,type,payload={}) {
  if (state.readOnly) return fail('請在可寫入的分頁操作。');
  const current = state.cosmicLedger ?? freshLedger();
  if (current.version!==1) return fail('這份星域紀錄的版本無法操作。');
  if (!payload || !Number.isSafeInteger(payload.revision) || payload.revision!==current.revision)
    return fail('星域進度已更新，請依目前畫面重新選擇。');
  const ledger=structuredClone(current);
  const run=ledger.run;
  let message;
  if (type==='cosmicStart') {
    if (!owns(COSMIC_REGIONS,payload.regionId)) return fail('請選擇星域。');
    if (run?.status==='active') return fail('請先完成或撤離目前星域。');
    const region=COSMIC_REGIONS[payload.regionId];
    if (region.requires && !ledger.clears[region.requires]) return fail('請先通過前一星域。');
    const maximum=ledger.world==='sanctuary'?4:3;
    ledger.run={id:'cosmic-'+(ledger.revision+1),regionId:payload.regionId,status:'active',step:0,
      stability:maximum,maxStability:maximum,resonance:ledger.world==='beacon'?1:0,bonusDust:0,
      shield:false,seed:false,last:'',receipt:null};
    message='已進入'+region.name+'。';
  } else if (type==='cosmicBuild') {
    if (!owns(COSMIC_BLUEPRINTS,payload.blueprintId)) return fail('請選擇世界構築。');
    if (run?.status==='active') return fail('請先返回星門再調整世界。');
    if (ledger.world===payload.blueprintId) return fail('目前已使用這項構築。');
    const plan=COSMIC_BLUEPRINTS[payload.blueprintId];
    if (ledger.resources.dust<plan.cost.dust || ledger.resources.cores<plan.cost.cores) return fail('星域資源不足。');
    ledger.resources.dust-=plan.cost.dust;
    ledger.resources.cores-=plan.cost.cores;
    ledger.world=payload.blueprintId;
    message='已建成'+plan.name+'。';
  } else if (type==='cosmicLeave' || type==='cosmicChoose') {
    if (!run || payload.runId!==run.id) return fail('這次挑戰已結束或變更。');
    if (type==='cosmicLeave') {
      ledger.run=null;
      message='已返回星門。';
    } else {
      if (run.status!=='active' || !owns(COSMIC_ELEMENTS,payload.element)) return fail('目前無法施放這種屬性。');
      message=resolveNode(ledger,payload.element);
    }
  } else return fail('未知的星域指令。');
  ledger.revision++;
  state.cosmicLedger=ledger;
  return {ok:true,message};
}
