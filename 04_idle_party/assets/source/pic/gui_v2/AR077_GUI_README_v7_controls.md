# AR-077 V7｜導覽與按鈕家族修正
2026-12-26 13:25 台灣時間，使用者指出原五導覽已有設計，既是優化舊按鈕也可以重新繪製。維持 02 V6 定案、五楔形入口順序與新版圖示，不再拉伸細皮紋成木紋。
## 審稿
02–12 各 `star-journey_gui_NN_controls_v7.png` 為十一張 780×1688；01登入保留已遮識別碼的原畫。十二頁總覽 `star-journey_gui_board_v7.png`。材料狀態表 `star-journey_gui_v7_controls_final.png`。V2 / V6 留存不覆蓋。
使用 V6 原導航條保留全部原處未選按鈕、圖示；不同頁面僅更換首位與該頁選中的金色／深紫皮面狀態，位置/入口/不規則形狀延續 V4/V6。沿用 V5 官方新圖示切片。重畫主要/次要/安靜操作、抽卡頁籤、關閉、商城數值與兌換、武裝、養成、進入／掃蕩、每日領取、戰鬥暫停／技能等控制；保留各頁資訊、按鈕數量、場景、原畫及技能圖示。11 首領圖、12 旅行袋保護原圖接縫再整理。示意圖數字非正式資料，文字用程式排。
## 17 張獨立無字 PNG 元件 components/controls-v7/
- nav_base_selected、nav_base_unselected：304×272 px，真透明、8px外圍保留，金紙／深紫皮面，對應五個既有導航圖示（components/nav-v6/）；程式畫文字且依實際 route 選中。保留登入前不出現導航及 portrait guard。
- button_mint/lavender/quiet_{normal,pressed,disabled}：9 張680×200 px，真透明8px留邊，薄荷主要、淺紫普通、深紫安靜；內含金属細邊、細皮紋；按下內陷，停用低彩度/對比。横向九切建議原圖左右各 100px 不拉伸（含8外邊），上下各 18px，中心拉伸，保持端帽縫線與高度。實裝 CSS字色：淺色墨 #271B35；深色白 #FFF6E8；真 disabled 屬性不能只顏色。
- tab_{selected,unselected,disabled}：3 張480×180 px，留8px；九切左右60px、上下22px。以原 DS 所定功能與色彩處理，不改資料。
- round_{normal,pressed,disabled}：3 張192×192 px，不拉伸，符號由程式疊。
- 17檔皆 Alpha 四角0；原生圖 `ar077-native-v7/` 3 張，原版輸出保存；2張圖集與按鍵/頁籤正常/按下/停用對照已視覺檢查。原生提交 e5483ef、991daf3。 
## 實際提示詞（ImageGen）
V6 原五導覽截圖為參考，"two isolated transparent selected warm cream-gold parchment and unselected fine deep plum leather wedge tab bases, identical wedge shape to V6, clipped upper-left/lower-right, fine stitched gold edges, no icon/text/numbers, no stretched wood grain"; "three rows three columns identical capsules, mint primary, pale lavender ordinary, dark plum quiet, normal/pressed/disabled, subtle thin champagne brass bevel, fine leather, no letters/marks, isolated Alpha"; "three chamfered rectangular tabs selected teal, unselected deep plum, disabled grey and 3 circular blank controls normal/pressed/disabled; no backdrop or text". 以原生工具生成，明確拒絕假透明背景後重生一次頁籤；僅保留真透明合格的母圖。GDI+ 裁切與規格化、合成預覽，未修改正式程式、未實機或上線。
## 等認可後
全十二頁 V7 視覺與這批正式元件待確認。其餘內頁底板、稀有度四種卡框、六個裝備空格、保底條、經驗條、驛站/每日空狀態無字獨立元件仍待完成；不得把整頁 PNG 做成實機。圖中示意 0.7%、200保底、隊伍戰力、價格及資源都必須跟 runtime 真實資料。正式 DS-01 與原角色、卡面、導航位置/入口順序、登入前導航顯示、portrait guard 均不得改。Claude 負責預覽接入與 320/390px、橫式／多語實機驗收。AR-101 及模型仍延後；不扣點。