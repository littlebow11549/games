# 《記憶水晶》Memory Crash｜設計系統

> 文件性質：2026-12-25 現行設計系統整理（來源 Git `9d5ef70659115dd57a69d485c0402c081815ec28`）。本文件不改介面、素材、玩法、數值、發布狀態；最新玩家定案與原權威規格優先。列出的數值為來源宣告，非實機量測；未實測項目另標。

## 1. 品牌與遊戲體驗
以水晶大廳、深藍科幻、金色厚實的遊戲機按鍵、明亮寶石為簽名語言。太空巴哥是反應主角，不能隨新功能再設計外貌。最重要一刻：寶石依序亮起後玩家正確回點，下一步立即可辨；畫面裝飾不搶記憶線索。本系統只管正式 `index.html`，不把[巴哥星晶隊樣本](crew/DESIGN_SYSTEM.md)的玩法或 UI 當成已替換版本。

## 2. 色彩、字體與尺寸
| 語意 | 來源色／規格 |
|---|---|
| 深空底 | `--blue-deep #061A3A`、`--blue-mid #0B3F7A`；頁底 #05101F |
| 水晶光 | `--blue-bright #1F7FE0`、`--blue-glow #49C7FF` |
| 金屬主操作 | `--gold-1 #FFE17A`、`--gold-2 #FFC02E`、`--gold-3 #E88A12`、`--gold-edge #7A3D04` |
| 正文／按鍵字 | `--text-cream #FFF6E0`、金鍵字 #5A2E00；停用 #434B54 |
| 寶石色 | `GEM_COLORS` 12 色：#49C7FF #7FE0FF #9B7BFF #5EFFA0 #3DDC84 #B6FF4E #FF7A3C #FF5EA8 #FF4E4E #FFB14E #C98B5A #EAF2FF；保留對應圖集形狀與位置 |

字體：Inter 800 作介面底字；Fredoka 700 按鍵，17–21px（`clamp(17px,4.6vw,21px)`）；Luckiest Guy 標題備用。實際藝術字、數字與標題按原圖／bitmap glyph metrics（`presentation.js`）取用；不得改成任意近似字體。44×44px 設定圖示，58px HUD 高、14/18px 上／側內距、愛心列 gap 7px、金色按鈕 15px 九切框及 11/16px 內距；面板 max 294px、gap 10px、18/22px 內距、20px 九切框。盤面 max 392px、12px 基礎 gap、14px padding、18px 外圓角、12px 寶石圓角（7–10 格降 9px／1.5px 邊）；高關依實際格數縮放，不直接套固定尺寸到全部關卡。[CSS](css/style.css) 定義值與後段短視窗覆寫為準。

## 3. 版型與元件
- 正式入口 [index.html](index.html)：標題、主選單、Options、How to play、遊戲、Game Over；直式容器寬 max 430、高 max 820、基礎 43:82，桌面居中。max-height 740／680px 降角色、面板與按鈕字級、盤面高度；不要只看桌面。
- START 是原圖字標；ARCADE/CONTINUE/OPTION/EXIT 用金色九切主按鈕，按下位移 3px 並用按下圖；無進度 CONTINUE 真停用，設定圖標保持可見焦點，返回／關閉沿用原入口。
- HUD 愛心、關卡、設定；教學/暫停遮罩不吞下一畫面點擊；計時框 42px 高、max 340px，正常填色與低量貼圖兩態，由裁切而非拉伸表現時間。盤面正方；每格石頭 86%×86%，4×3 寶石圖集；`lit/correct/wrong/locked` 狀態各有可見回饋。
- 正式規則據 [game.js](js/game.js)：2×2 起每 2 關擴至 10×10；三愛心；照序命中、重置倒數；失敗重播，PERFECT 進關，GAME OVER 顯示記錄。教學、自動切換、暫停、Resume、Master 的時序與玩家輸入不得因視覺改動改寫。

## 4. 多語、動態、角色與聲音
正式 DOM 與多數字標目前英文（HTML 初始 lang=zh-Hant 不能證明中文/日文翻譯已接）；不得宣稱正式三語。新多語需求須列原文鍵、正確字標、長字不壓棋盤；遊戲中心語系並不等於傳入本遊戲。
- [mascot.js](js/mascot.js) 八格角色獨立播放：idle 3fps、happy 8fps、sad 5fps、celebrate 8fps；事件反應同一母圖、保持太空裝外形、原生格位。PERFECT 對應 celebrate；場景動效層不擋輸入。
- [presentation.js](js/presentation.js) 與 CSS：圖集字、環境微動、穿梭、光塵與粒子；以 hit/錯誤/完成事件觸發，減少動態保留明確狀態，避免連續閃光；不重製舊影片或曲段。
- 音效與 BGM 獨立開關，`game.js` 已引用 tap、good、wrong、win、over 等檔，進場/一般/高難度 BGM 分開；依現有音源及授權使用，命中聲對齊回饋事件，勿把靜音時的視覺提示拿掉。

## 5. 原稿、例外與驗收
- 來源：[素材索引](assets/records/memory_crash_asset-index.md)、[ASSETS 歷史規格](assets/ASSETS.md)、[交接](CLAUDE_HANDOFF.md)、[原玩法](README.md)；實際引用以 index/CSS/JS 和 runtime 為準。AR-066 新 3D 巴哥仍代表樣待製作，與正式既有角色影格分開。
- 驗收清單（新工單才執行）：320×568、390×844 及 1440×900；短視窗、鍵盤/focus、教學與禁輸入、重試、暫停、Continue 判斷、最高格數、色覺差異（形狀／順序輔助）、靜音及低動態。新增一般控件宜 44px 熱區、文字對比 4.5:1；高密度盤面屬玩法例外，實際誤觸率須再驗。紀錄不讀真實玩家存檔。
- 本次僅從 Git 檔案確認 token、路徑、狀態；未做新的手機／鍵盤／畫面／音效／完整遊玩驗收，不保證所有既有介面均達建議值。
