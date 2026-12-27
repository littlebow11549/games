# 勇氣超人｜最終王與三位角色的招式框

2026-12-27，中央及總監 Codex。延續 [BG-01～03](2026-12-27-brave-three-rush.md)。分支 codex/brave-finale-nightmare，起始 418add0，後續已納入預設分支 78a6519 的共用庫紀錄。[試玩提交 09c7ff4](https://github.com/littlebow11549/games/commit/09c7ff49a8d0bb6cfed106cf9ae783ebcdd165cd)，快取版 20261227night1。試玩時的正式遊戲為 845f29a。後續玩家確認兩項均作正式標準，見文末。

| 工單 | 主責及承辦 | 製作與實裝 | 進度與待辦 |
|---|---|---|---|
| BG-01a 最終關 | game-combat，beam、Codex | 4-1 直入夢魘超人戰，已接登場與覺醒。保留原本戰中增援 | █████████░ 90%（9/10）玩家確認，實體手機待驗 |
| BG-04 招式框 | game-ui，Codex | 惡夢超人玩家四招及 1-4 首領四招、拳擊與戰鬥喊話。已接三語及動態偏好 | █████████░ 90%（9/10）玩家確認，實體手機待驗 |

總監同場複核、game-qa 獨立複核 review。已查預設分支 AGENTS.md、game-library/README.md、最新交接與技能庫 2715f79，設計調用見 [PLAN](../../02_brave_guy/PLAN.md)。沿用 E48、E40、E13、T07、S05。新增驗證做法已同步 [skill-library 2a9f030](https://github.com/littlebow11549/skill-library/commit/2a9f0309d95e9e5282ae42a6148765bef5f7da89) 與預設分支 [78a6519 採用紀錄](2026-12-27-library-cast-layout.md)。無新增原始素材、技能包或影片。

## 接入與複測

在專案根目錄開 HTTP 服務，以 /02_brave_guy/ 為入口。評測參數不修改一般存檔。

- `?dev=all&previewStage=4-1` 測開場讀完和跳過。js/rush-route.js 排除 4-1，js/main.js 取王前 7 單位的可走位置，對話完成即進原首領演出。實際入口兩次量測角色位置 (0, −0.846)，王在 (0, −7.846)，無前置敵人或閘門，登場後只有 incubus。原本的王戰補兵是戰中機制。
- `?dev=all&previewStage=1-4&previewCharacter=nightmare` 直接選惡夢超人。試四招，按「跳到魔王」可測雙方互放。只在 dev=all 使用角色參數。其餘關卡用 `?dev=all&previewStage=all`。
- BG-04 沿用 assets/runtime/pic/ui/gui-v2/brave_guy_gui_hero_portrait_nightmare.webp 和 js/character-art-data.js 所存 dialogue11 的三語核准字串。js/nightmare-callout.js 與 css/nightmare-callout.css 分層處理斜切肖像、網點、描邊文字及金色大招。保留原圖集避免破壞 hell、incubus 共用招式。玩家左、首領右，施放與切語言時重算空間。短直向保留按鍵位置，收合任務時調整小地圖與首領血條，出招時暫藏重疊的玩家戰鬥閒聊。
- Chromium 跑 tools/qa/rush-route.cjs 共 18 例，包含 13 關 39 段、1-0、3-0、4-1 直入及重開、切回 1-1。另以 tools/qa/route-cinematics.cjs 指定 4-1 驗出場、覺醒、勝利、結局與字幕。獨立比對其餘王關怪種、數量、閘門及路徑點不變，補兵可達 66/66。
- tools/qa/nightmare-callout.cjs 從外框實測。繁中、英文、日文，實際內框 390×693、320×568、475×844、844×390、1366×768，213 項通過，另驗減少動態會清除。修正極限寶石、鎖定鍵、首領條與任務欄相撞，直向雷達尺寸切換取消過渡，390、475 寬度另驗展開任務。390×844 直接遊戲同鏡看第一招、必殺、王喊話與雙方出招。未驗實機及所有手動放大雷達組合。
- Node 359/359 通過。tools/gate/gate.mjs 的 03～12 通過，01、02、13、14 無自動關卡，整體未判定可發版。

## 正式預設

玩家確認兩項都作為最新標準。2026-12-27 從預設分支 5a6981a 整合，工作分支 codex/brave-finale-nightmare-live。遊戲和 QA 共 10 檔與試玩提交 09c7ff4 逐檔相同。外框、主模組、關卡模組、招式框樣式及程式使用 20261227night1。未更動正常解鎖條件，捷徑只隨評測參數出現。其他遊戲與中心沿用預設分支的設定。

發布前再查預設分支規範、最新交接與共用技能庫 2a9f030。E48 與 E40 逐作紀錄已更新，本輪沒有新增原件、影片或做法。Node 重跑 359/359，獨立 QA 核對角色、版本與存檔隔離。Chromium 390×844 由無參數入口，以只過 1-0 的瀏覽器隔離存檔確認僅可選 1-0 與 1-1。使用三語切換和遊戲內測試函式，實測 1-1 前進觸發首段、光源距掌心中點 0.1、4-1 零狂潮無阻擋直接接單一夢魘超人。既有 18 例流程、213 項招式框與過場複驗取自相同程式版本，未以瀏覽器模擬代替實體手機。

### 正式站驗證

2026-12-27 [發布提交 8bc884d](https://github.com/littlebow11549/games/commit/8bc884d97b43b3466916980d54326cb0067295ec) 已同步預設分支，[GitHub Pages 52107705060](https://github.com/littlebow11549/games/actions/runs/52107705060) 成功。以 curl 回讀 18/18 項，正式入口、評測連結、程式、樣式與相關資源均符合本機內容。以下為 Chromium 390×844 觸控模擬結果，未以實體手機驗收。

- [正式入口](https://littlebow11549.github.io/games/02_brave_guy/) 正常顯示續玩、依存檔逐關解鎖，三語切換成功。隔離的測試存檔只過 1-0，未出現評測捷徑。以遊戲內測試函式驗 1-1 第一段及光波、4-1 直接打王。
- [全關卡測試](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=all&v=20261227night1) 確認 16 關可選。[4-1](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=4-1&v=20261227night1) 零狂潮、無閘門，開場後直接迎戰。[惡夢超人 1-4](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=1-4&previewCharacter=nightmare&v=20261227night1) 仍有三段，施放第一招顯示「夢的翅膀已經受了傷～」。這三個連結未改動一般進度，未見瀏覽器或 HTTP 錯誤。


<a id="bg-04ab"></a>
## BG-04a、BG-04b 九招候選版

2026-12-27 中央與總監 Codex。預設分支 3fedc0a 查閱後開工，已快轉納入 eab39a1 的其他遊戲交接。工作分支 codex/brave-angel-callouts，[招式實裝 527964a](https://github.com/littlebow11549/games/commit/527964a7b2668855285cfc1a7f968826ce16f72e)、[首領入場避讓 490911c](https://github.com/littlebow11549/games/commit/490911cc6cf62eb2c036bec23bb171d46524bd09)，快取 20261227cast1。勇氣超人正式遊戲維持 8bc884d。未替換正式預設。

| 工單 | 部門與承辦 | 試玩內容 | 狀態 |
|---|---|---|---|
| BG-04a 勇氣超人 | game-ui，Codex | 勇氣推掌、勇氣衝拳、氣功彈、氣功震地、超勇氣波。勇氣綠、紅圍巾與金邊，必殺改橙金 | ████████░░ 80%（8/10）待玩家認可、實機驗證 |
| BG-04b 小天使 | game-ui，Codex | 三招及大招。桃紅、冰藍和星黃，必殺改藍紫 | ████████░░ 80%（8/10）待玩家認可、實機驗證 |

- LIB-01 已查預設分支規範、收件庫、逐作紀錄及交接。沿用共用技能庫 2a9f030 的 E40 分層、E13 三語、T07 介面、S05 同鏡複測，詳見 [PLAN](../../02_brave_guy/PLAN.md)。原件、影片、外部技能與可重用方法均無新增。QA 對照圖由遊戲元件排版，在對話展示繁中九招，未加入資源包。
- 角色素材沿用 assets/runtime/pic/ui/gui-v2/brave_guy_gui_hero_portrait_{brave,angel,nightmare}.webp，均為 300×222 的選角肖像。以 js/skill-callout.js、css/skill-callout.css 取代原 nightmare-callout 同名模組，js/main.js 按施放者分流。沿用 js/character-art-data.js、js/palm-art.js 和 i18n.js 三語字串。保留其他首領原圖集、小天使援助提示、招式本體和傷害。短直向畫面依默契量條位置調整任務與王條。首領戰出招時暫讓入場橫幅避開，窄畫面教學待招式框消失後恢復。切換語言時原有爆發喊話也重繪。
- 由分支根目錄提供靜態服務，開啟 /02_brave_guy/ 後附 `?dev=all&previewStage=1-4&previewCharacter=brave&v=20261227cast1`，角色換作 `angel` 或 `nightmare` 可比較。省略 previewCharacter 測變身前推掌。只有全開評測、指定關卡和角色三者相符才加滿氣並以變身形態起跑。一般遊戲與存檔進度不變。
- game-qa 獨立複核 review，三語角色 90 項、預覽能量條件 144 項，回報並複查窄螢幕提示與舊語系殘影。以 1-4 相同鏡頭對照兩位角色第一招與大招，390×844、1240×720。tools/qa/nightmare-callout.cjs 指定 brave、angel、nightmare，逐人 227 項，共 681 項，實際內框 390×693、320×568、475×844、844×390、1366×768。包含雙方喊招、任務展開、切語、按鍵避讓與減少動態退場。tools/qa/courage-palm.cjs 驗 1-0 按鈕、冷卻、三語及 1.65 秒退場。
- game-qa 承辦 locale 與 Codex 更新根目錄 tools/tests/game02-{skill-cast-names,dialogue-localization,royal-arsenal}.cjs。36 次 Q/E/R/F 實際按鍵、劇情翻譯與王之嘴炮回歸均通過。Node 359/359。總閘門 03～12 通過，01、02、13、14 仍須人工驗收。瀏覽器觸控模擬未涵蓋真機及所有手動雷達放大組合。

<a id="bg-04a-1"></a>
## BG-04a-1 變身前的勇氣推掌

2026-12-27，中央、總監與 game-ui 承辦 Codex，game-qa 獨立複核 review。預設分支 e9aa034 已查，技能庫 2a9f030，沿用 E40、E13、T07、S05。沿用原有 UI16、UI39 戰鬥肖像及語料，無新收件、技能、影片或原圖。候選分支 codex/brave-angel-callouts，[實裝 4ba6462](https://github.com/littlebow11549/games/commit/4ba6462b65a5b42f54077ac215e57209ae6721aa)，快取 20261227palm2。████████░░ 80%（8/10），兩版已實裝，待玩家確認與實體手機測試。勇氣超人正式預設維持 8bc884d。

- 前版推掌誤用勇氣超人肖像。js/main.js 只在出掌時保存施放者的 form，角色 ID 仍是 brave。css/skill-callout.css 以 pushPalm 與 form 分流，沿用原招式名稱、操作、傷害、冷卻。切語及變身不會重選已出現的臉。一般劇情、戰鬥喊話和助陣不變。
- 由分支根目錄提供靜態服務。大學生版 `/02_brave_guy/?dev=all&previewStage=1-1&previewCharacter=student&v=20261227palm2`。第 1、2 章共 7 關，使用 assets/runtime/pic/ui/brave_guy_ui16_主角頭像.webp（256×256），黃帽配草綠。
- 上班族版 `/02_brave_guy/?dev=all&previewStage=3-1&previewCharacter=worker&v=20261227palm2`。第 3、4 章共 9 關，使用 assets/runtime/pic/ui/brave_guy_ui39_上班族戰鬥頭像.webp（887×887），白襯衫、灰藍領帶色與識別證黃。僅在全開評測、指定關卡且形態符合時，允許已通關四次的測試存檔以原形試掌。無需改動存檔。
- 對照外框 390×844、種子 19，實際遊戲 390×693，1-1 與 3-1 開場跳過後同鏡實拍。繁中、英文、日文兩版計六個組合於對話展示。tools/qa/courage-palm.cjs 透過實際 Q 鍵驗 1-0 與 3-1，含四次通關評測存檔、三語、1.65 秒、冷卻、844×390 按鍵避讓、保留招式框後變身切語、再出勇氣衝拳。上述試玩以 Chromium 複驗。Node 359 項通過。獨立 QA review 另核對兩張實圖及 96 組推掌分流、3,456 組試玩與選角條件，均通過。

<a id="bg-04ab-live"></a>
## 三項正式預設與全關測試（2026-12-27）

玩家已確認 BG-04a 勇氣超人、BG-04b 小天使、BG-04a-1 勇氣推掌兩版，要求全部發布。中央、總監及 game-ui 由 Codex 負責，game-qa 獨立複核 review。發布工作分支 codex/brave-angel-callouts-live，採預設分支 e9aa034，遊戲程式與 QA 逐檔比對 [核准版本 6baf5ec](https://github.com/littlebow11549/games/commit/6baf5ecd47658e373f57b40161b29d40f8a66e31) 一致。保留其他遊戲版本。依 LIB-01 查預設分支最新交接與 2a9f030 技能庫，沿用 E40、E13 與原有角色圖，無新增原件、影片或技能。

- 外框、遊戲入口、主程式及招式框樣式 20261227palm2。共用招式模組 20261227cast1，三段狂潮模組 20261227night1 未更動。變身前依出招當下造型選用 UI16、UI39。兩名角色各四招沿用認可肖像與配色，惡夢超人、最終關直打王及三語規格保留。
- 回歸測試 359/359。主閘門 03～12 自動項通過，01、02、13、14 無自動驗收，分別由玩家核准、風格對照、自檢及發布交接補證。兩版推掌以 Q 鍵複驗三語、時長、冷卻、橫向、出掌後變身再切語與再次出招。獨立 QA 核對 96 組推掌條件與 3,456 組選角及試玩條件。先前同版三角色五尺寸 681 項及 Q/E/R/F 三語 36 次施放證據見上。
- Chromium 390×844 隔離存檔通過 1-0，無參數入口開 1-0、1-1。全解鎖入口直接進入選關，16 關按鈕均可用，另用 braveguy.save.dev，未改動 braveguy.save.v1。線上複測見下。

### 正式站回讀與試玩

[遊戲提交 76b20bb](https://github.com/littlebow11549/games/commit/76b20bba534fe560fae1ab3670600a21c7608a54) 已推送預設分支，2026-12-27 [Pages 52120697581](https://github.com/littlebow11549/games/actions/runs/52120697581) 成功。正式站入口、指定試玩網址、主程式、樣式、語料及肖像共 20/20 與本機逐位元組相同。整站封裝大小 1,275,830,252 bytes 觸發 1 GB 提醒，工作流程另有 Node 20 退役提示。本次未更動共用部署流程。

- [全關卡解鎖測試](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=all&v=20261227palm2) 在 Chromium 390×844 觸控模擬實測，直接打開 16 關，16 個按鈕均可選。以遊戲內評測函式驗 1-1 勇氣推掌大學生版、變身後勇氣衝拳與超勇氣波，3-1 勇氣推掌上班族版，1-4 小天使第一招和大招。檢查角色、文字、寬度及肖像解碼，未出現 HTTP 或瀏覽器錯誤。
- [一般入口](https://littlebow11549.github.io/games/02_brave_guy/) 無評測標籤或全開捷徑。前述試玩未修改一般存檔，以只通過 1-0 的隔離存檔確認只開放 1-0 和 1-1。
- BG-04a、BG-04b、BG-04a-1 各 █████████░ 90%（9/10），已確認、正式上線、線上複測通過。餘實體手機複驗。

## 貼到新對話

接手 littlebow11549/games 的 02_brave_guy，先讀預設分支規範和 docs/handoffs/2026-12-27-brave-finale-nightmare.md。BG-04a、BG-04b、BG-04a-1 已於 76b20bb 正式上線，請以實體手機複測兩位角色與兩版勇氣推掌。
