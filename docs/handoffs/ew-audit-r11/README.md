# 無盡之戰 EW-AUDIT.3.9｜3D 模型與貼圖檢視

2026-12-30 · 20261230r37 · release/ew-four · r36 基準 b52ff4e0

[檢視台](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/detail/)　[全部 48 項](../../../03_endless_war/review/ew-audit/detail/inventory.json)　[六人半速](../../../03_endless_war/review/ew-audit/detail/r37-team.mp4)　[1-1 試玩](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=1-1&lang=zh-Hant&look=film&battle=1)

保留預設入口、判定、存檔、插畫及原始 GLB。精細版只走 look=film 與 battle=1 雙開關。檢視台支援篩選、搜尋、放大、評定、備註與匯出 JSON，紀錄留在本機。片中左舊右新。未付費、未重送 Tripo。

## AR-061 世界碎片

已移除自行設計的星盤與厚切造型。沿用 [J44 原 GLB](https://github.com/littlebow11549/games/blob/dd8d923c8d244b4b9d3dd62ce763c9088ebfc28e/03_endless_war/assets/runtime/models/pickup-shard.glb) 的全部頂點、1,482 三角面、UV、缺口與厚度。原檔 SHA-256 為 a92717aed0bb598592e3da75586fdb58d705ea460b55c97652c7ce7811f35bf6。

核查 125 個分支、74 個 PR 頭與可達的 2,174 筆 Git 提交。[f2 交接](../2026-12-14-endless-war-f2.md)明列未收三視圖。未找到此件獨立核准三視圖。依 [Git 規格](../../references/tripo-workflow.md) 的車站與列車倒影要求，用 [遊戲內鏡淵車站圖](../../../03_endless_war/assets/runtime/pic/chapters/mirror_platform.webp) 作為鏡面反射來源，原畫未編輯。倒影為待核對的材質試樣。無法解碼即沿用原色圖。正式入口沿用原版。

[正面](../../../03_endless_war/review/ew-audit/detail/pairs/shard-front.webp)　[斜側面](../../../03_endless_war/review/ew-audit/detail/pairs/pickup-shard.webp)　[1-1 隱藏房實際畫面](../../../03_endless_war/review/ew-audit/detail/pairs/mirror-game.png)　[繪製記錄](mirror.log.txt)。三件拾取物面數各不超過 1,500，貼圖邊長不超過 1,024。

## 工作與證據

- 中央統籌盤點 [47 個 GLB](glb.json) 與程式機甲。35 項調整網格和材質，含 4 項高模投射。4 項只補材質，世界碎片只改反射。2 個場景原檔另在場景層補細節。5 個遠景檔沿用輕量原檔，1 艘舊漁船未啟用。[9 件道具](props.json)含列車、回聲碑與守護像。另接入變身與人物。
- ew_cast11 的 [六人與盾面](heroes.json) 沿用原始模型、貼圖與骨架，以切線曲面補長邊、新增織紋和甲片紋。前五人未取得原始高模。臉與手仍簡化。沈霆槍身改十六邊，石破使用成年造型。六人影片以遊戲動作混合器每 1/60 秒取樣，30 fps 半速，800×792 無聲。檢視台另連結前輪 r36 九關戰鬥原速影片，標明版本。
- ew_beasts10 的 [19 組](beasts.json) 與中央補入的 [5 組](cast.json) 以相同鏡頭和光線渲染。四獸近景套用原高模投射資料，未更換已重展的 UV。其他敵獸多為現有曲面與局部紋理調整，遠鏡差異可能較小。模型比對 24 組均維持繪製呼叫次數。
- ew_scene10 的 [11 關測試](scene/scene-check.log) 與 [六章定點](scene/field.json)。區域結構加支座、倒角與金屬、陶、石材等表面。六章定點比較 r36 與 r37，保留 HUD，特效時點有別。每區預載約 2 MB 的既有細節材質。六鏡三角形皆增加，實體手機首載、熱機與幀率仍待測。每關選一個房間，未逐房驗收。
- [十關戰鬥樣本](sample.json) 每關 48 個時點比對角色、位置、敵方、血量、預警與招式時機。六個房間使用獨立 Three.js 測試亂數重錄兩版，另四關對 r36 預設留檔。只保存 4 個實際繪製點的摘要。此期間微紋及道具再修正，戰鬥記錄只驗證對應取樣。發行版不注入測試亂數。
- [專項 45/45](targeted.txt) 與 [檢視台](gallery.txt) 通過。全套 668 項中 645 項通過，[23 個失敗項](known-failures.txt) 名稱與 r36 相同。資產清單 1,033 檔通過。資料庫 M73 與 [E53](https://github.com/littlebow11549/skill-library/blob/be63e9c0475d57b055133d95ef5ad04d05355cde/notes/games/handoffs/2026-12-29-auditable-art-review.md) 已記錄方法。

## 重測

倉庫根目錄開 python3 -m http.server 8079 --bind 127.0.0.1，另於暫存資料夾以 Node、Playwright、Chromium、Mesa EGL、FFmpeg 及 Noto Sans CJK 執行。以本資料夾絕對路徑作為 A，設 EGL_PLATFORM=surfaceless。

- node "$A/mirror.cjs"、node "$A/gallery.cjs"、node "$A/props.cjs"、node "$A/heroes.cjs" 重測。六人動作以 node "$A/duos.cjs" 再 bash "$A/encode.sh"。
- 模型清單於遊戲目錄 python3 "$A/scan.py"。工具 tools/tests/beast-detail.cjs 接受遊戲網址、輸出目錄及選用的 cast 參數。四獸資料重建參考同目錄 beast-relief.py 及 .cpp。
- scene/shots.cjs 接受 old 或 new 加關卡 ID 列表。old 子目錄放基準版 js/world 檔案。另以 sample.cjs 接受 base 或 new 和關卡清單。細節見 verify.cjs。測試框架不隨遊戲載入。

## 貼到新對話

接手無盡之戰 EW-AUDIT.3.9。先 fetch 預設分支 claude/fervent-ride-4h0vjm，讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md 和 ew-audit-r11。r37 精細試玩已整合。AR-061 使用 dd8d923c 原鏡片，車站列車倒影待確認。依檢視 JSON 修正，先驗真機負載與近景臉手。保留插畫、原始資產與正式預設，不扣點。
