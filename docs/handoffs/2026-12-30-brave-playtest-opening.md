# 《勇氣超人》BG-07 遊戲評測與 BG-08 序章《第一步》

2026-12-30。中央及總監 Codex，工作分支 [codex/brave-playtest-bg07](https://github.com/littlebow11549/games/tree/codex/brave-playtest-bg07/02_brave_guy)，起點 c11c396。開工核對 GitHub 預設分支 AGENTS、收件庫、BG-06、AR-121、兩波決議與技能庫 d8d0b82。game-qa 的 review 一人獨立評測，game-cinematic、game-art-intake、game-engineering 由 Codex 實作與複驗。E60 補充方法已同步 [e24ee2a](https://github.com/littlebow11549/skill-library/commit/e24ee2a)。

| 工單 | 交件與驗收 | 公開狀態 |
|---|---|---|
| BG-07 ██████████ 100%（5/5） | 評測範圍、實玩、複現、交叉檢查、下方報告完成 | 僅評測。未改戰鬥 |
| BG-07.1 ██████████ 100%（10/10） | 五項評測修正、兩項延伸問題、三語結算與獨立複驗 | 20261230qa2 已上線，16 關路線、兩個全開入口、載入及戰鬥回歸均通過 |
| BG-08 ██████████ 100%（10/10） | AR-028a 新圖、三語、分鏡、裁切修正、操作與實畫複驗。M64 已獲玩家核准 | 20261230story3 已發布，兩個測試入口通過 |

## BG-07 實玩與優先順序

[正式入口](https://littlebow11549.github.io/games/02_brave_guy/) 測試時 fbf924c，外層 20261230attack3，主程式 20261230pour1。獨立 QA 的 Chromium 390×844 觸控視窗使用觸控輸入，暫停連續繪製推進模擬時間。1-1 實際清 276、403 隻，跟箭頭進入佛賴弟王，陣亡可重試。沒有跳王或改敵人。中央另驗從遊戲中心參數進場、切日文、回存與重載。以下為修正前的記錄，結果見 BG-07.1。

1. 高優先。新英文工作階段刻意中斷日文字型請求，進度停在 95% 並出現重試。main.js 在啟動時等待 BG JP。建議補本機後備字型並做斷網測試。這是故障注入，未見正常連線必然卡住。
2. 中優先。1-2 隔離存檔進暫停，重試後在選角按返回，遊戲計時由 1.35 續至 1.57 秒，未觀察到扣血。建議取消時還原暫停狀態。
3. 中優先。集滿大招不使用，變身解除按鈕消失，coach.js 仍提示按大招。三語模擬至 30 秒仍可重現。建議以當下可用旗標控制。
4. 體感建議。最後五隻可在收合任務欄提示剩敵數，王戰陣亡重試前註明從關卡開頭重打。
5. 維護。12/29 決議 37fd68b 的現行流程為 13 關兩波接王、1-0 與 3-0 教學、4-1 直接打王。舊 tools/qa/rush-route.cjs 還驗三波，實跑在 1-1 波數斷言停止。保留現行設計，不用該舊結果判斷卡關。

## BG-08 試看與裁切（候選期紀錄）

在工作分支以 HTTP 供應遊戲根目錄，開 /02_brave_guy/?opening=story&dev=all 。原版入口維持 js/opening.js；候選使用 js/story-opening.js，不改寫一般存檔的序章已讀旗標。主選單可重播，支援自動播放、前後幕、暫停、語言、跳過、少動態與旋轉中止計時。沿用既有音效與配樂。[M64 無聲實錄](../../game-library/records/brave-opening-ganqiao/asset.mp4) 540×960，24 fps，42.625 秒。M63 是已撤下的對照案例。三張使用者回報截圖只見對話內嵌圖，無獨立原件可封存，未以重錄影片冒充原圖。

- 封面和第七幕誤套 58px 的 .portrait 頭像圓框，改為 .reel-portrait 並量實際寬度。新圖為無字 58，詳見工作分支 assets/ASSETS.md、assets/records/brave_guy_asset-index.md。
- 第一、二幕以人為中心。第三至五幕上格取門、回到宿舍的背影、天使伸手，下格保留完整橫幅。第五幕移除左側半張臉，窄屏上移特寫，保護指尖。
- 玩家指出第六幕舊圖帶翼怪不在名單。54-3 停用，依 js/story.js 1-0 首波五隻小幹譙，直接用 34 四人、56 指人、57 宿舍素材與原台詞。戰鬥敵人無變更。
- js/cinema-panels.js 按首版 33 張 1024×1536 原圖分隔帶逐張量 99 格，前後景共用，單張不切。覺醒 B 的帶寬為 [435,446)、[924,935)，錢經理勝利 [532,537)、[1056,1062)。王戰限縮平移、震動與縮放，所有清晰前景避開按鍵、字幕，框跟著震動。不換掉正式版原圖。
- 在 Chromium 以 CHROME_PATH 指向瀏覽器執行 tools/qa/opening-frames.cjs 與 cinema-frames.cjs，第一參數為本地遊戲網址。六種視窗 280×512 到平板，含遊戲內框，三語封面與七幕共 144 組，量開始、中間、結束的鏡頭範圍。三組視窗與語言的戰鬥過場各 114 段、468 次前景繪製。獨立 QA 重看覺醒 A/B 和錢經理九格。最終第六幕由中央重錄複核。另以 320×568 查看 13 個變身素材狀態，含星空、裝備特寫、四個小幹譙反應與舉牌。
- 453 項 Node 測試全過。另驗封面圖片請求失敗時能跳過、少動態、暫停旋轉、重播與第六幕日文台詞，確認一般存檔不會被候選寫入已讀。
- route-cinematics.cjs 的 16 關劇情路徑、原序章三語與重播通過，開發測試使用跳關，不等同全部手打。部門閘門 03 至 12 自動檢查通過，01、02、13、14 仍須人工驗收。未測實體手機、未更新正式站，尚無公開的新序章試玩網址。正式發布前需確認開關與既有玩家重播政策。

## 20261230story3 核准發布

- 玩家本輪同意新開場與過場裁切直接上正式。原候選 3e7f3da，已同步預設分支 82273f7。核准版本 M64，未採用退稿 M63。不改關卡配置、戰鬥與其他遊戲。
- 一般首玩使用 js/story-opening.js，完成或跳過記錄 seenOpening。既有玩家保留進度與已讀，按「重播開場」可看新版。保留原稿，不再載入 js/opening.js。
- [正常遊戲](https://littlebow11549.github.io/games/02_brave_guy/?v=20261230story3) · [看完或跳過序章後選關](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&opening=story&previewStage=all&v=20261230story3) · [直接選 16 關](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=all&v=20261230story3)。兩個測試入口用 braveguy.save.dev，不寫 braveguy.save.v1。
- 原入口與測試入口的 HTML、JS 和 CSS 版本已更新。tools/tests/game02-opening-sharp.cjs 實測首玩、已讀重載、三尺寸重播、五隻小幹譙來源、兩種全開路徑與一般存檔。獨立 review 以 320×568 實畫覆驗第六幕、封面、第七幕、完播與跳過，抽查錢經理、夢魘覺醒及三語六視窗。中央再驗 144 組版面及三種視窗各 114 段繪製。閘門 03 至 12 自動通過，01、02 由玩家核准，13 為獨立 QA，14 由下方正式站回讀完成。未測實體手機。

### 發布證據

- 正式分支 claude/fervent-ride-4h0vjm 已快轉到 [2a6e8c9](https://github.com/littlebow11549/games/commit/2a6e8c9da936e5944b5c1e4082a2ff96d9cbab47)。[Deploy site 52669882992](https://github.com/littlebow11549/games/actions/runs/52669882992) 成功。後續 c020d5a 保留此版遊戲。共用庫 M64 已更新為實作。
- 本機 454/454 測試通過。route-cinematics.cjs 跑完 16 關過場、三語首玩及重播。正式站 30/30 路徑回讀與提交逐位元一致，含四個入口、三個內頁、腳本與樣式、新封面及分格圖。以上為測試路徑，未逐關手動清怪。
- 公開站以 Chromium 的 390×844 觸控模擬，透過第一個全開入口依次播放七幕，確認第六幕五隻小幹譙與第七幕完整畫寬。直接選 4-1、選角、跳過台詞，看到夢魘超人登場後進戰，僅有 incubus 一名首領，等待敵人為 0。原本一般存檔內容逐字不變。
- 公開站另驗初次進入、跳過、再訪不重播、主選單重播、390×844／320×568／1280×900 角色原生尺寸與可見度。跳過後及直達選關均有 16 個可操作關卡。正式初始存檔只開 1-0。未見未處理腳本例外與 HTTP 失敗。BG-07 所列戰鬥及教學等事項不在此次發布範圍。

## BG-07.1 評測修正（2026-12-30）

玩家授權正式發布。中央、總監、game-ui 和 game-engineering 由 Codex 承辦，game-qa 由原評測人 review 獨立複驗。[分支 codex/brave-bg07-fixes](https://github.com/littlebow11549/games/tree/codex/brave-bg07-fixes/02_brave_guy) 從 ed17ef0 開工。查預設分支 AGENTS、LIB-01、採用紀錄與 BG-07／08，依 37fd68b 保留兩波配置。採 E60、threejs-qa-release、scene-review，比對同場景與三語窄屏。新增驗法已推至[技能庫 698ebcc](https://github.com/littlebow11549/skill-library/commit/698ebcce80fca4aa3942fcf8cf5c30b83d1f5129)，[M66 原始檢查輸出](../../game-library/records/brave-playtest-regression/asset.txt) 含第一輪本機驗證與全關路線。未新增或替換圖、影片與音訊，沿用 BG-08 的 M64。

| 項目 | 實作與本機驗收 |
|---|---|
| 字型 | js/main.js、css/game.css、css/system-art.css 共用 BG JP 與裝置後備字型。繁中及英文首玩對日文字型為 0 請求，日文模擬拒絕、懸置都能跳過序章回到主選單。必要素材保留重試。 |
| 暫停重試 | 在選角確定後才清除暫停和路線。320×568 觸控按返回和 Esc 均保留 0.5833 秒、1200 HP。按繼續才推進，確認選角會重打。 |
| 大招 | js/coach.js 與主程式共用大招可用判定。變身到期、沉默、恢復、實際使用分開驗證。未用可再提醒。評測人另發現沉默時仍催放招，已調整三語說明。 |
| 任務與王戰 | js/battle-readability.js 計算待生、登場與場上存活敵人，排除死亡退場。收合列在剩 1 至 5 隻換成剩餘數，6 隻和清空均回擊倒數。1-2 王戰陣亡重試提示回第 1 波，實按回到關卡起點。4-1 三語提示重開王戰。 |
| 路線 | tools/qa/rush-route.cjs 驗證 16 關，13 關逐波核對門、兩波標題、剩敵、首領，1-0 和 3-0 保留教學，4-1 直達王戰並重入。tools/qa/walk-route.cjs 另驗觸控、轉向、停步及 1-2 側門。使用評測模式的移動與清場功能，並非逐關手動擊殺。 |
| 複驗追加 | 變身結束時英文路線牌遮住小天使台詞，320×568 重疊約 145×31。js/speech-spacing.js 與 js/main.js 依畫面位置移到任務列下方。相同畫面牌底約 170.5，台詞框頂約 173.9。持續教學的框底約 207.5，路牌頂約 210.6。空間不足時保留地面箭頭，台詞結束自動恢復。 |

在 repo 根目錄用 HTTP 提供遊戲，以 GAME_URL 指向 02_brave_guy/ 執行 node 02_brave_guy/tools/qa/playtest-regressions.cjs。另以 CHROME_PATH 指向 Chromium 執行上述兩支路線測試，第一參數為 repo HTTP 根網址。程式測試用 node --test --test-concurrency=3 02_brave_guy/tools/*.test.mjs。瀏覽器使用獨立儲存空間，未測實體手機。

### BG-07.1 版本與驗收

- 修正提交 [f0d38bd](https://github.com/littlebow11549/games/commit/f0d38bd8cf9181f22ed8308a389561f5d462a272)，包含 8aacfc7、7c16b76，工作分支及正式分支皆已收到。第一輪 [52672691943](https://github.com/littlebow11549/games/actions/runs/52672691943) 由較新的推送取代，狀態 cancelled。
- [3f63cee](https://github.com/littlebow11549/games/commit/3f63cee12218879260d8698511e993d102ac3d49) 包含 f0d38bd 與另一位協作者的 [1-1、1-2 樹冠更新](2026-12-30-brave-trial-tree.md)。遊戲入口與主程式使用 20261230tree3，地圖模組用 20261230tree2，評測修正相關模組與樣式用 20261230qa1。原先 5b5a620 的 tree=new 試看設定已由遠端版本取代，目前用 tree=old 做舊版對照。
- 本機自動檢查共 457/457，合入樹冠更新後重新跑過。閘門 03 至 12 自動檢查通過，01、02、13、14 由人員查驗。玩家授權已有，沿用原造型與介面方向。原評測代理確認追加的兩項問題均修正。桌機另驗鍵盤方向切換、J、Q、暫停後繼續和切分頁。以 fc-query 確認新文案繁中、日文字元均已包含在現役字型。
- 目前驗收環境是獨立 Chromium 瀏覽器，含觸控模擬。未測實體裝置的幀率、瀏海與觸控手感。

### 20261230tree3 首次公開站驗證

- [Deploy site 52673094809](https://github.com/littlebow11549/games/actions/runs/52673094809) 成功。公開站 35 個網址與 3f63cee 的檔案逐位元一致，含入口、內頁、主程式、評測修正、地圖模組、字型、序章與戰鬥過場。後續 af21274 未修改勇氣超人。
- [全開直接選關](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=all&v=20261230tree3) · [先看序章再選關](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&opening=story&previewStage=all&v=20261230tree3) · [一般遊戲](https://littlebow11549.github.io/games/02_brave_guy/?v=20261230tree3)。
- tools/tests/game02-opening-sharp.cjs 驗證三尺寸、已讀、重播、兩個全開入口均能選擇 16 關，首玩一般模式只開 1-0。獨立瀏覽器另外保留既有一般進度，經兩種方式進入評測，braveguy.save.v1 內容不變，評測使用 braveguy.save.dev。
- 390×844 觸控模擬點完新版七幕，第六幕五隻小幹譙，第七幕全畫寬。選 4-1、選角、略過台詞與開戰過場後，場上只有 incubus，待生 0。320×568 由公開全開入口選 1-1，於首波暫停，設定已登場、待生與死亡退場組合，三語各六組驗證剩敵標籤。剩 5 及 1 切換，6 及 0 顯示總擊倒，收合文字均未溢出。

### 20261230qa2 結算標題補強

- 在正式站連續切換結算語言，首次讀日文與繁中圖集各等了 311 與 485 毫秒。system-art.js 與 system-art.css 在緞帶原位保留本語文字，等圖片可用再換回原本的美術字。切換後慢回來的請求只能更新舊節點。未改戰鬥及關卡配置。
- 本機 457/457 通過。playtest-regressions.cjs 補上內框初載及三語圖集解碼檢查，八組回歸通過。320×568 在 1-2 依序延遲日文、阻斷繁中、切回英文、放行日文再試繁中，五次均為 230×84，字樣對應目前語言。獨立評測在 4-1 重驗延遲、失敗、復原與英文切換通過。
- M66 的延伸驗法已同步至 [E60 33f9dea](https://github.com/littlebow11549/skill-library/commit/33f9dead2eb849fe603d005d596d1e38055320af)。未產生新素材。
- 本機另用 tools/tests/game02-result-titles.cjs 暫存副本，依現行遊戲調整網址、WebP 副檔名與 1-1 場景名稱。以 320×568、390×844、844×390 測繁中、英文、日文的通關、倒下、結局標題，正常解碼 27/27、阻斷圖集 27/27。測試注入結算畫面，未修改正式版程式。原腳本仍假設 localhost:8000 與 PNG 檔名。

### 20261230qa2 正式站驗證

- 工作及預設分支均收到 [e6185d8](https://github.com/littlebow11549/games/commit/e6185d866ebee22e1f3942643e22fe87b7857ffb)，[Deploy site 52674735710](https://github.com/littlebow11549/games/actions/runs/52674735710) 成功。入口、內頁、程式、樣式、字型、序章、戰鬥圖、三語結算圖等 39 個公開網址的檔案內容與提交一致。
- [全 16 關直接選關](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=all&v=20261230qa2) · [先看七幕序章再選關](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&opening=story&previewStage=all&v=20261230qa2) · [一般遊戲](https://littlebow11549.github.io/games/02_brave_guy/?v=20261230qa2)。
- 390×844 正式入口檢查主程式與系統美術版本。直接選關共有 16 個可用按鈕，使用預設的測試進度，保留一般存檔。
- 由正式入口執行 tools/tests/game02-opening-sharp.cjs，初玩、略過、重載、三種尺寸重播、兩個全開入口、原進度隔離均通過。另檢視 390×844 封面與第七幕，人物與場景正常填滿畫面寬度。第六幕為遊戲內的五隻小幹譙。
- 正式站執行 rush-route.cjs 的暫存副本，使用 GitHub Pages 的 /games/ 路徑，檢查入口腳本的版本。16 關及 4-1 重試、1-1 再入均通過。兩關教學與劇情、13 關各兩波接王、最終關直接打王。以評測功能移動、清場與推進時間，關閉連續繪製來驗證流程，未逐關手動打通。
- 在正式站 1-2 結算用瀏覽器攔截日文與繁中圖集，延遲、載入失敗、快速切換語言、還原後回到圖片與二次失敗五種情況均維持正確標題，尺寸穩定。
- 正式站另以觸控模擬從七幕序章選 4-1，正常存檔不變。開戰只有 incubus，待生 0。1-1 以評測功能組合存活、待生與退場，三語每種六組，共 18 組剩敵顯示均正確，文字未溢出。
- 1-2 正式入口測暫停取消、按 Esc、恢復、確認重打、沉默與解除、退變身時大招提示及小天使對話位置。王戰倒下時繁中、英、日提示重試起點，確認重試回第 1 波。三語結算圖解碼正常。
- 以 GAME_URL 指向一般入口重跑 02_brave_guy/tools/qa/playtest-regressions.cjs，正式站 8/8。一般玩家單角色重試可直接開戰。英文與繁中首玩各 0 個日文字型請求，日文各 1 個，模擬中斷及一直未回應都能略過序章進入主選單。
- 閘門 03～12 自動檢查通過，01、02、13、14 由中央核對上述需求、既有審核決議、獨立 QA、發布證據與交接。共用庫檢查 58 項技能、119 筆收件、183 處參考通過。所有手機結果為 Chromium 瀏覽器觸控模擬，未測實體手機，玩家可用上面兩個連結驗收。

### 貼到新對話

請以總監接手 littlebow11549/games 的 02_brave_guy《勇氣超人》。先讀預設分支 AGENTS.md、game-library/README.md 和 [BG-07.1 交接及驗收](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/docs/handoffs/2026-12-30-brave-playtest-opening.md)，核對 codex/brave-bg07-fixes 的 [e6185d8](https://github.com/littlebow11549/games/commit/e6185d866ebee22e1f3942643e22fe87b7857ffb)。20261230qa2 已上線，16 關流程已驗證。沿用七幕序章與 4-1 直打王，下一步依 M66、E60 複驗實機觸控。
