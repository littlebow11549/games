# AR-122 人物製作及驗證

母檔在 [AR-122](../../../docs/art-requests/deliveries/AR-122/manifest-v1.json)。在 `05_skybound_riders` 執行，準備約 2 GB 額外空間。先確認五份收件檔都在本機。工具不呼叫 Tripo，處理期間不會寫入原件或上傳資料。Node 22、Python 3.12、NumPy 2.3.5、Manifold 4.0.0。`NODE_PATH` 讓既有 Sharp 工具共用暫存安裝。下方會另外產生一份輸出供逐項比較。

```sh
R="$(mktemp -d)"
npm install --prefix "$R/build" meshoptimizer@1.3.0 three@0.188.0 gltf-validator@2.0.0-dev.3.10 sharp@0.35.5
python3 -m pip install --target "$R/build" numpy==2.3.5 manifold3d==4.0.0
export NODE_PATH="$R/build/node_modules" PYTHONPATH="$R/build"
python3 tools/actors/receive.py "$R"
node tools/actors/reduce.mjs "$R" blade angel pilot psy armor
python3 tools/actors/panels.py "$R" blade angel pilot psy armor
node tools/actors/pack.mjs "$R" "$R/models"
node tools/actors/verify.mjs "$R" "$R/models"
node tools/actors/portable.mjs "$R" "$R/models"
SR_ASSEMBLY=yes SR_QUALITY=medium node tools/actors/pack.mjs "$R" "$R/assembly"
node tools/actors/portable.mjs "$R" "$R/assembly"
```

- `receive.py` 先驗 ZIP 與內部 GLB 的 SHA-256，另外四位直接驗 GLB。`reduce.mjs` 依位置、UV、法線與臉部固定點處理三檔。`panels.py` 從閉合面分出衣片、羽翼、髮束等區域。`.mesh` 與 `.cut` 是本機中間檔。
- `bind.mjs`、`linings.mjs`、`handle.mjs` 和 `tangents.mjs` 處理各自的權重、劍仙腿部內襯、駕駛握姿與法線切線。校正值在 `js/riders/dimensions.js`。保留 Y 向上、正面繞 Y 旋轉 180 度到 −Z，單一比例，腹部為原點，單位公尺。
- `pack.mjs` 輸出標準 glTF 2.0 二進位檔。九段循序動畫與遊戲內的連續動作共用骨架。遊戲用 GLB 僅存本體，`js/riders/costume.js` 按需載入並掛上裝備，避免重複存三份裝備。`SR_ASSEMBLY=yes` 另輸出同場雙網格，供外部檢視器播放整套人物，遊戲不會請求它。
- `verify.mjs` 對九個動作另加技能逐頂點量測，逐檔看 `poses-all.json` 及實畫，特別檢查靴底、車把、翼根、噴口。`portable.mjs` 用 Khronos 驗證器、標準 Three.js GLTFLoader 與實際 JPEG 解碼，逐動作取四個時間點驗證本體與裝備。接受的版本才替換 `assets/runtime/models/*_ar122_*.glb`，執行 `node tools/audit.cjs --write` 並核對原件和本體 SHA。
- 檢查現有交付不必減面。以 `assets/runtime/models` 取代驗證命令中的 `"$R/models"`，執行 `node tools/audit.cjs`、`node tests/loads.cjs`、`node tests/studio.cjs blade angel pilot psy armor`、`node tests/mobile-cast.cjs`。另以 `SR_WEBKIT=1` 重跑手機測試。測試環境要有 Playwright、可用的 WebGL 2 與對應瀏覽器。
- 遊戲中以 `?stage=studio&rider=blade&lang=zh-Hant` 查看模型，`?stage=riders&map=streets&timings=1&lang=zh-Hant` 實飛再暫停看裝置幀時。`?dev=all&models=classic` 僅供舊造型比較，隔離正式紀錄。模擬測試沒有涵蓋實體手機的持續發熱及耗電。
