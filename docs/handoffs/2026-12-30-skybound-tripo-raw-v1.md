# AR-122／SR-14｜天際行者原始高模 V1 接件

2026-12-30，熊隊長改派 Kevin 操作 Tripo，核准五款各 70 點，總上限 350 點（11:53 台灣時間）。實扣 350 點，餘額 2,200 → 1,850。五款均各送一次；未付費綁骨、未再次生成、未儲值。

5/5 原始高模已下載與驗證。五個原始高模全部交齊。

## 原件與驗收

- 同一角色三張 896×896 PNG 直接送入前／右側（面朝畫面右）／後槽，未自行重畫或鏡像；原始 ZIP SHA-256 81e5dea848fabd47243e3c0420721433ac5abe60c59fa70b00c0702e7bbca57b，與 M67 已歸檔一致。
- Tripo H3.5 超清幾何、4K、PBR、De-light、私密。以下 GLB 為下載原件，僅更名，SHA-256 完全相同；貼圖含於 GLB。未減面，不可直接作手機 runtime。
- 實際讀 GLB JSON/BIN、三角形索引、頂點、邊界、三張 4096×4096 圖、PBR BaseColor／MetallicRoughness／Normal。無外連貼圖，各 0 skin、0 clip。正交圖用實際索引三角形及原 UV/baseColor 離線渲染加簡單漫反射，非遊戲截圖、非完整 PBR。
- 天使 GLB 為 106,271,956 bytes，超過本庫單檔 90 MiB，因此無損 ZIP 64,142,468 bytes；解壓後檔名 skybound_riders_charactor02_angel_v1.glb，SHA 與下載原件完全一致。未減面，勿把 ZIP 當 GLB 載入。
- [manifest](../art-requests/deliveries/AR-122/manifest-v1.json) 保存各任務網址、輸入圖 SHA、點數、原模 SHA、大小及進度。

|角色|原始 GLB|三角面|大小|狀態|
|---|---|---:|---:|---|
|01 凌霄劍仙|[blade 原始高模](../art-requests/deliveries/AR-122/blade/skybound_riders_charactor01_blade_v1.glb)|1,202,319|50.85 MiB|靜態、未綁骨|
|02 曦光聖翼|[angel 原始高模 ZIP（解壓即 GLB）](../art-requests/deliveries/AR-122/angel/skybound_riders_charactor02_angel_v1-original.zip)|3,034,510|101.35 MiB|靜態、未綁骨|
|03 逐風駕駛|[pilot 原始高模](../art-requests/deliveries/AR-122/pilot/skybound_riders_charactor03_pilot_v1.glb)|881,862|43.89 MiB|靜態、未綁骨|
|04 超能力者|[psy 原始高模](../art-requests/deliveries/AR-122/psy/skybound_riders_charactor04_psy_v1.glb)|585,028|31.64 MiB|靜態、未綁骨|
|05 極光戰神|[armor 原始高模](../art-requests/deliveries/AR-122/armor/skybound_riders_charactor05_armor_v1.glb)|729,652|40.26 MiB|靜態、未綁骨|

- **凌霄劍仙**：黑長髮、髮冠、白藍金分層衣襬；飛劍未併入。 [正／側／背](../art-requests/deliveries/AR-122/blade/orthographic-albedo-v1.jpg) · [QA](../art-requests/deliveries/AR-122/blade/QA.json)。
- **曦光聖翼**：金髮、光環、花飾、象牙裙襬、背部兩側多層白羽與赤足完整可見；原模單 mesh、無透明材質，翼根及薄紗需主開發分離、綁骨及材質校正。 [正／側／背](../art-requests/deliveries/AR-122/angel/orthographic-albedo-v1.jpg) · [QA](../art-requests/deliveries/AR-122/angel/QA.json)。
- **逐風駕駛**：琥珀護目鏡、黑黃服及背面輪廓清楚；雙渦輪飛行器未併入。 [正／側／背](../art-requests/deliveries/AR-122/pilot/orthographic-albedo-v1.jpg) · [QA](../art-requests/deliveries/AR-122/pilot/QA.json)。
- **超能力者**：銀捲髮、紫帽衫、棒球外套、工裝褲與背部星芒清楚；鞋側紋樣似商標，正式採用前請主開發確認。 [正／側／背](../art-requests/deliveries/AR-122/psy/orthographic-albedo-v1.jpg) · [QA](../art-requests/deliveries/AR-122/psy/QA.json)。
- **極光戰神**：銀髮、藍黑銀甲、背部雙藍色結構清楚；掌心、足底噴口需放大／底視確認，尾焰不烘焙。 [正／側／背](../art-requests/deliveries/AR-122/armor/orthographic-albedo-v1.jpg) · [QA](../art-requests/deliveries/AR-122/armor/QA.json)。

## 接入規格與未完成

- 原模 Y-up、+Z 正面（以實際正交三角渲染確認已下載角色）；遊戲前進向 −Z，衍生版以根節點 Y 旋轉 π 或等同坐標校正，原模不改。最大邊歸一為 1，不代表 1m 人體身高；按人物設定等比例縮放及腹部 root。
- 本輪交靜態原模，**未綁骨、未減面、未做九段動作、未測手機第一／第三人稱及實體手機效能**。眼、指、裙襬、翅膀、裝備掛點及噴口由主開發建立與驗收。保留正式遊戲與原型。
- 飛劍、雙渦輪飛行器獨立，不合併入角色，另依原設計／原型製作及對位；350 點不含配件、綁骨、動作，不另扣點。
- 技能採用 E14／E62 三視分檔，E50 保留母模、原件 SHA，E53 實際模型證據；E54／E55 只供主開發飛行鏡頭後續驗收，本輪未執行。無需重畫或重送。

## 貼到新對話

接手 littlebow11549/games 預設分支 claude/fervent-ride-4h0vjm 的 AR-122／SR-14。先 fetch 最新，讀本交接、需求單、manifest，收件 docs/art-requests/deliveries/AR-122/<id>/。目前 5/5 個 Tripo 原始高模已驗證，350 點已扣、未綁骨。母模為 4K PBR 原件勿覆蓋或重送。衍生遊戲版校正 Y-up、−Z forward、腹部 root 與等比尺寸。檢查五官、指縫、貼圖、翅／髮／衣襬、裝備對位；飛劍與飛行器獨立。按 AR-122 製作手機 LOD、骨架掛點、九段動作，檢查第一／第三人稱、直式／橫式；私人預覽認可後才正式。天使原件先解壓 ZIP 並核對 SHA；禁止重新生成、額外扣點、force push。
