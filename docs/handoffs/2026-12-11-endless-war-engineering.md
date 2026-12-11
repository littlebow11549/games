# 無盡之戰｜程式端交接（Claude 中央，2026-12-11，持續更新）

接手者（Claude 或 GPT）先讀這份。規則：程式由 Claude 做；GPT 只在使用者要求時接手程式。

## 怎麼跑、怎麼驗
- 試玩：https://littlebow11549.github.io/games/03_endless_war/　評測：同網址加 `?dev=all`
- 單元測試（必須全過才能推）：`node --test 03_endless_war/tools/tests/*.test.mjs tools/tests/i18n-langs.test.mjs`
- 冒煙：`NODE_PATH=$(npm root -g) node 03_endless_war/tools/qa/slice-smoke.cjs`（要 PASS）、`kaiju-smoke.cjs`（errs 為空）
- 實機截圖巡檢：在 `03_endless_war` 執行 `NODE_PATH=$(npm root -g) node tools/qa/screen-tour.cjs <輸出資料夾>`（errors 為空）；截圖交總監審
- 執行用素材：改 `tools/art/build-runtime.py` 後跑 `python3 03_endless_war/tools/art/build-runtime.py`（約 5 分鐘，會重寫 `data/art-catalog.json`）
- 版本：`js/version.js` 的 VERSION 每次改程式都要加；新增 js 檔要加進 MODULES（有測試）
- 推送：先 `git fetch origin claude/fervent-ride-4h0vjm` 合併，再推 `claude/elegant-dijkstra-6d8j30` 與 `claude/fervent-ride-4h0vjm`。部署看 `gh api repos/littlebow11549/games/actions/runs`；GPT 連續推送會把前一次部署取消，要等到有一次 success。

## 已完成並推送（commit）
| 內容 | commit |
|---|---|
| 穿牆修正：牆是實心、走廊不穿房間也不交叉；`tools/tests/walls.test.mjs` 檢查 11 關 | 7cbd052 |
| 10 關選關主視覺、慢網路不閃空白、石破暫用頭像、DEBUG 標籤不影響版面、AR-051 需求單 | 58ecafd 起 |
| V2.3 主框（暫停／設定／結算）、祝福卡插圖與卡框、首領與失控度條、AR-044 HUD 切片、預警 v2 脈動、漫畫衝擊格、7 款 v4 技能符號、1-2 劇情 CG03～06 戰中播放、敵人頭頂血條 | 05dddf9、569d2c5 |

## 進行中（未推送，在工作目錄）
1. **主選單流程**（使用者指示）：開機→主選單（背景放 OP：有 `assets/runtime/video/op.mp4` 就播影片，否則主視覺與 CG 推鏡輪播；音樂 `bgm_op`）→「開始遊戲」→ 世界地圖（AR-040 世界地圖素材；不能進的區鎖住，鏡淵未解鎖不顯示名稱）→ 作戰簡報（只列該區已解鎖關卡）→ 出擊。「設定」從主選單開。移除選單的「即將開放」預告關。
2. **總監實機審核必修（程式）**：
   - 所有彈窗主／次按鈕改 `.jade-btn.primary/.secondary`（AR-044 淺玉箭頭）
   - 直式鏡頭：主角與預警不能落在右下技能鈕群下面（主角約在畫面高度 50～55%）
   - 敵人頭頂血條等比放大（`js/combat/foes.js`，已改，待驗）
   - 祝福卡名、靈獸名、連動說明、房間名做成三語 i18n
   - 確認「朱厭・測試」只在評測模式出現
   - 語言鈕與「共鳴」文字壓到端飾、目標框斷字、全滅紅字改色、橫式暫停與結算
3. 每項做完：測試全過 → screen-tour → 總監審 → 推送 → 確認部署 success → 給使用者截圖驗收。

## 等使用者決定
- 技能鈕在 v4 符號補齊前：(A 建議) v4 符號疊在 v3 青玉盤上統一材質／(B) 全退回 v3／(C) 維持。
- 3-2 雷神塔的雷色：(A 建議) 藍白核心加紫外緣，和沈霆一致／(B) 維持全紫。

## 等美術（GPT）
- AR-051 A、B、C、E、F 段；AR-040 按鈕三態 v3、海瀾與雷火同心符號 v5；AR-050 4-2 獸核紫色改丹紅加鏽綠（總監小修，待開單）
- 3D 模型（AR-036／039）、場景（AR-046）都還沒交，遊戲仍是灰模
- OP 動畫影片（使用者用即夢製作）

## 已知限制與未驗證
- 真機（iPhone Safari／Android）未測；軟體 WebGL 的幀時間不能當效能證據
- 巨獸決戰仍是灰模，只能從評測模式進

## 正式主選單接入

使用者已通過三人衝刺背景、圖 2 按鈕與原 Logo，並要求放大火焰、增加光效。以正式分支 40f5100 為出擊及載入比對基準，主選單採美術分支 18ebe3b 的 V5 背景與版面。本次只在主選單套用放大的流光翼焰；未調整戰鬥特效。先前單人站台晨光圖仍為過場候選。

- 玩家路徑：開啟遊戲 → 三人衝刺主選單 → 開始遊戲 → 世界地圖選區 → 原作戰區域、選關與出擊編成 → 開始行動 → 既有劇情 → 原載入畫面 → 出擊確認 → 戰鬥。主選單右上齒輪開啟原設定面板。語系跟隨現有設定。戰鬥返回選單時依既有邏輯回到作戰簡報。
- 主選單為 `index.html#title`，流程在 `js/main.js`，火焰在 `js/ui/title-fire.js`，使用獨立圖層與四秒循環。減少動態時顯示固定影格，離開主選單或切到背景會停止動畫。用字「率光」本輪按疊光與流動亮芯處理。
- 原圖為 `assets/source/pic/style/endless_war_style01_main-menu_v5.png`，獨立遊戲貼圖為 `assets/runtime/bg/title_trio_v5.webp`（780 × 1690，249872 bytes）。映射與重建規格在 `data/art-catalog.json` 與 `tools/art/build-runtime.py`。1-1 的 `bg_title.webp`、各關主視覺、出擊確認、載入 Logo 各自維持原引用，勿用主選單圖覆寫。
- Chromium 390 × 844，正式新存檔點開設定並關閉，再從主選單走到 1-1、跳過劇情、載入、確認出擊與戰鬥通過；一般與減少動態兩種模式驗證通過。出擊確認卡與發布基準的截圖逐像素相同。單元及三語測試 146 項通過。手機真機尚未驗證。
- 發布目標為 GitHub Pages 來源分支 `claude/fervent-ride-4h0vjm`，入口版本 `20261211j3`。

介面巡檢無頁面錯誤。另驗證英文與日文「開始遊戲」及設定、320 px 直式、手機橫放方向提示、設定內的減少動態。總監複核通過；選關截圖的像素差集中於左上角既有 Logo 的繪製區，版面位置一致。本輪未變更選關 Logo 的檔案或樣式。

回歸測試修正：一般大招抽測改等遊戲內的合力技時窗結束，再按下大招，避免軟體 WebGL 較慢時把合力技當成一般大招檢查。巨獸決戰抽測通過。此修正只涉及測試等待條件。
完整的 slice-smoke（1-1、1-2、正式入口、戰鬥及橫直式）最終結果 PASS，screen-tour 的 errors 與 kaiju-smoke 的 errs 皆為空。

## 世界地圖選區接入

正式入口版本 `20261211j4`。主選單的「開始遊戲」開啟 AR-040 世界地圖；選「末世都市」才顯示原選關與出擊編成。選關右上新增返回地圖按鈕，地圖左上返回主選單；各關簡報、劇情、載入、戰前出擊確認及戰鬥沿用既有實作。

- 直接接回 Claude 工程分支的 `js/ui/worldmap.js`、兩態地圖及六個區域圖釘。資料由 `data/art-catalog.json` 映射至 `assets/runtime/ui/worldmap/`，來源、區域座標及覆霧規格見 [AR-040 地圖交接](2026-12-11-endless-war-worldmap.md)。標題、按鈕與遊戲版本保留各自獨立的引用。
- `js/main.js` 依已實作關卡清單與存檔解鎖狀態決定可進入區域。現階段有五個公開區域，末世都市含 1-1 與 1-2；新存檔可玩 1-1。鎖區點擊有提示；鏡淵仍隱藏。已進區的左右滑動限於該區已解鎖的關卡。原出擊確認的兩個操作保留。
- 確認路徑涵蓋主選單到地圖、鎖區提示、開關設定、地圖返回主選單、選區、選關返回地圖、重選區域，以及走完劇情、載入、出擊確認至戰鬥。繁中、英文與日文規格均有對應字串。
- [正式模式地圖截圖，390 × 844](../../03_endless_war/assets/records/ar040_worldmap_review/game-entry.png)。本機實測新存檔走到 1-1 戰鬥；另以 1-1 已通關存檔、英文及日文、320 px 直式驗證，1-2 可選且返回同區會保留選擇。驗過手機尺寸瀏覽器與旋轉提示，尚未做手機真機測試。146 項單元及語系測試通過，畫面巡檢 errors 為空；總監已複核地圖、選關及出擊確認三幕。
完整 slice-smoke 已通過（1-1、1-2、世界地圖選區、出擊與返回）。

## 片頭曲與即夢交接

使用者追加正式入場流程，並指定熱血、可穿插其他可操作角色與早期伏筆、保密最終首領。點「開始遊戲」播放《焚天之翼》的前奏與第一段主歌。短片自然結束、右上跳過或媒體載入失敗均回到世界地圖，選區後走既有出擊流程。地圖返回標題後再次按開始會重播；作戰簡報返回地圖會直接顯示地圖。

- 遊戲片檔是 `03_endless_war/assets/runtime/video/opening-verse1.mp4`。目前為十二鏡含兩段情感插鏡的動態分鏡試剪，540 × 960，25 fps，H.264 / AAC，影音兩軌都是 52.80 秒，點開始才載入。保留遊戲音量、靜音、背景暫停與直式播放。
- 音源是正式 `bgm_op.mp3` 的 0–52.80 秒，剪在「燒得發疼」後、副歌前導「別說這是終點」前，52.36 秒起淡出。以原歌詞與兩次語音辨識分段定位；聽感與即夢版演出待使用者驗收。
- [即夢提示詞](../../03_endless_war/assets/records/opening_verse1/storyboard.md)、[分鏡總覽](../../03_endless_war/assets/records/opening_verse1/contact-sheet.png)、[短版音軌](../../03_endless_war/assets/records/opening_verse1/opening-verse1.mp3)、[完整製作包](../../03_endless_war/assets/records/opening_verse1/jimeng-kit.zip)。製作包包含十二張主鏡及兩張插鏡 PNG、時間碼、每鏡動作與鏡位。製作包留於 Git 下載，Pages 僅發布遊戲片檔。
- 給即夢製作者：只劇透海瀾水刃、月璃光盾與朱厭的赤掌。收尾按 V5 定案，衛焰在前、沈霆在觀眾左、白芷在觀眾右。使用者製作正式動畫後，以相同片長、獨立聲畫剪輯合成有聲 MP4，替換片檔並提升版本鍵。勿把新的即夢音軌疊在原曲上。
- 本次應用範圍在標題播放與離開片頭。設定冊正式頁、三人衝刺主選單圖、世界地圖、區域出擊畫面沿用各自定案。發行採正式分支 Pages。
- 驗證：ffprobe 核對雙軌等長、逐鏡總覽視檢、ZIP 完整性；146 項測試通過，手機直式 Chromium 實跑自然播畢、跳過、重播、取檔失敗及接續選區。選單至戰鬥 smoke 通過、巡檢與巨獸流程無腳本錯誤。iOS 和 Android 實機及最終即夢動畫待驗收。

### 完整第一輪 OP 美術與即夢交接

分支 `art/opening-first-chorus`。使用者指定 90 年代日式王道 OP 的人物先行、Logo、故事穿插角色、聖女升空祈禱與迎戰剪影；白崇（白芷之父）與燭龍各自映現。片頭曲保留首段主歌、預副歌及首輪副歌至「這一次我不會再放棄」，95.80 秒，最後 0.80 秒淡出。聲音取自正式 bgm_op；最後一句語音分段約止在 92.6 秒，第二段主歌約於 101 秒起。

[23 鏡分鏡 Excel](../../03_endless_war/assets/records/opening_verse1/tv-cut/storyboard.xlsx) · [提示詞及轉場](../../03_endless_war/assets/records/opening_verse1/tv-cut/prompts.md) · [即夢製作包](../../03_endless_war/assets/records/opening_verse1/tv-cut/endless-war-jimeng.zip)。包內 7 名人物、朱厭／燭龍／畢方、獵獸巡邏隊設定參考、8 張場景、23 張分鏡、逐鏡純文字提示、Logo、95.80 秒音軌及含主選單落點的影片都可離線使用。石破採 sheet06 V2 作為造型依據，新畫面待使用者驗收。部分旁觀者只需遠景剪影。原始 Logo 於剪輯層疊加。

分支內主題曲沿用穩定的 runtime/video/opening-verse1.mp4 路徑。播放或跳過後都回到可操作的 V5 主選單；同一頁第二次按開始前往世界地圖，再選區出擊。重新開頁可重播。完成本地入口播放測試（含自然結束、跳過、主選單、地圖、選區），150 項單元測試通過。試剪用 540×960、25 fps，正式即夢動畫待使用者製作。審稿分支與素材供下載，尚未合併正式遊戲。發布者請保留其他對話的新版本鍵及工程修訂。
