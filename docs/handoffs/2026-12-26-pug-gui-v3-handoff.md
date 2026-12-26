# AR-080｜核准 V3 接入交接
2026-12-26 12:46（台灣時間），熊隊長：「好多了 上傳吧。然後給我交接文字」；V3 六頁及地標、道具方向核准。此提交僅美術資產與交接，不修改程式或直接上線。

## 已交付
- 參考基準：gui_v2/pug-crew_gui_board_v3.png（六頁，及各單頁）和 AR080_GUI_README_v3.md；V3 圖稿 commit bc25c50；原生道具與地圖 commit 2d47f02。
- 12 座關卡地標，各 512×512 真 Alpha PNG：components/stations/pug-crew_station_01_time_gate.png 至 12_final_crystal_gate.png。無數字、三星、文字；玩法符號已在圖上。原生 3 張透明圖集保留 ar080-native-v3/（aaf66c6）。以核准地圖為 ImageGen 編輯參考，三批 2×2 透明圖集，裁切依不透明輪廓、尺寸 512、共用底基準 y=480、內容最長邊 460；玻璃與晶體半透明邊緣保留。station_alpha_qa.txt 有尺寸與角落 Alpha；pug-crew_stations_review_v3.png 為總覽。
- 寶箱 gui_v2/pug-crew_prop_treasure_v3.png、紅色危險水晶 pug-crew_prop_hazard_v3.png，兩張 1024×1024 真透明 PNG；有 40/72px 棋盤示意 pug-crew_prop_review_v3.png。
- 水晶星無字背景 pug-crew_crystal_planet_background_v2.png（780×1688；原生 853×1844），已獨立。其餘四章背景、站點四態/頭目關、外殼/名牌/數值框/連擊條/任務框/按鈕等獨立圖件仍待後續，不能宣稱已交付全套。

## Claude 接入順序
1. Fetch 最新 claude/fervent-ride-4h0vjm，先讀 AGENTS、HANDOFF、DESIGN_SYSTEM.md、PLAN.md、docs/art-requests/gui-2026/AR-080_pug-crew.md 及上述 V3 檔。不要 force push；不覆蓋舊圖。
2. 現有 60 關候選程式造型是基準；確認最新 runtime 上的背景開關（先前 ?bg=new 單獨控制 V2 背景）。先使用獨立素材做 V3 預覽，別把整頁 PNG 當畫面。水晶星第1章十二站直接按 01–12 對應；1/4/7/10 紫色記憶，2/5/8/11 青藍點擊，3/6/9/12 粉色滑動。路徑順序 1、2、3／6、5、4／7、8、9／12、11、10，程式排星、數字、鎖、可點/選中/完成/未開放狀態，依原玩法資料。避免圖塊重疊、視覺通道與實際點擊不符。先用第1章驗證，其餘章背景照美術需求另外交付，不把 12 套誤稱成 60 套。
3. 道具只換顯示圖；js/view.js 既有 item() 內有鎖住寶箱的額外藍色掛鎖，保留。保留隱藏/揭曉、鎖住/解鎖及標記條件，不能將 Board.under 的 mine 混同可玩 bomb 水晶。不要全域替換 X 或 bomb sprite。main.js 的寶箱 HUD、關卡說明也換同一造型。預設和 ?fx=old 都必須測。
4. 介面依 V3 六頁與 AR-080 現有功能：原正式小巴 3D 模型及 AR-067 字標；保留棋盤位置、格子大小、水晶美術、五章 60 關、所有規則與分數。預覽先行，不能重繪整頁。開關、按鈕名稱、文字數字和星星由程式排，保持互動與本地化。三玩法分色和無字背景如核准圖。其餘獨立 GUI 元件待補件，不把示意稿當正式圖檔。
5. 實際測 320px／390px 與橫式：各站點12個、有連續路徑、數字星星可讀；狀態與點擊區正確；新舊背景對照；三玩法開局／計分／結果、寶箱鎖住/解鎖、陷阱隱藏/揭曉、bomb 與陷阱可區別。先交可玩預覽及實機截圖讓使用者確認，不直接替換正式版。此批僅美術，自檢已完成，尚無正式 runtime 驗證。