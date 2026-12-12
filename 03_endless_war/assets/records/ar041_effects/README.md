# AR-041 元素、首領與巨獸戰鬥特效

[19 張特效總覽](overview.png) · [逐圖規格、幀速、播放及 SHA-256](manifest.json)

19 張透明圖集合計 164 格。火焰、火羽和建築碎裂各有 16 格。兩色雷條各有四款分支，從左到右連接施放者與命中目標。原畫使用三張分件母圖，雷條依兩端定位繪製。格與格之間保留透明邊界；以左上起點逐列取樣。

在遊戲頁加上 `?dev=all&artReview=ar041&stage=1-1` 可檢閱衛焰的火焰與火羽、白芷的光環與狐火、沈霆的雷，以及隊員閃避。第二關 `stage=1-2` 可看到朱厭倒地與喚醒後的特效。其餘圖集供後續對應的技能與過場使用。一般戰鬥及審稿標題畫面均不請求本批圖集。

Chromium 390×844 實測衛焰觸控技能、沈霆連鎖雷命中端點、閃避、朱厭倒地及喚醒後演出。已驗證九張遊戲用貼圖能解碼，場地切換後畫面物件會清除。縮減動態設定會固定特效圖格。

## 重建

在 `03_endless_war` 目錄使用安裝 Pillow、NumPy 與 SciPy 的 Python 3 執行下列命令。輸出的 PNG 保留於 `assets/source/pic/fx`，接入遊戲的圖集另存無損 WebP。

```sh
python3 tools/art/build-ar041-effects.py --preview assets/records/ar041_effects/overview.png
```
