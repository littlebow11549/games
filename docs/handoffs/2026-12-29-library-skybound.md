# SR-01｜天際行者收件與逐作登記

2026-12-29 統籌、場景、介面、品管。登記 05_skybound_riders。此提交只更新共用庫與文件，遊戲本體和入口另在 codex/skybound-riders-r1 私測，未併正式站。技能庫 [E54](https://github.com/littlebow11549/skill-library/blob/97c7a37b7f95eb924d32b2c8e73bc4aa64b74f44/notes/games/E54-flight-camera-terrain.md) 已查回遠端。

- M27／M28 的影片原檔均在私人工作區核對，保留原名、SHA256、時間與可取用範圍。公開倉庫未獲再發布影音的確認，故收件狀態為筆記。追尾以 0、4、12、24 秒檢查視野及取向。自然以 0、4、16、28、32 秒檢查逆光、植被與水色。原件不進交付包。REF-03 圖片原件尚待取得，介面暫按文字，未宣稱符合原稿。
- USAGE 新欄的「製作」限本輪實際查閱與試作。查庫及統籌對應 G01/G02/T06。圖像 T10/G04/E14 交付獨立直橫主視覺與五角 T 字三視，曦光聖翼按最新要求改成柔和飄逸紗裙、花飾與羽翼。T07/G12 遊戲中心測過 1440×900 與 390×844，繁英日各自點選、過濾與收藏，入口連結檢查通過。E32 查現有音效，無適合的已核飛行事件。
- S05/G03/G07/G08/G09/T02/T03/T11/T12/T13/E46 在新作沙漠以同起點、同航向、1/90 秒步進至第 3 秒，核對角色、岩拱、鏡頭、追尾與地形。Chromium 軟體 WebGL 下初輪 1,236,478 個三角，遠處改簡化岩層、縮減投影後 127,172 個，加入雙焰後 128,046 個。截圖寬度分別為 1080、960、900，僅比較提交三角，未作幀率結論。遠景層次仍待改善。
- Phaser 系列、像素圖、平面獎勵、戰鬥及養成、跟無關場景綁定的專用方法不適用本輪。付費建模與另套引擎未接。適用項列為可選複測，沒有宣稱上線。

## SR-04.3／SR-05.1　追加確認

同輪回貼圖的原生生成檔歸檔 M29～M31。原檔來自創作階段，並未取得第二份附件供位元比對。M29 舊版退件只供回溯，M30 是美國超能青年新卡，M31 是玩家回貼確認的五人封面。後兩張已轉同尺寸無損 WebP，逐像素差異為零。GTA 只作美式都市氛圍文字參考，沒有外部作品素材。雙人重構已取消。遊戲本體與正式入口未變更。

## SR-02a 與 SR-05a

玩家追加手機直向及喵大師多視角。查同帳號 mootech@55082b8 喵來神掌配置、語系、切換與遮擋，E55 已推 skill-library@b8f3aba。跨作共用視角流程與轉屏驗收，不搬原作角色或圖像。飛行版保留全身起始，切換第一人稱與頭後近景。

## SR-05.1c／05.2b　台北主景及原圖字標

2026-12-29 玩家指定修仙和台北主背景。M31 五人圖保留作歷史版，M32 只收到內嵌圖，存來源與可取原則，沒有把第三方標誌當本站圖檔。M33 是玩家回貼退回的正面蹲姿分享圖，M35 是分離式細劍退件。M34 為玩家重貼指定「用這張」的原生完整銀藍字劍，與遊戲使用的繁中 WebP 逐像素比對，透明及可見差異皆零。相關回貼以本次產出之對應原稿入庫，沒有另一份附件做雜湊比對。M36 轉為大世界美術方向。M37、M38 是主選單台北與御劍的橫、直首輪原畫。玩家退回此畫風，指定日系動畫、乾淨線條、自然天空與柔和光影，首輪保留作構圖對照，不發布。所有圖只供本專案使用，其餘遊戲與部門可共用方法。

[共用技能 E56](https://github.com/littlebow11549/skill-library/blob/093eeede3472fe37ec09b0e0ab1c0ba42d895d17/notes/games/E56-localized-title.md) 已回讀。繁中直接用整幅，英日字面改成顯示原圖的劍與浪花。Chromium 驗過 4 種尺寸、3 語系及中心切換。5 個角色跨地圖保留，預設改凌霄劍仙台北。Kevin 另接 AR-122，狀態待接件，沒有動用付費建模。這批僅同步共用資料，不更改正式站。

## SR-02b 與 SR-05.3　重新討論飛行感

2026-12-29 玩家退回日系動畫方向。M39、M40 是獨立橫直稿，M41 是雲層試作，三張只留原件及退件紀錄，不進入遊戲。前述劍仙、台北主景、M34 字標與其他風格改為歷史選項，沒有最終定案。玩家現在希望在真實城市上空自由飛行，能感受到風聲、轉彎和城市從腳下掠過。先以現有台北地標場景驗證，場景沒有使用測繪資料。角色美術 AR-122 維持 Kevin 待接，現有三視作技術參考。暫停新增風格圖，遊戲中心與主遊戲舊畫面留作比較。

## SR-02、05、08　玩家重新選定的入口及試玩版

- [遊戲中心](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant) 及 [R4 自由飛行](https://littlebow11549.github.io/games/05_skybound_riders/flight/?from=dive&view=first&lang=zh-Hant) 已依玩家最新指示公開。[2b04979](https://github.com/littlebow11549/games/commit/2b04979b29aebde5014423758c38d078639eae35) 經 [Pages 部署](https://github.com/littlebow11549/games/actions/runs/52503680198) 成功，核對公開 HTML、JS 和試玩入口均相符。
- M46、M47 為玩家選定台北橙衣飛行者主視覺，獨立電腦 1536×1024 與手機 1024×1536。M48 為 1254 原圖與 1024 規格稿。M49 為玩家認可的繁中透明字標。M50、M51 是英文、日文延伸，合計六個檔案轉 WebP 驗得可見像素差異 0。對照 390×844、1440×900 及深淺底 270、圖示 140。各收件回指[同一版完整素材表](https://github.com/littlebow11549/games/blob/2b04979b29aebde5014423758c38d078639eae35/assets/records/game_center_record04_skybound_riders_flight.json)。M34 留歷史。3D 模型另驗。
- [E57 同一套立體風聲參數與飛行取樣](https://github.com/littlebow11549/skill-library/blob/a4711f8bcfe10ad3104699ce9a40bd0a07060681/notes/games/E57-airflow.md)。M42、43 是 3cd6889 風聲及 17.5 秒回放。M44、45 是 b5088ea 直幅同幀雙視角及 8.25 秒連續回放，在 1.75、4.25、6 秒各切一次。原生 3D 渲染，固定時間重播遊戲風聲，24 fps 是錄影規格。實際機型的效能與玩家驗收另列。

## VIS02　3D 場景製作與量化驗收

[使用者提供的原封包](../../game-library/records/game-3d-scene-qa/asset.zip) 保留於共用收件。[共用庫 7b644cb](https://github.com/littlebow11549/skill-library/tree/7b644cb8e79f8b2c8600782ee6e25c9595fdca0c/skills/game-3d-scene-qa) 登錄完整技能、兩份專案查表及索引。13 個原始檔逐一比對，場景計分、樣本排除、三個歷史例、前景中斷、重複輪次與不達標測項均通過自測。三種路線建立 24／3／3 機位，空白證據時工具保留待補並回傳 2。

適用場景、工程、企劃、特效、角色、QA 和發布。只在各作實際有 3D 時採用相應鏡頭，平面棋盤仍用 scene-review。台北以實際起飛、101 近側及地圖邊緣驗證。只有遊戲中心美術獲選，沒有對應實玩鏡頭核定圖，A1–A3 不填。真機三輪與長測獨立，不引用範例或影片冒充。

## M52　台北自由飛行實測

- [75005af](https://github.com/littlebow11549/games/commit/75005af69ca86e8b2fd8b2ce7d85f65abc896476) 已經 [52510400707](https://github.com/littlebow11549/games/actions/runs/52510400707) 成功發佈。SR-06.1a 處理水面誤覆，SR-06.1b 在高樓突出處與橋底以安全的可飛空間處理碰撞。正式版本保留原本城市美術，真實街廓另案。
- [M52 原封包](../../game-library/records/skybound-qa-taipei/asset.zip) SHA-256 `361a471aba0028c4e16cf4f3cb76d1c78823891b70effbe87a7d57976d9e01d2`。解壓後讀 brief.md、report.md 與取景表，可將 review.json 匯入原版場景技能。原樣保留幀時間及硬體狀態。四個東界林帶、實機和人工核定未結案。
- [E58 視距、水和地表的深度定位](https://github.com/littlebow11549/skill-library/blob/1d386e46bdbda34e32fb1b79cd16df7d6cc940ad/notes/games/E58-water-depth.md) 已入共用技能庫，技能 70、筆記 24、連結 659、錯誤 0。美術、技術美術、場景工程及品質部依實際座標調整，其他作品不可直接照搬門檻。

## SR-06.2　M53–55 及 E59

- 玩家要求更新的公開入口已於 [75005af](https://github.com/littlebow11549/games/commit/75005af69ca86e8b2fd8b2ce7d85f65abc896476) 發布。另核對 13 個正式檔案與路徑。直接開啟 [遊戲中心](https://littlebow11549.github.io/games/) 的首張卡為本作。桌機與觸控模擬均完成三語、立即遊玩、起飛及雙視角往返。接下來的 M53–55 僅供獨立選用開發分支和共用驗收學習，沒有替換公開版。
- 場景、圖資及工程以 [dcb1139 的來源、格式及重製說明](https://github.com/littlebow11549/games/blob/dcb11393643631554d7c02807dfe3e72d8e7af1e/05_skybound_riders/tools/taipei/DATA.md) 為準。M53 [街廓及道路](https://github.com/littlebow11549/games/blob/dcb11393643631554d7c02807dfe3e72d8e7af1e/05_skybound_riders/assets/runtime/models/skybound_riders_map01_taipei.bin) © OpenStreetMap contributors，ODbL 1.0。M54 [地形高程](https://github.com/littlebow11549/games/blob/dcb11393643631554d7c02807dfe3e72d8e7af1e/05_skybound_riders/assets/runtime/models/skybound_riders_map01_relief.bin) 為 Mapzen Terrain Tiles / USGS SRTM。兩個輸出檔已在 Git，以固定版本路徑及雜湊收錄，皆可免費下載。確認用途和完整傳遞義務後才可轉用。未納入原始全台 PBF、編輯者資料、私測站存取憑證或私有文件。
- [M55 實測原封包](../../game-library/records/skybound-qa-streets/asset.zip) SHA-256 `3e9466c50e329e3f8c49b2f61629a8c557659e721e7e9523bcb75fb23ab0c805`。採 VIS02，分三處八向、直橫切換與暫停。遊戲相機擷取 24 張，介面 16 張，另存 4 個探針、7 種飛行軌跡及三個尺寸的軟體繪圖幀時。測試碼 [e6aadac](https://github.com/littlebow11549/games/blob/e6aadac859561b8502713762f8f1eb7f1925402a/05_skybound_riders/tests/streets.cjs) 覆蓋出處及兩個檔案的三語連結與雜湊。私人版已部署 `5bc88db`，本機已驗打包輸出。未做真機測試或美術核定。
- [E59 城市飛行圖資驗證](https://github.com/littlebow11549/skill-library/blob/829966b95d89b50cf5191c83aa7a89b941c46e53/notes/games/E59-public-map.md) 已同步到共用技能庫，站內 661 條連結、0 錯誤。《天際行者》測試街道、高程、橋梁、地圖署名與普通入口零額外請求。《勇氣超人》《無盡之戰》《星之旅途》於 3D 城市或地景任務按需參考地面及碰撞檢查。《記憶水晶》及庭院試玩先研究出處、圖層與入口成本。各作不直接混用地圖檔。角色與特效檢查近地遮擋，介面與 QA 負責直橫翻轉和資料取得。

## SR-08.2　正式採用紀錄

依玩家最新指示，[遊戲中心](https://littlebow11549.github.io/games/?game=skybound-riders) 改由 R4.4 直接導向 SR-06.2 台北街廓。M53、M54 從評測改為實作，M55 留作原版取景、授權及畫面回歸基準。保留原檔、首發版次、網址與授權，不重複收件。詳見[本作最新交接](2026-12-29-skybound-riders.md)。

## M56　R4.4 正式站驗證結果

- [d33ccdc](https://github.com/littlebow11549/games/commit/d33ccdc3090e965568b5f1248bb2a50daa9c56eb) 的 [GitHub Pages 發布](https://github.com/littlebow11549/games/actions/runs/52542409869) 成功。根首頁、三種語系與兩種視角網址、程式、樣式、授權頁及兩份二進位資料共 27 項公開回應逐位元組相符。[正式試玩](https://littlebow11549.github.io/games/05_skybound_riders/flight/?map=streets&from=dive&view=first&lang=zh-Hant) 無需私人帳號。
- [M56 公開站留證](../../game-library/records/skybound-qa-streets-live/asset.zip) SHA-256 `c86faacf0de4ab61e5f1d43f9d52dc4d4cf398d295562748687642b55445d4e2`。Chromium 1024×576 及 390×844 觸控模擬從無參數首頁進入，繁中、英文、日文各核對卡片與主按鈕，再從繁中「立即遊玩」開啟試飛。兩種視窗皆核對 15 個圖資與版本相關請求，從信義俯衝起飛，第一人稱切第三人稱再返回，暫停後改從橋下起飛。軟體繪圖用於驗功能，仍未量測真機長時效能。
- 全站 Pages 封包 1,476,333,644 bytes，有超過 1 GB 的警告，並有舊版 Actions 的 Node 20 相容性提醒。本次已成功部署。此為所有遊戲的打包總量，台北兩份圖資合計 4,378,000 bytes。其餘遊戲沿用原入口。M56 適用介面、工程、發行、品管的正式入口測試。各作依自己的操作流程及授權範圍重新查驗，不移用台北美術。

## 貼到新對話

接手 littlebow11549/games 第 05 款天際行者。依預設分支 AGENTS.md、game-library/README.md、docs/HANDOFF.md 和共用技能庫查表開始。2b04979 已依玩家授權在正式遊戲中心上線，75005af 已修正水面及碰撞，M52 完成第一輪 VIS02 抽測。M46–51 是橙衣飛台北的橫直圖、icon 和三語白橘字標，R4 試飛保留雙視角和第三個頭後選項。M53–55 和 E59 已存入兩庫。codex/skybound-riders-r1 的 SR-06.2 台北街廓 e6aadac 依 SR-08.2 改由正式中心直接帶入 ?map=streets，保留署名及來源下載。R4.4 d33ccdc 已上線，M56 留存正式站驗證。接續 AR-122、VIS02 台北實景與實機複測，勿把中心定調或軟體測試當成實機核定。
