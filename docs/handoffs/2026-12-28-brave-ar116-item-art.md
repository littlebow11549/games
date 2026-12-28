# 2026-12-28｜AR-116 勇氣超人道具 GUI 六件

I05 與對話框 V7 已正式使用；本次剩餘五張 I01、I02、I03、I04、I06 已交原稿，0 點。其餘五張尚未套入遊戲。

- PNG 位置：`02_brave_guy/assets/source/pic/gui_v2/components/ar116-item/`。I01–03 384×384（alpha 完全同一形狀，13px 透明邊），I04 192×192 禮物盒，I05 640×480 九宮格 64，I06 384×192 斜切名牌與下箭頭。
- SVG、日夜 390×844、總覽與 SHA/尺寸 QA：`02_brave_guy/assets/source/pic/gui_v2/records/ar116-item/`。示意圖由實際場景底圖與原需求圖的 model snapshot 組合；非實機新 UI。遊戲內繼續使用 prepareItems() 取得真實 3D 道具縮圖。
- Claude 接入：只換臨時 FRAME/BAG 以及 Canvas 掉落名牌，對應 button ready/pressed/empty；底部 live 用途文字對齊 y278–368，72px 下三語需實測。I04 保留 34px 尺寸。I05 已由 V7 套入，保留既有位置/箭頭；既有 UI 輸入、道具功能、範圍標記、生成機制、掉落、使用時機、數值均不改。先接預覽、實機日/夜、有/無道具/按下/說明卡與掉落名牌，320/390/橫向三語。熊隊長認可後再上正式。
