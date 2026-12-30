# 天際行者 SKYBOUND RIDERS

這是 littlebow11549/games 遊戲中心第 05 款公開試玩版。R5.5（v0.5.5）預設使用 AR-122 五位綁骨角色和台北街廓。[完整入口](./?map=streets&from=game-center&v=r55-flight&lang=zh-Hant) 依序進入三語主選單、模式、五人選角和四個城市及七個自然區。台北自由飛行可選高空滑翔、信義俯衝或橋下掠水。點結算立繪可換人。用靜態 HTTP 服務掛載整個 repo，從 `/05_skybound_riders/` 或 `/?game=skybound-riders` 進入。請保留上層共用的中心圖示和三語字標。支援 WebGL 2、ES 模組，無線上套件依賴。

- 遊戲內選自由飛行、競速、任務或生存。自由飛行可在暫停時指定景點，從大世界七個區域中的任何一處起飛。排行榜保存在目前瀏覽器。
- A／D 轉向，W 加速、S 煞車，E 上升、Shift 俯衝，空白鍵衝刺。也可拖曳或用方向鍵控制。Q 暫看後方。V 在第一人稱和第三人稱之間切換。頭後近景請從試飛的「操作」或完整遊戲的「設定」選取。Esc 或 P 暫停。
- 手機可隨時直橫切換。左手搖桿轉彎及升降，右手控制油門、煞車、爬升、俯衝與衝刺，右上角有視角和暫停。設定能改語系、畫質、30／60 FPS、音效、視角與降低動態。
- `?lang=zh-Hant`、`?lang=en`、`?lang=ja` 選語言。`?dev=all` 使用相同遊戲和完整選單，固定種子、隔離存檔，提供 `srReview` 及飛行時的 `review3D`。測試控制只在這個入口開放。

## 同一遊戲內試玩 R56 美術

[遊戲中心試玩入口](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r56-art&art=celestial) · [直接進台北](https://littlebow11549.github.io/games/05_skybound_riders/?map=streets&from=game-center&v=r56-art&art=celestial&lang=zh-Hant) · [原版入口](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r55-flight)

主畫面下方顯示 `v0.5.5 · R56` 時，可以看到十招圖示、五件立體道具和新金色流星。選任一角色，點兩招看說明。操作指南列出五種道具。自由飛行中有機會遇到追星挑戰。從沒有 `art=celestial` 的普通入口進入，沿用原預設。兩個入口都支援長按標誌五秒開啟無限衝刺。插畫、模型、技能判定、進度和排行規則相同。

[素材規格](assets/ASSETS.md) · [影片與測試](../docs/handoffs/2026-12-30-skybound-emblems.md)。執行 `node tools/icons/emblems.cjs --check` 及 `node tools/audit.cjs` 查原始像素。`node tests/emblems.cjs` 核對三語與直橫版面，`node tests/emblem-network.cjs` 測延遲和壞圖。`node tests/relics.mjs`、`node tests/meteor.mjs` 測幾何與狀態。實際渲染用 `tests/relics.cjs`、`tests/relic-flight.cjs`、`tests/meteor-play.cjs` 及 `tests/meteor-mask.cjs`。瀏覽器腳本依賴 Playwright，使用 `SR_OUT` 指定輸出資料夾。

## R5.5 飛行與雙招

預設直式。起飛後右側下鍵為原招，上鍵為第二招，橫式並排。可同時轉向、衝刺和放招。兩招各自計時，選角畫面點技能看說明。以下秒數為持續時間／冷卻時間，從發動起算。

|角色|第一招 F|第二招 G|操作重點|
|---|---|---|---|
|凌霄劍仙|御劍破空 2.5／9|萬劍歸宗 4／15|劍陣朝前 300 m、左右各 20°，轉向掃除空中威脅、收取增益。|
|曦光聖翼|曦光守護 6／16|雲翼飛昇 3.6／11|解除緩速並爬升，俯衝可以提早取消。|
|逐風駕駛|雙渦超頻 3.5／14|矢量迴旋 1.4／8|向左操舵即左轉，否則右轉，共 180°。煞車可停超頻，撞擊和接近邊界可中斷迴旋。|
|超能力者|念力引潮 6／15|相位穿梭 5／14|穿過機群、鳥群時回復 20 能量，仍要避開地面和建築。|
|極光戰神|極光震盪 4／13|反應裝甲 5／17|第一招清除 160 m 內的空中威脅。第二招吸收實際撞擊並回復 25 能量，保留道具盾，沿用 1.65 秒碰撞保護。|

- 四模式隨機出現穿風環、接流星、雙門選獎、連續衝刺、向左或向右轉、爬升或俯衝、掠水。挑戰可跳過，沒完成不扣分。警告優先。能量接近全滿、無限衝刺或沒有冷卻可抵時，依指示替換獎勵。任務要求的五件道具另計。
- 單指按住主畫面標誌五秒。看到確認窗先放手，再點「開啟密技」。衝刺能量顯示 ∞，按住衝刺持續推進，放開即收。再長按標誌或飛行空白處五秒關閉，重新載入也會重設。當局標示為密技飛行，不進一般排行榜。一般拾取半徑 25 m，磁鐵 72 m，念力 200 m。
- 暫停後點「飛行效能」查看本次實際繪製間隔、P95／P99、最長間隔、慢幀與逾 100 ms 次數。滿 30 秒後可比對開頭和最近 30 秒。切換幀率會重算，暫停時間不計，數據留在裝置上。iPhone Safari 沒有網頁震動介面，撞擊以畫面和聲音提示。

## 手機試玩與角色檢視

[選角色](./?stage=riders&map=streets&lang=zh-Hant) · [3D 角色檢視](./?stage=studio&rider=blade&lang=zh-Hant) · [SR-14 交接](../docs/handoffs/2026-12-30-skybound-tripo-live.md) · [製作與驗證](tools/actors/README.md)

直向持機即可遊玩，轉動手機時使用橫向版面，無需重開。選角後開啟 3D 檢視，可旋轉、看全身、試播九種飛行動作及專屬技能。快速連結 `rider` 支援 `blade`、`angel`、`pilot`、`psy`、`armor`。預設僅載入所選角色及畫質的一個 GLB，飛劍、翼根、雙噴射飛行器與尾流由即時骨架對位。

`?timings=1` 會在暫停時顯示最近最多 240 次顯示更新的平均 FPS、P95 幀時和繪圖尺寸，不上傳量測。用手機比較相同畫質與航線時請記錄機種、瀏覽器、螢幕方向和發熱狀態。`?dev=all&models=classic` 僅供開發對照上一套幾何造型。

## 驗證

Node 22.7 以上，不需安裝前端套件。圖像檢查需 Sharp。瀏覽器測試需 Playwright，預設使用 `/usr/bin/chromium`，可用 `CHROME_PATH` 指定。`SR_OUT` 指定輸出資料夾，測試封鎖外部連線。軟體 WebGL 的數值不能推論裝置 GPU 效能。

```sh
node tools/audit.cjs
node tests/physics.mjs
node tests/dual.mjs
node tests/boost-secret.mjs
node tests/pickups.mjs
node tests/sky-events.mjs
node tests/sky-events-world.mjs
node tests/flight-meter.mjs
node tests/apple-flight.cjs
node tests/sky-events-play.cjs
node tests/riders.mjs
node tests/cities.mjs --timings
SR_ALL=1 node tests/course.mjs
SR_ALL=1 SR_SEED=81747 SR_QUALITY=medium node tests/course.mjs
node tests/hub.cjs
node tests/menu.cjs
node tests/layout.cjs
node tests/flight.cjs pc
node tests/flight.cjs phone
node tests/flight.cjs portrait
node tests/camera.cjs
node tests/contacts.mjs
node tests/impact.cjs
node tests/water.cjs
node tests/resize.cjs
node tests/matrix.cjs
node tests/scenes.cjs
```

[設計](DESIGN_SYSTEM.md) · [規劃與工單](PLAN.md) · [美術與程式契約](VISUAL_DIRECTION.md) · [來源和交付](assets/ASSETS.md) · [交接](../docs/handoffs/2026-12-29-skybound-riders.md)

`python3 tools/pack.py <獨立輸出目錄>` 產生隔離私測包。僅打包中心與第 05 款的執行內容，其他四作連回原站。正式環境不會因打包而改動。

## R5 街廓與視角驗收

- `node tests/roster.cjs` 從遊戲中心讀取實際目的地，在相同介面的隔離存檔中驗證五人、三個出發點、視角切換、暫停、結算、重新選角。
- `SR_ALL=1 node tests/course.mjs taipei` 驗證完整街廓上的競速與任務。
- `SR_CPU_COMPOSITE=1 SR_OUT=/tmp/sky-0 node tests/taipei-film.cjs 0` 以 90 Hz 物理、15 fps 取樣，輸出實際遊戲和儀表、風聲 PCM、每幀輸入及軌跡。依序傳 0、1、2 並指定三個輸出目錄，素材不插幀。支援 Mesa 的無螢幕 Linux 環境可另設 `SR_MESA=1 LIBGL_ALWAYS_SOFTWARE=1 EGL_PLATFORM=surfaceless`。
- 舊的 `flight/?map=streets` 書籤保留語言、起點和視角轉至完整入口。加 `quick=1` 可用單獨飛行實驗頁。下方為舊版紀錄。

## 飛越台北　R4.4

在 `/05_skybound_riders/flight/` 直接從空中起飛，或傳 `?from=high`、`?from=dive`、`?from=river`。可加 `lang=zh-Hant|en|ja` 或 `view=first|head|third`，以 & 連接。支援觸控、方向鍵、V 在第一人稱和第三人稱間直接切換、H 收儀表、M 風聲、Esc 暫停。初次使用以第一人稱開始。`?view=first` 與 `?view=third` 均支援直接開場。試飛上方兩個文字按鈕或鍵盤 V 即時切換。頭後近景留在「操作」，原五人版從「設定」選擇。第一人稱依側傾及拉起加速度帶入雙臂。畫面上的「全部模式」返回五角色版本。此入口不寫入分數。

使用專案的 Node 和 Playwright 環境，在本目錄執行。

- `node tests/arms.mjs` 檢查 3 畫質、5 比例、37 關節和肩肘腕距離。`node tests/toggle.cjs pc` 及 `node tests/toggle.cjs mobile` 實測雙向切換，`SR_SWITCH=1 node tests/capture.cjs` 固定步進擷取同一次飛行的視角切換。
- `node tests/soar.mjs` 驗證庇蔽、風聲方向、三起點、飛行及抬頭接手。
- `node tests/air.cjs pc`，另以 `phone`、`portrait` 模擬手機。`tests/flyby.cjs` 取同機位場景。
- `SR_STUDY=1 node tests/perf.cjs` 量測實際 requestAnimationFrame 間隔。若使用測試啟動器，其 SwiftShader 結果只代表軟體轉譯。
- `SR_OUT=/tmp/sr-taipei node tests/scene-survey.cjs` 使用 VIS02 自由鏡位，在初始高空、信義俯衝 5.60 秒、東側邊界分別拍八個方向，輸出畫布原圖、取景表與鏡頭數據。先用共用庫 `game-3d-scene-qa/scripts/scene.js init /tmp/sr-taipei taipei free` 建立空白底表，每輪換新資料夾，勿覆蓋既有紀錄。
- `node tests/contacts.mjs` 從 16 個方位驗證五位角色正撞塔樓、懸挑樓層、橋下上升、轉向接手和重新起飛。
- `node tests/water.cjs` 檢查實際水面及地形網格，只改測試片段顏色以判斷前後遮擋，對照 6 km 內海平面射線和飛行高度場。可見河道、陸地取樣與近岸樣本分開統計，畫面驗收另看原圖。
- `SR_OUT=/tmp/sr-film node tests/capture.cjs` 輸出 24 格／秒的固定時間步實際畫布序列、立體聲 48 kHz 16 位元 PCM 與飛行記錄。用 FFmpeg 合併，風聲增益 6 dB。無畫面插幀，無外加配樂。

### SR-06.2、SR-08.2 舊版入口存查

R4.4 遊戲中心的主按鈕與遊戲卡片使用 `flight/?map=streets&from=dive&view=first&lang=zh-Hant`。`from=high` 為高空起飛，`from=river` 為橋下穿越。既有未傳 `map=streets` 的連結保留手工台北。街廓版需要 WebGL 2 和 DecompressionStream。此版使用開放地形、道路和簡化建物，詳見[圖資授權、製作方式及高度限制](tools/taipei/DATA.md)。

- `node tests/geography.mjs` 和 `node tests/geography.mjs --base` 檢查四個場景位置、七條飛行軌跡、地標、河道、邊界及碰撞。
- `node tests/streets.cjs mobile`、`node tests/streets.cjs pc`、`node tests/streets.cjs base` 檢查不同螢幕、起飛、切視角、暫停、出處連結、三語下載檔及舊版入口的請求清單。
- `SR_GEO=1 SR_OUT=/tmp/sr-streets node tests/scene-survey.cjs` 取得三處各八向鏡位。`SR_STUDY=1 SR_GEO=1 SR_FROM=dive node tests/perf.cjs` 量測三個尺寸的真實動畫回呼間隔。請保留渲染器資訊及原始幀時。
