# 遊戲中心三語、Logo 與《無盡之戰》大招評測
日期：2026-12-12（台灣）
 
- 首頁只提供繁中／English／日本語。輪播與收藏卡共用 `assets/js/hub.js` 的 3×3 Logo 對照。各遊戲內原本的語系、存檔、收藏鍵和入口不動。
- 新增「記憶水晶」繁中、日文、「勇氣超人」英文共 3 個透明 640×330 SVG，字已轉輪廓。保留另外 6 組既有標誌，包括《無盡之戰》三語及勇氣超人既有日文。
- 《無盡之戰》快速評測每進一關由資料表給滿共鳴，正式模式仍為 0。評測選單可試播六位角色，也可預覽神焰・畢方；1-2 一鍵結算保持朱厭巨獸戰入口。
- 衛焰沿用定案圖；沈霆、白芷、月璃、海瀾、石破沿用 AR-040 原 1672×941 構圖，已接上各自實戰單人大招，三語字卡由程式呈現。各圖僅做完全無損 WebP，逐像素比對通過。原案為審稿構圖，並非總監已複審定案；神焰・畢方無現役戰鬥觸發，只接評測預覽。合力技、戰鬥計時、傷害和解鎖不變。
- 前一版 GitHub Pages 的 deploy 步驟逾時，非大招圖片遺失。此次 Pages 改為略過勇氣超人的概念／角色設定參考圖與備用技能母檔（約 78 MB 原始檔案），只影響公開發布包；Git 原檔、正式遊戲使用的貼圖與音訊都保留。公開頁須以實際版本 `20261212hubult3` 核對，不能只看推送或 build 成功。

## GitHub Pages 發布逾時排除
[前一批發布](https://github.com/littlebow11549/games/actions/runs/48844028968) 建置完成、部署逾時。重新逐一核對運行時的 HTML、JS、CSS 及資料配置，再把 80 件確定不經遊戲載入的母檔、舊審稿與備用完整版模型排除於 Pages 輸出；所有檔案原封留在 Git。總樹依排除規則估算，公開輸出未壓縮素材由 1,051,862,797 位元組降至 923,688,894 位元組，非 Git 倉庫體積。無盡之戰新大招全部保留；勇氣超人運行版模型、所有場景、過場、音樂、介面、手持裝置圖示與技能舊版保護圖集不動。公開網址換版仍以實際回應驗收。

## 中央車站過橋與前兩關碰撞

接續 32f91ab，版本 20261212b1。這批接 AR-046、051A 通行複驗。保留本頁前批的遊戲中心三語、衛焰定案大招、其餘大招審稿狀態。OP、場景模型、互動物件及首領模型由原分工續做。合併請保留共用版本號的後續遞增。

- 在原 1-1 地圖從運河北門 x=67 往管制塔直走，步長 0.1 時停在 z 約 35.9，北段中心偏到 x 約 68.67。另在廣場東牆 x=49.8、z=48 清場後連往西走都被碰撞擋住。原測試只核對地板和靜態中心線。
- `03_endless_war/js/combat/party.js`、`js/combat/stage.js` 在前兩關讓直推受阻的普通走路沿短橋折角側移，仍逐步驗牆。封門與解封使用相同隊伍移動半徑及實牆、鎖門檢查。單向捷徑在房間門檻攔截逆行，修復小步走過門外判定的問題。地圖與 GLB 沿用既有資產。
- `js/ui/minimap.js`、`js/ui/quick-pass.js`、`js/main.js`、`i18n/{zh-Hant,en,ja}.json` 由遊戲載入同一套三語字典。依現行一鍵結算與七種預覽操作更新快速評測測試。合力技改等到切換及施放生效再驗收，避免軟體繪圖環境固定等候 150 ms 取到前一幀。
- `tools/tests/load-budget.test.mjs` 的舊通用 2 MiB 限制會拒絕五張已交付無損戰鬥圖。僅白芷、月璃、海瀾、石破及神焰的 composition 依各自既有位元組數限額，其他圖片沿用 2 MiB。首屏維持 5 MiB，`tools/qa/slice-smoke.cjs` 增查首屏不得請求 ult-gallery。沒有改圖。兩關冒煙測試累計網路量約 35.9、34.7 MB（含音樂及首屏）；尚未單獨驗證關卡淨載入預算。
- 本機 `node --test 03_endless_war/tools/tests/*.test.mjs tools/tests/i18n-langs.test.mjs` 通過 177 項。新增 `tools/tests/bridge.test.mjs`，逐段測兩關 25 條路徑及回程、鎖與單向規則、3 種步長與 3 種方向偏差、換人、牆邊清場。slice-smoke 通過，包括 390×844 一般選單進關與 844×390 戰鬥。
- Chromium 行動尺寸、軟體 WebGL、評測模式加速擊敵，沿路行走不跳房。1-1 從月台經廣場、運河，在運河北門用模擬觸控直推到塔內。取得 floodlight 後走單向捷徑回廣場，進大廳擊倒首領與巢核，結算 win。1-2 從檢查站經大道、西廠、回大道、管廊、壓力槽、冷卻塔、休息站至中庭，依序取得 valve1、valve2、card，喚醒 beast01 並結算 win。兩次頁面錯誤為零。
- 發布前公開站仍為 20261212zhuyan3d1，舊工作 48847687353 排隊中。發布後請核對 js/version.js 至少包含本次修正，再從公開入口重走上列路徑。iPhone 真機、一般難度全程真人戰鬥、整關美術及物件狀態仍待驗收。

## 全圖評測與大招字型

20261212b2，接在遊戲中心圖示修訂 80927af 後。基準版 b1 的 Pages 48916154708 已成功，正式站 1-1 觸控過橋及 1-2 路線測至結算，有加速清敵，未以傳送代替走路。b2 隨本次提交送 Pages，發布完成須查 js/version.js 及線上操作。未向其他對話發送通知。

- [中央車站大招連播](https://littlebow11549.github.io/games/03_endless_war/?quickpass=1&stage=1-1&show=ult) 按試播，依序看衛焰、沈霆、白芷、月璃、海瀾、石破、神焰・畢方。繁中手機版逐張在對話展示。衛焰是核准對照，其餘六套待使用者確認。依守則只在 quickpass 或 dev 評測套用新設計，正式預設與其他對話製作的選單、出擊、OP 保留。勿以舊白字卡替換。
- 03_endless_war/js/ui/ultimate.js、presentation.js、css/game.css 共用手機斜幅、近景取景、震入／停頓／收招與減少動態。沿用 assets/runtime/ui/ult-gallery 的衛焰繁中合成圖及既有 1672×941 構圖，沒有重畫人物。原圖未提供可編輯字型。tools/art/ultimate-type.py 由 Noto Serif CJK TC Black 生成 EW Strike 招名子集，重畫九、天、文、女、方、岳及調整其餘漢字輪廓。字檔、來源、授權獨立置於 assets/runtime/fonts，避免混進圖集。六套文字使用三語表。雷紫、狐綠採角色色，月璃紫金、海瀾海藍、石破琥珀、神焰赤金按畫稿取色。字、殘影和切線同色。播出時暫停底景重繪，避免慢機先播完動態。
- [全圖評測](https://littlebow11549.github.io/games/03_endless_war/?quickpass=1) 使用記憶體存檔。js/ui/review.js、story.js、quick-pass.js、stage-keyart.js、js/main.js 及 js/kaiju 串起六區十一關。可選劇情連播或指定章節、巨獸戰。前兩關有地城，後九關走劇情評測。24 張靜態 CG、72 句繁中、七次大招、六次決戰，5-2、6-1 戰後續播。朱厭以外仍是既有原型場景。尚未找到另列 14 支動畫的完整交付，勿混計 OP。正常模式不開放後段。
- data/story/review.zh-Hant.json 與 assets/review/chapters/cg20～24.webp 分開放置，避免正式劇情清單引用後段。五張由原圖無損轉出，像素差為零。僅評測讀取，靜態網址本身公開。更新劇本後執行 node tools/story/build-public-story.mjs --check。
- js/core/input.js、game.js、js/kaiju/stage.js 優先讀實體鍵，處理輸入法、失焦、快捷鍵與按鍵釋放。方向鍵或 WASD 移動，J 攻擊，Shift／空白閃避，K／R 技能，F／L／O 大招，Q 召喚，E 互動，Tab 或 1～3 換人，T／Y 換目標，Esc／P 暫停。決戰依提示使用 F／J、方向、1～3 與空白。
- 本機 179 項測試通過，slice-smoke 通過。Chromium 模擬 Mac 鍵盤和手機尺寸，測試切人出招、七套連播、1-2 結算銜接、全劇情逐句、進入六場後略過並返回地圖。尚未驗證實機 Mac Safari、iPhone 或六場逐一自然勝利。新增檔案的 SHA256 如下。

~~~
caed7a59057f22b304f64126404cb0b3a74c93080647b3efe5ffeed39277328f  03_endless_war/assets/review/chapters/cg20.webp
226afcfb447ad050cf9bd47e35e9b99483cce2282d82a1305ed2d2e608b0efa9  03_endless_war/assets/review/chapters/cg21.webp
0fdd390d755ee742e8f3cd99bc58287b9d023b3c4218ff40beabf27fdb9a52df  03_endless_war/assets/review/chapters/cg22.webp
20b5d0f817270a10b5b0cc8d92aa03066dc8f30f6050a7ae478b556d13386855  03_endless_war/assets/review/chapters/cg23.webp
756908cb8155f3e33ab0675c641f3e0759dd73f19b2fc55338bc0a842a3c983b  03_endless_war/assets/review/chapters/cg24.webp
f909281a94f0d82fb7a64c381ce209e46f098305f55d5fc3b1c8671eb61c1e82  03_endless_war/assets/runtime/fonts/ew-strike.otf
~~~

## 繁中大招藝術字

20261212b3，承接 7a5c140 及其他對話更新遊戲中心的 0f12d30。b2 Pages 48919021303 已成功，線上驗過 24 幕、七招、六戰入口及鍵盤。b2 繁中套字被退回。使用者要求「直接做藝術字」，已在對話展示新六款及手機戰鬥對照。整體入場、字形及位置待使用者驗收。原始截圖衛焰「畢方焚天」未改，其他角色沿用既有插畫。請勿把此批推成正式預設或把 b2 字型宣稱為定案字。

- [直式評測連播](https://littlebow11549.github.io/games/03_endless_war/?quickpass=1&stage=1-1&show=ult&lang=zh-Hant) 點「試播大招」。js/ui/ultimate.js、presentation.js、css/game.css 依語系和招名顯示單一圖層。與角色構圖一起預載，等圖片解碼再試播。載入失敗、其他語種保留舊文字備援。遊戲面板內字寬 76%、左 4%、頂 50%、傾角 -3°，較初排上移 3% 避免壓底邊。OP、其他對話的遊戲中心及角色數值不變。
- 03_endless_war/assets/source/pic/ui/ar044/endless_war_ultimate_titles_zh-Hant_v3.png 為生成原圖 exec-41101ccd-14f2-48f4-aa1a-8200bef880ef.png。參照 cutin-approved/weiyan-bifang-fentian-user.png 的斜勢，以繁中六款一組保持一致，提示重點為前傾尖筆、金屬亮面下緣、厚黑投影、分角色色、透明底、無底牌。原生 RGBA 1536×1024。兩欄三列依序為沈霆「雷霆萬鈞」紫、白芷「九尾天狐」綠、月璃「聖女的奇蹟」紫金、海瀾「文鰩潮嘯」藍、石破「旋龜鎮岳」琥珀、神焰「神焰・畢方」紅金。招名依 i18n/zh-Hant.json，未改劇本文字。圖像中繁體筆畫高度風格化，請逐字複審，尤其龜、岳、鰩、嘯。
- node tools/art/split-ultimate-titles.mjs 從 x=0/761、y=44/360/676 分件至 assets/runtime/ui/ult-gallery/title_{角色ID}_zh-Hant.png。左欄 761×316、右欄 775×316，六份均已比對 RGBA 相同。180 項測試通過。Chromium 手機尺寸連播核對各圖解碼、舊字層隱藏與接關。測試核對語系表與圖檔格式，無法自動保證藝術字筆形。未測實機。b3 隨本次提交送 Pages，請依 js/version.js 確認實際部署。未向其他對話發訊。
~~~
60ab689e27ab4c95599ec7faf1b35f4dc1db7e84f25e67562f0ab688e135852d  03_endless_war/assets/source/pic/ui/ar044/endless_war_ultimate_titles_zh-Hant_v3.png
dde7b57e4f6166cbf64a3e5d5f96d91f12a14b0a24a05e37c20fb021b82db0ae  03_endless_war/assets/runtime/ui/ult-gallery/title_baizhi_zh-Hant.png
68e159c1150264908c98ae58f5bd30aaf1f1ee839065a99d6a0042584286832f  03_endless_war/assets/runtime/ui/ult-gallery/title_divine_zh-Hant.png
bc37940affc8cda7def4d9188f777d76b0c4fab7141b48fd79e6f1626984f5c7  03_endless_war/assets/runtime/ui/ult-gallery/title_hailan_zh-Hant.png
f853f28582d4f3ca4b78556b302842d2f72410a77fa2d25862492e17009ec6b2  03_endless_war/assets/runtime/ui/ult-gallery/title_shenting_zh-Hant.png
d5259e28a13c208b32577cb437b63b428c7b4fbb46aac77adff5ec308d377b31  03_endless_war/assets/runtime/ui/ult-gallery/title_shipo_zh-Hant.png
dd15929ef232d9ccaeb5f348898bbc37be7e8f30035ee57021009f66d788b641  03_endless_war/assets/runtime/ui/ult-gallery/title_yueli_zh-Hant.png
~~~

## 正式大招與朱厭決戰

2026-12-12，遊戲版 20261212b4。使用者確認 b3 藝術字並要求「套入遊戲吧」「還有過場」「這邊也要接上巨獸戰鬥」。本次取代 b3 限評測的決定，保留衛焰原圖、原出擊頁、OP 和角色解鎖條件。未改遊戲中心。

- `03_endless_war/js/ui/presentation.js` 統一正式戰鬥、劇情、巨獸支援與評測的演出。繁中用 b3 六張透明 PNG，英日沿用原語系字稿。CG05 同步及五名支援依角色觸發，保留減少動態設定。
- `js/combat/stage.js`、`js/core/game.js`、`js/kaiju/` 讓 1-2 喚醒朱厭後先播直式過場，接橫式可玩決戰。正式玩家可略過六格，須贏得決戰並離開才結算存檔。落敗可再戰或回選單。評測允許略過戰鬥，快速過關不寫正式進度。結算仍可重播。其餘五場按原評測劇情串接，未開放未完成的正式關卡。
- AR-049 使用 `assets/source/pic/cinematics/endless_war_kaiju01_city-transition.png` 原始 2×3 分鏡，每格 512 方形內縮 6 px，無損轉存 `assets/runtime/bg/kaiju01/intro-{1..6}.webp` 各 500×500，像素比對差異為零。六格約 6.85 秒。原單 14 支動態影片仍待補核，巨獸戰既有灰模仍在。
- 本機 181 項測試通過，17 張巡檢無程式錯誤。Chromium 直式 390×844 跑 1-2 快速通關、六格自動播放、轉橫 844×390、沈霆支援字稿、對擊、評測略過、結算接 CG07。另驗 `?quickpass=1&show=city`、Esc 跳過過場、返回地圖。全劇情評測走過六場入口，未驗六場自然獲勝。未驗 iPhone 實機。提交時待 Pages 部署確認，勿僅憑 Git 提交判定公開版已更新。

## 彈窗按鈕與橫式大招

2026-12-12，依使用者「先上」指示，先發布 b4（a085081，GitHub Pages 48921986906 成功）。公開站 Chromium 讀到 b4，已走 1-2 一鍵過關、六格、轉橫、沈霆支援、略過、結算、CG07、朱厭直達與回地圖。本機另以開發模式走過兩閥門與門卡，輔助擊倒後喚醒，確認進入決戰。正式模式本機以測試注入加速進場並調低血量，落敗沒有通關、再戰獲勝離開後寫入 1-2。WebKit 行動模擬第一次崩潰，兩次重驗過場與決戰流程成功，尚缺 iPhone、Mac 實機。

20261212b5 為使用者要求的第二次獨立發布，沿用指定第 4 張主選單樣式。範圍均在 `03_endless_war/`。

- `css/game.css`、`js/ui/hud.js`、`js/main.js` 的出擊簡報、勝敗結算、暫停操作列共用開始遊戲按鈕的漸層與切角，兩鍵等寬，單鍵滿寬，返回箭頭反向，危險確認保留紅色。朱厭再戰入口同樣使用金色。保留原角色排布、主選單、出擊選單和按鍵行為。
- 同一 CSS 移除互相覆蓋的寬度規則，七張大招以螢幕短邊 94% 為基準，上限 530 CSS px，寬高 184∶128。橫式兩側淡入光軌，保留原取景和文字。無新增圖檔，OP、模型、戰鬥數值與存檔不動。版本來源 `js/version.js`。
- 本機驗證 390×844 與 844×390 切換時七張皆約 366.6×255.0，320 寬繁中、英、日的簡報、暫停、確認、勝敗均等寬。17 張巡檢無程式錯誤。未實機驗證。b5 提交時待 Pages 部署，應核對公開站版本再複驗。

## 20261212c1　先交共鳴守護靈與評測資源

- 使用者指定消耗 100 共鳴值的個人大招與切換後 2 秒合力技。保留 Q 獸魂、原本的衛焰人物圖、DOT 83f5610 的畢方 V2 和出擊流程。新美術限評測，待本人核定再移入一般模式。
- 入口為 03_endless_war/?quickpass=1&stage=1-1&show=spirits。遊戲中按 F 或點大招。評測下拉可點名六個個人技和五組合力技。後三人只有演出評測，未取代正式三人編成。原有七套人物連播保留。
- js/ui/presentation.js、ultimate.js、review.js、quick-pass.js、css/game.css 負責首拍人物、次拍靈獸與合力同框，橫直共用 184×128 比例。減少動態時保留靜態靈獸。繁中用獨立透明字，英日共用 SVG 在地文字。
- assets/source/pic/ui/ar044/ 的 endless_war_resonance_v1.png 為共鳴共用母圖，1254 方圖兩欄三排，依序衛焰、沈霆、白芷、月璃、海瀾、石破。沿用六張精靈設定，提示方向為斜俯衝、右上眼神、左下留招式字、少年漫畫硬邊和屬性逆光。格內四周各收 2px，623×414 WebP 無損。endless_war_bond_titles_zh-Hant_v1.png 1536×1024，兩欄三排前五格依 resonance.json 順序，末格備用。endless_war_bifang_title_zh-Hant_v1.png 2172×724 為衛焰靈獸第二拍專用。繁中招名採斜體硬黑邊與雙色金屬亮面。tools/art/split-resonance.mjs 記錄格位、跑 RGBA 比對，輸出 assets/runtime/ui/ult-gallery/。字左下，主圖中心，雙圖以角色個別偏移補正。
- js/core/game.js、combat/party.js、summon.js、bless-fx.js、kaiju/index.js、stage.js 只在 quickpass=1 或 dev=all 常滿共鳴與我方五格能量，免技能、換人、閃避、獸魂及祝福計時冷卻。不縮短動作、強制開新召喚、灌滿敵方或靠空溢出增加失控。
- 本機 Chromium 390×844 逐張檢查 11 張，844×390 試鍵盤 F、2→F、Shift、K 與觸控大招，確認共鳴 100、冷卻 0。17 畫面巡檢無腳本錯誤，12 個新檔 RGBA 比對通過。尚無實體 iPhone 驗收。提交時 Pages 尚待發布。圖解分頁與 1-2 劇情另批。

## 20261212c2　衛焰清晰度與全遊戲介面盤點

### 一般遊戲與評測共用

- 衛焰「畢方焚天」第一拍曾從手機截圖擷取 184×128，再放大到遊戲尺寸。現在改載 AR-040 原始 1600×900 場景、人物及特效三層，另疊繁中 2172×724 藝術字，英日沿用各自招名。檔案在 assets/runtime/ui/ult-gallery/weiyan{_bg.webp,.png,_fx.png}。js/ui/presentation.js、ultimate.js、settings.js 及 css/game.css 共用。若高畫質素材未就緒仍可顯示舊圖。橫直式維持原切框比例、同一尺寸上限，含巨獸戰。保留共鳴第二拍、主選單、OP、地圖選區與出擊構圖。
- 保留現有設計的畫面包括主選單、讀取、出擊、隊伍、鎖定、設定與暫停按鈕。勿覆蓋 DOT 已接的畢方 V2，勿把設定集放入遊戲。

### 已補進評測的介面

- 地圖、視窗、祝福、角色姓名、任務目標、通知及首領登場調整標題層級。暖金與青玉分別強調行動與狀態。九種擬聲字有三語文字和屬性配色。css/typography.css 與 assets/runtime/fonts/ew-display.otf 使用思源宋體系 Noto Serif CJK TC Black 子集，增字請重跑 tools/art/display-type.py。
- 設定及暫停中的操作說明改為三個圖解分頁。js/ui/guide.js 支援繁中、英、日。鍵盤與觸控提示依階段切換。
- 巨獸戰重排雙方名稱、血量、能量、比分、回合、倒數與攻防提示。支援選擇、反擊、防禦、勝敗告示共用戰鬥字樣。滿格時不再顯示多得能量。js/kaiju/stage.js、view.js 和 css/typography.css。
- 青銅寶珠採 assets/runtime/ui/kaiju_orb.webp。點擊或 F／J 觸發十片碎裂、能量環、畫面震動及裝置支援時的 18 ms 震動，可減少動態。評測維持我方能量全滿。

### 尚缺專屬美術或驗收

1. AR-040 第 22～28 項的專屬姓名牌、大中小命中輪廓、敵方爪痕、回合與蓄力印記、招式消耗與不可用狀態仍需逐件核圖。勝敗已有即時字效，獨立結算插畫和 S/A/B/C 評級章未接。
2. 房間目標與通知仍缺專屬小圖示。九組擬聲字目前為字型與樣式，若要逐字手繪仍需製作。石破、嚴烈及白崇等缺完整對話半身像的段落沿用插圖或文字。
3. AR-040 第 35 項編成抽屜的空位及鎖定狀態尚無完整使用流程。assets/runtime/ui/v2/ 的音樂、隊伍、圖鑑底框尚未啟用。圖鑑涉及劇透，待核定後再處理。
4. 第二至五場以現有素材和即時演出銜接，缺件仍待補模型及影片。首場 14 支動態過場須依需求單逐支驗收。劇情增寫目前僅繁中。實體 iPhone 震動、Mac 鍵盤與低階裝置效能未驗收。

### 劇情與 DOT 交接

- 以下新內容限評測。從 03_endless_war/ 加上 ?quickpass=1&show=duel&chapter=1-2 進入，章號依序改成 2-2、3-2、4-2、5-2。?quickpass=1&show=city 可直接進朱厭。data/story/city-review.zh-Hant.json 收錄 22 段、91 句。戰前、首回合間與戰後穿插朱厭末班車、相柳漁網、夔與第三頻道、狍鴞名單、燭龍父女及歸隊。回合中暫停，演出後恢復。分鏡見 docs/art-requests/2026-12-11_endless-war_kaiju-cutscenes.md。
- ?quickpass=1&stage=6-1 進終章。青銅鐘 F、F、J 後司鏡自白，新增輪迴與手套細節待核。鏡身兩回合後揭露帝江，強制 18 秒演出先表現無力，再由天光帶出上古神、解釋降臨並賜力。第二場單回合擊破三珠取得先手，按 2 釋放三倍穿防招式。兩段配樂依序為〈實惟帝江也〉及〈逆神之意〉。勝利才接片尾。js/ui/mirror.js、js/kaiju/index.js、rules.js、data/story/review.zh-Hant.json。終章為插畫評測，仍待正式模型。
- ?quickpass=1&show=ending 可單看 28.8 秒替代過場。DOT 負責正式影片，請依 assets/records/ending_short/storyboard.md 製作。js/ui/ending.js 取 assets/review/mirror/ed1～6.png。ed5 已採用確認過的手部修正版，tools/art/split-mirror.mjs 保留此圖。僅下載已核准 Suno A 一次，原檔 assets/source/music/endless_war_bgm_36_last-train.mp3，遊戲版 last-train.mp3 已淡出。20 秒起 STAFF，25.2 秒起「謝謝你陪我走到這裡。」。正式影片交付前保留本段。
- 本機 188 項測試全過，17 畫面巡檢無腳本錯誤。Chromium 兩倍像素密度檢查 390×844、844×390、640×320、360×800 大招三層皆載入 1600 px。檢查五戰第一回合、略過與戰後對話，未逐場打完。終章另測雙階段及銜接片尾。提交時尚待 Pages 更新。

## 20261212c3　巨獸決戰介面與破珠評級

使用者要繼續完成 c2 盤點。評測從 [朱厭戰](https://littlebow11549.github.io/games/03_endless_war/?quickpass=1&show=city) 開始，進場後轉橫式。沿用 AR-040 第 21～28 項、c2 遊戲畫面及定案切角按鈕。未改 DOT 的 3D、片尾、出擊、主選單或大招，未加設定集。一般遊戲不載入 duel.css。

- js/kaiju/stage.js、duel-art.js、css/duel.css 和三語 i18n。巨獸戰新增姓名牌、分段血量、能量格、青金／赤紅拉鋸條與游標、回合牌、完美充能章、大中小寶珠外圈、命中三格爆光及敵方三格爪痕。雙方各自判定，不以爪痕蓋掉可點寶珠。沿用十片碎裂與減少動態設定。操作仍是 F/J、方向鍵、1～3 和 Space。蓄勢只顯示可補的格數，滿能量時顯示已滿。數值取自 data/combat/kaiju.json。能量不足狀態用獨立畫面測試，評測對戰資源仍常滿。
- 結算的勝利配畢方靈獸圖，最終形態配神焰圖。敗北配各關原畫，末戰用已揭露真身。實際記錄擊破數、奪得先手回合、完美反彈。破珠評級是本輪審稿提案，全破 S、達共享充能門檻 70% 為 A、達 50% 為 B，其餘 C，不計假珠，與勝負、傷害、存檔及獎勵無關。勝利預選繼續，敗北預選再戰。重開清零。
- 18 張新透明原件在 assets/source/pic/ui/ar040_v2/。以 node tools/art/duel-plates.cjs（需 sharp）重建並驗證逐像素 RGBA。assets/records/ar040_duel.json 記錄 2 倍原生尺寸、格位、用途及 SHA-256。7 張無損圖集共 199197 bytes，assets/runtime/ui/v2/duel_*.png。圓心或中心對齊，無烘字、無拉伸九宮格，招式按鈕／姓名牌／血條用可伸縮 CSS。房間、通知、任務目標三圖示共用 duel_hud.png，窄直式隱藏目標圖示保留行長。
- 自檢修正結算圖路徑、完美章中心線遮字、英語窄橫式背景及拉鋸條壓到能量。191 項測試含三語與圖集規格通過，screen-tour.cjs 的 17 畫面無腳本錯誤。Chromium 實走朱厭戰，觸控事件自動點擊 67/67、三回合勝利、再戰回準備。獨立狀態測繁中 844×390、英 568×320、日 667×375 的勝敗、準備、反擊、招式、對拼共 18 畫面。非實體 iPhone 或 Mac 測試。3D 載入中可短暫顯示有標示的灰模。
- 此次接入巨獸戰，未替換一般關卡結算。獨立新繪結算插畫、九種逐字手繪擬聲字、其餘角色半身像、未啟用選單、其餘巨獸模型及正式電影仍未驗收。c2 已上線。撰寫時 c3 待 Pages 發布。

### c4 反彈歸屬複驗

c3 提交後另跑五回合全奪先手卻記了一次反彈，查明是敵方反彈也進入我方計數。js/kaiju/duel-art.js 改從該場 m.log 篩選 type 為 reflect 且 by 為 p 的事件，移除 stage.js 的雙邊加總。沒有改玩法、控制和畫面構圖。tools/tests/duel-art.test.mjs 新增雙方反彈及護盾優先的回歸測試。192 項測試通過，未變的介面已跑過 17 畫面。c3 的畫面驗收沿用，結算數字請以 c4 為準。提交時待 Pages 更新。

## 收藏卡三語圖示晨光版

- 使用者指定優先做好圖示，保留 Logo 和文字、補足底部。使用者已確認推送，[遊戲中心](https://littlebow11549.github.io/games/#games) 預設顯示晨光版，不再需要參數。
- 圖像生成方向為方形無字、深藍天空中央留白、左右赤金飛羽、青銅紋樣和藍綠高架軌道向底部日出收束。遊戲中心原本只有橫幅分類，方形收藏圖依規範歸入 assets/source/pic/icons/game_center_branding08_endless_war_dawn.png，1254 × 1254 母檔留 Git。assets/runtime/pic/game_center_branding08_endless_war_dawn_420.webp 供最大 140 CSS px 三倍顯示，縮圖後無損編碼並逐像素核對。雜湊及大小見 assets/records/game_center_asset-inventory.json。
- index.html 更新快取版本，assets/js/hub.js 只在指定卡片加類別，assets/css/hub.css 將三語 ui_logo_title 原圖置於背景上方，垂直定位 28%。未更動其他遊戲、橫幅、遊戲內選單、片尾與出擊。載入、音樂及招式語系另批。
- Chromium 本機測 320、390、1280 px，三語共九組，圖示分別為 96、112、140 px 正方形，標題與圖檔隨語言同步，底圖可解碼，移除參數即回原版。未用實機。遊戲與語系測試 191/192，既有遊戲版號 20261212c5ed 不符測試格式，留給下次遊戲換版處理。
- 正式版 20261212hubdawn2 移除預覽開關。WebKit 另驗證三種尺寸、三語、觸控收藏及重整。提交後由 Pages 自動建置。

## 開場載入與評測音樂

- 遊戲版本 20261212c6，推送至 claude/fervent-ride-4h0vjm 後由 Pages 建置。前一批圖示 2826bfa 已在公開首頁無參數測過三種寬度與三語切換。
- 03_endless_war/index.html、css/game.css、js/main.js、js/version.js 沿用 AR-038 的 assets/runtime/bg/bg_loading.webp 及 ui_logo_title 系列。正常入口顯示短載入，進度隨資料與畫面準備推進，主圖解碼最多等三秒，失敗可重新載入，減少動態時取消閃爍與淡出。快速進關不額外等待。保留設定、OP、出擊與〈燈火〉。
- js/core/audio.js 在允許時自動播放，受阻時保留手勢重試，主選單顯示音樂入口。js/ui/quick-pass.js 及 main.js 改為同頁切換，保留原播放環境、切入 bgm_map，沿用偏好設定、進度隔離在記憶體。新分頁與網址直達仍為獨立載入，瀏覽器可能要求一次操作。未繞過靜音。三份 i18n 僅補這個按鈕，招式與多語系擴充依指示暫停。
- 正式站主選單、地圖與第一區探索 MP3 均 HTTP 200，與 Git 雜湊一致，前十秒有訊號。Chromium 模擬手機測自動播放、模擬 NotAllowedError、一次按評測後地圖曲時間推進、六區開放、正式存檔未寫入、返回、OP 期間 BGM 暫停、略過後地圖曲恢復、靜音繼承及資料失敗重試入口。新增 tools/tests/audio.test.mjs、quick-pass.test.mjs 回歸測試，遊戲與語言共 194 項通過。實體 iPhone 尚未驗證。

### 20261212c7 巨獸支援與破珠

沿用戰鬥定案大招框，選定支援後顯示同一角色與巨靈，五位皆可使用。正式每場一次、評測每回合一次。開啟選單暫停準備倒數。真珠命中才觸發碎裂與短震。已交付的 3D 和插畫撤下對應原型，出擊及 OP 不變。[檔案、缺件、測試及發布核對](2026-12-12-endless-war-art-audit.md)

## 20261212d1　共鳴大招在正式關卡啟用

- 依玩家要求解除 c1 的演出限制。先前的一般模式可扣共鳴，卻只在評測預載守護靈、傳入配對。03_endless_war/js/core/game.js 於進關預載編隊守護靈及相應組合。js/combat/party.js 的 tryUlt 在兩種模式都傳入個人或羈絆配對，沿用 assets/runtime/ui/ult-gallery 已定案的 623×414 靈獸圖、原招式藝術字和既有 184:128 演出框。無重繪。
- 一般模式仍從 0 起算，滿 100 按 F 或點大招。個人第一拍人物、第二拍守護靈。兩秒內切換已解鎖的羈絆隊員再放則兩靈同框。減少動態維持靜態靈獸。評測仍滿值，正式陣容、Q 獸魂、巨獸戰支援、畢方與朱厭四支影片、音效和劇情不變。js/version.js 更新快取鍵。
- tools/tests/resonance-cutin.test.mjs 驗證六位、五組的配對與鎖定條件。tools/tests/audio.test.mjs 跟進既有 duelSfx 清單，從影片建立函式取四個完整 ID 驗證。遊戲與共用語系測試 208 項通過。17 幕巡檢無頁面錯誤。Chromium 一般 1-1 從 0 起，用測試環境 addMeter 提供資源，99 未發動，100 後鍵盤衛焰、換沈霆接雷火同心、觸控沈霆均正確扣至 0。另驗減少動態與 11 組評測連播。未驗實體手機及整場自然集氣。提交時待 Pages 發布，確認 js/version.js 為 20261212d1 或後續含此修正版本。

## 20261212d3　選單圖示與設定檢查

- 玩家圈選主選單音樂、設定、OP 重播與兩頁齒輪，另要求巡查其他畫面。03_endless_war/index.html 內嵌 24×24 SVG，css/game.css 以 ew-secondary 共用深藍底、金邊、右下切角、鍵盤焦點與按壓狀態。三頁齒輪引用同一圖形，兩頁返回鍵也一致。圖示按鈕觸控區 44×44 CSS px。沒有新增點陣素材。
- 音樂自動播放受阻才出現音符鍵，保留無障礙名稱。css/cinematic-ui.css 排除主選單重播鍵，首次略過 OP 不解鎖，看完才顯示，重播結束仍回主選單。快速過關測試入口由 js/main.js、js/ui/quick-pass.js、css/quick-pass.css 置於主視覺內，與右方按鈕對齊。主按鈕、關卡圖、編成、劇情與戰鬥規則維持原樣。
- 大招圖鑑依玩家指示永久移出設定。延用 16f13a7 的 js/ui/settings.js 刪除，清掉 css/game.css、i18n 三語殘留鍵。請勿從舊分支補回圖鑑、設定集或預覽入口。戰鬥與共鳴圖片保留。設定兩列沿用青銅頁籤，窄於 390px 把列名放到上方，避免最後一項獨自換行。戰鬥按鍵、彈窗關閉鍵沿用青銅框，測試模式保留狀態色。
- 本機 Chromium 以觸控逐一開關主選單、地圖、出擊與戰鬥暫停設定，檢查圖鑑不存在、兩條音量滑桿存在、兩個返回可用。繁中、英文、日文各驗 320、375、390、414px，無水平溢出。320×568 英文可垂直捲動。另測受阻後點音符播放、OP 首次略過／完整播放／重載／重播、桌面與手機。巡查 17 張流程截圖無執行錯誤。
- tools/tests/menu-controls.test.mjs、quick-pass.test.mjs 防止舊圖鑑和系統字型齒輪回流。story-scripts.test.mjs 核對上游已改的 CG10 第三句沈霆專屬夔立繪及實體檔案。遊戲單測與共用語系檢查共 210 項。js/version.js 更新為 20261212d3，規劃見 PLAN.md。
- 交接時待 GitHub Pages 發布後以正式網址重查。未用實體 iPhone 驗收。不是多語系製作復工，既有外語版仍有部分中文說明。

## 收藏卡三語圖示簡潔版 20261212hubclean1（已退回）

- 使用者希望簡化《無盡之戰》收藏圖底。遊戲中心 `?ewIcon=clean#games` 可看新版。依專案新稿驗收規則先保留晨光版為無參數入口。核准後才切預設，勿刪圖庫母檔。
- `assets/css/hub.css` 的 ew-clean 以深藍漸層、下緣暖光與細金邊取代城市底圖，標題置中。`assets/js/hub.js` 只在《無盡之戰》收藏卡切換底圖類別，沿用 ui_logo_title、ui_logo_title_en、ui_logo_title_ja 三張 WebP，沒有改圖或新增圖片傳輸。`index.html` 更新 CSS 與 JS 快取鍵。遊戲、輪播、其他兩款卡片和收藏資料都沿用。
- Chromium 320、390、768、1440 px，繁中、英、日，預設與新底共 24 種組合。圖標顯示 96、112、140、140 px，三語主標與相應輪播來源一致。無水平溢出，收藏點按通過，總監複核通過。未驗實體手機。已備妥 Pages 預覽，公開版以實際讀回確認。

## 山海圖示與逐句插圖 20261212e9

- 已接續 63c1b570 的首場巨獸戰動作及測試，未改其模型、演出、戰鬥數值或已定案的主選單與出擊頁。多人協作下一版請以這次提交為基底，不要回填舊版 js/version.js。
- 收藏圖示首稿簡潔底、二稿青銅羽飾均退回。遊戲中心 `?ewIcon=mountain#games` 看雲海，`?ewIcon=wave#games` 看浪潮。最新提案為 `?ewIcon=energy#games` 能量中心，舊 clean 預覽連結同步轉入。以 CG01 反應爐三塔為基準，保留青光環與水面倒影。母檔 assets/source/pic/icons/game_center_branding11_endless_war_energy.png 為 1254×1254，assets/runtime/pic/game_center_branding11_endless_war_energy_420.webp 為 197,176 bytes，無損輸出逐像素核對完成。未帶參數保留原晨光版，待使用者定案。只改 assets/js/hub.js、assets/css/hub.css 和首頁版本鍵 20261212energy4，沿用三語標題，不換輪播。來源 assets/source/pic/icons/game_center_branding10_endless_war_shanhai.png 1774×887 各半原稿，assets/runtime/pic/ 下同編號 mountain、wave 兩張 420×420 WebP（192,552、221,298 bytes，原晨光 218,114 bytes）。分別與 420 輸出像素核對一致。只載入所選底圖，無須同時下載。清單見 assets/records/game_center_asset-index.md 與 game_center_asset-inventory.json。
- 遊戲 `03_endless_war/?quickpass=1&show=prologue` 進 1-2 的 29 句，show=city 直接到巨獸戰。逐句指定 data/story/city-review.zh-Hant.json，保留既有 22 段、91 句台詞、原 24 幕分流和揭曉順序。1-2 第一、二、六、九句依次為閥門、白芷側耳、衛焰敲管與爐塔、疏散卡。後續加入黃帽、舊網與空船、碎窗與接住白芷、回收單、光幕、車站重聚、嚴烈護靈。五組母圖存於 assets/source/pic/cinematics/，13 張原尺寸切片存於 assets/runtime/cg/，無損 WebP 加總 10,387,738 bytes，依劇情當前及下一個鏡頭載入。逐張解碼無差異，規格與雜湊見 assets/records/story-inserts-e9.json。以上路徑相對 03_endless_war。既有劇情 CG 和新插圖搭配，同一場景沿用同地點素材，並非逐句全部新畫。
- js/ui/story.js、js/kaiju/intro.js、css/cinematic-ui.css、css/game.css 共用右上操作區，播放鍵由 44 方形縮至 32，實際熱區 44，緊鄰跳過左側。戰中插圖與文字左右分列，隱藏舊戰鬥對白，避免黃帽與空船被裁掉。沒有開放新的正式章節。
- 自檢：Chromium 320、390、768、1440 寬度 × 三語 × 五個入口共 60 組，圖示呈現 96、112、140、140 px，收藏可切換。手機 320、390、430 寬測上排觸控與排列，390 寬實按播放、暫停、地圖和 1-2 的 29 句，另用劇情播放器逐句驗證 69 句直式及巨獸戰容器內 22 句橫式。17 張流程截圖，總監複審通過，追加能量中心版已完成實際卡片複審，總監推薦能量中心，待使用者核定。241 項單元測試通過，含本次新增的插敘配圖測試。未以實體 iPhone 驗收，未逐關實打通關。此紀錄隨提交發布，Pages 成功狀態以該提交的部署紀錄為準。

## 衛焰特寫與共用浮雕 20261212relief6

- 新指示為主角大臉、背後火焰、Logo 縮小。用 `?ewIcon=weiyan#games` 看衛焰，舊 `clean` 連結跟隨最新試作。能量中心仍可用 `?ewIcon=energy#games` 比較。無參數維持晨光圖，衛焰構圖尚待使用者選定。勿替換輪播或主選單。上次提交 d72455e5 的 Pages 版號、能量中心 WebP、敲管圖與評測台詞檔已線上比對。
- 衛焰沿用原定造型，視線與笑容優先，鳳凰和三語標題縮到圖寬約一半，左下對應右下橘色耳機。原生 1254×1254 PNG 在 assets/source/pic/icons/game_center_branding12_endless_war_weiyan.png，三語共用 assets/runtime/pic/game_center_branding12_endless_war_weiyan_420.webp（241,614 bytes）。WebP 解碼比對 420×420 目標像素相同，雜湊在 assets/records/game_center_asset-inventory.json。
- 記憶水晶、勇氣超人、無盡之戰收藏圖示都套用透明浮雕，含預設入口。assets/css/hub.css 用共用尺寸與半徑定位半透明亮邊和底緣陰影，不增加圖層檔案請求、不接收觸控。assets/js/hub.js 處理候選款式，index.html 更新快取鍵。
- Chromium 320、390、768、1440 四種寬度，6 個入口 × 3 語共 72 組，收藏、語系切換、載圖與寬度檢查通過。三款浮雕與圖片皆為 96／112／140 像素等寬高，圓角一致。總監複審通過，尚未用實體 iPhone 驗證。實際卡片與三語對照見 assets/records/hub-relief/。這次只改遊戲中心，遊戲程式維持 e9。發布結果依本次 GitHub Pages 紀錄。

## 衛焰收藏圖定案 20261212weiyan7

- 使用者確認「icon可以」。將上節的衛焰火焰、左下鳳凰字標及三款透明浮雕列入 03_endless_war/VISUAL_DIRECTION.md。assets/js/hub.js 預設改為 ew-weiyan，無須參數。原晨光圖可用 ewIcon=dawn 比較。入口 index.html 版號 20261212weiyan7。更新 assets/records/game_center_asset-index.md 與 game_center_asset-inventory.json。三語資產不重繪，遊戲主選單和輪播不動。
- 已對無參數及五個候選網址，在 Chromium 四種寬度、繁中英日跑過 72 組檢查，沒有載圖、收藏切換或頁面溢出錯誤，無參數確認為衛焰圖。未經實體手機驗收。先獨立提交圖示定案，過場按鈕另送。

## 共鳴與次要操作鍵 20261212f1

- 前版 64014f57 的衛焰圖示已在 Pages 發布成功，首頁、hub.js、WebP 均已回讀。請勿換回預覽入口。
- 依玩家指示，主選單音樂、設定、地圖和出擊工具、劇情播放與跳過、大招及影片跳過採用同款半透明切角。面板 30×30 CSS px，熱區 44×44。日文片段按鈕成對加寬至 52，熱區 66。大招顯示時暫藏底下暫停鍵。「略過決戰」為整場退出，保留原位。程式在 css/cinematic-ui.css、game.css、quick-pass.css、index.html、js/main.js、js/kaiju/view.js。
- js/ui/review.js、story.js、mirror.js 移除強制插播角色圖。保留章節、原有劇情演出、巨靈戰及評測專用招式預覽。js/combat/party.js、js/ui/presentation.js 和 hud.js 將共鳴限定在當前角色的一次個人字卡及其既有技能效果。換人後兩秒、已解鎖、滿共鳴才出現獨立合力鍵，另有 G，F/L/O 只發個人技。同步操作說明與三份既有字典。未動 Q 獸魂、巨靈支援、招式數值、出擊美術與存檔。
- Chromium 390 寬觸控邊緣、三語播放暫停和跳過、直橫式大招、17 張流程截圖及總監複審通過。開發模式 1-1 先換人再按 F 或點共鳴，實測沈霆 multi_bolt、白芷 heal_storm、衛焰 leap_slam 各一次，未進守護靈第二張，獨立合力點擊成功。node --test tools/tests/*.test.mjs 共 241 項通過，含六人圖與五組換人邊界。未測實體 iPhone。發布結果以此提交的 Pages 紀錄為準。6-1 迷宮另交。

## 主選單與鏡淵 20261212f3

- 主選單看過 OP 才顯示左上「重播動畫」。移除常駐的快速過關鍵。參照勇氣超人，在主視覺空白處長按 5 秒後按「開啟」才進評測。放開、移動超過 16px、切離或取消都不進入。沿用已解鎖的音訊與獨立評測進度。保留測試用網址參數。
- 迷宮首領名稱、辨識標記與分段血量整合到上方同一列，出場時掃光一次，移除原有遮住場景的橫幅。解鎖提示淡出後再顯示休息回復，避免兩列重疊。共鳴改為先呈現當前角色與藝術字，移除灰色星芒遮罩。正常遊玩與評測共用角色招式光效。
- 評測地圖「鏡淵」與劇情連播從 cg20 進 6-1 迷宮，再經 cg21 進巨靈戰。指定巨靈戰的捷徑仍可單獨驗收。沿用 12 室資料，書房可返第一面鏡，通過鏡門、鐘樓清敵、兩短一長（F、F、J）與休息處後擊破封鏡古鐘。揭曉前不顯示最終首領名。
- 新場景在 js/world/mirror-depths.js，使用既有素材與實例化幾何。08 機械、10 守衛及古鐘為程式 3D，正式綁骨模型與完整時間回溯仍待補。勿標記為全關正式美術驗收完成。
- 驗證涵蓋 Chromium 觸控與滑鼠、評測六區開放、地圖音樂與存檔隔離、直橫畫面、三人共鳴及合力分流。6-1 用開發工具分室與加速驗證解謎、擊破後接劇情與巨靈戰。尚未實機 iPhone 或以正常速度連續通關。

## 手機操作與戰鬥回饋 20261212f6

- index.html、js/main.js、css/game.css 與 js/version.js 讓兩個載入畫面共讀版本，右對齊在進度條上方 7px。js/ui/impact-letter.js 補正「咻」的亻。js/ui/quick-pass.js 與 css/quick-pass.css 移除評測面板兩個大招連播入口，保留單次試播、劇情連播與既有驗收網址。
- js/core/input.js 在觸控機攔截瀏覽器縮放手勢與多指捏合，保留指標事件及單指捲動。評測下拉選單觸控字級 16px，避免 iOS 聚焦放大。系統輔助使用放大功能不受控制。
- js/kaiju/index.js、rules.js、stage.js 從 progression.stages 的 bossRoster 或 roster 取得當場名單。正式、評測、重試及按鍵共用。六場各有 2、3、2、4、5、5 名支援。夔戰僅月璃、海瀾，燭龍戰依 cg16 歸隊。
- js/core/audio.js、js/combat/party.js、foes.js、data/audio-catalog.json 接入 [AR-048 新版音訊與來源](../art-requests/2026-12-11_endless-war_sfx-slice.md#20261212f6-受擊與死亡音效回修)。僅實際直接受傷播放，石破暫借沈霆降調，月璃、海瀾借白芷變調，非獨立錄音。小怪退場間隔 140ms，最多同時兩聲，首領另用專屬倒地聲。舊六個 MP3 移至 assets/_alternate/。
- 推送前 250 項測試通過，Chromium 17 張流程巡檢無頁面錯誤，實測六場支援、三種角色受傷與群怪死亡音訊路由。模擬觸控縮放維持 1 倍，可同步搖桿與技能，設定、評測可捲動。未驗證 iPhone 實機和手機喇叭。提交後由 GitHub Pages 發布，應核對 js/version.js 與音檔。
- 巨靈支援改為每戰依名單預載透明人像與巨靈，直接重用解碼節點。按下後 250ms 還沒好會顯示載入中，最多等 6 秒，異常時保留已載入的圖、頭像或招式文字。入畫後才播切入音，戰鬥時鐘計 1650ms，減少動態為 1200ms。原為 CSS 850ms，會在圖片讀取中消失。Chromium 遮斷九尾狐網路 1.9 秒後放行，確認 640px 人像與 623px 巨靈同行，手動暫停及轉直式期間不消耗時間，重播和離戰均正常。故意讓白芷立繪載入失敗，頭像接替成功。
- js/main.js、js/core/audio.js 獨立處理開始遊戲的上行音，免疊一般點擊，保持按下當刻啟動 OP。冷啟動超過 650ms 不延遲補音。js/kaiju/stage.js 只在玩家點中真寶玉播新碎玉，80ms 限頻，敵方搶到只給視覺。瀏覽器從標題進 OP、再進評測巨靈戰，錄到 1 次開始、1 次支援、6 次碎玉，未觸發一般擊中。打擊及音訊來源見 AR-048 本版末段。
- 司鏡按 sheet10_sijing_v2 與 cast14_dijiang-true_v2_textless 重繪，三張透明原圖放 assets/source/pic/cinematics，執行圖放 assets/runtime/portraits。js/ui/story.js 預設院長，data/story/review.zh-Hant.json 於 CG21 面具破裂後切換半鏡，CG22 後段和 CG23 用真身。已對照 CG02 第 1 句、CG21 第 7 句與 CG23 第 2 句。遊戲總監複審通過，待使用者驗收。

## 評測面板與修正 20261212f7

- js/ui/quick-pass.js、css/quick-pass.css 移除評測的角色選擇與試播大招整列、預載事件及樣式。關卡選擇、劇情連播、巨獸戰與關卡內一鍵過關保留。未變更戰鬥大招或內部 QA 網址。
- 1-1 手機錄影顯示沈霆在交通管制塔外持續出槍，片段無觸點，無法確定使用者當時是否已放手。以模擬指標捕捉失敗並在按鈕外放手重現黏鍵。js/core/input.js 在視窗捕捉放開與取消事件，若只收到觸控結束，依仍在操作的手指分別釋放按鈕和搖桿。正常長按仍可連擊。
- js/combat/stage.js、js/core/audio.js 只對一鍵過關跳過 sfx_ui_clear 的第一段，從 0.82546 秒播放後段，保留正常過關原音。js/kaiju/stage.js 預載並播放評測迷宮普攻打中敵人的 sfx_brave_hit 三個變體，data/audio-catalog.json 撤下碎玉專用音效。保留 80ms 限頻與原碎裂、震動條件，空點及假珠不播放。
- 252 項測試通過。Chromium 手機尺寸雙指操作、沈霆長按與按鈕外放開、評測面板兩處與劇情／巨獸入口、1-1 一鍵過關及巨靈實戰真珠音效已檢查。真珠實測三個樣本均已解碼，成功播放一次。面板改動完成後 17 張流程巡檢無頁面錯誤，總監複審面板通過。尚未在 iPhone 實機驗收。推送後由 GitHub Pages 發布，須核對版號與執行檔。
