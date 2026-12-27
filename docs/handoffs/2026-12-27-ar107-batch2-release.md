# AR-107 第二批｜六房正式預設與回退
熊隊長已指示本批直接上正式。版本 20261227ar107b2；保留前版 V2 三房與石破正式 20261227shipo1 全部變更，原始場景與 prior 回退。6 房實際 3D 接入，九張景物設定作現有模型材質／局部幾何改善依據，不宣稱九套全新 GLB。 基準 b314be51ee753af4517e263c0ebd98e8a50222a0。

## 實際遊戲更新
- 雷神塔 3-2：雷鼓大廳、外環風廊，沿用原 V2 1024² 無損 indigo 世界座標三面投影及雕紋、青銅鼓皮、高塔風暴動畫；同原柱、箭頭與護欄缺口。小鼓銅鉚釘、疊鼓柱接環與古鐘紋飾參照已交設計圖，保留原有模型及狀態。
- 荒原礦場 4-1：坍方礦道、升降籠。原 V2 schist 真材質，較暖且低反光；礦道非碰撞遠側實體角狀斷岩、原木架銅帶、晶礦與微塵飄動，保留原鐵軌、路徑和礦工機制（原圖不畫礦工不代表刪遊戲人員）。吊臂、礦車、拘束裝置及原採掘機細部參照設計；拘束打壞等原規則不變。
- 地心熔爐 4-2：外環競技場、鍛造廊。沿原鑄鐵微材質、安裝座/砧具銅邊，直接在原 lava pool world-space shader 上增加熱脈流動，保留原面片、亮危險邊界與排空狀態。泵閥與四輪礦車原物件貼面細節，開關/位置/移動仍由原機制；大坩堝既有 V2 不重做。
- 實際不動碰撞、敵我數值、關卡資料、戰鬥、存檔、正式 GUI、音訊、EW-TEX-01 原地板。既有三張 V2 無損世界材質復用，沒有將場景目標圖貼到遊戲；沒有新增 Tripo 模型，0 點。視覺仍受現有低模量體限制，不宣稱已達完整高模目標畫。

## 入口
正式（無 scene）：https://littlebow11549.github.io/games/03_endless_war/?v=20261227ar107b2&lang=zh-Hant
AR107 回退：scene=ar107-prior（僅第一批 V2）、scene=old（原版）；scene=ar107&terrain=new（V1）；scene=ar107-v2&terrain=new（先前三房 V2）。
石破：保留原正式預設及 shipo=old；EW-TRIPO-4 正式維持。GUI ar079 不改 opt-in。
六房評測：在 ?dev=all&stage=3-2/4-1/4-2&vista=drumhall/balcony/shaft/lift/arena/forge 中選配同一關，其他正常入口不改。風廊評測出生點僅在 dev=all 偏離原中線桿 2.1m，避免卡桿；遊戲正常入口不變。

## 發版前 QA
- [六房總覽](../art-requests/refs/endless-war-3-4/ar107-runtime-release-b2/AR107_B2_runtime_overview_390.png)、[前後/目標對照 I](../art-requests/refs/endless-war-3-4/ar107-runtime-release-b2/AR107_B2_runtime_comparison_1_390.png)、[II](../art-requests/refs/endless-war-3-4/ar107-runtime-release-b2/AR107_B2_runtime_comparison_2_390.png)、[九對數據](../art-requests/refs/endless-war-3-4/ar107-runtime-release-b2/AR107_B2_runtime_qa.json)。
- Windows/APHA Chrome 軟體 WebGL 390px，先走實際 dev=all 入口再固定同鏡位比較。9/9 原角色/座標、相機矩陣、房間、牆、邊界及地板 transform 全等；6/6 新房及 3/3 舊房實際進入 combat。9/9 原預警 assetId fx_telegraph_circle、rim、contrast 完整、實際時鐘運行畫面變化，0 JS/HTTP 錯誤。QA 注入單一原紅圈只用於檢查，未改正式預警程式。
- 風廊固定快照站在原桿兩版皆無移動；評測入場避開現有桿後 A/W/D 真按鍵移動成功：兩版同座標起點，候選末位移 .949m，回退 1.6m（軟體渲染時間不同）。[真操作](../art-requests/refs/endless-war-3-4/ar107-runtime-release-b2/balcony-actual-movement.json)。
- 新場景 draw calls 31–43，最大雷鼓大廳 93,891 三角面（舊 56,427）；風廊 86,781，4-1 52–54k，4-2 約48k。多一批細節沒有新碰撞；Chrome SwiftShader 不是實機手機，短 RAF 移動抽樣候選約200–233ms、prior 波動 16–483ms，不能由此宣稱手機 FPS 或效能等同。實體手機、所有劇情完整通關未測。
- 本地 QA 繞過大型全章預載總清單但實際場景素材正常載入，公開站部署另作真公開測試。正式發布以公開 Pages hash 與版本檢查為準，未驗前不稱已公開。

## 技能
AGENTS、VIS-01、E45/E46、threejs-materials-lighting、level-design、LIB-01；採用原世界座標與材質分層、同房同鏡位，不修改已核准幾何。工具：Three.js 原 Kit 現有模型、GLSL 材質、Playwright/Chrome 取景與 Pillow QA；不生成音效及模型。

## 貼到新對話
請先 fetch 最新 littlebow11549/games 分支 claude/fervent-ride-4h0vjm（不可 force push）。AR-107 兩批 18 張原稿均交件，第 2 批 6 房 AR107B2 已設定正式版本 20261227ar107b2，留 prior/old/V1/V2 回退；先看本 QA，發布後複核公開站。保留石破（shipo=old 回退）、EW-TRIPO-4、玩法、相機、碰撞、預警、地形及使用者聲音。未開新音效製作且不要扣點；其餘 AR-110 的代表樣等認可。


## 公開站複驗完成
- 正式 runtime commit `3cb7492b8af759a785213d26e4f9813d6a99b0d9`，Pages Deploy site run 52127958813 completed/success。官方無參數入口 HTTP200，版本 20261227ar107b2。13/13 檔 SHA256 與 Git 完全一致（9 份本輪 runtime 及 4 份石破既有 runtime），[公開 SHA](../art-requests/refs/endless-war-3-4/ar107-runtime-release-b2/AR107_B2_public_sha.json)。
- 完全不攔截網路的公開 Chrome 390 寬 8/8：六房預設 combat 進場、動態及原紅圈 asset/rim/contrast 都成功；scene=ar107-prior 及 scene=old 回退正常（old 無 AR107 材質請求），最終成功案例 0 JS/HTTP 錯誤。雷鼓大廳首次公開全預載遇舊 portrait_yueli_sad.webp 503，原檔直接重試 HTTP200、完整房間重進後成功。未修改音訊/其他資產或假裝初次沒錯。 [公開實際畫面](../art-requests/refs/endless-war-3-4/ar107-runtime-release-b2/AR107_B2_public_live_entry_390.png)／[公開 QA](../art-requests/refs/endless-war-3-4/ar107-runtime-release-b2/AR107_B2_public_qa.json)。
- 風廊中心固定對照仍不代表正常行走；實際 dev 入場已另通過 A/W/D。另由石破部門確認同版本 4-1 正式石破本體、盾牌與動作。非實機手機 FPS 聲明。第三批音訊暫停。
