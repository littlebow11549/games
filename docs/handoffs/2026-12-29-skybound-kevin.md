# AR-122／SR-14｜天際行者五位飛行角色

> 2026-12-30 熊隊長最新改派：Kevin 操作五款 Tripo（已扣 350 點）；[原始高模 5/5 接件及交接](2026-12-30-skybound-tripo-raw-v1.md)，以下自行建模記錄保留為歷史。

## 2026-12-30 最新交接

玩家已指定自行到 Tripo 建模，取代昨日原定交由 Kevin 操作的安排。中央製作人交總監，角色部／原稿分檔／Codex 已將三視圖整理給玩家，工程接件待 GLB。未代上傳、消費或通知第三方。遊戲原型與 Tripo 成品分開。

[完整原稿與 15 張分檔](../../game-library/records/skybound-tripo-turnarounds/asset.zip) · [AR-122 規格](../art-requests/2026-12-29_skybound-riders_characters.md) · [骨架及掛點](../art-requests/refs/skybound-riders/skybound_riders_record02_kevin.json) · [E62 分檔方法](https://github.com/littlebow11549/skill-library/blob/0a5c69e/notes/games/E62-turnaround-slicing.md)

五張 2172×724 PNG 使用原生圖。手指跨過三等分切線，按實際輪廓及中心分離視圖，統一 896×896 畫布含留白。已逐張檢視正側背，靴底延伸的第一版已修正。腳本逐點比對 15 個原圖區域，沒有放大。可用 `node 05_skybound_riders/tools/extract-turnarounds.cjs 輸出資料夾` 重產。收件 M67，封包 SHA-256 為 `81e5dea848fabd47243e3c0420721433ac5abe60c59fa70b00c0702e7bbca57b`。原始設計及人物比例另見先前的需求單。

## 直接複製給接手者

《天際行者 SKYBOUND RIDERS》｜AR-122 五位角色建模交接

這次由玩家在 Tripo 製作五位角色。主開發繼續做場景、介面、玩法與手機效能，收到模型再做遊戲接入與動作檢查。

建模檔案
https://github.com/littlebow11549/games/raw/refs/heads/claude/fervent-ride-4h0vjm/game-library/records/skybound-tripo-turnarounds/asset.zip

請用 views 裡同一角色的三張 PNG 建立一個模型。1_front 為正面，2_side-facing-right 為人物朝畫面右方的 90° 側面，3_back 為背面。turnarounds 是原始對照圖。維持 T 字站姿、同一比例，保留手指、腳尖和背部造型。飛行中最常看到的是背面，請特別檢查頭髮、衣襬、羽翼與裝備交界。

01 blade｜凌霄劍仙
黑長髮、髮冠與白藍金繡袍。保留衣襬分層。飛劍獨立，後續要能調整雙腳踩劍的位置。

02 angel｜曦光聖翼
柔美成年女天使，金色長髮、花飾、光環、象牙白薄紗、赤足與白色羽翼。保留羽毛層次，雙翼與手臂分開，避免加上重甲或武器。

03 pilot｜逐風駕駛
黑髮、琥珀護目鏡、黑黃飛行服。先製作人物。雙渦輪飛行器獨立，手要能握把、腿要能跨坐。

04 psy｜超能力者
美式街頭青年，銀色短捲髮、紫色連帽衫、黑底米白袖棒球外套、銀鏈、工裝褲、高筒鞋，保留背後星芒和雙手。

05 armor｜極光戰神
銀色短髮、黑銀藍動力甲，背部、手掌和腳底保留噴口。人形裝甲獨立飛行。

交回主開發
每人先交一個含貼圖的 GLB，保留原始高模。如有分開的材質、可編輯原檔或骨架，也請一起交回。建議檔名依序為 skybound_riders_charactor01_blade_v1.glb、skybound_riders_charactor02_angel_v1.glb、skybound_riders_charactor03_pilot_v1.glb、skybound_riders_charactor04_psy_v1.glb、skybound_riders_charactor05_armor_v1.glb。可先交任一人試接。尚未綁骨可註明靜態模型。
主開發先檢視五官、指縫、法線、材質與裝備穿插，再對位頭骨及各人飛行掛點。遊戲用公尺，Y 向上，前進方向為 −Z。保留高模母檔，另驗證手機版模型、動作、技能、第一及第三人稱，直式飛行中轉橫再回直。光效、尾焰、念力與劍氣由引擎產生。

<details>
<summary>2026-12-29 原分工及交接歷史</summary>

Kevin 你好，玩家已指定由你做《天際行者 SKYBOUND RIDERS》五位角色的 3D 建模。主開發負責場景美化、飛行引擎和最後整合。請從下列兩個入口收件。

- [AR-122 建模、綁骨與動作需求單](../art-requests/2026-12-29_skybound-riders_characters.md)
- [原生 PNG 十張及螢幕特效掛點](../art-requests/refs/skybound-riders/) · [骨架對位與雜湊](../art-requests/refs/skybound-riders/skybound_riders_record02_kevin.json)

**SR-02b／05.3 更新**　目前重點是自由飛行時的身體感、風聲與城市尺度。主角、封面、畫風和最終材質都回到討論階段。請先按原有五組比例檢查骨架、眼位、掛點、起落與傾身，確認三視角下不遮擋視線。現有圖稿只供建模結構參考。

上一輪角色方向保留備查。曦光聖翼用柔美金髮、輕紗和白羽，超能力者改為銀髮美式潮流青年。逐風駕駛是開放座艙飛行器上的真人，極光戰神穿動力甲獨自飛行。凌霄劍仙要踏劍，髮尾與衣袍要隨速飄動。這一輪不做地景、封面或角色選單。

## 接手順序

1. 同步 `littlebow11549/games` 預設分支 `claude/fervent-ride-4h0vjm`，查技能庫和 LIB-01。工單所附十張原稿是本輪輸入。先核對 02 與 04 造型，其他人可同時建模。請在 AR-122 留下接件紀錄。
2. 目前私人版已有五套可操控骨架原型。採用實際節點匯出的 [JSON](../art-requests/refs/skybound-riders/skybound_riders_record02_kevin.json) 校對頭骨與尾流掛點，避免套入後頭髮擋鏡頭、腳離劍或噴口錯位。現版預設全身追尾，V／右上角視角鍵循環切到第一人稱、頭後近景，再回全身。
3. 回交可編輯檔、GLB、貼圖、動作、正側背與三種鏡頭的檢查圖及短片。在 `docs/art-requests/deliveries/AR-122/<id>/` 分角色保存，修訂升版，更新需求單與清單。請勿改其他作品、場景、選單或直接上正式站。
4. 本次可直接做零點工作。任何付費工具、生成、重送、綁骨或扣點均需先報價取得玩家明確同意。未收到成品前維持現有可玩角色。

## 每日工單

|工單|中央與承辦|交件及驗收|狀態|
|---|---|---|---|
|SR-04.4／AR-122|中央發單，④ 角色美術 Kevin，⑥ 品質驗收，工程接入|五組角色和裝備、每位九種動作、第一人稱／頭後／全身、直橫向比對|2026-12-29 待接件，已附五套三視及立繪。未替換原型，未正式發布。|
|SR-03／06|主開發與場景部|地形、光影、自然與城市畫面|由主開發接續，不佔本單人力。|

</details>

## 貼到新對話

接手 littlebow11549/games《天際行者》05_skybound_riders 的 AR-122／SR-14，擔任模型接入工程師。先讀 GitHub 預設分支 AGENTS.md、game-library/README.md、docs/HANDOFF.md 和 docs/handoffs/2026-12-29-skybound-kevin.md。查 E14、E62、M67 及 codex/skybound-scenery-r52。玩家自行操作 Tripo，五套三視圖已歸檔。先核對有無新 GLB、材質與骨架，未收到就保留可玩原型。收到後保留母檔，分角色檢查接點、背影、第一及第三人稱、直式轉橫式與手機效能。由主開發接手整合。
