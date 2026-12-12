# AR-043　六場巨獸橫式決戰

2026-12-12 送審。六場均以左畢方、右巨獸對峙，首場沿用遊戲採用中的都市背景。其餘五場透過開發面板逐場試玩，由總監與使用者核對造型、尺度、動線與色彩後決定是否採用。點擊對拼與血條由遊戲即時繪製。

| 場次 | 開發參數 kaijuArt | 場地與造型依據 |
| --- | --- | --- |
| 01 末世都市 | zhuyan | 現役 kaiju01 都市六層、朱厭 sheet11 v2、巨靈畢方 sheet19 |
| 02 沉沒港區 | xiangliu | concept03 v2、相柳 sheet12 v2、半淹的碼頭吊車與海面 |
| 03 雷暴浮城 | kui | concept05 v3、夔 sheet13 v2、雷神塔和空軌站 |
| 04 荒原礦場 | paoxiao | concept07 v2、狍鴞 sheet14 v2、露天礦坑和採掘機 |
| 05 崑崙 | zhulong | concept09 日景 v2、燭龍 sheet15 v2、山門和雲海 |

<details>
<summary>隱藏章　製作與測試入口</summary>

第 06 場參數為 <code>dijiang</code>。場地參考 concept12 鏡淵 v2，帝江參考 cast14 v2、sheet16 v2，左側用 sheet20 的神焰畢方。遊戲只在指定本場且開啟開發模式時載入這套圖。驗收腳本預設略過本場截圖，若交接人員需要截圖可額外設置 <code>AR043_SPOILERS=1</code>。

</details>

## 圖層與來源

- 每場的 `assets/source/pic/concept/endless_war_kaiju0N_stage_far.png`、`_mid.png`、`_near.png` 均為 3840 × 1080。遠景滿版不透明，中景與前景各自有獨立的 alpha。三張依序疊合即可顯示無角色的場地。
- 首場三層由現役 `assets/runtime/bg/kaiju01/` 原尺寸六層整理。far 作遠景，city、deck、scale 合為中景，gravel、fore 合為前景。中央原有 3072 × 864 像素保留，外圍補出視差安全區。試玩仍由現役都市渲染器負責場地。
- 後五場各保留四張 ImageGen 原生素材，位於 `assets/source/pic/concept/ar043-plates/`。far 是 2172 × 724 橫向主畫，wings 是獨立繪製的 1536 × 1024 外圍風景。製作檔保留中央原畫天空，將兩張的地面和側緣漸變接合。mid 為獨立透明地標，near 為透明前景。組合成 3840 × 1080 供橫向移動，原畫未插值放大。
- 八張側視站姿位於 `endless_war_kaiju_stand_*_v1.png`，每張都是原生長邊 2172 的透明 PNG。另有七張 `endless_war_kaiju_ready_*_v1.png`，供小螢幕橫向戰位使用。一般畢方和六隻巨獸使用備戰姿勢，神焰畢方共用側立姿。戰位 WebP 依透明輪廓裁切、長邊至多 920。
- 每場 `endless_war_kaiju0N_versus_v1.png` 是無字 1920 × 1080 對峙主視覺，以舞台中央取景、加入兩方戰位姿，最後疊上前景。可供 AR-049 作參考幀。動態過場由 AR-049 獨立驗收。
- 試玩用三層 WebP 為 1536 × 432。畫面在角色突進時移動遠、中、近景各 2、7、15 像素，降低動態設定或系統減少動態效果會關閉這段視差。

相柳的側視站姿與備戰姿勢均已逐面核對九首。兩份無字母圖上的 18 個人面中心以原圖像素登錄，方便複查。遊戲貼圖與第二場對峙主視覺均由同一份九首備戰姿勢轉出。[相柳九首原圖座標](endless_war_ar043_xiangliu_nine_v1.csv)

[檔案尺寸、透明度與 SHA-256 清冊](endless_war_ar043_arenas_v1.csv) · [組圖與轉檔工具](../../tools/art/build-ar043-arenas.py)

## 遊戲內驗收

1. 開啟 `03_endless_war/index.html?dev=all&kaijuArt=xiangliu`，可用上表更換場次。
2. 橫放畫面，按 DEBUG，在現有開發面板選「巨獸決戰（灰模）」，進入戰鬥後可以點擊畫面上的對拼目標。一般入口、未帶場名或場名無效時，沿用原有戰鬥素材。
3. 使用 Pillow 與 NumPy 執行 `python tools/art/build-ar043-arenas.py` 可重製。用本機 HTTP 提供遊戲目錄，執行 `node tools/qa/ar043-arenas.cjs http://localhost:8000/` 可重跑遊戲檢查。選用環境變數 `CHROMIUM_PATH` 指向系統 Chromium，`AR043_SCREENSHOTS` 指定本地截圖輸出目錄。

驗證使用 Chromium 的 844 × 390 橫式視窗，逐場從面板開啟到進入對拼並觸發點擊。另測試一般入口帶隱藏場名、開發入口無場名與無效場名的載圖範圍。總監已目視核對六場，新相柳的站姿、備戰各有九首。iPhone Safari 實機、使用者核准及正式站換版另行驗收。
