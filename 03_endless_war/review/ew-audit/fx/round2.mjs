// 第二輪只追加識別碼，舊的判定與備註沿用。origin 記錄觸發演出的模組，source 是實際播放的檔案。
export function appendRound2(add,heroes) {
 const clip=(key,group,role,name,origin,description,kind)=>
  add(group,role,'r2-'+key,name,'video','review/ew-audit/fx/clips/'+key+'.mp4',description,{origin,fresh:true},kind);
 const rooms=[
  ['1-1','stage11-art','中央車站',{plaza:'站前廣場・斜光與格柵投影',tower:'交通塔・鋼架與海面反光'}],
  ['1-2','city-layer','城區',{westplant:'西廠・爐光與機件投影',boss:'決戰平台・熱色光帶與海面'}],
  ['2-1','tide-art','潮汐港',{harbor:'港口・斜射光與淺灘漣漪',canal:'運河・水霧與水道邊界'}],
  ['2-2','tide-ruins','潮汐遺跡',{atrium:'遺跡中庭・波紋與迴廊',tidehall:'潮汐大廳・水面折光與石柱'}],
  ['3-1','storm-city','風暴城',{mill:'風車區・風雨與雷擊',track:'軌道區・電光與風場'}],
  ['3-2','tower-art','雷塔',{drumhall:'鼓廳・風眼與閃光',summit:'塔頂・雷雲與平台'}],
  ['4-1','mine-art','礦區',{pit:'礦坑・碎礦光與浮塵',conveyor:'輸送帶・機件與坑道光',shaft:'豎井・礦道浮塵與微光'}],
  ['4-2','forge-art','熔爐',{forge:'鍛造台・坩堝熱光與流動熔岩',boss:'核心戰區・環狀爐體與熔岩池'}],
  ['5-1','eye-art','崑崙',{lightbridge:'光橋・雲海日夜交替',shadowpath:'暗道・晝夜陰影與霧色',core:'核心・光柱與天空交替'}],
  ['5-2','rings-art','崑崙環道',{midW:'西環・金柱與暮色',boss:'暗核・環光與雲海'}],
  ['6-1','mirror-depths','鏡淵',{belltower:'鐘樓・鏡鐘擺動與環境光'}]
 ];
 for(const [id,mod,title,shots] of rooms){
  const note={
   1:'固定鏡位，移動角色位置對照照明與遮擋，不檢視步態。',
   2:'固定鏡位，移動角色位置對照水面。未模擬跨房間行走。',
   3:'定時在左右兩側呼叫落雷，使用關卡當前的風雨與雲層。',
   4:'實際房間內的循環，未觸發全部採礦及戰鬥事件。',
   5:'為方便對照，加快日夜變化，一輪從晝至夜再回晝。',
   6:'在關卡中改用近距鏡頭，查看敲鐘前的擺動。'
  }[id[0]];
  for(const [key,name] of Object.entries(shots)){
   clip(id+'-'+key,'關卡合成',id+' '+title,name,'js/world/'+mod+'.js','原遊戲房間 '+key+'，固定步進錄製。'+note,'遊戲場景錄製');
  }
 }
 for(const [key,name] of Object.entries({frag2:'港口記憶・浮船起伏',frag3:'列車記憶・倒行機車',frag4:'礦區記憶・逆流礦石',frag5:'鏡片記憶・光圈開闔',bell:'鏡鐘・饕餮浮雕擺幅'})){
  const isBell=key==='bell';
  add('場景內建效果','6-1 鏡淵','r2-'+key,name,'environment','js/world/mirror-'+(isBell?'bell':'fragments')+'.js',
   isBell?'原生鐘體與材質，依關卡擺幅獨立組裝。金環簡化，另有場景近照。':'使用原版記憶碎片模組，模擬角色靠近及遠離的遮擋淡化。光圈依原時間開合。',{key,fresh:true},'遊戲模組');
 }
 for(const [key,[name,model]] of Object.entries({kui:['夔','kui'],pao:['狍鴞','paoxiao'],di:['帝江','dijiang'],mini:['小型巨獸','mini']})){
  for(const variant of ['tripo','four']){
   const alt=variant==='four';
   clip(variant+'-'+key,'巨獸模型連動',name,(alt?'替代骨架':'Tripo 模型')+'・蓄勢、出手與受擊',
    'js/world/'+(alt?'four-'+model:'tripo4')+'.js','呼叫模型原生 animate，檢視材質、配件及節點。檢視用燈光、鏡頭與觸發時序，不含外掛招式光效。'+(alt?'此為載入失敗時的替代版本。':''),alt?'替代模型錄製':'模型連動錄製');
  }
 }
 for(const h of heroes){
  clip('skill-'+h.id,'戰場多層演出',h.nameZh,h.ult.nameZh+'・角色與環境','js/combat/party.js',
   '在 1-1 廣場以三個定點敵人觸發大招，保留原生角色、場地與戰鬥光效，固定鏡頭。切入、浮字與介面分項審核。','戰場錄製');
 }
 for(const [id,action] of Object.entries({baizhi:'回復',shenting:'削減敵方',yueli:'回復能量',hailan:'延長時間',shipo:'減傷'})){
  clip('arena-'+id,'巨靈戰合成',heroes.find(h=>h.id===id).nameZh,'支援印記・'+action,'js/kaiju/view.js',
   '原生支援橫幅、角色圖、動態印記與競技場。錄製時開啟審稿模式以顯示印記，省略操作欄。','巨靈戰錄製');
 }
 for(const [id,name] of Object.entries({clash:'正面對決・速度線與裂光',charge:'畢方・蓄力與收光',impact:'重擊・星芒與鏡頭震動',break:'對決・能量突湧'})){
  clip('arena-'+id,'巨靈戰合成','畢方對夔',name,'js/kaiju/view.js','使用競技場模組、原版影像與 CSS 合成，單獨觸發指定事件。隱藏操作欄。','巨靈戰錄製');
 }
 for(const [id,[name,description]] of Object.entries({
  invert:['反色衝擊與命中火花','含一次明暗反轉。檢視反色、聚焦線與兩次命中火花。'],
  'zh-Hant':['繁中連擊・文字避讓','連續觸發六次擬聲字與火花，檢視畫面避讓及限流。'],
  ja:['日文連擊・文字避讓','同一連擊，套用日文字典與字形。'],
  en:['英文連擊・文字避讓','同一連擊，套用英文字典與字形。'],
  reduce:['減少動態・連擊文字','同一連擊關閉火花與縮放，只保留靜態字逐次出現與移除。'],
  button:['確認視窗・聚焦與按壓','原確認按鈕 CSS。依次聚焦及按下兩鍵，表單與寬度為檢視用。'],
  legacy:['已停用・三層火星','僅在離線擷取頁開啟 EMBERS_ON，使用原始粒子程式。正式遊戲仍停用。']
 })){
  const origin=id==='button'?'css/expedition.css':id==='legacy'?'js/ui/embers.js':'js/ui/presentation.js';
  clip('ui-'+id,'介面多層演出','介面與文字',name,origin,description+' 示範背景與觸發時間固定。',id==='legacy'?'已停用對照':'介面錄製');
 }
 for(const [key,name] of Object.entries({'opening-verse1':'開場・首段','harbour-dock':'碼頭','harbour-beacon':'燈塔','harbour-rescue':'救援','harbour-net':'漁網','harbour-rise':'升起','harbour-boat':'船隻・直式','harbour-boat-battle':'船隻・戰鬥橫式','harbour-coat':'外套','ending-lanterns':'結局・燈火'})){
  add('過場影片',key.startsWith('harbour')?'港口過場':'序幕與結局','r2-film-'+key,name,'video','assets/runtime/video/'+key+'.mp4','遊戲原始影片，靜音循環。檢視影像層，未疊加對話框和操作介面。',{fresh:true},'原始影片');
 }
 for(const [key,[role,name,mod,note]] of Object.entries({
  frag1:["6-1 鏡淵","書房鏡門・回到倒映之城","mirror-depths","持有逆鏡，移至原版單向鏡門，由 returnThroughMirror 傳回倒映之城。跟隨角色切換鏡頭，檢查落點圓環與場地。"],
  boss:["6-1 鏡淵","首領室・編鐘鳴響","mirror-depths","鏡淵守衛使用原版編鐘招式，檢查雙環、鐘體與地面預警。固定角色及首領起始位置，不計其他招式輪替。"],
  wakes:["2-2 深海神殿","前庭至潮汐大廳・換房水跡","tide-art","在同一關卡先後呼叫 enter，讓角色涉過兩池。保留原版水跡緩衝，省略中間乾道，檢查舊波紋消退及新池起波。"],
  bell:["2-2 深海神殿","三次敲鐘・水位逐段下降","tides","以原版 operate 連續完成三次敲鐘。壓縮按住時間，依次檢查水面寬度、確認光環和機關亮起。"],
  bank:["2-1 沉沒港區","越過浮標・深水回岸","tides","沿港口淺池走向浮標，由原版 water 記錄岸邊及退回位置。檢查淺水腳印、深水接觸與回岸光環。"],
  sluice:["2-1 沉沒港區","開啟水門・運河退水","tides","在水門閘室觸發原版水門，查看淺灘退水與光環，隨後切換至同關運河，檢查浮標及深水區消失。省略走廊移動。"],
 })){
  clip('event-'+key,'關卡連鎖演出',role,name,'js/world/'+mod+'.js',note,'遊戲場景錄製');
 }
}
