# AR-110 第 2 項／AR-082 遊戲中心 GUI 候選交接

- 交付分支 claude/fervent-ride-4h0vjm；開工基準 30b50d2164cf3ec16c0777d9f9b7157b1fcabc80。採用 AR-110 §2.2（優先舊單），④ 美術 Kevin；Claude 接入；熊隊長驗收。第 2 項完成後依序接第 3 項，不需等待回覆。
- 完成 11 張真透明 RGBA PNG：8 分類純白 192×192，2 愛心 192×192 同 bbox，1 空最愛插圖 720×480。10 可編輯 SVG；ImageGen 原生 1536×1024 透明圖、提示詞保留。圖示輪廓獨立、統一線性語言，收藏用空心/實心及 #FF3B5C。
- 交付位置：[原稿與元件清單](../../assets/source/pic/gui_v2/README_AR082_components_v1.md)、[元件總覽](../../assets/source/pic/gui_v2/AR082_components_board_v1.png)、[V2 3 頁板](../../assets/source/pic/gui_v2/game-center_gui_board_v2.png)、[第 3 頁 V2](../../assets/source/pic/gui_v2/game-center_gui_03_v2.png)、[QA](../../assets/source/pic/gui_v2/AR082_components_qa.json)。
- 3 頁板第 3 頁最後一張卡以原現役背景、Pug 透明前景與核准繁中 Logo 替換；題名「衝啊小巴隊長」，原卡位、分類不動，01/02、其他卡片及 V1 原稿維持。
- 11/11 尺寸、透明、安全邊通過；8 分類 RGB 純白；兩態同位置；390px 靜態縮圖測試。頁面／總覽在允許區域之外均 0 變動像素。設計作用與技能採用見 AR082_design_call.md。未接入程式/未真機、未正式發布，不扣點。不可把整頁作成一張 runtime 圖。維持現有 GAMES/ORDER、ID、三語、遊戲美術、收藏行為與正式首頁。

## 貼到新對話
先 fetch 並合併 littlebow11549/games claude/fervent-ride-4h0vjm，閱讀 AR-082、AR-110、assets/source/pic/gui_v2/README_AR082_components_v1.md 與 docs/DESIGN_SYSTEM.md。只把 11 張獨立 PNG 候選接進遊戲中心預覽；分類白圖示、愛心兩態、空狀態、字標與小巴現有 id。用程式排字、保持卡片素材與玩法；以 game-ui-art / mobile-viewport / VIS-01 驗 320/390 和桌機、三語、收藏空/有/移除、分類橫捲、焦點與實際入口，附實機圖。熊隊長逐頁認可後才依授權發布。保留 V1，禁止 force push。
