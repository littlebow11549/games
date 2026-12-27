# AR-107｜第一版可玩 3D 場景預覽接入（2026-12-27）

狀態：第一批三關已接成 opt-in WebGL 候選，尚未達目標原稿美術完成度；不是正式版。熊隊長委託 GPT 直接接替 Claude。第 2 批 15 件仍待認可；不做新 3D 高模、音訊或付費生成，0 點。

## 使用入口（dev=all 既有評測獨立存檔）
- [3-2 雷神塔頂](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=3-2&terrain=new&scene=ar107&vista=summit&lang=zh-Hant)
- [4-1 露天礦坑](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=4-1&terrain=new&scene=ar107&vista=pit&lang=zh-Hant)
- [4-2 大坩堝](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=4-2&terrain=new&scene=ar107&vista=boss&lang=zh-Hant)
- 可附 &gui=ar079 同時看新 GUI。移除 scene=ar107 即回既有場景。正式入口與正式存檔不變。僅正確 dev=all+scene+stage/vista 配對增加評測捷徑：3-2 使用既有 teleport 後放在故事觸發線南側 z20.3（走北仍正常觸發故事）；4-1 使用正常 teleport；4-2 使用既有 jumpToBoss({review:true}) 評測功能，首領戰及危險區不改。dev=all 使用隔離存檔，不作正式進度。

## 設計調用／交件
中央／總監交美術、動效、工程與 QA；先讀 AGENTS、game-library README、VIS-01 scene-review、共用技能 Games 查表及 threejs-materials-lighting、AR-107 第一批三張目標圖和錨點。採 E44/E45/E46 的同鏡位證據流程與材質／燈光方法。Three.js 現有幾何、shader 與既有 clock，不用生成模型、不把概念圖當背景板。Chrome/Playwright 實測，Git APHASEN。

| 關卡 | 真實渲染已接入 | 仍低於概念原稿 |
|---|---|---|
| 3-2 | 紫藍動態雲、房間外遠景鼓塔棧橋、銅褐鼓面、原石板細節。遠景只在 summit 出現。 | 高品質銅雕、遠景複雜柱飾、雲體積與青光仍不足。 |
| 4-1 | 原岩壁分層投影、鏽蝕材質、礦石裂隙紫色、原熔岩燈與探照光在原地減弱。 | 山谷遠景、斷層大岩與機械依舊簡模；須後續批准並製作。 |
| 4-2 | 原 24 段頂盤同尺寸動態熔融材質、原鑄鐵饕餮紋與管路熱流；地板壓暗保留熔岩邊界。 | 坩堝真正高模鑄痕、立體浮雕、管口精密構造不足。不得照概念圖殘餘位置偏差改幾何。 |

未碰關卡資料、正式碰撞、戰鬥、特效、音訊、模型原件與 EW-TEX-01 地面貼圖；只在原材質加細節、光照、微小凹凸與遠景裝飾。所有玩家地板、柱、機具、管口、熔岩界線原位。遠景不新增可走／阻擋物。減少動態用既有時間凍結。

## 實際 Chrome QA
9 對共 18 張真實 WebGL 取景；390×693、320×568、1280×720，固定 seed、dev-only 同鏡位，僅攔截候選 JS 和略過全章 preload 清單，本場資產正常載入。9/9 鏡頭矩陣、主角座標、deck mesh 座標/尺度、room/wall/edge 資料逐值全等，0 JS/HTTP 錯誤。3 關時間推進影像均改變。3-2 draws 20→24、三角面 51,921→64,953；4-1 draws 36→36、54,603 不變；4-2 draws 27→28、47,647 不變。軟體 GPU 不代表手機 FPS。

[比較板 V2](../art-requests/refs/endless-war-3-4/ar107-runtime-preview/AR107_runtime_comparison_390_v2.png)｜[實際取景 QA](../art-requests/refs/endless-war-3-4/ar107-runtime-preview/AR107_runtime_qa.json)。左中是同鏡位原版／候選，右是不同取景的目標原稿，只比較質感。

三關原 fx.telegraph(circle,r=1.8) 測試注入成功載入 fx_telegraph_circle 原圖、對比底與輪廓，紅預警清楚，僅取景用並不更改遊戲。第一輪隔離房間實際 D 鍵移動 1.3／1.7／1.3 單位（phase=combat），第二輪直接 URL 3/3 均直接到正確 target、實際 D 鍵移動 1.0／1.5／1.3 單位，0 錯誤。[紅圈及移動記錄](../art-requests/refs/endless-war-3-4/ar107-runtime-preview/AR107_runtime_interaction_390.json)｜[直接入口 QA](../art-requests/refs/endless-war-3-4/ar107-runtime-preview/AR107_direct_entry_390.json)。不是全關通關或實體手機、長時間效能、所有戰鬥危險邊界驗證。

## 貼到新對話
先 fetch 合併 littlebow11549/games claude/fervent-ride-4h0vjm，不可 force push。AR-107 已接真 3D 候選 scene=ar107+terrain=new，讀本交接與 QA，請熊隊長先檢視代表樣。不直接改正式版。目標高品質仍需後續銅雕、遠景、斷岩、採掘設備、坩堝真材質與高模。原碰撞、鏡頭、地板圖與管口位置不得變。第二批 15 件等待認可，音訊排後，未授權不得扣點。
