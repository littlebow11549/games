# 《無盡之戰》交接（03_endless_war）

## 現況：製作期（2026-12-10 開工）

規劃：[PLAN.md](../../03_endless_war/PLAN.md)。第二輪未逐題回答，略過的題目採用建議（PLAN 第一節）。

| 項目 | 狀態 | 位置 |
|---|---|---|
| 第一輪 8 題 | 已定案 | [KICKOFF.md](../../03_endless_war/KICKOFF.md) |
| 劇情與角色 | 使用者確認整份劇本 | [STORY.md](../../03_endless_war/STORY.md) |
| 隱藏章曲目 | 使用者新增 3 首（青铜之钟、實惟帝江也、逆神之意）；用途為中央提案 | STORY.md 第八節、KICKOFF 曲目對應 |
| 參考畫面板 | 風格部交付，中央檢視過截圖 | `03_endless_war/assets/source/pic/reference/reference-board.md` |
| 灰模可玩原型 | 風格部交付；中央重跑自動試玩（結果見下） | `03_endless_war/proto/` |
| 3 張風格示意（AR-030） | 已交付待檢查 | [需求單](../art-requests/2026-12-10_endless-war_style-samples.md) |
| 專輯封面 | 30 張存入參考資料夾，作為美術風格主要參考（參考，不是絕對） | `03_endless_war/assets/source/pic/reference/album-covers.md` |
| 人物設定集（AR-031，10 張） | 已交付待檢查 | [需求單](../art-requests/2026-12-10_endless-war_character-sheets.md) |
| 巨獸與神祇設定集（AR-032，8 張） | 已交付待檢查 | [需求單](../art-requests/2026-12-10_endless-war_beast-sheets.md) |
| 場景設定集（AR-033，13 張） | 已交付待檢查；關卡母圖仍須通過 dungeon-check 後另開單 | [需求單](../art-requests/2026-12-10_endless-war_scene-concepts.md) |
| 新曲封面（AR-034，3 張） | 已交付待檢查 | [需求單](../art-requests/2026-12-10_endless-war_new-covers.md) |
| 第二輪提問 | 使用者直接回「開工」；略過的題目採用建議 | PLAN.md 第一節 |
| `PLAN.md` | 已寫 | `03_endless_war/PLAN.md` |

## 12 月 10 日美術交付

AR-030 至 AR-034 共 37 張審稿 PNG 已按需求單歸檔。上表連到五份逐圖索引，可由各單據下載對應原圖。五套原生 ZIP 與審稿圖放在同一個用途資料夾。18 張 3000×2000 設定圖由原生圖層組版，保留原始解析度的三視圖，並加入補繪。其餘 19 張的橫式生成稿為 1672×941、直式為 941×1672、封面為 1254×1254，另按指定尺寸輸出審稿 PNG。檔名、尺寸與兩份 SHA-256 可在[交付清單](../../03_endless_war/assets/records/endless_war_art_delivery_2026-12-10.csv)查閱。

美術已做 PNG 完整性、縮圖辨識、風格圖與灰模構圖比對。依 PLAN，遊戲已開工。三張風格示意可供使用者選定三色比例、材質及禁用色。人物、巨獸、場景與封面均待使用者驗收。

## 灰模

- 開啟：在 `03_endless_war/proto/` 執行 `python3 -m http.server`；預設分支上線後可由 Pages 開啟 `03_endless_war/proto/`。
- 內容：起點 → 有掩體的戰鬥房（摧毀 2 座異化核心開門）→ 朱厭首領房（圓形、扇形、長條三種地面預警）→ 喚醒取得一次性召喚技。三人衛焰（火拳、爆炎衝刺）、沈霆（雷槍、連鎖閃電）、白芷（狐火、治療淨化區），合力技補血復活。
- 自動檢查：`qa/playthrough.cjs`（真實鍵盤從起點打到副本完成）、`qa/touch.cjs`（CDP 模擬觸控 12 項）、`qa/death.cjs`（全滅與重來）。
- 未驗證：真機觸控與手感、真機效能（SwiftShader 約 25 fps 不算數）、真人試玩難度。灰模不是副本規劃，不必通過 dungeon-check。

## 已知待辦

- 03 的 `tools/gate.json` 尚未建立；開工後由 ③ 建立，並把灰模三支腳本登錄到模塊 02。
- 參考畫面板的 Steam 截圖版權屬原公司，只作內部參考。
