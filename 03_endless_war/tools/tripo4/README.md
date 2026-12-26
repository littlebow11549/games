# EW-TRIPO-4　由高模製作四獸遊戲版

[實測與交接](../../../docs/handoffs/2026-12-26-endless-war-tripo4-runtime.md) · [骨架檢查](checkrig/README.md) · [動作錄製](film/README.md)

在這個目錄的乾淨副本執行，需有本倉庫的 Git 歷史。assemble.py 固定讀取十件原始高模全部到齊的 74206d9，逐卷核對編號、長度與 SHA-256，接合後再次核對整件雜湊及內嵌貼圖。資料只寫進本機 sources/。若已有核對過的資料夾，可把 EW_SRC 指向含 body/ 與 props/ 的路徑並跳過接合。全程不呼叫建模服務。只在全新目錄重建，勿將舊批次的 UV、權重或貼圖混入。

Linux、Python 3、g++、OpenMP、Embree 4 開發庫與 meshoptimizer 原始碼。先在獨立環境安裝相依套件。若只檢查已交付的 GLB，直接按照 checkrig 執行。

```bash
set -eu
python3 -m pip install numpy==2.3.5 scipy==1.17.0 pillow==13.0.0 xatlas==0.0.11
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=4
git clone https://github.com/zeux/meshoptimizer.git /tmp/ew-meshopt
git -C /tmp/ew-meshopt checkout 67a14bf4845963b35b67f857234ab3baf62260d9
g++ -std=c++17 -O3 -shared -fPIC /tmp/ew-meshopt/src/{simplifier,indexgenerator,allocator}.cpp -o simp.so
g++ -std=c++17 -O3 -shared -fPIC -fopenmp bake.cpp -lembree4 -o project.so
python3 assemble.py
mkdir -p data
models=(mini kui pao di banner pendant vial clock bells shard)
python3 simplify.py "${models[@]}"
python3 unwrap.py "${models[@]}"
python3 bake.py "${models[@]}"
python3 far.py
python3 build.py mini mini-far kui kui-far pao pao-far di di-far
python3 frame.py
```

- 減面前先焊接相同位置，張嘴處加權保形。各檔獨立展 UV，從高模雙向投射，重烘顏色、粗糙度金屬度與法線。遮罩依本批高模座標與顏色設計。頂點佈局、來源貼圖序或身體比例改變時要重查。不同平台的展 UV 與壓縮結果可能有差異。
- 近景本體貼圖 2048，配件 512，浮晶 256。遠景各減半。四份角色模組定義關節、蒙皮範圍、姿勢、配件掛點。build.py 用每點最多四個權重，動畫 30 Hz，原地播放。frame.py 依決戰鏡頭與兩種精度取樣全部動作，用於檢查 tripo4.js 相機範圍。
- 在倉庫根目錄啟動 python3 -m http.server 8067 -b 127.0.0.1。安裝 Playwright 與 Chromium，依序執行下列指令。迷宮透過測試用參照讀出當前首領，在拍攝前核對模型和變身狀態。比對排版需 @napi-rs/canvas 與中文 OTF。檢查終端輸出，逾時截圖不可作為成品。

```bash
node capture.cjs 3d 1-1 4-2 3-2arena 4-2arena 6-1arena
node capture.cjs tripo 1-1 4-2 3-2arena 4-2arena 6-1arena
EW_FONT=/path/to/NotoSansCJKtc-Bold.otf node compare.cjs ./3d ./tripo .
```
