# 2026-12-03 勇氣超人｜全場景升級（進行中）

## 需求（使用者原話）
- 「把所有的場景都做一次提示詞優化。發設計需求給gpt，然後我會請他回傳圖片到資料夾 並做交接文件。做一次全場景的升級」
- 「新場景可以，等全部做完後一次替換」

## 規格
- 給 GPT 的需求與 15 關提示詞：`02_brave_guy/assets/records/brave_guy_record57_scene_upgrade_brief.md`（依 `docs/references/2026-12-02-ai-game-art-4-steps.md`：每關鎖三色比例、材質、禁用色、主光源；共用提示詞要求整個關卡範圍入鏡、中央淨空、出口在上方、無文字無角色）。
- 回傳位置：`02_brave_guy/assets/source/pic/scene/`（檔名規則見同資料夾 README）。

## 已實作
- 1-0 參考圖（使用者以 GPT 產出並認可）存為 `brave_guy_scene01_1-0_dorm_concept.webp`。
- 1-0 3D 預覽第五版（`?scene=claude`，commit 11026f0）：關卡範圍擴大為 11×11 方正房間。

## 未完成
- 02–16 概念圖已交付，待使用者逐關驗收。尚未製作這 15 關的 3D 預覽。
- 每張收到後：檢查→對話中展示→使用者認可→3D 預覽→逐關驗收。
- 全部 16 關驗收後才一次替換正式場景；在此之前正式版一律不動。
- 尚未決定其他關卡是否擴大範圍；需逐關列出碰撞與出生點影響。

## 發布狀態
- 只在分支 `claude/sleepy-euler-4tka6l`；正式站未變。


## 02–16 概念圖交付

- 參考已認可的 1-0 宿舍原圖，依各關三色主次、材質、禁用色與主光源出圖。場景家具／地標靠邊，中央留走位區，出口或關卡焦點在上方；以接觸陰影和冷暖光區分空間。
- 15 張均為原生 941×1672 PNG（接近 9:16，低於建議的 1080×1920；未插值放大）。整批以手機比例縮覽核對構圖與空間辨識度，抽查時鐘、螢幕及留言牆，未見可辨識文字、角色、UI 或浮水印。另比對 15 張複製前後 SHA-256 一致。
- 已於主對話分三組逐關展示；全數待驗收。此批僅為 3D 製作參考，無程式、碰撞、出生點或正式場景變更。驗收後才做 `?scene=claude` 3D；16 關全通過才切換正式預設，保留舊場景對照。

| 編號 | 關卡 | PNG 原稿 | SHA-256 |
|---|---|---|---|
| 02 | 1-1 | [brave_guy_scene02_1-1_corridor_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene02_1-1_corridor_concept.png) | `67544a18dd7fb1071b46c51943902e16b10543f7a121d467704427e0f29c8f6f` |
| 03 | 1-2 | [brave_guy_scene03_1-2_court_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene03_1-2_court_concept.png) | `a55edf3d2f6517cbf5bd2bcc198773f132b2d78a09db7885666760cffa50f1b7` |
| 04 | 1-3 | [brave_guy_scene04_1-3_discipline_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene04_1-3_discipline_concept.png) | `231242f3a021108587dfddd189257230a52c2b27dcd8cb437d78bf530aabf22a` |
| 05 | 1-4 | [brave_guy_scene05_1-4_gate_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene05_1-4_gate_concept.png) | `b69d3718b18bd396269eeea3abb8a99df776691222a7e82024a120e67a77f8ff` |
| 06 | 2-1 | [brave_guy_scene06_2-1_forest_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene06_2-1_forest_concept.png) | `aaf49f0922a4c2a764207aca77e6d7fd38965328cba6af0bf05cfc4cdc6af3f9` |
| 07 | 2-2 | [brave_guy_scene07_2-2_village_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene07_2-2_village_concept.png) | `e52fce241a04deec06e89a5953e652c5abf4d2a113430716f8c638bfd38c0282` |
| 08 | 3-0 | [brave_guy_scene08_3-0_desk_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene08_3-0_desk_concept.png) | `a242943c688accb91809c9f3cd97c704cc404c13c055da8da0ea838aac5ae47f` |
| 09 | 3-1 | [brave_guy_scene09_3-1_lobby_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene09_3-1_lobby_concept.png) | `858d2de98ca37001283fd7306b31f55311566437af62ea99e126276c8afc33be` |
| 10 | 3-2 | [brave_guy_scene10_3-2_openoffice_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene10_3-2_openoffice_concept.png) | `d33a155e7b9667df1d845f5de643e271c76983d990c473d9a23693d727c23f69` |
| 11 | 3-3 | [brave_guy_scene11_3-3_meeting_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene11_3-3_meeting_concept.png) | `68e58785e5f77342d4cf9ea95f2ace9c5c7e6624eb1e78b7b859319ee7f6cf16` |
| 12 | 3-4 | [brave_guy_scene12_3-4_callcenter_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene12_3-4_callcenter_concept.png) | `45ecd4a8c55600120ffc8e38c84066880734fbdfef9db8b24801b0a0dd983df7` |
| 13 | 3-5 | [brave_guy_scene13_3-5_bossroom_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene13_3-5_bossroom_concept.png) | `95def4a16823c539253b006da1b706784703e1711d493337bda3d72b6d725144` |
| 14 | 3-6 | [brave_guy_scene14_3-6_finance_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene14_3-6_finance_concept.png) | `9a4eae80ae948c0f7647b302b040a724b3f083cd1025a031f88a89ecf60a7632` |
| 15 | 3-7 | [brave_guy_scene15_3-7_crossdept_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene15_3-7_crossdept_concept.png) | `bed548eefc44e6b2478364e2b98881456d79a10a11ee1460272a5472b7bc3f50` |
| 16 | 4-1 | [brave_guy_scene16_4-1_core_concept.png](../../02_brave_guy/assets/source/pic/scene/brave_guy_scene16_4-1_core_concept.png) | `625b84ee1dbb484b34e96f4daefc8dde924f9a2720751bb545e22383b3e75d4d` |

## Claude 檢查（2026-12-03，依 record57 規格）
- 數量與檔名：02–16 共 15 張齊全，檔名符合規則；全部 941×1672（比例 9:16 正確，低於規格 1080×1920，GPT 已說明未放大）。
- 共用要求：15 張皆與 1-0 同系列（八角形圍牆、圓潤手繪、道具在邊角）；中央地板淨空；出口在上方正中；無角色、無浮水印。抽查計分板、獎狀牆、留言牆、大餅畫框等易出字處，皆無可讀文字。
- 待使用者判斷的 3 處：
  1. 07｜2-2 夜村：火盆火焰是亮洋紅紫，接近禁用的「熒光紫」（需求是暗梅色火焰）。
  2. 16｜4-1 終章：主焦點是紫色閃電，需求是「暖白金色裂縫光」作為唯一焦點。
  3. 05｜1-4 校門：天空與地面偏粉紫，暖色焦點有做到，但整體紫色比例偏高。
- 其餘 12 張符合需求的場景內容、三色比例與冷暖光。
- 狀態：檢查完成，待使用者逐張驗收；未開始 3D、正式場景未動。

## 3D 預覽第一版（2026-12-03，使用者「全部通過，開始做3D」）
- 新增 `02_brave_guy/js/stage-art/concept-stages.js`：15 關共用的概念場景引擎（八角形大房間 11×11，48 格可走，出口在上方正中；地板 7 種、牆與柱頭、北牆焦點 13 種、約 45 種邊緣道具、接觸陰影、牆腳暗部、出口暖色光池與點光源、星空），每關以設定檔描述，配色、材質與焦點取自各關概念圖。
- `main.js`：`?scene=claude` 時 1-1～4-1 改用此引擎與其碰撞格（含 1-1 原本的校園迷宮與迷宮雷達）；1-0 仍用專屬第五版。未帶參數時所有正式場景不變。
- 依使用者指示，16 關全部驗收前不替換正式場景。
- 已知限制：邊緣道具在直式鏡頭中只在主角靠牆時入鏡；道具為程式幾何，細節少於概念圖；各關的怪物出生點改由新碰撞格決定，未逐關試玩平衡。

## 第二版：迷宮與物件（2026-12-03，使用者「接著優化場景物件，另外我希望地圖都要有一點迷宮設計」）
- 15 關改用 13×13 輕迷宮（`CONCEPT_LAYOUTS`：環形 ring、柱陣 pillars、綠籬 hedges，左右對稱），可走 59～67 格（原 11×11 為 48 格、正式版 1-0 約 25 格）；新增 `tools/concept-layouts.test.mjs` 檢查每格可達、含出生點／出口／Boss 點。
- 內部牆塊畫成各關主題島（綠籬、看台、樹盆、岩石菇、木箱燈籠、隔板座位、檔案櫃、柱燈、水晶碎片）。
- 北牆立面（窗、壁燈、旗幟、屋瓦、藤蔓）與開場即入鏡的北側兩角地標擴及地圖二～終章；地板層加光斑、落葉／花瓣、紅地毯、裂縫光。道具與地板層座標依格子大小等比放大，落在牆塊上的道具自動略過。
- 1-0 仍是專屬宿舍版（未加迷宮），待使用者決定。
- 已知：迷宮改變怪物流動與出生位置，未逐關試玩平衡。

## 新場景改為正式預設（2026-12-03）
- 使用者原話：「先把新地圖版本上正式」。`main.js` 的 `SCENE_VARIANT` 預設為 `claude`，只有 `?scene=old` 才回舊場景；快取鍵 `20261203newdefault`。
- 已驗證：本機 390×844 直式、不帶 scene 參數進 1-1 為新迷宮地圖；`?scene=old` 為舊地圖；81 項測試通過。
- 未完成：各關場景物件持續優化、逐關驗收。

## 改回舊地圖（2026-12-03）
- 使用者原話：「幫我把地圖改回修改前版本吧」。`SCENE_VARIANT` 恢復為只讀網址參數：預設舊地圖，`?scene=claude` 才是新場景（程式與檔案保留）；快取鍵 `20261203oldmaps`。
- 已驗證：本機直式不帶參數進 1-1 為舊地圖；81 項測試通過。

## 方案 A：1-1 手繪地圖接入（2026-12-03）
- 素材：AR-002 第三版（A／B／C 用第一版試稿，D1／D2 新畫，15 張水／植物／燈光遮罩，第二版飄落物圖集）。
- 烘焙：`tools/build_painted_map.py` 把 5 張拼成整關（D1／D2 接縫羽化、左下空角與外圍用 D1 花圃圖補），依地板顏色自動算碰撞格（CELL 1.4，另以 EXCLUDE 排除牆面），輸出 `assets/runtime/stage-art/painted_1-1.{webp,json}`、`_mask.png`、`_fx.webp`。
- 遊戲：`js/stage-art/painted-map.js`，`?scene=painted` 時 1-1 使用；地面沿 z 拉長 1.39 抵銷鏡頭俯角。動態：植物隨風擺動與陣風波、水面光紋與瀑布流動、燈光呼吸、花瓣／樹葉飄落與落地、陣風時的風痕；減少動態偏好時降低。
- 引擎：`makeStoryMaze` 可傳格子大小；`maze.arenaRadius`、`maze.startAtSpawn` 讓大地圖不被半徑 26 的圓形限制，主角從 S 出生。`__dev.warp('start'|'exit'|'boss'|x,z)` 供截圖。
- 已驗證：本機手機直式 390×844，A 出生、C 大門、D2 側廊、B 置物櫃四處截圖；連續 40 張動態影格；82 項測試通過。
- 未完成：D1／D2 接縫牆面有錯位；外圍花圃為重複圖；怪物在窄走道的平衡未試玩；陰影只在原點附近；只在分支，正式站未上。

## 1-1 手繪地圖：逐房過關（2026-12-03）
- 使用者原話：「每一批怪出來時。地圖要先擋著。可能是一個紅色過不去的光 先打完怪才能走到下一張地圖」。
- 第 1 波在 A、第 2 波在 B、狂潮與魔王在 C。門口紅色光牆（A→B、B→C、B→側廊）人和怪都過不去；該房的怪清完光牆淡出並跳「通道開啟！」。下一波要走進該房間才開始，怪只生在當前房間。「跳到魔王」會把主角送到 C。
- 資料：`painted_1-1.json` 的 rooms／waveRooms／gates（由 build_painted_map.py 產生）；程式：painted-map.js `progress`，main.js 的 clampArena、出怪篩選、波次條件。
- 已驗證（本機直式）：A 波次中走向北門被擋在光牆前；清怪後可進 B，進 B 後第 2 波開始；B 北門在第 2 波時被擋。光牆截圖為紅色。
- 未驗證：正式站實機手感；側廊門與 C 西門的實際遊玩。

## 光牆透視與效能（2026-12-03）
- 使用者原話：「你的光牆也要有一點透視。才符合場景吧」「效能上會lag蠻嚴重。想辦法優化看看」。
- 光牆：改成立體結構（前後兩片光幕、兩側光柱、頂框、地面紅光），高度 2.4 對齊手繪牆高；打開時沉入地面淡出。
- 效能主因：手繪地圖的碰撞格 1.4（725 格）讓 story-maze-engine 每次視線判斷都掃全部牆段，怪物尋路與流場重建隨怪數暴增。
  - lineClear 改成沿線段逐格檢查附近牆段；大半徑 blocked 改查附近格；nearestWalkable 先查附近格、必要時才全掃（結果與原本逐一比對 9000 次查詢完全一致）。
  - 流場 Dijkstra 改用二元堆積（結果相同）。
  - 只對細格子地圖（CELL<3）：流場視線種子與尋路候選限制在 9 單位內、流場每半格重建。舊關卡（CELL 4.6）行為不變。
  - Node 實測（400 次尋路含 40 次流場重建）：手繪地圖 562ms → 60ms；查詢 73ms → 44ms。
  - 著色器：遮罩為 0 的地板像素跳過所有動態計算；貼圖非等向過濾 8 → 4。
- 未驗證：實機手機幀率（容器只有軟體算圖，不能當效能證據）。

## 光牆改回白光＋透視＋螢光閃動（2026-12-03）
- 使用者原話：「我覺得原本的白色光牆比較好。但還是一樣。要有透視更符合場景 然後光牆要跟爆氣一樣要有一點螢光閃動的效果」。
- 實作：白色加法混色光牆；三層光幕（前中後間距 0.22）＋兩側白光柱＋細頂框＋地面白光，高 2.4 對齊手繪牆。
  光幕著色器：上升的火舌雜訊、細光條、上飄火花；整體套螢光閃爍（快速微閃＋偶發短暫暗閃）。打開時沉入地面淡出。
- 驗證：本機 swiftshader 截圖 A、B 兩道門（立體框與火舌紋路可見）；門擋與通過邏輯不變（z≈19.45 被擋、清怪後通過、B 北門擋住）；測試 82 項全過。
- 未驗證：實機手機觀感與閃爍強度；待使用者驗收。
- 追加（使用者原話「透視要做」並附紅線標示）：光牆改為上窄下寬的梯形，頂端約縮 18%，向房間中心傾斜，對齊手繪門柱透視線（每頂點最多偏移 0.7）。本機截圖 A、B 門已確認；側門（B 西門）未截圖確認。

## 1-0 手繪地圖接入（AR-003，2026-12-03）
- 使用者：光牆「可以接受」，指示「接手做後續」。
- 程式：`build_painted_map.py` 改成每關一份設定（STAGES），`python3 tools/build_painted_map.py [關卡…] [--preview 前綴]`；1-1 重建輸出與改前 JSON 完全一致，webp 位元相同。`painted-map.js` 改為依關卡載入 `painted_{id}.*`，`fx`／`outside` 可在 JSON 指定（1-0 沿用 1-1 花瓣圖集、外圍星空紫）。main.js 傳入 `id`。
- 1-0 版面：B 交誼廳在上、A 臥室在下（1254×2508），waveRooms A、B，無 Boss；A 北口一道光牆。
- 驗證：本機 `?scene=painted&dev=all` 進 1-0：起點在 A、光牆擋在 z≈1.0、清第 1 波後通過、進 B 開第 2 波、清完進結算畫面；console 無錯誤（僅 swiftshader 驅動效能訊息）。測試 83 項全過（手繪碰撞測試涵蓋 1-0、1-1）。
- 未驗證：實機手機；怪物在 S 形走道的平衡；B 門口亮縫與壁燈未進光遮罩（不閃）。
- 預覽已在對話展示，待使用者驗收；預設地圖仍是舊版。
- 修正（使用者回報「紅框走不過去」：1-1 B 房左側置物櫃與樹籬之間的走道）：該走道在陰影中，顏色偵測只抓到一格寬，碰撞擠不過。builder 對 B 左右兩條走道加強制可走框，各對齊成兩整格。本機實走左道 z 11→-7、右道 11→-8.6 均通過。

## 俊熊改為走到死路才出現（2026-12-03）
- 使用者原話：「俊雄的設計要改成走到死路會出現」。
- 新模組 `js/dead-ends.js`：把迷宮格合併成約 4.2 單位的走廊格，反覆剪掉只有一個出口的格子；剪得掉的是死路分支（房間角落、環線不算）。每條死路的盡頭兩格是觸發區，每條只觸發一次，仍受每關次數上限。
- 有死路的地圖：走進死路盡頭，俊熊在盡頭跳出（玩家已站在盡頭時改在正前方 2.6）；不再計時出現。沒有死路的地圖（或隨機迷宮）保留原本計時出現。
- 目前死路數（正式預設地圖）：1-0：3、1-2：2、1-4：3、2-1：2；1-3、2-2、3-0～3-7、4-1 都是 0，所以這些關仍是計時出現。手繪 1-0：1、1-1：2。
- 驗證：本機預設地圖 1-2：靜止不出現；走到死路盡頭時出現在盡頭，該死路標記已用。1-3：沒有死路，走計時路徑（當時場上 64 隻怪超過原本人群上限 24，所以未觸發，屬原有規則）。測試 83 項全過。
- 待使用者決定：沒有死路的關卡要保留計時出現，還是改地圖加死路。
- 同時發出 AR-019（手繪地圖接縫修改）；AR-004～018 的檢查結論見該需求單。
- 使用者決定（原話「因為到後期也很難死。俊雄的功能性會弱化很多。所以走到死路再觸發就好。也比較符合他的角色設定」）：拿掉計時出現與人群上限，俊熊只在走到死路時出現；沒有死路的地圖不出現（`__dev.ambush()` 仍可強制測試）。本機驗證 1-2 走到死路出現、1-3 不出現。
- 影響：正式預設舊地圖中 1-3、2-2、3-0～3-7、4-1 目前沒有俊熊；手繪地圖 1-2、1-3、2-1、3-1、3-4、3-6、3-7 的需求都有死路，接入後就會出現。
