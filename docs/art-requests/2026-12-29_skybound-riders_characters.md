# AR-122　天際行者 SKYBOUND RIDERS｜五位飛行者建模、綁骨與動作

> 2026-12-30 SR-14.10 最新決議。熊隊長指示模型修好後替換。以五份原件各衍生三檔，已接入全員骨架、獨立裝備、九動作及專屬技能。原有 Tripo 350 點，後製沒有追加扣點。[最新交接與公開驗證](../handoffs/2026-12-30-skybound-tripo-live.md) · [組裝版](../../game-library/records/skybound-r52-actors/asset.zip)

> 2026-12-30 原始收件時指示：改由 Kevin 操作 Tripo，五款上限 350 點且已實扣 350；原模 5/5 已交，未綁骨、裝備與主開發接入另行處理。[高模收件](../handoffs/2026-12-30-skybound-tripo-raw-v1.md)。下方早期 0 點／玩家自行送件已被本次核准取代，其他規格保留。

- 2026-12-30 更新。玩家自行在 Tripo 建模。AR-122／SR-14 的[五張三視圖與十五份分檔](../../game-library/records/skybound-tripo-turnarounds/asset.zip)已交付。主開發負責 Three.js 接入與場景，角色部及 QA 核對成品。本次改派優先於 12 月 29 日的 Kevin 分工。
- **本單已核准的付費額度為 0 點。** 可直接做離線建模、減面、手工綁骨和動畫。需扣點的項目請先列工具、角色、各步驟單價、重送風險及合計，取得本單明確授權後才送出。舊作額度不沿用。
- [交接文本](../handoffs/2026-12-29-skybound-kevin.md)　[十張原稿與掛點](refs/skybound-riders/)　[逐檔 SHA-256 和目前水平飛行參考座標](refs/skybound-riders/skybound_riders_record02_kevin.json)
- 交件以 `claude/fervent-ride-4h0vjm` 的 `docs/art-requests/deliveries/AR-122/<id>/` 收件，先同步最新分支，保留其他人的變更，勿 force push。未核准的資產留在收件區。主開發負責整合到 `codex/skybound-scenery-r52`，無需修改入口、正式站或場景。
- 先讀共用技能庫、AGENTS、LIB-01、E14、E54 與 E55。人物專單，無關卡母圖。角色美術以表內三視為結構基準，立繪補臉、服飾、材質與氣質，依下段更新判斷適用範圍。

**SR-02b／05.3 補充**　目前先驗證「我真的在飛」。主角和畫風重新開放討論。以下舊稿保留比例、綁骨、眼位與掛點用途，請優先測試滑翔、俯衝、轉彎時身體如何帶動鏡頭，以及近景是否被服裝遮擋。材質、服裝細節與首頁主角均待定。

## 五份製作清單

三視 PNG 每張 2172×724，正面、90 度側面、背面為同尺度 T 字站姿。立繪 PNG 每張 1024×1536。請分開看三個正交角度，不將整張拼圖當單一視角。原片保留不覆寫。

|序／ID|三視圖與立繪|形象、裝備與必驗動作|
|---|---|---|
|01 凌霄劍仙 `blade`|[三視](refs/skybound-riders/skybound_riders_charactor01_blade_turnaround.png) · [立繪](refs/skybound-riders/skybound_riders_charactor01_blade_portrait.png)|東方成年男性、黑長髮、白深藍金袍。劍為獨立發光長劍，靴底始終著劍。轉向時壓膝，長髮與下襬延遲飄動，留青白劍氣掛點。|
|02 曦光聖翼 `angel`|[三視 v2](refs/skybound-riders/skybound_riders_charactor02_angel_turnaround_v2.png) · [立繪](refs/skybound-riders/skybound_riders_charactor02_angel_portrait.png)|**唯美成年女天使**，金色長髮、花飾、細光環、象牙色飄紗、金線、赤足、柔和神情。無戰甲、武器或硬質護肩。白羽大翼根部在背，與手臂分離。翼根、肘、翼尖獨立可動，滑翔舒展，俯衝收翼。頭後鏡頭留出中間航道。|
|03 逐風駕駛 `pilot`|[三視](refs/skybound-riders/skybound_riders_charactor03_pilot_turnaround.png) · [立繪](refs/skybound-riders/skybound_riders_charactor03_pilot_portrait.png)|黑黃飛行服、琥珀護目鏡、黑髮人類，另製開放座艙、金黃尖機鼻、把手、雙引擎與藍焰出口。人與機保留獨立節點。左右手握把、腳尖和座椅對位，轉彎人機連動。|
|04 超能力者 `psy`|[三視 v2](refs/skybound-riders/skybound_riders_charactor04_psy_turnaround_v2.png) · [立繪 v3](refs/skybound-riders/skybound_riders_charactor04_psy_portrait_v3.png)|**美國潮流超能青年**，銀色短捲髮、深色漸層短鬢、暖棕膚、紫帽衫、黑底米白袖棒球外套、銀鏈、工裝寬褲、高筒球鞋。裸手施展紫色念力，身體獨立懸浮。停用舊長袍法師造型，禁止加入龍騎士。|
|05 極光戰神 `armor`|[三視](refs/skybound-riders/skybound_riders_charactor05_armor_turnaround.png) · [立繪](refs/skybound-riders/skybound_riders_charactor05_armor_portrait.png)|銀髮、黑銀藍動力甲，背、雙掌與雙足各有發光噴口，前傾高速飛行。無坐騎或座艙。衝刺、受擊時肩甲及前臂可動，不遮第一人稱。|

建議先交 02 與 04，確認兩次改稿的關鍵造型。其餘三位可並行。原御劍主視覺提議暫存。主開發另行處理封面和場景，本單只動遊戲內人物及隨身裝備，五人都保留。

## 匯出與動畫

1. 每位交 `skybound_riders_charactorNN_<id>_v1.glb`、可再編輯原檔、貼圖及授權說明。NN 對應 01–05。主檔保留高模；提供手機低面數、桌面中或高面數衍生版本，能共用骨架。回報各版三角面、骨骼、材質、貼圖像素、透明層、檔案大小及實際 draw calls。初始參考每位約 1.2–4.9 萬三角面，依輪廓細節調整。
2. glTF 2.0、PBR、公尺、Y 向上、前進向 −Z、右側 +X。根節點放腹部附近，飛行姿勢最低點約 ≥ −1.55 m，飛行器長約 4.6 m，翼展約 5.6 m。軸向或比例不同請附匯入轉換。底色和發光 sRGB，法線與 ORM 線性。雙面薄紗檢查渲染順序。飛行特效及尾焰由引擎生成，勿烘焙進天空或地面。
3. 每位有可定位的 `Head` 頭骨，提供左右手足與裝備掛點。尾流順序見附件 JSON，01 左右劍氣與劍心共 3，02 左右翼尖 2，03 雙引擎 2，04 雙手 2，05 左右背、掌、足 6。命名有差請附對應表。JSON 是現有原型姿勢與掛點供對位，不必把關節焊在固定座標。
4. 動作就地播放，由遊戲驅動速度、轉向、抬頭與整體傾角。逐人需有待機、起飛、巡航滑翔、左轉、右轉、爬升、俯衝、衝刺與受擊九種動作，可用分軌或混合姿勢。起飛配合現版 2.25 秒，循環段無跳幀。翅膀、髮尾、衣襬和關節裝備動態須能隨姿勢變化。
5. 檢查完整 GLB 可獨立載入、無漏貼圖、無漂移、無黑面、骨權重正常。依同一時刻截第一人稱、頭後近景、全身追尾，補正側背及飛行短片。橫向 16∶9 與直向 9∶16 都核對頭髮、翼尖、機鼻、背包、武器及雙手，近鏡無穿臉，遠鏡辨識五人。附問題與修正紀錄，寫明渲染硬體及幀率量測條件。

## 交付紀錄

主開發收到玩家模型時在此填接手日期及目前工作。分批交付請寫角色、檔案、SHA-256、三視角圖、動作、費用、待解問題、提交編號，並更新[需求清單](README.md)。新範例、影片及技能依 LIB-01 留存、同步並回讀。由主開發在私人候選比較新舊版本，品質複核後再請玩家驗收。

|工作|發單|收件／製作|遊戲接入|正式發布|
|---|---|---|---|---|
|SR-04.4／AR-122，01–05|2026-12-29，中央統籌，附十張圖|Kevin 已交 5／5 原始高模（均未綁骨；350 點）|現有五人原型運行中|未發布|
