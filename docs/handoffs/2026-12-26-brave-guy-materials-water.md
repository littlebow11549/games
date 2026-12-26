# AR-075-M1｜地板、岩石與水流材質候選

2026-12-26。使用者確認倉庫 littlebow11549/games，要求直接製作，參考波特與喵來神掌。
狀態：候選實作及自動檢查完成；待使用者視覺驗收，未改正式預設、未發行。
Git 工作分支：codex/brave-materials-water-v2。基準最初 0e5f292，交付前整合遠端 fb86759（保留最新 vw 版本鍵）。

## 工單與責任
AR-075-M1，總監／主責 game-scene（materials-water）、協作 game-vfx、工程、自檢及 QA 由 Codex 本對話依序代辦，沒有另派代理。製作 3/3（地面、岩石／物件、水面），自動驗證 2/2；使用者與實體手機驗收未完成，不報 100%。
階段規劃見 `02_brave_guy/PLAN.md`。既有 AR-075 的目標圖及 AR-072 的貼圖審稿狀態保留。

## 入口與內容
本機靜態伺服器根目錄開 `02_brave_guy/play.html?dev=all&materials=new`；移除 materials 參數回現役外觀。沒有新增獨立展示頁。
- 15 關實體走道地面、室內周邊及球場：沿既有色圖建立 256² 線性凹凸／粗糙度圖，不重畫或覆蓋核准圖。校園草地／鋪面及手繪物件使用共用著色器的表面梯度及遠距衰減。
- 森林 rock.glb：保留原色圖，加程序裂紋凹凸、礦物色差和朝上面的苔色。木箱／長椅／花台等有對應檔名的既有物件套用表面細節。
- 校園溪流及森林池水：多層連續波面法線、視角反射色、主光高光、淺岸焦散、溪流條紋與沿岸泡沫；池水用實際池岸輪廓生成 128² 距岸圖，避免池中央出現岸邊泡沫。
- 共用場景時間，減少動態模式降低水面速度；不增加後製、反射渲染目標或水面 draw call。沒有新增付費服務、下載音樂或改玩法／碰撞／角色。
- 新資料圖由場景 keep 登錄，離場 dispose；有 mipmap 的重複材質避免遠處閃爍。

## 設計調用與來源
技能庫 d44c903：threejs-materials-lighting（色圖 sRGB、資料圖線性、粗糙度）、VIS-01／S05 同機位複測、T11 材質光影。沿用 AR-075 的波特庭園及喵來神掌實機參考，原件 `docs/art-requests/refs/brave-guy-atmosphere/ref_porter.webp`、`ref_meow_ingame.webp`。
不用 HDR／螢幕反射／後製，以控制手機成本。沒有新可重用技能需另行歸檔；本輪屬既有技能採用，更新本 repo USAGE。
最初 sparse checkout 缺技能連結，task.py start 失敗；補取後三部門 department-skills 檢查成功。未把失敗命令說成通過。

## 實際驗證
- 19/19：surface-detail、new-view、forest-bridge-polish、campus-route、painted-spatial-audit、module-version 測試。
- `node tools/gate/gate.mjs --game 02_brave_guy --module 05`：7/7 自動檢查 PASS，另有 2 個手動門檻仍須真機／使用者證據。
- Chromium 軟體繪圖：校園及森林原版／候選，同鏡位水面近看及相隔 1.25 秒水面影像；兩模式均無 pageerror、shader error、缺檔。比對只保證場景、視角及種子固定，主迴圈非逐幀鎖定，不作全圖逐像素差異指標。
- 候選 320×568、reduced-motion：3-6 → 2-1 → 2-1 → 1-0 → 3-6；之後 1280×720 橫向。無 pageerror、shader error、缺檔。
- 校園代表鏡位：原版／候選均 38 calls、138559 triangles、23 textures。森林：均 20 calls、251003 triangles；候選比原版新增 5 張資料圖（23 vs 18 textures）。
- 森林連續重開：均 20 geometries／24 textures（含當時遊戲物件），沒有增加。3-6 重訪的全遊戲快取 28→30 textures，不能據此宣稱所有場景全資源數恆定。
- 初次四場取景已取得 1-0、1-1、2-1、3-6；其中附加的桌面跳關腳本曾超時，後以獨立窄螢幕／桌面複測完成。沒有隱藏失敗。
- 全 repo `tools/check_assets.py` 因 sparse checkout 缺其他三作 assets 無法執行完成；本輪沒有外加素材載入路徑。相關測試和候選實際請求均無缺檔。

未驗：實體手機幀率、發熱、完整 16 關戰鬥、手把；沒有對獨立代理 QA 或使用者驗收作完成宣稱。音訊在取景時回應 204，未下載或更動音訊。
取景、JSON 與執行腳本保留在本次工作區 work/，不把 QA 圖片放進 repo。對話輸出提供實畫預覽與補丁。

## 下一步
使用者看候選後決定是否轉正式。合併／發布時沿用當時最新共用版本鍵工具更新快取，勿回退其他製作線的版本。不要把本候選的完成誤認為 AR-072 82 張或 AR-075 全部氛圍素材交齊。

## 貼到新對話
接手 littlebow11549/games《勇氣超人》AR-075-M1，分支 codex/brave-materials-water-v2。先讀 docs/handoffs/2026-12-26-brave-guy-materials-water.md 與 02_brave_guy/PLAN.md。候選入口 play.html?dev=all&materials=new，採用 S05／T11 及線性資料貼圖。19 項測試與場景自動門檻通過；先核對最新遠端分支及實畫，再處理使用者驗收與真機，尚未轉正式預設。

## V2｜使用者退回「畫質好差」（2026-12-26）
V1 已退回；之前的實機預覽實際是 Chromium 軟體渲染、390×844 DPR1，水面近照另調測試鏡頭，**不是實體手機**。已在原對話更正，不把原稿、瀏覽器實畫與手機測試混稱。

本輪同一工單返工：
- 內建 imagegen 新作石板、苔岩、水面三張原稿；要求 2048²，實際原生 **1254² RGB**，保留原尺寸、不插值放大。source/runtime 原樣一致，總計 8,677,577 bytes。來源、SHA256、提示詞見 records/record61、record62。
- 森林石徑改讀新色圖，岩石三向投影避開原 UV 拉伸；森林路緣也讀岩石材質。凹凸／粗糙度 1024²、池岸距離 512²，刪除 V1 的人工正弦雜點。
- 水面接原生細紋色圖，兩層不同流速平移、四組短波法線、碎岸泡沫及深淺色分層；校園溪流與森林池水共用。候選仍是 `?materials=new`。
- 取景改為 **390×844 CSS／780×1688 輸出、DPR2、q=2 高畫質**。原版和 V2 均從真實遊戲入口開 2-1 與 1-1，再以固定近看鏡頭驗材質。圖為原生 renderer 輸出，沒有後期銳化或放大。
- 兩模式兩關：無 pageerror、shader error、缺檔。森林原版／候選均 18 calls／250999 triangles，貼圖 18→25；校園均 38 calls／138559 triangles，貼圖 23→24。只是該鏡位量測，不是全遊戲預算或實體手機 FPS。
- focused 測試 12/12、路線／碰撞 6/6 通過。完整 module-version 測試掃到工作區大量非本輪產生的同步複本後 FAIL（例如 actor-ink 2.js 仍引用舊 vd）；另以 Git 追蹤的 JS 做版本衝突檢查：0 衝突，不把原測試說成通過。V1 的 19 項結果保持歷史，不拿來充當 V2 全驗收。
- 生成工具要求無縫，但目前尚未做逐像素接縫認可；1254² 色圖、1024² 資料圖增加下載與 GPU 記憶體。**實體手機、全 16 關、使用者視覺驗收仍未完成**，新版僅森林／校園代表樣，不宣稱全作達到參考品質。

最新版交接：接手 PR #69 的 AR-075-M1 V2，先看本節；使用者已退回 V1。區分 1254² 生成原稿、780×1688 Chromium 實畫與尚未做的真機測試。先看 V2 同鏡位對照及手機效能，再擴展其他關卡或轉正式。

## 手機公開預覽部署（使用者 2026-12-26 明確授權）
使用者要求把新版材質更新進遊戲並提供手機可直接開啟的試玩連結。此輪授權公開候選，不代表使用者已認可美術或完成手機驗收。
- 以最新共用分支 ddc5244 合併；HANDOFF 與 USAGE 的雙方內容均保留，沒有覆蓋無盡之戰等其他製作線。
- 更新本輪入口／場景模組的快取鍵 `20261226mat2`，避免手機讀到舊 scene module；其餘依賴各維持唯一既有鍵。
- 新增原遊戲入口的 `previewStage`：只有 `dev=all&materials=new` 才能直入有效關卡，固定勇氣角色、使用原有獨立評測存檔，不影響正式進度。不是新增獨立展示頁。
- 森林：`https://littlebow11549.github.io/games/02_brave_guy/play.html?dev=all&materials=new&previewStage=2-1&q=2`
- 校園溪流：`https://littlebow11549.github.io/games/02_brave_guy/play.html?dev=all&materials=new&previewStage=1-1&q=2`
- 比較原材質：同一 play.html 移除 `materials=new`；正常遊戲入口仍維持原設定。
- 發布前 18 項相關測試通過；390×844 直入本機候選，森林已確認可移動、可點擊攻擊，無缺檔／例外。部署及線上回讀結果另外由本次交付回報。
