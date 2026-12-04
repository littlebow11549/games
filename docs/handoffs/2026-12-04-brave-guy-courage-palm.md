# 勇氣超人｜勇氣推掌、主角普攻與場景原稿

使用者於 2026-12-04 指示將目前成品更新到正式並歸檔。玩家從[正常遊戲入口](https://littlebow11549.github.io/games/02_brave_guy/)開始或續玩。入口版本為 `20261204palm`。

## 遊戲內對照

| 對象 | 正式行為 | 對應檔案（相對於 `02_brave_guy/`） |
| --- | --- | --- |
| 學生、上班族 | Q／畫面推掌鍵對前方短距離敵人造成打擊與擊退。冷卻 6 秒，牆壁與關閉的戰鬥門會阻擋攻擊。 | `js/main.js`、`js/push-palm.js`、`css/character-art.css` |
| 招式字卡 | 依照當前語言顯示「勇氣推掌」、「Courage Palm!」或「勇気の掌打！」，同一張圖含三個 512 × 220 的格位。變身後 Q 使用原勇氣衝拳。 | `js/palm-art.js`、`assets/runtime/lossless/pic/titles/` |
| 主角普攻 | 學生、上班族、變身主角各有左右拳。依現役 GLB 的骨架調整蓄力、出拳與收勢，與原命中時間對齊。 | `js/visuals.js`、`js/protagonist-punch.js`、`assets/manifest.json` |

## 素材歸檔

- [推掌來源對照](../../02_brave_guy/assets/records/brave_guy_record59_courage_palm_sources.json) 記錄 418 × 418 圖示、1536 × 220 三語圖帶、掌心向量、生成字稿、組版向量、共用來源與重建工具。正式版本對應試玩提交 `17776b22172fede8fc29497880d197ae02a97aa2`。
- [16 關場景來源對照](../../02_brave_guy/assets/records/brave_guy_record58_campaign_mesh_sources.json) 收錄 47 個現役檔案與 19 件原稿。2-2 的兩份 JSON 可以直接核對正式場景包；其餘 15 關的高精度網格保留早期版次，重製 1-2 與 2-1 的現役版本請從正式場景包解壓。[場景發布紀錄](2026-12-03-brave-guy-scene-upgrade.md#production-20261204)
- [遊戲素材總索引](../../02_brave_guy/assets/records/brave_guy_asset-index.md) 提供依用途查找的入口。[機器可讀清單](../../02_brave_guy/assets/records/brave_guy_asset-inventory.json) 記錄現役檔與原稿的大小、SHA-256 及引用位置。

## 驗證

在倉庫根目錄執行 `node --test 02_brave_guy/tools/*.test.mjs`。推掌測試覆蓋方向、距離、牆與戰鬥門，普攻測試直接讀取三個現役 GLB 並採樣左右拳；同套測試亦建構 16 關場景。

以 HTTP 提供 `02_brave_guy/` 後，執行 `node 02_brave_guy/tools/qa/courage-palm.cjs http://127.0.0.1:8765/`。使用桌面 Chrome 的手機視窗驗證三語出招、獨立冷卻、字卡播放時間、橫式按鈕與變身換招。實體手機的觸控手感與幀率仍待實機確認。

本機全套 118 項測試通過。Chrome 從一般入口建立新檔並在 1-0 用 Q 施放推掌；另以隔離測試存檔進入 3-1，用畫面按鈕測試上班族推掌。小天使與惡夢的原有招式圖示、名稱亦逐一驗證。71 個新登錄素材皆已核對檔案大小與 SHA-256。
