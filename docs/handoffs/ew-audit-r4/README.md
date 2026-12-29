# EW-AUDIT.3.4 骨架比對

[同步雙畫面](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/motion/rig4/) · [關節近拍](../../../03_endless_war/review/ew-audit/motion/rig4/EW-Joints-R4.mp4) · [六人同操作](../../../03_endless_war/review/ew-audit/motion/rig4/EW-Motion-R4.mp4)

左為正式基準 r31，右為同程式的 rig4=1 分支。Chromium 行動視窗，SwiftShader，固定時鐘、亂數和起點，僅停用全遊戲背景預抓，場景資產照常載入。無聲。近拍在 1-1、1-2、4-2 內指定模型及動作，以遊戲渲染器換鏡位，每秒 60 步取 30 幀，原速、慢放及定格。六人片使用 1-1 中央車站相同操作跑遊戲 step，取鏡頭中央兩倍，12 fps，未錄 HUD。非手機硬體效能報告。

## 可重跑檔案

從本目錄執行，先用可回應 HTTP Range 的伺服器供應 03_endless_war。需 Chromium、Playwright、Node、Python、FFmpeg 與 Noto CJK。中間檔輸出至工作目錄，請先複製到暫存處。

```sh
export G=/path/to/games/03_endless_war
export BASE=http://127.0.0.1:8069
export W="$PWD" D="$PWD"
mkdir -p qa
node capture.cjs && python3 finish.py
node input.cjs "$BASE" && bash join.sh
node review.cjs "$BASE"
```

- gameplay.json 為兩邊的輸入觸發、座標及各步落腳資料。兩版 6 人各 156 步，切換時間與位置相同。heroes.json 由 tools/tests/hero-rig4.cjs 測 75 條指令、1,500 幀。六人共調整 10,003 個含 UV 拆點的頂點。受影響面 3,112,980 面次，反向風險 29,780 → 18,283，面積不足原來 5% 的面次 921 → 337。但衛焰 94 → 115，沈霆 32 → 63。重建見 tools/audit/hero4。
- beast.jsonl 為 82 幀混合動作的非嘴部有向邊次。小型巨獸及狍鴞近遠景合計，拉過兩倍 8,694 → 0、短於三成 3,832 → 342。beast-268.txt 為含獨立動作在內的 268 姿勢，採去重邊，不與前者相加。夔、帝江不動。見 tools/tests/beast-r4-*。
- others.json 及 others-before/after.json 由 tools/tests/other-rig4.cjs 比對其他 20 份、107 段、每段 16 幀。修 11 份。原長兩倍以上且增量超過網格對角線千分之二的邊次 11,367 → 5,898，包含燭龍嘴部開合片。朱厭兩版原有部分交叉仍在，另測兩動作十幀未增加。精英手指和大腿錯接以特徵三角面核對再分離封口。
- 627 項通過 604，baseline-failures.txt 與交接 r31 失敗名稱集合一致。1033 筆資產索引通過。正式預設、插畫、GLB、音樂、美術審核紀錄及 Tripo 帳戶均未變更。
