# 無盡之戰 EW-TRIPO-4 巨獸動作展示

以專案的 Three.js、GLTFLoader 和 AnimationMixer 載入遊戲版近景 GLB，逐格讀出已綁定的骨架動畫。為方便檢查細節，各模型按全動作範圍獨立取景，並排大小不能用來判斷遊戲裡的相對身高。燈光、接地陰影、星空與字幕限展示使用。遊戲內的傷害判定、節奏、光效及 HUD 另見實機驗證。

| 起始時間 | 左側 | 右側 | 取景 |
| --- | --- | --- | --- |
| 00:00.000 | 小型巨獸 | 夔 | 正側 |
| 00:10.042 | 狍鴞 | 帝江 | 正側 |
| 00:20.083 | 小型巨獸 | 夔 | 背側 |
| 00:30.125 | 狍鴞 | 帝江 | 背側、側面 |

每一段 241 幀，分別為待機 58 幀、移動 48 幀（兩輪）、攻擊 26 幀、技能 42 幀、受擊 18 幀、死亡 49 幀（含最後姿勢停留）。片中的動作依上述時間對齊，遊戲實際速度由各關卡控制。輸出 1280 × 720、每秒 24 幀、H.264、無音軌，共 964 幀，約 40.17 秒。

## 重現

本次使用 Linux、Node.js 24、Playwright 1.62.1、Chromium 156、FFmpeg 7.1.5（libx264）與 Noto Sans CJK TC Bold。腳本讀取本機檔案，不連線至 Tripo 或線上遊戲。請在工作副本執行，以免覆寫已歸檔的影片與影格。

```sh
export EW_THREE="/path/to/games/03_endless_war/vendor/three"
export EW_FONT="/path/to/NotoSansCJKtc-Bold.otf"
export EW_MODEL_DIR="/path/to/local/GLBs"
export EW_CHROMIUM="/usr/bin/chromium"
node show.cjs sample 4
node show.cjs final
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration demo.mp4
```

確保 Node 可載入 playwright，且 FFmpeg 在 PATH 中。四個檔名依下列清單放在 EW_MODEL_DIR 中。可在本機用符號連結指定輸入。sample 模式只產生抽格檢視圖，final 模式輸出同資料夾下的 demo.mp4。模型檔案的 SHA-256 如下。

```text
8ec006f51f25f1bf9bf79b5ebfe9f4f68d6e6bbc0ac885ab63cca71ff0c10f9d  mini.glb
01b1c7286d423d47522a7592d3001242554a24f39fc9921d7568e139ffab6c42  kui.glb
4dfcebbe4b695cde4acc3d16848433063faf34148c5ae932c5c77fcc90cfe6c4  pao.glb
90429f6506a95cc95e3039e4c50fd2eb985de167f5d2551dcbbc67d74ceeeb1b  di.glb
```

## 檢查影片

安裝 Python 3、NumPy 及 FFmpeg 後執行 `python3 qa.py`。程式核對格式、音軌數及幀數，再逐格解碼，分別統計每隻巨獸每個視角六段動作的亮度變化。輸出的 top/bottom max 是渲染區上下各四列相對該段首幀的最大亮度差，供檢視是否碰到裁切邊界。動作變化量只用來發現停格，穿插、造型與時機仍需看片判斷。

[本批展示片](../../../../game-library/records/ew-tripo4-r1-motion/asset.mp4) · [完整解碼檢查](verification.txt)。驗證保存的影片時，將 asset.mp4 複製到本目錄，命名為 demo.mp4。
