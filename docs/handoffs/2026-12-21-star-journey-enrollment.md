# 星之旅途｜29d-1 手機登記主視覺

[正式 R6.4](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.4)｜依玩家指示直接發布本項，保留 R6 存檔及獎勵。分支 codex/star-journey-17c-starter-roster。總監 director08_10 指派介面部門／帳號入口，中央承辦，local_check 獨立複核。

- 附圖的舊版單鍵「新賽季」與正式 R6.3 雙入口不同。原版 R6.3 原本已顯示梨栖，320 × 568 仍會遮住嘴部。影片分析辨識附件為戰鬥廣告，這次依登記頁截圖、C16-3、C16-4 修正，未改戰鬥。
- 沿用 C16 核准原圖 assets/runtime/pic/atlas/kuroha-key.webp 與 branding/star-journey-crest-768.webp，無新製圖。css/atlas.css 移除入口舊皇座引用，css/device-registration.css 依剩餘高度獨立取景，配對與提示優先。index.html 更新樣式快取標記，js/device-registration.js 僅精簡說明。未動帳號、獎勵、進度或 GM 派發。
- game-workflow 隔離帳號驗收及 threejs-game-ui-designer 的 ui-patterns 對照按鈕、文字和安全區。04_idle_party 執行 python tools/device-registration-test.py，驗證註冊、配對、斷線重試、回訪、評測隔離與入口取景。Chromium 另拍 320×568、393×657、390×844、1366×900。總監審圖通過。可下載實拍位於 /workspace/shared/downloads/星之旅途-29d-1/。未用 iPhone 實機。
- local_check 以 393×657、可視高度 242px 模擬鍵盤，登記、配對、格式錯誤三態可捲動，無橫溢。送出、返回清空配對碼及單次登記進場通過。中央核對實拍、變更範圍和版本檢查通過。

### 29d-1 追加（同一工單）

一般登記移除首十組 500 萬星石的提示與空白，實際獎勵及到帳收據不變。19f 延續一般入口梨栖，三神圖僅評測入口，保留原有兩張核准圖輪替，僅調整 review-saleke-v1.webp 的取景至 62% top。393×657 及 390×844 以同一工作階段依序驗證一般 → 評測厄羅多釋尼 → 評測薩樂克 → 一般，均通過。未新增或重繪圖片。device-registration-test.py 驗證登記前不顯示贈石及登記後收據正確。director08_10 實拍複核及 local_check 差異複核通過。

## 貼到新對話

接手《星之旅途》04_idle_party，分支 codex/star-journey-17c-starter-roster。先讀 docs/HANDOFF.md 及 29d-1 手機登記主視覺交接。正式 R6.4，下版累計 0／10，一般登記頁沿用梨栖，不顯示贈石宣傳，三神主視覺限評測。保留新註冊與配對登入。入口模組快取標記 20261221-R6.4。除玩家指定插隊外累積十項再發，不重置帳號。
