# 無盡之戰　EW-TEX-ALL　11 關與燭龍

2026-12-26，遊戲版本 20261226u6。採用 E45、E46、S05 與三維材質技能。中央 Codex 及 terrain_director 規劃，game-scene 分支 ew-district 負責前四關，中央在 release/ew-terrain 負責後七關及串接，game-character 分支 ew-dragon 由 dragon_check 負責燭龍，game-qa 由 terrain_qa 獨立驗證。總監核可評測，待玩家驗收。涉及隱藏章節，限驗收用途。

## 入口與範圍

[正式版](https://littlebow11549.github.io/games/03_endless_war/) · [全關評測](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&terrain=studio) · [影廊](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&stage=5-1&show=skills&terrain=studio&vista=night) · [燭龍戰](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&stage=5-2&show=skills&terrain=studio&vista=boss) · [燭龍實戰對照](../../game-library/records/scene-match-dragon/asset.png) · [全關對照](../../03_endless_war/assets/review/terrain-studio/overview.jpg)

只加 terrain=studio。仍可選 terrain=art、terrain=new，清除參數重載可回正式預設。未改介面、尺寸、戰鬥判定、音樂與存檔。製作範圍是 levels 的 11 個可操作 3D 迷宮，沒有重畫劇情 CG、世界地圖及巨靈決戰舞台。

- 第 1、2 區共 44 間，前版沿用既有圖。studio-district.js 在天窗、渦輪、港灣及水殿分別加入投影、鑲嵌及水光。每關一張 512 像素方圖、一批實例，保留原本標記。
- 第 3 區 21 間。studio-light.js 和 storm-surfaces.js 加入隨視角變化的積水高光、鼓面與雲海。沿用已歸檔的 E46 原始圖集，新增第 3 區的天幕預載。
- 第 4 區 22 間。以岩縫、受熱邊緣及反射區別片岩與鍛造板，複看後收弱中心亮紋。
- 第 5 區 23 間。kunlun-finish.js 調整玉材質、嵌角、水晶裂面、光橋與影廊月光。第 6 區 12 間重用鏡淵底圖做視角反光，並非即時平面反射。
- [燭龍候選](../../03_endless_war/js/world/zhulong-studio.js) 採 Three.js 程式塑形，7 個網格、26,016 個三角面。進 5-2 建關時先造好，出場掛入既有首領。眼、頸與頭跟隨舊戰鬥時序，無新 GLB、骨架及專屬動作，無付費生成。AR-103 正式美術與其他待辦仍獨立審核。

## 驗證與差距

原稿只對應 [AR-103](../art-requests/2026-12-26_endless-war_5-1-5-2.md) 的中樞、影廊和祭壇。原圖和遊戲構圖有差異。中樞金屬細節、水晶內折射、影廊月光及主角投影仍有差距。雷塔的鼓面、礦坑的物件層次、燭龍頭頸比例與鬃毛動態仍可加強。未宣稱整體已達原稿水準。

比對清單由每關 dungeon.json 產生。各關依序 9、12、12、11、11、10、11、11、12、11、12 房，另 5 個晝夜變化。三個模式各自新頁載入，固定鏡頭、角色座標、時相與種子，停表隱藏介面後由 WebGL 直接擷取 390 × 693。開發取景略過全遊戲背景下載，保留各關的實際載圖。列車停靠先取道岔，雷塔切換所在樓層。獨立腳本核對 PNG 解碼、同鏡矩陣與重複畫面，差異不等同品質達標。另以 390 × 844 Chromium 行動模擬實拍 5-2，保留預載、Service Worker 和戰鬥介面，兩次動作相位略有差異。未驗實體手機 GPU 或長時間遊玩。

[測試](../../03_endless_war/tools/tests/studio.test.mjs) 加入開關隔離、雲圖釋放、首領四姿態和網格索引。20 項相關測試通過。全部 574 項中 551 通過，23 項失敗名稱同前版。未把舊失敗當成通過。[共用技能庫](https://github.com/littlebow11549/skill-library/commit/efbb320b89a98eb021ce834fb64129a9046f37e1) 已同步 E46 逐房取景及模型複核方式。

## 貼到新對話

接手 littlebow11549/games 預設分支的 EW-TEX-ALL。先讀 LIB-01、最新交接、AGENTS.md、共用技能庫 E45 與 E46。版本 20261226u6 的 terrain=studio 是 11 關及燭龍評測，請核對 122 房對照、玩家意見與實體手機表現，保留正式預設、UI 及鏡頭。
