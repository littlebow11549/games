import {extraLabels} from './atlas/catalog.js?v=r54-world';
import {eventLabels} from './sky-event-labels.js?v=r55-flight';
import {PREFS_KEY,VIEWS} from './config.js?v=r55-flight';

export const langs=['zh-Hant','en','ja'];
const dict=new Map();
function define(lines){
  for(const line of lines.trim().split('\n')){
    const [key,...values]=line.split('|');
    if(values.length!==3 || dict.has(key)) throw Error('Translation '+key);
    dict.set(key,values);
  }
}
define(eventLabels);
define(`
studio|3D 角色預覽|3D rider preview|3Dプレビュー
rotateHint|左右拖曳旋轉|Drag to rotate|左右にドラッグして回転
detailView|近看|Close-up|拡大
bodyView|全身|Full view|全身
idleView|待機|Ready|待機
flyingView|飛行動作|Actions|飛行動作
clipLaunch|起飛|Launch|離陸
clipGlide|滑翔|Glide|滑空
clipBankLeft|左傾|Bank left|左旋回
clipBankRight|右傾|Bank right|右旋回
clipClimb|爬升|Climb|上昇
clipDive|俯衝|Dive|急降下
clipBoost|衝刺|Boost|加速
clipImpact|受擊|Hit|被弾
specialView|技能|Skill|スキル
studioWait|載入角色中|Loading rider|読み込み中
studioError|角色預覽未能載入，請返回重試。|Could not load the rider. Go back and try again.|プレビューを読み込めません。戻って再度お試しください。
bladeSkill|御劍破空|Sky Splitter|破空の剣
angelSkill|曦光守護|Dawn Guard|暁の守り
pilotSkill|雙渦超頻|Twin Burn|ツインブースト
psySkill|念力引潮|Gravity Tide|念動の渦
armorSkill|極光震盪|Aurora Pulse|極光波
bladeAlt|萬劍歸宗|Sword Storm|万剣の陣
angelAlt|雲翼飛昇|Skyward|天昇の翼
pilotAlt|矢量迴旋|Vector Flip|反転旋回
psyAlt|相位穿梭|Phase Shift|位相転移
armorAlt|反應裝甲|Flux Armor|反応装甲
bladeAltTip|清除前方 300 m 空中威脅，收取增益|Sweep threats and bonuses within 300 m ahead|前方300 mの飛来物を払い、強化を回収
angelAltTip|解除緩速並爬升，俯衝可取消|Clear slow and rise. Dive to cancel.|減速を解除し上昇。降下で解除
pilotAltTip|順轉向迴旋 180°，直飛時往右|Turn 180° as you steer. Defaults right.|入力方向へ180°旋回。直進中は右
psyAltTip|穿過機群或鳥群，回復 20 能量|Phase through air traffic for 20 energy|飛来物をすり抜けてエネルギー20回復
armorAltTip|吸收撞擊，每次回復 25 能量|Absorb impacts for 25 energy each|衝突を吸収し、その都度エネルギー25回復
absorb|吸收撞擊|Impact absorbed|衝撃を吸収
phasePass|相位穿越|Phased through|すり抜け成功
bladeTip|瞬間加速，轉向加倍|Surge forward with double agility|瞬時に加速し旋回力が倍増
angelTip|恢復 40 能量，抵擋一次撞擊|Restore 40 energy and block one hit|エネルギー40回復、衝突を1回防ぐ
pilotTip|自動衝刺不耗能，煞車可取消|Free boost until you brake or time runs out|消費なしで加速、ブレーキで解除
psyTip|吸引 200 m 內道具，減緩空中威脅|Attract items within 200 m and slow hazards|200 m 内のアイテムを吸引、飛来物を減速
armorTip|清除 160 m 內空中威脅|Clear airborne threats within 160 m|160 m 内の飛来物を一掃
cooldown|冷卻|Cooldown|再使用
title|天際行者|SKYBOUND RIDERS|スカイバウンド ライダーズ
center|遊戲中心|Game Center|ゲームセンター
play|開始遊戲|Start flight|ゲーム開始
start|起飛|Take off|離陸
options|設定選項|Settings|設定
exit|離開遊戲|Exit to Game Center|ゲームを終了
apply|確定|Done|決定
back|返回|Back|戻る
home|主選單|Main menu|メインメニュー
continue|繼續飛行|Resume|飛行を再開
pause|暫停|Pause|一時停止
paused|飛行暫停|Flight paused|飛行を一時停止
restart|重新挑戰|Fly again|もう一度
finish|結束飛行|End flight|飛行を終了
sceneBack|返回場景選擇|Change location|ステージ選択へ
next|下一步|Continue|次へ
controls|操作說明|Flight controls|操作方法
ready|準備起飛|Ready for takeoff|離陸準備
loading|正在載入空域|Loading airspace|エリアを読み込み中
loadingHelp|按住衝刺突破音障，鬆開即可恢復能量。|Hold boost to break the sound barrier. Release to recharge.|ブーストを長押しして音速を突破。離すとエネルギーが回復します。
failed|無法載入飛行場景。請檢查網路與瀏覽器的 WebGL 2 硬體加速設定。|Could not load the world. Check your connection and WebGL 2 hardware acceleration.|読み込めません。通信環境と WebGL 2 のハードウェアアクセラレーションをご確認ください。
retry|重試|Retry|再試行
language|語言|Language|言語
graphics|畫面品質|Graphics|画質
fps|目標幀率|Frame rate limit|上限 FPS
performance|飛行效能|Flight performance|描画状況
perfFlight|統計時間|Time sampled|測定時間
perfAverage|平均幀率|Average FPS|平均 FPS
perfFirst|最初 30 秒|First 30 s|最初の30秒
perfRecent|最近 30 秒|Last 30 s|直近の30秒
perfLate|延遲幀|Late frames|遅延フレーム
perfLong|超過 100 ms|Over 100 ms|100 ms 超
perfNote|以本機瀏覽器的繪圖間隔計算。超過目標間隔的 1.5 倍算延遲幀。暫停不計時，變更幀率後重新統計。|Measured from browser draw intervals on this device. Late frames exceed 1.5× the target interval. Pauses are excluded. Changing the FPS limit resets the sample.|この端末のブラウザ描画間隔で測定。目標間隔の1.5倍を超えると遅延。停止中は計測せず、上限変更でリセット。
perfWait|開始飛行後才會有數據。|Fly a little longer to see your stats.|飛行を続けると測定結果が表示されます。
high|高|High|高
medium|中|Medium|中
low|低|Low|低
view|飛行視角|Camera|視点
viewKey|切換視角|Switch view|視点切替
third|第三人稱|Third person|三人称
head|頭後近景|Close chase|近接追従
first|第一人稱|First person|一人称
skillHelp|點右側技能鍵或按 F、G。兩招可併用，各自冷卻。|Tap either skill or press F or G. Combine both. Each recharges separately.|右のスキルか F・G キーで発動。併用可能、待ち時間は別々です。
skyHelp|左上會出現限時挑戰。完成可取得增益，略過不扣分。|Optional challenges appear at top left. Finish for a bonus.|左上に出るチャレンジは自由参加。達成で特典を獲得。
viewHelp|點鏡頭或按 V 在第一人稱與第三人稱之間切換。可在設定選擇頭後近景。|Tap the camera or press V for first or third person. Set close chase in Settings.|カメラボタンか V で、一人称と三人称を切り替えます。近接追従は設定で選べます。
motion|降低動態效果|Reduce motion|動きを抑える
vibration|撞擊震動|Impact vibration|衝突時の振動
testImpact|試震|Test|テスト
noImpact|無法啟動震動，請檢查裝置或瀏覽器設定。|Vibration unavailable. Check your device or browser settings.|振動を開始できません。端末やブラウザの設定をご確認ください。
audio|遊戲聲音|Game audio|ゲーム音声
pilotVoice|導航語音|Flight callouts|ナビ音声
volume|音量|Volume|音量
off|關閉|Off|オフ
on|開啟|On|オン
fullscreen|全螢幕|Fullscreen|全画面
shrink|退出全螢幕|Windowed|全画面を終了
modeTitle|選擇模式|Flight mode|モード選択
riderTitle|選擇角色|Select rider|ライダー選択
mapTitle|選擇場景|Select location|ステージ選択
choosePoint|起飛地點|Launch point|出発地点
free|自由飛行|Free flight|自由飛行
race|競速挑戰|Time trial|タイムアタック
mission|任務模式|Mission|ミッション
survive|生存模式|Survival|サバイバル
rank|排行榜|Leaderboard|ランキング
seal|飛行徽章|Flight seal|飛行バッジ
sealWon|獲得徽章|Seal earned|バッジ獲得
taipeiRun|信義天際線|Xinyi Skyline|信義スカイライン
shanghaiRun|黃浦江大迴旋|Huangpu Bend|黄浦江の大カーブ
tokyoRun|雙塔穿雲|Twin Towers|双塔の雲路
hollywoodRun|山城落日|Sunset Ridge|夕暮れの尾根
dunesRun|越沙脊|Dune Run|砂丘越え
groveRun|緋林遊弋|Canopy Run|紅葉の森
cascadeRun|雲瀑飛躍|Falls Ascent|滝登り
frostRun|冰河速降|Glacier Drop|氷河滑降
canyonRun|赤岩髮夾彎|Red Hairpin|赤岩の急カーブ
islesRun|跳島飛航|Island Hop|島巡り
shoreRun|海岬追風|Cape Chase|岬の風
optional|自由挑戰|Optional|自由課題
basinFeat|離地 500 m 以上飛行 6 秒|Fly 500 m above ground for 6 s|対地高度 500 m 以上で 6 秒飛行
xinyiFeat|以每秒 42 m 以上俯衝 2 秒|Dive faster than 42 m/s for 2 s|秒速 42 m を超えて 2 秒急降下
tamsuiFeat|在 18 m 以下掠水 3 秒|Skim below 18 m for 3 s|水上 18 m 未満で 3 秒飛行
shanghaiFeat|維持時速 720 km 以上 3 秒|Hold 720 km/h for 3 s|時速 720 km 以上を 3 秒維持
tokyoFeat|以每秒 30 m 以上爬升 4 秒|Climb at 30 m/s for 4 s|秒速 30 m 以上で 4 秒上昇
hollywoodFeat|保持大幅傾身轉彎 3 秒|Hold a steep bank for 3 s|大きく傾けて 3 秒旋回
dunesFeat|離地 40 m 內，以時速 360 km 飛 3 秒|Stay below 40 m at 360 km/h for 3 s|高度 40 m 未満、時速 360 km 以上で 3 秒
groveFeat|不衝刺，離地 55 m 內滑翔 4 秒|Glide below 55 m for 4 s without boost|加速せず高度 55 m 未満で 4 秒滑空
cascadeFeat|以每秒 50 m 以上躍升 2 秒|Rise at 50 m/s for 2 s|秒速 50 m 以上で 2 秒上昇
frostFeat|離地 650 m 以上飛行 5 秒|Stay 650 m above ground for 5 s|対地高度 650 m 以上を 5 秒維持
canyonFeat|離地 220 m 內持續轉彎 3 秒|Turn steadily below 220 m for 3 s|高度 220 m 未満で 3 秒旋回
islesFeat|低於海拔 35 m 飛行 4 秒|Fly below 35 m above sea level for 4 s|海抜 35 m 未満で 4 秒飛行
shoreFeat|離地 140 m 內衝刺 3 秒|Boost below 140 m for 3 s|高度 140 m 未満で 3 秒ブースト
sealHelp|自由挑戰需以時速 108 km 以上連續飛行，碰撞會重算。|Fly at 108 km/h or faster for a seal. Hits reset progress.|バッジには時速 108 km 以上が必要です。衝突で進捗がリセットされます。
freeDesc|穿梭城市與山海，自由探索。|Chart your own course through cities and wilderness.|街や山、海を自由に飛び回ろう。
raceDesc|依序穿越 8 座光環，挑戰最快紀錄。|Pass through 8 gates in order. Beat your best time.|8 つのリングを順番にくぐり、最速記録に挑戦。
missionDesc|90 秒內收集 5 個道具並突破音障。|Collect 5 items and break Mach 1 within 90 seconds.|90 秒以内にアイテムを 5 個集め、音速を突破。
surviveDesc|避開日益密集的障礙，碰撞 3 次即結束。|Dodge increasing air traffic. Three impacts end the run.|増え続ける障害物を避けよう。3 回衝突で終了。
rankDesc|查看這台裝置的飛行紀錄。|Review your best flights on this device.|この端末の飛行記録を確認。
local|本機最佳紀錄|Best on this device|この端末のベスト記録
empty|尚無紀錄，完成一次飛行即可上榜。|Complete a flight to post a score.|飛行を完了すると記録が残ります。
unsaved|瀏覽器無法儲存，紀錄只保留至離開遊戲。|Storage unavailable. Scores last for this session only.|記録はこのセッションのみ保持されます。
ranked|名次|Rank|順位
rider|角色|Rider|ライダー
location|場景|Location|ステージ
time|時間|Time|時間
blade|凌霄劍仙|Skyblade Immortal|凌霄剣仙
angel|曦光聖翼|Seraphina|暁光の天使
pilot|逐風駕駛|Windrider|ウィンドライダー
psy|超能力者|Psyonic Master|サイキック
armor|極光戰神|Aurora Striker|オーロラストライカー
bladeStyle|御劍乘風．均衡|Sword flight · Balanced|剣に乗る・バランス型
angelStyle|聖翼滑翔．安定|Graceful glide · Stable|白い翼・安定型
pilotStyle|雙渦輪．重慣性|Twin turbines · Inertia|双発機・慣性型
psyStyle|念力懸浮．靈巧|Telekinesis · Agile|念動力・機動型
armorStyle|電漿推進．爆發|Plasma jets · Explosive|プラズマ・加速型
velocity|極速|Top speed|最高速
handling|靈活性|Agility|機動力
stamina|續航力|Endurance|持続力
taipei|台北市上空|Taipei|台北上空
shanghai|上海|Shanghai|上海
tokyo|東京|Tokyo|東京
hollywood|好萊塢|Hollywood|ハリウッド
wild|大世界|Wilderness|大自然
taipeiDesc|暮色盆地．台北 101|Dusk over Taipei 101|夕暮れの台北 101
shanghaiDesc|浦江夜航．東方明珠|Neon on the Huangpu|黄浦江のネオン
tokyoDesc|東京鐵塔．臨海灣岸|Tokyo Tower and the bay|東京タワーと湾岸
shSky|浦東高空|Pudong heights|浦東の上空
shBund|外灘夜航|Bund by night|外灘の夜景
shRiver|南浦橋下|Nanpu fly-under|南浦大橋の下
jpSouth|東京鐵塔|Tokyo Tower|東京タワー
jpTree|晴空塔|Skytree|スカイツリー
jpBay|彩虹橋下|Rainbow Bridge|レインボー橋の下
laHill|山脊字牌|Sign ridge|山のサイン
laStars|天文台|Observatory|天文台
laSurf|海岸碼頭|Pier skim|海岸の桟橋
laDowntown|市中心|Downtown|中心街
hollywoodDesc|加州金光．太平洋|Pacific sunset|太平洋の夕日
wildDesc|七處起點．無縫探索|7 starting points · One world|7 地点から自由に探索
101|台北 101|Taipei 101|台北 101
xinyi|信義區|Xinyi|信義区
tamsui|淡水河|Tamsui River|淡水河
basin|台北盆地|Taipei Basin|台北盆地
pearl|東方明珠|Oriental Pearl|東方明珠
lujiazui|陸家嘴|Lujiazui|陸家嘴
bund|外灘|The Bund|外灘
huangpu|黃浦江|Huangpu River|黄浦江
tokyoTower|東京鐵塔|Tokyo Tower|東京タワー
skytree|東京晴空塔|Tokyo Skytree|東京スカイツリー
tokyoBay|東京灣|Tokyo Bay|東京湾
fuji|富士山|Mount Fuji|富士山
sign|好萊塢山|Hollywood Hills|ハリウッドヒルズ
downtown|洛杉磯市中心|Downtown LA|ロサンゼルス中心部
freeway|高速公路|Freeway|高速道路
coast|太平洋岸|Pacific Coast|太平洋岸
dunes|琥珀沙海|Amber Dunes|琥珀の砂丘
grove|緋花森林|Scarlet Grove|紅花の森
cascade|雲瀑湖|Cascade Lake|雲滝の湖
frost|雪嶺|Frost Peaks|雪峰
canyon|赤岩峽谷|Red Canyon|赤い渓谷
isles|蔚藍群島|Azure Isles|紺碧の島々
shore|翡翠海岸|Jade Coast|翡翠の海岸
`);
define(`
distance|飛行距離|Distance|飛行距離
altitude|飛行高度|Altitude|飛行高度
height|離地|AGL|対地高度
boost|衝刺|Boost|ブースト
charge|充能中|Recharging|回復中
energyBar|衝刺能量|Boost energy|エネルギー
unlimited|無限衝刺|Infinite Boost|無限ブースト
unlimitedTitle|開啟無限衝刺？|Enable Infinite Boost?|無限ブーストをオンにする？
unlimitedHow|按住衝刺就能持續加速，不消耗能量。再長按空白處 5 秒即可關閉。|Hold Boost without draining energy. Hold an empty spot for 5 seconds to turn it off.|エネルギーを消費せず、押し続けるだけでブースト。何もない場所をもう一度5秒長押しすると解除できます。
unlimitedRule|使用密技的航程照常結算，不列入排行榜。重新載入後關閉。|Assisted flights show results but stay off the leaderboard. Reload to reset.|使ったフライトは結果のみ表示され、ランキングには残りません。再読み込みでオフになります。
unlimitedNo|取消|Cancel|キャンセル
unlimitedYes|開啟密技|Enable|オンにする
unlimitedOn|∞　無限衝刺已開啟|∞　Infinite Boost on|∞　無限ブースト オン
unlimitedOff|已恢復一般衝刺|Normal Boost restored|通常ブーストに戻りました
assisted|密技飛行|Assisted|アシスト
up|上升|Climb|上昇
down|俯衝|Dive|急降下
accelerate|加速|Throttle|加速
brake|減速|Brake|減速
steer|轉向|Turn|旋回
rear|回望|Look back|後方確認
drag|滑鼠拖曳控制方向|Drag to steer|ドラッグで方向操作
pad|左側搖桿轉向與升降，按住右側按鈕衝刺、升降或調速。|Fly with the left stick. Hold right buttons for boost, height or speed.|左スティックで旋回・昇降。右ボタンを長押ししてブースト、昇降、速度を操作。
keys|W 加速　S 減速　A D 轉向　E 上升　Shift 俯衝　Space 衝刺　Q 回望　M 地圖　Esc 暫停|W accelerate · S brake · A/D steer · E climb · Shift dive · Space boost · Q rear · M map · Esc pause|W 加速　S 減速　A/D 旋回　E 上昇　Shift 急降下　Space ブースト　Q 後方　M 地図　Esc 停止
tips|鬆開油門會回到滑翔速度。減速配合轉向可急轉彎。|Release to glide. Brake to turn sharply.|加速をやめると滑空します。減速しながら旋回すると小回りが利きます。
waypoint|導航目標|Waypoint|目的地
none|不導航|Off|なし
arrival|抵達目的地|Waypoint reached|目的地に到着
warn|危險接近|Warning|危険接近
ahead|正前方|Ahead|前方
left|左前方|Left|左前方
right|右前方|Right|右前方
behind|後方|Behind|後方
upDir|上方|Above|上空
downDir|下方|Below|下方
plane|大型客機|Airliner|旅客機
flock|候鳥群|Migrating birds|渡り鳥
crows|烏鴉群|Crows|カラスの群れ
building|建築物|Building|建物
tree|樹冠|Trees|樹木
rock|岩壁|Cliff|岩壁
ground|地面|Terrain|地面
water|水面|Water|水面
edge|接近空域邊界，正在轉向|Airspace boundary · Turning back|空域の端です。旋回します
sonic|突破音障|Mach 1|音速突破
blocked|護盾抵擋|Shield absorbed impact|シールド防御
hit|碰撞減速|Impact|衝突
turbo|極速加速|Speed boost|加速
slow|減速力場|Slow field|減速
energy|能量補充|Recharge|エネルギー補給
shield|防護盾|Shield|シールド
magnet|磁力吸引|Magnet|マグネット
gate|光環|Gate|リング
lives|剩餘機會|Lives|残り回数
pickup|收集道具|Items|アイテム
summary|飛行結算|Flight report|飛行結果
success|挑戰成功|Cleared|クリア
failedRun|挑戰結束|Run over|チャレンジ終了
unfinished|提前結束|Retired|途中終了
score|獲得積分|Score|スコア
rating|飛行評價|Rating|飛行評価
peak|最高速度|Top speed|最高速度
record|最佳紀錄|Personal best|自己ベスト
training|評測模式|Review mode|テストモード
`);
define(`
soarName|飛越台北|Above Taipei|台北の空へ
soarBack|全部模式|All modes|モード選択
soarA|高空滑翔|High glide|高空滑空
soarB|信義俯衝|Xinyi dive|信義へ急降下
soarC|橋下掠水|River run|水面すれすれ
soarSite|起飛位置|Starting point|スタート地点
soarTips|拖曳控制方向與高度|Drag to steer and change altitude|ドラッグで方向と高度を操作
soarAlt|高度|Altitude|高度
soarSpeed|速度|Speed|速度
soarAgain|從這裡重飛|Restart here|ここから飛び直す
soarEar|風聲|Wind|風の音
soarHelp|操作|Controls|操作
soarUse|飛行視角|Camera|視点
soarHide|隱藏儀表|Hide instruments|計器を隠す
soarShow|顯示儀表|Show instruments|計器を表示
soarHit|撞擊減速|Impact|衝突で減速
soarNoSound|無法播放風聲|Wind audio unavailable|風の音を再生できません
soarNoMap|台北自由飛行|Free flight in Taipei|台北フリーフライト
soarEase|放開方向回到平飛。長按減速能急轉。|Release to level out. Brake for tighter turns.|離すと水平に戻ります。減速しながら旋回すると小回りが利きます。
soarFull|全螢幕|Full screen|全画面
soarDone|完成|Done|完了
soarScreen|畫面|Display|画面
soarDrag|拖動空白處控制升降與方向。按住右側按鈕加速、煞車或衝刺。|Drag on the sky to steer and change altitude. Hold the controls on the right to accelerate, brake or boost.|空をドラッグして上下左右に移動。右側のボタンを長押しして加速、減速、ブースト。
`);
define(`
chart|飛行地圖|Flight map|飛行マップ
mapShort|地圖|Map|マップ
areaDetail|詳圖|Local|詳細
areaAll|全圖|Overview|全域
landmarks|地標|Landmarks|名所
tour|巡遊航線|Scenic route|周遊ルート
tourStart|沿航線導航|Follow route|ルート案内
chooseTarget|導航到此|Set waypoint|ここへ案内
cancelTarget|取消導航|Clear route|案内解除
planned|已規劃|Route set|設定済み
takeHere|選擇此起點|Set launch point|ここから出発
explore|自由探索|Explore|自由探索
mapArea|分區|Region|エリア
mapTour|地標巡遊|Sightseeing|名所巡り
mapGates|競速航線|Race course|レースコース
position|目前位置|Your position|現在地
recenter|回到我的位置|Recenter|現在地へ
zoomIn|放大|Zoom in|拡大
zoomOut|縮小|Zoom out|縮小
viewField|航圖範圍|Flight area|飛行エリア
mapHelp|點選地標或拖移地圖|Tap a landmark or drag the map|名所をタップ、地図をドラッグ
mapMissing|底圖未能載入|Map unavailable|地図を読み込めません
mapLoading|地圖載入中|Loading map|地図を読み込み中
chartStop|站|stops|地点
lineLength|直線距離|Direct distance|直線距離
seaLevel|海拔|Altitude|標高
cargoDot|道具|Pickups|アイテム
dangerDot|障礙|Hazards|障害物
trailDot|航跡|Trail|飛行経路
raceLine|賽道|Course|コース
endPoint|終點|Finish|ゴール
mapKeys|點小地圖或按 M 查看航線。|Tap the minimap or press M for routes.|ミニマップをタップ、または M で地図を表示。
chartStart|起點|Start|出発
routeEnd|巡遊完成|Route complete|周遊完了
changeStart|更換起點|Launch point|出発地点
destination|目的地|Destination|目的地
`);
export function translate(lang,key){
  const vals=extraLabels.get(String(key))||dict.get(String(key));
  return vals?.[langs.indexOf(lang)]??vals?.[0]??key;
}
export function preferences(params,storage){
  const saved=storage.read(PREFS_KEY,{});
  const lang=[params.get('lang'),saved?.lang,storage.text('gamehub_language')].find(s=>langs.includes(s))||langs[0];
  const touch=matchMedia('(pointer:coarse)').matches;
  const valid=(v,arr,fallback)=>arr.includes(v)?v:fallback;
  return {lang,view:valid(saved?.view,VIEWS,'third'),quality:valid(saved?.quality,['high','medium','low'],touch?'low':'medium'),
    fps:valid(saved?.fps,[30,60],touch?30:60),
    reduced:valid(saved?.reduced,[false,true],matchMedia('(prefers-reduced-motion: reduce)').matches),
    vibration:valid(saved?.vibration,[false,true],true),
    audio:valid(saved?.audio,[false,true],true),
    voice:valid(saved?.voice,[false,true],true),
    volume:Number.isFinite(saved?.volume)?Math.max(0,Math.min(1,saved.volume)):.58};
}
