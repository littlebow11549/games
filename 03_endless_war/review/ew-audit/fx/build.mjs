import {appendRound2} from "./round2.mjs";
import {moveSource,moveTitle} from '../../../js/kaiju/move-art.js';
import {ultimateTitle} from '../../../js/ui/ultimate.js';
// 執行 node build.mjs 即依目前的遊戲招式資料重建審查表，識別碼不依排序。
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {ATTACK_ATLASES} from '../../../js/kaiju/attack-fx-assets.js';
const file = rel=>new URL('../../../'+rel,import.meta.url);
const read = rel=>readFileSync(file(rel),'utf8');
const data = id=>JSON.parse(read('data/combat/'+id+'.json'));
const rows=[];
const live='遊戲模組', sample='模組＋模擬走位', preview='原始圖集', alt='備用圖集', parts='模組片段';
function add(group,role,id,name,type,source,description,params={},kind=live){
  rows.push({id,name,group,role,source,description,kind,type,...params});
}
const heroes=data('heroes').heroes, names=Object.fromEntries(heroes.map(x=>[x.id,x.nameZh]));
const kits=data('resonance').beastForm.kits, ink='js/combat/ink-arts.js', fx='js/combat/fx.js', core='js/combat/ink-fx.js', form='js/combat/beast-form.js', rock='js/combat/rock-guard.js';
const actors={bifang:'畢方',zhuyan:'朱厭',xiangliu:'相柳',kui:'夔',paoxiao:'狍鴞',zhulong:'燭龍',weiyan:'衛焰',sijing:'司鏡',dijiang:'帝江',divine:'神焰畢方'};
const kname=k=>k.endsWith('big')?'大招':'小招';
for(const h of heroes){
 const {id:hero,nameZh:role,ult,attack,dodge}=h;
 const a={hero,color:parseInt(h.idColor.slice(1),16)};
 add('個人大招',role,ult.id,ult.nameZh,'ult',hero==='shipo'?rock:ink,'施放段與守護獸法陣，固定鏡頭與目標，未含切入插畫。',{ids:[hero],p:ult.params,...a});
}
for(const b of data('resonance').bonds.list) add('合力技',b.heroes.map(h=>names[h]).join(' × '),b.id,b.nameZh,'ult',ink,'雙人法陣與合力爆發。固定隊伍位置，未含切入插畫。',{ids:b.heroes,p:b.params});
for(const key of read('js/kaiju/ink-stage.js').matchAll(/^  '([a-z]+-(?:small|big))':/gm)){
 const move=key[1];
 add('巨靈戰',actors[move.split('-')[0]],'kaiju-'+move,kname(move)+'・能量層','kaiju','js/kaiju/ink-stage.js','單獨播放招式光效，起點與命中點已固定。手繪圖集與影片另列。',{move});
}
const skills={
 dash_burst:'起步、火焰拖尾與落點爆發',spin_aoe:'旋身攻擊與弧光',chain:'以五個固定目標測試跳躍放電',stomp:'踏地衝擊與電弧',heal_zone:'持續治療區，節錄前半段',homing_orbs:'三枚狐火，模擬分散目標',party_barrier:'護盾與繞身光羽，節錄持續段',debuff_dome:'夜幕光環與紫煙，節錄持續段',dash_wave:'起步與潮汐拖尾',glide_volley:'滑翔尾跡與四道水刃',guard:'起盾、格擋與收盾重擊，縮短等待',ground_line:'沿線三次岩柱震地'
};
for(const [i,h] of heroes.entries()){
 const {id:hero,nameZh:role,ult,attack,dodge}=h;
 const a={hero,color:parseInt(h.idColor.slice(1),16)};
 attack.hits.forEach(({hitbox,projectile,heavy,count,t},j)=>add('普攻',role,attack.id+'-'+(j+1),attack.nameZh+'・第'+(j+1)+'擊'+(heavy?'（重擊）':''),'attack',projectile||hero==='yueli'?ink:core,'分段檢視起手與命中。'+(projectile?'採固定飛行路徑。':'命中點固定。'),{...a,j,hit:{hitbox,projectile,heavy,count,t}},sample));
 add('閃避',role,'dodge-'+hero,dodge.nameZh,'dodge','js/combat/party.js','檢視起步圓光，未含角色位移。',a,parts);
 for (const s of h.skills) {
   const tag=s.slot==='tagIn', from=heroes[(i+5)%6].id;
   add(tag?'換人登場':'角色技能',role,s.id,s.nameZh,'skill',hero==='shipo'?rock:tag?'js/combat/team-motion.js':'js/combat/party.js',tag?'以'+names[from]+'換人，檢視入場光效。':skills[s.kind]+'。',{...a,slot:s.kind,from:tag?from:null,p:s.params},sample);
 }
 const beast=role+'・'+h.lineage.beastZh;
 add('守護獸',beast,'seal-'+hero,'守護獸法陣','circle',ink,'單獨檢視法陣紋理與升起時序。',{...a,ids:[hero]});
 add('守護獸',beast,'form-'+hero,'變身結束','form',form,'解除變身時的芒星、光環與光粒。',a,parts);
 for(const [key,label] of [['attack','普攻'],['attack','重擊'],['skill','技能']]){
  const p=kits[hero][key];
  add('守護獸',beast,hero+'-'+p.kind+'-'+(label==='重擊'?'heavy':key),label+'・'+kits[hero].noteZh.split('：')[1].split('、')[+(key==='skill')],'beast',form,'固定站位，依型態招式資料播放效果層。',{...a,p,heavy:label==='重擊'},sample);
 }
}
const shapes={rect:'直線',circle:'圓形',cone:'扇形',ring:'環狀'};
const bosses=data('bosses');
for(const [group,list] of [['首領招式',bosses.bosses],['小型巨獸',bosses.minibosses],['一般敵人',data('enemies').enemies]])for(const h of list)for(const m of h.moves??h.attacks){
 const q=m.telegraph;
 if(!shapes[q?.shape]){
  add(group,h.nameZh,m.id,m.nameZh,'missing','data/combat/bosses.json',q?'判定依當前主控技能而定，需於戰鬥中檢查。':'招式表未提供獨立預警形狀，需連同戰局狀態實測。',{},'需實機檢查'); continue;
 }
 const {windup,projectile,count,gap,selfDestruct,speed}=m;
 add(group,h.nameZh,m.id,m.nameZh,'enemy','js/combat/foes.js',shapes[q.shape]+'預警 '+windup+' 秒。'+(speed?'衝刺只檢查預警。':projectile?'模擬直線彈道。':'依判定形狀顯示共用攻擊光效。')+(q.count>1?'多點採示範位置。':'')+(q.sweepDeg||q.rotateDegPerSec?'未含持續掃動。':''),{boss:!!h.moves,q,windup,projectile,count,gap,selfDestruct,speed},sample);
}
for(const [key,label,role='全隊'] of [
 ['hit','普通命中'],['heavy','重擊命中'],['aim','目標鎖定'],['charge','共鳴蓄力'],['wings','失控火翼','衛焰'],['prayer','奇蹟詠唱','月璃'],['mended','回血光粒'],['heal','治療聖印'],['storm','淨化風暴','白芷'],['pickup','碎片拾取'],['reward','領取獎勵'],['perish','敵人消散','敵人'],['fuse','自爆蓄力','爆核獸'],['pool','腐蝕毒池','腐蝕吐息獸'],['burst','自爆衝擊','爆核獸'],['bolt','閃電連線'],['disc','落點閃光'],['ring','擴散光環']
]) add('共用與狀態',role,'common-'+key,label,'common',['pickup','reward','disc','ring','bolt'].includes(key)?fx:['hit','heavy','charge','burst'].includes(key)?core:ink,'隔離效果層檢查。共用可變色效果僅展示一組配色。',{key});
for(const [key,name] of Object.entries({hoof:'蹄波',meteor:'落石',stones:'投石路線',ridge:'水脊',plumes:'五羽齊亮',rebirth:'免死與復活',quake:'震地',launch:'換人突進'}))
 add('祝福','全隊','bless-'+key,name,'common','js/combat/bless-fx.js','檢視祝福觸發的光效，固定站位與配色。',{key},parts);
for(const [key,name] of Object.entries({heal:'回復區',summon:'召喚印',spawn:'敵人生成',quake:'地裂'}))add('地面特效','共用','ground-'+key,name,'ground','js/combat/ground-art.js','原生地面圖層與遮罩。部分貼花僅舊版使用。',{key},parts);
for(const [key,name] of Object.entries({spit:'毒液飛行',pool:'毒液積水',tracer:'曳光彈',muzzle:'槍口閃光',charge:'爆核蓄力',burst:'爆核爆炸',shenting:'雷霆萬鈞'}))
 add('備用效果',key==='shenting'?'沈霆':'一般敵人','sheet-'+key,name,'sheet',key==='shenting'?fx:'js/combat/enemy-art.js','原始逐格圖集，供比較備用或審查版效果。',{key},alt);
const labels={weiyan_wings:'衛焰・火翼',shenting_spear:'沈霆・雷槍',baizhi_zone:'白芷・治療區',weiyan_hit:'衛焰・命中',hailan_landing:'海瀾・落地',hailan_arc:'海瀾・水弧',loot_pickup:'共用・拾取',target_lock:'共用・鎖定',waterfall:'場景・瀑布',reactor_ash:'場景・反應爐飛灰'};
for(const [key,cfg] of Object.entries(JSON.parse(read('assets/runtime/pic/fx/review/manifest.json')).effects)){
 const [role,name]=labels[key].split('・');
 add('備用效果',role,'review-'+key,name,'atlas','assets/runtime/pic/fx/review/'+cfg.file,'審查圖集，依原始逐幀時長播放，未套用場景混色。',{cfg},alt);
}
for(const [key,cfg] of Object.entries(ATTACK_ATLASES))
 add('巨靈戰圖集',actors[key.split('-')[0]],'pair-'+key,kname(key)+'・原畫序列','atlas','assets/runtime/pic/fx/attack-pairs/'+key+'.webp','原始幀序與時長，未套用角色座標與方向。',{cfg},preview);
for(const [folder,names] of Object.entries({
 kaiju:{'first-encounter':'巨獸・初遇','bifang-wait':'畢方・蓄勢',...Object.fromEntries(['bifang','zhuyan','xiangliu'].flatMap(actor=>['small','big'].map(m=>[actor+'-'+m,actors[actor]+'・'+kname(m)])))},
 mirror:{restoration:'終局・復原','bifang-v2':'畢方・鏡中演出','dijiang-v2':'帝江・鏡中演出'},
 clash:{flare:'對決・焰光',floor:'對決・地面',bolt:'對決・閃電',surge:'對決・湧動',collision:'對決・碰撞',charge:'對決・蓄力',thunder:'對決・雷鳴'}
}))for(const [key,v] of Object.entries(names)){
 const [role,name]=v.split('・');
 add('演出影片',role,'video-'+folder+'-'+key,name,'video','assets/runtime/video/'+folder+'/'+key+'.mp4','遊戲收錄影片，靜音播放。片段不代表正式版目前已啟用。',{},'原始影片');
}
// 環境中呼叫的各個獨立 FX，幾何隨房間決定時，採單位場地示例。
for(const [script,role,events] of [
 ['tides','潮汐',[
  ['chain','連鎖啟動',['ring',3.2,0x78fff3,.55]],['fall','落水復位',['ring',1.6,0x79e7ff,.35]],['open','破綻開啟',['ring',4,0xffe6a0,.6]],
  ['well','毒井警示',['ring',1.8,0xafec60,.8],['bolt',4,0xbeff68,.45,.52]],['warn','轟擊落點',['circle',2,0xff7544,.9],['bolt',4,0xffab53,.18,.9]],['block','攔截成功',['ring',2,0x78ffdf,.35]],['splash','激流',['ring',2,0x61bfff,.35]],['venom','毒井噴濺',['bolt',4,0xa2ff65,.18],['disc',2,0x87cf2d,.6]]
 ]],
 ['mine','礦場',[
  ['blast','爆破',['ring',4.5,0xffd9a0,.6],['disc',2,0xffd9a0,.3]],['aid','礦工救援',['ring',1.2,0x9fe8b0,.4]],['listen','聽音預警',['circle',1.8,0xc6a6ff,.9],['disc',1.4,0xd9a878,.3,.9]]
 ]],
 ['storm-hazards','風暴',[
  ['foe','敵人墜落',['ring',1.4,0xd7f1ff,.35]],['fall','墜落復位',['ring',1.7,0x9fe6ff,.5]],['thunder','雷擊預警與衝擊環',['circle',2,0xff7544,.9],['ring',2,0xc6a6ff,.4,.9]]
 ]],
 ['storm','風暴',[
  ['sweep','橫掃警示',['rect',8,0xff7544,.95]],['lane','軌道預警與撞擊',['rect',9,0xff7544,.95],['disc',1.6,0xffd7a0,.25,.95]],
  ['chain','連鎖啟動',['ring',3.2,0x78fff3,.55]],['open','靜默破綻',['ring',3,0xffe6a0,.6]],['echo','回聲落點',['circle',1.7,0xa877ff,1],['ring',.55,0xb58cff,.3,.2,-3],['ring',.55,0xb58cff,.3,.45,-2],['ring',.55,0xb58cff,.3,.7,-1]]]],
 ['forge','熔爐',[['vent','噴口預警',['rect',7,0xff8a3c,.9]],['ram','衝撞',['ring',2.4,0xffd9a0,.5]],['feed','吞噬回復',['ring',3,0xff6ad5,.6]]]],
 ['tower','塔樓',[['break','破壞',['ring',2,0xffc07a,.45],['disc',1.4,0xffc07a,.25]]]],
 ['sky','天穹',[['fall','墜落復位',['ring',1.6,0x8fd8ff,.5]]]]
])for(const [id,name,...events2] of events)
 add('場景機關',role,'world-'+script+'-'+id,name,'world','js/world/'+script+'.js','原模組的獨立光效，依單一場地示範尺度與時序。未含環境模型。',{events:events2},parts);
// 兩個狀態招只存在於招式表，迷宮的 mirrorSentinel 未排入輪替，改標出對應的巨靈戰演出。
for(const row of rows.filter(r=>r.role==='帝江／藏鏡者')){
 if(row.type==='missing'){
  if(row.id==='dijiang_rewind') Object.assign(row,{key:'rewind',type:'ui',kind:'跨模式對照',source:'css/arena.css',description:'迷宮未啟用此招。改看巨靈戰逆熵的色彩、時鐘與倒轉效果，採同場原始背景。'});
  else Object.assign(row,{move:'sijing-big',type:'kaiju',kind:'跨模式對照',source:'js/kaiju/ink-stage.js',description:'迷宮未啟用鏡像複製。對照巨靈戰鏡像階段的司鏡大招，沒有複製主控技能。'});
 }else if(row.id==='dijiang_ult')row.description+='此招不在迷宮鏡像守衛輪替表，僅依資料預覽。';
}
add('介面特效','標題畫面','ui-fire','標題羽焰','ui','js/ui/title-fire.js','四秒循環。移除標題字，單看火焰輪廓。',{key:'fire'});
for(const h of heroes)for(const heavy of [false,true])
 add('介面特效',h.nameZh,'ui-'+h.id+'-'+(heavy?'heavy':'normal'),heavy?'螢幕重擊':'螢幕命中','ui','js/ui/strike.js','原遊戲繪製函式。固定朝向與連擊段落，未含角色模型。'+(['weiyan','baizhi','shenting'].includes(h.id)?'':'此角色使用共用接觸造型。'),{key:'strike',hero:h.id,css:h.idColor,heavy});
for(const [file,role,name,cols,rows,n,ms,aspect] of [
 ['ui/title-fx/embers.webp','標題畫面','下緣火星',6,6,33,1452],['ui/title-fx/drift.webp','標題畫面','下緣飄塵',6,5,28,3920],
 ['fx/fx_manga_hit_spark.png','共用','漫畫命中火花',4,2,8,340],
 ['fx/kaiju_center_arc.webp','巨靈戰','對決中心電弧',9,1,9,380],['fx/kaiju_hit_star.webp','巨靈戰','巨獸受擊芒星',9,1,9,320],
 ['fx/jade-hit-6685380890-compact.webp','巨靈戰','青玉點擊',4,4,15,600],['ui/kaiju_cpu_tap.webp','巨靈戰','對方搶珠',5,3,15,600]
])add('介面特效',role,'ui-'+file.split('/').at(-1).split('.')[0],name,'atlas','assets/runtime/pic/'+file,'依原始圖集播放，單獨檢查幀序。',{cfg:{cols,rows,n,ms,aspect,screen:true}},preview);
for(const mode of ['speed','focus'])for(const dir of ['portrait','landscape'])for(const tone of ['ink','light']){
 const id=['manga',mode,dir,tone].join('_');
 add('介面特效','漫畫衝擊格',id,[mode==='focus'?'聚焦':'速度線',dir==='portrait'?'直式':'橫式',tone==='ink'?'墨色':'亮色'].join('・'),'ui','assets/runtime/pic/fx/'+id+'.webp','依遊戲透明度節點重現。保留原圖比例，背景單色。',{key:tone,zoom:mode==='focus',ms:mode==='focus'?240:160},'原圖模擬');
}
add('介面特效','漫畫衝擊格','impact-mask','衝擊遮罩','ui','assets/runtime/pic/fx/fx_manga_impact_mask.png','以明暗背景模擬遮罩淡入淡出，未倒轉畫面色彩。',{key:'ink',ms:120},'原圖模擬');
for(const [key,title] of [['slice','衝擊斬痕'],['shield','格擋波紋']])add('介面特效','巨靈戰','ui-'+key,title,'ui','js/kaiju/view.js','以原 CSS 動畫播放，命中位置移至中央。',{key},parts);
for(const actor of ['bifang','xiangliu','kui','paoxiao','zhulong','divine','dijiang'])for(const big of [false,true])
 add('巨靈戰軌跡',actors[actor],'trail-'+actor+'-'+(big?'big':'small'),(big?'大招':'小招')+'・能量軌跡','ui','js/kaiju/arena-art.js','原始向量路徑與時序，隔離戰場光軌。',{key:'trail',actor,big},parts);
const arena=read('css/arena.css'),view=read('js/kaiju/view.js');
const css=view.split('\n').filter(l=>/^#kj \.k-impact[{>. ]|^@keyframes kj(Slice|Wave|Dust|Spark)/.test(l)).join('\n')
 +'\n'+arena.slice(arena.indexOf('#kj .arena-trail {'),arena.indexOf('}',arena.indexOf('\n}',arena.indexOf('@keyframes arena-volley')))+1)
 +'\n'+arena.slice(arena.indexOf('@keyframes inverse-clock'),arena.indexOf('\n}',arena.indexOf('@keyframes inverse-dial'))+2);
writeFileSync(new URL('keyframes.js',import.meta.url),'// 自 js/kaiju/view.js 及 css/arena.css 擷取，見 build.mjs。\nexport const css='+JSON.stringify(css)+';\n');
// 第一張先列使用者關注的畢方切入。與場上光束和舊影片分開核對。
const lettering=read('js/kaiju/move-art.js');
const heroStyle=read('css/game.css');
const cutStyle=heroStyle.slice(heroStyle.indexOf('.ult-window {'),heroStyle.indexOf('.ult-mark svg {'))
 +'\n'+heroStyle.slice(heroStyle.indexOf('#cutin[data-ult].ult-motion.on .ult-stage {'),heroStyle.indexOf('@media (prefers-reduced-motion: reduce)',heroStyle.indexOf('@keyframes ult-trail')))
 +'\n'+arena.slice(arena.indexOf('#kj .duel-splash {'),arena.indexOf('/* Full bleed on wide phones.'));
writeFileSync(new URL('cut-style.js',import.meta.url),'// 自 css/game.css 及 css/arena.css 擷取，見 build.mjs。\nexport const css='+JSON.stringify(cutStyle)+';\n');
for(const actor of Object.keys(actors))for(const power of ['big','small','wait']){
 const src=moveSource(actor,power), title='assets/runtime/pic/'+moveTitle(actor,power);
 const colors=lettering.match(new RegExp('  '+actor+': \\[([^\\]]+)'))[1].match(/#[0-9a-f]{6}/gi);
 if(!existsSync(file(title)))throw Error(title);
 add('巨靈戰切入',actors[actor],'cut-'+actor+'-'+power,({big:'大招',small:'小招',wait:'蓄勢'})[power]+'・喊招字卡','ui',src,'原始切入圖、繁中字稿及樣式動畫。以審查框縮放，影片版另列。',{key:'cut',actor,power,title,colors},parts);
}
for(const {id:actor,ult,nameZh} of [...heroes,{id:'divine',ult:{nameZh:'神焰・畢方'},nameZh:'神焰畢方'}]){
 const folder='assets/runtime/pic/ui/ult-gallery/';
 const src=actor==='weiyan'?['weiyan_bg.webp','weiyan.png','weiyan_fx.png']:['cutin_'+actor+'_composition.webp'];
 const title='assets/runtime/pic/'+ultimateTitle(actor,'zh-Hant');
 if(!existsSync(file(title))||!src.every(path=>existsSync(file(folder+path))))throw Error(actor);
 add('角色切入',nameZh,'cut-hero-'+actor,ult.nameZh+'・喊招字卡','ui',folder+src[0],'原始近景取景、字稿及推鏡。未合成過場與戰場底層。',{key:'cut',actor,title,images:src.map(path=>folder+path)},parts);
}
for(const [script,role,items] of [
 ['storm-sky','風暴城',{clouds:'雷雨雲海',scud:'低空碎雲',front:'風暴前緣',rain:'斜雨',gust:'陣風警示與吹襲',bolts:'落雷',rushing:'列車疾行氣流'}],
 ['tower-surfaces','雷塔',{tower:'攀升雲海',eye:'塔頂漩渦'}],
 ['tide-surface','潮汐',{port:'港口海面',shrine:'神殿海面',shallow:'淺水足跡與漣漪',deep:'深水波光'}],
 ['ar107-atmosphere','熔爐',{molten:'坩堝熔液'}]
])for(const [key,name] of Object.entries(items))add('場景內建效果',role,'ambient-'+key,name,'environment','js/world/'+script+'.js','原生材質與粒子模組。獨立取景，風力、光照和觸發時序為檢視用設定，未合成整個關卡。',{key},parts);
// 浮字、擬聲及共用轉場。從執行中的樣式表擷取動畫，避免觸動主頁樣式。
const fxCSS=read('css/game.css'), titleCSS=read('css/expedition.css'), skillsCSS=read('css/hero-skills-f3.css');
const segment=(s,start,end)=>{
 const a=s.indexOf(start),b=s.indexOf(end,a+start.length);
 if(a<0||b<0)throw Error('樣式擷取失敗 '+start);
 return s.slice(a,b);
};
const keyframes=s=>[...s.matchAll(/@keyframes [\w-]+\s*\{(?:[^{}]|\{[^{}]*\})*\}/g)].map(m=>m[0]).join('\n');
const extraStyle=[
 segment(fxCSS,'.dmg {','@keyframes rise'),segment(fxCSS,'.ono {','@keyframes pop'),
 segment(fxCSS,'#ono-layer .ono.impact-letter {','@keyframes letter-strike'),
 segment(fxCSS,'.spirit-art, #cutin[data-spirits]','.ew-guide {'),
 segment(fxCSS,'#cutin.on.pair-motion .spirit-art','@keyframes link-left'),
 segment(fxCSS,'.wm-pin {','@keyframes wm-ping'),
 segment(fxCSS,'#kj .kj-shards {','@keyframes jade-split'),
 segment(titleCSS,'.ew-title-launch {','@keyframes ew-title-word-out'),
 keyframes(fxCSS),keyframes(titleCSS),keyframes(skillsCSS)
].join('\n');
writeFileSync(new URL('extra-style.js',import.meta.url),'// 自遊戲 CSS 擷取，見 build.mjs。\nexport const css='+JSON.stringify(extraStyle)+';\n');
for(const [key,name,value] of [['normal','一般傷害','153'],['crit','暴擊','326'],['heal','治療','42'],['hurt','受傷','78'],['dodge','極限閃避','極限閃避'],['invalid','無效','無效']]){
 add('戰鬥浮字','共用','float-'+key,name,'extra',Number(value)?'js/combat/number-art.js':fx,'使用遊戲浮字與上升動畫。數值及投影位置為示例。',{key,mode:'number',value},parts);
}
for(const ono of data('presentation').onomatopoeiaSet)
 add('戰鬥浮字','擬聲字',ono.id,ono.zh+'・'+ono.use,'extra','js/ui/impact-letter.js','繁中擬聲原稿，使用預設配色。未指定角色時使用共用文字樣式。',{key:ono.id,mode:'letter',value:ono.zh},parts);
add('戰鬥浮字','擬聲字','float-plain','共用文字彈出','extra','js/ui/presentation.js','未指定角色時的預設文字特效，以「轟」示範。',{key:'plain',mode:'letter',value:'轟'},parts);
for(const b of data('resonance').bonds.list){
 const images=b.heroes.map(id=>'assets/runtime/pic/ui/ult-gallery/spirit_'+id+'.webp'),title='assets/runtime/pic/'+ultimateTitle(b.id,'zh-Hant');
 if(![title,...images].every(path=>existsSync(file(path))))throw Error(b.id);
 add('合力切入',b.heroes.map(id=>names[id]).join(' × '),'cut-'+b.id,b.nameZh+'・雙人交鋒','ui',images[0],'雙側切入、交鋒與字卡，畫幅縮至審查框。',{key:'cut',actor:b.heroes[0],pair:b.heroes,title,images},parts);
}
for(const [source,role,entries] of [
 ['css/expedition.css','標題選單',{pulse:'開始文字呼吸',ignite:'進場爆發與光切',mission:'任務按鈕呼吸'}],
 ['css/game.css','標題選單',{boot:'載入光點',sweep:'按鈕掃光與箭頭'}],
 ['css/game.css','世界地圖',{ping:'開放據點光圈',nope:'未解鎖回彈'}],
 ['css/hero-skills-f3.css','戰鬥介面',{tag:'換人名稱進場',relight:'換人技能重亮',ready:'大招就緒呼吸'}],
 ['css/game.css','戰鬥介面',{boss:'首領血條掃光',jade:'青玉碎裂'}],
 ['css/game.css','劇情轉場',{rays:'衝擊放射線與震動',ignition:'覺醒點燃',awakening:'覺醒爆裂波',mirror:'鏡中淡入',rupture:'鏡面破裂與震動',flare:'鏡中閃光',ending:'結局淡入'}]
])for(const [key,name] of Object.entries(entries))
 add('選單與轉場',role,'transition-'+key,name,'extra',source,'載入遊戲關鍵影格。以單一按鈕、圖示或示例劇照呈現，不含完整場景與劇情。',{key,mode:'transition'},'原樣式示範');
appendRound2(add,heroes);
const ids=new Set();
for(const row of rows){
 if(ids.has(row.id)||!row.name||!row.role||!existsSync(file(row.source))) throw Error(JSON.stringify(row));
 ids.add(row.id);
}
console.log(rows.length,Object.fromEntries(Object.entries(Object.groupBy(rows,r=>r.group)).map(([k,v])=>[k,v.length])));
writeFileSync(new URL('catalog.json',import.meta.url),'[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n');
