# 片尾製作備忘

## 燈火第九鏡

在暫存目錄執行，使用 FFmpeg、Bash 與 C++17。取 53a41acb 版的 ending-lanterns.mp4 為 orig.mp4，將新增的 endless_war_ed09_lanterns_bridge.png 命名為 plate.png，連同 fix.cpp、mux、verify 放置同層。

```sh
c++ -O3 -std=c++17 fix.cpp -o fix
ffmpeg -v error -i plate.png -pix_fmt rgb24 -f rawvideo plate.rgb
ffmpeg -v error -ss 48 -i orig.mp4 -frames:v 181 -pix_fmt rgb24 -f rawvideo - | ./fix > new.rgb
bash mux
bash verify
```

驗證原音相同，2160 格中只改到第 1440 至 1620 格。若來源版的關鍵幀或色彩空間變更，先重做剪點檢查。

## 真結局動態分鏡

在 restoration 內放置解壓的 EW-DOT-True 目錄。使用系統 Chromium、Playwright 與 FFmpeg。從此目錄啟動本機靜態伺服器，供渲染腳本讀取分鏡包內的 scenes。音訊目錄可用 EW_AUDIO 指定。

```sh
python3 -m http.server 3988 --bind 127.0.0.1
# 另一終端在同一目錄
node subs.mjs
bash mix
node render.cjs movie | ffmpeg -f image2pipe -framerate 25 -i - -i EW-DOT-True/video/score.m4a -c:v libx264 -pix_fmt yuv420p -crf 17 -c:a copy -movflags +faststart restoration.mp4
```

本檔是重製步驟。編碼器版本與圖形環境可能導致位元組不同。交付時長 30 秒，共 750 格，字幕另放同名 zh-Hant.vtt。

## i5 燈火交接、橋上與河岸

在空白的暫存目錄，用 assets/_alternate/cinematics/i4/ending-lanterns.mp4 作為 orig.mp4。從 assets/source/pic/cinematics 複製下列原畫並改名。

- endless_war_ed06_gift.png → gift.png，石破交燈給海瀾
- endless_war_ed07_saint.png → saint.png，月璃看掌中的光
- endless_war_ed11_baizhi_shenting.png → plate.png，白芷與沈霆由近拉遠
- endless_war_ed12_watch.png → watch.png，衛焰看著橋上的兩人與燈火

複製 bridge 到同一目錄執行 `bash bridge`。交付 final.mp4，保留原音及三語字幕。30 fps 的 2160 格中，重新編碼區間為 897–1249 及 1799–2159（從 0 起算）。第 31 首〈青銅之鐘〉由遊戲在鏡淵開場啟動，未混入影片。
