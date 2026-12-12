# 主線片尾〈燈火〉｜2026-12-12

- 來源：使用者交件 `ED_72s_720.mp4`，12 鏡、9:16。保留畫面順序；以遊戲既有 OST 第 35 首〈燈火〉A 寫入單一音軌，不疊原影片音訊。工作版音樂改為 14.35–46.55 與 110.20 秒至曲終，以 0.25 秒接合，避免截斷歌詞。原版歌曲、片頭與鏡淵片尾保持不動。
- 引用：`03_endless_war/assets/runtime/video/ending-lanterns.mp4`（720×1280、72 秒、H.264/AAC），同目錄三語 VTT。中文詞以比對過的同一 Suno 音軌對齊資料校時，英日譯文沿用相同 cue。切點和淡出見 `03_endless_war/assets/records/ending_lanterns/cues.json`。影片沒有烙入字幕。
- 主線 5-2 成功後、結果卡之前播放，跳過與讀取錯誤仍會顯示原結算。快速評測 `?quickpass=1&show=lanterns` 不寫正式存檔；舊 `show=ending` 仍是鏡淵短片尾。播放時停遊戲背景音樂，沿用音量與靜音設定。離頁暫停，自動播放被拒絕改由按鈕起播。
- 首戰 AR-049 最新四支影片：K-01 `kcut_zhuyan_bifang_big`、K-02 `kcut_zhuyan_big`、K-06 `kcut_zhuyan_bifang_small`、K-07 `kcut_zhuyan_small`。不靠回傳檔名自動配對；成片收到後再逐支核對首尾站位、時長與讀招，不影響即時判定。隊友支援只做插畫切入／即時特效；此提交沒有新增任何巨獸戰影片。

- 核對：Chromium 真實媒體元素已跑播畢、跳過、404 清理，繁中與英文載入八句；日文檔自我檢查同一時間軸。正式一般入口仍只開放 1-1、1-2，未因片尾解鎖 5-2；現時用快速評測入口。實體 iPhone 未測。
- Runtime SHA-256: 78fa19413cd8556f75ce15fb78e5442c804535f0804ef220133576d0ca83c072

## 20261213f9

路徑相對於 `03_endless_war/`。基底 4896dc2a，保留探索音樂續播的變更。本次為待發布版本，正式站須在 Pages 完成後比對檔案。

- `js/core/audio.js`、`js/kaiju/{index,intro}.js`、`js/core/game.js`、`data/audio-catalog.json`。〈巨獸初現〉5.46 秒現在由 1-2 首次變身影片的 playing 或替代分鏡觸發，同一次開啟遊戲只一次，不寫正式存檔。之後銜接朱厭。小型巨獸、重試及各場不再自動加前奏。Chromium 依序進朱厭、相柳、朱厭，起曲紀錄僅首場有前奏。
- 〈燈火〉沿用上方來源，使用新繪橋景修補第九鏡。新 SHA-256 `279cf0485da187c80189c7f458450a44d6420a2c322f9e6d25c5a5d52301779b`。2160 格逐格比對，只有 1440–1620 改動，181 格左上角取樣亮度均值最低 92.48。AAC 複製比對相同。直橫切換、字幕、跳過已檢查，修正繁中標點及底色。製作記錄在 `assets/records/ending_lanterns/`。
- 真身戰勝利後依序接〈崑崙再鳴〉、CG24、Staff 和致謝。一般片尾不揭露真結局。`js/ui/{mirror,review,ending}.js` 接 `assets/review/mirror/restoration.mp4` 與同名繁中 VTT（12 句）。30 秒直式 720×1280、25 fps、H.264/AAC，有配樂及音效，未配人聲。 [DOT 製作單](2026-12-13-endless-war-true-storyboard.md) 記載六鏡的參照圖與提示詞。[AR-042](../art-requests/2026-12-10_endless-war_story-art.md) 記載兩張新繪空景。尚待 DOT 正式成片。快速驗證用 `?quickpass=1&show=restoration`，主線用 `?quickpass=1&show=lanterns`。
- `js/world/{city-layer,mirror-depths,contact-shadows}.js`、`js/combat/{stage,party,fx}.js`、`js/ui/strike.js` 和 `js/core/config.js`。1-1 和 1-2 加地面光照貼圖、舊化、積水、維修燈與河面倒影。6-1 表盤改磨損琺瑯和暗色鏡淵。三關增加腳底陰影，近身光弧和雷槍帶短暫反光，收斂打擊光斑，調整直式鏡距，保留攻擊判定與碰撞。其他關卡的完整 3D 與既有替代模型仍待製作，未承諾達到參考圖完成度。
- 256 項 Node 測試通過。Chromium 行動版尺寸及橫式流程 17 張巡檢無腳本錯誤。三張可玩地圖另行渲染確認無 WebGL 錯誤。以 2 倍像素比確認衛焰、沈霆命中。一般及真結局用獨立預覽驗證，尚未用 iPhone 實機驗證長時間幀率，亦未從頭完整打通真結局。
