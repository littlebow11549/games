# 勇氣超人｜上班族戰鬥 HUD 頭像交接
日期：2026-12-03。使用者截圖左側 4-1 的上班族，要求向右側原學生版的漫畫風靠攏；限定 **只換上班族常態頭像**。
 
## 檔案
- `02_brave_guy/assets/source/pic/ui/brave_guy_ui39_上班族戰鬥頭像.png`：887 × 887 RGBA 透明 PNG 原檔。
- `02_brave_guy/assets/runtime/lossless/pic/ui/brave_guy_ui39_上班族戰鬥頭像.webp`：887 × 887 RGBA 無損 WebP；與 PNG 解碼後逐通道一致。
 
## 素材與自檢
以原學生頭像畫法為線條、賽璐璐陰影與頭肩比例參考；上班族依設定集保留橘棕亂髮、半瞇眼、白襯衫和鬆深藍領帶，不複製學生帽子、笑容。只裁取這次生成的上班族常態圖，清掉透明底外的孤立微像素，放進原本 58 px 圓位和綠金邊框做縮圖自檢；髮型、臉和領口不被圓框截去主要細節。學生等其他原檔、受擊圖及外框沒有替換。此處驗的是靜態樣式合成，未宣稱 H5 或實機已接啟。
 
## Claude 接入
只在 `02_brave_guy/css/hud-art.css` 的 `.game-art .portrait.worker:not(.brave)` 內調整常態 `background-image` 指向 `../assets/runtime/lossless/pic/ui/brave_guy_ui39_上班族戰鬥頭像.webp`，把原本的角色大圖裁切改為 `background-size:112%; background-position:center 30%; background-repeat:no-repeat;`。不要變更背景顏色、`#portrait::after` 綠金圓框、`hurt-feedback.css` 或學生／勇氣超人／其他角色的樣式和素材。實機看 4-1 上班族／1-4 學生，切受擊和變身確認觸發仍照舊；若向上或向下看有臉裁切，再微調該唯一常態 URL 的頭像定位即可。本次只歸檔素材與接入指引，不改程式與正式版。
