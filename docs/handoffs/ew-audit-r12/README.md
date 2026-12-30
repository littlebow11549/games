# 無盡之戰 EW-AUDIT.3.10　R38 模型核對

2026-12-30　[比對頁](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/r38/)　[關卡實錄](../../../03_endless_war/review/ew-audit/r38/game.mp4)　[六人近拍](../../../03_endless_war/review/ew-audit/r38/close.mp4)

## 範圍與依據

以 70aa6664 的 R37 雙開關版為左，R38 為右。[設計查閱](plan.md) 依 E42、[E53](https://github.com/littlebow11549/skill-library/blob/15a997181249659939df60343d94ac9032360c7e/notes/games/handoffs/2026-12-29-auditable-art-review.md)、VIS02、M97。頁面逐項連回原圖，六隊員以 sheet01–05 v3、sheet06 v4 成年石破為準，三名人形和燭龍採 AR112 正面圖，另四獸用 EW-TRIPO-4 核准母圖。未改任何插畫及 GLB 原件。未重送 Tripo 或另計點數。未改預設畫面及戰鬥規則。

- anatomy38 和 surface38 依原始蒙皮與 UV 細分相連曲面，頭手使用分區取樣，分離布料、膚色和手套的明暗。角色沿用原始色圖及法線，未創造五官、指縫或配件。[六人舊版](team-r37.json) 與 [六人新版](team.json)、[三名人形](npc.json)。十二個攻擊姿勢抽樣只檢查六隊員的細分接縫。礦工和衛兵的指端仍受原模型限制，未逐幀驗證全套動作穿插。
- far38 為小型巨獸、夔、狍鴞、帝江依原高模回烘 1536 色圖，燭龍取原近模 2048 色圖。按遠景 UV 和拓撲投射，保留配件，無需下載整個近模。五張 WebP 合計約 1.8 MiB。燭龍改為選邊投射，三角形由 22,913 降到 11,692。[獨立鏡位與數值](far.json) 涵蓋五種遠景版，繪製次數不變。遠距觀察的差異較小。精細試玩使用 look=film&battle=1。四獸選遠景另加 quickpass=1&beasts=tripo-far，燭龍用 ar112=far。
- 中央實錄 1-1 衛焰、1-2 海瀾、3-2 沈霆、4-2 石破、5-2 月璃、6-1 白芷。遊戲實錄為 Chromium 直式觸控視窗 390 × 844、Mesa 工具逐格擷取，保留原 HUD。每關 144 次更新，48 次渲染，影片每秒 20 格原速。技術檢查另用六人動作檢視器以 30 fps 取樣、24 fps 播放。兩支無聲。未測真機觸控、耗電及持續幀率。3-2 取鼓廳避開巨靈戰轉場，4-2 為嚴烈階段，6-1 為鏡淵開場。五組遠景單獨在模型檢視器比對，未宣稱六段關卡皆出現該巨獸本體。
- [關卡資料](play.json) 每版 6 關共 288 個時點，兩邊的房間、角色、位置、招式、敵人、血量、時間及預警數一致。檢視頁驗證 390 × 844 與 1280 × 920 兩種視窗、32 組圖片、14 個原圖路徑、評定與匯出。
- [完整測試既有失敗名單](known-failures.txt) 與 R37 一致。673 項通過 650，23 項既有失敗。本輪兩種頭手材質、動態接縫和兩項遠景測試均通過。評定、備註與匯出只保存在使用者瀏覽器。

## 重跑方式

倉庫根開 python3 -m http.server 8079 --bind 127.0.0.1。建立臨時目錄，把 70aa6664 的 03_endless_war/js 整個目錄放進 old/js，舊 data/asset-list.js 放 old/list.js。以本目錄絕對路徑作 A，遊戲 review/ew-audit/r38 絕對路徑作 H，匯出 EGL_PLATFORM=surfaceless LP_NUM_THREADS=2。使用 Playwright、Chromium、Node、FFmpeg、ImageMagick 和 Noto Sans CJK。

1. node "$A/studio.cjs" 與 bash "$A/encode.sh" cast。另執行 bash "$A/npc.sh"。遊戲根目錄以 node tools/tests/far-detail.cjs http://127.0.0.1:8079/03_endless_war /tmp/ew-far 比對遠模。
2. 臨時目錄執行 node "$A/sample.cjs" base 1-1 1-2 3-2 4-2 5-2 6-1，改 new 再錄一次。兩版同樣把 Three 的亂數流隔離，以測試頁保留開發面板並選用評測遠模，不改發行碼。依實際顯示檢查，載入資源本身不算出鏡。
3. bash "$A/finish.sh" 和 node "$A/gallery.cjs"。遊戲根目錄執行 node --import ./tools/tests/register.mjs --test --test-concurrency=2 tools/tests/*.test.mjs 與 node tools/art/asset-list.mjs --check。

## 貼到新對話

接手無盡之戰 EW-AUDIT.3.10。先 fetch 預設分支，讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md 和 ew-audit-r12。R38 六主角、三人形、五遠模待看圖。依 R38 回傳 JSON 複核原圖與真機效能，保留插畫、原始模型、戰鬥與預設入口，不扣點。
