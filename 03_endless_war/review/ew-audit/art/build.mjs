// Rebuild from the game asset directories. One row per original, not per subtitle.
import {readdirSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const root='../../../assets/runtime/',rows=[], names={bifang:'畢方',divine:'神焰畢方',kui:'夔',xiangliu:'相柳',zhuyan:'朱厭',dijiang:'帝江',shipo:'石破',paoxiao:'狍鴞',zhulong:'燭龍',sijing:'司鏡',weiyan:'衛焰',yueli:'月璃',shenting:'沈霆',baizhi:'白芷',hailan:'海瀾',yanlie:'嚴烈',baichong:'白崇',dragon:'燭龍',xingtian:'刑天'};
const shots={
 cg13:'4-1 · 礦場會面',cg13_apprentice:'4-1 · 礦車救援',cg13_call:'4-1 · 緊急通訊',cg13_rubble:'4-1 · 坍方救人',cg13_shell:'4-1 · 旋龜護橋',cg13_radio:'4-1 · 無線電特寫',cg13_lens:'4-1 · 鏡片特寫',
 cg14_brief:'4-2 · 熔爐簡報',cg14_bashe:'4-2 · 巴蛇追擊',cg14_valve:'4-2 · 合力關閥',cg15_song:'5-1 · 護住白芷',cg16_brief:'5-2 · 核心簡報',cg16_ring:'5-2 · 以盾卡住機輪',cg16_wall:'5-2 · 抵擋翼獸',cg17:'5-2 · 共鳴匯流',cg18_sorry:'尾聲 · 海邊致歉',cg19:'尾聲 · 燈節',cg19_supper:'尾聲 · 聚餐',
 mirror_anchor:'鏡界 · 拉纜固定',mirror_tether:'鏡界 · 水幕拉纜',mirror_brief:'鏡界 · 合議',mirror_stand:'鏡界 · 並肩守護',mirror_unity:'鏡界 · 六人同心',mirror_drops:'鏡界 · 六人背影',mirror_reunion:'鏡界 · 車站重聚',ed4:'結局 · 重建歸途',ed5:'結局 · 站內同行',avatar_shipo:'介面 · 石破頭像',portrait_shipo_neutral:'對話 · 石破立繪',cutin_shipo_composition:'石破 · 大招切入', 'keyart_4-1':'4-1 · 礦場關卡圖','keyart_4-2':'4-2 · 熔爐關卡圖',
 'opening-verse1':'片頭 · 礦場舉盾','ending-lanterns':'片尾 · 燈節群像','bifang-v2':'鏡界 · 畢方覺醒',restoration:'鏡界 · 秩序回復'
};
const edits={
 cg13_apprentice:"救援礦車上的石破原先沒有繃帶與黃領，補回胸甲、前臂纏帶和臂紋。",
 cg14_bashe:"原圖右側石破是捲髮與渦紋臂章，修為短髮、黃領、折線臂紋，保留巴蛇形體。",
 cg18_sorry:"低頭道歉時兩側護腕與前幕不一致，調整髮長、胸甲和纏帶。",
 mirror_tether:"右側石破缺臂紋和護腕，拉纜姿勢與岩盾一併核對。",
 mirror_unity:"六人群像右上方石破後髮貼頸、肩帶偏細，修回成年短髮、下顎和黃領。",
 cg13_call:'通訊特寫的尖下巴、單圈臂帶與黑領偏離定稿。修回方顎、黃領、幾何臂紋及包紮。',
 cg13_rubble:'救援時兩臂裸露，少了幾何紋、前臂纏帶和胸口識別燈。保留托舉姿勢。',
 cg14_brief:'後髮長而捲，臂紋變圓形。依 V4 對齊短髮、方顎、黃領和折線紋，保留雙管模型。',
 cg16_ring:'側身長髮、無臂紋與細吊帶和前幕不連戲。維持盾與齒輪的接觸點。',
 cg16_wall:'與卡齒輪連續演出。裸臂與腕帶缺少識別細節，修回同款臂紋、纏帶。',
 mirror_anchor:'原圖裸臂、長髮與細肩帶。修回成年短髮、護腕及黃領，保留海瀾與纜線。',
 ed4:'原圖長髮、黑背心、無臂紋。復原成年臉型、短髮、黃領、臂紋和胸甲，保留重建情境。'
};
const concern={
 'video/kaiju/bifang-big':'一般巨靈戰的大招影片。人形先置中，青綠翼羽從兩側展開，背景灰暗、描線較平。和全幅火鳥攻擊圖在主體、輪廓及光色上跳接。',
 'pic/strikes/bifang-big':'巨靈戰大招靜圖。正面展翅、火紅對稱放射，青羽變少，細密火紋壓過鳥首。建議沿用蓄勢圖的白首、青羽和側向動勢。',
 'pic/ui/ult-gallery/cutin_duel_bifang_composition':'蓄勢圖作為對照。白首、青綠次級飛羽、側面剪影清楚。請與影片及正面大招圖一起看。',
 'video/kaiju/bifang-wait':'蓄勢影片與大招共用人形起手，和靜態蓄勢的鳥首近景差距大，首秒易混淆。',
 'video/kaiju/bifang-small':'暗底側面獨立鳥形，火焰邊緣較平。接到滿版筆觸的橫向攻擊圖時，景深與羽毛質感不同。',
 'video/kaiju/xiangliu-big':'暗底九首呈扇形、浪潮像平塗色帶。與立繪的人面、髮絲及透明水花細節有落差。',
 'video/kaiju/xiangliu-small':'側面轉向時頭頸輪廓分層較少，與靜圖髮絲及飛濺水花的密度差異大。',
 'video/kaiju/zhuyan-big':'灰色毛皮、紅掌與低亮度地面缺少插畫中金屬臂環反光和碎石層次。',
 'video/kaiju/zhuyan-small':'暗底平視、動物輪廓偏平，落地的重擊感可比對街景透視和紅爪殘影。',
 'pic/strikes/kui-big':'紫色電弧滿版，角和腿與背景同色，縮小後主體較難辨識。對照夔蓄勢圖的深色輪廓。',
 'pic/strikes/paoxiao-big':'紫紅煙霧與雙角亮度接近，臉部和軀幹在手機尺寸易混在一起。',
 'pic/cg/cg06':'霧光大幅柔化下半身，和救援前後鏡頭的硬邊鎧甲不同。回憶感可能出於劇情用意。',
 'pic/cg/cg03_fox':'薄荷白逆光吞沒耳朵和衣褶，與白芷對話立繪對照時輪廓不穩。先確認是否保留幻象效果。',
 'pic/cg/cg14_memory':'回憶裡的孩子採大頭、柔光比例。需確認回憶辨識度，不應改成成年石破。',
 'pic/cg/cg15_fusion':'紅髮特寫的臉部漸層與高光較柔，和同章線條分明的群戲有明顯切換。',
 'pic/cg/cg13_shell':'旋龜張口特寫尖牙長、四肢巨大。可與大招守護獸及目前龜甲模型核對體積和頭部比例。',
 'pic/mirror/ed2':'月璃臉部明暗較淡，金白霧光讓五官和髮絲柔化，請核對與前一幕交接是否自然。',
 'pic/portraits/portrait_dragon_neutral':'紅髮與鱗片接近細筆繪畫，與同框角色的硬邊明暗有差距。建議先統一髮絲與金邊用光。'
};
const notes={
 'opening-verse1':'約 00:31–00:36 看礦場石破起身舉盾，核查肩寬、護臂和六角盾。影片以抽幀複核。','ending-lanterns':'約 00:19、00:49 可見群像石破。影片與獨立結局插畫分列，影片以抽幀複核。',
 cg13:'背影，黃邊背帶與六角盾清楚。',cg13_apprentice:'成人抱住學徒。比對眉骨、肩甲及手臂繃帶，勿把懷中孩子改為石破。',cg14_valve:'右側為石破，左側白橘衣是衛焰。檢查成年肩寬與黃領。',cg16_brief:'右側持盾者為石破，和左側衛焰對照身形、臂紋與手腕。',cg18_sorry:'右側低頭跪姿，保留收肩與致歉神態。',cg19_supper:'右下角是石破，上方黑髮白橘衣為衛焰。',cg13_radio:'手部道具特寫，無正臉。',cg13_lens:'手套與鏡片，無正臉。',mirror_drops:'遠景剪影，不依遠景重畫五官。',mirror_reunion:'右上角群眾擁抱，按衣裝列入候查。',ed5:'遠景背影核對，無正臉。'
};
const groups={'pic/cg':'主線過場','pic/cg/hd':'高清過場','pic/chapters':'鏡界過場','pic/mirror':'結局與鏡界','pic/portraits':'頭像與立繪','pic/strikes':'巨靈攻擊圖','pic/ui/ult-gallery':'大招切入與守護獸','pic/bg':'關卡主圖','pic/bg/kaiju01':'巨靈登場','video':'片頭片尾與港口','video/kaiju':'巨靈影片','video/mirror':'鏡界影片'};
for(const [dir,group] of Object.entries(groups)){
 for(const f of readdirSync(root+dir).sort()){
  if(!/\.(webp|png|mp4)$/.test(f)||f.startsWith('title_')||dir==='pic/bg'&&!f.startsWith('keyart_')||dir.endsWith('kaiju01')&&!f.startsWith('intro-')||dir.endsWith('ult-gallery')&&!/^(cutin|spirit)/.test(f))continue;
  const id=f.split('.')[0], path=dir+'/'+id,source='assets/runtime/'+dir+'/'+f,url='../../'+source;
  const role=shots[id]?'石破':names[id.split(/[_-]/).find(k=>names[k])]||(/harbour/.test(id)?'海瀾':'場景／群像');
  const alt=existsSync(id+'.webp')?'art/'+id+'.webp':undefined;
  const risk=!!(edits[id]||concern[path]);
  const stage=id.match(/^cg(\d\d)/)?.[1], place=stage&&['','序章','1-1','1-2','1-2','1-2','1-2','2-1','2-2','3-1','3-2','3-2','3-2','4-1','4-2','5-1','5-2','5-2','尾聲','尾聲','鏡界','鏡界','鏡界','鏡界','鏡界'][+stage];
  const action=/-big$/.test(id)?'大招':/-small$/.test(id)?'小招':/-wait$/.test(id)?'蓄勢':'';
  const name=shots[id]||(action?role+' · '+action+(dir.startsWith('video')?'影片':'攻擊圖'):id==='cutin_duel_bifang_composition'?'畢方 · 蓄勢立繪':(place?place+' · ':'')+id);
  const kind=alt?'修訂對照':risk?'建議複核':f.endsWith('.mp4')?'影片抽查':'原圖';
  const description=edits[id]||concern[path]||notes[id]||(shots[id]?'核對成年比例、短髮、黃領與岩盾。':'')||(dir.endsWith('/hd')?'同編號主鏡高清版。':dir.startsWith('video')?'靜音原片，抽幀檢查。':'初篩未見明顯風格跳接。');
  rows.push({id:'art/'+dir+'/'+f,name,source,url,role,group,kind,shipo:!!shots[id],risk,description,alt,rank:Object.keys(concern).indexOf(path)});
 }
}
const rank=i=>i.rank>=0?i.rank:i.alt?100:i.risk?200:300;
rows.sort((a,b)=>rank(a)-rank(b));
writeFileSync('catalog.json',JSON.stringify(rows.map(({rank,...i})=>i),null,1)+'\n');
for(const group of Object.values(groups))console.log(group,rows.filter(i=>i.group===group).length);
console.log(rows.length, rows.filter(i=>i.risk).length,rows.filter(i=>i.shipo).length,rows.filter(i=>i.alt).length);
