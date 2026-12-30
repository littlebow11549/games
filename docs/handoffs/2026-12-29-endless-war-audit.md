# EW-AUDIT.1–5　無盡之戰美術檢視與候選
> 本頁上半部為第一輪封存資料，最新狀態見下方第六輪。

基準 37fd68b0，開發時已同步 ea41a169。20261229audit1 公開[檢視台](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/)與[候選試玩](https://littlebow11549.github.io/games/03_endless_war/?auditScene=1&auditMotion=1&auditArt=1&lang=zh-Hant)。入口三個開關分別控制場景、動作和石破。省略即為既有預設，不修改存檔、玩法、操作或畫幅。無 Tripo 支出。待熊隊長驗收。

## 1　疑圖及實際來源

[疑慮](../../03_endless_war/review/ew-audit/art/catalog.json) 共 30 項，含 12 張石破修訂、其餘 18 筆建議複核與對照。清單共 366 項。主線 162、高清替代 19、鏡界 52、結局與鏡界圖 13、頭像和立繪 40、攻擊靜圖 20、大招與守護獸 20、關卡主圖 13、巨靈登場 6、影片 21。以接觸表初篩後放大複查，影片按 12 個時間點抽查，片頭尾另每秒取樣。以整個檔案為單位，未逐格修片。

先看畢方。一般巨靈戰用 kaiju/move-film.js 的 bifang-big.mp4，灰暗背景、人物置中、青綠展翼。kaiju/move-art.js 的 strikes/bifang-big.webp 是正面火紅全幅攻擊。蓄勢取 cutin_duel_bifang_composition.webp，白首側面和青綠飛羽都較清楚。三者請分開審核。其他高優先為朱厭灰毛與相柳浪潮的影片質感、夔與狍鴞大招主體明度、CG03 狐光與 CG06 霧光。各自有意圖，不自動判退。

## 2　成年石破

[AR-117](../art-requests/2026-12-29_endless-war_consistency.md) 延用 AR-052 C。39 項石破相關、群像或候查素材，12 張原圖與候選並排。改動為礦車救援、通訊、坍方、巴蛇、熔爐簡報、外環機輪、翼獸衝擊、海邊致歉、鏡界固定、水幕拉纜、六人同心、重建歸途。結局 ed4 是獨立插畫，沒有改寫片尾影片。重繪連帶改變了部分背景、姿勢、同框人物與護具細節，臂紋線段和臉部角度仍應逐張確認。原圖可回退。[原始輸出](../../03_endless_war/assets/source/pic/cinematics/ar117-v4/)及[檢驗碼與截圖](../../03_endless_war/assets/records/ar117-v4/)已入庫。

## 3　動作

[動作清單與七組風險](../../03_endless_war/review/ew-audit/motion/README.md)。34 份骨架 GLB、180 個內嵌片段，含近遠版。另按一般、評測、美術模式解析有效動作。六人各 80 次中斷的零時間步姿態跳動消除，五人跑步循環收尾修正。石破震地完整片段最大單步轉角從 117.06° 降到 79.43°，端點不變。旋龜後膝跑步從 112.16° 降到 31.32°。尚待實機複驗連續攻擊、傷害時點、沿牆接地、多頭程序動作及裝備穿插。

## 4　特效

[範圍與缺項](../../03_endless_war/review/ew-audit/fx/README.md)。400 個可分別決策的項目，230 場景與戰鬥 WebGL、116 介面和動畫、36 圖集、18 影片。同一技能可有多層，不等於 400 招。獨立機位與模擬靶位不代表整場戰鬥。帝江兩個未啟用的狀態技只展示跨模式對照。未拆解全部鏡面、模型連動發光和多層合成情境。可匯出 JSON 再匯入或以 CSV 回傳。僅在檢視者本機儲存，無伺服器回傳。案號留在識別碼，不以排序做鍵。

## 5　場景

[材質表與比對](../../03_endless_war/review/ew-audit/scene/README.md)。11 關 122 房，244 張同鏡位圖，建關時 17,185 個地景網格實例合計 1,405 筆材質槽。無獨立底圖 225 筆補投影紋理，含 44 組程序外牆。既有 938 筆增加表面細節，242 筆保留。共用紋理有利預載，各物件沒有各自重畫整套 PBR。排除 756 筆無光照、透明、其他自訂著色與角色材質。需實體手機測試耗電、熱降頻與幀率。

## 驗證

Chromium 桌面及 390 像素視窗，搜尋、篩選、放大、翻頁、備註含引號與換行、重載、匯出及匯入。616 項 Node 測試，593 通過。原分支同環境 610 項、587 通過，23 項失敗名稱完全一致，含既有劇情、決戰、語系、檔案大小、版本與祝福規格。未修改原測試。E53 方法已同步共用技能庫，並補齊既有 E50、E51 在 USAGE 表已引用但索引漏收的兩筆來源。檢視台增修後應重跑 art/build.mjs、fx/build.mjs 和 tools/tests/ew-review.test.mjs。

## 2026-12-29 發布與驗收清單

[4e9095c8](https://github.com/littlebow11549/games/commit/4e9095c814bbee60ddc9b00764758a86cd9abfc9) 的 [部署成功](https://github.com/littlebow11549/games/actions/runs/52437376538)。29 份公開檔與 Git 逐位元比對一致，包括 12 張候選與三份檢視頁入口。互動測試使用本地 Chromium。雲端瀏覽器無法建立連線，未實測部署站點操作。一般遊戲入口不開啟三個候選開關。

[總監分工與基準](../../03_endless_war/PLAN.md) · [E53](https://github.com/littlebow11549/skill-library/blob/6e9085fc89a0b1957d7b67e3b5bf2b77d10122ec/notes/games/handoffs/2026-12-29-auditable-art-review.md)。中央整合分支 release/ew-four，下列為交付檢查點，未以抽樣推論玩家通過。

| 編號 | 已交付 | 待驗收 |
|---|---|---|
| EW-AUDIT.1 插畫 | 清單、疑慮理由、畢方三版本對照、公開頁 | 玩家判讀 |
| EW-AUDIT.2 石破 | 定稿核對、過場盤點、重繪、候選接入 | 玩家驗收連戲與同框人物 |
| EW-AUDIT.3 動作 | 片段表、中斷檢測、修正、比較器 | 整場戰鬥、手機驗收 |
| EW-AUDIT.4 特效 | 目錄、動態播放、評審備註、匯出匯入、公開頁 | 模型與多層效果實機複核、玩家驗收 |
| EW-AUDIT.5 場景 | 逐關檢查、補圖、外牆、同鏡位比較 | 實體手機效能、玩家驗收 |

## 第二輪 · EW-AUDIT.3–5

2026-12-29。無盡之戰總監在 release/ew-four 整合。預設分支 claude/fervent-ride-4h0vjm。遊戲基準 a68240ff，檢視版號 20261229audit2。中央製作 AR-118、物件與入口，場景部 scene、動作部 motion、特效部 fx 各負責下列工作。共用技法 E46、E47、E53，第二輪補記共用庫 99e17ed5。保留第一輪的插畫及石破過場設定。未使用付費生成、調整正式預設、變更戰鬥判定或更換介面尺寸。

[檢視台](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/?v=20261229audit2#fresh) · [整合試玩](https://littlebow11549.github.io/games/03_endless_war/?auditScene=1&auditMotion=1&auditArt=1&lang=zh-Hant)

|工單|進度|以五個檢查點計算|
|---|---|---|
|EW-AUDIT.3 動作|████████░░ 80% 4/5|骨架片段、連續狀態、同指令錄影、接地複查完成，待實機驗收|
|EW-AUDIT.4 特效|████████░░ 80% 4/5|目錄、媒體拆分、播放器、判定存取完成，待逐項評審|
|EW-AUDIT.5 場景|████████░░ 80% 4/5|清單、材質、逐房重拍、高清抽查完成，待手機驗收|

### 動作
[六人前後影片](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/motion/combat.html?id=shipo) · [26 組連招](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/motion/combat.html?mode=rig) · [個別量測及重錄方法](../../03_endless_war/review/ew-audit/motion/phase2.md)

在 1-1 無敵人的月台出口，以每秒 60 步檢查每人 156 步的同一組輸入。六人候選身體頂點在此路線未穿地，觸發步和移動座標一致。石破改善腳尖和翻滾轉拳，單步最大轉角 84.95° 降至 52.69°。月璃調整手腕過渡。白芷快速翻滾仍有較大的垂直起伏。12 支影片採每秒 12 格、無聲、未疊 DOM，局部有前景遮擋。26 組補查以原播放器測試巨靈、變身、敵人及礦工等。保留第一輪單一片段比較。未窮舉實際 AI 交戰、穿裝和碰撞組合。

### 特效
[本輪新增](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/?v=20261229audit2#fresh) · [錄製方法](../../03_endless_war/review/ew-audit/fx/README.md)

保留前 400 項 ID 和既有審核儲存鍵，增加 74 項至 474。包含 59 段新錄無聲影片、10 支原影片、5 項即時模組，涵蓋 11 關 23 房、四獸、角色大招、鏡淵、巨靈戰、介面及 6 個機關情境。新增項目逐項通過 Chromium 播放測試，並未代替玩家勾選通過。換房水跡以進房事件跨過乾道。未逐一錄完每個參數、每段行走或音畫同步。審核結果存在瀏覽器，請用 JSON 移轉，CSV 供閱讀。

### 場景
[122 房](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/scene/#4-1/conveyor) · [材質近看](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/materials/) · [AR-118 原稿及實裝](../art-requests/2026-12-29_endless-war_surfaces.md) · [擷取與驗證](../../03_endless_war/review/ew-audit/scene/README.md)

11 關 122 房，366 張一般對照含第一版、22 張 720 × 1280 高清。盤點 2,169 筆材質槽，含 1,443 筆地景（17,261 個網格實例）。247 筆原未掛底圖補上投影，1,052 筆加強，144 筆沿用。包含後載漁船、列車、透明實體和被替換掉的 21 筆地景備援。其餘 726 筆另列用途，包括指示、氛圍、特效及角色。保留各關原圖並共用六種表面紋理。拾取物進關前預載，另處理巢核切面、盾框、腰帶、投石。城市 568 件為獨立原型。輸送帶第一次高清抽查有顆粒，調低法線和反光後全數重拍。每房的原材質及候選攝影機、光照及繪製次數相同，單一視角不代表所有方向和時間。真機耗電、熱降頻及幀率待測。

### 驗證

全套 Node 623 項，600 過，23 項失敗名稱與本輪前一致。場景清單、高清尺寸、無底圖材質分類、拾取物材質、配件、動作測試及共用部門檢查通過。Chromium 390 像素與桌機測試檢視台，新增與全部兩頁共用評審紀錄。是否設為預設仍待決定。

### 第二輪發布回讀

2026-12-29 已發布 [db44afa3](https://github.com/littlebow11549/games/commit/db44afa352a2150d567dd9d50541a886335eb338)，[Pages 部署成功](https://github.com/littlebow11549/games/actions/runs/52441693891)。回讀本次更新的遊戲程式與檢視介面、清單、圖片及影片共 380 個路徑，均與提交內容逐位元組一致。另外驗證入口、三個子頁、特效清單與遊戲首頁。發布為檢視版，玩家驗收仍保留。原 400 筆特效逐列相同，74 筆新增項目均通過播放測試。

## 第三輪 EW-AUDIT.1、.3、.4｜2026-12-29

規格以最新回覆為準。保留遊戲、試玩原插圖。十張回饋僅畢方大招獲准再試一次，另九張停止。原圖當底，覆蓋鳥身輪廓，見 [AR-119](../art-requests/2026-12-29_endless-war_revision3.md)。不公布私人備註。以 439b1287 為基準，派工見 PLAN.md。檢視版 20261229audit3。

- [原試稿入口（現為石破）](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/?v=20261229audit3#pilot) · [十項特效複審](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/?v=20261229audit3#fixes) · [無聲半速影片](../../03_endless_war/review/ew-audit/revisions/compare.mp4)。原判定保留，複審使用 v3/ 前綴。舊判定與備註衝突時由玩家複核，勿自動改票。
- 衛焰及雷火合體移除火翼，白芷及雷狐合體移除尾巴，海瀾和潮岩技能採兩道捲浪與泡沫。巨靈畢方大小招採手繪火焰，相柳大招採水浪，狍鴞小招改腋眼與爪擊。獨立模組取樣，不等同完整戰鬥。試玩 ?auditReview=3。
- [骨架](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/motion/?bones=1) · [同姿勢與熱圖](../../03_endless_war/review/ew-audit/motion/skin.html)。試玩 ?auditMotion=1。47 份 GLB 排除 13 靜態，34 份骨架、321007 個蒙皮頂點、180 內嵌及 16 外掛片段。原檔篩查 2 優先、9 複查、2 另看實戰，21 未超門檻。權重和正常仍可綁錯部位。石破和旋龜的原始單步峰值不能作為實戰判定。
- 六人 75 條指令、525 時間點，衛焰、月璃、海瀾、石破調整共 3945 個含 UV 拆點的頂點。仍有腋下拉伸、後領折角。四獸近遠景各 82 姿，狍鴞與小型巨獸關節平滑後仍有局部拉伸。燭龍夜轉日 30 幀後閉眼殘留 0.975 → 0。僅複製幾何，不改母模。動作檢視頁的舊動作統計與第二輪影片是歷史證據，新測量見 skin.json、beasts.jsonl。黃紅熱圖是診斷色。
- 驗證在 03_endless_war 執行 python3 tools/audit/rig.py。以本目錄為站根，tools/tests/audit-review3.cjs、audit-rig-browser.cjs、audit-hero-browser.cjs、audit-hero-skin.cjs、beast-skin.cjs、duel-review.cjs 覆蓋 Chrome 播放、輸入紀錄、權重與原檔隔離。audit-comparison-video.cjs 每格步進 1/48 秒，共 720 格，ffmpeg 24 fps 無聲。238 筆回讀一致，10 組雙欄均能渲染，手機尺寸與桌機抽查 6 份骨架。全套 Node 627 項過 604，23 項失敗名單與第二輪相同。尚未驗收實體手機、完整關卡及美術方向。

第三輪 [7baf4d12](https://github.com/littlebow11549/games/commit/7baf4d12869851fb63a95268d934db65432101df) 併入 ac621abe 後 [部署成功](https://github.com/littlebow11549/games/actions/runs/52446098463)，46 個公開檔案回讀一致。[六人實戰比對、12 段原始影片與指令證據](ew-audit-r3/README.md)。共 1872 步，兩組動作切換與座標相同。

## 最新正式版 20261229r31

最新指示停止其他插畫、只動石破，完成後上正式。前節歷史候選狀態由本節取代。保留畢方完整原圖，移除試稿入口。石破透明頭像、5-2 右側臉髮局部合成，對照在 [石破更新](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/?v=20261229r31#pilot)。[十組特效](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/?v=20261229r31#fixes) 與[角色和巨獸](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/motion/skin.html) 的右欄為本輪正式版本。原本標示候選的影片及 PDF 為歷史驗證證據。六主角動作、四人蒙皮、燭龍與四獸控制器預設啟用，其他人物及場景仍沿用舊設定。?auditReview=0 或 ?auditMotion=0 供追溯，正式版不需參數。沒有改動戰鬥傷害、介面尺寸或付費服務。交付後仍需確認實體裝置效能、關節殘留拉伸。627 項 604 過，23 項舊失敗名單相同，檢視台重測 238 筆均保留。

[正式遊戲](https://littlebow11549.github.io/games/03_endless_war/?v=20261229r31&lang=zh-Hant) 已於 aa0e5278 更新，合併至 e28668ff 後 [GitHub Pages 部署成功](https://github.com/littlebow11549/games/actions/runs/52447795398)。公開入口顯示 20261229r31，23 個檔案回讀逐位元組相同，含 22 筆本次網頁與資源及畢方原版對照。[石破比對](ew-audit-r3/EW-Shipo-Release.png) · [關節複查](ew-audit-r3/EW-Rig-Release.pdf)。

## 第四輪 EW-AUDIT.3.4 骨架拉伸複驗

20261229r32 新增 [檢視頁](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/motion/rig4/) 和 [試玩](https://littlebow11549.github.io/games/03_endless_war/?rig4=1&lang=zh-Hant)。基準 511eb0ed，無參數維持 r31 行為。六位主角、兩種巨獸各兩級細節、其餘十一份共 21/34 份模型資料有修正。未改插畫、GLB 或戰鬥規則。詳見 [影片、量測及重現步驟](ew-audit-r4/README.md)。

## 第五輪 EW-AUDIT.3.5 正式版 20261229r33

熊隊長授權修好直接上正式，禁止修改插畫。承接 d8e160b8。無參數使用修正，第四輪的 rig4=1 同樣進入最新版，rig4=0 只供對照 r31。前節兩支錄影是第四輪史料。未修改資產、戰鬥數據或介面。可從[正式入口](https://littlebow11549.github.io/games/03_endless_war/?v=20261229r33&lang=zh-Hant)與[本次複驗](ew-audit-r5/README.md)查核。

## 第六輪 EW-AUDIT.3.6 角色材質與過場對照

20261229r34 從 8dc95f0c 接續。技術美術已實裝，獨立驗收 others4。僅在 [光影試玩](https://littlebow11549.github.io/games/03_endless_war/?look=film&lang=zh-Hant) 啟用，原入口維持第五輪外觀及關節修正。附[實機近拍與戰鬥鏡頭](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/motion/film/)和[測試、成本與限制](ew-audit-r6/README.md)。無新增付費或插畫修改。

## 貼到新對話

接手 littlebow11549/games 預設 claude/fervent-ride-4h0vjm 無盡之戰 EW-AUDIT.3.6。先 fetch、讀 AGENTS.md、game-library/README.md、本交接末節與 ew-audit-r6/README.md。20261229r34 角色分階光影只開放 look=film，待熊隊長看過後再決定預設。保留 r33 骨架與操作、插畫和 UI，不得重生或扣點。實體手機效能與獵獸精英原始低面數仍待評估。

## EW-AUDIT.3.7

中央統籌與總監交由技術美術、動作及品質部門收件。Codex 在 release/ew-four 整理兩段影片，承接 8ac4a9d8。查閱 M20、E42、VIS-01 與 [E53 戰鬥流暢度](https://github.com/littlebow11549/skill-library/blob/799646c39be2998bb8b7c47d2b14e72d095a86ef/notes/games/handoffs/2026-12-29-auditable-art-review.md)，本次採同鏡位和原速比對方法。影片均已抽樣檢視。未取得公開轉載許可，兩項收件只存檔名、規格、時段和觀察，無原片及雜湊。未改遊戲與插畫，未授權更換模型、玩法或正式預設。

- [M24 最終畫面](../../game-library/records/ew-battle-light-v1/record.json)　5.5–6.5 秒，冷色劍光快速回旋，暖光照出路面細節。以現有 1-1 衛焰戰鬥視角為基線，原場景地磚明暗較均一。r34 的角色光影對照未涵蓋多人交戰與全介面，下一次要看原場景材質、受光層次和技能經過人物時的辨識度。保留既有場景與角色設計。
- [M25 流暢度](../../game-library/records/ew-battle-motion-v1/record.json)　32.85–33.75 秒看移動時攻擊朝向與落腳，36.4–38.15 秒看首領爆炸前後的角色、鏡頭與餘彈。對應本作側移轉向、連攻接閃避再出手、首領範圍技疊加。沿用可取消動作的既有規則。只取動態品質，不引進射擊玩法。
- 複驗待辦　實體手機同路線、同畫質、保留 HUD 錄原速連續操作，分冷啟首次施放和同場重播，目標為 60 Hz 下幀間隔接近 16.7 ms。附裝置、瀏覽器、P95、P99、超過 33.3 ms 的次數及卡頓時間點。對照 js/core/game.js 的 hitstop、slow、cutActive 和 js/ui/presentation.js 的 impact。命中停頓會令戰鬥時間暫停，鏡頭仍可更新，需逐段比對停頓是否破壞銜接。尚未判定瓶頸，實機效能和獨立 QA 待驗。

## 貼到新對話

接手 littlebow11549/games 預設 claude/fervent-ride-4h0vjm 的無盡之戰 EW-AUDIT.3.7，先 fetch 並讀 AGENTS.md、game-library/README.md、本交接末節和 E53。M24 看畫面，M25 看流暢度，從 r33 預設與 r34 的 look=film 對照，優先測手機原速走位、閃避接攻擊與首領密集戰。未驗收，不動插畫、介面、遊戲規則及正式預設，不扣點。

## EW-AUDIT.3.8

[總監開工單與採樣資料](ew-audit-r8/README.md)承接 1f16e462。ew_director 規劃、Codex 準備，ew38_qa 獨立核對 1-1 波次和同場上限、1-2 首領房及紀錄限制。M24、M25 依共用技能庫 E53 的 f455a2b3 分列驗收。r34 兩種外觀已在雲端採到連拳，僅驗證工具。下一步取手機原速實測，現有遊戲、插畫和正式設定均未更動。

## 貼到新對話

接手 littlebow11549/games 預設 claude/fervent-ride-4h0vjm 的無盡之戰 EW-AUDIT.3.8A。先 fetch 並讀 AGENTS.md、game-library/README.md、本交接與 ew-audit-r8/README.md，再量 1-1、1-2 雙外觀。未驗收手機，不改正式預設、插畫、介面與戰鬥規則，不扣點。

## EW-AUDIT.3.8 A–C r35

[兩關戰鬥試玩、重播與實測資料](ew-audit-r9/README.md)。衛焰反向閃避、迴踢、拳光及朱厭危險區先做在雙開關試玩。先前的手機基準測試仍待實體裝置。未動插畫、正式外觀與戰鬥規則。

## EW-AUDIT.3.8D r36

[其餘九關實戰、六人動作及逐幀資料](ew-audit-r10/README.md)。雙開關試玩，保留插畫與正式預設。手機效能待測。

## 貼到新對話


接手無盡之戰 EW-AUDIT.3.8D。先 fetch 預設分支，讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md 及 docs/handoffs/ew-audit-r10/README.md。用雙開關試玩與預設比較，優先在真機驗證 3-2 和六人急轉。保留插畫與正式預設，不加水花、物理或配音，不扣點。

## EW-AUDIT.3.9 r37

[模型與貼圖盤點、六人影片、十一關及原版鏡片比對](ew-audit-r11/README.md)。精細版保留雙開關。AR-061 原始薄鏡片造型不變，倒影待核對。

## 貼到新對話

接手 EW-AUDIT.3.9。先 fetch 預設分支並讀共用庫和 ew-audit-r11，核對世界碎片原稿、檢視台回饋和手機效能，保留插畫及正式預設。
