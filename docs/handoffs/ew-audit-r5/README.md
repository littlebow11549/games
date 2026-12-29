# EW-AUDIT.3.5　無盡之戰正式版關節驗收

[遊戲入口](https://littlebow11549.github.io/games/03_endless_war/?v=20261229r33&lang=zh-Hant) · [前次實機比對](../ew-audit-r4/README.md) · [手動對照第五輪變更](https://github.com/littlebow11549/games/compare/d8e160b8...claude/fervent-ride-4h0vjm)

20261229r33 將原本試玩開關下的修正和本輪改善一併設為正式。相同的 GLB 和動作曲線，載入時在網格副本調整關節影響範圍。第四輪基準是 d8e160b8 加 rig4=1。第五輪共檢視 34 份骨架，含遠近兩級，調整其中 31 份。未改任何插畫、貼圖、模型資產或遊戲數值。未使用 Tripo 付費服務。

| 承辦及量測 | 第四輪 | 第五輪 |
|---|---:|---:|
| 動效部 heroes4 · 六人面積低於原來 5% 的面次 | 337 | 61 |
| 六人受修改區的反向風險面次 | 18,283 | 11,022 |
| 六人受修改區非鄰接面相交 | 344,971 | 331,528 |
| 美術部 beast4 · 小型巨獸、狍鴞、夔近遠景縮至三成以下的邊次 | 402 | 0 |
| 上述三獸排除綁定時交疊後的相交面對 | 16,414 | 3,828 |
| 角色驗收部 others4 · 其餘 20 份明顯拉伸邊次 | 6,080 | 3,577 |
| 其餘 20 份明顯擠壓邊次 | 23,172 | 19,080 |
| 其餘 20 份抽查相交面對 | 68,326 | 67,123 |

## 如何讀這些數據

- 每幀都計數。各組範圍與閾值不同，不能跨組加總。交叉含內層、甲片及衣物疊層，無法直接當作畫面中可見瑕疵數。未做實體手機效能測試。
- [六位主角](compare5.json) 共 75 路線、1,500 幀、3,112,980 面次。石破後領面積塌縮 5 → 0，仍有 44 面次在肘臂、腿和踝。更強的平滑會增加反翻和交叉，未採用。另見 [r31 到本版](dense5.json) 及獨立瀏覽器抽查 [R4](cross-before.json) 和 [R5](cross-after.json)，每條路線三個時間點、全身非相鄰三角形，六人各自減少。
- 三獸比對 [82 幀混合動作](beasts.jsonl) 與 [交叉](beast-contacts.txt)，超過兩倍的非嘴邊次仍為零。狍鴞胸腹、腿與小型巨獸甲片尚有相交。另有 [268 姿勢去重檢查](beast-268.txt)。帝江維持原樣。
- 其餘 [R4](others-r4.json) 和 [R5](others-r5.json) 取 107 段各 16 幀，校正骨架尺度。拉伸需超過兩倍且增量超過網格對角線 0.2%。擠壓計原長超過對角線 0.4% 且縮至一半以下。相交每段抽三幀，朱厭斬擊、吼叫各抽五幀。保留嘴部和必要關節動作。朱厭、旋龜仍有交疊。相柳未修改。
- [入口](entry.json) 與 [1-1 回放](play.json) 使用 Chromium 390×693 檢查正式預設，不帶 rig4。後者以 dev=all 載入隊員，六人各 156 步，檢查所有 10,003 個調權點、六種變身、觸發序列、腳底及座標。與 r31 指令座標相同。未錄製新的比對影片。全套 627 項通過 604，23 項與[既有失敗](../ew-audit-r4/baseline-failures.txt)相同。資產索引 1,033 筆未變。

## 重現

在 03_endless_war 根目錄啟動本機靜態伺服器，安裝 Playwright 和 Chromium。主角離線建置見 tools/audit/hero4，其他骨架見 tools/audit/other5，巨獸見 tools/tests/beast-r4-weights.py。使用完整 Git 歷史可重跑主角第四輪的交叉測試。

```sh
URL=http://127.0.0.1:8069
node tools/tests/rig-release-entry.cjs "$URL"
node tools/tests/rig-release-play.cjs "$URL"
node tools/tests/rig-release-crossings.cjs "$URL" --before
node tools/tests/rig-release-crossings.cjs "$URL"
DENSE=1 node tools/tests/hero-rig4.cjs "$URL"
node tools/tests/beast-r4-skin.cjs "$URL"
node tools/tests/other-rig4.cjs 4 "$URL"
node tools/tests/other-rig4.cjs default "$URL"
node --import ./tools/tests/register.mjs --test tools/tests/*.test.mjs
```
