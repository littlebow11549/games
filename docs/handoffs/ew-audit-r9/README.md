# 無盡之戰 r35｜站前廣場與反應爐中庭戰鬥試玩

2026-12-29 · EW-AUDIT.3.8 A–C · release/ew-four · [開工單](../ew-audit-r8/README.md) · [兩關左右對照影片](../../../03_endless_war/review/ew-audit/motion/r35-battle.mp4)

**範圍**　以衛焰為第一位動作樣本。左側是同組建的預設外觀，右側疊加 r34 人物光影及本次戰鬥試玩。保留原插畫、模型原檔、貼圖、鏡頭尺寸、操作、技能時窗及傷害。沒有新下載包、Tripo 操作或正式外觀切換。

- [1-1 中央車站](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=1-1&lang=zh-Hant&look=film&battle=1)　由月台出口往北至站前廣場，連拳後反向閃避，閃避收勢後 0.25 秒內接技能。留意腳下與擊中白光。
- [1-2 反應爐街區](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=1-2&lang=zh-Hant&look=film&battle=1)　左下「評測模式」選「跳到首領」，觀察朱厭紅色邊界與戰鼓安全區。
- 兩個連結使用評測模式，與正式存檔分開。移除 look、battle 兩參數回到原版。只留 look=film 可比對上一版光影。單用 battle=1 不啟用本次試玩。評測模式有資源與冷卻便利，正常遊戲另測。

## 先看這七張

|環境|起手|交鋒|閃避接技能|
|---|---|---|---|
|站前廣場|[001](../../../03_endless_war/review/ew-audit/motion/r35-1-1-001.webp)|[016](../../../03_endless_war/review/ew-audit/motion/r35-1-1-016.webp)|[039](../../../03_endless_war/review/ew-audit/motion/r35-1-1-039.webp)|
|反應爐中庭|[003](../../../03_endless_war/review/ew-audit/motion/r35-1-2-003.webp)|[022](../../../03_endless_war/review/ew-audit/motion/r35-1-2-022.webp)|[040](../../../03_endless_war/review/ew-audit/motion/r35-1-2-040.webp)|

[戰鼓內圈](../../../03_endless_war/review/ew-audit/motion/r35-drum.webp)另以測試指令觸發 zhuyan_drum。起始距離 1.75，三次抽樣衛焰皆為 130 HP。召喚物位置會變，這組只看環形判定和畫面邊界。[原版](base-drum.json)／[試玩](new-drum.json)。

## 製作與量測

- 場景總監 ew_director 與中央修改 js/world/city-layer.js、city-props.js、js/core/game.js。車站軌道補冷暖反射，爐心與管線補局部熱光。只剔除視野外的部分靜態細節，重用貼圖。兩關[可見實例與顏色測試](visibility.txt)通過。
- 角色 heroes4 與中央在 js/world/hero-pose.js、stage11-art.js 為衛焰補低身側步及右腿迴踢，保留原骨架與角色移動。以每步 1/60 秒的[合成動作測試](pose.json)比較，遊戲模式反向閃避的單步髖部最大角差由 63.93° 降至 21.05°，模型轉角由 59.34° 降至 17.19°。迴踢右腳最高點由 0.29 升至 1.06 遊戲單位。此測試沒有量測觸控延遲。
- 特效 art_runtime3 調整 js/combat 的 ink-fx、ink-arts、team-motion 和 fx。火拳有亮芯和短尾，朱厭的危險輪廓在火焰上層，戰鼓光環保留中心空間。[四種網址測試](effects.txt)混合特效維持 7 次繪製，結束後無殘留。
- 中央依獨立驗收 ew38_qa 提出的配對問題，隔離遊戲隨機序列與視覺資源初始化，重錄並逐刻核對。使用正常資源清單、原戰鬥迴圈、評測跳房與腳本輸入。Chromium SwiftShader，每側 390×844，DPR 1。每關 216 個 1/60 秒輸入步，每 3 步擷取一張，維持遊戲命中停頓。成片 832×968，144 幀，20 fps，7.2 秒，無聲、無補幀。七張對照為無損 WebP。這些檔案驗證畫面與動作，不能證明手機 60 FPS。

|每關各版 72 個取樣點|平均送繪三角形|最高繪製次數|同輸入結果|
|---|---|---|---|
|[站前廣場](1-1.json)|151,729 → 131,618，減少 13.3%|97 → 98|第 109 步焰羽迴踢，第 187 步爆炎衝刺。前 20 張小怪位置有差異，記錄至 0.1 單位時單軸最大差 0.1。雙方血量、主角位置及警示數相同。|
|[反應爐中庭](1-2.json)|172,344 → 129,508，減少 24.9%|85 → 86|第 119 步焰羽迴踢，第 187 步爆炎衝刺。固定起始時間重錄，位置、敵我血量、模擬時間、預警數及施技步數全部相同。|

**尚待驗收**　峰值繪製次數各增 1，局部受光也會增加片段著色成本。繪製量下降無法推算實體手機的幀率。按開工單使用 60 Hz 實機，分首發和重播，記錄觸控、最長卡頓與幀間隔 P50／P95／P99，初篩 17.5／20／33.3 ms。兩關的手機與玩家驗收通過再進 D，覆蓋六名角色、敵獸、11 份地城與橫式決戰。

## 重現與交接

由倉庫根目錄執行 python3 -m http.server 8079 --bind 127.0.0.1。另開乾淨目錄，將 A 設為本文件所在目錄的絕對路徑。需 Playwright、Chromium、FFmpeg、Noto Sans CJK Bold。

```sh
node "$A/compare.cjs" base
node "$A/compare.cjs" new
node "$A/audit.cjs"
node "$A/drum.cjs"
bash "$A/render.sh" 1-1 '001 016 039'
bash "$A/render.sh" 1-2 '003 022 040'
bash "$A/render.sh" drum
```

遊戲目錄 03_endless_war 內以 tools/tests/battle-weiyan.cjs 指向 http://127.0.0.1:8079/03_endless_war 跑動作測試。tools/tests/rig-release-entry.cjs [預設入口](entry.json)通過。node tools/art/asset-list.mjs --check 通過 1,033 項。執行 node --import ./tools/tests/register.mjs --test --test-concurrency=2 tools/tests/*.test.mjs 共 629 項，606 通過，[23 個失敗](known-failures.txt)與 r34 名單一致。本輪未解決既有失敗。

LIB-01　參照 M24 戰場、M25 動作，M26 收件本次自有對照片。可複用方法同步至 [共用技能庫 E53](https://github.com/littlebow11549/skill-library/blob/1c8bb44a2dad6820b5f17a3b91d8b83ff921a797/notes/games/handoffs/2026-12-29-auditable-art-review.md)。

## 貼到新對話

接手無盡之戰 EW-AUDIT.3.8 r35，先 fetch littlebow11549/games 預設分支，讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md、ew-audit-r8 與本文件。兩關戰鬥試玩已完成瀏覽器重播，真機首發與重播、玩家驗收待做。保留正式外觀、插畫、UI、玩法與存檔，無付費授權。
