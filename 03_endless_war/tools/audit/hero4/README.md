# EW-AUDIT.3.4 主角蒙皮重建

從遊戲站根目錄執行，先在另一個終端啟動靜態伺服器。本次使用 Chromium、Playwright、NumPy 2.3.5、SciPy 1.17.0。暫存 JSON 與 NPY 僅是可重建的中間檔。

```sh
GAME=$PWD
URL=http://127.0.0.1:8069
SRC=$GAME/tools/audit/hero4
cd "$(mktemp -d)"
node "$SRC/poses.cjs" "$URL"
export OPENBLAS_NUM_THREADS=1
python3 -B "$SRC/fit.py" weiyan shipo hailan yueli baizhi shenting
python3 -B "$SRC/pack.py" candidate.js
cmp candidate.js "$GAME/js/world/hero-bind4.js"
DENSE=1 node "$GAME/tools/tests/hero-rig4.cjs" "$URL"
```

75 條動作各採 20 個 35 ms 時間點，隔三幀取樣共 525 幀擬合，DENSE 再測完整 1,500 幀。依同位置頂點建立鄰接，處理超過 2.5 cm 的邊與周圍一圈，衛焰擴兩圈並允許脊椎支撐腋下。每點最多四個局部影響骨，保留原控制器、動作、骨長、網格及 UV。量化時為每個同位置的 UV 分點寫入相同記錄。

試驗僅在 rig4=1 生效，頂點排序或座標指紋不合便回退。測試中 collapsed 指面積低於原始 5%，reversed 指蒙皮三角形法線與骨骼轉換後參考法線方向相反。兩者皆為受修改三角形逐幀累計的風險訊號，無法單憑此測試排除穿模或判定實際可見性。

第二階段以骨骼變換後的參考法線估計各三角形有向面積，降低局部反翻風險。每個點相對第一階段的調整量限制在 1.2 cm 內，且不得超過所連邊距離第一階段最大拉伸剩餘幅度的 46%。限制適用於擬合姿勢。
