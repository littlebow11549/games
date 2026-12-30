# 天際行者｜素材索引

[所有檔案、尺寸、雜湊及逐像素比對](manifest.json) · [21 張母稿、舊稿指紋及音效來源](records/skybound_riders_record01_art.json) · [中心六張原稿與提示詞](../../assets/records/game_center_record03_skybound_riders.json) · [AR-122 角色交件](../../docs/art-requests/2026-12-29_skybound-riders_characters.md)

## 發行區與來源

R5.4 圖片清冊共 65 項，含原有 36 項（遊戲中心、插畫與五張建模參考）及新增 29 項功能圖。來源與指定角色改稿可追至 2026-12-29 AR-SR01。中心美術在上層，遊戲執行時不存取 source 或 records。圖片由 ImageGen 獨立製作，透明植被及藝術字保留 alpha。壓縮只用無損 WebP。遊戲運行中的地形、人物、建物、道具、飛機、危險鳥群和尾流以 Three.js 幾何、骨架、動畫及材質製成。

|檔案組|原稿 PNG|使用位置／說明|
|---|---|---|
|中心 `hub-stage` 與 `hub-refresh`|桌面 1536×1024、手機 1024×1536、圖示 1254²、繁中 2172×724、英日 1536×1024|`assets/js/stage.js` 中的 `skybound-riders_*`，遊戲品牌由 `js/views.js` 引用。圖示縮至 1024²，繁中字標等比縮至寬 1536 加透明留白到高 1024。兩份另存 `_spec.png`，其餘沿用原生尺寸。|
|`source/pic/menu` 的 `title01_launch_v3`|1672×941|玩家指定保留五人版。`index.html`、`css/common.css` 與直向構圖。文字、按鈕另畫。|
|`source/pic/menu` 的 `charactor01–05`|5×1024×1536|選角、結算等。04 用 v3 美國超能青年。曦光聖翼保留白羽、頭花和薄紗。|
|`source/pic/sheet`|5×2172×724|E14 正、側、背 T 字建模原稿。02、04 用 v2。僅供建模。`js/riders/` 為當前骨架；AR-122 交接夾十張與本版原稿同 SHA-256。|
|`source/pic/menu` 的 `map01–05`|5×1024×1536|場景選擇與讀取。四城及連續大世界，實飛自行運算。|
|`source/pic/branding`|1733×907|平台分享 Open Graph 圖，私有站的外部抓取依存取權限。|
|`source/pic/world`|2172×724、1024×1536、1254²、1536×1024|`js/sky.js` 混合天光紋理，`js/wild/forest.js` 依地區載入針葉樹、楓樹及草花，分層材質與風場隨距離變化。|
|`source/sfx`|2 份 48 kHz 16-bit 雙聲道 WAV|Sound 原創無音樂風聲及音爆。`tools/loop.py` 將風聲 10 s 等功率交疊成 8.7 s，音爆 3.2 s 原樣。`js/audio.js` 在互動後解鎖，五套專屬聲響、警示、拾取及受擊以 Web Audio 產生。|
|`runtime/fonts` 與 `vendor/three`|Rajdhani、Barlow Condensed、Three.js r188|數字與拉丁字 OFL-1.1，繁中與日文取裝置字型。Three.js MIT。授權隨檔。|

## 重製和驗收

在遊戲資料夾執行 `node tools/build-media.cjs` 及 `python3 tools/loop.py`，再用 `node tools/audit.cjs`。刻意更新稿件需先核實來源表，再用 `node tools/audit.cjs --write` 更新 manifest。核對 31 張交付圖與對應原稿或尺寸規格稿，RGBA 逐像素比較，透明 RGB 另計。`python3 -B tools/check_assets.py` 在 repo 根執行，檢查跨作路徑。舊設計指紋與撤用理由在 records，無權公開的兩支參考片不包入遊戲、圖庫或公開檔案。

## SR-06.2、SR-08.2 台北街廓與地形

遊戲中心 R4.4 試飛 `?map=streets` 的 `runtime/models/skybound_riders_map01_taipei.bin`、`skybound_riders_map01_relief.bin` 分別為 SRC1 街區資料庫（© OpenStreetMap contributors，ODbL 1.0）及 SRH1 高程網格（Mapzen Terrain Tiles / USGS SRTM）。[原始出處、格式、SHA-256 及重製方式](../tools/taipei/DATA.md) · [資料署名](runtime/models/CREDITS.txt)。這些數值資產獨立於美術 PNG 清冊，`tests/geography.mjs` 逐檔核對。在遊戲中心按「立即遊玩」進入試飛時載入。未帶街廓參數的舊版入口不載入。

## R5.2　SR-13、SR-14／AR-122

- 中心六槽維持已確認的 flight 圖與三語 Logo。場景的 horizon、weaves 及對照用 faces 原件在 source/pic，交付無損 WebP。新版 GLB 自帶臉部紋理，正式試玩不載入舊臉圖集。地圖維持原始圖資、反射及碰撞。街廓下載與署名沿用上節連結。
- 五份原始靜態 Tripo 交件仍在 [AR-122](../../docs/art-requests/deliveries/AR-122/manifest-v1.json)，不隨網站發行。角色美術／中央製作，編號 charactor01～05 依序為凌霄劍仙、曦光聖翼、逐風駕駛、超能力者、極光戰神。`runtime/models/skybound_riders_charactor0N_ID_ar122_{low,medium,high}.glb` 是本次專用本體，三檔合計 15 份。由 `js/riders/costume.js` 載入，`js/riders/fittings.js` 等提供獨立裝備，預覽及實飛共用。
- 衍生模型使用三張內嵌 JPEG 紋理。低／中／高的基色邊長分別為 1536／2048／4096，法線與粗糙金屬為 512／1024／1536。手機低檔單位角色為 1,756,888～2,935,608 bytes。圖庫原圖與母模原件不變。遊戲 GLB 與組裝檢視版請勿互換。
- [製程及驗證步驟](../tools/actors/README.md) · [逐檔 SHA、骨架、裝備、接觸量測](records/skybound_riders_record03_ar122.json) · [M69 五位組裝檔](../../game-library/records/skybound-r52-actors/asset.zip)。

## R5.4　SR-15～18　航圖、技能、地標與語音

原本的 36 項圖片與既有 15 個 AR-122 角色檔維持原樣。地圖、技能、道具為獨立介面素材。三城資料和地標僅用於遊戲模擬，建築樣式、高度、植被及裝飾物含推估，不能拿來導航。荒野七區為原創地形。遊玩時只會讀取當前區域、語系及畫質。

| 新增組別 | 檔案、來源與規格 | 用途及核對 |
|---|---|---|
| AR-SR15 | `source/pic/atlas` 原製 27 張 PNG，`runtime/pic/atlas` 對應無損 WebP。四城區域及核心、荒野全域及七區 16 幅，原尺寸 1152、1664 或 1792 方形。另 11 張 176² 小圖 | `tools/atlas/` 使用遊戲投影和地形作圖。`js/atlas/` 另繪目前位置、航點、航道、地標、道具與移動障礙。小圖用於提早顯示，點擊展開完整圖。 |
| AR-SR16A | `source/pic/icons`、`runtime/pic/icons`，兩份 2560×512 PNG 和無損 WebP | `tools/icons/render.cjs` 製作五種角色技能和五種道具。[分格與座標](records/flight-icons.json) 以左上角為原點。空中的道具用 `js/pickups.js` 實體化。 |
| SR-17 | `runtime/models/skybound_riders_map03–05_*.bin`。滬、東京及洛杉磯分別有建物、道路水系及高程 3 檔，共 9 檔 | [資料清冊及 SHA-256](records/geodata.json) · [可重建流程](../tools/geodata/README.md) · [臺北](records/landmarks-taiwan.md) · [海外地標](records/landmarks.md)。© OpenStreetMap contributors 經 Geofabrik，ODbL 1.0，地形 Mapzen Terrain Tiles／Skadi。詳見[資料與下載](../flight/data.html)及[出處](runtime/models/CREDITS.txt)。 |
| SR-18 | `source/sfx` 與 `runtime/audio/sfx` 的 sfx03～04，48 kHz WAV | `tools/shore-audio.py` 合成掠水和撞水聲。`js/surf-audio.js` 隨接水深度、速度及撞擊混音。速度線、沙塵和水花由程式產生，沒有替換天空或人物原稿。 |
| SR-17.4 導航 | `source/sfx` 的 sfx05～07，完成剪輯的 48 kHz 單聲道 WAV，發行版三個 MP3 共 972,084 bytes | Sound 原創導航。華語、英語各 18 段，日語 19 段。[逐句、秒數與文字](records/navigation-voice.json)。只收錄已通過的遊戲片段。使用者核准儲存的兩個原創聲音及服務端識別資料不在此倉庫。 |

執行 `node tools/audit.cjs` 檢核 PNG／WebP 像素、雜湊、音訊、模型與授權。勿把 Geofabrik 大區 PBF、私有聲模、未剪配音或第三方參考片納入公開發行目錄。

## R5.5 程式繪製的技能與事件

AR-SR20.2 和 AR-SR20.3 都是原創即時繪製，用既有角色色和遊戲內素材，未產生新點數費用。65 張圖片、既有圖示集、三語入口圖與五位 AR-122 的母模、遊戲 GLB 和插畫均沿用。以下原件直接供引擎取用，毋須另下載圖檔。

|角色 ID|第二招 SVG 鍵|造型|空間效果|
|---|---|---|---|
|blade|bladeAlt|玉色三劍|六劍由近向前發射|
|angel|angelAlt|金翼、光環和上升箭頭|白羽和金風|
|pilot|pilotAlt|橙色回轉箭頭、翼形機頭|隨方向繞過座艙的雙焰|
|psy|psyAlt|紫色相位軌道和飛星|波紋和錯影|
|armor|armorAlt|藍面金電盾|護甲片受擊變金|

- [第二招圖形原件](../js/alt-symbols.js) 以 104×104 向量座標在 [icons.js](../js/icons.js) 取用，選角及飛行介面分別由 [views.js](../js/views.js) 和 [hud.js](../js/hud.js) 畫出。各實例獨立漸層。第一招沿用原圖示集。
- [空間表現](../js/alternate-fx.js) 由 [engine.js](../js/engine.js) 按角色建立。每次只加一個主鏡頭繪製批次，倒影略過。第一人稱手與袖口及衝刺骨架在 [riders](../js/riders/)。
- [挑戰標示](../js/sky-event-fx.js) 含風環、流星、盾門、磁鐵門、衝刺箭頭、風箏、升降燈及水紋，雙門共用一種挑戰。由頂點色、透明度及金屬切面構成。三語、判定、提示音分別見 [事件文字](../js/sky-event-labels.js)、[規則](../js/sky-events.js)、[聲效](../js/audio.js)。沒有新增音樂或語音聲線。
- [需求和驗證](../../docs/art-requests/2026-12-30_skybound-riders_world.md) · [交接](../../docs/handoffs/2026-12-30-skybound-flight.md)
