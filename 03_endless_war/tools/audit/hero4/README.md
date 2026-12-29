# EW-AUDIT.3.5 主角蒙皮重建與驗收

正式版預設套用第五輪權重。以 rig4=0 回到 r31，rig4=1 與正式預設相同。頂點排序或座標指紋不符便保留 r31。遊戲只讀取稀疏權重表，無須執行下列離線工具。

從遊戲站根目錄執行。另開終端啟動靜態伺服器。本次使用 Linux、Chromium、Playwright、g++、NumPy 2.3.5、SciPy 1.17.0。JSON、NPY、共享函式庫均輸出到暫存目錄。

```sh
GAME=$PWD
URL=http://127.0.0.1:8069
SRC=$GAME/tools/audit/hero4
cd "$(mktemp -d)"
export OPENBLAS_NUM_THREADS=1
actors="weiyan shipo hailan yueli baizhi shenting"
mkdir base
DENSE= node "$SRC/poses.cjs" "$URL"
python3 -B "$SRC/fit.py" $actors
python3 -B "$SRC/pack.py" r4.js
mv *.npy base/
DENSE=1 node "$SRC/poses.cjs" "$URL"
g++ -O3 -std=c++17 -fPIC -shared "$SRC/contacts.cpp" -o libcontacts.so
python3 -B "$SRC/refine.py" $actors
python3 -B "$SRC/pack.py" candidate.js
cmp candidate.js "$GAME/js/world/hero-bind4.js"
python3 -B "$SRC/compare.py" r4.js candidate.js > compare5.json
DENSE=1 node "$GAME/tools/tests/hero-rig4.cjs" "$URL" > dense5.json
```

## 擬合方式

- 每條動作以 35 ms 步進 20 幀。第四輪先從 75 條動作隔三幀取樣，共 525 幀。依同位置頂點建立鄰接，處理超過 2.5 cm 的邊與周圍一圈，衛焰擴兩圈並允許脊椎支撐腋下。
- 第五輪用全部 1,500 幀，保留原有局部影響骨，每點最多四骨。一起約束有向面積、絕對面積、短邊壓縮、長邊拉伸和非鄰接面穿插，限制新舊權重造成的單點位移。保留原控制器、動作、骨長、網格及 UV，每組同位置 UV 分點共用一份權重。
- 溫和處理白芷、月璃、海瀾的多層服飾，避免為了分離重疊布片而產生新的扭曲。

## 驗證範圍

compare5.json 比較第四輪與第五輪量化後的權重，dense5.json 實際載入網站，比較 r31 與第五輪並檢查 UV 接縫及切換行為。反翻指三角形法線與骨骼變換後的參考法線方向相反。塌縮指面積低於原始 5%。壓縮指去重後的邊短於原長 40%。以上只統計權重調整區域。

相交按每幀內至少一面受修權的非鄰接三角形配對計。共用同一綁定位置者視作鄰面。以包圍盒樹篩選，再以分離軸測試找出穿入深度大於 1 微米的配對。多層衣物與隱面也算在內，無法由總數判斷實際可見性。這套指標不含與武器、其他角色或場景物件的碰撞。石破後領採綁定空間三角形中心 Y 在 1.53 至 1.81、X 絕對值小於 0.37、Z 小於零的區域估計。
