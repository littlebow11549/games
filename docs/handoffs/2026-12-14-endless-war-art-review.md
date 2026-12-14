# 《無盡之戰》20261214b1　五人待機與第二章全身動作預覽

在 7a1a711 上保留 a7props 場景、a8xiang 正式相柳及 a9heroes 的原版角色動作。共同分支 claude/fervent-ride-4h0vjm，提交查 git log -1 --grep="Endless War b1"。本次送 Pages 預覽，待玩家確認。無新音樂、點數、模型替換、數值、鏡頭或巨靈決戰改動。

[2-2 原關卡預覽](https://littlebow11549.github.io/games/03_endless_war/?dev=all&artReview=1&stage=2-2) 可切換月璃與海瀾，進九首之井戰相柳。1-1 有衛焰、沈霆和白芷，2-1 有月璃與護送海瀾。新動作僅 artReview=1。石破尚無迷宮模型和編成，未偽造替代角色。

- 06 角色與動作。中央及相柳代理先查部門技能，採 threejs-gltf-loading、game-feel，維持 Three.js r170。js/world/cast-motion.js 對原始骨架取樣生成 AnimationClip，獨立 mixer，時間沿用招式。衛焰前傾拳架、沈霆側身持槍、白芷托掌偏首、月璃低眉合掌、海瀾沉腰踏浪。月璃新增跑步，海瀾保留原跑步。兩人另有各自三段普攻、兩種主動技、登場、閃避、受擊、共鳴。共用素材快取不共用骨架。
- js/world/xiangliu-motion.js 依 AI 時間驅動 39 骨，分三、六、九首展開，游移、五招、受擊、倒地和遮擋淡化。無模型仍回退。保留 a8xiang 正式分支與既有尾掃判定。
- 複核以五人正側面、月璃背面、連續動作和 Chromium 手機尺寸 390 × 844 驗證。稀疏樹依 a3 下方方式執行 361 個測試全過，含五人腳踝位移、動作接回待機、相柳五招和多段命中。06 未登錄獨立 gate，自動驗收取實際測試結果。整合後低動態連續換人、故意讓 GLB 回傳 404、三階段模型及原入口對照無 JS 例外。使用評測模式跳過過場，未跑實體手機或全劇流程。

---

# 《無盡之戰》20261214a5　技能配色與聖女法陣預覽

基準 c1402cb，沿用 a4 月璃、海瀾和相柳迷宮模型。共同分支 claude/fervent-ride-4h0vjm。隨本次提交送 Pages 預覽，提交可用 git log -1 --grep="Endless War a5" 查閱。未轉為正式預設，待玩家審看。

- [沉沒港區試看](https://littlebow11549.github.io/games/03_endless_war/?dev=all&artReview=1&stage=2-1) 選月璃按共鳴。網址加 `&palette=original` 只還原圖示色階。未帶 artReview 的入口保留既有呈現，未調整戰鬥數值、音樂和巨靈戰。
- 工單 08／06／04 先查技能。中央採 threejs-aaa-vfx-builder、threejs-materials-lighting、performance-optimization，依深度測試及預警排序共用一張 1024 法陣貼圖及一個平面。減少動態時只淡入淡出。法陣、治療區、震地與召喚共用 SCREEN 濾色，保留敵方預警原色，新招按 VISUAL_DIRECTION.md 檢核。介面部用 threejs-game-ui-designer、game-art 核對原 HUD，六人 24 招使用 js/ui/skill-palette.js，保留銅框、合力雙色和冷卻狀態。角色部用 threejs-gltf-loading、game-feel 驗模型、骨架、顯示切換。未新增外部依賴。
- 月璃「聖女的奇蹟」站定時保留原 3D 模型，無新施法骨架動畫。移動和其他未驗動作沿用 a4 回退，海瀾可待機、跑步，第三階段相柳僅站定時顯示模型。石破有圖示，未增迷宮編成。
- 稀疏工作樹沿用下方 a3 測試樹方法，全套 355 項通過。Chromium 390 × 844 模擬測 2-1 同鏡位白芷／月璃、低動態、退場，另驗第二章三模型。Chromium、WebKit 檢查 24 枚圖示與金框。模型代理在獨立本機測試中有三首配樂及一支過場影片未落地，已核 Git 存在。未驗實體手機、全路線與玩家接受度。

---

# 《無盡之戰》20261214a3　角色、技能與前兩章迷宮

基準 e0053e8。共同分支 claude/fervent-ride-4h0vjm，隨本次提交送 Pages 預覽。讀回線上版本及玩家驗收分開確認。現役圖稿保留。遊戲入口附加 `?dev=all&artReview=1&stage=2-1` 進同一張圖切換白芷、月璃，其他可試 1-1、1-2、2-2。移除 artReview 即回原版。未更動音樂、影片、傷害、冷卻、碰撞與存檔。

## 部門與成果

- 先讀 game-workflow、場景、角色、戰鬥、特效與驗收技能。場景代理負責材料及四房複核。中央負責角色、技能、圖示、介面、總驗收與交付。
- js/world/maze-surfaces.js 在未附 UV 的合批建物採用局部座標投影，已貼圖的地板、水面和地標保留。city-layer、tide-ruins 和 tide-art 於各關接入共用面板、石材、銅飾、燈罩，每關 3 或 4 張。第二章增援 enemy08 的輕機甲另用三批合併幾何和共用貼圖。延後生成物可沿用同一關的 finish 函數。
- [AR-058 格位、尺寸、來源及雜湊](../art-requests/2026-12-14_endless-war_skills.md)。32 格無字新圖、雙圈青銅 SVG 框。原圖依列對應 js/ui/hud.js，解碼時保留原圖示，閃避後同時切換派生圖與冷卻。大招線條在 js/combat/team-motion.js 加中心頂點，js/combat/spirit-effects.js 設計各技能軌跡。護盾跟人，月幕留地。月璃不使用白芷的九尾特效，低動態改用八芒日印。巨靈支援五人的個別紋章位於 js/kaiju/view.js 及 css/arena.css。js/ui/foe-overlays.js 調整貼身血條避開玩家。
- 衛焰、沈霆、白芷使用現有 GLB 加輪廓光。月璃和海瀾目前用各自立繪過渡。仍未收到月璃的 assets/runtime/models/model04.glb，交件後先核對骨架、手部、動作與比例，再調 js/core/assets.js 狀態、檢驗載入和重試。石破有圖示與巨靈支援，尚無可操作的迷宮編成，未開放新玩法。

## 檢查

- 352 項 Node 測試通過。含原有測試、四關材質、32 個無重複格位、五名迷宮角色 15 種技能、5 種共鳴和 5 種合力的不同幾何、材質隔離與退場。稀疏工作樹以 Git blob ID 比對後補入本機相同的完整素材，於臨時測試樹執行。完整工作樹可在 03_endless_war 跑 `node --test tools/tests/*.test.mjs`。場景及戰鬥數值的部門檢查通過。
- Chromium 軟體 WebGL，390 × 844。四關入口原先未掛貼圖的可見方塊實例數為 1084、354、2030、1493，預覽中皆為 0。抽查 1-1 商店街、1-2 朱厭、2-1 漁市、2-2 相柳，四次快照共 7473 個場景方塊實例，未見漏貼。數量含跨鏡位重複出現的物件。另測 844 × 390 支援五人、桌機 1440 × 900 內嵌 H5 英文低動態月璃，並在同碼頭截取白芷／月璃對照。真機及全路線仍需驗收。
- 舊 tools/qa/slice-smoke.cjs 用桌機主頁等候 iframe 內的 ready 而逾時。臨時改用手機模擬後能到合力技，之後第 175 行查詢已不存在的 .btn.summon 而中止。未變更該測試或復原舊召喚。未宣稱全流程通過。
