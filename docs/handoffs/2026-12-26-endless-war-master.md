# 無盡之戰　EW-MASTER　全場景與燭龍動作

2026-12-26　20261226u7　候選評測，待玩家確認。中央 Codex 負責整合與發布。terrain_director 統籌場景，storm 負責第三、四區，中央製作崑崙，dragon_check 負責燭龍，terrain_qa 獨立複核。開發分支 release/ew-terrain，整合至 GitHub 預設分支 claude/fervent-ride-4h0vjm。

[全關評測](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&terrain=master) · [燭龍戰](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&stage=5-2&show=skills&terrain=master&vista=boss) · [上一版](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&terrain=studio) · [正式預設](https://littlebow11549.github.io/games/03_endless_war/)

[全關總覽](../../03_endless_war/assets/review/terrain-master/overview.jpg) · [崑崙三組原稿](../../03_endless_war/assets/review/terrain-master/targets.jpg) · [燭龍設定與實戰](../../03_endless_war/assets/review/terrain-master/dragon.jpg) · [動作影片](../../game-library/records/scene-motion-master/asset.mp4) · [驗證](../../03_endless_war/assets/review/terrain-master/verification.txt)

## EW-MASTER.1　遊戲場景

- 11 關 122 間可操作的 3D 房間皆接入 master。5 個額外時相另列。只在 terrain=master 啟用，清除參數並重載可回正式版。保留 new、art、studio 選項。沒有改操作介面、橫直尺寸、鏡頭、傷害、音樂和存檔。主選單、世界地圖、劇情立繪沿用原版。
- 第一、二區 44 間。依房間加入站台、屋架、港埠吊臂、珊瑚門拱等，首拍檢視後再補畫面內分岔鋼軌、爐心導管與地面燈槽。
- 第三區 21 間、第四區 22 間。按場景補浮塔、鼓面、風車、冷熱爐、切割機、軌道等。二次檢查補了車廂嵌件、礦區營地的管路與囚禁所供能線。原囚禁所中央物件在近距離仍會擋住角色下半身。
- 第五區 23 間。改善柱冠、燈飾、玉磚與黑曜石接縫、影廊月光、晶體折射、金環傾角及投影。懸浮物靠近鏡頭且與主角重疊時以局部網點減遮擋。戰鬥時金環仍會橫過蛇身。
- 第六區 12 間。以既有圖做碎窗與視角反射，無額外即時反射場景。進場前連同鐘紋和深淵底圖解碼五張回憶圖，單張失敗回退深淵底圖。實機需測記憶體，額外五張合計約 22.5 MiB。
- 以相同座標、時間、相機矩陣、關卡和時相擷取 WebGL 原畫面。逐房以測試程式暫停遊戲、隱藏介面並停用無關的背景下載，保留實際場景建置與資源。三版合計 381 張 PNG 通過尺寸、完整性、非重複與鏡位核對。雷神塔舊檔缺樓層欄位，另目視核對 10 間。詳細圖冊另有 12 張區域概念與實拍對照頁。只有 AR-103 的中樞、夜廊、祭壇有對應的單場原稿，其他採區域概念圖。原畫的手繪光影、雲層景深與細部仍有差距。圖像差異只證明有變更。

## EW-MASTER.2　燭龍

- 5-2 建場時先建置 [三維角色](../../03_endless_war/js/world/zhulong-master.js)，43 根骨骼、13 網格、36,192 個三角面。沿用原設定圖，重新處理頭頸、盤身、腹甲、鱗片、金紋和髮束。減少動態模式停止呼吸、眨眼及飄髮，降低攻擊幅度，保留倒地。
- 前撲從預警最後 0.165 秒內開始，逐次追蹤連擊出隊。五招兩種動態設定 1,800 幀檢查權重、矩陣及取樣頂點。另用 Foe.update 與原始首領資料測 24／30／60／120 fps、三種預警速度、兩種動態設定，共 120 組、168 次命中，測得各招判定幀頭部均到位。測試以記錄器代替扣血，另用正常評測入口實拍含介面的首領戰。
- 8.5 秒靜音影片使用兩版遊戲模型及同組模擬狀態，展示蓄力、出擊、收招、回穩、倒地與三連突襲。首領戰兩次進場的動畫相位稍異。盤身仍偏圓、髮束較粗，局部髮飾有交疊。手機尺寸模擬，未驗實體手機幀率及發熱。

## EW-MASTER.3　驗收與歸檔

專項測試 24 項通過。完整測試 555 項通過，23 項失敗，與前版相同的失敗清單，包括舊命中、共鳴和版本檢查。採用 S05、E45、E46、scene-review、threejs-materials-lighting。共用技能庫 E46 已補上多段命中驗收，提交 97abb85。影片歸入 LIB-01 的 scene-motion-master。逐房比對與三連擊驗收仍待玩家美術核准，勿自行切換正式版。

## 貼到新對話

接手 littlebow11549/games 預設分支的無盡之戰 EW-MASTER。先查共用技能庫 E46、game-library/README.md、AGENTS.md 與最新交接。20261226u7 用 terrain=master 評測。請先核對 11 關 122 房、燭龍三連突襲、實機幀率與玩家回饋。保留正式預設、尺寸、操作介面與鏡頭。
