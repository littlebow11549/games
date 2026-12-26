# 勇氣超人 AR-074-BG1｜全角色動作優化候選

使用者在場景複核後要求優化所有動作，並確認包含所有可玩角色、敵人及Boss。中央／角色動作部承辦Codex；唯讀獨立QA motion_review；工作分支codex/brave-motion-v2。

## 交付範圍與實際方法

28套既有GLB、31種角色／型態、281個執行狀態，另有5骨架的走／跑gait。281包含共用片段、別名與型態，不是281段新原作。以現役骨架動作疊加兩個實際上身關節的起手／重心／延遲收勢；保留原角色網格、腿腳／根骨軌道、片段長度及已知接觸姿勢。沒有生成新造型、Blender原稿或新GLB，也沒有使用付費服務。

- `js/motion-transition.js`：先捕捉已顯示骨架，再停舊actions，以一份可重用常數pose向目標混合。修正crossFadeFrom在淡入途中被中斷時權重跳回1，以及同招reset跳動。最多快照＋目標兩個有效action；結束只留目標。保留time/timeScale/LoopOnce/結尾固定，離場解除binding與uncache。
- `js/motion-polish.js`：31角色／型態獨立骨名與既有演出profile，各族群用不同強度；進攻在已知release時刻回到來源姿勢，不挪傷害／投射事件。週期調整保留首尾，腳與根骨不重寫。來源與重建配方在`assets/source/3d/motion-v2/recipe.json`，逐狀態列GLB片名／來源秒數及SHA256；record65說明方法與限制。
- `js/visuals.js`：只在`motion=new`採用新clip、gait與過渡器，快取鍵分開；其他入口維持現役動作。`main.js`目前路線模式繞過生成gait，候選已接回按碰撞後groundSpeed調步頻的playLocomotion；移動及立即朝向輸入的控制契約不改，避免額外轉向延遲造成倒滑。
- `motion-review.html`／`js/motion-review.js`：31角色、逐狀態、四角度、倍率、暫停與拖曳時間軸、現行版比較、遊戲試玩。玩家走跑使用實際gait；保留起播offset，拖0%與重播一致。共骨架Boss身高用4.4／4.6／3.4實戰數值。studio鏡頭依身高取景，不是遊戲1:1；其他招式預設依原片段長度展示。

## 已完成驗證

1. 新專項41/41通過：31角色逐狀態＋1覆蓋、4過渡／opt-in、5種可玩骨架walk/run足點前後一致。實際模型、原片長、接觸與腳部資料都入測；佛賴弟王spawn另對實際KingWake。
2. 角色部門06自動檢查12/12 PASS；`git diff --check`及Git追蹤模組版本鍵0衝突。同步產生的未追蹤「 2」副本不納入／不刪除；task.py start因此拒絕，已改用手動查庫、department-skills與獨立QA。不能聲稱整個repo總閘門通過。game-library build與逐作狀態／證據路徑核對通過；完整library check停在既有未追蹤技能副本，未刪除副本，也未將這項說成全庫PASS。
3. WebKit主機Apple GPU，390×844：31/31、281/281逐狀態播放、快速中斷及同招重播；零page error、warning、shader錯誤、非有限骨架值。update(0)最大分量差約3e-8；過渡最多2個，收束後1個有效action。合併最新正式分支後已重跑全部31/281與部門閘門。
4. 本地遊戲motion=new：16/16關啟動；15種Boss的54個現役招式入口以原start/update定步進模擬，均走新過渡、骨架有限、無page/shader錯誤。這不是54場真人戰鬥或16關完整通關。最終型態等另外在31/281展示測試覆蓋。
5. 三個可玩角色在實際遊戲觸發跑動、攻擊、閃避、四技能含ult及受擊；確認worker／angel_playable／nightmare_strideRun新gait。第一次固定等待時間的brave ult輸入早於上招收尾，沒有當成功；改等實際free後重驗成功，屬測試修正。
6. 對話outputs/motion-v2提供31角色合集、六段勇氣超人代表樣（待機／跑步／左右拳／衝拳／光束，各三角度）、遊戲操作錄影、31張原圖與JSON。展示MP4為390×844、24fps、無音軌；六段用遊戲動作長度，合集其餘段按來源片長。影片抽查正面／側面拳路及衝拳起手收勢，不等於全281段美術認可。

## 協作與技能

採用共享技能庫92794c7之ozz-animation評估原則（保留Three播放器，未接Ozz runtime）、game-feel分級、character-clips／character-review的體重／接觸／遊戲大小、S05、QA47、gait-phase-floor。沒有為了工具換引擎，2D兔比補間不適用現役3D骨架。
新方法E47「連續中斷的骨架混合與展示時序」已歸檔至skill-library，提交c6c824be7c22020e24e2f097775226e7226d3cd9；檢查0錯誤，保留同時新增的E46內容。逐作適用與實測界線見共享筆記及本repo USAGE。

發布前對齊共用分支f77b6a5：保留最新14關道具／助陣、夜晚及辦公室外觀、11首配樂及3-6金庫變更；未將舊main或其他模組的vw版本覆蓋回去。只改本案入口／visuals快取motion1，其他模組沿items。沒有讀取或播放配樂做動作測試，音訊請求於測試隔離。

## 入口與待驗

- 遊戲候選：`https://littlebow11549.github.io/games/02_brave_guy/?dev=all&motion=new&previewStage=all`，獨立評測存檔、全關選單。
- 模型展示：`https://littlebow11549.github.io/games/02_brave_guy/motion-review.html?motion=new`。
- 正式一般入口全16關材質仍預設新版；新動作僅motion=new。頁面部署與線上回讀結果在後續附記，不用PR成功代替上線。
- 真機iOS Safari／Android Chrome的FPS、發熱、耗電、長時間群戰與玩家視覺認可待驗；沒有接到實體手機。武器／衣物全狀態穿插沒有完整量測。既有敗北過場會接管，未把離線Die當完整敗北實戰驗收。缺die／hit多是合法N/A，不硬造不存在的實戰狀態。
- 製作驗收8項：姿勢調整、過渡修正、實戰gait、自動檢查、瀏覽器複核、公開候選、玩家視覺認可、手機真機驗收。公開成功後6/8＝75%，最後兩項保持待驗，不報100%。

## 公開候選發布完成

2026-12-26，PR #72已合併；runtime發布提交d74219c0a3562311a45ad58575bfbc28d36a9413。[Pages部署51904177055](https://github.com/littlebow11549/games/actions/runs/51904177055) success。公開動作展示與根入口試玩均已回讀，不是只驗本機。

線上WebKit（主機Apple GPU）31型態／281狀態通過；Chromium（主機CPU SwiftShader）抽6型態／79狀態通過，未見page error。兩核心實際選單均16/16按鈕啟用，點選第1關→選勇氣超人→進場，新過渡存在；錢經理officeFan側面切到現行版後，角色／動作／角度保留，legacy過渡關閉。正式不帶參數根入口另以WebKit全16關、Chromium抽1-0／2-1／3-6／4-1確認地板原生_v2.png與新版表面仍在，動作候選不會誤開到正式模式。

實體手機未連接；iOS／Android真機FPS、發熱及視覺認可仍待驗。公開候選已完成，驗收6/8＝75%。對話outputs/motion-v2含8支無音軌MP4、逐角色截圖、完整線上檢查與兩核心實際按鈕操作記錄。最後遊戲操作影片已按合併後14關道具版本重錄，非舊的轉向試作。

同步保留其他遊戲的更新，並修正並行四獸收件更新後catalog的來源hash（8ef40f743935bfcfd9abfc82c81685a193beabd2）；逐作狀態及證據路徑核對通過，整庫檢查仍受既有未追蹤技能副本阻擋，不冒稱整庫PASS。

## AR-074-BG1-D｜全角色新版動作正式預設（最新決議）

2026-12-26使用者明確要求「所有可玩角色、敵人和Boss都套用，不要只在候選模式看得到」。此授權取代前述候選限定決議。一般根入口、直接play及動作展示預設採用新版，無需motion=new、dev或previewStage。

共用useNewMotion只在motion=old回退舊版，URL比較不寫存檔；舊motion=new連結相容。展示頁共用同一判斷，標示正式新版、直接連一般遊戲入口。入口iframe、main、visuals與動作模組快取motion2同步，避免曾看候選的瀏覽器沿用舊模組。所有可玩角色、敵人、Boss與支援均由同一GltfVisual決策接入；不重置進度或解鎖，不改數值、骨架及命中時點。

沿用E47與先前已完成的31型態／281狀態。41項專項與角色部門12/12自動檢查通過；無參數動作展示31/281逐狀態通過，正常根入口以隔離存檔及既有測試API逐關驗證全16關。後續補部署、線上一般入口與舊版比較結果。真機FPS／發熱仍待實體手機，正式轉換不冒稱新真機驗收。

## 正式預設發布完成

2026-12-26，PR #73合併，runtime提交ea30e8706366db2e9bb97be35ccff77750ac2d8e；[Pages部署51906518575](https://github.com/littlebow11549/games/actions/runs/51906518575) success。一般入口 https://littlebow11549.github.io/games/02_brave_guy/ 不帶motion、dev或previewStage，即使用全角色新版動作，iframe只有motion2快取鍵。

發布後WebKit與Chromium手機尺寸各16/16正常進場，主角、支援及各關Boss均有新版過渡；dev=false。無參數動作展示31/31型態、281/281狀態通過，無page error／warning。兩核心另驗motion=old的1-0及4-1可回退；URL比較不寫設定。41專項及角色部門12/12通過，Git追蹤模組版本鍵0衝突。前後場景新版材質、角色解鎖、存檔鍵與正常進度沿用。

本輪正式切換四項（預設與快取、專項檢查、一般入口與全角色驗證、公開部署與回讀）4/4完成。真機FPS／發熱、長時間群戰仍屬待驗項，沒有把主機WebKit／SwiftShader當手機。對話outputs/motion-default含本地與線上逐關JSON、全角色結果及正式交付摘要；不用再將新版描述成候選限定。

## 貼到新對話

接手勇氣超人AR-074-BG1-D，使用者已明確要求全角色新版動作轉正式。不要再稱僅motion=new候選可見。一般入口https://littlebow11549.github.io/games/02_brave_guy/ ，31型態／281狀態預設新版，motion=old僅URL比較；存檔與解鎖不變。讀本交接最新正式決議與發布附記、PLAN及useNewMotion；快取motion2，保留所有其他遊戲更新。真機FPS／發熱仍待驗，不把瀏覽器模擬當真機。
