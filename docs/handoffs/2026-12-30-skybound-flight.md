# 天際行者 R5.5｜SR-19、SR-20 雙招、空中挑戰、衝刺及手機飛行

[遊戲中心](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r55-flight) · [台北試玩](https://littlebow11549.github.io/games/05_skybound_riders/?map=streets&from=game-center&v=r55-flight&lang=zh-Hant) · [製作清單](../../05_skybound_riders/PLAN.md) · [完整操作和雙招表](../../05_skybound_riders/README.md) · [美術交接](../art-requests/2026-12-30_skybound-riders_world.md) · [無限衝刺先行版](2026-12-30-skybound-infinity.md)

## 整合與驗收

2026-12-30。中央統籌，整合分支 `codex/skybound-flight-r55`，以預設分支 `claude/fervent-ride-4h0vjm` 為發布目標。保留原本選角、封面、Logo、語音、插畫及 AR-122 五人三檔遊戲 GLB。沒有購買點數、生成高模或新錄聲音。公開入口仍為試玩。0.5.4.1 先行版 4663516 的 245 個檔案已由公開站核對，含 15 個 GLB 和 27 張航圖。

- 本次 `0.5.5` 已通過當地整合及獨立 QA。遊戲中心 `assets/js/stage.js` 的主視覺和卡片同步使用 `r55-flight`，首頁換同一腳本快取，完整試玩維持 `map=streets`。舊版獨立 `quick=1` 操作研究頁不列入試玩。未改動的依賴保留舊雜湊。
- 遊戲中心 → 開始遊戲 → 自由飛行 → 點任一角色的兩格招式說明 → 選地圖及起點 → 起飛。手機直向右側上鍵第二招，下鍵第一招，橫向並列。鍵盤 F／G、空白衝刺、V 切鏡、P 暫停。長按主頁標誌五秒並確認啟用無限衝刺，再長按五秒還原。密技不取消撞擊或冷卻，當局不進一般榜單。無密技時，拾取半徑亦為 25 m。
- [美術索引](../../05_skybound_riders/assets/ASSETS.md)列出 AR-SR20.2-01～05、20.3-01～08 及 20.5-01～05 的程式原件及引用。HUD、技能、判定與音效分離，同一畫面可同時轉向、衝刺、施放兩招。飛行音效及三語導航沿用，新增五人第二招音效、挑戰開始和獲獎的短提示。

### 發布回讀與共用庫

- [df456da](https://github.com/littlebow11549/games/commit/df456da832236e079d731e21bd56a02f0ae7de60) 的 [Pages 部署](https://github.com/littlebow11549/games/actions/runs/52772944104) 成功。依提交逐一核對公開網站 272/272 個檔案的 SHA-256，含 15 個 GLB、27 張地圖、兩份圖集與三個語音檔。
- Chromium 及 Linux WPE WebKit 各驗三語主視覺和收藏卡六條連結。由遊戲中心開台北、長按 5 秒、確認、起飛、按住衝刺、兩鍵冷卻、暫停關閉、恢復扣能、結算。WebKit 讀到每小時 1,107 公里與 ∞，關閉後 89%，結算保留「∞ 密技飛行」。這裡驗瀏覽器功能，實體 iPhone 另列於 SR-19.5。
- 共用技能 [7aacde8](https://github.com/littlebow11549/skill-library/commit/7aacde852932ce0e723b1b759ea3224b10be94be)。LIB-01 [M98～108](https://github.com/littlebow11549/games/commit/90d481753dbafbd71c6618250c31238a2928b29c) 收驗證原件，[M109～117](https://github.com/littlebow11549/games/commit/5f1e6d1563d490a87256439802c5f69fa0f12ea2) 收影片及比對工具。遠端 40 份檔案與本地 Git 物件逐一核對。
- [精華](../../game-library/records/skybound-r55-intro/asset.mp4) · [四城](../../game-library/records/skybound-r55-cities/asset.mp4) · [七區](../../game-library/records/skybound-r55-wild/asset.mp4) · [掠水](../../game-library/records/skybound-r55-water/asset.mp4) · [五人動作](../../game-library/records/skybound-r55-actors/asset.mp4) · [十招](../../game-library/records/skybound-r55-skills/asset.mp4) · [直式全片](../../game-library/records/skybound-r55-direct/asset.mp4) · [空中事件](../../game-library/records/skybound-r55-events/asset.mp4) · [47 段離線比對工具和驗證](../../game-library/records/skybound-r55-viewer/asset.zip)。署名及圖資同片尾。依引擎時間逐格取樣，原始控制與重複鏡頭見 M117。新版圖示與流星另見[SR-20.7／20.8](2026-12-30-skybound-emblems.md)。

## 各工單交付

|編號|承辦、實作位置、結果|
|---|---|
|SR-19.1|game-scene／meadow／desert。`js/wild/meadow.js`、forest、woodland、canopy-view。低飛花、草、林緣、風向、遮光與反射。176 個固定樣本、145 個飛行樣本、132 次分格交界。|
|SR-19.2|game-scene／relief／ridges。`js/wild/relief-*.js`、tiles、rocks 和各自然區。迎風稜線、岩拱內緣、山腳及過渡，重用高度資料。分開核對地景、碰撞與水位。|
|SR-19.3|game-scene／urban／cities。`js/cities/` 低空住宅、街燈、公路、車流、樹木和遠景。三檔比對 6,576,870 筆建物實例。H12 調整相近距離的提交順序，對 H5 驗證台北、洛杉磯各五張，相同畫面尺寸、call 和三角形，總計 3,291,600 像素有 17 點不同。營造遠山或測繪區以外海岸的部分為美術延伸。|
|SR-19.4|game-vfx／atmosphere／中央。`sky.js`、`sky-light.js`、`sky-projection.js`、`vapor.js`、`ocean.js` 和 `velocity.js`。雙側天空投影、80×60×32 的共用體積雲、方向光、落日到水面倒影、明暗自調的 Overlay 衝刺。低空、逆光、仰角、雲帶與倒影 42 個天空畫面。速度測試 10 種狀態，有效時主鏡頭每幀只擷取一次底色，倒影不重畫。|
|SR-19.5、19.8|game-engineering／pacing 與 game-ui／中央。`engine.js`、`main.js`、`viewport.js`、`flight-meter.js`、`pickups.js`。90 Hz 固定物理步進，進場先編譯可見與即將啟用的特效及角色。重用緩衝，工具列伸縮先變更投影，再延後 114 ms 調整緩衝大小，轉向即刻重排。一般關卡畫質設定及模型分級未降低。暫停頁顯示平均 FPS，點數值檢查本機飛行統計，不發送資料。|
|SR-19.6|game-qa／replay／release_review 和中央。遊戲中心三語、雙引擎、11 區規則、13 條徽章路線、關卡、水花及錄影。檢查同一路線、同輸入與原角色。影片另附來源和限制。|
|SR-19.7、20.5|game-character／riders／riders。`js/riders/` 手掌及袖口縫接、握把、劍脊與踏板、頭後近裁、五人各自的長推姿勢、解除後復位。五人推進姿勢約 317～433 ms 展開、517～567 ms 退出。三檔各 436 幀頭後頂點掃描，最近 307 mm，近裁 154 mm。45 秒無限推進、轉彎、升降、主技和手部檢查。仍有接觸面微小交疊，飛靴與踏板最深 0.84 mm，靴與發光劍脊 2.88 mm。|
|SR-20.1、20.4|game-engineering、game-ui／中央。沿用 [4663516](https://github.com/littlebow11549/games/commit/4663516) 無限衝刺與 25／72／200 m 掃掠拾取。擴大拾取會改變拿到道具的時刻，緋林提早 11 步取得加速，舊輸入 3.994 秒失敗，保持合理操舵可滿 4 秒成功。HUD 不再把未達標時間四捨五入成已完成。|
|SR-20.2|game-combat／dual、game-ui／中央，game-vfx／alternate／qa。`abilities.js`、`flight.js`、`encounters.js`、`alt-symbols.js` 和 `alternate-fx.js`。獨立冷卻、手動方向、前方扇形、飛昇解除、180° 迴旋、飛行物相位、反應護甲。5 個連招效果 50 個瀏覽器狀態，另測冷卻、受擊、反射與低動態。|
|SR-20.3|game-combat／sky-encounters／release_review 和中央。`sky-events.js`、`sky-event-fx.js` 與 `sky-event-labels.js`。單獨的亂數流。飛行中依地形、距離、水位和操控條件排入 7 種可略過事件。獎勵依當下可用的能量、冷卻或道具發放，未完成不扣分。320 次固定操控，53 條實際地圖起飛，含高空與貼水。遊戲引擎 7 類共 8 次實際成功，雙門左右皆由台北種子 45291 自然觸發，另 6 種固定事件池與起始位置，由飛行輸入完成，無直寫獎勵。|
|SR-20.6|game-qa／independent／model_finish，中央修正。天使守護與裝甲吸收原先在最後 1/90 秒對空中和地面不同步，現在先結算全部接觸再扣時間。保護末拍與過期首拍 144 個案例，含水面與備用盾。預警時不開新事件，重現 5 種距離並以無警告對照。雙門 1,080 組投影，中心點皆避開技能鍵，不代表轉向時整圈永遠不與 HUD 重疊。|

## 驗收重現與限制

請由 `05_skybound_riders/` 執行。地景及角色腳本選項與基線見 [README](../../05_skybound_riders/README.md)。瀏覽器使用 Playwright 和軟體 WebGL2，離線攔截實際路徑，固定步進僅存在於開發參數。中央審查和獨立測試均以候選版檔案為準。原始錄影以 390×844、低檔、每秒 30 次取樣，錄製耗時不等於遊戲速度。

- `node tools/audit.cjs` 核對 65 圖、60 無損發行版、7 音檔和 3 份授權。`node tests/hub.cjs` 核對桌機和手機各 3 語。`node tests/dual.mjs` 檢查 440 種能力與時間組合，另跑最後一拍。`node tests/sky-events.mjs`、`sky-events-world.mjs`、`sky-events-play.cjs` 檢查事件。`node tests/feats.mjs` 從真實起點以操控達成 13 枚徽章，另保留近失敗。
- `tests/apple-flight.cjs` 在 Chromium 的 390×844、DPR 3 下以五人四點觸控，轉 844×390，切第一人稱、恢復、檢查冷卻和暫停。Linux WPE WebKit 以逐風駕駛及極光戰神實畫驗證，同時方向鍵及衝刺後依次觸控雙招。獨立 WebKit 另用平坦地景替身及真實選單、輸入、物理和 HUD 做 76 項斷言，未當成實機。`tests/radar-layout.cjs` 一般及挑戰各 135 組安全區、語系及視角，修正 568 寬版面，重跑 135 組並檢查 3.994 秒計時。
- `SR_PIXELS=1 node tests/flight-cost.cjs taipei dunes river bloom`。R5.4 和 R5.5 四場各 29、23、26、22 張實際繪製，飛行中 WebGL 新連結總計 23 → 0，預先編譯量上升。台北起飛後平均 93,679 → 64,833 三角形。其餘 3 個場景亦下降。並非 GPU 完成時間或手機 FPS。`node tests/flight-endurance.mjs taipei blade 600` 需 Node 24 和 @napi-rs/canvas。模擬 10 分鐘、18,000 次矩陣更新、18 次轉向、雙技能共 112 次。此測試不含像素、音訊和 UI，運算仍有尖峰，需實機確認。
- 未連接實體 iPhone，Safari 的真實觸控邊緣、發熱、耗電、10 分鐘熱降頻仍缺。iPhone 網頁沒有 navigator.vibrate，保留碰撞聲、鏡頭及減速。用相同型號和能源模式，從遊戲中心開台北高空同樣路徑，在 30／60 FPS 各飛 10 分鐘，記錄暫停頁平均值、P95、P99、首末 30 秒、超時和最長間隔。實測前不宣稱 VIS02 全項通過。
- 依使用者指定 LIB-01 查共用技能庫與 GitHub 預設分支，製作表記錄採用項目及未用原因。參考 M27、M28、M70、M74～96，來源影片私存。此次只收原創引擎畫面及可重現做法。遵循開工工具箱、VIS-01／02、E53～55、57～61 和各部門採用紀錄。共用技能、收件包及公開驗證須核對遠端提交。

## 貼到新對話

請接手 littlebow11549/games 的 05_skybound_riders《天際行者》主開發。先 fetch 預設分支 claude/fervent-ride-4h0vjm，勿強推。讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md、[SR-19／20 交接](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/docs/handoffs/2026-12-30-skybound-flight.md)及[工單](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/05_skybound_riders/PLAN.md)。核對 codex/skybound-flight-r55 整合版、遊戲中心實際版號及影片歸檔。沿用直式優先、五人雙招、原插畫與 LIB-01，優先驗 iPhone Safari 長飛、轉向與發熱。
