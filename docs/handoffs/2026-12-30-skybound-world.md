# 天際行者 R5.4｜SR-15～18 右上小地圖、四城七區、衝刺、角色、掠水及撞擊震動

[遊戲中心](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r54-contact) · [直接進入](https://littlebow11549.github.io/games/05_skybound_riders/?map=streets&from=game-center&v=r54-contact&lang=zh-Hant) · [製作清單](../../05_skybound_riders/PLAN.md) · [素材索引](../../05_skybound_riders/assets/ASSETS.md) · [SR-12.2、15](2026-12-30-skybound-portrait-atlas.md) · [AR-122 模型](2026-12-30-skybound-tripo-live.md)

2026-12-30。遊戲內版號 **0.5.4**，腳本版號 `r54-world`，直式與地圖樣式版號 `r54-world2`，震動相關腳本與設定樣式 `r54-impact`，花林 `r54-grove`，引擎與入口 `r54-contact`。整合分支 `codex/skybound-scenery-r52`，目標 `littlebow11549/games` 預設分支 `claude/fervent-ride-4h0vjm`。從 4c66737 整合，保留 GC-14 收藏排列。實際首張與卡片同走 `assets/js/stage.js`，入口仍列試玩，首頁只換該腳本的快取版本。

## 發布與玩家路徑

- 目前試玩版為 [26838e7](https://github.com/littlebow11549/games/commit/26838e78fe07d130ab3db4a1c7fc4e208f5501fb)，[Pages 52741679745](https://github.com/littlebow11549/games/actions/runs/52741679745) 已發布。開啟遊戲後可由「設定選項 → 撞擊震動 → 試震」體驗三段衝擊。支援的觸控裝置預設開啟，iPhone Safari 不提供此 API。詳見 [最新撞擊影片](../../game-library/records/skybound-r54-strike/asset.mp4) 與 [M96 實測](../../game-library/records/skybound-r54-contact-live/record.json)。
- [遊戲提交 1458273](https://github.com/littlebow11549/games/commit/145827377af46af1d7c2c1de60aba532003cd163) 已在遊戲中心發布為試玩。[Pages 52718891916](https://github.com/littlebow11549/games/actions/runs/52718891916) 成功。其他遊戲、CMS 系統與已定案的主圖均未重製。沿用玩家指示「直接更新到遊戲中心」及「插畫不要動」。
- 開始遊戲 → 自由飛行 → 選角色 → 場景。台北可選「高空滑翔」「信義俯衝」「橋下掠水」。上海可選「南浦橋下」，東京可選「彩虹橋下」，洛杉磯可由「海岸碼頭」飛向碼頭。大世界七個出發區域連成同一塊地形。
- 場景頁可先開地圖選導航，起飛後按右上視角和暫停下方的小地圖或 M，飛行與倒數一起暫停。可自由選點、跟著建議航線，或清除導航。畫面中央沒有自動操舵。相機按鈕或 V 在第一人稱與第三人稱間切換，選項另可選頭後。桌機預設直式，手機隨實際方向轉換。
- 每區有自由探索、8 門競速、90 秒內收集 5 件並突破音障的任務、累計 3 次受擊結束的生存。另有 13 枚自由飛行徽章。遊戲偏好及紀錄延續原儲存位置。預設觸控低檔目標 30 幀，設定可選畫質與 30 或 60 幀，實際值依裝置而異。沿用降低動態時會關閉衝刺鏡頭和速度線。

## 製作與分工

| 交付 | 承辦與重現入口 | 決議與驗收 |
|---|---|---|
| SR-15 ／ [AR-SR15](../art-requests/2026-12-30_skybound-riders_atlas.md) | 城市底圖 characters、自然區 desert，中央製圖、投影和導航，release_review 複查。[atlas](../../05_skybound_riders/js/atlas/) | 16 張區域圖與詳圖、11 張小圖。地圖採世界公尺座標，北向 −Z。分區載入、預讀與錯誤重試。競速顯示剩餘航門和順序。 |
| SR-15.5b～d | 中央 [HUD](../../05_skybound_riders/css/hud.css)、[直式](../../05_skybound_riders/css/portrait.css)、[右上位置測試](../../05_skybound_riders/tests/radar-layout.cjs) | 玩家最新紅框優先。按鈕回原位，圓盤放正下方。底部保留圖資署名及手勢區。修正英文窄螢幕導航與切換鏡位提示碰撞，測按鍵中心及下緣。 |
| SR-16 ／ [AR-SR16](../art-requests/2026-12-30_skybound-riders_speed.md) | characters 原創技能和道具，desert 實體道具，中央整合。[圖集](../../05_skybound_riders/assets/records/flight-icons.json) · [3D 拾取物](../../05_skybound_riders/js/pickups.js) | 兩張 2560×512 透明圖集，10 個 512² 功能圖。五種物體合批。飛劍加速與轉向、天使護盾及回能、飛行器免費衝刺、念力吸附及減速、裝甲範圍震盪。 |
| SR-16.3c | 中央 [速度線](../../05_skybound_riders/js/velocity.js) · [追尾](../../05_skybound_riders/js/chase.js) · [風聲](../../05_skybound_riders/js/audio.js) | 取遊戲場景底色做 Overlay。普通加速、轉衝刺、持續和煞車分別控制。前緣、光束、細線與掠過痕在主視圖一次繪製，1182 個三角形。每次可見做一次 GPU 畫面複製，反射及低動態不複製。沒有提高材質或降低場景物件數作為特效開關。 |
| SR-17.1～3 ／ [AR-SR17、18](../art-requests/2026-12-30_skybound-riders_world.md) | 街廓 taipei，海外地標 cities，中央整合。參見[圖資](../../05_skybound_riders/tools/geodata/README.md)、[台北建築](../../05_skybound_riders/assets/records/landmarks-taiwan.md)、[三城地標](../../05_skybound_riders/assets/records/landmarks.md) | 上海、東京與洛杉磯採 WGS84 當地投影。新增 9 個資料檔，連台北共 12 個。海外 32 個導航點含 30 立體地標、2 處水域。台北加強紀念堂、車站、圓山飯店、松山機場等。洛杉磯海岸補救生站、球場與植被。 |
| SR-17.4 | 中央 [導航](../../05_skybound_riders/js/navigator.js) · [語音分段](../../05_skybound_riders/assets/records/navigation-voice.json) | 已獲准在 Sound 私人工作區儲存台灣華語與日語兩個聲音，英語採原聲庫。按語系載入已剪完的短句，18／18／19 段，含起飛、技能、導航與避險。無權限資料或聲模識別碼。讀音不合格的華語音障、磁力，英語音障、護盾，日語磁力沿用提示音與畫面。短促警告不說錯誤的危險種類。 |
| SR-18.1、1b、1c | desert 自然區、花海，cities 翻沙，中央水面整合。[水面](../../05_skybound_riders/js/waterskim.js) · [飛沫](../../05_skybound_riders/js/spray.js) · [自然區](../../05_skybound_riders/js/wild/) | 接觸按當地水位判斷，平掠阻力、側傾雙側尾跡、入水衝量與回彈、飛沫落回和岸界剔除。新增單獨的掠水及撞水聲。自然七區保留細節，花田加逆光、飄瓣與風壓，沙丘加地紋及雙側翻沙。 |
| SR-18.2、2b | characters 與中央 [動作](../../05_skybound_riders/js/riders/inertia.js) · [顯示取樣](../../05_skybound_riders/js/presentation.js) | 用骨架解算前的姿態過渡處理施技、收招、受擊及轉向，避免腳底和握把漂移。實際畫面在兩個已完成的固定步之間取樣，最多多一個 90 Hz 物理步約 11 毫秒。計分、碰撞和輸入仍用模擬狀態。 |
| SR-18.3 | release_review 與中央 [測試及錄製](../../05_skybound_riders/tests/) | 直橫安全區、選角、三語、航圖、姿態、音效和水陸交界。實機對照採瀏覽器內的遊戲程式與真實模型，沒有以生成圖片代替。實體手機流暢度、熱降頻及實機 GPU 還未驗到。 |
| SR-18.4 | 中央 [碰撞回饋](../../05_skybound_riders/js/impact.js) · [需求](../art-requests/2026-12-30_skybound-riders_world.md) | 觸控裝置獨立開關、試震、碰撞事件、三語及暫停中斷。|
| SR-18.5 | 中央與 game-qa [自然區](../../05_skybound_riders/js/wild/forest.js) · [複核](../../05_skybound_riders/tests/canopy-mirror.mjs) | 保留相同植栽畫面、觸碰及倒影，壓低換區負荷。 |
| SR-18.6 | 中央與 game-qa [碰撞警示](../../05_skybound_riders/js/encounters.js) · [計時](../../05_skybound_riders/tests/physics.mjs) | 撞擊或格擋當步清除警告，保護期滿即恢復。 |

## 版本保護與限制

以 9df67c9 核對 36 項既有圖片及交付、15 個 AR-122 遊戲 GLB。插畫、人物卡、入口圖、字標、原始五位 Tripo 母模與各檔模型沒有改動，未使用追加點數。現有 65 份圖片原件、60 件無損交付、5 張三視圖只作來源、7 個音效及語音組，另有獨立的模型及授權資料。新增資料目錄分開存放二維航圖、圖示、地標與各自可重建工具。測試、工具、原件及收件庫沿用 Pages 排除規則。

- 街廓依 © OpenStreetMap contributors 經 Geofabrik，ODbL 1.0，地形為 Mapzen Terrain Tiles／Skadi。海外抽取日期 2026-12-29。投影測試只驗定位公式，未測繪每一幢建物。部分街區資料不全，以地面輪廓、遊戲建物或估算高度表現。全圖、立體地標與自然區不可當作真實導航。詳見[來源、授權及衍生檔下載](../../05_skybound_riders/flight/data.html)。
- 參考 M27、M28 只作鏡頭、植被及動勢比對，不重製或轉載第三方遊戲角色、畫面與聲軌。強光時天空最亮處光束會變淡。低空植被斜看仍有局部重複，石門與遠山某些角度可見簡化的輪廓。未宣稱已達兩段參考影片的畫質。
- 使用者提供紅框截圖的對話內影像沒有獨立檔案，按 LIB-01 記 M75 待補原件。其餘原件與操作紀錄按項目封存。共用做法已更新 [skill-library ffe9fff](https://github.com/littlebow11549/skill-library/commit/ffe9fffa7522a15576173ca82b4b23c9487df1af)，含 E54、55、57、58、59、61。索引檢查 0 錯誤，已核對遠端 main。

## 檢查與重製

在 `05_skybound_riders` 內以 Node 22.12 或以上、Playwright、Sharp、@napi-rs/canvas、FFmpeg 執行。Chromium 使用 ANGLE Mesa llvmpipe。WebKit 視本機安裝設定 `SR_WEBKIT`。軟體渲染的每幀擷取需額外時間，勿當作實際播放幀率。每日清單和採用紀錄見 [PLAN](../../05_skybound_riders/PLAN.md) 及 [USAGE](../../game-library/USAGE.md)。

```bash
node tools/audit.cjs
node tests/haptics.mjs
node tests/haptics.cjs
node tests/hub.cjs
node tests/landmarks.mjs --integrated
node tests/landmarks-taiwan.mjs --city
node tools/atlas/city-check.mjs
node tests/tours.mjs
node tests/feats.mjs
SR_ALL=1 node tests/course.mjs
node tests/layout.cjs
node tests/radar-layout.cjs
SR_ALL=1 node tests/atlas.cjs
node tests/atlas-recovery.cjs
node tests/portrait.cjs
node tests/velocity.mjs
node tests/velocity.cjs
node tests/skim.mjs
node tests/spray.mjs
node tests/spray.cjs
node tests/navigation-voice.cjs
node tests/motion.mjs
node tests/presentation.mjs
node tests/bloom.mjs
node tests/sand.mjs
```

飛行比對依 `tests/reel-r54.cjs` 的初始條件和輸入，兩版皆逐幀繪製。遊戲相機 480×960、30 格／秒，中檔，種子 45291。`SR_PRE` 指向 9df67c9 的遊戲目錄，`SR_TREE` 指定擷取的舊版，`SR_OUT` 各用獨立工作目錄。遊戲影片按 `tests/reel-sound.cjs` 以實際事件及原 Web Audio 節點混音，剪接點省略會被截斷的短句與重複起飛播報。動作檢查片則以 `tests/reel-actors.cjs` 讀取兩版真實骨架，同光線同視距，每人 390 幀，60 格／秒，沒有聲音。`tests/reel-cut.cjs` 用 `SR_WORK/font/Bold.otf` 和 `Regular.otf` 的 Noto Sans CJK TC，加章節和左右標籤，不插幀。衝刺片左側是本輪首次速度線候選，其餘左右比較以 9df67c9 為準。四城中三個海外起點改依新地標，逐城同操作，地理位置有差異。

## 已歸檔項目

- [M75 玩家定位](../../game-library/records/skybound-r54-marked/record.json) · [M76 五人動作、圖示與導航](../../game-library/records/skybound-r54-motion/record.json) · [M77 城市和地標](../../game-library/records/skybound-r54-cities/record.json) · [M78 自然七區與貼地](../../game-library/records/skybound-r54-nature/record.json)
- [M79 掠水初版](../../game-library/records/skybound-r54-water-v1/record.json) 是先前已交付、仍採舊版地圖與速度線的對照。[M80 衝刺光效](../../game-library/records/skybound-r54-boost/record.json) 已改用右上錨點和疊加。

- [M81 五人動作](../../game-library/records/skybound-r54-riders/record.json) 32.5 秒，60 格／秒。M80、M81 已核對 H.264 解碼、逐章時間及總幀數。兩支均為實際程式輸出。

- [M82 六種畫幅的 144 組航圖](../../game-library/records/skybound-r54-atlas/record.json) · [M83 遊戲中心主圖與卡片](../../game-library/records/skybound-r54-live/record.json)。原始量測與截圖見各紀錄的 `asset.zip`。

- [M84 掠水、撞水與河岸](../../game-library/records/skybound-r54-water/record.json) · [M85 四城試飛](../../game-library/records/skybound-r54-cities-film/record.json) · [M86 貼地飛行](../../game-library/records/skybound-r54-close/record.json)。
- [M87 右上地圖、導航及實際入口](../../game-library/records/skybound-r54-radar/record.json) 封存 HUD 修正前後、兩引擎的量測表、疊加特效、三語、選單和上線檢查。

## 前七支遊戲實錄與初次撞擊驗收

| 收件 | 原檔 | 觀看重點 |
|---|---|---|
| [M80 台北雙衝刺](../../game-library/records/skybound-r54-boost/record.json) | [MP4](../../game-library/records/skybound-r54-boost/asset.mp4) | 6.5 秒。左為早期細線，右為取樣背景的疊加光束。3.17 秒轉第一人稱。 |
| [M84 掠水與撞水](../../game-library/records/skybound-r54-water/record.json) | [MP4](../../game-library/records/skybound-r54-water/asset.mp4) | 16 秒。6.8 秒撞水，10 秒轉台北河岸，河面出發由 10.85 m 降至 5.64 m。 |
| [M85 四城試飛](../../game-library/records/skybound-r54-cities-film/record.json) | [MP4](../../game-library/records/skybound-r54-cities-film/asset.mp4) | 21.5 秒。台北、上海、東京、洛杉磯分別於 0、6、11、16 秒開始。 |
| [M89 七區探索](../../game-library/records/skybound-r54-nature-film/record.json) | [MP4](../../game-library/records/skybound-r54-nature-film/asset.mp4) | 30 秒。沙丘、緋林、瀑布、雪域、峽谷、群島、海岸。 |
| [M88 直式航線](../../game-library/records/skybound-r54-solo/record.json) | [MP4](../../game-library/records/skybound-r54-solo/asset.mp4) | 31 秒。單畫面新版。0、6、13、18、25 秒依序南浦橋、彩虹橋、晴空塔、聖塔莫尼卡碼頭和洛杉磯市區。 |
| [M81 五人動作](../../game-library/records/skybound-r54-riders/record.json) | [MP4](../../game-library/records/skybound-r54-riders/asset.mp4) | 32.5 秒。五人同模型的動作驗收，60 格，無聲。 |
| [M86 貼地飛行](../../game-library/records/skybound-r54-close/record.json) | [MP4](../../game-library/records/skybound-r54-close/asset.mp4) | 10.1 秒。翻沙後於 5.3 秒轉花田，7.73 秒轉第一人稱。 |

- [M90 互動比對與逐幀資料](../../game-library/records/skybound-r54-reel-qa/record.json) 的 [ZIP](../../game-library/records/skybound-r54-reel-qa/asset.zip) 含離線比對頁，27 段、86 個取樣時間點、157 張遊戲圖。可拖曳、切換全畫面或載入下載的同組影片。Chromium 和 WebKit 均已驗收。七個下載網址逐一讀回，SHA-256 全部符合，H.264 解碼共 5,403 幀、147.6 秒。
- 遊戲畫面由 Chromium WebGL 逐幀運行，直式每側 480 × 960，影片每秒 30 格。五人檢視另用每秒 60 格。音效依實際遊戲事件和遊戲時鐘重播。參見 [實錄腳本](../../05_skybound_riders/tests/reel-r54.cjs)、[動作](../../05_skybound_riders/tests/reel-actors.cjs)、[聲音](../../05_skybound_riders/tests/reel-sound.cjs)。這些數字只描述輸出檔。
- 除 M80、M88 外，左側為 9df67c9，右側為 1458273。沿用各版起點與相同操作，定點掠水和貼地鏡位另固定起始姿態。後續右上間距、震動和樹林優化採獨立檢測，七支歷史影片維持原樣。
- [M91 碰撞震動及取消](../../game-library/records/skybound-r54-impact/record.json) 的 [ZIP](../../game-library/records/skybound-r54-impact/asset.zip) 內有 `impact/contact/touch-impact.json`、連續三張台北出發、接近、受撞截圖及公開站實際觸控腳本。[收件提交 0375e1a](https://github.com/littlebow11549/games/commit/0375e1ae6e6a7385c23b10d62212d7821a3ba532)。

## SR-15.5d　導航框和右上小地圖的間距

WebKit 先測出 703 × 1520 和 768 × 1024 的導航框重疊小地圖。game-ui 固定按鈕寬高相等，統一使用飛行介面的字級計算右上按鍵高度，保留紅框位置、署名與插畫。game-qa 以 15 種尺寸、三語、第一人稱／第三人稱／頭後三種視角重跑，Chromium 135 組與 WebKit 135 組全過。核對小地圖及畫布均為正圓，直式導航框與含圖示的地圖至少相距 4.56 CSS 像素，原兩組分別為 9.48 和 8.02。測試使用瀏覽器尺寸模擬。

中心首頁保留 SL07 的活動連結，僅調整載入版本。遊戲內劇本、模型、圖資與飛行計算不變。`tests/radar-layout.cjs` 新增圓形外框、畫布、右下圖示和導航間距檢查，`tests/hub.cjs` 驗證桌機、手機試玩連結。

[SR-15.5d f1a3c45](https://github.com/littlebow11549/games/commit/f1a3c4560d8dd7efab6a89667896172f089dac8b) 由 [Pages 52726358296](https://github.com/littlebow11549/games/actions/runs/52726358296) 發布。重新讀取公開站六條連結及 239 個檔案，SHA-256 全部相符。第三次公開試玩經遊戲中心首圖、五人選角、九動作檢視器、天使低檔模型、台北高空滑翔，開航圖選台北 101、啟動曦光守護、換第一人稱、直橫切換、換第三人稱、暫停續飛，全程無請求或載入錯誤。直式 390 × 844 轉向前後，地圖為 79.94 × 79.94，導航與地圖圖示的最近間距均為 6.81 CSS 像素。見 M87 的 `gap/published/`、`recheck/f1a3c45.json` 和 `public/live-all-f1a3c45.json`。GitHub 對整站包體大小與工作流程的 Node 版本提出警告，工作流程及部署均成功。

## SR-18.4　撞擊震動

- 在主選單或暫停頁開「設定選項 → 撞擊震動 → 試震」。裝置須有觸控或粗指標並提供 Vibration API。支援時預設開啟，設定隨 `skybound-riders.options.v1` 儲存，與音量、降低動態效果各自獨立。舊 `flight/?quick` 試飛入口的操作面板共用此開關。
- [觸覺模組](../../05_skybound_riders/js/impact.js) 只由主遊戲與試飛入口處理正在飛行的 `hit`，另支援主設定頁主動試震。接 [Flight.collide](../../05_skybound_riders/js/flight.js)，依序震 240、155、80 毫秒，中間停 45、55 毫秒，總計 575 毫秒。原本 1.65 秒保護期照常生效。護盾格擋、天使防護、低空掠水、普通加速、近失與導航提示均不觸發。俯衝撞水或撞地照實判定。切到背景、地圖、暫停、離開或關閉會取消尚未結束的震動。生存挑戰最後一次受撞保留震感。
- 實際強度由作業系統與馬達決定。瀏覽器可能因未互動、權限、省電或裝置設定忽略呼叫。iPhone Safari 未提供此網頁 API。不支援時不出現控制項，原有鏡頭、聲音、命中提示和速度損失保留。瀏覽器回傳拒絕時試震顯示提示，回傳成功也不等同量到馬達。
- 驗證用 Playwright 攔截震動請求，記錄 WebGL 兩個入口在街廓版台北 101（X 4017，Z 1144）高度 231 公尺由正南接近。兩者各判定一撞且送一次正確節奏，按暫停各送一次 `0`。另測護盾、關閉後撞擊、橫直切換、地圖中斷、最後一次生命撞擊、三語保存和無支援 WebKit。未測實體手機震幅。
- [SR-18.4 597b8c5](https://github.com/littlebow11549/games/commit/597b8c5ac0442ee48e43093486fb4f3237f1f1d1) 經 [Pages 52734445847](https://github.com/littlebow11549/games/actions/runs/52734445847) 發布。主圖和卡片三語共六條入口及 240 個線上檔案全部核對。由中心公開頁以 390 × 844 Chromium 觸控模式按俯衝，不開開發旗標、不指定玩家座標。台北高空滑翔在 0.63 km、離地 248 m 記錄 358 km/h。至 0.90 km、離地 19 m 顯示「碰撞減速」及 142 km/h。當下偵測一次震動請求，傳遞原生方法回傳 true，無載入錯誤。截圖異步完成時角色已回彈。此處沒有測量手機馬達。

## SR-18.5　花林與水面倒影

- [植被提交](../../05_skybound_riders/js/wild/canopy-view.js) 在有平面倒影的畫質中，同時保留玩家和水面反射視錐所需的植物。依序合併相鄰的可見樹木，草花沿用 12 m 地塊的矩陣和顏色。保留原本的植栽上限、碰撞、陰影、遠近分級和排序。低畫質仍按單株檢查。轉向、前進和變焦均預留邊界，旋轉螢幕後重算。
- [測試](../../05_skybound_riders/tests/canopy-mirror.mjs) 涵蓋 320 對鏡頭、985,280 次判定、47,575 次只在倒影出現的物件，未漏交可見物件。10,000 組植栽矩陣與 Three.js 逐一比對一致。另測靜止鏡位切地塊、空清單及容量截斷。獨立複核以真實種植資料重跑三檔各 32 個姿態，中高檔分別有 3,789 及 5,997 次僅出現在倒影內的植株中心，全數保留。
- [同鏡位檢查](../../05_skybound_riders/tests/bloom.cjs) 以 597b8c5 對照。直式 390 × 844 的低檔 11 張與中檔 11 張、橫式 844 × 390 的高檔 6 張逐像素一致。各檔合計送交繪製的三角形數分別減少 0%、40.53%、37.06%。涵蓋花田、御劍、回望山坡、海岸、上游、瀑布和降低動態。三種畫質各 64 次花田換區，近花根部無異常增減。
- 以相同地形、飛行輸入和鏡頭在 Node 交錯執行前後版本，先暖機再做四趟，每檔每版 1,404 筆。植被更新的第 95 百分位耗時依低、中、高檔分別為 5.11 → 4.13、5.97 → 4.14、7.50 → 5.77 ms。中高檔增加視錐檢查，兩者每幀中位數也由 0.026、0.028 ms 增至 0.081、0.134 ms。僅計 CPU 植被更新，不含 GPU、全幀、實機記憶體或熱降頻。

- [SR-18.5 000fe8c](https://github.com/littlebow11549/games/commit/000fe8c72b60d8faa985f9ddd637436a7c9e960b) 經 [Pages 52739290866](https://github.com/littlebow11549/games/actions/runs/52739290866) 發布。六個遊戲中心連結和 240 個線上檔案核對完成。公開站另以中檔御劍飛過緋花森林，直式追尾、第一人稱、橫式、回直式追尾，暫停再續飛。主角、引擎與四個花林模組實際載入，四組地圖與上方控制列相隔 27、27、10、27 CSS 像素。台北主圖與卡片路徑另以手機和桌機視窗試玩。Chromium 觸控模擬無例外。整站部署仍有包體及 Node 版本提醒。
- 共用方法已更新 [skill-library 02277f1](https://github.com/littlebow11549/skill-library/commit/02277f1fae6deb1a1b2e9f3e53dd1f270e8dda17)。E54 逐幀事件、E55 小地圖淨距、E57 震動與防誤觸、E61 反射視錐。指標檢查 0 錯誤，已核對遠端 main。

## SR-18.6　撞擊與接近提示同步

- 逐格檢查發現，同一步碰撞後有時仍會短暫顯示「正前方 11 m」。原因是接近檢查每隔約 85 毫秒更新，碰撞發生在兩次取樣之間。先以 [物理回歸](../../05_skybound_riders/tests/physics.mjs) 重現 10.92 m 的舊值。現在由 [Encounters.update](../../05_skybound_riders/js/encounters.js) 在地表、牆面、機群及道具結算後處理受擊保護，該步清空警示，保護結束第一步重新偵測。沒有改動音檔、插畫、地圖、受擊保護長度或震動節奏。
- 實測普通撞擊、道具護盾及天使守護三種情形。兩個遊戲入口各撞上一次建物，警告已清空，各發送一次三段訊號。另通過五人技能、飛行物、拾取、四城七區共 22 趟駕駛員競速及任務、三語與觸控設定測試。
- 重現影片用固定種子 45291，第三人稱凌霄劍仙、同一個速度及姿態接近台北 101。第二趟起拍前用遊戲的拾取函式給護盾。使用實際街廓的碰撞及飛行步進，沒有呼叫強制受撞。記錄器只測瀏覽器呼叫，戰鬥判定由遊戲產生。影片的原速段各 3.2 秒，6.4 秒後為無聲半速對照。遊戲聲軌由原始事件重放，未混入震動擬音。

- [M92 花林與水面倒影](../../game-library/records/skybound-r54-canopy/asset.zip) 收錄 28 組逐像素對照、倒影視野、獨立複核與 SR-18.5 公開站紀錄。[M93 早期撞擊錄影](../../game-library/records/skybound-r54-strike-first/record.json) 保留尚有 11 m 舊距離的畫面，供回歸用。
- 第八支 [M94 撞擊與護盾](../../game-library/records/skybound-r54-strike/asset.mp4) 為 SR-18.6。無護盾、護盾兩趟各 96 格，重錄前後既有飛行欄位全部相同。兩段都在第 51 格（從 0 算起的索引 50）碰到塔身。無護盾從 438 降到 170 km/h，觸發「碰撞減速」與一次三段震動。有護盾從 438 到 436 km/h，顯示「護盾抵擋」，沒有震動。兩側距離警告同時消失。影片內的亮條代表指令，手機馬達強度由系統控制。
- [M95 八支影片離線比對及重製紀錄](../../game-library/records/skybound-r54-strike-board/asset.zip) 有 28 段、90 個時間點、165 張取樣，先看撞擊。Chromium 與 WebKit 均測過觸控、鍵盤與播放。八支影片分檔歸庫，合計 157.6 秒、5,703 格。M96 的 `contact-test/download-check.json` 核對 GitHub 影片、庫內收件和本機檔案 SHA-256 一致。

## 目前公開站與撞擊驗收

[第 96 號收件](../../game-library/records/skybound-r54-contact-live/record.json) · [原始紀錄與檢查腳本](../../game-library/records/skybound-r54-contact-live/asset.zip) · [實作](../../05_skybound_riders/js/impact.js) · [兩入口測試](../../05_skybound_riders/tests/haptics.cjs)

- SR-18.6 從遊戲中心主圖進台北高空滑翔，以 390 × 844 觸控模擬，按住俯衝。未啟用開發模式，未指定座標。接近時 0.64 km、離地 249 m、358 km/h，尚未震動。實際受擊回呼在 0.91 km、離地 16 m、158 km/h，顯示「碰撞減速」，接近警告已清除。兩次取樣相隔一段時間，截圖另有延遲。瀏覽器原生 `navigator.vibrate` 接受一次 `[240,45,155,55,80]`。手機實際震感、熱降頻和長時幀率仍需實體裝置。
- 六條入口、11 份主要資源和公開站 240/240 檔案逐一回讀。包含 15 個 GLB、27 張航圖、2 張功能圖集及 3 個語音檔。首輪曾等待標題逾時，保留紀錄。相同線上版本重跑通過。另以 Chromium、WebKit 各用繁中、日、英文分別點主圖和卡片，12 個全新工作階段均進入對應主選單及設定。WebKit 不顯示試震。無實體 iPhone 量測。
- 公開站另由主圖和卡片驗證手機及桌機視窗，測台北技能、選角、導航、視角及暫停續飛。緋花森林從第三人稱切到第一人稱，轉橫式、回直式後切回第三人稱。主圖與卡片使用同一版。全站封裝體積及 Node 版本仍有部署提醒，工作已成功。
- 在實際遊戲模組以記錄器替代震動馬達。低中高三檔，各有五位角色從四城七區標準起點展開的 165 趟，另加樹、岩石、橋面、飛機、鳥群、鴉群與橋下通行 95 趟。合計 780 趟。普通受擊 255 次只在受擊當步送一次，護盾格擋 255 次、關閉震動 255 次和安全穿橋 15 趟未送震動。詳見 `contact-test/grid-summary.json`。競速與任務另以五人跑完各 55 趟，110 趟全通過。保護期、入水、三語與 24 個設定按鈕大小另測。
- 收件提交 [M92～95](https://github.com/littlebow11549/games/commit/26300643edc455a0703405a5b57d6dc85887d980) 和 [M96](https://github.com/littlebow11549/games/commit/c034800f73e02cc5aba403256de6703619ef645f) 已與遠端核對。本輪庫內 43 個檔案的 Git 物件一致。再次下載 M92～96 五份檔案，三個壓縮檔共 337 個項目可解開，內含檢查碼都相符。

## 初版線上驗證與幀時工具

- 由遊戲中心主圖進入，390 × 844 繁中觸控模擬。五人可選，天使九動作，台北高空滑翔，右上小地圖開圖再返回、曦光守護、第一人稱、844 × 390 橫式、第三人稱、恢復直式、暫停續飛。小地圖外框與按鍵列的距離為 27、10、27 CSS 像素。另以桌機 960 × 540 由下方卡片進入，預設直式，飛行器從橋下掠水出發並使用雙渦超頻。
- 兩入口都驗證繁中、英文、日文網址，飛行流程使用繁中。兩次都確認未啟用開發模式，並檢查版本、載入圖資、模型、腳本與回應錯誤。公開站 `239/239` 檔案 SHA-256 與提交一致，包含中心及遊戲入口、腳本、樣式、圖資、15 GLB、27 航圖、2 功能圖集與 3 語音檔。
- 其後 SL07 更新中心內另一款活動網址，保留 [b3cf13a](https://github.com/littlebow11549/games/commit/b3cf13affbdac81b4e307e57e92f3c31b6cf8923)。[第二次部署](https://github.com/littlebow11549/games/actions/runs/52723595045) 後複查中心首頁、入口程式、遊戲首頁、設定模組四個檔案指紋及六條入口，版本仍為 0.5.4。
- [手機幀時入口](https://littlebow11549.github.io/games/05_skybound_riders/?map=streets&from=dive&v=r54-contact&lang=zh-Hant&timings=1) 在遊戲暫停頁額外顯示最近最多 240 格的平均 FPS、P95 幀距與畫面緩衝大小。沿用現行正式程式，沒有遠端蒐集。實體 iPhone、Android 及長時間熱降頻尚未驗證。

## 測試紀錄

- Node 實際生產模組完成三檔地標及整城碰撞、四城七區 88 道門、20 出發位置、94 次到站與三語 117 筆標籤。發版時重新跑過四城七區全部五人，55 次競速、55 次任務均成功，另有素材在內共 24 組自動檢查通過。13 組自由飛行徽章均通過。空中高速動作測試和水面檢查涵蓋五人。
- 直式、橫式及三語操作 276 組，另含手勢列與署名的 117 組。航圖 144 組、連續兩次 503 恢復、暫停再返回。三語導航共 55 句，Chromium、WebKit 分別啟用、靜音與切換。原圖及模型指紋、音訊與整庫素材結構檢查通過。
- 低檔施技單幀最大跳動依角色減少約 81～84%，收招約 86～89%。五人 30、60、90、120 Hz 飛行狀態及顯示取樣測試通過。飛沫以重力 9.81 m/s² 更新，河岸測 12,826 次可見飛沫樣本，16,896 點水位快取與精確取樣相符。緋林 630 公尺跨格檢查 64 次，低中高三檔無近花根位突變。量測值限各測試情境，不外推為實機幀率。

## 貼到新對話

請接手 littlebow11549/games《天際行者》主開發 SR-15～18。先 fetch 預設分支 claude/fervent-ride-4h0vjm，勿強推。依 LIB-01 讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md、[最新交接](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/docs/handoffs/2026-12-30-skybound-world.md) 和 [05_skybound_riders 工單](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/05_skybound_riders/PLAN.md)。本機整合分支 codex/skybound-scenery-r52，試玩版 0.5.4 已上線。沿用 E54、55、57、61，直式優先、地圖右上、插畫不動。先核對 [撞擊震動](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/05_skybound_riders/js/impact.js) 和 [M96 驗收](https://github.com/littlebow11549/games/tree/claude/fervent-ride-4h0vjm/game-library/records/skybound-r54-contact-live)，補測 Android 震感、iPhone 相容性及長時幀率。
