# 無盡之戰 r36｜九關實戰與六人動作對照

2026-12-30 · EW-AUDIT.3.8D · release/ew-four · 基準 9df67c9c（r35b）· 試玩 20261230r36

[九關實戰 MP4](../../../03_endless_war/review/ew-audit/motion/r36-stages.mp4)　[六人動作半速 MP4](../../../03_endless_war/review/ew-audit/motion/r36-team.mp4)　[前兩關 r35 影片與路線](../ew-audit-r9/README.md)

左側為同一組建的預設外觀，右側為試玩。下表點關卡即進入評測模式，與正式存檔分開。參數 look=film 開啟人物光影，再加 battle=1 開啟戰鬥改動。移除兩者回到預設，單用 battle=1 不啟用。保留插畫、原模型、控制、鏡位、判定與正式預設。配音、水花與物理不在本次範圍，未使用付費生成。

## 九關實戰

每關選一個戰鬥房間，以相同輸入比較 2.4 秒。每列統計 48 個時點每幀的平均三角形數和最高繪製呼叫次數。4-2 需先在編隊選石破，首領房可由評測面板跳到首領。6-1 略過開場後出擊。3-2 取雷鼓大廳。影片未逐房遍歷。

|片中起點（秒）|試玩|房間與出戰角色|平均三角形數|變化|最高繪製呼叫|
|---:|---|---|---:|---:|---:|
|0.0|[2-1](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=2-1&lang=zh-Hant&look=film&battle=1)|貨櫃港・卸貨區／月璃|157,788 → 106,259|-32.66%|69 → 70|
|2.4|[2-2](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=2-2&lang=zh-Hant&look=film&battle=1)|九首之井／海瀾|116,424 → 105,887|-9.05%|59 → 60|
|4.8|[3-1](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=3-1&lang=zh-Hant&look=film&battle=1)|廢棄風車園／沈霆|167,573 → 149,995|-10.49%|94 → 95|
|7.2|[3-2](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=3-2&lang=zh-Hant&look=film&battle=1)|雷鼓大廳／沈霆|131,519 → 137,383|+4.46%|95 → 96|
|9.6|[4-1](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=4-1&lang=zh-Hant&look=film&battle=1)|輸送帶坡道／白芷|55,910 → 37,703|-32.56%|69 → 70|
|12.0|[4-2](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=4-2&lang=zh-Hant&look=film&battle=1)|大坩堝／石破|95,856 → 76,647|-20.04%|44 → 42|
|14.4|[5-1](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=5-1&lang=zh-Hant&look=film&battle=1)|觀測迴廊／月璃|60,207 → 46,920|-22.07%|78 → 78|
|16.8|[5-2](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=5-2&lang=zh-Hant&look=film&battle=1)|山海核・燭龍／衛焰|91,586 → 88,661|-3.19%|73 → 72|
|19.2|[6-1](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=6-1&lang=zh-Hant&look=film&battle=1)|鏡淵之底・封鏡古鐘／白芷|70,246 → 38,667|-44.95%|62 → 63|

[逐幀資料](pairs.json)共 432 對。角色與敵方位置、血量、技能時機、預警與模擬時間均吻合。九關皆有新地面材質實際繪製，未見著色器編譯錯誤。3-2 繪製量上升，優先測此關。三角形減少不能直接換算為幀率提升。

## 動作

[六人量測](team.json)以每 1/60 秒單一步的最大關節轉角觀察突跳，表內為遊戲模式。轉向採視覺緩動，急轉時身體可能比判定晚轉到目標方向。慢放可觀察反向、閃避與接招。

|人物|最大關節轉角|最大朝向變化|
|---|---:|---:|
|衛焰|52.92° → 36.01°|59.34° → 17.19°|
|沈霆|56.44° → 38.81°|59.34° → 15.28°|
|白芷|45.10° → 28.74°|59.34° → 18.14°|
|月璃|35.37° → 25.07°|59.34° → 15.28°|
|海瀾|32.23° → 28.05°|59.34° → 18.14°|
|石破|66.28° → 36.72°|59.34° → 14.32°|

- ew_motion10 調整六人連續中斷、閃避、轉身、步伐及槍向。ew_beasts10 處理敵獸攻擊與受擊重疊、機甲落足和動作銜接。[四獸近遠景量測](beasts.json)在攻擊中疊加受擊的測項，骨骼偏差由 28.71° 至 176.85° 降至 0°。此結果只適用該測項，橫式巨獸戰沒有另錄實戰。
- ew_scene10 依區域調整原材質受光與靜態物件細節。中央統籌六人戰鬥特效、版本、錄影與輸入比對，ew_qa10 獨立複核。方法沿用 VIS02、E47、[E53](https://github.com/littlebow11549/skill-library/blob/aec90951e5b004418808dcfeb6e2ee3352122fa2/notes/games/handoffs/2026-12-29-auditable-art-review.md)。依 LIB-01 登錄 M72。

## 驗證與重錄

Chromium、Mesa llvmpipe、WebGL。實戰用原遊戲介面與相機，觸控視窗 390×844，每 3 個模擬步取 1 幀，20 fps 原速，832×968。動作片以遊戲骨架檢視器、同光線與同鏡位每步取樣，30 fps 半速，800×792。均無聲、未補幀。另以實際時鐘和鍵盤測 [2-1](live-2-1.json)、[4-2](live-4-2.json)。軟體渲染延遲高，這兩份只能檢查輸入與執行，不代表手機效能。

[試玩測試](checks.txt) 21/21 通過。[正式入口](entry.json)無過期模組。資產清單 1,033 檔通過。全套 650 項中通過 627 項，[23 項失敗](known-failures.txt)與 r34 名稱一致。待實機驗證 iOS、Android 首次進場、重播、快速轉向、低動態與溫升。

在倉庫根目錄執行 python3 -m http.server 8079 --bind 127.0.0.1，另開終端機。需 Playwright、Chromium、FFmpeg、Noto Sans CJK，在空白目錄輸出。

```bash
export A="$PWD/docs/handoffs/ew-audit-r10" EGL_PLATFORM=surfaceless
cd "$(mktemp -d)"
node "$A/compare.cjs" base
node "$A/compare.cjs" new
node "$A/audit.cjs"
bash "$A/render.sh"
node "$A/duos.cjs"
bash "$A/render.sh" duos
node "$A/live.cjs"
```

## 貼到新對話

接手無盡之戰 EW-AUDIT.3.8D。先 fetch 預設分支，讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md 及 docs/handoffs/ew-audit-r10/README.md。用雙開關試玩與預設比較，優先在真機驗證 3-2 和六人急轉。保留插畫與正式預設，不加水花、物理或配音，不扣點。
