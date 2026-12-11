# 無盡之戰｜設定、暫停與戰鬥介面

AR-040 第 10–14、29–32 項已交 12 張無字 2× RGBA PNG，供美術驗收。素材集中於 [ar040_v2](../../03_endless_war/assets/source/pic/ui/ar040_v2/)，個別檔名、用途 ID、顯示尺寸、四邊切線及 SHA-256 均列在 [交付清單](../../03_endless_war/assets/records/ar040_pause_combat_ui/manifest.json)。

| 需求 | 用途 | 交件 | 預覽 |
|---|---|---|---|
| 10–13 | 設定、暫停 | 共用彈窗底框、標題牌、一般／已選／按下三種分段按鍵、分隔線，共六張 | [設定與暫停](../../03_endless_war/assets/records/ar040_pause_combat_ui/review-settings-pause.png) |
| 14 | 戰鬥暫停鍵 | 一般與按下各一張，52×52 CSS px。使用原 AR-044 暫停框與雙直條 | [戰鬥 HUD](../../03_endless_war/assets/records/ar040_pause_combat_ui/review-combat.png) |
| 29 | 首領關出擊簡報 | 360×550 CSS px 雙欄底框。1-2 使用現有隊員、朱厭情報與石柱破綻說明 | [直式試排](../../03_endless_war/assets/records/ar040_pause_combat_ui/review-briefing.png) |
| 30 | 首領登場 | 450×120 CSS px 無字橫幅。左側饕餮銅飾和兩端織紋已入圖，標題與首領名另疊 | [登場試排](../../03_endless_war/assets/records/ar040_pause_combat_ui/05-boss.png) |
| 31 | 回選單確認 | 280×200 CSS px 可伸縮底框，兩個操作按鈕用既有 AR-040 V2.3 切片 | [二次確認](../../03_endless_war/assets/records/ar040_pause_combat_ui/review-confirm.png) |
| 32 | 隊員失控度 | 120×8 CSS px 中空條框。丹紅填色置於下層，框維持固定寬度 | [25%、75%、滿值示意](../../03_endless_war/assets/records/ar040_pause_combat_ui/review-combat.png) |

### 接入與驗證

九宮格的單位是 2× PNG 像素，順序為左、上、右、下。CSS 的 border-image-slice 應按上、右、下、左重排，顯示邊寬用原始切線的一半。控制項保留遊戲文字與語系。彈窗共用底框以內容決定高度；首領關專用框保留隊伍、敵情與任務的分界。1-1 中央車站另有 390×844 的[整頁構圖與等寬按鈕指示](2026-12-11-endless-war-art-intake.md#1-1-中央車站出擊確認畫面)。

12 張皆通過尺寸、Alpha 與檔案相異性檢查。八張可伸縮切件分別縮小及放大，核對邊角像素。失控度框另檢查中央 Alpha 為 0。主次按鈕與失控度填色採專案既有素材。[向量母檔與饕餮飾件原始圖](https://raw.githubusercontent.com/littlebow11549/games/909918b864fa027555ac352f156ae5a6c9f9d86e/03_endless_war/assets/records/ar040_pause_combat_ui/editable.zip)

五張 390×844 圖在 Chromium 的遊戲評測模式中擷取，審稿樣式僅在該瀏覽器工作階段載入。首領場景使用現有測試模型，出擊簡報的敵情圖與弱點為審稿插入。實測難度選擇會切換，回選單確認按取消會回到暫停。1-2 的出擊／返回各寬 148 px。開始／選關的主要元件已比對位置、背景、顏色與字級。首領橫幅在劇情圖層關閉後取樣。背景遊戲版本與各控制項框位列於交付清單。[五個手機畫面](../../03_endless_war/assets/records/ar040_pause_combat_ui/overview.png)

本次發布到共用分支的是美術母檔、試排與交接，正式遊戲接入待驗收後由工程安排。其餘需求依原單分工。第 8 項讀取畫面已依定案接入衛焰、畢方、暗底細金線與百分比，進度隨進關資源載入更新。[原稿、實際畫面與接入紀錄](2026-12-11-endless-war-loading-runtime.md)

## 首領登場的遊戲內審稿

第 30 項直接沿用原交件 900 × 240 透明 PNG。進入首領房時讀取實際生成的首領資料，將語系標題和名字疊在饕餮銅飾右邊。中央車站顯示小型巨獸，反應爐中庭顯示朱厭。1-2 的戰前劇情可播畢或略過，之後才顯示橫幅。提示使用原有的 1.4 秒時間。巢核露出與一般遭遇沿用原本提示。[中央車站審稿](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=1-1&combatUi=boss) · [反應爐中庭審稿](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=1-2&combatUi=boss)

已核對繁中、英、日三語與五個手機尺寸（320 × 568、390 × 844、568 × 320、667 × 375、844 × 390）。直式橫幅在首領血條下，橫式在畫面右方。首領名、血條及操作鍵有各自空間。擊破小型巨獸後實際切到巢核提示，退出與重開會清理舊橫幅。審稿入口提供首領房捷徑，普通網址沿用既有配置。[直式實際畫面](../../03_endless_war/assets/records/ar040_pause_combat_ui/boss-entry-portrait.png) · [橫式實際畫面](../../03_endless_war/assets/records/ar040_pause_combat_ui/boss-entry-landscape.png) · [遊戲 PNG](../../03_endless_war/assets/runtime/ui/boss_entrance.png)
