# 勇氣超人 AR-074-BG1｜全角色動作優化候選

使用者在場景複核後要求優化所有動作，並確認包含所有可玩角色、敵人及Boss。中央／角色動作部承辦Codex；唯讀獨立QA motion_review；工作分支codex/brave-motion-v2。

## 交付範圍與實際方法

28套既有GLB、31種角色／型態、281個執行狀態，另有5骨架的走／跑gait。281包含共用片段、別名與型態，不是281段新原作。以現役骨架動作疊加兩個實際上身關節的起手／重心／延遲收勢；保留原角色網格、腿腳／根骨軌道、片段長度及已知接觸姿勢。沒有生成新造型、Blender原稿或新GLB，也沒有使用付費服務。

- `js/motion-transition.js`：先捕捉已顯示骨架，再停舊actions，以一份可重用常數pose向目標混合。修正crossFadeFrom在淡入途中被中斷時權重跳回1，以及同招reset跳動。最多快照＋目標兩個有效action；結束只留目標。保留time/timeScale/LoopOnce/結尾固定，離場解除binding與uncache。
- `js/motion-polish.js`：31角色／型態獨立骨名與既有演出profile，各族群用不同強度；進攻在已知release時刻回到來源姿勢，不挪傷害／投射事件。週期調整保留首尾，腳與根骨不重寫。來源與重建配方在`assets/source/3d/motion-v2/recipe.json`，逐狀態列GLB片名／來源秒數及SHA256；record65說明方法與限制。
- `js/visuals.js`：只在`motion=new`採用新clip、gait與過渡器，快取鍵分開；其他入口維持現役動作。`main.js`目前路線模式繞過生成gait，候選已接回按碰撞後groundSpeed調步頻的playLocomotion；移動及立即朝向輸入的控制契約不改，避免額外轉向延遲造成倒滑。
- `motion-review.html`／`js/motion-review.js`：31角色、逐狀態、四角度、倍率、暫停與拖曳時間軸、現行版比較、遊戲試玩。玩家走跑使用實際gait；保留起播offset，拖0%與重播一致。共骨架Boss身高用4.4／4.6／3.4實戰數值。studio鏡頭依身高取景，不是遊戲1:1；其他招式預設依原片段長度展示。

## 已完成驗證

1. 新專項41/41通過：31角色逐狀態＋1覆蓋、4過渡／opt-in、5種可玩骨架walk/run足點前後一致。實際模型、原片長、接觸與腳部資料都入測；佛賴弟王spawn另對實際KingWake。
2. 角色部門06自動檢查12/12 PASS；`git diff --check`及Git追蹤模組版本鍵0衝突。同步產生的未追蹤「 2」副本不納入／不刪除；task.py start因此拒絕，已改用手動查庫、department-skills與獨立QA。不能聲稱整個repo總閘門通過。game-library build與逐作狀態／證據路徑核對通過；完整library check停在既有未追蹤技能副本，未刪除副本，也未將這項說成全庫PASS。
3. WebKit主機Apple GPU，390×844：31/31、281/281逐狀態播放、快速中斷及同招重播；零page error、warning、shader錯誤、非有限骨架值。update(0)最大分量差約3e-8；過渡最多2個，收束後1個有效action。合併最新正式分支後已重跑全部31/281與部門閘門。
4. 本地遊戲motion=new：16/16關啟動；15種Boss的54個現役招式入口以原start/update定步進模擬，均走新過渡、骨架有限、無page/shader錯誤。這不是54場真人戰鬥或16關完整通關。最終型態等另外在31/281展示測試覆蓋。
5. 三個可玩角色在實際遊戲觸發跑動、攻擊、閃避、四技能含ult及受擊；確認worker／angel_playable／nightmare_strideRun新gait。第一次固定等待時間的brave ult輸入早於上招收尾，沒有當成功；改等實際free後重驗成功，屬測試修正。
6. 對話outputs/motion-v2提供31角色合集、六段勇氣超人代表樣（待機／跑步／左右拳／衝拳／光束，各三角度）、遊戲操作錄影、31張原圖與JSON。展示MP4為390×844、24fps、無音軌；六段用遊戲動作長度，合集其餘段按來源片長。影片抽查正面／側面拳路及衝拳起手收勢，不等於全281段美術認可。

## 協作與技能

採用共享技能庫92794c7之ozz-animation評估原則（保留Three播放器，未接Ozz runtime）、game-feel分級、character-clips／character-review的體重／接觸／遊戲大小、S05、QA47、gait-phase-floor。沒有為了工具換引擎，2D兔比補間不適用現役3D骨架。
新方法E47「連續中斷的骨架混合與展示時序」已歸檔至skill-library，提交c6c824be7c22020e24e2f097775226e7226d3cd9；檢查0錯誤，保留同時新增的E46內容。逐作適用與實測界線見共享筆記及本repo USAGE。

發布前對齊共用分支f77b6a5：保留最新14關道具／助陣、夜晚及辦公室外觀、11首配樂及3-6金庫變更；未將舊main或其他模組的vw版本覆蓋回去。只改本案入口／visuals快取motion1，其他模組沿items。沒有讀取或播放配樂做動作測試，音訊請求於測試隔離。

## 入口與待驗

- 遊戲候選：`https://littlebow11549.github.io/games/02_brave_guy/?dev=all&motion=new&previewStage=all`，獨立評測存檔、全關選單。
- 模型展示：`https://littlebow11549.github.io/games/02_brave_guy/motion-review.html?motion=new`。
- 正式一般入口全16關材質仍預設新版；新動作僅motion=new。頁面部署與線上回讀結果在後續附記，不用PR成功代替上線。
- 真機iOS Safari／Android Chrome的FPS、發熱、耗電、長時間群戰與玩家視覺認可待驗；沒有接到實體手機。武器／衣物全狀態穿插沒有完整量測。既有敗北過場會接管，未把離線Die當完整敗北實戰驗收。缺die／hit多是合法N/A，不硬造不存在的實戰狀態。
- 製作驗收8項：姿勢調整、過渡修正、實戰gait、自動檢查、瀏覽器複核、公開候選、玩家視覺認可、手機真機驗收。公開成功後6/8＝75%，最後兩項保持待驗，不報100%。

## 公開候選發布完成

2026-12-26，PR #72已合併；runtime發布提交d74219c0a3562311a45ad58575bfbc28d36a9413。[Pages部署51904177055](https://github.com/littlebow11549/games/actions/runs/51904177055) success。公開動作展示與根入口試玩均已回讀，不是只驗本機。

線上WebKit（主機Apple GPU）31型態／281狀態通過；Chromium（主機CPU SwiftShader）抽6型態／79狀態通過，未見page error。兩核心實際選單均16/16按鈕啟用，點選第1關→選勇氣超人→進場，新過渡存在；錢經理officeFan側面切到現行版後，角色／動作／角度保留，legacy過渡關閉。正式不帶參數根入口另以WebKit全16關、Chromium抽1-0／2-1／3-6／4-1確認地板原生_v2.png與新版表面仍在，動作候選不會誤開到正式模式。

實體手機未連接；iOS／Android真機FPS、發熱及視覺認可仍待驗。公開候選已完成，驗收6/8＝75%。對話outputs/motion-v2含8支無音軌MP4、逐角色截圖、完整線上檢查與兩核心實際按鈕操作記錄。最後遊戲操作影片已按合併後14關道具版本重錄，非舊的轉向試作。

同步保留其他遊戲的更新，並修正並行四獸收件更新後catalog的來源hash（8ef40f743935bfcfd9abfc82c81685a193beabd2）；逐作狀態及證據路徑核對通過，整庫檢查仍受既有未追蹤技能副本阻擋，不冒稱整庫PASS。

## AR-074-BG1-D｜全角色新版動作正式預設（最新決議）

2026-12-26使用者明確要求「所有可玩角色、敵人和Boss都套用，不要只在候選模式看得到」。此授權取代前述候選限定決議。一般根入口、直接play及動作展示預設採用新版，無需motion=new、dev或previewStage。

共用useNewMotion只在motion=old回退舊版，URL比較不寫存檔；舊motion=new連結相容。展示頁共用同一判斷，標示正式新版、直接連一般遊戲入口。入口iframe、main、visuals與動作模組快取motion2同步，避免曾看候選的瀏覽器沿用舊模組。所有可玩角色、敵人、Boss與支援均由同一GltfVisual決策接入；不重置進度或解鎖，不改數值、骨架及命中時點。

沿用E47與先前已完成的31型態／281狀態。41項專項與角色部門12/12自動檢查通過；無參數動作展示31/281逐狀態通過，正常根入口以隔離存檔及既有測試API逐關驗證全16關。後續補部署、線上一般入口與舊版比較結果。真機FPS／發熱仍待實體手機，正式轉換不冒稱新真機驗收。

## 正式預設發布完成

2026-12-26，PR #73合併，runtime提交ea30e8706366db2e9bb97be35ccff77750ac2d8e；[Pages部署51906518575](https://github.com/littlebow11549/games/actions/runs/51906518575) success。一般入口 https://littlebow11549.github.io/games/02_brave_guy/ 不帶motion、dev或previewStage，即使用全角色新版動作，iframe只有motion2快取鍵。

發布後WebKit與Chromium手機尺寸各16/16正常進場，主角、支援及各關Boss均有新版過渡；dev=false。無參數動作展示31/31型態、281/281狀態通過，無page error／warning。兩核心另驗motion=old的1-0及4-1可回退；URL比較不寫設定。41專項及角色部門12/12通過，Git追蹤模組版本鍵0衝突。前後場景新版材質、角色解鎖、存檔鍵與正常進度沿用。

本輪正式切換四項（預設與快取、專項檢查、一般入口與全角色驗證、公開部署與回讀）4/4完成。真機FPS／發熱、長時間群戰仍屬待驗項，沒有把主機WebKit／SwiftShader當手機。對話outputs/motion-default含本地與線上逐關JSON、全角色結果及正式交付摘要；不用再將新版描述成候選限定。

## 貼到新對話

接手勇氣超人AR-074-BG1-D，使用者已明確要求全角色新版動作轉正式。不要再稱僅motion=new候選可見。一般入口https://littlebow11549.github.io/games/02_brave_guy/ ，31型態／281狀態預設新版，motion=old僅URL比較；存檔與解鎖不變。讀本交接最新正式決議與發布附記、PLAN及useNewMotion；快取motion2，保留所有其他遊戲更新。真機FPS／發熱仍待驗，不把瀏覽器模擬當真機。


## AR-074-BG1-QA2｜正式全16關動作、控制及效能複核（2026-12-26）

正式入口：https://littlebow11549.github.io/games/02_brave_guy/

新版已是正式預設；本輪無 motion／dev／候選 URL，iframe 的 v 是一般快取版本。未修改遊戲程式與玩家存檔。

## 驗證範圍

WebKit、Chromium 各 16 關 × 3 選角，合計 96 案例；每例可信觸控 tap 普攻與閃避，合計 192 次。後期關卡以既有遊戲 API 直入，隱藏角色僅在隔離測試記憶體解鎖；並非自然解鎖通關。

原始 results.json 的 character 欄誤讀 game.character 因而為 null；迴圈選角與實際 kind 才是本輪角色證據。brave 選角的普通型態是 student／worker，變身型態另於 boss-moves/report.json 逐關核對。

另在 WebKit 逐關將測試角色移至遭遇目標，由正式關卡生成敵人後核對 mixer／transition；完成 16/16 關，並逐關測試勇氣超人變身。這使用位置注入，不是沿路步行通關。
Boss 另經正式入口載入並固定步長呼叫招式 start／update，54 次招式檢查；不是完整 AI 戰鬥、所有階段／死亡過場驗收。
無參數動作展示逐狀態檢查：31 型態、281 角色狀態；檢查骨架有限值、零時長轉場姿勢跳動與 active actions。

## 手機操作相容性

| 核心 | 三選角×四技能 | 搖桿取消 | 暫停／恢復 | 320×568按鍵範圍 |
|---|---:|---|---|---|
| webkit | 12/12 | True | {'paused': True, 'delta': 0.0, 'resumed': True} | True |
| chromium | 12/12 | True | {'paused': True, 'delta': 0.0, 'resumed': True} | True |

按鍵為瀏覽器可信 touch tap；兩核心持續拖曳的相容補測為不可信合成事件，不能稱為 iOS 真實手指測試。Chromium 多指另使用可信 CDP touch：初次誤把搖桿手指放開；multitouch-trace.json 證明正確放開攻擊手指後，搖桿保持 translate(0px,-35px)，隨後 touchcancel 復位。原始失敗保留，未當產品缺陷或偷偷改成通過。

橫向740×360主要按鍵皆未出界。橫向戰鬥可玩；非戰鬥／對話會顯示轉直提示。本輪 WebKit 代表取樣末進入對話，因此 gate=true；Chromium仍在戰鬥，gate=false。這是既有方向規則，不把差異誤稱瀏覽器不相容。

## 主機流暢度（不是手機 FPS）

| 核心 | 16關短取樣繪製 FPS 範圍 | p95 幀時間範圍 |
|---|---:|---:|
| webkit | 30.1–60.2 | 17.0–35.0 ms |
| chromium | 13.1–34.4 | 33.4–91.7 ms |

webkit：Apple GPU；DPR 3；頁面錯誤 0。

chromium：ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)；DPR 2.75；頁面錯誤 0。

每關約3.5秒短取樣：角色普攻／閃避後，透過API額外生成該關Boss；可能包含出場／首次著色器成本、與後續自然敵人並存。未固定敵人數、暖機或品質，不能當標準化關卡排名或最高壓力測試。截圖不計入計時。WebKit 3-2 觸發品質1→0、像素比1.5→1，後續約30FPS；不是全關高畫質60FPS。Chromium SwiftShader為CPU軟體繪製，不能推論Android硬體效能。

代表場景另取樣約30秒，紀錄在controls.json。WebKit末進入對話，該段是混合狀態，不能稱為完整30秒持續戰鬥；Chromium末仍playing。這些均非真機長時間熱穩定測試。

## 自動檢查與缺口

- 動作專項41／41、角色模組12／12自動檢查通過；模組仍有人工證據項。
- 28個GLB、31型態、281個角色／狀態（含共用與別名），另10個程序走跑gait；不是281支獨立新動畫。
- 夥伴助陣四招目前是根姿勢／特效／判傷，未呼叫skill／attack骨架；支援新版idle／rescue／transition不等於助陣四招骨架驗收。
- 音訊已攔截，本輪不驗音訊。沒有實體iOS／Android或真機服務，不宣稱手機FPS、溫度、耗電與多指手感通過。所有方向滑步／衣物穿模、完整死亡與Boss全階段亦未全面驗收。

本輪四項驗收：正式預設／全關覆蓋、瀏覽器操作補測、證據與獨立QA、實體手機驗收；前三項完成後為3／4＝75%，真機待驗，不報100%。

### 貼到新對話

接手勇氣超人AR-074-BG1-QA2，正式入口https://littlebow11549.github.io/games/02_brave_guy/ 已預設新版，只有motion=old比較舊版。讀正式動作交接、results.json、controls.json、multitouch-trace.json、boss-moves/report.json、roles/report.json。不要把WebKit主機GPU／Chromium SwiftShader當手機FPS；真機iOS／Android流暢度、長時間群戰與手感待驗。保留夥伴助陣四招根姿勢設計的覆蓋限制，不誇稱骨架招式全驗收。

原始紀錄已歸檔至 [record66](../../02_brave_guy/assets/records/brave_guy_record66_motion_default_qa.json)，包含保留的測試工具失敗、補測及多指事件追蹤。獨立唯讀QA formal_motion_review 完成覆核，無重大資料不符。遊戲程式未變，本輪不需重新切換預設。


## AR-074-BG1-P｜夥伴四招骨架正式補齊（2026-12-26）
使用者授權直接實作、設為正式及交付手機入口。主責Codex/game-character；分支codex/brave-partner-skeleton；獨立唯讀QA partner_motion_qa。採E47及scene-review。

- 小天使四招以原rig手臂／軀幹關節產生獨立關鍵幀；主角精靈、勇氣精靈四招使用原skin的Body／Wing_L／Wing_R關節，不只搬動root、不改核准造型。沒有借人形骨架硬套精靈。
- partner-assist新增animate回呼；起手、主角精靈大招.225秒變身、勇氣精靈持續展翼與收勢均連接play。clear即使同一模型也明確idle；取消、重入與換關會移除光束。
- 小天使有獨立assistT，說話rescueT不會截斷大招。原傷害、判傷、冷卻、默契規則與解鎖不變。1-0、4-1既有不觸發助陣規則保留，其餘14關正式套用，不需候選參數。
- 正式載入鏈與展示頁統一快取assist1；新模組companion-motion.js、visuals與main接入；不新增GLB或音樂。
- 本地WebKit：14可用關×3選角×4招=168項；Chromium：1-1／3-1／3-5×3選角×4招=36項。透過隔離存檔、敵人位置／HP與默契表注入，走正式updateItems自動判斷，再固定步長查真rig關節變化、finite、clip、收招idle、mixer／transition；不是自然通關或手機FPS測試。
- 12張代表動作實畫與三次出招中換關補測；49/49 Node、角色模組12/12、diff-check通過。獨立QA審查已完成；公開部署／回讀於後續附記。
- 素材與來源：既有GLB及原idle，程序生成關節曲線；母模型、腳部與root軌不變，原先281狀態盤點不含這次新增助陣狀態。測試原件record67，對話outputs/partner-motion。

正式入口 https://littlebow11549.github.io/games/02_brave_guy/ 。本輪功能交付四項：骨架實作、部門及獨立QA、正常模式實際助陣、公開發布與回讀；發布回讀成功後4/4完成。iOS／Android真機FPS、發熱與多指手感仍未驗收，不以主機瀏覽器冒充真機。

### 正式公開回讀完成
PR74合併aa88dfa07799834b750c546b0aae94b175672355；全站後續部署51916713943於7805a3e成功，包含本次全部變更。公開根入口無候選參數讀到assist1；WebKit全14個可用關×3選角×4招168項、Chromium三代表關×3選角×4招36項再驗通過，頁面錯誤0。12張正式出招實畫、三次出招中換關清除光束／回idle亦通過。線上原始資料已追加record67；本輪功能四項4/4＝100%，真機FPS／發熱／多指手感仍分開待驗。中途曾同時啟兩個WebKit造成主機資源競爭，停止額外驗證後按順序完整重跑，不將該等待當成手機效能。可重用方法已補E47，共用技能庫提交521e37222fb2ac70ef5bf23dd02e18562ece6857。

### 貼到新對話
接手勇氣超人AR-074-BG1-P，使用者已授權夥伴四招骨架正式預設。讀本交接最新章節與record67。保留小天使、主角精靈、勇氣精靈既有造型及原傷害時序，companion-motion為真rig關節軌，快取assist1。正式入口不用候選參數；後續只補真機iOS／Android效能與玩家視覺回饋，不要把已交付四招說成未接骨架。

<a id="bg-05"></a>

## BG-05　2026-12-28 可操作角色步態試玩

玩家反映走路姿勢不自然，先處理大學生、上班族、勇氣超人、小天使與惡夢超人五種可操作型態。沿用現役模型和招式。中央、總監及 game-character 由 Codex 負責，game-qa 由 review 獨立複核。基準 8c26345，交付 [codex/brave-gait 的 fe5c380](https://github.com/littlebow11549/games/commit/fe5c380bbe91cf87ded24b68f48464f061d701c8)，版本 20261228gait1。共用紀錄同步預設分支，遊戲程式只在試玩分支。未發布。

- **操作入口**　從試玩分支以 HTTP 提供專案根目錄。[步行](../../02_brave_guy/motion-review.html?gait=next&role=brave&action=walk&view=side&v=20261228gait1)、[跑步](../../02_brave_guy/motion-review.html?gait=next&role=brave&action=run&view=side&v=20261228gait1)、[1-1 全開試玩](../../02_brave_guy/?dev=all&gait=next&previewStage=1-1&previewCharacter=brave&v=20261228gait1)。檢視器可選角色、角度、慢速和逐格，右上角用 gait=current 對照既有步態。遊戲輕推搖桿步行、推到底跑步。移除 gait=next 即回原設定。請勿把這組參數直接加到未部署的正式站當作驗收。
- **實裝**　主角初始及延遲載入都標為玩家，另存步態快取。依碰撞後位移與骨架腿長調整步頻，縮步、平衡肩胯、調整支撐膝和抬腳，行走時頭部起伏從腿長的 16～23% 降至 8.6～10.5%。勇氣超人跑步髖部到頭部的前傾由 31～32° 收到約 12°。四套會拉扯衣袖的模型在走跑使用獨立蒙皮，停步及攻擊期間逐步回復。共用敵人、招式判定、移速、存檔、關卡與 GLB 原檔均維持原狀。
- **驗證**　試玩分支跑 `node --test --test-concurrency=3 02_brave_guy/tools/*.test.mjs` 共 370/370 通過。新增 [11 項測試](https://github.com/littlebow11549/games/blob/fe5c380bbe91cf87ded24b68f48464f061d701c8/02_brave_guy/tools/player-stride.test.mjs)，涵蓋五骨架雙腳支撐、重心、膝角、手腳反相、蒙皮還原與中斷。總閘門 03～12 自動檢查通過，01、02、13、14 無自動檢查，未報全閘通過。Chromium 390×844 模擬，五角走跑、急停、出招、回跑及無參數對照完成。1-1 固定種子 19 和 60 Hz 前進，勇氣超人第 14 與 22 幀 z 分別為 36.9933 與 35.8467，與原版相同。同鏡側面圖在對話提供。
- **獨立複核**　五角色九組跑轉攻擊，過渡首幀頂點位移為零，出拳完成再跑最大位移約身高 0.3%。急停和攻擊恢復原蒙皮均經過修正。細看小天使衣襬與惡夢超人手肘仍有少量頂點跳動，留待實機複驗。不可將頭部起伏或骨架漂移量視作每個鞋底頂點的離地量。
- **LIB-01**　已查共用庫與遊戲收件庫，採 E30、E47、threejs-gltf-loading、game-feel、scene-review、threejs-qa-release。新方法已補入 [E30 共用技能庫 df0dbd5](https://github.com/littlebow11549/skill-library/commit/df0dbd5)，採用證據更新於 game-library/USAGE.md。未收新外部範例、影片、圖檔、模型或音樂。
- **進度**　BG-05 ████████░░ 80%（8/10）。已完成舊版取樣、五骨架步態、擺臂與重心、蒙皮、動作過渡、同鏡對照、實戰與自測、獨立複核。待玩家驗收及實體手機複驗，尚未變更正式預設。

### 貼到新對話

接手《勇氣超人》BG-05，讀動作交接與 codex/brave-gait 的 fe5c380。五種角色步態已可試玩，待玩家驗收與手機實測，正式版維持原設定。

<a id="bg-05-live"></a>

## BG-05　2026-12-28 核准五角色步態正式發布

玩家已認可試玩版，指定五角色走路及跑步直接推正式，並交付全關卡測試。中央與總監、game-character 為 Codex，game-qa 獨立複核 review。由預設分支 b44dda6 套入核准版 fe5c380，發布分支 codex/brave-gait-live，正式程式 [c008150](https://github.com/littlebow11549/games/commit/c008150685c176abe2df33963a0f021d8e40aa11)，快取版本 20261228gait2。

- 一般入口與全開入口都使用新步態。大學生、上班族、勇氣超人、小天使及惡夢超人的 player-stride.js 與 player-skin.js 和核准版本逐位元相同。舊對照用 `?gait=old`，保留先前的 `?gait=current` 對照連結和 `?motion=old`。原移速、命中時序、存檔、關卡及敵人不變。
- [正式遊戲](https://littlebow11549.github.io/games/02_brave_guy/?v=20261228gait2) · [全 16 關選關](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=all&v=20261228gait2) · [步行](https://littlebow11549.github.io/games/02_brave_guy/motion-review.html?role=brave&action=walk&view=side&v=20261228gait2) · [跑步](https://littlebow11549.github.io/games/02_brave_guy/motion-review.html?role=brave&action=run&view=side&v=20261228gait2)。
- 本機 371/371 Node 測試、閘門 03～12 全通過。01、02、13、14 無自動判定，使用核准紀錄、同版對照、部門與獨立複驗及部署回讀。獨立 QA 在六種入口載入五套真實 GLB 共 30/30，含走跑、急停、攻擊及共用骨架隔離。瀏覽器測試先等變身爆發動作結束，再驗移動與停步。技能庫 df0dbd5，沿用 E30、E47 與 threejs-qa-release，無新外部收件及技能。
- [GitHub Pages 52216805089](https://github.com/littlebow11549/games/actions/runs/52216805089) 部署成功。18/18 公開網址內容與本地逐位元相符。GitHub 提示網站封裝大於 1 GB、現用 Actions 版本的 Node 20 已棄用，本次部署未受阻。
- 正式站 Chromium 390×844 觸控模擬，直接進選單 16 關全啟用。截圖後暫停重繪，分別於 1-1、3-1、1-4 測五種角色的實際動作、倍率及停步。一般存檔預置只過 1-0，測完原值未變，回一般入口只有 1-0、1-1 可選。另啟正式站 WebGL 於 1-1 送出前進輸入，勇氣超人跑步實畫與第 14、22 幀座標符合核准版本。
- BG-05 █████████░ 90%（9/10），玩家已驗收並已正式發布，尚待實體手機複測。保留已知的惡夢超人手肘、小天使衣襬過渡輕微變形觀察項。

### 貼到新對話

接手《勇氣超人》BG-05，五角色走跑已在 c008150 正式上線，請依動作交接複測實體手機。

<a id="bg-05a"></a>

## BG-05a　2026-12-28 小天使衣襬與惡夢超人手肘

玩家要求與五種角色步態一起直接推正式，交付全關卡選單。中央、總監及 game-character 承辦 Codex，獨立 game-qa 複核 review。分支 codex/brave-skin-live 基於預設分支 44005b1。沿用原入口標題多語設定、走跑速度、招式判定、非玩家角色和一般存檔。快取 20261228skin1。

- **實裝**　02_brave_guy/js/player-skin.js 在綁定姿勢分離小天使裙襬和大腿，腰帶固定，裙襬前緣隨左右腿漸變。惡夢超人兩側袖口、肘彎及上臂重新分配骨骼權重。js/visuals.js 在兩者起跑、急停、攻擊與重新移動時從當下比例銜接。過渡時保留原修形軌，遇四骨上限先淡出較弱權重，修正浮點加總造成的微小負值。原 GLB、出拳片段與其他角色素材不變。
- **載入鏈**　index.html、play.html、motion-review.html、js/main.js、js/visuals.js 及 js/motion-review.js 更新快取鍵。一般入口與測試入口皆使用新版。既有舊版對照參數不變。
- **自驗**　tools/player-stride.test.mjs 增加四項測試，走跑各 36 時點，檢查綁定姿勢選區的網格邊額外拉伸與中途反向。惡夢雙肘區跑步最大值由身高 7.985% 降至 1.718%，小天使腰及衣襬區由 3.189% 降至 1.396%。同鏡正側背面複查抬膝與擺臂。Node 測試 375/375 通過。閘門 03～12 自動檢查通過，01、02、13、14 無自動判定，保留人工紀錄。本機 Chromium 390×844 觸控模擬已驗五角色實戰走跑、停步、16 關選單及存檔隔離。
- **獨立 QA**　實際 GLB 五種角色九組跑轉攻擊、回跑，另查兩角色急停與出拳途中改走再跑。兩角色 11 組過渡權重含 0.2、0.8 邊界均非負。100 相位量測惡夢 13242–13247 邊額外拉伸由 7.98% 降至 0.37%，小天使 11700–11716 邊由 3.73% 降至 1.16%。這是指定兩條邊的數值，整區最大值見自驗。NPC 原網格未變，學生、上班族、勇氣超人各九個過渡取樣權重與索引逐值相同。
- **LIB-01**　查預設分支、技能庫、收件庫與既有交接。採 E30、E47、scene-review、threejs-gltf-loading、game-workflow、threejs-qa-release。更新 game-library/USAGE.md。方法已同步至 [共用技能庫 E30 c24ecaa](https://github.com/littlebow11549/skill-library/commit/c24ecaa)，檢核零錯。無新外部收件、影片、素材或缺件。
- [正式入口](https://littlebow11549.github.io/games/02_brave_guy/?v=20261228skin1) · [全 16 關選單](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=all&v=20261228skin1) · [小天使斜前方慢動作](https://littlebow11549.github.io/games/02_brave_guy/motion-review.html?role=angel_playable&action=run&view=three&speed=0.5&v=20261228skin1) · [惡夢超人側面慢動作](https://littlebow11549.github.io/games/02_brave_guy/motion-review.html?role=nightmare&action=run&view=side&speed=0.5&v=20261228skin1)。
- **公開發布**　[02b684d](https://github.com/littlebow11549/games/commit/02b684de1dff7288630240f2be85506f415a65ba) 已推預設分支 claude/fervent-ride-4h0vjm。[Pages 部署 52219850606](https://github.com/littlebow11549/games/actions/runs/52219850606) 成功，18/18 公開入口及程式網址內容與提交一致。網站封裝超過 1 GB 及 Actions 的 Node 20 棄用警告未阻擋本次部署。
- **正式站複驗**　Chromium 390×844 觸控模擬直接列出 16 個可用關卡。首輪切換惡夢超人時兩張圖集回應 502，一個英靈模型回應 403。重新讀取三檔及兩角動作 GLB 均與原檔一致。全新瀏覽器重測五角走跑、停步、16 關選單通過，無 HTTP 或頁面錯誤。預置只過 1-0 的一般存檔保持原值，回普通入口只有 1-0、1-1 可選。沒有逐關通關。
- **實畫與操作**　另從正式站以 1-4 [小天使](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=1-4&previewCharacter=angel&v=20261228skin1) 及 [惡夢超人](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=1-4&previewCharacter=nightmare&v=20261228skin1) 開場，在場內關閉出怪，送出 W、J 實際按鍵事件驗證前進、攻擊、回跑及鬆手停步，WebGL 無錯誤。於碰撞前取樣回跑，避免碰牆誤判。已檢視兩角色半速頁與正式站同鏡近拍。
- BG-05a █████████░ 90%（9/10），已上線及完成正式站複核，仍待實體 iOS／Android 驗證。

### 貼到新對話

接手《勇氣超人》BG-05a，codex/brave-skin-live 的 02b684d 已正式上線，請依動作交接複測實體手機。

<a id="bg-06"></a>
## BG-06 五套走路與攻擊、逐角拉伸檢查（2026-12-30）

中央、總監、game-character 承辦 Codex，game-qa 由 review 獨立複核。玩家指定五角色各自設計走路、攻擊，走跑自然轉招，逐模型查拉扯，直接更新正式並給全關入口。分支 codex/brave-attack-live，基準 5b38e16，遊戲 02_brave_guy，版本 20261230attack3。依 PLAN 及 LIB-01 調用 E30 步態與 E47 中斷混合，已同步[共用方法 bbf79e8](https://github.com/littlebow11549/skill-library/blob/bbf79e81eb6ece4edc3a6a6f1bf331ddd94e342b/notes/games/handoffs/2026-12-26-interrupted-animation-blends.md)與逐作紀錄。沿用既有角色 GLB、貼圖與音效，無新增原件或媒體缺件。

- js/player-stride.js、player-attack.js、protagonist-punch.js、punch-arm-path.js、motion-transition.js、visuals.js。學生小快步直拳、上班族穩步轉肩勾拳、勇氣闊步沉身重拳、惡夢低身交替速拳、小天使輕步雙手施法。出招時保留離場步相，手比腳提早完成銜接。保留移速、攻擊判定、戰鬥時鐘與關卡規則。index、play、motion-review 及 js/main.js、motion-review.js 同步刷新入口。
- js/player-skin.js、skin-seams.js。袖口、手腕、衣襬、髮尾、英靈翼根、龍爪及部分敵人衣物在幾何副本上修正。假森及假忙森拆開手套與褲側並補內面，沿用原圖色塊。1-4 惡夢首領沿用原攻擊軌並獨立套用手套修正。近看補面邊緣仍可能有小折角，換 GLB 須重驗權重、分界與貼圖。
- [31 角慢放檢查表](2026-12-30-BG-06-review.md) · [逐角彙總](2026-12-30-BG-06-roles.csv) · [逐動作數值](2026-12-30-BG-06-details.csv)。遊戲目錄執行 `node tools/check-motion-mesh.mjs`，另以 `NPC=1 node tools/check-motion-mesh.mjs nightmare` 測共模首領。31 種角色 308 段，各取 25 相，另 1-4 首領 15 段。最大額外邊長相對身高 30.066% 降到 9.442%（幹譙龍 skill3），超過一成 30 段降到 0。這是極端拉伸篩查，未涵蓋所有視角與相鄰取樣間的短暫穿模。
- game-qa 獨立量測 2,089 次切換及全 308 段。覆核同鏡走跑、出拳與手套補面。檢視器強制在小天使 skill2 中途切 hit 時手部移動仍快，正常戰鬥不會強制切換。新增 tools/player-attack.test.mjs，遊戲全套 452/452 通過。gate 03～12 自動通過，01、02、13、14 無自動檢查，依本工單、同鏡比較、獨立 QA 和部署回讀分別核實。
- [全 16 關](https://littlebow11549.github.io/games/02_brave_guy/?dev=all&previewStage=all&v=20261230attack3) · [動作逐格檢視](https://littlebow11549.github.io/games/02_brave_guy/motion-review.html?role=nightmare&action=attack2&view=side&v=20261230attack3)。本機手機視窗已驗全關、五套步態轉攻擊、一般存檔隔離。

追加正面複查。首批 8ec39bb 已由 3447d0e 與道具更新合併，保留其動作無關修改。對 31 角各取拉伸最高的姿勢，再以正面慢放複核抬手、跑步及技能。夢魘超人手指、地獄超人褲側、錢經理裙側與文件、加班鬼及王的手套、藍教頭及藍經理衣袖有連片拉扯。按連通區清除跨肢權重，補足手套與服裝共用的內面。工具加記超過身高 2% 的邊數，複測未超過 10% 的連片變形。game-qa 再驗 NPC，局部動作有小幅增長，已重新調校並複看。加班鬼王普攻峰值 4.46%，極近看袖底與文件仍有小折角。新增 7 項回歸測試。已同步[共用庫 d8d0b82](https://github.com/littlebow11549/skill-library/commit/d8d0b829ef6c9a5df4fbb5b0176a91283d3e706f)。

側面檢查 31 角各自連片變形較多的姿勢。bfb5a71 之後另修最終型態夢魘超人出拳時手套、披風受腿部牽拉，披風下兩片改由圍巾骨帶動，並補惡夢超人對話與受擊時的手套。兩角再驗 34 段，峰值分別降至 2.341% 與 3.429%。同一版新增兩項回歸測試，保留 4-1 直接打王。

獨立補驗最終王與惡夢超人玩家、首領共 49 段，每段 37 相，另驗 16 組切換。最終王第二拳同幀超過身高 2% 的邊數峰值由 760 降至 0。31 角慢放表共 45 個動作連結，角色與動作鍵均核對。

### 正式站

角色提交 aaeaae8 隨道具更新合入 401c27c，[Pages 部署成功](https://github.com/littlebow11549/games/actions/runs/52664229000)。遊戲入口與動作版本 20261230attack3，主程式 20261230all2。合併後遊戲測試 452 項全部通過。22 個公開網址與發布檔案逐一比對一致。

正式站 Chromium 390 × 844 觸控視窗已核對 16 個關卡按鈕可選、測試與一般存檔隔離、五角走跑轉攻擊。1-4 以鍵盤事件與 WebGL 複測小天使及惡夢超人跑步、攻擊、回跑與停步。4-1 開場只出現一名夢魘超人，無狂潮佇列。慢放頁實測最終王第二擊、惡夢第二擊、小天使步行、錢經理召喚，四分之一倍速與角色、視角、動作均正確。未逐關全程通關。

BG-06 █████████░ 90%（9/10），待實體手機複驗。

### 貼到新對話

請接手《勇氣超人》BG-06，先讀預設分支 AGENTS.md、game-library/README.md 與最新交接。分支 codex/brave-attack-live，正式版 401c27c 已發布，請用實體手機複驗走跑接招和模型拉伸。
