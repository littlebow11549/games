# 無盡之戰｜12 月 11 日美術收件

核對共享分支至 `54fe5fd`。本次登錄一張補單、一張既有單修訂。下表記錄已推送的交付；其餘項目的在製人員待各線交接確認。本次僅收件，未認領或重畫。

## AR-051｜切片缺件

| 段 | 優先 | 美術交付內容 | 收件時狀態 |
|---|---|---|---|
| A | P0 | 十二件副本互動物，先交一張 2048×2048 三視輸入圖，附 52° 視角及公尺尺寸；審過再做模型。 | 已收需求 |
| B | P0 | 1-1 首領小型巨獸，沿用小怪設定第 18 頁，先交三視圖，再做綁骨模型。 | 已收需求 |
| C | P0 | 四組敵方攻擊圖集：腐蝕吐息彈、落地腐蝕池、點射與槍口火光、爆核獸自爆。 | 已收需求 |
| D | P0 | 小兵血條框、一般與精英填色、濕／毒／標記三枚小標，共六張。 | 已交待驗收，沿用原線成果 |
| E | P1 | 四組地面貼花及遮罩：青白治療區、金色震地、金色召喚點、丹紅鏽綠敵方出生點。 | 已收需求 |
| F | P1／P2 | 傷害、暴擊與治療用數字圖集；巨獸決戰的無字手機旋轉提示。 | 已收需求 |

[AR-051 原單與完整交付規格](../art-requests/2026-12-11_endless-war_missing-art.md) · [D 段六件成品與手機試排](2026-12-11-endless-war-foe-ui.md)

## AR-040｜介面複審 V2.3

- 海瀾普攻水刃補上浪尖、後緣浪捲與水滴，以 44 px 顯示檢查辨識度。
- 衛焰 × 沈霆「同心」將分叉閃電穿過火焰，兩款技能符號各交母圖與 88 px 版。
- 主、次按鈕依使用者選定的 AR-044 淺玉色箭頭輪廓，各交一般、按下、停用三態，共六張，附九宮格切線。後續新件的金青銅採 #BA995B 搭淺玉。
- 搖桿、隊伍頭像框與血條框沿用 AR-044 切片。世界地圖、六區節點、八張精靈祝福卡與圖示已有交件紀錄。

[AR-040 複審原單](../art-requests/2026-12-10_endless-war_ui-production.md) · [地圖交件](2026-12-11-endless-war-worldmap.md) · [祝福卡交件](2026-12-11-endless-war-blessing-art.md)

## 交接界線

本線交付美術與設定冊。半身對話的六幕靜態試排、CG03–08 WebP 及設定冊第 73–75 頁已保留，本輪額外加入的三關播放入口與程式變更已撤回。關卡接入由工程端安排。人物頁依使用者定案的舊版面，司鏡沿用定稿，衛焰大招沿用使用者貼的「畢方焚天」。[對話素材與來源](2026-12-11-endless-war-story-dialogue.md#後續六幕半身對話)

## 本線已交付｜AR-040 修訂與 AR-051 B 三視圖

**AR-040**　海瀾「水刃」及衛焰 × 沈霆「雷火同心」各交 256、88 px 單色透明 PNG，共四檔。兩個符號重新整理為可編輯向量，水刃留出浪捲與三滴飛沫，雷火以鏤空分隔斜穿的分叉閃電。44 px 疊在 390×844 戰鬥截圖上檢查。按鈕直接取 AR-044 批准的主、次箭頭，交 2× 一般、按下、停用六檔。主鈕 280×88，次鈕 232×72；按下態壓暗上緣並提亮下緣，停用態退為灰綠。一般態金青銅採 #BA995B。原檔無字並可跨語系，截圖文字僅供試排。[十檔清單及 SHA-256](../../03_endless_war/assets/records/ar040_v23_review/manifest.csv) · [九宮格切線](../../03_endless_war/assets/records/ar040_v23_review/slices.json) · [兩款符號向量母檔](../../03_endless_war/assets/records/ar040_v23_review/native) · [審稿總覽](../../03_endless_war/assets/records/ar040_v23_review/overview.png) · [戰鬥試排](../../03_endless_war/assets/records/ar040_v23_review/skills-390x844.png) · [暫停試排](../../03_endless_war/assets/records/ar040_v23_review/pause-390x844.png)

**AR-051 B**　1-1 小型巨獸沿用 sheet18 V3 下排第二隻。三視圖依正、左側、背面排列，統一四足承重、赤晶背脊與鏽綠疊甲，保留側腰布條，提供建模核對輪廓。無字 PNG 原生 2172×724。站高約 4.3 m；GLB、綁骨與六個指定動作在圖稿審過後進入模型階段。[三視圖原檔](../../03_endless_war/assets/source/pic/sheet/endless_war_miniboss01_input_v1.png) · [原設定](../../03_endless_war/assets/source/pic/sheet/endless_war_sheet18_minor-enemies_v3.png)

本線交付的兩項均待美術複審，遊戲接入由工程端安排。設定冊「主標、選單與戰鬥」已依序編入介面元件與首領三視圖。AR-051 D 以原線的最新 V2 血條及 V3 狀態小標為準。A、C、E、F 仍依各線實際認領與需求單追蹤。[D 段最新交件](2026-12-11-endless-war-foe-ui.md)

設定冊完整與手機版共 159 頁。第 76 頁是水刃、雷火同心及六張按鈕，第 77 頁是小型巨獸正、側、背面。[兩頁審稿 PDF](../../03_endless_war/artbook/downloads/ar040-ar051b-review.pdf) · [十張 UI 素材包](../../03_endless_war/artbook/downloads/ar040-v23-art.zip) · [完整手機設定冊](../../03_endless_war/artbook/downloads/artbook-mobile.pdf)

## 1-1 中央車站｜出擊確認畫面

依《無盡之戰》平台與方向定案，出擊簡報、選單、劇情與過場只用直式，橫式僅適用於戰鬥。本次撤回先前誤列的橫式出擊試排。第 29 項原線的切件狀態依需求單追蹤。[定案守則第 4 項](../../03_endless_war/KICKOFF.md) · [專案規劃第一節](../../03_endless_war/PLAN.md)

390×844 直式稿沿用都市概念圖 V3 與 AR-042 的三名常態半身立繪。隊員姓名下各標示山海血脈。內容左右各留 18 px，隊伍列與按鈕列同寬 354 px。出擊與返回各 171×58 px，中距 12 px，兩端對齊隊伍卡。設定冊第 78 頁僅收本張直式美術審稿。

[直式 PNG](../../03_endless_war/assets/records/ar040_briefing_layout/briefing-phone.png) · [可編輯直式原稿](../../03_endless_war/assets/records/ar040_briefing_layout/briefing-phone.svg)

### 主選單背景 V4

使用者以「開始遊戲／設定」截圖指定主選單，另指示出擊畫面沿用原版。前一輪本線混入出擊樣式的工作草稿已從共用工作樹撤回，未發布。Claude 原工程分支保留。

- [純背景 PNG，941 × 1672](../../03_endless_war/assets/source/pic/style/endless_war_style01_main-menu_v4.png)。美術提案採雨後中央車站、衛焰背影、畢方與高架電車，頂部留出金色標誌的淨空。
- [主選單合成預覽 PNG，780 × 1688](../../03_endless_war/assets/records/endless_war_menu_v4_phone.png)。以 Chromium 390 × 844、2 倍像素輸出，疊用現有 ui_logo_title.webp 與使用者圖 2 的按鈕規格。用途為美術審稿。
- 待使用者確認後，工程可將純底圖接到主選單專用的背景圖層。勿覆寫共用 bg_title 或任何關卡圖。此批未改遊戲預設、載入、作戰簡報或出擊視圖。

**圖 2 按鈕修正**　使用者定案的是按鈕風格。沿用中央車站背景 V4 與主選單 Logo 的既有位置，以底部金色「開始遊戲」及右上齒輪更新合成圖。此批交至美術審稿分支，關卡畫面、遊戲路由及共用元件沿用原版。

- [手機合成預覽](../../03_endless_war/assets/records/endless_war_menu_v4_phone.png) · [可重現版面](../../03_endless_war/assets/records/endless_war_menu_v4_review.html) · [同款 CSS](../../03_endless_war/assets/source/pic/ui/endless_war_ui_menu_controls.css) · [無字透明 PNG 圖集](../../03_endless_war/assets/source/pic/ui/endless_war_ui_menu_controls.png)。
- 圖集 692 × 600 px，2×、左上原點，以下為像素 (x, y, w, h)。主鈕一般、按下、停用依次 (0,0,692,120)、(0,128,692,120)、(0,256,692,120)。齒輪一般、按下 (0,384,88,88)、(104,384,88,88)。選關一般、選取、停用 (0,488,220,88)、(236,488,220,88)、(472,488,220,88)。文字由語系層疊加；任意寬度優先使用 CSS，以維持切角與箭頭大小。
- 本機 Chromium 驗證 320 × 690、390 × 844 兩個直式尺寸。主鈕高 60 CSS px，齒輪 44 × 44 CSS px；審稿圖為 390 × 844 的 2× 輸出。使用者已定案風格，本次更新的素材供複核。

### 主選單背景 V5

使用者希望主視覺呼應主題曲的熱血，改為起始三人往前衝刺。衛焰居中領跑，沈霆持雷槍在左，白芷在右；以三人的 V3 archive 人物設定為參考。此輪交付靜態主畫面審稿，圖 2 按鈕樣式、Logo 和齒輪沿用上一版。出擊畫面與正式遊戲程式無變更。

- [無字背景 852 × 1846](../../03_endless_war/assets/source/pic/style/endless_war_style01_main-menu_v5.png) · [手機合成預覽 780 × 1688](../../03_endless_war/assets/records/endless_war_menu_v5_phone.png) · [審稿版面](../../03_endless_war/assets/records/endless_war_menu_v5_review.html)。Chromium 驗證 320 × 690 與 390 × 844，後者以 2 倍像素輸出。壓暗漸層集中在底部按鈕區，三人臉部保留逆光。
- **過場候選**：[衛焰與畢方的車站晨光無字原圖](../../03_endless_war/assets/source/pic/style/endless_war_style01_main-menu_v4.png)。使用者同意可用於部分過場，具體場次由劇情線安排。沿用這份無字母圖，勿拿印有 Logo、按鈕的手機截圖作為過場。尚未接進劇情播放。
- 美術唯讀複核通過：三人臉部輪廓獨立、動勢一致，Logo、齒輪與主按鈕避開臉和手。待使用者審稿。

**主選單 Logo 火焰**　沿雙翼外緣及尾羽疊加橙金火舌，讓少量火星沿羽尖上升。火焰位在原 Logo 下層，四秒一循環。沿用圖 2 的主按鈕及設定齒輪。工程可參考[效果原始檔](../../03_endless_war/assets/records/endless_war_menu_logo_fire.js)與[主選單頁](../../03_endless_war/assets/records/endless_war_menu_v5_review.html)的圖層順序、尺寸、動畫停啟。效果只用在此頁，支援減少動態偏好及切離分頁暫停。

[四秒手機動態示意](../../03_endless_war/assets/records/endless_war_menu_v5_logo_fire.mp4) · [減少動態模式的手機預覽](../../03_endless_war/assets/records/endless_war_menu_v5_phone.png)。交付位於美術審稿分支。

Chromium 以 390 × 844 試播並驗證減少動態模式固定影格，另以 320 × 690 檢查 Logo 邊界。美術複核手機合成及 31 張抽幀，標題、人物與操作鈕清晰。此次為主選單美術審稿，正式出擊畫面仍採原版。
