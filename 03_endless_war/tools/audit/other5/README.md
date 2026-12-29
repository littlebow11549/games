# EW-AUDIT.3.5 其他角色的蒙皮驗收

涵蓋 20 份模型與 107 段動作，英雄及 Tripo4 由各自的工具檢查。19 份模型在載入時套用已驗證的局部權重，保留原 GLB、骨架、貼圖與動作軌。相柳 beast02 只有頭部獨立性檢查片段，保留原權重。模型頂點數與位置雜湊必須吻合才會套用修正。

## 重建

在遊戲根目錄提供 HTTP 服務，以下以 8069 為例。工具使用 Node、Playwright、Chromium、g++、Python 3.12、NumPy 2.3.5、SciPy 1.17。先建立全新的暫存目錄。權重建置不需要重新生成模型。

```sh
game="$PWD"
work="$(mktemp -d)"
export OPENBLAS_NUM_THREADS=1
EW_POSE_DUMP="$work" node tools/tests/other-rig4.cjs 4 http://127.0.0.1:8069 > "$work/r4.json"
(
  cd "$work"
  scripts="$game/tools/audit/other5"
  g++ -O3 -shared -fPIC "$scripts/contacts.cpp" -o cross.so
  python "$scripts/fit.py" *.glb.json
  python "$scripts/select_fit.py"
  python "$scripts/pack.py" candidate.js
)
cmp js/world/rig4-weights.js "$work/candidate.js"
node tools/tests/other-rig4.cjs default http://127.0.0.1:8069 > "$work/r5.json"
```

`fit.py` 用各姿勢的實際骨骼矩陣估算頂點位置，限制每個頂點最多四根骨骼，並處罰位移過大、邊過度伸長或收縮。下顎、眼皮及手指保留原動作。`select_fit.py` 比較各候選區域內的三角形交叉，復原引起額外交叉的頂點，再選擇符合條件的權重。礦工的兩組網格一起測量。重建時應比對輸出，若更換模型或動作，必須重新實測與審視實機。

## 判讀

每段動作取 16 個時間點。拉伸事件是長度超過原長兩倍且增加量超過該網格對角線 0.2% 的邊次。擠壓事件是原長超過對角線 0.4%、變形後小於原長一半的邊次。量測採初始骨骼矩陣的單位尺度校正；同時輸出未校正的 rawBad、rawCollapsed。一般動作抽查第 4、8、12 格，朱厭吼叫與斬擊抽查第 3、6、8、10、12 格，格號從 0 起算。檢查非相鄰三角形彼此相交，不計共面和只有端點接觸的情形。

同一處可能在多幀重複計數。原本嵌入身體的配件、髮束及嘴部活動片也可能相交。跨幀總量下降不保證每幀都無穿插。完整檢查包含所有網格，不能用建置工具只量測變動區域的數字代替。
