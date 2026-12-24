# 戰鬥英日美術字

20261214a2 接入，待使用者驗收。字稿與語系檔同版管理，執行時不載入字型母檔。繁中與三語蓄勢仍讀取 `assets/runtime/pic/ui/ult-gallery/` 的原稿。

| 系列 | 語系與選圖規則 | 尺寸與錨點 |
| --- | --- | --- |
| 巨靈十型態 | `duel_{actor}.svg#small-{lang}`、`#big-{lang}`，語系為 `en`、`ja`。畢方大招與衛焰共用 `title_weiyan.svg#weiyan-{lang}` | 2200 × 660，透明。依原巨靈畫面靠我方右下或敵方左下 |
| 六人共鳴、支援與神炎 | `title_{actor}.svg#{actor}-{lang}`，神炎為 `divine` | 2200 × 850，衛焰 2200 × 733，透明。沿用 `.ult-mark.painted` 取景 |
| 五組合力 | 同一主角的圖集以 `#bond_{actor}_{partner}-{lang}` 取圖。配色順序見 `tools/art/localized-titles.cjs` 的 `partners` | 與首名角色同尺寸，雙人構圖置中 |
| 九組擬聲字 | `js/ui/impact-glyphs.js` 以 `combat.ono.*` 的譯文取向量筆畫，依出招者著色 | 與繁中共用 177 × 152 的 viewBox，中心定位，避開戰鬥介面 |

17 張 SVG 依角色與用途分組，共 62 個圖層。各層佔用整個畫布，無須裁切。用 `js/ui/ultimate.js` 的 `titleURL` 將版本參數放在 `#` 之前，直接讀取未指定圖層的 SVG 會透明。所有筆畫含描邊及投影均需留在畫布內。動畫、減少動態、按鍵與冷卻狀態由現有遊戲流程管理。

## 重建與檢查

沿用既有 NotoSerifCJKtc-Black.otf（[SIL OFL 1.1](../../assets/runtime/fonts/OFL.txt)，SHA256 `3ad2c936d8757c8c4d661394592a40d29bd66351d0e6971310f19b159d380db7`）。日文字形使用字型內的 OpenType `JAN` 在地化替換。此版使用 Node 24、Python 3.12 與 fontTools 4.61.1。

在遊戲根目錄修改 `i18n/en.json`、`i18n/ja.json` 後執行下列指令。保留 `--localized` 只重建英日圖集與擬聲字。變更合力技譯名須同時核對分色位置。

```sh
node tools/art/duel-type.cjs /path/to/NotoSerifCJKtc-Black.otf --localized
node --test tools/tests/localized-lettering.test.mjs
```

以瀏覽器實際讀取各片段，在 800 px 寬檢查四邊均有透明留白。同步檢查直式 390 × 844 的共鳴、合力和橫式 844 × 390 的大小招，尤其英文最長名稱、日文濁音與雙人分色。
